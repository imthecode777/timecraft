export interface Teacher {
  id: string;
  name: string;
  subjectExpertise: string[];
  maxWeeklyLoad: number;
  availability: Record<string, boolean[]>; // day -> period availability
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  weeklyHours: number;
  type: 'Theory' | 'Lab' | 'Activity';
  category?: 'Regular' | 'Mentor Hour' | 'Skill' | 'PT' | 'R/M/H' | 'Explore Your Interest';
  requiresConsecutive: boolean;
  assignedTeachers: string[]; // teacher IDs
}

export interface Section {
  id: string;
  name: string;
  semester: number;
  department: string;
  academicYear: string;
  assignedSubjects: { subjectId: string; teacherIds: string[] }[];
}

export interface PeriodSlot {
  period: number;
  startTime: string;
  endTime: string;
  isBreak: boolean;
  breakType?: 'Short Break' | 'Lunch Break';
}

export interface PeriodConfig {
  workingDays: string[];
  periods: PeriodSlot[];
}

export interface TimetableCell {
  subjectId?: string;
  teacherIds?: string[];
  isBreak?: boolean;
  breakType?: string;
  isLab?: boolean;
}

export interface GeneratedTimetable {
  id: string;
  sectionId: string;
  generatedAt: string;
  grid: Record<string, TimetableCell[]>; // day -> cells
  collegeName: string;
}

export interface AppData {
  teachers: Teacher[];
  subjects: Subject[];
  sections: Section[];
  periodConfig: PeriodConfig;
  timetables: GeneratedTimetable[];
  collegeName: string;
}

export const DEFAULT_PERIOD_CONFIG: PeriodConfig = {
  workingDays: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
  periods: [
    { period: 1, startTime: '09:00', endTime: '09:50', isBreak: false },
    { period: 2, startTime: '09:50', endTime: '10:40', isBreak: false },
    { period: 3, startTime: '10:40', endTime: '10:55', isBreak: true, breakType: 'Short Break' },
    { period: 4, startTime: '10:55', endTime: '11:45', isBreak: false },
    { period: 5, startTime: '11:45', endTime: '12:35', isBreak: false },
    { period: 6, startTime: '12:35', endTime: '13:20', isBreak: true, breakType: 'Lunch Break' },
    { period: 7, startTime: '13:20', endTime: '14:10', isBreak: false },
    { period: 8, startTime: '14:10', endTime: '15:00', isBreak: false },
    { period: 9, startTime: '15:00', endTime: '15:15', isBreak: true, breakType: 'Short Break' },
    { period: 10, startTime: '15:15', endTime: '16:15', isBreak: false },
  ],
};
