import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, ArrowLeft, Search, Download, Fingerprint, Trash2, Edit, QrCode, Smartphone, GraduationCap } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/lib/supabase';
import { format } from 'date-fns';
import { DEPARTMENTS } from '@/lib/constants';
import { QRCodeSVG } from 'qrcode.react';

export default function RegisteredStudents() {
  const [students, setStudents] = useState<any[]>([]);
  const [filteredStudents, setFilteredStudents] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterDepartment, setFilterDepartment] = useState<string>('All');
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isIDDialogOpen, setIsIDDialogOpen] = useState(false);
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editingStudent, setEditingStudent] = useState<any>(null);
  const [viewingStudent, setViewingStudent] = useState<any>(null);
  const [selectedStudentDetails, setSelectedStudentDetails] = useState<any>(null);
  const [studentToDelete, setStudentToDelete] = useState<any>(null);
  const [editName, setEditName] = useState('');
  const [editMatricNo, setEditMatricNo] = useState('');
  const [editDepartment, setEditDepartment] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const checkUser = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate('/lecturer/login');
        return;
      }
      setIsAdmin(user.email === 'fidelissibe@gmail.com' || user.user_metadata?.role === 'admin');
    };
    checkUser();
    fetchStudents();
  }, [navigate]);

  const fetchStudents = async () => {
    try {
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        navigate('/lecturer/login');
        return;
      }

      const { data, error } = await supabase
        .from('students')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      setStudents(data || []);
      setFilteredStudents(data || []);
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to load students');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let filtered = students;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (student) => 
          student.name?.toLowerCase().includes(query) || 
          student.matric_no?.toLowerCase().includes(query) ||
          student.department?.toLowerCase().includes(query)
      );
    }

    if (filterDepartment !== 'All') {
      filtered = filtered.filter(
        (student) => student.department === filterDepartment
      );
    }

    setFilteredStudents(filtered);
  }, [searchQuery, filterDepartment, students]);

  const handleDeleteStudent = async () => {
    if (!isAdmin || !studentToDelete) return;

    setIsDeleting(studentToDelete.id);
    try {
      const { error } = await supabase
        .from('students')
        .delete()
        .eq('id', studentToDelete.id);

      if (error) throw error;

      toast.success('Student deleted successfully');
      setStudents(students.filter(s => s.id !== studentToDelete.id));
      setIsDeleteDialogOpen(false);
      setStudentToDelete(null);
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to delete student');
    } finally {
      setIsDeleting(null);
    }
  };

  const confirmDelete = (student: any) => {
    if (!isAdmin) {
      toast.error('Only admins can delete students');
      return;
    }
    setStudentToDelete(student);
    setIsDeleteDialogOpen(true);
  };

  const handleEditClick = (student: any) => {
    setEditingStudent(student);
    setEditName(student.name || '');
    setEditMatricNo(student.matric_no || '');
    setEditDepartment(student.department || '');
    setEditNotes(student.notes || '');
    setIsEditDialogOpen(true);
  };

  const handleUpdateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStudent) return;

    setIsUpdating(true);
    try {
      const normalizedMatric = editMatricNo.trim().toUpperCase();
      const { error } = await supabase
        .from('students')
        .update({
          name: editName,
          matric_no: normalizedMatric,
          department: editDepartment,
          notes: editNotes
        })
        .eq('id', editingStudent.id);

      if (error) throw error;

      toast.success('Student updated successfully');
      setStudents(students.map(s => s.id === editingStudent.id ? { ...s, name: editName, matric_no: normalizedMatric, department: editDepartment, notes: editNotes } : s));
      setIsEditDialogOpen(false);
    } catch (err: any) {
      console.error(err);
      toast.error('Failed to update student');
    } finally {
      setIsUpdating(false);
    }
  };

  const handleViewID = (student: any) => {
    setViewingStudent(student);
    setIsIDDialogOpen(true);
  };

  const handleViewDetails = (student: any) => {
    setSelectedStudentDetails(student);
    setIsDetailsDialogOpen(true);
  };

  const downloadStudentQR = () => {
    const svg = document.getElementById('admin-student-qr');
    if (!svg || !viewingStudent) return;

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
        downloadLink.download = `${viewingStudent.matric_no}_qr.png`;
        downloadLink.href = pngFile;
        downloadLink.click();
      }
    };
    
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  const exportToCSV = () => {
    const studentsToExport = filteredStudents;
    
    if (studentsToExport.length === 0) {
      toast.error(`No students to export for the current filters`);
      return;
    }

    const headers = ['Name', 'Matric No', 'Department', 'Registration Date', 'Has Fingerprint'];
    const csvData = studentsToExport.map(student => [
      `"${student.name || 'Unknown'}"`,
      `"${student.matric_no || 'Unknown'}"`,
      `"${student.department || 'Unknown'}"`,
      `"${format(new Date(student.created_at), 'yyyy-MM-dd HH:mm:ss')}"`,
      `"${student.credential_id ? 'Yes' : 'No'}"`
    ]);

    const csvContent = [
      headers.join(','),
      ...csvData.map(row => row.join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    const dateStr = format(new Date(), 'yyyy-MM-dd');
    
    link.setAttribute('href', url);
    link.setAttribute('download', `registered_students_${dateStr}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    toast.success('Students exported successfully');
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center flex-1">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 py-6 space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('/lecturer/dashboard')}>
          <ArrowLeft className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Registered Students</h1>
          <p className="text-muted-foreground">Manage all students in the system</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm font-medium flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4" />
              Search Students
            </div>
            <Badge variant="secondary" className="font-bold">
              {searchQuery ? `${filteredStudents.length} Found` : `${students.length} Registered`}
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, matric no, or department..."
                className="pl-9"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
            <div className="flex items-center gap-2">
              <Select value={filterDepartment} onValueChange={setFilterDepartment}>
                <SelectTrigger className="w-[180px] h-9">
                  <SelectValue placeholder="Filter Dept" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="All">All Departments</SelectItem>
                  {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
              <Button variant="outline" onClick={exportToCSV} disabled={filteredStudents.length === 0}>
                <Download className="w-4 h-4 sm:mr-2" />
                <span className="hidden sm:inline">Export CSV</span>
              </Button>
            </div>
          </div>
          {searchQuery && (
            <p className="text-xs text-muted-foreground font-medium animate-in fade-in slide-in-from-top-1 duration-300">
              Showing {filteredStudents.length} of {students.length} students matching "{searchQuery}"
            </p>
          )}
        </CardContent>
      </Card>

      <Card className="flex-1 flex flex-col overflow-hidden">
        <CardContent className="p-0 flex-1 overflow-auto">
          {filteredStudents.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
              <Fingerprint className="w-12 h-12 mb-4 opacity-20" />
              <p>No students found.</p>
              {searchQuery && <p className="text-sm">Try adjusting your search query.</p>}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student Details</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Registered</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredStudents.map((student) => (
                  <TableRow 
                    key={student.id} 
                    className="cursor-pointer hover:bg-muted/50 transition-colors"
                    onClick={() => handleViewDetails(student)}
                  >
                    <TableCell>
                      <div className="font-medium">{student.name}</div>
                      <div className="text-sm text-muted-foreground">{student.matric_no}</div>
                      {student.credential_id ? (
                        <Badge variant="outline" className="mt-1 text-[10px] bg-green-50 text-green-700 border-green-200">
                          Passkey Enrolled
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="mt-1 text-[10px] bg-yellow-50 text-yellow-700 border-yellow-200">
                          No Passkey
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      {student.department ? (
                        <Badge variant="secondary" className="font-mono text-xs">
                          {student.department}
                        </Badge>
                      ) : (
                        <span className="text-muted-foreground text-sm">-</span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(student.created_at), 'MMM d, yyyy')}
                    </TableCell>
                    <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                      <div className="flex justify-end gap-2">
                        {isAdmin && (
                          <>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-primary hover:text-primary hover:bg-primary/10"
                              onClick={() => handleViewID(student)}
                              title="View Student ID"
                            >
                              <Smartphone className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-primary hover:text-primary hover:bg-primary/10"
                              onClick={() => handleEditClick(student)}
                              title="Edit Student"
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              className="text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => confirmDelete(student)}
                              disabled={isDeleting === student.id}
                            >
                              {isDeleting === student.id ? (
                                <Loader2 className="w-4 h-4 animate-spin" />
                              ) : (
                                <Trash2 className="w-4 h-4" />
                              )}
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Student Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Student Information</DialogTitle>
            <DialogDescription>
              Update the student's personal and academic details.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateStudent} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="editName">Full Name</Label>
              <Input 
                id="editName" 
                value={editName} 
                onChange={(e) => setEditName(e.target.value)} 
                required 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editMatricNo">Matric Number</Label>
              <Input 
                id="editMatricNo" 
                value={editMatricNo} 
                onChange={(e) => setEditMatricNo(e.target.value)} 
                required 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editDept">Department</Label>
              <Select value={editDepartment} onValueChange={setEditDepartment}>
                <SelectTrigger id="editDept">
                  <SelectValue placeholder="Select Department" />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map(d => <SelectItem key={d} value={d}>{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="editNotes">Notes</Label>
              <Input 
                id="editNotes" 
                value={editNotes} 
                onChange={(e) => setEditNotes(e.target.value)} 
                placeholder="Add any notes about this student..."
              />
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={isUpdating}>
                {isUpdating && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Save Changes
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* View ID Dialog */}
      <Dialog open={isIDDialogOpen} onOpenChange={setIsIDDialogOpen}>
        <DialogContent className="sm:max-w-sm rounded-[2rem] overflow-hidden p-0 border-none shadow-2xl">
          {viewingStudent && (
            <div className="flex flex-col">
              <div className="bg-primary p-6 text-primary-foreground text-center space-y-3">
                <div className="w-16 h-16 bg-white/20 rounded-2xl mx-auto flex items-center justify-center backdrop-blur-md">
                  <GraduationCap className="w-8 h-8" />
                </div>
                <div>
                  <h2 className="text-xl font-black tracking-tight uppercase">{viewingStudent.name}</h2>
                  <p className="text-primary-foreground/70 font-bold tracking-widest text-[10px] uppercase">{viewingStudent.matric_no}</p>
                </div>
              </div>
              
              <div className="p-8 flex flex-col items-center space-y-6 bg-white">
                <div className="p-4 bg-white rounded-2xl shadow-lg border-2 border-primary/5">
                  <QRCodeSVG 
                    id="admin-student-qr"
                    value={viewingStudent.matric_no} 
                    size={180}
                    level="H"
                  />
                </div>

                <div className="w-full grid grid-cols-2 gap-3">
                  <div className="bg-muted/50 p-3 rounded-xl">
                    <p className="text-[8px] font-black uppercase tracking-widest text-muted-foreground mb-0.5">Dept</p>
                    <p className="font-bold text-xs truncate">{viewingStudent.department || 'N/A'}</p>
                  </div>
                  <div className="bg-muted/50 p-3 rounded-xl">
                    <p className="text-[8px] font-black uppercase tracking-widest text-muted-foreground mb-0.5">Status</p>
                    <p className="font-bold text-xs text-green-600">Verified</p>
                  </div>
                </div>

                <div className="w-full flex flex-col gap-2">
                  <Button 
                    variant="default" 
                    className="w-full h-11 rounded-xl font-bold"
                    onClick={downloadStudentQR}
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Download QR
                  </Button>
                  <Button 
                    variant="ghost" 
                    className="w-full h-11 rounded-xl font-bold"
                    onClick={() => setIsIDDialogOpen(false)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* View Student Details Dialog */}
      <Dialog open={isDetailsDialogOpen} onOpenChange={setIsDetailsDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl overflow-hidden p-0 border-none shadow-2xl">
          {selectedStudentDetails && (
            <div className="flex flex-col">
              <div className="bg-primary p-6 text-primary-foreground">
                <div className="flex items-center gap-3 mb-2">
                  <div className="bg-white/20 p-2 rounded-xl">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <DialogTitle className="text-2xl font-black tracking-tight">Student Details</DialogTitle>
                </div>
                <p className="text-primary-foreground/80 font-medium">Full profile and academic information.</p>
              </div>
              
              <div className="p-6 space-y-6 bg-card">
                <div className="space-y-4">
                  <div className="space-y-1">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Full Name</p>
                    <p className="text-xl font-bold text-foreground">{selectedStudentDetails.name}</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Matric Number</p>
                      <p className="font-bold">{selectedStudentDetails.matric_no}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Department</p>
                      <p className="font-bold">{selectedStudentDetails.department || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Programme</p>
                      <p className="font-bold">{selectedStudentDetails.programme || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Year of Study</p>
                      <p className="font-bold">{selectedStudentDetails.year_of_study || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Session</p>
                      <p className="font-bold">{selectedStudentDetails.session_year || 'N/A'}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Semester</p>
                      <p className="font-bold">{selectedStudentDetails.semester || 'N/A'}</p>
                    </div>
                  </div>

                  <div className="space-y-1 pt-2 border-t">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Registration Date</p>
                    <p className="font-bold text-sm">
                      {format(new Date(selectedStudentDetails.created_at), 'MMMM d, yyyy • h:mm a')}
                    </p>
                  </div>

                  <div className="space-y-1 pt-2 border-t">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Notes</p>
                    <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-xl italic">
                      {selectedStudentDetails.notes || 'No notes available for this student.'}
                    </p>
                  </div>

                  <div className="space-y-1 pt-2 border-t">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Student ID (UUID)</p>
                    <p className="font-mono text-[10px] text-muted-foreground bg-muted p-2 rounded-lg break-all">
                      {selectedStudentDetails.id}
                    </p>
                  </div>
                </div>

                <div className="pt-4 flex gap-3">
                  <Button 
                    variant="outline" 
                    className="flex-1 rounded-xl font-bold border-2"
                    onClick={() => setIsDetailsDialogOpen(false)}
                  >
                    Close
                  </Button>
                  <Button 
                    className="flex-1 rounded-xl font-black uppercase tracking-widest shadow-lg shadow-primary/20"
                    onClick={() => {
                      setIsDetailsDialogOpen(false);
                      handleEditClick(selectedStudentDetails);
                    }}
                  >
                    <Edit className="w-4 h-4 mr-2" />
                    Edit Student
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent className="rounded-2xl border-none shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black tracking-tight">Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription className="font-medium">
              This action cannot be undone. This will permanently delete <strong>{studentToDelete?.name}</strong> and remove all their attendance records from our servers.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel className="rounded-xl font-bold border-2">Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={(e) => {
                e.preventDefault();
                handleDeleteStudent();
              }}
              className="rounded-xl font-black uppercase tracking-widest bg-destructive text-destructive-foreground hover:bg-destructive/90 shadow-lg shadow-destructive/20"
              disabled={!!isDeleting}
            >
              {isDeleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
              Delete Student
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
