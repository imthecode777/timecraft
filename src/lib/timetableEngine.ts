import { GeneratedTimetable, TimetableCell, Section, Subject, Teacher, PeriodConfig } from '@/types/timetable';

interface GenInput {
  section: Section;
  subjects: Subject[];
  teachers: Teacher[];
  periodConfig: PeriodConfig;
  existingTimetables: GeneratedTimetable[];
  collegeName: string;
}

interface GenResult {
  success: boolean;
  timetable?: GeneratedTimetable;
  diagnostics?: string[];
}

export function generateTimetable(input: GenInput): GenResult {
  const { section, subjects, teachers, periodConfig, existingTimetables, collegeName } = input;
  const diagnostics: string[] = [];

  const teachablePeriods = periodConfig.periods.filter(p => !p.isBreak);
  const days = periodConfig.workingDays;

  // Build assignment list from section's assigned subjects
  const assignments = section.assignedSubjects.map(a => {
    const subject = subjects.find(s => s.id === a.subjectId);
    const assignedTeachers = a.teacherIds.map(tid => teachers.find(t => t.id === tid)).filter(Boolean) as Teacher[];
    return { subject, teachers: assignedTeachers, subjectAssignment: a };
  }).filter(a => a.subject);

  if (assignments.length === 0) {
    return { success: false, diagnostics: ['No subjects assigned to this section.'] };
  }

  // Build grid: day -> array of cells (one per period slot)
  const grid: Record<string, TimetableCell[]> = {};
  for (const day of days) {
    grid[day] = periodConfig.periods.map(p => {
      if (p.isBreak) return { isBreak: true, breakType: p.breakType };
      return {};
    });
  }

  // Track teacher usage across ALL timetables (existing + current)
  const teacherSchedule: Record<string, Record<string, Set<number>>> = {}; // teacherId -> day -> set of period indices
  for (const tt of existingTimetables) {
    if (tt.sectionId === section.id) continue; // skip self
    for (const day of days) {
      if (!tt.grid[day]) continue;
      tt.grid[day].forEach((cell, pi) => {
        if (cell.teacherIds) {
          for (const tid of cell.teacherIds) {
            if (!teacherSchedule[tid]) teacherSchedule[tid] = {};
            if (!teacherSchedule[tid][day]) teacherSchedule[tid][day] = new Set();
            teacherSchedule[tid][day].add(pi);
          }
        }
      });
    }
  }

  // Build slots to fill
  interface SlotNeed { subjectId: string; teacherIds: string[]; isLab: boolean; hoursNeeded: number; }
  const needs: SlotNeed[] = assignments.map(a => ({
    subjectId: a.subject!.id,
    teacherIds: a.teachers.map(t => t.id),
    isLab: a.subject!.type === 'Lab' || a.subject!.requiresConsecutive,
    hoursNeeded: a.subject!.weeklyHours,
  }));

  // Sort: labs first (they need consecutive), then by hours descending
  needs.sort((a, b) => {
    if (a.isLab !== b.isLab) return a.isLab ? -1 : 1;
    return b.hoursNeeded - a.hoursNeeded;
  });

  const teachableIndices = periodConfig.periods.map((p, i) => p.isBreak ? -1 : i).filter(i => i >= 0);

  // Track per-day subject count for even distribution
  const daySubjectCount: Record<string, Record<string, number>> = {};
  for (const day of days) {
    daySubjectCount[day] = {};
  }

  const isSlotFree = (day: string, pi: number, tids: string[]): boolean => {
    if (grid[day][pi].subjectId || grid[day][pi].isBreak) return false;
    for (const tid of tids) {
      if (teacherSchedule[tid]?.[day]?.has(pi)) return false;
    }
    return true;
  };

  const placeSlot = (day: string, pi: number, need: SlotNeed) => {
    grid[day][pi] = { subjectId: need.subjectId, teacherIds: need.teacherIds, isLab: need.isLab };
    for (const tid of need.teacherIds) {
      if (!teacherSchedule[tid]) teacherSchedule[tid] = {};
      if (!teacherSchedule[tid][day]) teacherSchedule[tid][day] = new Set();
      teacherSchedule[tid][day].add(pi);
    }
    daySubjectCount[day][need.subjectId] = (daySubjectCount[day][need.subjectId] || 0) + 1;
  };

  // Shuffle days for randomness
  const shuffled = (arr: any[]) => [...arr].sort(() => Math.random() - 0.5);

  for (const need of needs) {
    let remaining = need.hoursNeeded;

    if (need.isLab) {
      // Place labs in consecutive pairs
      const pairsNeeded = Math.ceil(remaining / 2);
      for (let p = 0; p < pairsNeeded && remaining > 0; p++) {
        let placed = false;
        for (const day of shuffled(days)) {
          for (let ti = 0; ti < teachableIndices.length - 1; ti++) {
            const pi1 = teachableIndices[ti];
            const pi2 = teachableIndices[ti + 1];
            // Check they're actually consecutive period indices
            if (pi2 - pi1 > 2) continue; // allow 1 gap for break in between
            if (isSlotFree(day, pi1, need.teacherIds) && isSlotFree(day, pi2, need.teacherIds)) {
              placeSlot(day, pi1, need);
              placeSlot(day, pi2, need);
              remaining -= 2;
              placed = true;
              break;
            }
          }
          if (placed) break;
        }
        if (!placed && remaining > 0) {
          diagnostics.push(`Could not find consecutive slots for lab: ${subjects.find(s => s.id === need.subjectId)?.name}`);
        }
      }
    } else {
      // Theory: spread across days, max 2 per day
      while (remaining > 0) {
        let placed = false;
        // Prefer days with fewer sessions of this subject
        const sortedDays = shuffled(days).sort((a, b) =>
          (daySubjectCount[a][need.subjectId] || 0) - (daySubjectCount[b][need.subjectId] || 0)
        );
        for (const day of sortedDays) {
          if ((daySubjectCount[day][need.subjectId] || 0) >= 2) continue;
          for (const pi of shuffled(teachableIndices)) {
            if (isSlotFree(day, pi, need.teacherIds)) {
              placeSlot(day, pi, need);
              remaining--;
              placed = true;
              break;
            }
          }
          if (placed) break;
        }
        if (!placed) {
          const subName = subjects.find(s => s.id === need.subjectId)?.name;
          diagnostics.push(`Could not place all hours for: ${subName} (${remaining} remaining)`);
          break;
        }
      }
    }
  }

  // Check teacher load limits
  for (const t of teachers) {
    let total = 0;
    for (const day of days) {
      total += (teacherSchedule[t.id]?.[day]?.size || 0);
    }
    if (total > t.maxWeeklyLoad) {
      diagnostics.push(`Teacher ${t.name} exceeds max load: ${total}/${t.maxWeeklyLoad} hours`);
    }
  }

  const timetable: GeneratedTimetable = {
    id: crypto.randomUUID(),
    sectionId: section.id,
    generatedAt: new Date().toISOString(),
    grid,
    collegeName,
  };

  return {
    success: diagnostics.length === 0,
    timetable,
    diagnostics: diagnostics.length > 0 ? diagnostics : undefined,
  };
}
