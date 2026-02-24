import { useState, useEffect, useCallback } from 'react';
import { AppData, Teacher, Subject, Section, PeriodConfig, GeneratedTimetable, DEFAULT_PERIOD_CONFIG } from '@/types/timetable';

const STORAGE_KEY = 'timetable-app-data';

const defaultData: AppData = {
  teachers: [],
  subjects: [],
  sections: [],
  periodConfig: DEFAULT_PERIOD_CONFIG,
  timetables: [],
  collegeName: 'UKF College of Engineering and Technology',
};

function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) return { ...defaultData, ...JSON.parse(raw) };
  } catch {}
  return defaultData;
}

function saveData(data: AppData) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function useAppData() {
  const [data, setData] = useState<AppData>(loadData);

  useEffect(() => { saveData(data); }, [data]);

  const update = useCallback((partial: Partial<AppData>) => {
    setData(prev => ({ ...prev, ...partial }));
  }, []);

  const addTeacher = useCallback((t: Teacher) => {
    setData(prev => ({ ...prev, teachers: [...prev.teachers, t] }));
  }, []);

  const updateTeacher = useCallback((t: Teacher) => {
    setData(prev => ({ ...prev, teachers: prev.teachers.map(x => x.id === t.id ? t : x) }));
  }, []);

  const deleteTeacher = useCallback((id: string) => {
    setData(prev => ({ ...prev, teachers: prev.teachers.filter(x => x.id !== id) }));
  }, []);

  const addSubject = useCallback((s: Subject) => {
    setData(prev => ({ ...prev, subjects: [...prev.subjects, s] }));
  }, []);

  const updateSubject = useCallback((s: Subject) => {
    setData(prev => ({ ...prev, subjects: prev.subjects.map(x => x.id === s.id ? s : x) }));
  }, []);

  const deleteSubject = useCallback((id: string) => {
    setData(prev => ({ ...prev, subjects: prev.subjects.filter(x => x.id !== id) }));
  }, []);

  const addSection = useCallback((s: Section) => {
    setData(prev => ({ ...prev, sections: [...prev.sections, s] }));
  }, []);

  const updateSection = useCallback((s: Section) => {
    setData(prev => ({ ...prev, sections: prev.sections.map(x => x.id === s.id ? s : x) }));
  }, []);

  const deleteSection = useCallback((id: string) => {
    setData(prev => ({ ...prev, sections: prev.sections.filter(x => x.id !== id) }));
  }, []);

  const updatePeriodConfig = useCallback((config: PeriodConfig) => {
    setData(prev => ({ ...prev, periodConfig: config }));
  }, []);

  const addTimetable = useCallback((tt: GeneratedTimetable) => {
    setData(prev => ({ ...prev, timetables: [...prev.timetables, tt] }));
  }, []);

  const deleteTimetable = useCallback((id: string) => {
    setData(prev => ({ ...prev, timetables: prev.timetables.filter(x => x.id !== id) }));
  }, []);

  const exportData = useCallback(() => {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'timetable-data.json';
    a.click();
    URL.revokeObjectURL(url);
  }, [data]);

  const importData = useCallback((jsonStr: string) => {
    try {
      const imported = JSON.parse(jsonStr);
      setData({ ...defaultData, ...imported });
    } catch (e) {
      console.error('Import failed:', e);
    }
  }, []);

  return {
    data,
    update,
    addTeacher, updateTeacher, deleteTeacher,
    addSubject, updateSubject, deleteSubject,
    addSection, updateSection, deleteSection,
    updatePeriodConfig,
    addTimetable, deleteTimetable,
    exportData, importData,
  };
}
