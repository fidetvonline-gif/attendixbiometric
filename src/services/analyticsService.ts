import { GoogleGenAI } from "@google/genai";
import { supabase } from "@/lib/supabase";

export interface StudentRiskProfile {
  student_id: string;
  name: string;
  matric_no: string;
  department: string;
  attendance_rate: number;
  trend: 'improving' | 'declining' | 'stable';
  risk_level: 'low' | 'medium' | 'high';
  prediction: string;
  advice: string;
}

export const getStudentAnalytics = async (classId: string): Promise<StudentRiskProfile[]> => {
  try {
    // 1. Fetch all sessions for this class
    const { data: sessions } = await supabase
      .from('sessions')
      .select('id, start_time')
      .eq('class_id', classId)
      .order('start_time', { ascending: true });

    if (!sessions || sessions.length === 0) return [];

    const sessionIds = sessions.map(s => s.id);

    // 2. Fetch all attendance for these sessions
    const { data: attendance } = await supabase
      .from('attendance')
      .select('student_id, session_id')
      .in('session_id', sessionIds);

    // 3. Fetch all students that should be in this class
    // (Based on class criteria - simplified for now to students who have attended at least once or we can fetch all)
    const { data: classData } = await supabase
      .from('classes')
      .select('*')
      .eq('id', classId)
      .single();

    let studentsQuery = supabase.from('students').select('*');
    if (classData.department && classData.department !== 'All') {
      studentsQuery = studentsQuery.eq('department', classData.department);
    }
    if (classData.programme) studentsQuery = studentsQuery.eq('programme', classData.programme);
    if (classData.year_of_study) studentsQuery = studentsQuery.eq('year_of_study', classData.year_of_study);

    const { data: students } = await studentsQuery;

    if (!students) return [];

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const profiles: StudentRiskProfile[] = await Promise.all(students.map(async (student) => {
      const studentAttendance = attendance?.filter(a => a.student_id === student.id) || [];
      const rate = (studentAttendance.length / sessions.length) * 100;

      // Simple trend analysis: compare last 3 sessions vs previous
      const last3SessionIds = sessions.slice(-3).map(s => s.id);
      const last3Attendance = studentAttendance.filter(a => last3SessionIds.includes(a.session_id)).length;
      const last3Rate = (last3Attendance / Math.min(3, sessions.length)) * 100;
      
      const prevSessions = sessions.slice(0, -3);
      const prevAttendance = studentAttendance.filter(a => prevSessions.map(s => s.id).includes(a.session_id)).length;
      const prevRate = prevSessions.length > 0 ? (prevAttendance / prevSessions.length) * 100 : rate;

      let trend: 'improving' | 'declining' | 'stable' = 'stable';
      if (last3Rate > prevRate + 10) trend = 'improving';
      else if (last3Rate < prevRate - 10) trend = 'declining';

      let risk_level: 'low' | 'medium' | 'high' = 'low';
      if (rate < 40 || (trend === 'declining' && rate < 60)) risk_level = 'high';
      else if (rate < 70) risk_level = 'medium';

      // Use Gemini for prediction and advice
      let prediction = "Likely to succeed if current patterns continue.";
      let advice = "Keep up the consistent attendance.";

      if (risk_level !== 'low') {
        try {
          const prompt = `
            Analyze this student's attendance data for a course:
            - Student Name: ${student.name}
            - Overall Attendance Rate: ${rate.toFixed(1)}%
            - Recent Trend: ${trend}
            - Total Sessions: ${sessions.length}
            - Attended Sessions: ${studentAttendance.length}
            
            Provide a 1-sentence success prediction and a 1-sentence actionable advice for the lecturer to help this student.
            Return as JSON: { "prediction": "...", "advice": "..." }
          `;

          const response = await ai.models.generateContent({
            model: "gemini-3-flash-preview",
            contents: prompt,
            config: {
              responseMimeType: "application/json"
            }
          });

          const result = JSON.parse(response.text);
          prediction = result.prediction;
          advice = result.advice;
        } catch (e) {
          console.error("Gemini error:", e);
        }
      }

      return {
        student_id: student.id,
        name: student.name,
        matric_no: student.matric_no,
        department: student.department,
        attendance_rate: Math.round(rate),
        trend,
        risk_level,
        prediction,
        advice
      };
    }));

    return profiles;
  } catch (error) {
    console.error("Error in getStudentAnalytics:", error);
    return [];
  }
};
