import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Teacher } from '@/types/timetable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Search, Users, BookOpen } from 'lucide-react';
import { toast } from 'sonner';

export default function TeachersPage() {
  const { data, addTeacher, updateTeacher, deleteTeacher } = useApp();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Teacher | null>(null);
  const [form, setForm] = useState({ name: '', maxLoad: '20', selectedSubjectIds: [] as string[] });

  const filtered = data.teachers.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.subjectExpertise.some(sid => {
      const sub = data.subjects.find(s => s.id === sid);
      return sub && (sub.name.toLowerCase().includes(search.toLowerCase()) || sub.code.toLowerCase().includes(search.toLowerCase()));
    })
  );

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', maxLoad: '20', selectedSubjectIds: [] });
    setDialogOpen(true);
  };

  const openEdit = (t: Teacher) => {
    setEditing(t);
    setForm({ name: t.name, maxLoad: String(t.maxWeeklyLoad), selectedSubjectIds: [...t.subjectExpertise] });
    setDialogOpen(true);
  };

  const toggleSubject = (subjectId: string) => {
    setForm(prev => ({
      ...prev,
      selectedSubjectIds: prev.selectedSubjectIds.includes(subjectId)
        ? prev.selectedSubjectIds.filter(id => id !== subjectId)
        : [...prev.selectedSubjectIds, subjectId],
    }));
  };

  const handleSave = () => {
    if (!form.name.trim()) { toast.error('Name is required'); return; }
    const teacher: Teacher = {
      id: editing?.id || crypto.randomUUID(),
      name: form.name.trim(),
      subjectExpertise: form.selectedSubjectIds,
      maxWeeklyLoad: parseInt(form.maxLoad) || 20,
      availability: editing?.availability || {},
    };
    if (editing) { updateTeacher(teacher); toast.success('Teacher updated'); }
    else { addTeacher(teacher); toast.success('Teacher added'); }
    setDialogOpen(false);
  };

  const getSubjectName = (id: string) => data.subjects.find(s => s.id === id)?.name || id;
  const getSubjectCode = (id: string) => data.subjects.find(s => s.id === id)?.code || '';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg gradient-primary flex items-center justify-center">
              <Users className="h-4 w-4 text-primary-foreground" />
            </div>
            Teachers
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{data.teachers.length} faculty members registered</p>
        </div>
        <Button onClick={openAdd} className="gradient-primary text-primary-foreground shadow-glow">
          <Plus className="h-4 w-4 mr-2" />Add Teacher
        </Button>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit' : 'Add'} Teacher</DialogTitle>
            <DialogDescription>
              {editing ? 'Update the teacher details below.' : 'Fill in the details to register a new faculty member.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <Label>Full Name</Label>
              <Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Dr. John Smith" />
            </div>
            <div>
              <Label>Max Weekly Load (hours)</Label>
              <Input type="number" value={form.maxLoad} onChange={e => setForm(p => ({ ...p, maxLoad: e.target.value }))} min="1" max="40" />
            </div>
            <div>
              <Label className="text-sm">Subject Expertise</Label>
              {data.subjects.length === 0 ? (
                <p className="text-sm text-muted-foreground mt-1.5 p-3 rounded-lg border border-dashed border-border bg-muted/30">
                  No subjects created yet. Add subjects first, then assign expertise.
                </p>
              ) : (
                <div className="space-y-1.5 max-h-40 overflow-y-auto mt-1.5 border border-border rounded-lg p-2">
                  {data.subjects.map(s => (
                    <label key={s.id} className="flex items-center gap-2.5 px-2 py-1.5 rounded-md hover:bg-muted/50 cursor-pointer transition-colors">
                      <Checkbox
                        checked={form.selectedSubjectIds.includes(s.id)}
                        onCheckedChange={() => toggleSubject(s.id)}
                      />
                      <span className="text-sm flex-1">{s.name}</span>
                      <Badge variant="outline" className="text-[10px] font-mono">{s.code}</Badge>
                    </label>
                  ))}
                </div>
              )}
            </div>
            <Button onClick={handleSave} className="w-full gradient-primary text-primary-foreground">
              {editing ? 'Update' : 'Add'} Teacher
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-10" placeholder="Search teachers..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <Card className="border border-border shadow-card">
        <CardContent className="p-0">
          {data.teachers.length === 0 && !search ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
                <Users className="h-7 w-7 text-primary" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">No teachers yet</h3>
              <p className="text-sm text-muted-foreground max-w-sm mb-4">
                Add your faculty members to get started with timetable generation.
              </p>
              <Button onClick={openAdd} className="gradient-primary text-primary-foreground">
                <Plus className="h-4 w-4 mr-2" />Add First Teacher
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>Name</TableHead>
                  <TableHead>Expertise</TableHead>
                  <TableHead>Max Load</TableHead>
                  <TableHead className="w-24">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="text-center py-12 text-muted-foreground">No matching teachers found.</TableCell></TableRow>
                ) : filtered.map(t => (
                  <TableRow key={t.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="font-medium text-foreground">{t.name}</TableCell>
                    <TableCell>
                      <div className="flex flex-wrap gap-1">
                        {t.subjectExpertise.length === 0 ? (
                          <span className="text-xs text-muted-foreground italic">No expertise set</span>
                        ) : t.subjectExpertise.map(sid => (
                          <Badge key={sid} variant="secondary" className="text-xs font-normal">
                            {getSubjectCode(sid) || getSubjectName(sid)}
                          </Badge>
                        ))}
                      </div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="font-mono text-xs">{t.maxWeeklyLoad}h/wk</Badge></TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(t)}>
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8"><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Delete "{t.name}"?</AlertDialogTitle>
                              <AlertDialogDescription>This will permanently remove this teacher. This action cannot be undone.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => { deleteTeacher(t.id); toast.success('Teacher deleted'); }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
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
