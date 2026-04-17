import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Loader2, LogOut, PlusCircle, PlayCircle, Users, GraduationCap, History, Edit, Trash2, Clock, CheckCircle2, StopCircle, ArrowRight, LayoutDashboard, Calendar, BookOpen, Plus, Info, BrainCircuit } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { ACADEMIC_SESSIONS, SEMESTERS, PROGRAMMES, DEPARTMENTS, YEARS_OF_STUDY } from '@/lib/constants';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export default function LecturerDashboard() {
  const [classes, setClasses] = useState<any[]>([]);
  const [classStats, setClassStats] = useState<Record<string, any>>({});
  const [studentCount, setStudentCount] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  
  // Create State
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newClassName, setNewClassName] = useState('');
  const [newDepartment, setNewDepartment] = useState('');
  const [newSessionYear, setNewSessionYear] = useState('');
  const [newSemester, setNewSemester] = useState('');
  const [newProgramme, setNewProgramme] = useState('');
  const [newYearOfStudy, setNewYearOfStudy] = useState('');
  const [isCreatingClass, setIsCreatingClass] = useState(false);
  
  // Edit State
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<any>(null);
  const [editClassName, setEditClassName] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editSessionYear, setEditSessionYear] = useState('');
  const [editSemester, setEditSemester] = useState('');
  const [editProgramme, setEditProgramme] = useState('');
  const [editYearOfStudy, setEditYearOfStudy] = useState('');
  const [isUpdatingClass, setIsUpdatingClass] = useState(false);
  
  // View Details State
  const [isViewDetailsDialogOpen, setIsViewDetailsDialogOpen] = useState(false);
  const [viewingClassDetails, setViewingClassDetails] = useState<any>(null);
  
  const [isDeletingClass, setIsDeletingClass] = useState<string | null>(null);
  const [isStartSessionDialogOpen, setIsStartSessionDialogOpen] = useState(false);
  const [selectedClassId, setSelectedClassId] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    const fetchUserAndClasses = async () => {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        if (authError || !user) {
          navigate('/lecturer/login');
          return;
        }
        setUser(user);
        const isUserAdmin = user.email === 'fidelissibe@gmail.com' || user.user_metadata?.role === 'admin';
        setIsAdmin(isUserAdmin);

        // Fetch classes: admins see all, lecturers see only theirs
        let query = supabase.from('classes').select('*');
        
        if (!isUserAdmin) {
          query = query.eq('lecturer_id', user.id);
        }

        const { data: classesData, error: classesError } = await query;

        if (classesError) throw classesError;
        setClasses(classesData || []);
        
        if (classesData && classesData.length > 0) {
          fetchClassStats(classesData);
        }

        // Fetch total number of students registered in the system
        const { count, error: countError } = await supabase
          .from('students')
          .select('*', { count: 'exact', head: true });
          
        if (countError) throw countError;
        setStudentCount(count || 0);

      } catch (err: any) {
        console.error(err);
        toast.error('Failed to load dashboard');
      } finally {
        setIsLoading(false);
      }
    };

    fetchUserAndClasses();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  const fetchClassStats = async (classesData: any[]) => {
    try {
      const statsPromises = classesData.map(async (cls) => {
        // 1. Count expected students
        let studentQuery = supabase.from('students').select('*', { count: 'exact', head: true });
        
        if (cls.department && cls.department !== 'All') {
          studentQuery = studentQuery.eq('department', cls.department);
        }
        if (cls.programme) {
          studentQuery = studentQuery.eq('programme', cls.programme);
        }
        if (cls.year_of_study) {
          studentQuery = studentQuery.eq('year_of_study', cls.year_of_study);
        }
        
        const { count: expectedCount } = await studentQuery;
        
        // 2. Count sessions
        const { data: sessionsData } = await supabase
          .from('sessions')
          .select('id')
          .eq('class_id', cls.id);
        
        const sessionIds = sessionsData?.map(s => s.id) || [];
        const totalSessions = sessionIds.length;
        
        // 3. Count total attendance records
        let totalAttendance = 0;
        if (sessionIds.length > 0) {
          const { count: attendanceCount } = await supabase
            .from('attendance')
            .select('*', { count: 'exact', head: true })
            .in('session_id', sessionIds);
          totalAttendance = attendanceCount || 0;
        }
        
        const expected = expectedCount || 0;
        const totalExpected = totalSessions * expected;
        const totalAbsent = Math.max(0, totalExpected - totalAttendance);
        const rate = (totalExpected > 0) 
          ? (totalAttendance / totalExpected) * 100 
          : 0;
          
        return {
          id: cls.id,
          expected,
          totalSessions,
          totalAttendance,
          totalAbsent,
          rate: Math.round(rate)
        };
      });
      
      const results = await Promise.all(statsPromises);
      const statsMap: Record<string, any> = {};
      results.forEach(res => {
        statsMap[res.id] = res;
      });
      setClassStats(statsMap);
    } catch (error) {
      console.error('Error fetching class stats:', error);
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim() || !user) return;
    
    setIsCreatingClass(true);
    try {
      const { data, error } = await supabase
        .from('classes')
        .insert({
          course_name: newClassName,
          department: newDepartment || 'All',
          session_year: newSessionYear,
          semester: newSemester,
          programme: newProgramme,
          year_of_study: newYearOfStudy,
          lecturer_id: user.id
        })
        .select()
        .single();

      if (error) throw error;

      setClasses([...classes, data]);
      setNewClassName('');
      setNewDepartment('');
      setNewSessionYear('');
      setNewSemester('');
      setNewProgramme('');
      setNewYearOfStudy('');
      setIsDialogOpen(false);
      toast.success('Class created successfully!');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to create class');
    } finally {
      setIsCreatingClass(false);
    }
  };

  const openEditDialog = (cls: any) => {
    setEditingClass(cls);
    setEditClassName(cls.course_name);
    setEditDepartment(cls.department === 'All' ? '' : (cls.department || ''));
    setEditSessionYear(cls.session_year || '');
    setEditSemester(cls.semester || '');
    setEditProgramme(cls.programme || '');
    setEditYearOfStudy(cls.year_of_study || '');
    setIsEditDialogOpen(true);
  };

  const handleUpdateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editClassName.trim() || !editingClass) return;
    
    setIsUpdatingClass(true);
    try {
      const updatedDept = editDepartment || 'All';
      const { data, error } = await supabase
        .from('classes')
        .update({
          course_name: editClassName,
          department: updatedDept,
          session_year: editSessionYear,
          semester: editSemester,
          programme: editProgramme,
          year_of_study: editYearOfStudy
        })
        .eq('id', editingClass.id)
        .select()
        .single();

      if (error) throw error;

      setClasses(classes.map(c => c.id === editingClass.id ? data : c));
      setIsEditDialogOpen(false);
      setEditingClass(null);
      toast.success('Class updated successfully!');
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to update class');
    } finally {
      setIsUpdatingClass(false);
    }
  };

  const handleDeleteClass = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete ${name}? This will also delete all associated attendance sessions and records.`)) {
      return;
    }

    setIsDeletingClass(id);
    try {
      const { error } = await supabase
        .from('classes')
        .delete()
        .eq('id', id);

      if (error) throw error;

      setClasses(classes.filter(c => c.id !== id));
      toast.success('Class deleted successfully!');
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to delete class');
    } finally {
      setIsDeletingClass(null);
    }
  };

  const startSession = async () => {
    if (!selectedClassId) return;
    try {
      // Create a new active session
      const { data, error } = await supabase
        .from('sessions')
        .insert({
          class_id: selectedClassId,
          is_active: true,
          start_time: new Date().toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      toast.success('Attendance session started!');
      navigate(`/lecturer/session/${data.id}`);
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to start session');
    } finally {
      setIsStartSessionDialogOpen(false);
      setSelectedClassId(null);
    }
  };

  const openStartSessionDialog = (classId: string) => {
    setSelectedClassId(classId);
    setIsStartSessionDialogOpen(true);
  };

  const openViewDetailsDialog = (cls: any) => {
    setViewingClassDetails(cls);
    setIsViewDetailsDialogOpen(true);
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
      <div className="flex items-end justify-between">
        <div className="space-y-1">
          <h1 className="text-3xl font-black tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground font-medium">Welcome back, {isAdmin ? 'ADMIN' : 'Lecturer'}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={handleLogout} className="rounded-xl hover:bg-destructive/10 hover:text-destructive transition-colors">
          <LogOut className="w-5 h-5" />
        </Button>
      </div>

      <div className="grid gap-6 sm:grid-cols-3">
        <Card 
          className="group cursor-pointer border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm hover:bg-card transition-all duration-300 hover:-translate-y-1" 
          onClick={() => navigate('/lecturer/students')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Students</CardTitle>
            <div className="p-2 rounded-lg bg-primary/10 text-primary group-hover:scale-110 transition-transform">
              <Users className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">{studentCount}</div>
            <p className="text-xs text-primary font-bold mt-2 flex items-center gap-1">
              Manage database <PlusCircle className="w-3 h-3" />
            </p>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground">Active Classes</CardTitle>
            <div className="p-2 rounded-lg bg-primary/10 text-primary">
              <GraduationCap className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">{classes.length}</div>
            <p className="text-xs text-muted-foreground font-medium mt-2">Assigned courses</p>
          </CardContent>
        </Card>

        <Card 
          className="group cursor-pointer border-none shadow-xl shadow-black/5 bg-primary text-primary-foreground hover:bg-primary/90 transition-all duration-300 hover:-translate-y-1"
          onClick={() => navigate('/lecturer/history')}
        >
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-bold uppercase tracking-wider opacity-80">History</CardTitle>
            <div className="p-2 rounded-lg bg-white/20 group-hover:rotate-12 transition-transform">
              <History className="h-4 w-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-black">Archive</div>
            <p className="text-xs opacity-80 font-medium mt-2">View past attendance →</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-black tracking-tight flex items-center gap-2">
            <div className="w-2 h-8 bg-primary rounded-full"></div>
            Your Classes
          </h2>
          
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger className={cn(buttonVariants({ variant: "default", size: "sm" }), "rounded-xl font-bold shadow-lg shadow-primary/20")}>
              <PlusCircle className="w-4 h-4 mr-2" />
              New Class
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Create New Class</DialogTitle>
                <DialogDescription>
                  Add a new class to your dashboard to start taking attendance.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateClass} className="space-y-4 pt-4">
                <div className="space-y-2">
                  <Label htmlFor="className">Course Name</Label>
                  <Input 
                    id="className" 
                    placeholder="e.g. Computer Science 101" 
                    value={newClassName}
                    onChange={(e) => setNewClassName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Session</Label>
                    <Select value={newSessionYear} onValueChange={setNewSessionYear}>
                      <SelectTrigger><SelectValue placeholder="Select Session" /></SelectTrigger>
                      <SelectContent>
                        {ACADEMIC_SESSIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Semester</Label>
                    <Select value={newSemester} onValueChange={setNewSemester}>
                      <SelectTrigger><SelectValue placeholder="Select Semester" /></SelectTrigger>
                      <SelectContent>
                        {SEMESTERS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Programme</Label>
                    <Select value={newProgramme} onValueChange={setNewProgramme}>
                      <SelectTrigger><SelectValue placeholder="Select Programme" /></SelectTrigger>
                      <SelectContent>
                        {PROGRAMMES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Year of Study</Label>
                    <Select value={newYearOfStudy} onValueChange={setNewYearOfStudy}>
                      <SelectTrigger><SelectValue placeholder="Select Year" /></SelectTrigger>
                      <SelectContent>
                        {YEARS_OF_STUDY.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Target Department</Label>
                  <Select value={newDepartment} onValueChange={setNewDepartment}>
                    <SelectTrigger><SelectValue placeholder="Select Department (Optional)" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="All">All Departments</SelectItem>
                      {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full" disabled={isCreatingClass}>
                  {isCreatingClass && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Create Class
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {classes.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="flex flex-col items-center justify-center py-10 text-center">
              <p className="text-muted-foreground mb-4">No classes created yet.</p>
              <p className="text-sm text-muted-foreground">
                Click the "Add Class" button above to create your first class.
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {classes.map((cls) => (
              <Card key={cls.id} className="group border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm hover:bg-card transition-all duration-300">
                <CardHeader className="pb-4 flex flex-row items-start justify-between space-y-0">
                  <div className="space-y-1">
                    <CardTitle className="text-xl font-black tracking-tight group-hover:text-primary transition-colors">{cls.course_name}</CardTitle>
                    <CardDescription className="flex flex-col gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-widest opacity-60">ID: {cls.id.slice(0, 8)}</span>
                      <div className="flex flex-wrap gap-1.5">
                        {cls.session_year && <Badge variant="secondary" className="rounded-md px-1.5 py-0 text-[10px] font-bold uppercase">{cls.session_year}</Badge>}
                        {cls.semester && <Badge variant="secondary" className="rounded-md px-1.5 py-0 text-[10px] font-bold uppercase">{cls.semester}</Badge>}
                      </div>
                    </CardDescription>
                  </div>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" onClick={() => openViewDetailsDialog(cls)} className="h-8 w-8 rounded-lg hover:bg-primary/10 hover:text-primary" title="View Details">
                      <Info className="w-3.5 h-3.5" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => openEditDialog(cls)} className="h-8 w-8 rounded-lg hover:bg-primary/10 hover:text-primary" title="Edit Class">
                      <Edit className="w-3.5 h-3.5" />
                    </Button>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="h-8 w-8 rounded-lg text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => handleDeleteClass(cls.id, cls.course_name)}
                      disabled={isDeletingClass === cls.id}
                    >
                      {isDeletingClass === cls.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="w-3.5 h-3.5" />
                      )}
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {classStats[cls.id] && (
                    <div className="grid grid-cols-3 gap-2 py-3 border-y border-border/50">
                      <div className="text-center space-y-0.5">
                        <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Present</p>
                        <p className="text-sm font-black text-green-600">{classStats[cls.id].totalAttendance}</p>
                      </div>
                      <div className="text-center space-y-0.5 border-x border-border/50">
                        <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Absent</p>
                        <p className="text-sm font-black text-destructive">{classStats[cls.id].totalAbsent}</p>
                      </div>
                      <div className="text-center space-y-0.5">
                        <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Rate</p>
                        <p className="text-sm font-black text-primary">{classStats[cls.id].rate}%</p>
                      </div>
                    </div>
                  )}
                  <div className="flex flex-col gap-2">
                    <Button onClick={() => openStartSessionDialog(cls.id)} className="w-full rounded-xl font-bold shadow-md hover:shadow-lg transition-all">
                      <PlayCircle className="w-4 h-4 mr-2" />
                      Start Session
                    </Button>
                    <div className="grid grid-cols-2 gap-2">
                      <Button 
                        variant="outline" 
                        onClick={() => navigate(`/lecturer/history?classId=${cls.id}`)} 
                        className="w-full rounded-xl font-bold border-2"
                      >
                        <History className="w-4 h-4 mr-2" />
                        History
                      </Button>
                      <Button 
                        variant="outline" 
                        onClick={() => navigate(`/lecturer/analytics/${cls.id}`)} 
                        className="w-full rounded-xl font-bold border-2 bg-primary/5 border-primary/20 text-primary hover:bg-primary/10"
                      >
                        <BrainCircuit className="w-4 h-4 mr-2" />
                        AI Insights
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Start Session Dialog */}
      <Dialog open={isStartSessionDialogOpen} onOpenChange={setIsStartSessionDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Start Attendance Session</DialogTitle>
            <DialogDescription>
              Are you sure you want to start a new attendance session for this class?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsStartSessionDialogOpen(false)}>Cancel</Button>
            <Button onClick={startSession}>Start Session</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Class Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Class</DialogTitle>
            <DialogDescription>
              Update the details for this class.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateClass} className="space-y-4 pt-4">
            <div className="space-y-2">
              <Label htmlFor="editClassName">Course Name</Label>
              <Input 
                id="editClassName" 
                placeholder="e.g. Computer Science 101" 
                value={editClassName}
                onChange={(e) => setEditClassName(e.target.value)}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Session</Label>
                <Select value={editSessionYear} onValueChange={setEditSessionYear}>
                  <SelectTrigger><SelectValue placeholder="Select Session" /></SelectTrigger>
                  <SelectContent>
                    {ACADEMIC_SESSIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Semester</Label>
                <Select value={editSemester} onValueChange={setEditSemester}>
                  <SelectTrigger><SelectValue placeholder="Select Semester" /></SelectTrigger>
                  <SelectContent>
                    {SEMESTERS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Programme</Label>
                <Select value={editProgramme} onValueChange={setEditProgramme}>
                  <SelectTrigger><SelectValue placeholder="Select Programme" /></SelectTrigger>
                  <SelectContent>
                    {PROGRAMMES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Year of Study</Label>
                <Select value={editYearOfStudy} onValueChange={setEditYearOfStudy}>
                  <SelectTrigger><SelectValue placeholder="Select Year" /></SelectTrigger>
                  <SelectContent>
                    {YEARS_OF_STUDY.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Target Department</Label>
              <Select value={editDepartment} onValueChange={setEditDepartment}>
                <SelectTrigger><SelectValue placeholder="Select Department (Optional)" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Departments</SelectItem>
                  {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit" className="w-full" disabled={isUpdatingClass}>
              {isUpdatingClass && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* View Class Details Dialog */}
      <Dialog open={isViewDetailsDialogOpen} onOpenChange={setIsViewDetailsDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl overflow-hidden p-0 border-none shadow-2xl">
          {viewingClassDetails && (
            <div className="flex flex-col">
              <div className="bg-primary p-6 text-primary-foreground">
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-white/20 p-2 rounded-xl">
                    <BookOpen className="w-6 h-6" />
                  </div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Class Details</DialogTitle>
                </div>
                <p className="text-primary-foreground/80 font-medium">Detailed information about this course.</p>
              </div>
              
              <div className="p-6 space-y-6 bg-card">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Course Name</p>
                    <p className="text-xl font-bold text-foreground">{viewingClassDetails.course_name}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Session</p>
                      <p className="font-bold">{viewingClassDetails.session_year || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Semester</p>
                      <p className="font-bold">{viewingClassDetails.semester || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Programme</p>
                      <p className="font-bold">{viewingClassDetails.programme || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Year of Study</p>
                      <p className="font-bold">{viewingClassDetails.year_of_study || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="space-y-1 pt-2 border-t">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Target Department</p>
                    <div className="flex items-center gap-2 mt-1">
                      <Badge variant="secondary" className="rounded-lg px-3 py-1 font-bold text-primary bg-primary/5 border-primary/10">
                        {viewingClassDetails.department || 'All Departments'}
                      </Badge>
                    </div>
                  </div>

                  <div className="space-y-1 pt-2 border-t">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Class ID</p>
                    <p className="font-mono text-xs text-muted-foreground bg-muted p-2 rounded-lg break-all">
                      {viewingClassDetails.id}
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <Button 
                    variant="outline" 
                    className="flex-1 rounded-xl font-bold border-2"
                    onClick={() => setIsViewDetailsDialogOpen(false)}
                  >
                    Close
                  </Button>
                  <Button 
                    className="flex-1 rounded-xl font-black uppercase tracking-widest shadow-lg shadow-primary/20"
                    onClick={() => {
                      setIsViewDetailsDialogOpen(false);
                      openStartSessionDialog(viewingClassDetails.id);
                    }}
                  >
                    <PlayCircle className="w-4 h-4 mr-2" />
                    Start Session
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
