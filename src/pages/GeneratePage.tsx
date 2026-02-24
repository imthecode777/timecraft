import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { generateTimetable } from '@/lib/timetableEngine';
import { GeneratedTimetable } from '@/types/timetable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Calendar, Zap, RefreshCw, Download, AlertTriangle, CheckCircle, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

export default function GeneratePage() {
  const { data, addTimetable, deleteTimetable } = useApp();
  const navigate = useNavigate();
  const [selectedSection, setSelectedSection] = useState('');
  const [selectedTimetable, setSelectedTimetable] = useState<GeneratedTimetable | null>(null);
  const [diagnostics, setDiagnostics] = useState<string[]>([]);

  const section = data.sections.find(s => s.id === selectedSection);

  const handleGenerate = () => {
    if (!section) { toast.error('Select a section'); return; }
    if (section.assignedSubjects.length === 0) { toast.error('No subjects assigned to this section. Go to Sections → Manage Subjects first.'); return; }
    const result = generateTimetable({
      section, subjects: data.subjects, teachers: data.teachers,
      periodConfig: data.periodConfig, existingTimetables: data.timetables, collegeName: data.collegeName,
    });
    if (result.timetable) {
      addTimetable(result.timetable);
      setSelectedTimetable(result.timetable);
      if (result.success) toast.success('Timetable generated successfully!');
      else toast.warning('Generated with warnings');
    }
    setDiagnostics(result.diagnostics || []);
  };

  const handleRegenerate = () => { if (selectedTimetable) deleteTimetable(selectedTimetable.id); handleGenerate(); };

  const handleExportPDF = () => {
    if (!selectedTimetable || !section) return;
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const subjectMap = Object.fromEntries(data.subjects.map(s => [s.id, s]));
    const teacherMap = Object.fromEntries(data.teachers.map(t => [t.id, t]));
    let tableRows = '';
    for (const day of data.periodConfig.workingDays) {
      const cells = (selectedTimetable.grid[day] || []).map(cell => {
        if (cell.isBreak) return `<td style="background:#f3f4f6;text-align:center;padding:8px;border:1px solid #000;font-style:italic;">${cell.breakType || 'Break'}</td>`;
        if (cell.subjectId) {
          const sub = subjectMap[cell.subjectId];
          const tNames = (cell.teacherIds || []).map(tid => teacherMap[tid]?.name || '').join(', ');
          return `<td style="padding:8px;border:1px solid #000;text-align:center;"><strong>${sub?.code || ''}</strong><br/><small>${sub?.name || ''}</small><br/><small>${tNames}</small></td>`;
        }
        return '<td style="border:1px solid #000;padding:8px;"></td>';
      }).join('');
      tableRows += `<tr><td style="border:1px solid #000;padding:8px;font-weight:bold;">${day}</td>${cells}</tr>`;
    }
    const periodHeaders = data.periodConfig.periods.map(p =>
      `<th style="border:1px solid #000;padding:8px;text-align:center;background:#e5e7eb;">${p.isBreak ? (p.breakType || 'Break') : `P${p.period}`}<br/><small>${p.startTime}-${p.endTime}</small></th>`
    ).join('');
    const usedSubjects = new Set<string>();
    Object.values(selectedTimetable.grid).forEach(cells => cells.forEach(c => { if (c.subjectId) usedSubjects.add(c.subjectId); }));
    let summaryRows = '';
    usedSubjects.forEach(sid => {
      const sub = subjectMap[sid]; let hours = 0;
      Object.values(selectedTimetable.grid).forEach(cells => cells.forEach(c => { if (c.subjectId === sid) hours++; }));
      const tNames = sub?.assignedTeachers.map(tid => teacherMap[tid]?.name || '').join(', ') || '';
      summaryRows += `<tr><td style="border:1px solid #000;padding:6px;">${sub?.code}</td><td style="border:1px solid #000;padding:6px;">${sub?.name}</td><td style="border:1px solid #000;padding:6px;">${tNames}</td><td style="border:1px solid #000;padding:6px;text-align:center;">${hours}</td></tr>`;
    });
    printWindow.document.write(`<html><head><title>Timetable - ${section.name}</title><style>body{font-family:Arial,sans-serif;padding:40px;}table{border-collapse:collapse;width:100%;}@media print{body{padding:20px;}}</style></head><body>
      <div style="text-align:center;margin-bottom:30px;"><h2 style="margin:0;">${data.collegeName}</h2><p style="margin:4px 0;">Department of ${section.department} | Semester ${section.semester} | ${section.academicYear}</p><p style="margin:4px 0;font-weight:bold;">Section: ${section.name}</p></div>
      <table><thead><tr><th style="border:1px solid #000;padding:8px;background:#d1d5db;">Day</th>${periodHeaders}</tr></thead><tbody>${tableRows}</tbody></table>
      <h3 style="margin-top:30px;">Subject - Faculty Summary</h3>
      <table><thead><tr><th style="border:1px solid #000;padding:6px;background:#e5e7eb;">Code</th><th style="border:1px solid #000;padding:6px;background:#e5e7eb;">Subject</th><th style="border:1px solid #000;padding:6px;background:#e5e7eb;">Faculty</th><th style="border:1px solid #000;padding:6px;background:#e5e7eb;">Hours</th></tr></thead><tbody>${summaryRows}</tbody></table>
      <div style="margin-top:60px;display:flex;justify-content:space-between;"><div style="text-align:center;"><div style="border-top:1px solid #000;width:200px;padding-top:8px;">HOD</div></div><div style="text-align:center;"><div style="border-top:1px solid #000;width:200px;padding-top:8px;">Principal</div></div></div>
    </body></html>`);
    printWindow.document.close(); printWindow.print();
  };

  const cellColor = (cell: { isBreak?: boolean; isLab?: boolean; subjectId?: string }) => {
    if (cell.isBreak) return 'bg-muted/50 text-muted-foreground';
    if (!cell.subjectId) return '';
    if (cell.isLab) return 'bg-accent/10 border-accent/20';
    return 'bg-primary/5 border-primary/15';
  };

  const existingForSection = data.timetables.filter(tt => tt.sectionId === selectedSection);

  // Empty state checks
  const hasNoSections = data.sections.length === 0;
  const hasNoSubjects = data.subjects.length === 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg gradient-primary flex items-center justify-center">
              <Calendar className="h-4 w-4 text-primary-foreground" />
            </div>
            Generate Timetable
          </h1>
          <p className="text-sm text-muted-foreground mt-1">Create optimized, conflict-free timetables</p>
        </div>
      </div>

      {/* Prerequisites check */}
      {(hasNoSections || hasNoSubjects) ? (
        <Card className="border border-border shadow-card">
          <CardContent className="flex flex-col items-center justify-center py-16 px-4 text-center">
            <div className="h-14 w-14 rounded-2xl bg-primary/10 flex items-center justify-center mb-4">
              <Calendar className="h-7 w-7 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-1">Setup required</h3>
            <p className="text-sm text-muted-foreground max-w-md mb-4">
              Before generating a timetable, you need to:
            </p>
            <div className="space-y-2 text-sm text-left mb-6">
              <div className="flex items-center gap-2">
                <Badge variant={hasNoSubjects ? 'destructive' : 'default'} className={`text-xs ${!hasNoSubjects ? 'bg-success text-success-foreground' : ''}`}>
                  {hasNoSubjects ? '✗' : '✓'}
                </Badge>
                <span className={hasNoSubjects ? 'text-foreground' : 'text-muted-foreground'}>Add subjects</span>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant={hasNoSections ? 'destructive' : 'default'} className={`text-xs ${!hasNoSections ? 'bg-success text-success-foreground' : ''}`}>
                  {hasNoSections ? '✗' : '✓'}
                </Badge>
                <span className={hasNoSections ? 'text-foreground' : 'text-muted-foreground'}>Create sections & assign subjects</span>
              </div>
            </div>
            <div className="flex gap-2">
              {hasNoSubjects && <Button onClick={() => navigate('/subjects')} variant="outline">Add Subjects</Button>}
              {hasNoSections && <Button onClick={() => navigate('/sections')} className="gradient-primary text-primary-foreground">Add Sections</Button>}
            </div>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card className="border border-border shadow-card">
            <CardContent className="p-5">
              <div className="flex flex-wrap items-end gap-3">
                <div className="flex-1 min-w-[200px]">
                  <label className="text-sm font-medium mb-2 block text-foreground">Select Section</label>
                  <Select value={selectedSection} onValueChange={v => { setSelectedSection(v); setSelectedTimetable(null); setDiagnostics([]); }}>
                    <SelectTrigger><SelectValue placeholder="Choose a section..." /></SelectTrigger>
                    <SelectContent>{data.sections.map(s => <SelectItem key={s.id} value={s.id}>{s.name} — {s.department} S{s.semester}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <Button onClick={handleGenerate} className="gradient-primary text-primary-foreground shadow-glow" disabled={!selectedSection}>
                  <Zap className="h-4 w-4 mr-2" />Generate
                </Button>
                {selectedTimetable && (
                  <>
                    <Button onClick={handleRegenerate} variant="outline"><RefreshCw className="h-4 w-4 mr-2" />Regenerate</Button>
                    <Button onClick={handleExportPDF} variant="outline"><Download className="h-4 w-4 mr-2" />Export PDF</Button>
                  </>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Section info when selected but no timetable */}
          {selectedSection && !selectedTimetable && existingForSection.length === 0 && section && (
            <Card className="border border-dashed border-border">
              <CardContent className="p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  <strong>{section.name}</strong> has {section.assignedSubjects.length} subject{section.assignedSubjects.length !== 1 ? 's' : ''} assigned.
                  {section.assignedSubjects.length === 0 && ' Go to Sections to assign subjects first.'}
                  {section.assignedSubjects.length > 0 && ' Click Generate to create a timetable.'}
                </p>
              </CardContent>
            </Card>
          )}
        </>
      )}

      {diagnostics.length > 0 && (
        <Card className="border-destructive/40 bg-destructive/5">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-sm text-destructive">Constraint Diagnostics</p>
                <ul className="mt-1.5 space-y-1 text-sm text-muted-foreground">
                  {diagnostics.map((d, i) => <li key={i}>• {d}</li>)}
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {selectedTimetable && section && (
        <>
          <Card className="border border-border shadow-card">
            <CardHeader className="text-center border-b border-border pb-4">
              <p className="text-lg font-bold text-foreground">{data.collegeName}</p>
              <p className="text-sm text-muted-foreground">
                Department of {section.department} | Semester {section.semester} | {section.academicYear}
              </p>
              <CardTitle className="text-base text-foreground">Section: {section.name}</CardTitle>
              <div className="flex justify-center items-center gap-2 mt-2">
                <CheckCircle className="h-4 w-4 text-success" />
                <span className="text-xs text-muted-foreground">Generated {new Date(selectedTimetable.generatedAt).toLocaleString()}</span>
              </div>
            </CardHeader>
            <CardContent className="p-0 overflow-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead className="font-bold sticky left-0 bg-muted/40 z-10">Day</TableHead>
                    {data.periodConfig.periods.map((p, i) => (
                      <TableHead key={i} className="text-center min-w-[100px]">
                        {p.isBreak ? <span className="text-xs italic text-muted-foreground">{p.breakType}</span> : <span className="font-semibold text-foreground">P{p.period}</span>}
                        <br /><span className="text-[10px] text-muted-foreground">{p.startTime}-{p.endTime}</span>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.periodConfig.workingDays.map(day => (
                    <TableRow key={day}>
                      <TableCell className="font-semibold text-foreground bg-muted/20 sticky left-0 z-10">{day}</TableCell>
                      {(selectedTimetable.grid[day] || []).map((cell, ci) => {
                        const sub = cell.subjectId ? data.subjects.find(s => s.id === cell.subjectId) : null;
                        const tNames = (cell.teacherIds || []).map(tid => data.teachers.find(t => t.id === tid)?.name || '').filter(Boolean);
                        return (
                          <TableCell key={ci} className={`text-center p-2 border border-border ${cellColor(cell)}`}>
                            {cell.isBreak ? (
                              <span className="text-xs italic text-muted-foreground">{cell.breakType}</span>
                            ) : sub ? (
                              <div className="space-y-0.5">
                                <p className="font-semibold text-xs text-foreground">{sub.code}</p>
                                <p className="text-[10px] text-muted-foreground truncate">{sub.name}</p>
                                {tNames.length > 0 && <p className="text-[10px] text-muted-foreground">{tNames.join(', ')}</p>}
                                {cell.isLab && <Badge className="text-[10px] h-4 bg-accent/15 text-accent border border-accent/30">Lab</Badge>}
                              </div>
                            ) : null}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="border border-border shadow-card">
            <CardHeader className="pb-3"><CardTitle className="text-base font-semibold text-foreground">Subject–Faculty Summary</CardTitle></CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Code</TableHead><TableHead>Subject</TableHead><TableHead>Faculty</TableHead><TableHead>Total Hours</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(() => {
                    const counts: Record<string, number> = {};
                    Object.values(selectedTimetable.grid).forEach(cells => cells.forEach(c => { if (c.subjectId) counts[c.subjectId] = (counts[c.subjectId] || 0) + 1; }));
                    return Object.entries(counts).map(([sid, hrs]) => {
                      const sub = data.subjects.find(s => s.id === sid);
                      const tNames = (sub?.assignedTeachers || []).map(tid => data.teachers.find(t => t.id === tid)?.name).filter(Boolean).join(', ');
                      return (
                        <TableRow key={sid} className="hover:bg-muted/30 transition-colors">
                          <TableCell className="font-mono text-sm text-foreground">{sub?.code}</TableCell>
                          <TableCell className="text-foreground">{sub?.name}</TableCell>
                          <TableCell className="text-muted-foreground">{tNames || '—'}</TableCell>
                          <TableCell><Badge variant="outline" className="font-mono text-xs">{hrs}h</Badge></TableCell>
                        </TableRow>
                      );
                    });
                  })()}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {!selectedTimetable && selectedSection && existingForSection.length > 0 && (
        <Card className="border border-border shadow-card">
          <CardHeader className="pb-3"><CardTitle className="text-base font-semibold text-foreground">Existing Timetables</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              {existingForSection.map(tt => (
                <div key={tt.id} className="flex items-center justify-between p-3 rounded-lg border border-border hover:bg-muted/30 cursor-pointer transition-colors" onClick={() => setSelectedTimetable(tt)}>
                  <span className="text-sm text-foreground">Generated {new Date(tt.generatedAt).toLocaleString()}</span>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="sm">View</Button>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={e => e.stopPropagation()}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this timetable?</AlertDialogTitle>
                          <AlertDialogDescription>This will permanently remove this generated timetable.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => deleteTimetable(tt.id)} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
