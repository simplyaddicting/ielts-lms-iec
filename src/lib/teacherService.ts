import { supabase } from './supabase';
import { ClassGroup, ScoreRecord, SkillType, StudentProgressRow, UserGoals, UserRole } from '../types';

const LOCAL_ACCOUNTS_KEY = 'ielts_co_hoa_local_accounts_v1';
const LOCAL_CLASSES_KEY = 'ielts_co_hoa_local_classes_v1';

export interface TeacherPortalPayload {
  accounts: StudentProgressRow[];
  classes: ClassGroup[];
  classesTableReady: boolean;
  warning?: string;
}

export function roundHalfBand(avg: number): number {
  return Math.round(avg * 2) / 2;
}

export function calcSkillAvgBand(records: ScoreRecord[], skill?: SkillType): number | null {
  const list = skill ? records.filter((r) => r.skill === skill) : records;
  if (list.length === 0) return null;
  const sum = list.reduce((acc, r) => acc + (Number(r.band) || 0), 0);
  return roundHalfBand(sum / list.length);
}

export async function fetchTeacherPortalData(): Promise<TeacherPortalPayload> {
  if (supabase) {
    const [profilesRes, progressRes, classesRes, membersRes] = await Promise.all([
      supabase
        .from('profiles')
        .select('id, email, full_name, role, created_at')
        .order('created_at', { ascending: false }),
      supabase
        .from('user_progress')
        .select('user_id, goals, streak_days, last_study_date, score_history, updated_at'),
      supabase
        .from('classes')
        .select('id, name, description, teacher_id, created_at')
        .order('created_at', { ascending: false }),
      supabase.from('class_members').select('class_id, student_id')
    ]);

    if (profilesRes.error) {
      throw new Error(
        `Không thể tải danh sách tài khoản (${profilesRes.error.message}). Hãy kiểm tra đã chạy file supabase/migration_teacher.sql trong Supabase SQL Editor.`
      );
    }

    const progressMap = new Map<string, any>();
    (progressRes.data || []).forEach((row: any) => {
      progressMap.set(row.user_id, row);
    });

    const accounts: StudentProgressRow[] = (profilesRes.data || []).map((p: any) => {
      const prog = progressMap.get(p.id);
      return {
        id: p.id,
        email: p.email || '',
        fullName: p.full_name || p.email || 'Học viên',
        role: (p.role as UserRole) || 'student',
        createdAt: p.created_at,
        goals: prog?.goals as UserGoals | undefined,
        streakDays: Number(prog?.streak_days) || 0,
        lastStudyDate: prog?.last_study_date || undefined,
        scoreHistory: Array.isArray(prog?.score_history) ? (prog.score_history as ScoreRecord[]) : [],
        updatedAt: prog?.updated_at
      };
    });

    const classesTableReady = !classesRes.error && !membersRes.error;
    const memberMap = new Map<string, string[]>();
    if (classesTableReady) {
      (membersRes.data || []).forEach((m: any) => {
        const list = memberMap.get(m.class_id) || [];
        list.push(m.student_id);
        memberMap.set(m.class_id, list);
      });
    }

    const classes: ClassGroup[] = classesTableReady
      ? (classesRes.data || []).map((c: any) => ({
          id: c.id,
          name: c.name,
          description: c.description || '',
          teacherId: c.teacher_id || null,
          createdAt: c.created_at,
          studentIds: memberMap.get(c.id) || []
        }))
      : [];

    let warning: string | undefined;
    if (!classesTableReady) {
      const detail = [
        classesRes.error ? `classes: ${classesRes.error.message}` : '',
        membersRes.error ? `class_members: ${membersRes.error.message}` : ''
      ]
        .filter(Boolean)
        .join(' | ');
      warning = `Chưa tải được bảng Lớp học trên Supabase (${detail}). Hãy chạy lại file supabase/migration_teacher.sql (có GRANT quyền và NOTIFY reload schema) trong SQL Editor.`;
    } else if (progressRes.error) {
      warning = `Chưa đọc được bảng user_progress (${progressRes.error.message}). Hãy chạy file supabase/migration_teacher.sql.`;
    }

    return { accounts, classes, classesTableReady, warning };
  }

  // Local Mode fallback
  let localAccounts: any[] = [];
  try {
    localAccounts = JSON.parse(localStorage.getItem(LOCAL_ACCOUNTS_KEY) || '[]');
  } catch {
    localAccounts = [];
  }

  const accounts: StudentProgressRow[] = localAccounts.map((acc) => {
    let prog: any = null;
    try {
      const raw = localStorage.getItem(`ielts_co_hoa_progress_${acc.id}`);
      if (raw) prog = JSON.parse(raw);
    } catch {
      prog = null;
    }
    return {
      id: acc.id,
      email: acc.email,
      fullName: acc.fullName,
      role: acc.role as UserRole,
      goals: prog?.goals,
      streakDays: Number(prog?.streakDays) || 1,
      lastStudyDate: prog?.lastStudyDate,
      scoreHistory: Array.isArray(prog?.scoreHistory) ? (prog.scoreHistory as ScoreRecord[]) : []
    };
  });

  let classes: ClassGroup[] = [];
  try {
    const raw = localStorage.getItem(LOCAL_CLASSES_KEY);
    if (raw) classes = JSON.parse(raw) as ClassGroup[];
  } catch {
    classes = [];
  }

  return { accounts, classes, classesTableReady: true };
}

