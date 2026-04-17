import { BrowserRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { Toaster } from 'sonner';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import Home from './pages/Home';
import StudentRegistration from './pages/StudentRegistration';
import StudentCheckIn from './pages/StudentCheckIn';
import StudentID from './pages/StudentID';
import LecturerLogin from './pages/LecturerLogin';
import LecturerDashboard from './pages/LecturerDashboard';
import ClassSession from './pages/ClassSession';
import AttendanceHistory from './pages/AttendanceHistory';
import RegisteredStudents from './pages/RegisteredStudents';
import StudentAnalytics from './pages/StudentAnalytics';
import AdminDashboard from './pages/AdminDashboard';
import AdminRoute from './components/AdminRoute';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import Help from './pages/Help';
import { Fingerprint, HelpCircle, ShieldCheck } from 'lucide-react';

function AppContent() {
  const [isAdmin, setIsAdmin] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const checkAdmin = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      const isUserAdmin = user?.email === 'fidelissibe@gmail.com' || user?.user_metadata?.role === 'admin';
      setIsAdmin(!!isUserAdmin);
    };

    checkAdmin();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const isUserAdmin = session?.user?.email === 'fidelissibe@gmail.com' || session?.user?.user_metadata?.role === 'admin';
      setIsAdmin(!!isUserAdmin);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleIDClick = () => {
    if (location.pathname === '/student/id') {
      window.dispatchEvent(new CustomEvent('attendix-reset-id'));
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 flex flex-col font-sans">
      <header className="glass sticky top-0 z-50 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-xl tracking-tight hover:opacity-90 transition-opacity">
            <div className="bg-primary p-1.5 rounded-xl shadow-sm">
              <Fingerprint className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="bg-gradient-to-br from-foreground to-foreground/70 bg-clip-text text-transparent">Attendix</span>
          </Link>
          <nav className="hidden sm:flex items-center gap-6">
            <Link to="/help" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Help</Link>
            <Link 
              to="/student/id" 
              onClick={handleIDClick}
              className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
            >
              Student ID
            </Link>
            {isAdmin && (
              <Link to="/admin/dashboard" className="text-sm font-bold text-primary flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary/5 hover:bg-primary/10 transition-all">
                <ShieldCheck className="w-4 h-4" />
                Admin
              </Link>
            )}
            <Link to="/lecturer/login" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Lecturer Portal</Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 flex flex-col max-w-5xl mx-auto w-full p-4 pb-12">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/student/register" element={<StudentRegistration />} />
          <Route path="/student/check-in" element={<StudentCheckIn />} />
          <Route path="/student/id" element={<StudentID />} />
          <Route path="/lecturer/login" element={<LecturerLogin />} />
          <Route path="/lecturer/dashboard" element={<LecturerDashboard />} />
          <Route path="/lecturer/session/:sessionId" element={<ClassSession />} />
          <Route path="/lecturer/history" element={<AttendanceHistory />} />
          <Route path="/lecturer/students" element={<RegisteredStudents />} />
          <Route path="/lecturer/analytics/:classId" element={<StudentAnalytics />} />
          <Route path="/admin/dashboard" element={
            <AdminRoute>
              <AdminDashboard />
            </AdminRoute>
          } />
          <Route path="/help" element={<Help />} />
        </Routes>
      </main>

      <footer className="py-12 bg-white border-t border-neutral-200 mt-auto dark:bg-neutral-950 dark:border-neutral-800">
        <div className="max-w-5xl mx-auto px-4 flex flex-col gap-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
            <div className="flex flex-col items-center md:items-start gap-4">
              <Link to="/" className="flex items-center gap-2 font-bold text-xl">
                <div className="bg-primary p-1.5 rounded-xl shadow-sm">
                  <Fingerprint className="w-5 h-5 text-primary-foreground" />
                </div>
                <span>Attendix</span>
              </Link>
              <p className="text-sm text-muted-foreground text-center md:text-left max-w-xs">
                Secure biometric attendance management system for modern institutions. 
                Eliminate proxy attendance with ease.
              </p>
            </div>
            
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 md:justify-end">
              <div className="flex flex-col gap-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Support</p>
                <Link to="/help" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Help & FAQ</Link>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Student</p>
                <Link 
                  to="/student/id" 
                  onClick={handleIDClick}
                  className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors"
                >
                  Student ID
                </Link>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Enroll</p>
                <Link to="/student/register" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Register</Link>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Action</p>
                <Link to="/student/check-in" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">Check-in</Link>
              </div>
              <div className="flex flex-col gap-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Contact</p>
                <a href="mailto:help.fidetv@gmail.com" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors truncate max-w-[120px]">Email</a>
                <a href="https://wa.me/2348108889805" target="_blank" rel="noopener noreferrer" className="text-sm font-medium text-muted-foreground hover:text-primary transition-colors">WhatsApp</a>
              </div>
            </div>
          </div>

          <div className="pt-8 border-t border-neutral-100 dark:border-neutral-900 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-muted-foreground">© 2026 Attendix System. All rights reserved.</p>
            <p className="text-xs font-medium">
              Made by <span className="bg-gradient-to-r from-primary to-primary/60 bg-clip-text text-transparent font-bold">Fidetvmedia Studio</span>
            </p>
          </div>
        </div>
      </footer>
      <Toaster position="top-center" />
      <PWAInstallPrompt />
    </div>
  );
}

export default function App() {
  return (
    <Router>
      <AppContent />
    </Router>
  );
}
