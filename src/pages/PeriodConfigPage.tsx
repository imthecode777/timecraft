import { useState } from 'react';
import { useApp } from '@/contexts/AppContext';
import { PeriodSlot } from '@/types/timetable';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Clock, Save, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function PeriodConfigPage() {
  const { data, updatePeriodConfig } = useApp();
  const [periods, setPeriods] = useState<PeriodSlot[]>(data.periodConfig.periods);
  const [workingDays, setWorkingDays] = useState(data.periodConfig.workingDays);

  const allDays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  const toggleDay = (day: string) => {
    setWorkingDays(prev => prev.includes(day) ? prev.filter(d => d !== day) : [...prev, day]);
  };

  const updatePeriod = (index: number, field: keyof PeriodSlot, value: any) => {
    setPeriods(prev => prev.map((p, i) => i === index ? { ...p, [field]: value } : p));
  };

  const addPeriod = () => {
    const lastPeriod = periods[periods.length - 1];
    const nextPeriodNum = periods.filter(p => !p.isBreak).length + 1;
    const newPeriod: PeriodSlot = {
      period: nextPeriodNum,
      startTime: lastPeriod?.endTime || '09:00',
      endTime: '',
      isBreak: false,
    };
    // Auto-calculate end time (50 min later)
    if (newPeriod.startTime) {
      const [h, m] = newPeriod.startTime.split(':').map(Number);
      const totalMin = h * 60 + m + 50;
      newPeriod.endTime = `${String(Math.floor(totalMin / 60)).padStart(2, '0')}:${String(totalMin % 60).padStart(2, '0')}`;
    }
    setPeriods(prev => [...prev, newPeriod]);
  };

  const removePeriod = (index: number) => {
    if (periods.length <= 1) { toast.error('At least one period is required'); return; }
    setPeriods(prev => {
      const updated = prev.filter((_, i) => i !== index);
      // Renumber non-break periods
      let periodNum = 1;
      return updated.map(p => p.isBreak ? p : { ...p, period: periodNum++ });
    });
  };

  const handleSave = () => {
    if (workingDays.length === 0) { toast.error('Select at least one working day'); return; }
    if (periods.length === 0) { toast.error('Add at least one period'); return; }
    // Renumber periods before saving
    let periodNum = 1;
    const renumbered = periods.map(p => p.isBreak ? p : { ...p, period: periodNum++ });
    updatePeriodConfig({ workingDays, periods: renumbered });
    setPeriods(renumbered);
    toast.success('Period configuration saved!');
  };

  const totalTeachingPeriods = periods.filter(p => !p.isBreak).length;
  const totalBreaks = periods.filter(p => p.isBreak).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg gradient-warm flex items-center justify-center">
              <Clock className="h-4 w-4 text-primary-foreground" />
            </div>
            Period Configuration
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {totalTeachingPeriods} teaching periods · {totalBreaks} breaks · {workingDays.length} working days
          </p>
        </div>
        <Button onClick={handleSave} className="gradient-primary text-primary-foreground shadow-glow">
          <Save className="h-4 w-4 mr-2" />Save Config
        </Button>
      </div>

      <Card className="border border-border shadow-card">
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold text-foreground">Working Days</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {allDays.map(day => (
              <Button
                key={day}
                variant={workingDays.includes(day) ? 'default' : 'outline'}
                size="sm"
                className={workingDays.includes(day) ? 'gradient-primary text-primary-foreground' : 'text-muted-foreground'}
                onClick={() => toggleDay(day)}
              >
                {day.slice(0, 3)}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card className="border border-border shadow-card">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <CardTitle className="text-base font-semibold text-foreground">Period Schedule</CardTitle>
          <Button variant="outline" size="sm" onClick={addPeriod} className="gap-1.5">
            <Plus className="h-3.5 w-3.5" />Add Slot
          </Button>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {periods.map((period, i) => (
              <div
                key={i}
                className={`flex flex-wrap items-center gap-3 p-3 rounded-lg border transition-all ${
                  period.isBreak ? 'bg-muted/30 border-dashed border-border' : 'bg-card border-border'
                }`}
              >
                <Badge
                  variant={period.isBreak ? 'secondary' : 'default'}
                  className={`shrink-0 text-xs ${!period.isBreak ? 'gradient-primary text-primary-foreground' : ''}`}
                >
                  {period.isBreak ? 'Break' : `P${period.period}`}
                </Badge>
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <Input type="time" value={period.startTime} onChange={e => updatePeriod(i, 'startTime', e.target.value)} className="w-28 text-sm" />
                  <span className="text-muted-foreground text-sm">→</span>
                  <Input type="time" value={period.endTime} onChange={e => updatePeriod(i, 'endTime', e.target.value)} className="w-28 text-sm" />
                </div>
                <div className="flex items-center gap-2">
                  <Label className="text-xs text-muted-foreground">Break</Label>
                  <Switch checked={period.isBreak} onCheckedChange={v => updatePeriod(i, 'isBreak', v)} />
                </div>
                {period.isBreak && (
                  <Select value={period.breakType || 'Short Break'} onValueChange={v => updatePeriod(i, 'breakType', v)}>
                    <SelectTrigger className="w-32 text-sm"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Short Break">Short Break</SelectItem>
                      <SelectItem value="Lunch Break">Lunch Break</SelectItem>
                    </SelectContent>
                  </Select>
                )}
                <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0" onClick={() => removePeriod(i)}>
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
