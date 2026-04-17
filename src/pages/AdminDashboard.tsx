import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Users, 
  BookOpen, 
  History, 
  Loader2, 
  LogOut, 
  LayoutDashboard, 
  Activity,
  ArrowRight,
  ShieldCheck
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { format } from "date-fns";

export default function AdminDashboard() {
  const [classes, setClasses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [recentActivity, setRecentActivity] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchAdminData = async () => {
      try {
        const { data: { user }, error: authError } = await supabase.auth.getUser();
        
        // Simple role check: check if user is logged in and has admin email or metadata
        // For this demo, we'll allow the user's email or a specific metadata role
        const isAdmin = user?.email === 'fidelissibe@gmail.com' || user?.user_metadata?.role === 'admin';

        if (authError || !user || !isAdmin) {
          toast.error("Access denied. Admin privileges required.");
          navigate('/');
          return;
        }
        setUser(user);

        // Fetch all classes
        const { data: classesData, error: classesError } = await supabase
          .from('classes')
          .select('*, lecturer:lecturer_id')
          .order('created_at', { ascending: false });

        if (classesError) throw classesError;
        setClasses(classesData || []);

        // Fetch all students
        const { data: studentsData, error: studentsError } = await supabase
          .from('students')
          .select('*')
          .order('created_at', { ascending: false });

        if (studentsError) throw studentsError;
        setStudents(studentsData || []);

        // Fetch recent attendance activity
        const { data: activityData, error: activityError } = await supabase
          .from('attendance')
          .select('*, student:student_id, session:session_id(class:class_id(course_name))')
          .order('timestamp', { ascending: false })
          .limit(10);

        if (activityError) throw activityError;
        setRecentActivity(activityData || []);

      } catch (err: any) {
        console.error(err);
        toast.error('Failed to load admin data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchAdminData();
  }, [navigate]);

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate('/');
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 py-8 space-y-8 animate-in fade-in duration-700">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-black tracking-tight">Welcome back, ADMIN</h1>
            <Badge variant="secondary" className="rounded-full bg-primary/10 text-primary border-primary/20 flex items-center gap-1">
              <ShieldCheck className="w-3 h-3" />
              Verified Admin
            </Badge>
          </div>
          <p className="text-muted-foreground font-medium">System-wide overview and management dashboard.</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" className="rounded-xl font-bold" onClick={() => navigate('/lecturer/students')}>
            <Users className="w-4 h-4 mr-2" />
            Manage Students
          </Button>
          <Button variant="outline" className="rounded-xl font-bold" onClick={() => navigate('/lecturer/dashboard')}>
            <LayoutDashboard className="w-4 h-4 mr-2" />
            Lecturer View
          </Button>
          <Button variant="ghost" className="rounded-xl font-bold text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm group cursor-pointer hover:bg-card transition-all" onClick={() => navigate('/lecturer/students')}>
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Users className="w-3 h-3" />
                Total Students
              </div>
              <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black">{students.length}</div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm group cursor-pointer hover:bg-card transition-all" onClick={() => navigate('/lecturer/dashboard')}>
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-3 h-3" />
                Total Classes
              </div>
              <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black">{classes.length}</div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-xl shadow-black/5 bg-card/50 backdrop-blur-sm group cursor-pointer hover:bg-card transition-all" onClick={() => navigate('/lecturer/history')}>
          <CardHeader className="pb-2">
            <CardTitle className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-3 h-3" />
                Recent Check-ins
              </div>
              <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-black">{recentActivity.length}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="border-none shadow-2xl shadow-black/5 bg-card/50 backdrop-blur-sm overflow-hidden">
          <CardHeader className="border-b pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="text-xl font-black tracking-tight">All Classes</CardTitle>
              <Button variant="ghost" size="sm" className="font-bold text-xs" onClick={() => navigate('/lecturer/dashboard')}>
                Manage <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/50">
              {classes.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground font-medium">No classes found.</div>
              ) : (
                classes.map((cls) => (
                  <div key={cls.id} className="p-4 flex items-center justify-between hover:bg-accent/50 transition-colors">
                    <div className="space-y-1">
                      <p className="font-bold text-sm">{cls.course_name}</p>
                      <p className="text-[10px] font-mono opacity-60">ID: {cls.id.slice(0, 8)}</p>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-bold uppercase tracking-wider">
                      {cls.department || 'General'}
                    </Badge>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-2xl shadow-black/5 bg-card/50 backdrop-blur-sm overflow-hidden">
          <CardHeader className="border-b pb-4">
            <CardTitle className="text-xl font-black tracking-tight">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="divide-y divide-border/50">
              {recentActivity.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground font-medium">No recent activity.</div>
              ) : (
                recentActivity.map((act) => (
                  <div key={act.id} className="p-4 flex items-center justify-between hover:bg-accent/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-2 h-2 rounded-full bg-green-500"></div>
                      <div className="space-y-0.5">
                        <p className="font-bold text-sm">{act.student?.name}</p>
                        <p className="text-[10px] text-muted-foreground font-medium">
                          {act.session?.class?.course_name}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-60">
                        {format(new Date(act.timestamp), 'h:mm a')}
                      </p>
                      <Badge variant="success" className="text-[9px] h-4 px-1 font-black uppercase">
                        Present
                      </Badge>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
