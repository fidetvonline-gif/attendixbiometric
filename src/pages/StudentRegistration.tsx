import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Fingerprint, Loader2, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { ACADEMIC_SESSIONS, SEMESTERS, PROGRAMMES, DEPARTMENTS, YEARS_OF_STUDY } from '@/lib/constants';

// Helper to convert string to Uint8Array
const bufferEncode = (value: string) => new TextEncoder().encode(value);
// Helper to convert ArrayBuffer to Base64
const bufferToBase64url = (buffer: ArrayBuffer) => {
  const bytes = new Uint8Array(buffer);
  let str = '';
  for (const charCode of bytes) {
    str += String.fromCharCode(charCode);
  }
  return btoa(str).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
};

export default function StudentRegistration() {
  const [name, setName] = useState('');
  const [matricNo, setMatricNo] = useState('');
  const [department, setDepartment] = useState('');
  const [sessionYear, setSessionYear] = useState('');
  const [semester, setSemester] = useState('');
  const [programme, setProgramme] = useState('');
  const [yearOfStudy, setYearOfStudy] = useState('');
  
  const [isRegistering, setIsRegistering] = useState(false);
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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegistering) return;
    
    if (isInIframe) {
      toast.error('Please open the app in a new tab to use the biometric scanner.');
      return;
    }
    
    if (!name || !matricNo || !department || !sessionYear || !semester || !programme || !yearOfStudy) {
      toast.error('Please fill in all fields');
      return;
    }

    setIsRegistering(true);
    try {
      // Small delay to let UI update before blocking biometric prompt
      await new Promise(resolve => setTimeout(resolve, 100));

      // 1. Check if student already exists
      const normalizedMatric = matricNo.trim().toUpperCase();
      const { data: existingStudent } = await supabase
        .from('students')
        .select('id')
        .eq('matric_no', normalizedMatric)
        .single();

      if (existingStudent) {
        toast.error('Student with this Matric No is already registered.');
        setIsRegistering(false);
        return;
      }

      // 2. Trigger WebAuthn (Fingerprint/Biometric)
      if (!window.PublicKeyCredential) {
        throw new Error('Biometrics not supported on this device/browser.');
      }

      // Check if platform authenticator is available
      const isPlatformAvailable = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
      
      const userId = crypto.randomUUID();
      const challenge = crypto.getRandomValues(new Uint8Array(32));

      const credential = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp: {
            name: 'Attendix Attendance System',
            id: window.location.hostname,
          },
          user: {
            id: bufferEncode(userId),
            name: normalizedMatric,
            displayName: name,
          },
          pubKeyCredParams: [
            { type: 'public-key', alg: -7 }, // ES256
            { type: 'public-key', alg: -257 } // RS256
          ],
          authenticatorSelection: {
            authenticatorAttachment: isPlatformAvailable ? 'platform' : undefined,
            userVerification: 'required',
            residentKey: 'required',
          },
          timeout: 60000,
          attestation: 'none',
        },
      }) as PublicKeyCredential;

      if (!credential) {
        throw new Error('Registration cancelled or failed.');
      }

      // 3. Save to Supabase
      if (existingStudent) {
        const { error: updateError } = await supabase
          .from('students')
          .update({
            name,
            matric_no: normalizedMatric,
            department,
            session_year: sessionYear,
            semester,
            programme,
            year_of_study: yearOfStudy,
            credential_id: credential.id,
          })
          .eq('id', existingStudent.id);

        if (updateError) throw updateError;
        toast.success('Registration updated successfully!');
      } else {
        const { error: insertError } = await supabase.from('students').insert({
          id: userId,
          name,
          matric_no: normalizedMatric,
          department,
          session_year: sessionYear,
          semester,
          programme,
          year_of_study: yearOfStudy,
          credential_id: credential.id,
        });

        if (insertError) throw insertError;
        localStorage.setItem('attendix_student_id', userId);
        toast.success('Registration successful!');
      }

      navigate('/student/id');
    } catch (err: any) {
      console.error('Registration error:', err);
      if (err.name === 'InvalidStateError' || err.message?.includes('pending')) {
        toast.error('A biometric request is already active. Please check your device or refresh the page.');
      } else if (err.name === 'NotAllowedError') {
        toast.error('Biometric registration cancelled or timed out.');
      } else {
        toast.error(err.message || 'Failed to register.');
      }
    } finally {
      setIsRegistering(false);
    }
  };

  return (
    <div className="flex flex-col items-center justify-center flex-1 py-10">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Register Fingerprint</CardTitle>
          <CardDescription>Enroll your device biometrics for attendance.</CardDescription>
        </CardHeader>
        <form onSubmit={handleRegister}>
          <CardContent className="space-y-4">
            
            {isInIframe && (
              <div className="bg-amber-100 text-amber-900 p-4 rounded-md text-sm flex items-start gap-2 text-left mb-4">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                <p>
                  <strong>Preview Mode Detected:</strong> Biometric scanning is blocked inside this preview window. 
                  Please click the <strong>"Open in new tab"</strong> button at the top right to use this feature.
                </p>
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label htmlFor="name">Full Name</Label>
                <Input 
                  id="name" 
                  placeholder="John Doe" 
                  value={name} 
                  onChange={(e) => setName(e.target.value)} 
                  required 
                  disabled={isInIframe}
                />
              </div>
              <div className="space-y-2 col-span-2">
                <Label htmlFor="matricNo">Matric Number</Label>
                <Input 
                  id="matricNo" 
                  placeholder="CS12345" 
                  value={matricNo} 
                  onChange={(e) => setMatricNo(e.target.value)} 
                  required 
                  disabled={isInIframe}
                />
              </div>

              <div className="space-y-2">
                <Label>Session</Label>
                <Select value={sessionYear} onValueChange={setSessionYear} disabled={isInIframe} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Session" />
                  </SelectTrigger>
                  <SelectContent>
                    {ACADEMIC_SESSIONS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Semester</Label>
                <Select value={semester} onValueChange={setSemester} disabled={isInIframe} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Semester" />
                  </SelectTrigger>
                  <SelectContent>
                    {SEMESTERS.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Programme</Label>
                <Select value={programme} onValueChange={setProgramme} disabled={isInIframe} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Programme" />
                  </SelectTrigger>
                  <SelectContent>
                    {PROGRAMMES.map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Year of Study</Label>
                <Select value={yearOfStudy} onValueChange={setYearOfStudy} disabled={isInIframe} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Year" />
                  </SelectTrigger>
                  <SelectContent>
                    {YEARS_OF_STUDY.map(y => <SelectItem key={y} value={y}>{y}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 col-span-2">
                <Label>Department Option</Label>
                <Select value={department} onValueChange={setDepartment} disabled={isInIframe} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select Department" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-2">
            <Button type="submit" className="w-full" disabled={isRegistering || isInIframe}>
              {isRegistering ? (
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <Fingerprint className="w-4 h-4 mr-2" />
              )}
              {isRegistering ? 'Scanning...' : 'Scan Fingerprint'}
            </Button>
            <Button type="button" variant="ghost" className="w-full" onClick={() => navigate('/')}>
              Back to Home
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  );
}
