import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { User, GraduationCap, Fingerprint, ShieldCheck, Zap, BarChart3, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function Home() {
  const [isAdmin, setIsAdmin] = useState(false);

  const [savedStudentId, setSavedStudentId] = useState<string | null>(null);

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const isUserAdmin = user?.email === 'fidelissibe@gmail.com' || user?.user_metadata?.role === 'admin';
      setIsAdmin(!!isUserAdmin);
    };
    checkAdmin();
    setSavedStudentId(localStorage.getItem('attendix_student_id'));
  }, []);

  return (
    <div className="flex flex-col items-center flex-1 py-12 space-y-20">
      {/* Hero Section */}
      <section className="text-center space-y-6 max-w-3xl px-4 relative">
        <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-96 bg-primary/10 blur-[100px] rounded-full -z-10"></div>
        
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider mb-4 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <Zap className="w-3 h-3 fill-current" />
          Next-Gen Attendance
        </div>
        
        <h1 className="text-5xl md:text-7xl font-black tracking-tight text-balance leading-[0.9] animate-in fade-in slide-in-from-bottom-6 duration-1000">
          Biometric <span className="text-primary">Precision</span> for Every Class.
        </h1>
        
        <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto text-balance font-medium animate-in fade-in slide-in-from-bottom-8 duration-1000 delay-200">
          Eliminate proxy attendance with secure, device-native biometric verification. 
          The modern standard for academic integrity.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-4 animate-in fade-in slide-in-from-bottom-10 duration-1000 delay-300">
          <Link to="/student/check-in" className={cn(buttonVariants({ size: "lg" }), "h-14 px-8 text-lg font-bold rounded-2xl shadow-xl shadow-primary/20 hover:shadow-primary/30 transition-all hover:-translate-y-1")}>
            Start Check-in
          </Link>
          <Link to="/help" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-14 px-8 text-lg font-bold rounded-2xl border-2 hover:bg-secondary transition-all hover:-translate-y-1")}>
            Learn More
          </Link>
        </div>
      </section>

      {/* Portal Cards */}
      <section className={cn("grid gap-8 w-full px-4", isAdmin ? "max-w-6xl sm:grid-cols-3" : "max-w-4xl sm:grid-cols-2")}>
        <Card className="group relative overflow-hidden border-none shadow-2xl shadow-black/5 dark:shadow-white/5 bg-card/50 backdrop-blur-sm hover:bg-card transition-all duration-500 hover:-translate-y-2">
          <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
            <GraduationCap className="w-32 h-32" />
          </div>
          <CardHeader className="relative z-10 pt-8">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-500">
              <GraduationCap className="w-6 h-6 text-primary" />
            </div>
            <CardTitle className="text-2xl font-bold">Student Portal</CardTitle>
            <CardDescription className="text-base font-medium">
              Securely register your biometrics and mark your presence in seconds.
            </CardDescription>
          </CardHeader>
          <CardContent className="relative z-10 flex flex-col gap-3 pb-8">
            <Link to="/student/check-in" className={cn(buttonVariants({ variant: "default" }), "h-12 rounded-xl font-bold")}>
              Check In Now
            </Link>
            <div className="grid grid-cols-2 gap-3">
              <Link to="/student/register" className={cn(buttonVariants({ variant: "secondary" }), "h-12 rounded-xl font-bold text-xs")}>
                Register Device
              </Link>
              <div className="flex flex-col gap-1">
                <Link to="/student/id" className={cn(buttonVariants({ variant: "outline" }), "h-12 w-full rounded-xl font-bold text-xs border-2")}>
                  Student ID
                </Link>
                {savedStudentId && (
                  <Link to="/student/id?reset=true" className="text-[10px] text-center text-muted-foreground hover:text-primary font-bold uppercase tracking-widest transition-colors">
                    Search Another
                  </Link>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="group relative overflow-hidden border-none shadow-2xl shadow-black/5 dark:shadow-white/5 bg-card/50 backdrop-blur-sm hover:bg-card transition-all duration-500 hover:-translate-y-2">
          <div className="absolute top-0 right-0 p-8 opacity-5 group-hover:opacity-10 transition-opacity">
            <User className="w-32 h-32" />
          </div>
          <CardHeader className="relative z-10 pt-8">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-500">
              <User className="w-6 h-6 text-primary" />
            </div>
            <CardTitle className="text-2xl font-bold">Lecturer Portal</CardTitle>
            <CardDescription className="text-base font-medium">
              Launch sessions, monitor attendance, and export detailed reports.
            </CardDescription>
          </CardHeader>
          <CardContent className="relative z-10 pb-8">
            <Link to="/lecturer/login" className={cn(buttonVariants({ variant: "default" }), "h-12 w-full rounded-xl font-bold")}>
              Lecturer Login
            </Link>
          </CardContent>
        </Card>

        {isAdmin && (
          <Card className="group relative overflow-hidden border-none shadow-2xl shadow-black/5 dark:shadow-white/5 bg-primary text-primary-foreground transition-all duration-500 hover:-translate-y-2">
            <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
              <ShieldAlert className="w-32 h-32" />
            </div>
            <CardHeader className="relative z-10 pt-8">
              <div className="w-12 h-12 rounded-2xl bg-white/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-500">
                <ShieldCheck className="w-6 h-6 text-white" />
              </div>
              <CardTitle className="text-2xl font-bold">Admin Portal</CardTitle>
              <CardDescription className="text-base font-medium text-primary-foreground/80">
                System-wide management, student records, and activity monitoring.
              </CardDescription>
            </CardHeader>
            <CardContent className="relative z-10 pb-8">
              <Link to="/admin/dashboard" className={cn(buttonVariants({ variant: "secondary" }), "h-12 w-full rounded-xl font-bold")}>
                Admin Dashboard
              </Link>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Feature Highlights */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-12 w-full max-w-5xl px-4 pt-10">
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-green-500/10 flex items-center justify-center">
            <ShieldCheck className="w-7 h-7 text-green-600" />
          </div>
          <h3 className="font-bold text-lg">Anti-Proxy</h3>
          <p className="text-sm text-muted-foreground font-medium">
            Biometric verification ensures the student is physically present.
          </p>
        </div>
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-blue-500/10 flex items-center justify-center">
            <Fingerprint className="w-7 h-7 text-blue-600" />
          </div>
          <h3 className="font-bold text-lg">Device Native</h3>
          <p className="text-sm text-muted-foreground font-medium">
            Uses built-in Passkeys for a seamless, secure experience.
          </p>
        </div>
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-purple-500/10 flex items-center justify-center">
            <BarChart3 className="w-7 h-7 text-purple-600" />
          </div>
          <h3 className="font-bold text-lg">Real-time Data</h3>
          <p className="text-sm text-muted-foreground font-medium">
            Instant insights and easy CSV exports for academic records.
          </p>
        </div>
      </section>
    </div>
  );
}
