import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Section } from '@/types/timetable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Search, Layers, BookOpen, X } from 'lucide-react';
import { toast } from 'sonner';

export default function SectionsPage() {
  const { data, addSection, updateSection, deleteSection } = useApp();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [subjectDialogOpen, setSubjectDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Section | null>(null);
  const [managingSection, setManagingSection] = useState<Section | null>(null);
  const [form, setForm] = useState({ name: '', semester: '4', department: 'CSE', academicYear: '2025-26' });
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [selectedTeacherIds, setSelectedTeacherIds] = useState<string[]>([]);

  const filtered = data.sections.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) || s.department.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => { setEditing(null); setForm({ name: '', semester: '4', department: 'CSE', academicYear: '2025-26' }); setDialogOpen(true); };
  const openEdit = (s: Section) => { setEditing(s); setForm({ name: s.name, semester: String(s.semester), department: s.department, academicYear: s.academicYear }); setDialogOpen(true); };

  const handleSave = () => {
    if (!form.name.trim()) { toast.error('Section name is required'); return; }
    const section: Section = {
      id: editing?.id || crypto.randomUUID(),
      name: form.name.trim(),
      semester: parseInt(form.semester) || 4,
      department: form.department.trim(),
      academicYear: form.academicYear.trim(),
      assignedSubjects: editing?.assignedSubjects || [],
    };
    if (editing) { updateSection(section); toast.success('Section updated'); }
    else { addSection(section); toast.success('Section added'); }
    setDialogOpen(false);
  };

  const openSubjectManager = (s: Section) => { setManagingSection(s); setSelectedSubjectId(''); setSelectedTeacherIds([]); setSubjectDialogOpen(true); };

  const handleAddSubject = () => {
    if (!managingSection || !selectedSubjectId) { toast.error('Please select a subject'); return; }
    if (managingSection.assignedSubjects.some(a => a.subjectId === selectedSubjectId)) { toast.error('Subject already assigned'); return; }
    const updated: Section = {
      ...managingSection,
      assignedSubjects: [...managingSection.assignedSubjects, { subjectId: selectedSubjectId, teacherIds: selectedTeacherIds }],
    };
    updateSection(updated);
    setManagingSection(updated);
    setSelectedSubjectId('');
    setSelectedTeacherIds([]);
    toast.success('Subject assigned');
  };

  const handleRemoveSubject = (subjectId: string) => {
    if (!managingSection) return;
    const updated: Section = { ...managingSection, assignedSubjects: managingSection.assignedSubjects.filter(a => a.subjectId !== subjectId) };
    updateSection(updated);
    setManagingSection(updated);
    toast.success('Subject removed');
  };

  const getSubjectName = (id: string) => data.subjects.find(s => s.id === id)?.name || 'Unknown';
  const getSubjectCode = (id: string) => data.subjects.find(s => s.id === id)?.code || '—';
  const getTeacherName = (id: string) => data.teachers.find(t => t.id === id)?.name || 'Unknown';

  const availableSubjects = data.subjects.filter(s => !managingSection?.assignedSubjects.some(a => a.subjectId === s.id));

  const toggleTeacher = (teacherId: string) => {
    setSelectedTeacherIds(prev => prev.includes(teacherId) ? prev.filter(id => id !== teacherId) : [...prev, teacherId]);
  };

  const eligibleTeachers = selectedSubjectId
    ? data.teachers.filter(t => t.subjectExpertise.includes(selectedSubjectId))
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg gradient-warm flex items-center justify-center">
              <Layers className="h-4 w-4 text-primary-foreground" />
            </div>
            Sections
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{data.sections.length} class sections defined</p>
        </div>
        <Button onClick={openAdd} className="gradient-primary text-primary-foreground shadow-glow">
          <Plus className="h-4 w-4 mr-2" />Add Section
        </Button>
      </div>

      {/* Add/Edit Section Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit' : 'Add'} Section</DialogTitle>
            <DialogDescription>{editing ? 'Update the section details below.' : 'Fill in the details to create a new section.'}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div><Label>Section Name</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="S4 CSE B" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Semester</Label><Input type="number" value={form.semester} onChange={e => setForm(p => ({ ...p, semester: e.target.value }))} min="1" max="8" /></div>
              <div><Label>Department</Label><Input value={form.department} onChange={e => setForm(p => ({ ...p, department: e.target.value }))} placeholder="CSE" /></div>
            </div>
            <div><Label>Academic Year</Label><Input value={form.academicYear} onChange={e => setForm(p => ({ ...p, academicYear: e.target.value }))} placeholder="2025-26" /></div>
            <Button onClick={handleSave} className="w-full gradient-primary text-primary-foreground">{editing ? 'Update' : 'Add'} Section</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Subject Assignment Dialog */}
      <Dialog open={subjectDialogOpen} onOpenChange={setSubjectDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Manage Subjects — {managingSection?.name}</DialogTitle>
            <DialogDescription>Assign subjects and teachers to this section.</DialogDescription>
          </DialogHeader>
          <div className="space-y-5 pt-2">
            {managingSection && managingSection.assignedSubjects.length > 0 && (
              <div className="space-y-2">
                <Label className="text-xs uppercase tracking-wider text-muted-foreground">Assigned Subjects</Label>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {managingSection.assignedSubjects.map(a => (
                    <div key={a.subjectId} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/50 border border-border">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{getSubjectName(a.subjectId)}</p>
                        <p className="text-xs text-muted-foreground">
                          {getSubjectCode(a.subjectId)} · {a.teacherIds.length > 0 ? a.teacherIds.map(getTeacherName).join(', ') : 'No teachers'}
                        </p>
                      </div>
                      <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => handleRemoveSubject(a.subjectId)}>
                        <X className="h-3.5 w-3.5 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="space-y-3 border-t border-border pt-4">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground">Add Subject</Label>
              {data.subjects.length === 0 ? (
                <p className="text-sm text-muted-foreground p-3 rounded-lg border border-dashed border-border bg-muted/30">No subjects created yet. Add subjects first.</p>
              ) : availableSubjects.length === 0 ? (
                <p className="text-sm text-muted-foreground">All subjects have been assigned.</p>
              ) : (
                <>
                  <Select value={selectedSubjectId} onValueChange={(val) => { setSelectedSubjectId(val); setSelectedTeacherIds([]); }}>
                    <SelectTrigger><SelectValue placeholder="Select a subject" /></SelectTrigger>
                    <SelectContent>{availableSubjects.map(s => <SelectItem key={s.id} value={s.id}>{s.code} — {s.name}</SelectItem>)}</SelectContent>
                  </Select>
                  {selectedSubjectId && (
                    <div className="space-y-2">
                      <Label className="text-xs text-muted-foreground">Assign Teachers (optional)</Label>
                      {data.teachers.length === 0 ? (
                        <p className="text-xs text-muted-foreground">No teachers available.</p>
                      ) : (
                        <div className="space-y-1.5 max-h-32 overflow-y-auto">
                          {data.teachers.map(t => (
                            <label key={t.id} className="flex items-center gap-2 px-2 py-1.5 rounded-md hover:bg-muted/50 cursor-pointer transition-colors">
                              <Checkbox checked={selectedTeacherIds.includes(t.id)} onCheckedChange={() => toggleTeacher(t.id)} />
                              <span className="text-sm">{t.name}</span>
                              {eligibleTeachers.some(et => et.id === t.id) && (
                                <Badge variant="outline" className="text-[10px] ml-auto">Expert</Badge>
                              )}
                            </label>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                  <Button onClick={handleAddSubject} disabled={!selectedSubjectId} className="w-full gradient-primary text-primary-foreground">
                    <Plus className="h-4 w-4 mr-2" />Assign Subject
                  </Button>
                </>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-10" placeholder="Search sections..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <Card className="border border-border shadow-card">
        <CardContent className="p-0">
          {data.sections.length === 0 && !search ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <div className="h-14 w-14 rounded-2xl bg-warning/10 flex items-center justify-center mb-4">
                <Layers className="h-7 w-7 text-warning" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">No sections yet</h3>
              <p className="text-sm text-muted-foreground max-w-sm mb-4">
                Create class sections and assign subjects to start generating timetables.
              </p>
              <Button onClick={openAdd} className="gradient-primary text-primary-foreground">
                <Plus className="h-4 w-4 mr-2" />Add First Section
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>Section</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Semester</TableHead>
                  <TableHead>Academic Year</TableHead>
                  <TableHead>Subjects</TableHead>
                  <TableHead className="w-32">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">No sections found.</TableCell></TableRow>
                ) : filtered.map(s => (
                  <TableRow key={s.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="font-medium text-foreground">{s.name}</TableCell>
                    <TableCell><Badge variant="secondary" className="font-normal">{s.department}</Badge></TableCell>
                    <TableCell className="text-sm">S{s.semester}</TableCell>
                    <TableCell className="text-sm text-muted-foreground">{s.academicYear}</TableCell>
                    <TableCell>
                      <Button variant="outline" size="sm" className="h-7 text-xs gap-1.5" onClick={() => openSubjectManager(s)}>
                        <BookOpen className="h-3 w-3" />{s.assignedSubjects.length} subjects
                      </Button>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(s)}><Pencil className="h-3.5 w-3.5" /></Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8"><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete "{s.name}"?</AlertDialogTitle>
                              <AlertDialogDescription>This will permanently remove this section and its subject assignments. This action cannot be undone.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => { deleteSection(s.id); toast.success('Section deleted'); }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