function saveLocalClasses(classes: ClassGroup[]) {
  try {
    localStorage.setItem(LOCAL_CLASSES_KEY, JSON.stringify(classes));
  } catch {
    // ignore
  }
}

export async function createClassGroup(
  name: string,
  description: string,
  teacherId?: string
): Promise<ClassGroup> {
  const cleanName = name.trim();
  const cleanDesc = description.trim();
  if (!cleanName) throw new Error('Vui lòng nhập tên lớp học.');

  if (supabase) {
    const { data, error } = await supabase
      .from('classes')
      .insert({
        name: cleanName,
        description: cleanDesc,
        teacher_id: teacherId || null
      })
      .select('id, name, description, teacher_id, created_at')
      .single();
    if (error || !data) {
      throw new Error(error?.message || 'Không thể tạo lớp học mới.');
    }
    return {
      id: data.id,
      name: data.name,
      description: data.description || '',
      teacherId: data.teacher_id || null,
      createdAt: data.created_at,
      studentIds: []
    };
  }

  const newClass: ClassGroup = {
    id: `local-class-${Date.now()}`,
    name: cleanName,
    description: cleanDesc,
    teacherId: teacherId || null,
    createdAt: new Date().toISOString(),
    studentIds: []
  };
  const existing = JSON.parse(localStorage.getItem(LOCAL_CLASSES_KEY) || '[]') as ClassGroup[];
  saveLocalClasses([newClass, ...existing]);
  return newClass;
}

export async function updateClassGroup(id: string, name: string, description: string): Promise<void> {
  const cleanName = name.trim();
  const cleanDesc = description.trim();
  if (!cleanName) throw new Error('Vui lòng nhập tên lớp học.');

  if (supabase) {
    const { error } = await supabase
      .from('classes')
      .update({ name: cleanName, description: cleanDesc })
      .eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const existing = JSON.parse(localStorage.getItem(LOCAL_CLASSES_KEY) || '[]') as ClassGroup[];
  saveLocalClasses(
    existing.map((c) => (c.id === id ? { ...c, name: cleanName, description: cleanDesc } : c))
  );
}

export async function deleteClassGroup(id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('classes').delete().eq('id', id);
    if (error) throw new Error(error.message);
    return;
  }

  const existing = JSON.parse(localStorage.getItem(LOCAL_CLASSES_KEY) || '[]') as ClassGroup[];
  saveLocalClasses(existing.filter((c) => c.id !== id));
}

export async function setClassMembers(
  classId: string,
  prevStudentIds: string[],
  nextStudentIds: string[]
): Promise<void> {
  const uniqueNext = Array.from(new Set(nextStudentIds));
  if (supabase) {
    const toAdd = uniqueNext.filter((sid) => !prevStudentIds.includes(sid));
    const toRemove = prevStudentIds.filter((sid) => !uniqueNext.includes(sid));

    if (toAdd.length > 0) {
      const { error } = await supabase
        .from('class_members')
        .upsert(toAdd.map((student_id) => ({ class_id: classId, student_id })));
      if (error) throw new Error(error.message);
    }

    if (toRemove.length > 0) {
      const { error } = await supabase
        .from('class_members')
        .delete()
        .eq('class_id', classId)
        .in('student_id', toRemove);
      if (error) throw new Error(error.message);
    }
    return;
  }

  const existing = JSON.parse(localStorage.getItem(LOCAL_CLASSES_KEY) || '[]') as ClassGroup[];
  saveLocalClasses(existing.map((c) => (c.id === classId ? { ...c, studentIds: uniqueNext } : c)));
}

