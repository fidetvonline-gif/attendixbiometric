import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, ArrowLeft, User, GraduationCap, ShieldCheck, Download, Search } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { toast } from 'sonner';

export default function StudentID() {
  const [student, setStudent] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchMatric, setSearchMatric] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleResetEvent = () => {
      setStudent(null);
      setSearchMatric('');
      localStorage.removeItem('attendix_student_id');
      toast.info('ID cleared. You can now search for another student.');
    };

    window.addEventListener('attendix-reset-id', handleResetEvent);
    return () => window.removeEventListener('attendix-reset-id', handleResetEvent);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shouldReset = params.get('reset') === 'true';
    
    if (shouldReset) {
      localStorage.removeItem('attendix_student_id');
      setIsLoading(false);
      return;
    }

    const studentId = localStorage.getItem('attendix_student_id');
    if (studentId) {
      fetchStudent(studentId);
    } else {
      setIsLoading(false);
    }
  }, []);

  const fetchStudent = async (id: string) => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .eq('id', id)
        .single();

      if (error) throw error;
      setStudent(data);
      localStorage.setItem('attendix_student_id', data.id);
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to load student record');
    } finally {
      setIsLoading(false);
    }
  };

  const handleFindID = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchMatric.trim()) return;

    setIsSearching(true);
    try {
      const { data, error } = await supabase
        .from('students')
        .select('*')
        .ilike('matric_no', searchMatric.trim())
        .maybeSingle();

      if (error || !data) {
        toast.error('No student found with this Matric Number');
        return;
      }

      setStudent(data);
      localStorage.setItem('attendix_student_id', data.id);
      toast.success('Student ID found and saved to this device');
    } catch (err: any) {
      console.error(err);
      toast.error('Error searching for student');
    } finally {
      setIsSearching(false);
    }
  };

  const downloadQR = () => {
    const svg = document.getElementById('student-qr');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      canvas.width = img.width + 40;
      canvas.height = img.height + 40;
      if (ctx) {
        ctx.fillStyle = 'white';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 20, 20);
        const pngFile = canvas.toDataURL('image/png');
        const downloadLink = document.createElement('a');
        downloadLink.download = `${student?.matric_no}_qr.png`;
        downloadLink.href = pngFile;
        downloadLink.click();
      }
    };
    
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center flex-1">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="flex flex-col items-center justify-center flex-1 py-12 px-4 space-y-8 animate-in fade-in duration-700">
        <div className="w-full max-w-md">
          <Button variant="ghost" className="mb-6 font-bold" onClick={() => navigate('/')}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back to Home
          </Button>

          <Card className="border-none shadow-2xl shadow-black/10 overflow-hidden rounded-[2rem] bg-card/50 backdrop-blur-sm">
            <CardHeader className="text-center pb-2">
              <div className="w-16 h-16 bg-primary/10 rounded-2xl mx-auto flex items-center justify-center mb-4">
                <GraduationCap className="w-8 h-8 text-primary" />
              </div>
              <CardTitle className="text-2xl font-black tracking-tight">Student ID</CardTitle>
              <CardDescription className="font-medium">
                Enter your Matric Number to retrieve your student ID on this device.
              </CardDescription>
            </CardHeader>
            <CardContent className="p-8">
              <form onSubmit={handleFindID} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="matric" className="font-bold text-xs uppercase tracking-widest text-muted-foreground">Matric Number</Label>
                  <Input 
                    id="matric" 
                    placeholder="e.g. CS12345" 
                    className="rounded-xl h-12 border-2 text-lg font-bold uppercase"
                    value={searchMatric}
                    onChange={(e) => setSearchMatric(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" className="w-full h-12 rounded-xl font-black uppercase tracking-widest" disabled={isSearching}>
                  {isSearching ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Search className="w-4 h-4 mr-2" />}
                  Retrieve ID
                </Button>
              </form>
              <div className="mt-6 text-center">
                <p className="text-sm text-muted-foreground font-medium">
                  Not registered yet? <Button variant="link" className="p-0 h-auto font-bold text-primary" onClick={() => navigate('/student/register')}>Register here</Button>
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center flex-1 py-12 space-y-8 animate-in fade-in duration-700">
      <div className="w-full max-w-md px-4">
        <Button variant="ghost" className="mb-6 font-bold" onClick={() => navigate('/')}>
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Home
        </Button>

        <Card className="border-none shadow-2xl shadow-black/10 overflow-hidden rounded-[2rem] bg-card/50 backdrop-blur-sm">
          <div className="bg-primary p-8 text-primary-foreground text-center space-y-4 relative">
            <Button 
              variant="ghost" 
              size="icon" 
              className="absolute top-4 right-4 text-primary-foreground/50 hover:text-primary-foreground hover:bg-white/10 rounded-full"
              onClick={() => {
                setStudent(null);
                setSearchMatric('');
                localStorage.removeItem('attendix_student_id');
              }}
              title="Search for another ID"
            >
              <Search className="w-5 h-5" />
            </Button>
            <div className="w-20 h-20 bg-white/20 rounded-3xl mx-auto flex items-center justify-center backdrop-blur-md">
              <GraduationCap className="w-10 h-10" />
            </div>
            <div>
              <h2 className="text-2xl font-black tracking-tight uppercase">{student.name}</h2>
              <p className="text-primary-foreground/70 font-bold tracking-widest text-xs uppercase">{student.matric_no}</p>
            </div>
          </div>
          
          <CardContent className="p-8 flex flex-col items-center space-y-8">
            <div className="p-6 bg-white rounded-[2rem] shadow-xl shadow-black/5 border-4 border-primary/5">
              <QRCodeSVG 
                id="student-qr"
                value={student.matric_no} 
                size={200}
                level="H"
                includeMargin={false}
                imageSettings={{
                  src: "/vite.svg",
                  x: undefined,
                  y: undefined,
                  height: 40,
                  width: 40,
                  excavate: true,
                }}
              />
            </div>

            <div className="w-full space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-muted/50 p-4 rounded-2xl">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Department</p>
                  <p className="font-bold text-sm truncate">{student.department || 'N/A'}</p>
                </div>
                <div className="bg-muted/50 p-4 rounded-2xl">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">Status</p>
                  <div className="flex items-center gap-1.5 text-green-600 font-bold text-sm">
                    <ShieldCheck className="w-4 h-4" />
                    Verified
                  </div>
                </div>
              </div>

              <Button 
                variant="outline" 
                className="w-full h-12 rounded-xl font-bold border-2"
                onClick={downloadQR}
              >
                <Download className="w-4 h-4 mr-2" />
                Download QR Code
              </Button>

              <Button 
                variant="ghost" 
                className="w-full h-12 rounded-xl font-bold text-muted-foreground hover:text-primary"
                onClick={() => {
                  setStudent(null);
                  setSearchMatric('');
                  localStorage.removeItem('attendix_student_id');
                }}
              >
                <Search className="w-4 h-4 mr-2" />
                Search for another ID
              </Button>
            </div>

            <p className="text-center text-[10px] text-muted-foreground font-medium uppercase tracking-widest px-4">
              Show this QR code to your lecturer if biometric verification is unavailable.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
