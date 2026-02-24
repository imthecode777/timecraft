import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { Subject } from '@/types/timetable';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Plus, Pencil, Trash2, Search, BookOpen } from 'lucide-react';
import { toast } from 'sonner';

const TYPES = ['Theory', 'Lab', 'Activity'] as const;
const CATEGORIES = ['Regular', 'Mentor Hour', 'Skill', 'PT', 'R/M/H', 'Explore Your Interest'] as const;

export default function SubjectsPage() {
  const { data, addSubject, updateSubject, deleteSubject } = useApp();
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Subject | null>(null);
  const [form, setForm] = useState({
    code: '', name: '', weeklyHours: '3', type: 'Theory' as Subject['type'],
    category: 'Regular' as NonNullable<Subject['category']>, requiresConsecutive: false,
  });

  const filtered = data.subjects.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) || s.code.toLowerCase().includes(search.toLowerCase())
  );

  const openAdd = () => {
    setEditing(null);
    setForm({ code: '', name: '', weeklyHours: '3', type: 'Theory', category: 'Regular', requiresConsecutive: false });
    setDialogOpen(true);
  };

  const openEdit = (s: Subject) => {
    setEditing(s);
    setForm({ code: s.code, name: s.name, weeklyHours: String(s.weeklyHours), type: s.type, category: s.category || 'Regular', requiresConsecutive: s.requiresConsecutive });
    setDialogOpen(true);
  };

  const handleSave = () => {
    if (!form.code.trim() || !form.name.trim()) { toast.error('Code and name are required'); return; }
    // Check for duplicate code (excluding current editing subject)
    const duplicate = data.subjects.find(s => s.code.toLowerCase() === form.code.trim().toLowerCase() && s.id !== editing?.id);
    if (duplicate) { toast.error(`Subject code "${form.code.trim()}" already exists`); return; }

    const subject: Subject = {
      id: editing?.id || crypto.randomUUID(),
      code: form.code.trim(),
      name: form.name.trim(),
      weeklyHours: parseInt(form.weeklyHours) || 3,
      type: form.type,
      category: form.category,
      requiresConsecutive: form.type === 'Lab' ? true : form.requiresConsecutive,
      assignedTeachers: editing?.assignedTeachers || [],
    };
    if (editing) { updateSubject(subject); toast.success('Subject updated'); }
    else { addSubject(subject); toast.success('Subject added'); }
    setDialogOpen(false);
  };

  const typeColor = (type: string) => {
    if (type === 'Lab') return 'bg-accent/15 text-accent border-accent/30';
    if (type === 'Activity') return 'bg-warning/15 text-warning border-warning/30';
    return 'bg-primary/10 text-primary border-primary/20';
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg gradient-accent flex items-center justify-center">
              <BookOpen className="h-4 w-4 text-accent-foreground" />
            </div>
            Subjects
          </h1>
          <p className="text-sm text-muted-foreground mt-1">{data.subjects.length} courses configured</p>
        </div>
        <Button onClick={openAdd} className="gradient-primary text-primary-foreground shadow-glow">
          <Plus className="h-4 w-4 mr-2" />Add Subject
        </Button>
      </div>

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? 'Edit' : 'Add'} Subject</DialogTitle>
            <DialogDescription>
              {editing ? 'Update the subject details below.' : 'Fill in the details to create a new course.'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Code</Label><Input value={form.code} onChange={e => setForm(p => ({ ...p, code: e.target.value }))} placeholder="CS201" /></div>
              <div><Label>Weekly Hours</Label><Input type="number" value={form.weeklyHours} onChange={e => setForm(p => ({ ...p, weeklyHours: e.target.value }))} min="1" max="10" /></div>
            </div>
            <div><Label>Name</Label><Input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="Data Structures" /></div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Type</Label>
                <Select value={form.type} onValueChange={(v) => setForm(p => ({ ...p, type: v as Subject['type'], requiresConsecutive: v === 'Lab' ? true : p.requiresConsecutive }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div>
                <Label>Category</Label>
                <Select value={form.category} onValueChange={(v) => setForm(p => ({ ...p, category: v as NonNullable<Subject['category']> }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center justify-between rounded-lg border border-border p-3 bg-muted/30">
              <div>
                <Label className="text-sm">Requires consecutive periods</Label>
                <p className="text-xs text-muted-foreground mt-0.5">Automatically enabled for Lab type</p>
              </div>
              <Switch checked={form.type === 'Lab' ? true : form.requiresConsecutive} disabled={form.type === 'Lab'} onCheckedChange={v => setForm(p => ({ ...p, requiresConsecutive: v }))} />
            </div>
            <Button onClick={handleSave} className="w-full gradient-primary text-primary-foreground">{editing ? 'Update' : 'Add'} Subject</Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input className="pl-10" placeholder="Search subjects..." value={search} onChange={e => setSearch(e.target.value)} />
      </div>

      <Card className="border border-border shadow-card">
        <CardContent className="p-0">
          {data.subjects.length === 0 && !search ? (
            <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
              <div className="h-14 w-14 rounded-2xl bg-accent/10 flex items-center justify-center mb-4">
                <BookOpen className="h-7 w-7 text-accent" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">No subjects yet</h3>
              <p className="text-sm text-muted-foreground max-w-sm mb-4">
                Add your courses and subjects to begin building timetables.
              </p>
              <Button onClick={openAdd} className="gradient-primary text-primary-foreground">
                <Plus className="h-4 w-4 mr-2" />Add First Subject
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/40">
                  <TableHead>Code</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Hours/Week</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="w-24">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow><TableCell colSpan={6} className="text-center py-12 text-muted-foreground">No matching subjects found.</TableCell></TableRow>
                ) : filtered.map(s => (
                  <TableRow key={s.id} className="hover:bg-muted/30 transition-colors">
                    <TableCell className="font-mono text-sm text-foreground">{s.code}</TableCell>
                    <TableCell className="font-medium text-foreground">{s.name}</TableCell>
                    <TableCell><Badge className={`${typeColor(s.type)} border font-normal`}>{s.type}{s.requiresConsecutive && s.type !== 'Lab' ? ' ⏩' : ''}</Badge></TableCell>
                    <TableCell className="font-mono text-sm">{s.weeklyHours}</TableCell>
                    <TableCell><Badge variant="outline" className="text-xs font-normal">{s.category || 'Regular'}</Badge></TableCell>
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
                              <AlertDialogDescription>This will permanently remove this subject and unlink it from all sections. This action cannot be undone.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={() => { deleteSubject(s.id); toast.success('Subject deleted'); }} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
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