export async function updateAccountRole(userId: string, role: UserRole): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('profiles').update({ role }).eq('id', userId);
    if (error) throw new Error(error.message);
    return;
  }

  try {
    const existing = JSON.parse(localStorage.getItem(LOCAL_ACCOUNTS_KEY) || '[]') as any[];
    localStorage.setItem(
      LOCAL_ACCOUNTS_KEY,
      JSON.stringify(existing.map((a) => (a.id === userId ? { ...a, role } : a)))
    );
  } catch {
    throw new Error('Không thể cập nhật quyền tài khoản cục bộ.');
  }
}

// --- CSV / EXCEL EXPORT (UTF-8 BOM for Vietnamese Excel compatibility) ---

function escapeCsvCell(val: string | number | null | undefined): string {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function downloadCsvFile(filename: string, rows: (string | number | null | undefined)[][]) {
  const csvContent =
    '\uFEFF' + rows.map((row) => row.map((cell) => escapeCsvCell(cell)).join(',')).join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface GradebookExportRow {
  student: StudentProgressRow;
  classNames: string[];
  filteredRecords: ScoreRecord[];
  readingAvg: number | null;
  listeningAvg: number | null;
  writingAvg: number | null;
  speakingAvg: number | null;
  overallAvg: number | null;
  latestDate: string;
}

export function exportGradebookSummaryCsv(rows: GradebookExportRow[], labelSuffix: string) {
  const header = [
    'STT',
    'Họ và tên',
    'Email',
    'Lớp học',
    'Mục tiêu Overall',
    'Tổng số bài',
    'TB Reading',
    'TB Listening',
    'TB Writing',
    'TB Speaking',
    'TB Chung',
    'Chuỗi ngày học',
    'Lần làm gần nhất'
  ];

  const dataRows = rows.map((r, idx) => [
    idx + 1,
    r.student.fullName,
    r.student.email,
    r.classNames.length > 0 ? r.classNames.join(' / ') : 'Chưa xếp lớp',
    r.student.goals?.overall ? r.student.goals.overall.toFixed(1) : '',
    r.filteredRecords.length,
    r.readingAvg !== null ? r.readingAvg.toFixed(1) : '',
    r.listeningAvg !== null ? r.listeningAvg.toFixed(1) : '',
    r.writingAvg !== null ? r.writingAvg.toFixed(1) : '',
    r.speakingAvg !== null ? r.speakingAvg.toFixed(1) : '',
    r.overallAvg !== null ? r.overallAvg.toFixed(1) : '',
    r.student.streakDays,
    r.latestDate
  ]);

  const dateTag = new Date().toISOString().slice(0, 10);
  downloadCsvFile(`bang-diem-tong-hop-${labelSuffix}-${dateTag}.csv`, [header, ...dataRows]);
}

export function exportDetailedAttemptsCsv(rows: GradebookExportRow[], labelSuffix: string) {
  const header = [
    'Ngày làm bài',
    'Họ và tên',
    'Email',
    'Lớp học',
    'Kỹ năng',
    'Tên đề thi',
    'Hình thức',
    'Số câu đúng / Tổng câu',
    'Số từ (Writing)',
    'Band điểm'
  ];

  const flatRows: (string | number)[][] = [];
  rows.forEach((r) => {
    const classStr = r.classNames.length > 0 ? r.classNames.join(' / ') : 'Chưa xếp lớp';
    r.filteredRecords.forEach((rec) => {
      const scoreRatio =
        typeof rec.correctCount === 'number' && typeof rec.totalQuestions === 'number'
          ? `${rec.correctCount}/${rec.totalQuestions}`
          : '';
      flatRows.push([
        rec.date,
        r.student.fullName,
        r.student.email,
        classStr,
        rec.skill.toUpperCase(),
        rec.examTitle,
        rec.mode === 'mock' ? 'Thi thử' : 'Luyện tập',
        scoreRatio,
        typeof rec.wordCount === 'number' ? rec.wordCount : '',
        rec.band.toFixed(1)
      ]);
    });
  });

  flatRows.sort((a, b) => String(b[0]).localeCompare(String(a[0])));
  const dateTag = new Date().toISOString().slice(0, 10);
  downloadCsvFile(`chi-tiet-bai-lam-${labelSuffix}-${dateTag}.csv`, [header, ...flatRows]);
}
