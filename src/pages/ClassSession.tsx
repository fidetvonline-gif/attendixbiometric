import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Loader2, StopCircle, Users, CheckCircle2, Download, Clock, UserPlus, QrCode, Scan, X } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';
import { DEPARTMENTS } from '@/lib/constants';
import { Html5QrcodeScanner } from 'html5-qrcode';

export default function ClassSession() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [session, setSession] = useState<any>(null);
  const [attendance, setAttendance] = useState<any[]>([]);
  const [expectedStudents, setExpectedStudents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isStopping, setIsStopping] = useState(false);
  const [exportDepartment, setExportDepartment] = useState<string>('All');
  
  // Manual Override State
  const [isOverrideDialogOpen, setIsOverrideDialogOpen] = useState(false);
  const [selectedStudentForOverride, setSelectedStudentForOverride] = useState<any>(null);
  const [overrideReason, setOverrideReason] = useState<string>('');
  const [overrideNote, setOverrideNote] = useState<string>('');
  const [isSubmittingOverride, setIsSubmittingOverride] = useState(false);

  // QR Scanning State
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isProcessingScan, setIsProcessingScan] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (!sessionId) return;

    const fetchSessionData = async () => {
      try {
        // Fetch session details
        const { data: sessionData, error: sessionError } = await supabase
          .from('sessions')
          .select('*, classes(course_name, department, session_year, semester, programme, year_of_study)')
          .eq('id', sessionId)
          .single();

        if (sessionError) throw sessionError;
        setSession(sessionData);

        // Fetch expected students based on class criteria
        let studentsQuery = supabase.from('students').select('*');
        const cls = sessionData.classes;
        if (cls.department && cls.department !== 'All') {
          studentsQuery = studentsQuery.eq('department', cls.department);
        }
        if (cls.session_year) studentsQuery = studentsQuery.eq('session_year', cls.session_year);
        if (cls.semester) studentsQuery = studentsQuery.eq('semester', cls.semester);
        if (cls.programme) studentsQuery = studentsQuery.eq('programme', cls.programme);
        if (cls.year_of_study) studentsQuery = studentsQuery.eq('year_of_study', cls.year_of_study);

        const { data: expectedStudentsData, error: expectedStudentsError } = await studentsQuery;
        if (!expectedStudentsError && expectedStudentsData) {
          setExpectedStudents(expectedStudentsData);
        }

        // Fetch initial attendance
        const { data: attendanceData, error: attendanceError } = await supabase
          .from('attendance')
          .select('*, students(name, matric_no, department)')
          .eq('session_id', sessionId)
          .order('timestamp', { ascending: false });

        if (attendanceError) throw attendanceError;
        setAttendance(attendanceData || []);

        // Subscribe to real-time attendance updates
        const channelName = `session-${sessionId}-${Date.now()}`;
        const subscription = supabase
          .channel(channelName)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'attendance',
              filter: `session_id=eq.${sessionId}`,
            },
            async (payload) => {
              // Fetch the student details for the new attendance record
              const { data: studentData } = await supabase
                .from('students')
                .select('name, matric_no, department')
                .eq('id', payload.new.student_id)
                .single();

              const newRecord = {
                ...payload.new,
                students: studentData,
              };

              setAttendance((prev) => [newRecord, ...prev]);
              toast.success(`${studentData?.name || 'A student'} checked in!`);
            }
          )
          .subscribe();

        return () => {
          supabase.removeChannel(subscription);
        };

      } catch (err: any) {
        console.error(err);
        toast.error('Failed to load session');
        navigate('/lecturer/dashboard');
      } finally {
        setIsLoading(false);
      }
    };

    fetchSessionData();
  }, [sessionId, navigate]);

  const stopSession = async () => {
    if (!session) return;
    setIsStopping(true);
    try {
      const { error } = await supabase
        .from('sessions')
        .update({
          is_active: false,
          end_time: new Date().toISOString(),
        })
        .eq('id', session.id);

      if (error) throw error;

      toast.success('Session closed successfully');
      setSession({ ...session, is_active: false });
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to stop session');
    } finally {
      setIsStopping(false);
    }
  };

  const exportToCSV = () => {
    let filteredExpected = expectedStudents;
    let filteredAttendance = attendance;

    if (exportDepartment !== 'All') {
      filteredExpected = expectedStudents.filter(s => s.department === exportDepartment);
      filteredAttendance = attendance.filter(r => r.students?.department === exportDepartment);
    }

    if (filteredExpected.length === 0 && filteredAttendance.length === 0) {
      toast.error(`No records to export for ${exportDepartment === 'All' ? 'any department' : exportDepartment}`);
      return;
    }

    const headers = ['Name', 'Matric No', 'Department', 'Status', 'Time'];
    
    // Create a map of attendance for quick lookup
    const attendanceMap = new Map();
    filteredAttendance.forEach(record => {
      attendanceMap.set(record.student_id, record);
    });

    // If we have expected students, export all of them with their status
    // Otherwise, just export the attendance records
    let csvData: string[][] = [];
    
    if (filteredExpected.length > 0) {
      csvData = filteredExpected.map(student => {
        const record = attendanceMap.get(student.id);
        const isPresent = !!record;
        const timeStr = isPresent ? format(new Date(record.timestamp || record.created_at), 'yyyy-MM-dd HH:mm:ss') : '-';
        
        return [
          `"${student.name || 'Unknown'}"`,
          `"${student.matric_no || 'Unknown'}"`,
          `"${student.department || 'Unknown'}"`,
          `"${isPresent ? 'Present' : 'Absent'}"`,
          `"${timeStr}"`
        ];
      });
    } else {
      csvData = filteredAttendance.map(record => [
        `"${record.students?.name || 'Unknown'}"`,
        `"${record.students?.matric_no || 'Unknown'}"`,
        `"${record.students?.department || 'Unknown'}"`,
        `"Present"`,
        `"${format(new Date(record.timestamp || record.created_at), 'yyyy-MM-dd HH:mm:ss')}"`
      ]);
    }

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const courseName = session?.classes?.course_name?.replace(/[^a-z0-9]/gi, '_').toLowerCase() || 'class';
    const dateStr = format(new Date(session?.start_time || new Date()), 'yyyy-MM-dd');
    
    link.setAttribute('href', url);
    link.setAttribute('download', `${courseName}_attendance_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('Attendance exported successfully');
  };

  const handleManualOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudentForOverride || !overrideReason) return;

    setIsSubmittingOverride(true);
    try {
      const { error } = await supabase.from('attendance').insert({
        session_id: sessionId,
        student_id: selectedStudentForOverride.id,
        status: 'present',
        is_manual_override: true,
        override_reason: overrideReason,
        override_note: overrideNote,
      });

      if (error) {
        if (error.code === '23505') {
          toast.info(`${selectedStudentForOverride.name} is already marked as present.`);
          setIsOverrideDialogOpen(false);
          setOverrideReason('');
          setOverrideNote('');
          setSelectedStudentForOverride(null);
          return;
        }
        throw error;
      }

      toast.success(`Manually marked ${selectedStudentForOverride.name} as present`);
      setIsOverrideDialogOpen(false);
      setOverrideReason('');
      setOverrideNote('');
      setSelectedStudentForOverride(null);
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to record manual attendance');
    } finally {
      setIsSubmittingOverride(false);
    }
  };

  const startScanner = () => {
    setIsScannerOpen(true);
    setTimeout(() => {
      const scanner = new Html5QrcodeScanner(
        "qr-reader",
        { fps: 10, qrbox: { width: 250, height: 250 } },
        /* verbose= */ false
      );

      const onScanSuccess = async (decodedText: string) => {
        if (isProcessingScan || !decodedText) return;
        setIsProcessingScan(true);
        
        try {
          const normalizedInput = decodedText.trim().toUpperCase();
          console.log('Processing scan for:', normalizedInput);
          
          // Find student by matric number or ID
          // We search by matric_no first as it's the most common QR content
          // Using .ilike for case-insensitive matching to handle existing data
          let { data: student, error: studentError } = await supabase
            .from('students')
            .select('id, name, matric_no')
            .ilike('matric_no', normalizedInput)
            .maybeSingle();

          // If not found by matric_no, try by ID (only if it looks like a UUID)
          const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          if (!student && uuidRegex.test(decodedText.trim())) {
            const { data: studentById, error: idError } = await supabase
              .from('students')
              .select('id, name, matric_no')
              .eq('id', decodedText.trim())
              .maybeSingle();
            
            if (!idError && studentById) {
              student = studentById;
            }
          }

          if (!student) {
            toast.error(`Invalid ID: No student found matching "${normalizedInput}"`);
            setIsProcessingScan(false);
            return;
          }

          // Stop scanner only after finding a valid student
          scanner.clear();

          // Check if already present
          const alreadyPresent = attendance.some(a => a.student_id === student.id);
          if (alreadyPresent) {
            toast.info(`${student.name} (${student.matric_no}) is already checked in.`);
            setIsScannerOpen(false);
            return;
          }

          // Record attendance
          const { error: attendanceError } = await supabase.from('attendance').insert({
            session_id: sessionId,
            student_id: student.id,
            status: 'present',
            is_manual_override: true,
            override_reason: 'QR Scan/ID Backup',
          });

          if (attendanceError) {
            // Check for duplicate key violation (Postgres error 23505)
            if (attendanceError.code === '23505') {
              toast.info(`${student.name} (${student.matric_no}) is already checked in.`);
              setIsScannerOpen(false);
              return;
            }
            throw attendanceError;
          }

          toast.success(`QR Scan successful: ${student.name} marked present`);
          setIsScannerOpen(false);
        } catch (err: any) {
          console.error('Scan processing error:', err);
          toast.error(err.message || 'Failed to process QR scan');
          setIsProcessingScan(false);
        }
      };

      const onScanFailure = (error: any) => {
        // console.warn(`Code scan error = ${error}`);
      };

      scanner.render(onScanSuccess, onScanFailure);
    }, 100);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center flex-1">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 py-8 space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-black tracking-tight">{session?.classes?.course_name}</h1>
            {session?.is_active ? (
              <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-green-500/10 text-green-600 text-[10px] font-black uppercase tracking-widest border border-green-500/20 animate-pulse">
                <div className="w-1.5 h-1.5 rounded-full bg-green-600"></div>
                Live Session
              </div>
            ) : (
              <Badge variant="secondary" className="rounded-full text-[10px] font-black uppercase tracking-widest">Closed</Badge>
            )}
          </div>
          <div className="flex items-center gap-2 text-muted-foreground font-medium">
            <Clock className="w-4 h-4" />
            {format(new Date(session?.start_time), 'MMM d, yyyy • h:mm a')}
            {session?.classes?.department && session?.classes?.department !== 'All' && (
              <>
                <span className="opacity-30">•</span>
                <span className="text-primary font-bold">{session.classes.department}</span>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <Users className="w-3 h-3" />
              Expected
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">{expectedStudents.length || '-'}</div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm">
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
              <CheckCircle2 className="w-3 h-3 text-green-600" />
              Present
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black text-green-600">{attendance.length}</div>
          </CardContent>
        </Card>
        
        <div className="flex flex-col justify-center">
          {session?.is_active ? (
            <Button variant="destructive" className="w-full h-full min-h-[80px] rounded-2xl font-black uppercase tracking-widest shadow-lg shadow-destructive/20 hover:shadow-destructive/30 transition-all" onClick={stopSession} disabled={isStopping}>
              {isStopping ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <StopCircle className="w-4 h-4 mr-2" />}
              Stop Session
            </Button>
          ) : (
            <Button variant="outline" className="w-full h-full min-h-[80px] rounded-2xl font-black uppercase tracking-widest border-2" onClick={() => navigate('/lecturer/dashboard')}>
              Dashboard
            </Button>
          )}
        </div>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden border-none shadow-2xl shadow-black/5 bg-card/50 backdrop-blur-sm">
        <CardHeader className="pb-4 border-b flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-4 sm:space-y-0">
          <CardTitle className="text-xl font-black tracking-tight">Class Roster</CardTitle>
          <div className="flex flex-wrap items-center gap-3">
            <Button 
              variant="outline" 
              className="h-10 rounded-xl font-bold border-primary/20 hover:bg-primary/5"
              onClick={startScanner}
              disabled={!session?.is_active}
            >
              <QrCode className="w-4 h-4 mr-2 text-primary" />
              Scan Student ID
            </Button>
            <Select value={exportDepartment} onValueChange={setExportDepartment}>
              <SelectTrigger className="w-[180px] h-10 rounded-xl font-bold">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="All">All Departments</SelectItem>
                {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={exportToCSV} 
              disabled={expectedStudents.length === 0 && attendance.length === 0}
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent className="p-0 flex-1 overflow-auto">
          {expectedStudents.length === 0 && attendance.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
              <Users className="w-12 h-12 mb-4 opacity-20" />
              <p>No students found for this class.</p>
              {session?.is_active && <p className="text-sm">Waiting for fingerprint scans...</p>}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Matric No</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Time</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {expectedStudents.length > 0 ? (
                  // Show all expected students
                  expectedStudents.map((student) => {
                    const record = attendance.find(a => a.student_id === student.id);
                    const isPresent = !!record;
                    
                    return (
                      <TableRow key={student.id} className={isPresent ? 'bg-green-50/50' : ''}>
                        <TableCell className="font-medium">
                          {student.name}
                        </TableCell>
                        <TableCell>{student.matric_no}</TableCell>
                        <TableCell>
                          {student.department ? (
                            <Badge variant="secondary" className="font-mono text-xs">
                              {student.department}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground text-xs">-</span>
                          )}
                        </TableCell>
                        <TableCell>
                          {isPresent ? (
                            <div className="flex flex-col gap-1">
                              <Badge variant="default" className="bg-green-600 hover:bg-green-700 w-fit">Present</Badge>
                              {record.is_manual_override && (
                                <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-tighter">Manual Override</span>
                              )}
                            </div>
                          ) : (
                            <Badge variant="secondary" className="text-muted-foreground">Absent</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {isPresent ? format(new Date(record.timestamp || record.created_at), 'h:mm:ss a') : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          {!isPresent && session?.is_active && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="h-8 px-2 text-xs font-bold text-primary hover:bg-primary/10 rounded-lg"
                              onClick={() => {
                                setSelectedStudentForOverride(student);
                                setIsOverrideDialogOpen(true);
                              }}
                            >
                              <UserPlus className="w-3.5 h-3.5 mr-1" />
                              Override
                            </Button>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  // Fallback: just show attendance if expected students couldn't be loaded
                  attendance.map((record) => (
                    <TableRow key={record.id} className="bg-green-50/50">
                      <TableCell className="font-medium">
                        {record.students?.name}
                      </TableCell>
                      <TableCell>{record.students?.matric_no}</TableCell>
                      <TableCell>
                        {record.students?.department ? (
                          <Badge variant="secondary" className="font-mono text-xs">
                            {record.students.department}
                          </Badge>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant="default" className="bg-green-600 hover:bg-green-700 w-fit">Present</Badge>
                          {record.is_manual_override && (
                            <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-tighter">Manual Override</span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(record.timestamp || record.created_at), 'h:mm:ss a')}
                      </TableCell>
                      <TableCell className="text-right">
                        {/* No actions needed for already present students in fallback view */}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Manual Override Dialog */}
      <Dialog open={isOverrideDialogOpen} onOpenChange={setIsOverrideDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black tracking-tight">Manual Attendance Override</DialogTitle>
            <DialogDescription className="font-medium">
              Mark <span className="text-primary font-bold">{selectedStudentForOverride?.name}</span> as present manually.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleManualOverride} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="reason" className="font-bold text-xs uppercase tracking-widest text-muted-foreground">Reason for Override *</Label>
              <Select value={overrideReason} onValueChange={setOverrideReason} required>
                <SelectTrigger className="rounded-xl h-11 border-2">
                  <SelectValue placeholder="Select a reason" />
                </SelectTrigger>
                <SelectContent className="rounded-xl">
                  <SelectItem value="Fingerprint failed">Fingerprint failed</SelectItem>
                  <SelectItem value="No device">No device / Device failure</SelectItem>
                  <SelectItem value="Injury">Injury (Cannot scan)</SelectItem>
                  <SelectItem value="System error">System error</SelectItem>
                  <SelectItem value="Other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="note" className="font-bold text-xs uppercase tracking-widest text-muted-foreground">Optional Note</Label>
              <Textarea 
                id="note" 
                placeholder="Add any additional details..." 
                className="rounded-xl border-2 min-h-[100px]"
                value={overrideNote}
                onChange={(e) => setOverrideNote(e.target.value)}
              />
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="ghost" className="rounded-xl font-bold" onClick={() => setIsOverrideDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="rounded-xl font-black uppercase tracking-widest px-6" disabled={isSubmittingOverride || !overrideReason}>
                {isSubmittingOverride ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                Confirm Presence
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* QR Scanner Dialog */}
      <Dialog open={isScannerOpen} onOpenChange={setIsScannerOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl overflow-hidden p-0">
          <div className="bg-primary p-6 text-primary-foreground">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-white/20 p-2 rounded-xl">
                  <Scan className="w-6 h-6" />
                </div>
                <div>
                  <DialogTitle className="text-xl font-black tracking-tight">Scan Student ID</DialogTitle>
                  <DialogDescription className="text-primary-foreground/70 font-medium">
                    Scan the student's QR code to mark attendance.
                  </DialogDescription>
                </div>
              </div>
              <Button variant="ghost" size="icon" className="text-primary-foreground hover:bg-white/10 rounded-full" onClick={() => setIsScannerOpen(false)}>
                <X className="w-5 h-5" />
              </Button>
            </div>
          </div>
          <div className="p-6">
            <div id="qr-reader" className="overflow-hidden rounded-2xl border-2 border-dashed border-primary/20 bg-muted/50"></div>
            <div className="mt-4 text-center">
              <p className="text-sm text-muted-foreground font-medium">
                Hold the student's ID or QR code in front of the camera.
              </p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
