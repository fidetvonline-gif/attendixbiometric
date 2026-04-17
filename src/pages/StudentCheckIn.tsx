import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Fingerprint, Loader2, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';

export default function StudentCheckIn() {
  const [isCheckingIn, setIsCheckingIn] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState('');
  const [isInIframe, setIsInIframe] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Detect if the app is running inside an iframe
    const checkIframe = () => {
      try {
        return window.self !== window.top;
      } catch (e) {
        return true;
      }
    };
    if (checkIframe()) {
      setIsInIframe(true);
    }
  }, []);

  const handleCheckIn = async () => {
    if (isCheckingIn) return;
    
    if (isInIframe) {
      toast.error('Please open the app in a new tab to use the biometric scanner.');
      return;
    }

    setIsCheckingIn(true);
    setStatus('idle');
    setMessage('');

    try {
      // Small delay to let UI update before blocking biometric prompt
      await new Promise(resolve => setTimeout(resolve, 100));

      if (!window.PublicKeyCredential) {
        throw new Error('Biometrics not supported on this device.');
      }

      const challenge = crypto.getRandomValues(new Uint8Array(32));

      // 1. Prompt for fingerprint (Passkey)
      const credential = await navigator.credentials.get({
        publicKey: {
          challenge,
          rpId: window.location.hostname,
          userVerification: 'required',
          timeout: 60000,
        },
      }) as PublicKeyCredential;

      if (!credential) {
        throw new Error('Authentication failed or cancelled.');
      }

      // 2. Find student by credential ID
      const { data: student, error: studentError } = await supabase
        .from('students')
        .select('id, name, matric_no, department, session_year, semester, programme, year_of_study')
        .eq('credential_id', credential.id)
        .single();

      if (studentError || !student) {
        throw new Error('Fingerprint not recognized. Please register first.');
      }

      // 3. Find active session matching the student's department and other attributes
      const { data: activeSessions, error: sessionError } = await supabase
        .from('sessions')
        .select('id, class_id, created_at, classes(course_name, department, session_year, semester, programme, year_of_study)')
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (sessionError || !activeSessions || activeSessions.length === 0) {
        throw new Error('No active attendance session found right now.');
      }

      // Filter sessions that match the student's attributes or are for 'All'
      const matchingSessions = activeSessions.filter(session => {
        const cls = session.classes as any;
        if (!cls) return false;
        
        const deptMatch = !cls.department || cls.department === 'All' || cls.department === student.department;
        const sessionMatch = !cls.session_year || cls.session_year === student.session_year;
        const semesterMatch = !cls.semester || cls.semester === student.semester;
        const programmeMatch = !cls.programme || cls.programme === student.programme;
        const yearMatch = !cls.year_of_study || cls.year_of_study === student.year_of_study;
        
        return deptMatch && sessionMatch && semesterMatch && programmeMatch && yearMatch;
      });

      if (matchingSessions.length === 0) {
        throw new Error(`Access Denied: No active classes found matching your registered details (${student.department || 'not set'}, ${student.year_of_study || ''}).`);
      }

      // Take the most recent matching session
      const activeSession = matchingSessions[0];

      const courseName = (activeSession.classes as any)?.course_name || 'Unknown Class';
      const classDept = (activeSession.classes as any)?.department;

      // 4. Check if already checked in
      const { data: existingAttendance } = await supabase
        .from('attendance')
        .select('id')
        .eq('session_id', activeSession.id)
        .eq('student_id', student.id)
        .single();

      if (existingAttendance) {
        setStatus('success');
        setMessage(`You are already checked in for ${courseName}.`);
        return;
      }

      // 5. Record attendance
      const { error: attendanceError } = await supabase.from('attendance').insert({
        session_id: activeSession.id,
        student_id: student.id,
        status: 'present',
      });

      if (attendanceError) throw attendanceError;

      setStatus('success');
      setMessage(`Successfully checked in: ${student.name} (${student.matric_no}) for ${courseName}`);
      toast.success('Attendance recorded!');

    } catch (err: any) {
      console.error(err);
      setStatus('error');
      if (err.name === 'InvalidStateError' || err.message?.includes('pending')) {
        setMessage('A biometric request is already active. Please check your device or refresh the page.');
      } else if (err.name === 'NotAllowedError') {
        setMessage('Fingerprint not recognized. If you registered previously, please register again to enable Passkeys.');
      } else {
        setMessage(err.message || 'Failed to check in.');
      }
      toast.error('Check-in failed');
    } finally {
      setIsCheckingIn(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center flex-1 py-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <Card className="w-full max-w-md border-none shadow-2xl shadow-black/5 bg-card/50 backdrop-blur-md overflow-hidden rounded-3xl">
        <div className="h-2 bg-primary/20 w-full"></div>
        <CardHeader className="text-center space-y-2 pt-8">
          <CardTitle className="text-3xl font-black tracking-tight">Check-In</CardTitle>
          <CardDescription className="text-base font-medium px-4">
            Mark your attendance for the active class using biometric verification.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-10 space-y-8">
          
          {isInIframe && (
            <div className="bg-amber-500/10 border border-amber-500/20 text-amber-700 p-6 rounded-2xl text-sm flex items-start gap-3 text-left mx-4">
              <AlertTriangle className="w-6 h-6 shrink-0 text-amber-600" />
              <div className="space-y-1">
                <p className="font-black uppercase tracking-widest text-[10px]">Preview Mode Detected</p>
                <p className="font-medium opacity-80 leading-relaxed">
                  Biometric scanning is blocked inside this preview window. 
                  Please click the <strong>"Open in new tab"</strong> button at the top right to use this feature.
                </p>
              </div>
            </div>
          )}

          <div className="relative group">
            <div className={`absolute -inset-4 rounded-full blur-2xl transition-all duration-500 opacity-20 group-hover:opacity-40 ${
              status === 'success' ? 'bg-green-500' : status === 'error' ? 'bg-red-500' : 'bg-primary'
            }`}></div>
            
            <div className={`relative p-10 rounded-full transition-all duration-500 shadow-xl ${
              status === 'success' ? 'bg-green-500/10 text-green-600' : 
              status === 'error' ? 'bg-red-500/10 text-red-600' : 
              'bg-primary/10 text-primary'
            }`}>
              {status === 'idle' && <Fingerprint className="w-20 h-20 animate-pulse" />}
              {status === 'success' && <CheckCircle2 className="w-20 h-20" />}
              {status === 'error' && <XCircle className="w-20 h-20" />}
            </div>
          </div>

          {message && (
            <div className={`px-6 py-3 rounded-xl text-sm font-bold text-center transition-all ${
              status === 'success' ? 'bg-green-500/10 text-green-700' : 'bg-red-500/10 text-red-700'
            }`}>
              {message}
            </div>
          )}

        </CardContent>
        <CardFooter className="flex flex-col gap-3 pb-8 px-8">
          <Button 
            onClick={handleCheckIn} 
            className="w-full h-14 rounded-2xl font-black uppercase tracking-widest shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all text-base" 
            disabled={isCheckingIn || isInIframe}
          >
            {isCheckingIn ? (
              <Loader2 className="w-6 h-6 mr-3 animate-spin" />
            ) : (
              <Fingerprint className="w-6 h-6 mr-3" />
            )}
            {isCheckingIn ? 'Scanning...' : 'Verify Identity'}
          </Button>
          <Button variant="ghost" className="w-full h-12 rounded-xl font-bold text-muted-foreground hover:text-primary transition-colors" onClick={() => navigate('/')}>
            Cancel & Return Home
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
