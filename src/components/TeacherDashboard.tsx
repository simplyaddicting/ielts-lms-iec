import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  GraduationCap,
  Users,
  Search,
  Download,
  RefreshCw,
  FolderKanban,
  ShieldCheck,
  Plus,
  Pencil,
  Trash2,
  Eye,
  X,
  CheckCircle2,
  FileText,
  AlertTriangle,
  UserPlus,
  ArrowUpDown,
  ExternalLink,
  Award,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  Filter,
  Calendar
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ClassGroup, ExamMode, ScoreRecord, SkillType, StudentProgressRow, UserRole } from '../types';
import { SKILL_PALETTE } from '../utils/skillTheme';
import { WritingAIFeedbackPanel } from './cbt/WritingAIFeedbackPanel';
import { SpeakingAIFeedbackPanel } from './cbt/SpeakingAIFeedbackPanel';
import {
  fetchTeacherPortalData,
  createClassGroup,
  updateClassGroup,
  deleteClassGroup,
  setClassMembers,
  updateAccountRole,
  calcSkillAvgBand,
  roundHalfBand,
  exportGradebookSummaryCsv,
  exportDetailedAttemptsCsv,
  GradebookExportRow
} from '../lib/teacherService';

interface TeacherDashboardProps {
  onReviewAttempt: (record: ScoreRecord) => void;
}

type PortalTab = 'gradebook' | 'classes' | 'roles';
type SortField = 'latest' | 'overall' | 'attempts' | 'name';

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Học viên',
  teacher: 'Giáo viên',
  admin: 'Quản trị viên'
};

export const TeacherDashboard: React.FC<TeacherDashboardProps> = ({ onReviewAttempt }) => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isStaff = user?.role === 'teacher' || user?.role === 'admin';

  const [activeTab, setActiveTab] = useState<PortalTab>('gradebook');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [warning, setWarning] = useState('');
  const [toast, setToast] = useState('');

  const [accounts, setAccounts] = useState<StudentProgressRow[]>([]);
  const [classes, setClasses] = useState<ClassGroup[]>([]);
  const [classesTableReady, setClassesTableReady] = useState(true);

  // Gradebook filters
  const [searchQuery, setSearchQuery] = useState('');
  const [classFilter, setClassFilter] = useState<string>('all'); // 'all' | 'unassigned' | classId
  const [skillFilter, setSkillFilter] = useState<'all' | SkillType>('all');
  const [modeFilter, setModeFilter] = useState<'all' | ExamMode>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortField, setSortField] = useState<SortField>('latest');

  // Modals
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [studentModalSkillFilter, setStudentModalSkillFilter] = useState<'all' | SkillType>('all');
  const [studentModalDate, setStudentModalDate] = useState<string>('');
  const [studentModalUseGlobalFilter, setStudentModalUseGlobalFilter] = useState(false);
  const [reviewRecord, setReviewRecord] = useState<{
    studentName: string;
    record: ScoreRecord;
  } | null>(null);

  // Class CRUD modal/form state
  const [classFormOpen, setClassFormOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassGroup | null>(null);
  const [classNameInput, setClassNameInput] = useState('');
  const [classDescInput, setClassDescInput] = useState('');
  const [savingClass, setSavingClass] = useState(false);

  // Class member assignment modal
  const [managingClassId, setManagingClassId] = useState<string | null>(null);
  const [memberDraftIds, setMemberDraftIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [savingMembers, setSavingMembers] = useState(false);

  // Role management filters (Admin only)
  const [roleSearch, setRoleSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [updatingRoleId, setUpdatingRoleId] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const payload = await fetchTeacherPortalData();
      setAccounts(payload.accounts);
      setClasses(payload.classes);
      setClassesTableReady(payload.classesTableReady);
      setWarning(payload.warning || '');
    } catch (err: any) {
      setError(err?.message || 'Không thể tải dữ liệu học viên.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isStaff) {
      loadData();
    }
  }, [isStaff, loadData]);

  // All students (role === 'student')
  const students = useMemo(
    () => accounts.filter((a) => a.role === 'student'),
    [accounts]
  );

  // Map studentId -> ClassGroup[]
  const studentClassesMap = useMemo(() => {
    const map = new Map<string, ClassGroup[]>();
    classes.forEach((cls) => {
      cls.studentIds.forEach((sid) => {
        const list = map.get(sid) || [];
        list.push(cls);
        map.set(sid, list);
      });
    });
    return map;
  }, [classes]);

  const filterRecords = useCallback(
    (records: ScoreRecord[]) =>
      records.filter((rec) => {
        if (skillFilter !== 'all' && rec.skill !== skillFilter) return false;
        if (modeFilter !== 'all' && rec.mode !== modeFilter) return false;
        if (dateFrom && rec.date < dateFrom) return false;
        if (dateTo && rec.date > dateTo) return false;
        return true;
      }),
    [skillFilter, modeFilter, dateFrom, dateTo]
  );

  // Build gradebook rows
  const gradebookRows: GradebookExportRow[] = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const rows = students
      .filter((st) => {
        if (q) {
          const match =
            st.fullName.toLowerCase().includes(q) || st.email.toLowerCase().includes(q);
          if (!match) return false;
        }
        const stClasses = studentClassesMap.get(st.id) || [];
        if (classFilter === 'unassigned') {
          if (stClasses.length > 0) return false;
        } else if (classFilter !== 'all') {
          if (!stClasses.some((c) => c.id === classFilter)) return false;
        }
        return true;
      })
      .map((student) => {
        const stClasses = studentClassesMap.get(student.id) || [];
        const filteredRecords = filterRecords(student.scoreHistory);
        const readingAvg = calcSkillAvgBand(filteredRecords, 'reading');
        const listeningAvg = calcSkillAvgBand(filteredRecords, 'listening');
        const writingAvg = calcSkillAvgBand(filteredRecords, 'writing');
        const speakingAvg = calcSkillAvgBand(filteredRecords, 'speaking');
        const overallAvg = calcSkillAvgBand(filteredRecords);
        const latestDate =
          filteredRecords.length > 0
            ? [...filteredRecords].sort((a, b) => b.date.localeCompare(a.date))[0].date
            : student.lastStudyDate || '';

        return {
          student,
          classNames: stClasses.map((c) => c.name),
          filteredRecords,
          readingAvg,
          listeningAvg,
          writingAvg,
          speakingAvg,
          overallAvg,
          latestDate
        };
      });

    rows.sort((a, b) => {
      if (sortField === 'name') return a.student.fullName.localeCompare(b.student.fullName, 'vi');
      if (sortField === 'attempts') return b.filteredRecords.length - a.filteredRecords.length;
      if (sortField === 'overall') return (b.overallAvg ?? -1) - (a.overallAvg ?? -1);
      return (b.latestDate || '').localeCompare(a.latestDate || '');
    });

    return rows;
  }, [students, searchQuery, classFilter, studentClassesMap, filterRecords, sortField]);

  const kpiStats = useMemo(() => {
    const totalAttempts = gradebookRows.reduce((acc, r) => acc + r.filteredRecords.length, 0);
    const allBands = gradebookRows.flatMap((r) => r.filteredRecords.map((x) => x.band));
    const avgBand =
      allBands.length > 0
        ? roundHalfBand(allBands.reduce((a, b) => a + b, 0) / allBands.length)
        : null;
    const activeStudents = gradebookRows.filter((r) => r.filteredRecords.length > 0).length;
    return {
      studentCount: gradebookRows.length,
      activeStudents,
      totalAttempts,
      avgBand,
      classCount: classes.length
    };
  }, [gradebookRows, classes.length]);

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const managingClass = useMemo(
    () => classes.find((c) => c.id === managingClassId) || null,
    [classes, managingClassId]
  );

  const exportLabelSuffix = useMemo(() => {
    if (classFilter === 'all') return 'toan-trung-tam';
    if (classFilter === 'unassigned') return 'chua-xep-lop';
    const cls = classes.find((c) => c.id === classFilter);
    return (cls?.name || 'lop')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'lop';
  }, [classFilter, classes]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    classFilter !== 'all' ||
    skillFilter !== 'all' ||
    modeFilter !== 'all' ||
    dateFrom !== '' ||
    dateTo !== '';

  // --- Handlers ---
  const openCreateClass = () => {
    setEditingClass(null);
    setClassNameInput('');
    setClassDescInput('');
    setClassFormOpen(true);
  };

  const openEditClass = (cls: ClassGroup) => {
    setEditingClass(cls);
    setClassNameInput(cls.name);
    setClassDescInput(cls.description);
    setClassFormOpen(true);
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!classNameInput.trim()) return;
    setSavingClass(true);
    try {
      if (editingClass) {
        await updateClassGroup(editingClass.id, classNameInput, classDescInput);
        setClasses((prev) =>
          prev.map((c) =>
            c.id === editingClass.id
              ? { ...c, name: classNameInput.trim(), description: classDescInput.trim() }
              : c
          )
        );
        showToast('Đã cập nhật thông tin lớp học.');
      } else {
        const created = await createClassGroup(classNameInput, classDescInput, user?.id);
        setClasses((prev) => [created, ...prev]);
        showToast(`Đã tạo lớp "${created.name}".`);
      }
      setClassFormOpen(false);
    } catch (err: any) {
      setError(err?.message || 'Không thể lưu lớp học.');
    } finally {
      setSavingClass(false);
    }
  };

  const handleDeleteClass = async (cls: ClassGroup) => {
    if (!window.confirm(`Xóa lớp "${cls.name}"? Điểm và tài khoản học viên sẽ không bị xóa.`)) {
      return;
    }
    try {
      await deleteClassGroup(cls.id);
      setClasses((prev) => prev.filter((c) => c.id !== cls.id));
      if (classFilter === cls.id) setClassFilter('all');
      showToast(`Đã xóa lớp "${cls.name}".`);
    } catch (err: any) {
      setError(err?.message || 'Không thể xóa lớp học.');
    }
  };

  const openManageMembers = (cls: ClassGroup) => {
    setManagingClassId(cls.id);
    setMemberDraftIds([...cls.studentIds]);
    setMemberSearch('');
  };

  const handleSaveMembers = async () => {
    if (!managingClass) return;
    setSavingMembers(true);
    try {
      await setClassMembers(managingClass.id, managingClass.studentIds, memberDraftIds);
      setClasses((prev) =>
        prev.map((c) =>
          c.id === managingClass.id ? { ...c, studentIds: [...memberDraftIds] } : c
        )
      );
      setManagingClassId(null);
      showToast(`Đã cập nhật danh sách học viên lớp "${managingClass.name}".`);
    } catch (err: any) {
      setError(err?.message || 'Không thể cập nhật thành viên lớp.');
    } finally {
      setSavingMembers(false);
    }
  };

  const handleToggleStudentClassQuick = async (studentId: string, cls: ClassGroup) => {
    const isIn = cls.studentIds.includes(studentId);
    const nextIds = isIn
      ? cls.studentIds.filter((id) => id !== studentId)
      : [...cls.studentIds, studentId];
    try {
      await setClassMembers(cls.id, cls.studentIds, nextIds);
      setClasses((prev) =>
        prev.map((c) => (c.id === cls.id ? { ...c, studentIds: nextIds } : c))
      );
      showToast(
        isIn ? `Đã gỡ học viên khỏi lớp "${cls.name}".` : `Đã thêm học viên vào lớp "${cls.name}".`
      );
    } catch (err: any) {
      setError(err?.message || 'Không thể thay đổi lớp học viên.');
    }
  };

  const handleChangeRole = async (account: StudentProgressRow, nextRole: UserRole) => {
    if (account.id === user?.id) return;
    setUpdatingRoleId(account.id);
    try {
      await updateAccountRole(account.id, nextRole);
      setAccounts((prev) =>
        prev.map((a) => (a.id === account.id ? { ...a, role: nextRole } : a))
      );
      showToast(`Đã chuyển "${account.fullName}" sang vai trò ${ROLE_LABELS[nextRole]}.`);
    } catch (err: any) {
      setError(err?.message || 'Không thể cập nhật vai trò tài khoản.');
    } finally {
      setUpdatingRoleId(null);
    }
  };

  const filteredRoleAccounts = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (roleFilter !== 'all' && acc.role !== roleFilter) return false;
      if (q && !acc.fullName.toLowerCase().includes(q) && !acc.email.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [accounts, roleSearch, roleFilter]);

  if (!isStaff) {
    return (
      <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-8 text-center shadow-card space-y-3">
        <GraduationCap className="w-10 h-10 text-[#7B7266] mx-auto" strokeWidth={1.5} />
        <h2 className="text-lg font-medium text-[#1F1B16]">Chỉ dành cho Giáo viên & Quản trị viên</h2>
        <p className="text-[13px] text-[#5E554A]">
          Tài khoản hiện tại không có quyền xem bảng điểm học viên. Liên hệ Quản trị viên trung tâm để được cấp quyền Giáo viên.
        </p>
      </div>
    );
  }

  const renderBandCell = (band: number | null, skill?: SkillType) => {
    if (band === null) {
      return <span className="text-[12px] text-[#9A9083] font-mono">—</span>;
    }
    const colorStyle = skill
      ? { backgroundColor: SKILL_PALETTE[skill].softBg, color: SKILL_PALETTE[skill].textOnSoft }
      : { backgroundColor: '#EEF2FF', color: '#3730A3' };
    return (
      <span
        style={colorStyle}
        className="inline-flex items-center justify-center px-2 py-0.5 rounded-md font-mono tabular-nums text-[12px] font-medium"
      >
        {band.toFixed(1)}
      </span>
    );
  };

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] text-[#4338CA] border border-[#4338CA]/15 flex items-center justify-center shrink-0 mt-0.5">
            <GraduationCap className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-[24px] leading-[1.2] font-medium text-[#1F1B16]">
                Bảng điểm & Quản lý Học viên
              </h1>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#EFE9DF] text-[#5E554A] border border-[#1F1B16]/[0.08]">
                {isAdmin ? 'Quản trị viên' : 'Giáo viên'}
              </span>
            </div>
            <p className="text-[14px] text-[#5E554A] mt-0.5">
              Theo dõi điểm số, xem chi tiết bài làm của từng học viên và xuất bảng tổng hợp theo lớp.
            </p>
          </div>
        </div>

        <button
          onClick={loadData}
          disabled={loading}
          className="h-9 px-3.5 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[13px] font-medium text-[#1F1B16] inline-flex items-center gap-2 self-start sm:self-auto transition-colors duration-150 disabled:opacity-60"
        >
          <RefreshCw className={`w-4 h-4 text-[#5E554A] ${loading ? 'animate-spin' : ''}`} strokeWidth={1.5} />
          Làm mới dữ liệu
        </button>
      </div>

      {/* Toast & Alerts */}
      {toast && (
        <div className="rounded-xl bg-[#16A34A]/10 border border-[#16A34A]/25 px-4 py-2.5 text-[13px] text-[#15803D] font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          <span>{toast}</span>
        </div>
      )}

      {warning && (
        <div className="rounded-xl bg-[#FFFBEB] border border-[#B45309]/25 px-4 py-3 text-[13px] text-[#92400E] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" strokeWidth={1.5} />
          <div>{warning}</div>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-[#FEF2F2] border border-[#DC2626]/25 px-4 py-3 text-[13px] text-[#B91C1C] flex items-center justify-between gap-3">
          <span>{error}</span>
          <button onClick={() => setError('')} className="p-1 hover:bg-[#DC2626]/10 rounded">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="inline-flex flex-wrap gap-1 bg-[#EFE9DF] p-1 rounded-xl border border-[#1F1B16]/[0.06]">
        <button
          onClick={() => setActiveTab('gradebook')}
          className={`px-3.5 py-2 rounded-lg text-[13px] font-medium inline-flex items-center gap-2 transition-colors duration-150 ${
            activeTab === 'gradebook'
              ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
              : 'text-[#5E554A] hover:text-[#1F1B16]'
          }`}
        >
          <Users className="w-4 h-4" strokeWidth={1.5} />
          Bảng điểm tổng hợp
          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#EFE9DF] text-[#5E554A]">
            {students.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('classes')}
          className={`px-3.5 py-2 rounded-lg text-[13px] font-medium inline-flex items-center gap-2 transition-colors duration-150 ${
            activeTab === 'classes'
              ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
              : 'text-[#5E554A] hover:text-[#1F1B16]'
          }`}
        >
          <FolderKanban className="w-4 h-4" strokeWidth={1.5} />
          Quản lý Lớp học
          <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#EFE9DF] text-[#5E554A]">
            {classes.length}
          </span>
        </button>

        {isAdmin && (
          <button
            onClick={() => setActiveTab('roles')}
            className={`px-3.5 py-2 rounded-lg text-[13px] font-medium inline-flex items-center gap-2 transition-colors duration-150 ${
              activeTab === 'roles'
                ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                : 'text-[#5E554A] hover:text-[#1F1B16]'
            }`}
          >
            <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
            Phân quyền tài khoản
            <span className="text-[11px] font-mono px-1.5 py-0.5 rounded bg-[#EFE9DF] text-[#5E554A]">
              {accounts.length}
            </span>
          </button>
        )}
      </div>

      {/* ================= TAB 1: GRADEBOOK ================= */}
      {activeTab === 'gradebook' && (
        <div className="space-y-5">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-4 shadow-card">
              <div className="text-[12px] text-[#7B7266]">Học viên trong danh sách</div>
              <div className="text-[26px] font-mono font-medium tabular-nums text-[#1F1B16] mt-1">
                {kpiStats.studentCount}
              </div>
              <div className="text-[12px] text-[#5E554A] mt-0.5">
                {kpiStats.activeStudents} học viên đã có bài nộp
              </div>
            </div>

            <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-4 shadow-card">
              <div className="text-[12px] text-[#7B7266]">Tổng lượt làm bài</div>
              <div className="text-[26px] font-mono font-medium tabular-nums text-[#1F1B16] mt-1">
                {kpiStats.totalAttempts}
              </div>
              <div className="text-[12px] text-[#5E554A] mt-0.5">
                Theo bộ lọc đang chọn
              </div>
            </div>

            <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-4 shadow-card">
              <div className="text-[12px] text-[#7B7266]">Band trung bình nhóm</div>
              <div className="text-[26px] font-mono font-medium tabular-nums text-[#4338CA] mt-1">
                {kpiStats.avgBand !== null ? kpiStats.avgBand.toFixed(1) : '—'}
              </div>
              <div className="text-[12px] text-[#5E554A] mt-0.5">
                Làm tròn chuẩn IELTS (0.5)
              </div>
            </div>

            <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-4 shadow-card">
              <div className="text-[12px] text-[#7B7266]">Số lớp học</div>
              <div className="text-[26px] font-mono font-medium tabular-nums text-[#1F1B16] mt-1">
                {kpiStats.classCount}
              </div>
              <button
                onClick={() => setActiveTab('classes')}
                className="text-[12px] text-[#5B21B6] hover:underline mt-0.5 font-medium"
              >
                Quản lý lớp học →
              </button>
            </div>
          </div>

          {/* Filter + Export Card */}
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[14px] font-medium text-[#1F1B16]">
                <Filter className="w-4 h-4 text-[#7B7266]" strokeWidth={1.5} />
                Bộ lọc & Xuất bảng điểm
                {hasActiveFilters && (
                  <button
                    onClick={() => {
                      setSearchQuery('');
                      setClassFilter('all');
                      setSkillFilter('all');
                      setModeFilter('all');
                      setDateFrom('');
                      setDateTo('');
                    }}
                    className="text-[12px] text-[#5B21B6] hover:underline ml-2"
                  >
                    Xóa lọc
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => exportGradebookSummaryCsv(gradebookRows, exportLabelSuffix)}
                  disabled={gradebookRows.length === 0}
                  className="h-9 px-3.5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" strokeWidth={1.5} />
                  Xuất bảng tổng hợp (.csv)
                </button>
                <button
                  onClick={() => exportDetailedAttemptsCsv(gradebookRows, exportLabelSuffix)}
                  disabled={kpiStats.totalAttempts === 0}
                  className="h-9 px-3.5 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[#1F1B16] text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150 disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5 text-[#5E554A]" strokeWidth={1.5} />
                  Xuất chi tiết từng bài (.csv)
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
              {/* Search */}
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-[#7B7266] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Tìm tên hoặc email học viên..."
                  className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] text-[13px] text-[#1F1B16] placeholder:text-[#7B7266] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                />
              </div>

              {/* Class */}
              <select
                value={classFilter}
                onChange={(e) => setClassFilter(e.target.value)}
                className="h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-3 text-[13px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
              >
                <option value="all">Tất cả lớp học</option>
                <option value="unassigned">Chưa xếp lớp</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    Lớp: {c.name} ({c.studentIds.length})
                  </option>
                ))}
              </select>

              {/* Skill */}
              <select
                value={skillFilter}
                onChange={(e) => setSkillFilter(e.target.value as 'all' | SkillType)}
                className="h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-3 text-[13px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
              >
                <option value="all">Tất cả kỹ năng</option>
                <option value="reading">Reading</option>
                <option value="listening">Listening</option>
                <option value="writing">Writing</option>
                <option value="speaking">Speaking</option>
              </select>

              {/* Mode */}
              <select
                value={modeFilter}
                onChange={(e) => setModeFilter(e.target.value as 'all' | ExamMode)}
                className="h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-3 text-[13px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
              >
                <option value="all">Thi thử & Luyện tập</option>
                <option value="mock">Chỉ bài Thi thử</option>
                <option value="practice">Chỉ bài Luyện tập</option>
              </select>

              {/* Sort */}
              <div className="relative">
                <ArrowUpDown className="w-3.5 h-3.5 text-[#7B7266] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <select
                  value={sortField}
                  onChange={(e) => setSortField(e.target.value as SortField)}
                  className="w-full h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] pl-8 pr-3 text-[13px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                >
                  <option value="latest">Mới làm gần nhất</option>
                  <option value="overall">Band TB cao nhất</option>
                  <option value="attempts">Nhiều bài làm nhất</option>
                  <option value="name">Tên A → Z</option>
                </select>
              </div>
            </div>

            {/* Date range row */}
            <div className="flex flex-wrap items-center gap-3 text-[12px] text-[#5E554A]">
              <span className="font-medium">Khoảng thời gian làm bài:</span>
              <label className="inline-flex items-center gap-1.5">
                <span>Từ</span>
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="h-8 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2.5 text-[12px] font-mono text-[#1F1B16]"
                />
              </label>
              <label className="inline-flex items-center gap-1.5">
                <span>Đến</span>
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="h-8 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2.5 text-[12px] font-mono text-[#1F1B16]"
                />
              </label>
            </div>
          </div>

          {/* Gradebook Table */}
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] shadow-card overflow-hidden">
            {loading ? (
              <div className="p-10 text-center text-[13px] text-[#7B7266]">
                Đang tải dữ liệu học viên...
              </div>
            ) : gradebookRows.length === 0 ? (
              <div className="p-10 text-center text-[13px] text-[#7B7266]">
                Không tìm thấy học viên nào khớp với bộ lọc hiện tại.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[820px]">
                  <thead>
                    <tr className="border-b border-[#1F1B16]/[0.08] bg-[#F7F4EE] text-[12px] font-medium text-[#5E554A]">
                      <th className="py-3 px-4">Học viên & Lớp</th>
                      <th className="py-3 px-3 text-center">Số bài</th>
                      <th className="py-3 px-3 text-center">Reading</th>
                      <th className="py-3 px-3 text-center">Listening</th>
                      <th className="py-3 px-3 text-center">Writing</th>
                      <th className="py-3 px-3 text-center">Speaking</th>
                      <th className="py-3 px-3 text-center">TB Chung</th>
                      <th className="py-3 px-3 text-center">Gần nhất</th>
                      <th className="py-3 px-4 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1F1B16]/[0.06] text-[13px]">
                    {gradebookRows.map((row) => (
                      <tr
                        key={row.student.id}
                        className="hover:bg-[#EFE9DF]/40 transition-colors duration-150"
                      >
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#1F1B16]">{row.student.fullName}</div>
                          <div className="text-[12px] text-[#7B7266]">{row.student.email}</div>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {row.classNames.length > 0 ? (
                              row.classNames.map((name) => (
                                <span
                                  key={name}
                                  className="text-[11px] px-1.5 py-0.5 rounded bg-[#EFE9DF] text-[#5E554A] border border-[#1F1B16]/[0.06]"
                                >
                                  {name}
                                </span>
                              ))
                            ) : (
                              <span className="text-[11px] text-[#9A9083] italic">Chưa xếp lớp</span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-[#1F1B16]">
                          {row.filteredRecords.length}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {renderBandCell(row.readingAvg, 'reading')}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {renderBandCell(row.listeningAvg, 'listening')}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {renderBandCell(row.writingAvg, 'writing')}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {renderBandCell(row.speakingAvg, 'speaking')}
                        </td>
                        <td className="py-3 px-3 text-center">
                          {renderBandCell(row.overallAvg)}
                        </td>
                        <td className="py-3 px-3 text-center font-mono tabular-nums text-[12px] text-[#7B7266]">
                          {row.latestDate || '—'}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => {
                              setSelectedStudentId(row.student.id);
                              setStudentModalSkillFilter('all');
                              setStudentModalDate(
                                dateFrom && dateFrom === dateTo ? dateFrom : ''
                              );
                              setStudentModalUseGlobalFilter(false);
                            }}
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[#1F1B16] text-[12px] font-medium transition-colors duration-150"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#5B21B6]" strokeWidth={1.5} />
                            Xem bài làm
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ================= TAB 2: CLASS MANAGEMENT ================= */}
      {activeTab === 'classes' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] font-medium text-[#1F1B16]">Danh sách Lớp học</h2>
              <p className="text-[13px] text-[#5E554A]">
                Tạo lớp và gán học viên để lọc, theo dõi tiến độ và xuất bảng điểm riêng từng lớp.
              </p>
            </div>
            <button
              onClick={openCreateClass}
              disabled={!classesTableReady}
              className="h-9 px-4 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[13px] font-medium inline-flex items-center gap-1.5 self-start sm:self-auto transition-colors duration-150 disabled:opacity-50"
            >
              <Plus className="w-4 h-4" strokeWidth={1.5} /> Tạo lớp mới
            </button>
          </div>

          {classes.length === 0 ? (
            <div className="rounded-2xl bg-[#FDFBF7] border border-dashed border-[#1F1B16]/[0.15] p-10 text-center space-y-3">
              <FolderKanban className="w-9 h-9 text-[#7B7266] mx-auto" strokeWidth={1.5} />
              <div className="text-[14px] font-medium text-[#1F1B16]">Chưa có lớp học nào</div>
              <p className="text-[13px] text-[#5E554A]">
                Bấm “Tạo lớp mới” để bắt đầu gom nhóm học viên theo lớp (VD: IELTS 6.5 - Tối 2/4/6).
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {classes.map((cls) => {
                const classStudents = students.filter((s) => cls.studentIds.includes(s.id));
                const classRecords = classStudents.flatMap((s) => s.scoreHistory);
                const classAvg = calcSkillAvgBand(classRecords);
                return (
                  <div
                    key={cls.id}
                    className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 shadow-card flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="text-[15px] font-medium text-[#1F1B16] truncate">
                            {cls.name}
                          </h3>
                          {cls.description && (
                            <p className="text-[12px] text-[#5E554A] mt-0.5 line-clamp-2">
                              {cls.description}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => openEditClass(cls)}
                            title="Sửa lớp"
                            className="p-1.5 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#1F1B16]"
                          >
                            <Pencil className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                          <button
                            onClick={() => handleDeleteClass(cls)}
                            title="Xóa lớp"
                            className="p-1.5 rounded-lg text-[#7B7266] hover:bg-[#FEF2F2] hover:text-[#DC2626]"
                          >
                            <Trash2 className="w-3.5 h-3.5" strokeWidth={1.5} />
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-1">
                        <div className="rounded-lg bg-[#F7F4EE] p-2.5 text-center border border-[#1F1B16]/[0.06]">
                          <div className="text-[11px] text-[#7B7266]">Học viên</div>
                          <div className="text-[16px] font-mono font-medium text-[#1F1B16] mt-0.5">
                            {classStudents.length}
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#F7F4EE] p-2.5 text-center border border-[#1F1B16]/[0.06]">
                          <div className="text-[11px] text-[#7B7266]">Tổng bài</div>
                          <div className="text-[16px] font-mono font-medium text-[#1F1B16] mt-0.5">
                            {classRecords.length}
                          </div>
                        </div>
                        <div className="rounded-lg bg-[#EEF2FF]/70 p-2.5 text-center border border-[#4338CA]/15">
                          <div className="text-[11px] text-[#4338CA]">Band TB</div>
                          <div className="text-[16px] font-mono font-medium text-[#3730A3] mt-0.5">
                            {classAvg !== null ? classAvg.toFixed(1) : '—'}
                          </div>
                        </div>
                      </div>

                      {classStudents.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {classStudents.slice(0, 5).map((st) => (
                            <span
                              key={st.id}
                              className="text-[11px] px-2 py-0.5 rounded-full bg-[#EFE9DF] text-[#5E554A]"
                            >
                              {st.fullName}
                            </span>
                          ))}
                          {classStudents.length > 5 && (
                            <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F7F4EE] text-[#7B7266]">
                              +{classStudents.length - 5} học viên
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2 pt-3 border-t border-[#1F1B16]/[0.06]">
                      <button
                        onClick={() => openManageMembers(cls)}
                        className="flex-1 h-8 px-3 rounded-lg bg-[#F7F4EE] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.1] text-[#1F1B16] text-[12px] font-medium inline-flex items-center justify-center gap-1.5"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-[#5E554A]" strokeWidth={1.5} />
                        Xếp học viên
                      </button>
                      <button
                        onClick={() => {
                          setClassFilter(cls.id);
                          setActiveTab('gradebook');
                        }}
                        className="flex-1 h-8 px-3 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[12px] font-medium inline-flex items-center justify-center gap-1.5"
                      >
                        Xem bảng điểm
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ================= TAB 3: ROLE MANAGEMENT (ADMIN ONLY) ================= */}
      {activeTab === 'roles' && isAdmin && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 shadow-card space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-[16px] font-medium text-[#1F1B16]">
                  Phân quyền tài khoản trung tâm
                </h2>
                <p className="text-[13px] text-[#5E554A] mt-0.5">
                  Cấp quyền <strong>Giáo viên</strong> để xem bảng điểm, lớp học & bài làm (không sửa/xóa đề CMS).
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#7B7266] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
                  <input
                    type="text"
                    value={roleSearch}
                    onChange={(e) => setRoleSearch(e.target.value)}
                    placeholder="Tìm tên hoặc email..."
                    className="h-9 pl-9 pr-3 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] text-[13px] text-[#1F1B16]"
                  />
                </div>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
                  className="h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-3 text-[13px] text-[#1F1B16]"
                >
                  <option value="all">Tất cả vai trò</option>
                  <option value="student">Học viên</option>
                  <option value="teacher">Giáo viên</option>
                  <option value="admin">Quản trị viên</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-[#1F1B16]/[0.08] bg-[#F7F4EE] text-[12px] font-medium text-[#5E554A]">
                    <th className="py-2.5 px-4">Họ và tên</th>
                    <th className="py-2.5 px-4">Email</th>
                    <th className="py-2.5 px-4 text-center">Số bài đã làm</th>
                    <th className="py-2.5 px-4 text-right">Vai trò</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F1B16]/[0.06] text-[13px]">
                  {filteredRoleAccounts.map((acc) => {
                    const isSelf = acc.id === user?.id;
                    return (
                      <tr key={acc.id} className="hover:bg-[#EFE9DF]/35">
                        <td className="py-3 px-4 font-medium text-[#1F1B16]">
                          {acc.fullName}
                          {isSelf && (
                            <span className="ml-2 text-[11px] px-1.5 py-0.5 rounded bg-[#EEF2FF] text-[#4338CA]">
                              Bạn
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-[#5E554A]">{acc.email}</td>
                        <td className="py-3 px-4 text-center font-mono text-[#5E554A]">
                          {acc.scoreHistory.length}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <select
                            value={acc.role}
                            disabled={isSelf || updatingRoleId === acc.id}
                            onChange={(e) => handleChangeRole(acc, e.target.value as UserRole)}
                            className={`h-8 rounded-lg border px-2.5 text-[12px] font-medium focus:outline-none focus:ring-2 focus:ring-[#5B21B6] disabled:opacity-60 ${
                              acc.role === 'admin'
                                ? 'bg-[#FEF2F2] border-[#DC2626]/25 text-[#991B1B]'
                                : acc.role === 'teacher'
                                  ? 'bg-[#EEF2FF] border-[#4338CA]/25 text-[#3730A3]'
                                  : 'bg-[#F7F4EE] border-[#1F1B16]/[0.12] text-[#1F1B16]'
                            }`}
                          >
                            <option value="student">Học viên</option>
                            <option value="teacher">Giáo viên</option>
                            <option value="admin">Quản trị viên</option>
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= STUDENT DETAIL MODAL ================= */}
      {selectedStudent &&
        createPortal(
          <div className="fixed inset-0 z-[75] flex items-center justify-center p-4 bg-[#1F1B16]/45 backdrop-blur-[2px]">
            <div className="bg-[#FDFBF7] rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-floating border border-[#1F1B16]/[0.08]">
              {/* Header */}
              <div className="px-6 py-4 border-b border-[#1F1B16]/[0.08] bg-[#F7F4EE] flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <h3 className="text-[17px] font-medium text-[#1F1B16] truncate">
                    {selectedStudent.fullName}
                  </h3>
                  <div className="text-[12px] text-[#5E554A] mt-0.5 flex flex-wrap items-center gap-2">
                    <span>{selectedStudent.email}</span>
                    {selectedStudent.goals?.overall && (
                      <span className="font-mono text-[#4338CA]">
                        · Mục tiêu Band {selectedStudent.goals.overall.toFixed(1)}
                      </span>
                    )}
                    <span className="font-mono text-[#92400E]">
                      · Chuỗi {selectedStudent.streakDays} ngày
                    </span>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedStudentId(null)}
                  className="p-2 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#1F1B16]"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              {/* Body */}
              <div className="p-6 overflow-y-auto space-y-5">
                {/* Quick class assignment pills */}
                {classes.length > 0 && (
                  <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-3.5 space-y-2">
                    <div className="text-[12px] font-medium text-[#5E554A]">
                      Lớp học của học viên (bấm để thêm / gỡ nhanh):
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {classes.map((cls) => {
                        const active = cls.studentIds.includes(selectedStudent.id);
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() => handleToggleStudentClassQuick(selectedStudent.id, cls)}
                            className={`px-2.5 py-1 rounded-full text-[12px] font-medium border transition-colors ${
                              active
                                ? 'bg-[#5B21B6] text-white border-[#5B21B6]'
                                : 'bg-[#FDFBF7] text-[#5E554A] border-[#1F1B16]/[0.12] hover:bg-[#EFE9DF]'
                            }`}
                          >
                            {active ? '✓ ' : '+ '}
                            {cls.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Date filter + 4-skill summary */}
                {(() => {
                  const dateCounts = new Map<string, number>();
                  selectedStudent.scoreHistory.forEach((r) => {
                    if (r.date) dateCounts.set(r.date, (dateCounts.get(r.date) || 0) + 1);
                  });
                  const availableDates = Array.from(dateCounts.entries()).sort((a, b) =>
                    b[0].localeCompare(a[0])
                  );

                  const sourceRecords = studentModalUseGlobalFilter
                    ? filterRecords(selectedStudent.scoreHistory)
                    : selectedStudent.scoreHistory;
                  const baseRecords = studentModalDate
                    ? sourceRecords.filter((r) => r.date === studentModalDate)
                    : sourceRecords;
                  const visibleRecords = [...baseRecords]
                    .reverse()
                    .filter((r) =>
                      studentModalSkillFilter === 'all' ? true : r.skill === studentModalSkillFilter
                    );

                  const skillSummaries: {
                    skill: SkillType;
                    label: string;
                    icon: React.ComponentType<any>;
                  }[] = [
                    { skill: 'reading', label: 'Reading', icon: BookOpen },
                    { skill: 'listening', label: 'Listening', icon: Headphones },
                    { skill: 'writing', label: 'Writing', icon: PenTool },
                    { skill: 'speaking', label: 'Speaking', icon: Mic }
                  ];

                  const skillAvgs = skillSummaries
                    .map(({ skill }) => calcSkillAvgBand(baseRecords.filter((r) => r.skill === skill)))
                    .filter((v): v is number => v !== null);
                  const periodOverall =
                    skillAvgs.length > 0
                      ? roundHalfBand(skillAvgs.reduce((a, b) => a + b, 0) / skillAvgs.length)
                      : null;

                  return (
                    <>
                      {/* Specific Date Selector */}
                      <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#5E554A]">
                          <Calendar className="w-4 h-4 text-[#5B21B6] shrink-0" strokeWidth={1.5} />
                          <span className="font-medium text-[#1F1B16]">Xem điểm theo ngày:</span>
                          <select
                            value={studentModalDate}
                            onChange={(e) => setStudentModalDate(e.target.value)}
                            className="h-8 rounded-lg bg-[#FDFBF7] border border-[#1F1B16]/[0.12] px-2.5 text-[12px] font-mono text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                          >
                            <option value="">
                              Tất cả các ngày ({sourceRecords.length} bài)
                            </option>
                            {availableDates.map(([d, cnt]) => (
                              <option key={d} value={d}>
                                {d} ({cnt} bài)
                              </option>
                            ))}
                          </select>
                          <input
                            type="date"
                            value={studentModalDate}
                            onChange={(e) => setStudentModalDate(e.target.value)}
                            aria-label="Chọn ngày cụ thể"
                            className="h-8 rounded-lg bg-[#FDFBF7] border border-[#1F1B16]/[0.12] px-2.5 text-[12px] font-mono text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                          />
                          {studentModalDate && (
                            <button
                              type="button"
                              onClick={() => setStudentModalDate('')}
                              className="h-8 px-2.5 rounded-lg text-[12px] font-medium text-[#5B21B6] hover:bg-[#EFE9DF]"
                            >
                              Xem tất cả ngày
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2 text-[12px]">
                          <span className="text-[#5E554A]">
                            {studentModalDate ? `TB ngày ${studentModalDate}:` : 'TB tổng 4 kỹ năng:'}
                          </span>
                          <span className="px-2.5 py-1 rounded-md bg-[#EEF2FF] text-[#3730A3] border border-[#4338CA]/15 font-mono font-semibold tabular-nums">
                            {periodOverall !== null ? `Band ${periodOverall.toFixed(1)}` : '—'}
                          </span>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {skillSummaries.map(({ skill, label, icon: Icon }) => {
                          const list = baseRecords.filter((r) => r.skill === skill);
                          const avg = calcSkillAvgBand(list);
                          const pal = SKILL_PALETTE[skill];
                          return (
                            <div
                              key={skill}
                              style={pal.topAccentStyle}
                              className="rounded-xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] border-t-2 p-3"
                            >
                              <div className="flex items-center justify-between text-[12px] text-[#5E554A]">
                                <span className="inline-flex items-center gap-1.5 font-medium">
                                  <Icon className="w-3.5 h-3.5" style={{ color: pal.ink }} />
                                  {label}
                                </span>
                                <span className="font-mono text-[11px] text-[#7B7266]">
                                  {list.length} bài
                                </span>
                              </div>
                              <div className="text-[20px] font-mono font-medium text-[#1F1B16] mt-1">
                                {avg !== null ? `Band ${avg.toFixed(1)}` : '—'}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Filter bar inside student modal */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="inline-flex bg-[#EFE9DF] p-1 rounded-lg border border-[#1F1B16]/[0.06]">
                          {(
                            [
                              { id: 'all', label: 'Tất cả' },
                              { id: 'reading', label: 'Reading' },
                              { id: 'listening', label: 'Listening' },
                              { id: 'writing', label: 'Writing' },
                              { id: 'speaking', label: 'Speaking' }
                            ] as const
                          ).map((tab) => (
                            <button
                              key={tab.id}
                              onClick={() => setStudentModalSkillFilter(tab.id)}
                              className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors ${
                                studentModalSkillFilter === tab.id
                                  ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                                  : 'text-[#5E554A] hover:text-[#1F1B16]'
                              }`}
                            >
                              {tab.label}
                            </button>
                          ))}
                        </div>

                        {hasActiveFilters && (
                          <label className="inline-flex items-center gap-2 text-[12px] text-[#5E554A] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={studentModalUseGlobalFilter}
                              onChange={(e) => setStudentModalUseGlobalFilter(e.target.checked)}
                              className="accent-[#5B21B6]"
                            />
                            Áp dụng bộ lọc ngày/hình thức bên ngoài
                          </label>
                        )}
                      </div>

                      {/* Attempts list */}
                      {visibleRecords.length === 0 ? (
                        <div className="rounded-xl bg-[#F7F4EE] border border-dashed border-[#1F1B16]/[0.12] p-8 text-center text-[13px] text-[#7B7266]">
                          Học viên chưa có bài nộp nào cho mục này.
                        </div>
                      ) : (
                        <div className="divide-y divide-[#1F1B16]/[0.06] border border-[#1F1B16]/[0.08] rounded-xl bg-[#FDFBF7]">
                          {visibleRecords.map((rec) => (
                            <div
                              key={rec.id}
                              className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#EFE9DF]/35"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2 mb-1">
                                  <span
                                    className={`text-[11px] font-mono px-1.5 py-0.5 rounded capitalize ${SKILL_PALETTE[rec.skill].badgeClass}`}
                                  >
                                    {rec.skill}
                                  </span>
                                  <span className="text-[12px] text-[#7B7266]">
                                    {rec.mode === 'mock' ? 'Thi thử' : 'Luyện tập'}
                                  </span>
                                  <span className="text-[12px] font-mono text-[#7B7266]">
                                    · {rec.date}
                                  </span>
                                  {typeof rec.correctCount === 'number' &&
                                    typeof rec.totalQuestions === 'number' && (
                                      <span className="text-[12px] font-mono text-[#16A34A]">
                                        · {rec.correctCount}/{rec.totalQuestions} câu
                                      </span>
                                    )}
                                  {typeof rec.wordCount === 'number' && (
                                    <span className="text-[12px] font-mono text-[#5E554A]">
                                      · {rec.wordCount} từ
                                    </span>
                                  )}
                                </div>
                                <div className="text-[14px] font-medium text-[#1F1B16] truncate">
                                  {rec.examTitle}
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <span className="px-2.5 py-1 rounded-md bg-[#EEF2FF] text-[#3730A3] border border-[#4338CA]/15 font-mono text-[12px] font-medium">
                                  Band {rec.band.toFixed(1)}
                                </span>
                                {rec.details ? (
                                  <>
                                    <button
                                      onClick={() =>
                                        setReviewRecord({
                                          studentName: selectedStudent.fullName,
                                          record: rec
                                        })
                                      }
                                      className="h-8 px-3 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[#1F1B16] text-[12px] font-medium inline-flex items-center gap-1.5"
                                    >
                                      <Eye className="w-3.5 h-3.5 text-[#5E554A]" strokeWidth={1.5} />
                                      Chi tiết
                                    </button>
                                    {(rec.skill === 'reading' || rec.skill === 'listening') &&
                                      rec.details.questionItems && (
                                        <button
                                          onClick={() => {
                                            setSelectedStudentId(null);
                                            onReviewAttempt(rec);
                                          }}
                                          title="Mở lại đúng giao diện bài thi CBT của học viên"
                                          className="h-8 px-2.5 rounded-lg bg-[#EEF2FF] hover:bg-[#E0E7FF] text-[#3730A3] text-[12px] font-medium inline-flex items-center gap-1"
                                        >
                                          <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.5} />
                                          CBT
                                        </button>
                                      )}
                                  </>
                                ) : (
                                  <span className="text-[12px] text-[#7B7266] px-1">
                                    Chỉ có điểm
                                  </span>
                                )}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ================= SUBMISSION DETAIL REVIEW MODAL ================= */}
      {reviewRecord &&
        createPortal(
          <div className="fixed inset-0 z-[85] flex items-center justify-center p-4 bg-[#1F1B16]/50 backdrop-blur-[2px]">
            <div className="bg-[#FDFBF7] rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-floating border border-[#1F1B16]/[0.08]">
              <div className="px-6 py-4 border-b border-[#1F1B16]/[0.08] flex items-center justify-between gap-3 bg-[#F7F4EE]">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1 text-[12px]">
                    <span className="font-medium text-[#1F1B16] inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-[#5B21B6]" />
                      {reviewRecord.studentName}
                    </span>
                    <span className="font-mono text-[#5B21B6] capitalize">
                      · {reviewRecord.record.skill}
                    </span>
                    <span className="font-mono font-medium text-[#1F1B16]">
                      · Band {reviewRecord.record.band.toFixed(1)}
                    </span>
                    <span className="font-mono text-[#7B7266]">· {reviewRecord.record.date}</span>
                  </div>
                  <h3 className="text-[16px] font-medium text-[#1F1B16] truncate">
                    {reviewRecord.record.examTitle}
                  </h3>
                </div>
                <button
                  onClick={() => setReviewRecord(null)}
                  className="p-2 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#1F1B16]"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-6">
                {reviewRecord.record.details?.questionItems && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="text-[14px] font-medium text-[#1F1B16]">
                        Chi tiết câu trả lời ({reviewRecord.record.details.questionItems.length} câu)
                      </h4>
                      <span className="text-[12px] font-mono font-medium text-[#16A34A]">
                        Đúng{' '}
                        {reviewRecord.record.correctCount ??
                          reviewRecord.record.details.questionItems.filter((i) => i.correct).length}
                        /
                        {reviewRecord.record.totalQuestions ??
                          reviewRecord.record.details.questionItems.length}
                      </span>
                    </div>
                    {reviewRecord.record.details.questionItems.map((item, idx) => (
                      <div
                        key={`${item.questionId}-${idx}`}
                        className={`rounded-xl border p-4 space-y-2 ${
                          item.correct
                            ? 'border-[#16A34A]/25 bg-[#16A34A]/[0.04]'
                            : (item.pointsEarned || 0) > 0
                              ? 'border-[#D97706]/30 bg-[#D97706]/[0.05]'
                              : 'border-[#DC2626]/25 bg-[#DC2626]/[0.04]'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="mr-2 text-[12px] font-medium text-[#5B21B6]">
                              {item.sectionTitle}
                            </span>
                            <span className="text-[12px] font-mono text-[#7B7266]">
                              Câu {item.questionId}
                            </span>
                          </div>
                          {item.correct ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                          ) : (
                            <X className="h-4 w-4 shrink-0 text-[#DC2626]" />
                          )}
                        </div>
                        <p className="text-[14px] font-medium leading-relaxed text-[#1F1B16]">
                          {item.prompt}
                        </p>
                        <div className="grid gap-2 text-[13px] sm:grid-cols-2">
                          <p className="rounded-lg bg-[#FDFBF7] p-2.5 text-[#1F1B16] border border-[#1F1B16]/[0.06]">
                            <span className="font-medium">Học viên trả lời:</span>{' '}
                            {item.userAnswer || 'Bỏ trống'}
                          </p>
                          <p className="rounded-lg bg-[#16A34A]/[0.08] p-2.5 text-[#1F1B16] border border-[#16A34A]/20">
                            <span className="font-medium">Đáp án đúng:</span> {item.correctAnswer}
                          </p>
                        </div>
                        {item.explanation && (
                          <p className="rounded-lg border border-[#1F1B16]/[0.08] bg-[#FDFBF7] p-3 text-[13px] leading-relaxed text-[#5E554A]">
                            <span className="font-medium text-[#1F1B16]">Giải thích: </span>
                            {item.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {reviewRecord.record.details?.essay && (
                  <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-5 space-y-2">
                    <div className="flex items-center justify-between text-[13px] font-medium text-[#1F1B16]">
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-[#5B21B6]" />
                        Bài viết của học viên ({reviewRecord.record.wordCount || 0} từ)
                      </span>
                      {reviewRecord.record.details.taskNumber && (
                        <span className="font-mono text-[#5E554A]">
                          Task {reviewRecord.record.details.taskNumber}
                        </span>
                      )}
                    </div>
                    <div className="text-[14px] text-[#1F1B16] leading-relaxed whitespace-pre-line bg-[#FDFBF7] rounded-lg p-4 border border-[#1F1B16]/[0.08]">
                      {reviewRecord.record.details.essay}
                    </div>
                  </div>
                )}

                {reviewRecord.record.details?.writingFeedback &&
                  reviewRecord.record.details.taskNumber && (
                    <WritingAIFeedbackPanel
                      taskNumber={reviewRecord.record.details.taskNumber}
                      feedback={reviewRecord.record.details.writingFeedback}
                    />
                  )}

                {reviewRecord.record.details?.speakingItems &&
                  reviewRecord.record.details.speakingItems.map((item, idx) => (
                    <div key={idx} className="space-y-4">
                      <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4">
                        <div className="text-[12px] font-mono text-[#5B21B6] mb-1">
                          Speaking Part {item.partNumber}
                        </div>
                        <div className="text-[14px] font-medium text-[#1F1B16]">
                          {item.question}
                        </div>
                      </div>
                      <SpeakingAIFeedbackPanel
                        partNumber={item.partNumber}
                        feedback={item.feedback}
                      />
                    </div>
                  ))}
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* ================= CREATE / EDIT CLASS MODAL ================= */}
      {classFormOpen &&
        createPortal(
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#1F1B16]/45 backdrop-blur-[2px]">
            <div className="bg-[#FDFBF7] rounded-2xl max-w-md w-full p-6 shadow-floating border border-[#1F1B16]/[0.08] space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-[16px] font-medium text-[#1F1B16]">
                  {editingClass ? 'Chỉnh sửa lớp học' : 'Tạo lớp học mới'}
                </h3>
                <button
                  onClick={() => setClassFormOpen(false)}
                  className="p-1.5 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveClass} className="space-y-4">
                <div>
                  <label className="block text-[12px] font-medium text-[#5E554A] mb-1.5">
                    Tên lớp học *
                  </label>
                  <input
                    type="text"
                    required
                    value={classNameInput}
                    onChange={(e) => setClassNameInput(e.target.value)}
                    placeholder="VD: IELTS 6.5 - Tối 2/4/6"
                    className="w-full h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-3 text-[13px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#5E554A] mb-1.5">
                    Mô tả / Lịch học / Giáo viên phụ trách
                  </label>
                  <textarea
                    rows={3}
                    value={classDescInput}
                    onChange={(e) => setClassDescInput(e.target.value)}
                    placeholder="VD: Lịch học 19h30 - 21h00, mục tiêu 6.5+"
                    className="w-full rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] p-3 text-[13px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setClassFormOpen(false)}
                    className="h-9 px-4 rounded-lg text-[13px] font-medium text-[#5E554A] hover:bg-[#EFE9DF]"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={savingClass}
                    className="h-9 px-4 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[13px] font-medium disabled:opacity-50"
                  >
                    {savingClass ? 'Đang lưu...' : editingClass ? 'Lưu thay đổi' : 'Tạo lớp'}
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* ================= MANAGE CLASS MEMBERS MODAL ================= */}
      {managingClass &&
        createPortal(
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#1F1B16]/45 backdrop-blur-[2px]">
            <div className="bg-[#FDFBF7] rounded-2xl max-w-lg w-full max-h-[85vh] flex flex-col overflow-hidden shadow-floating border border-[#1F1B16]/[0.08]">
              <div className="px-6 py-4 border-b border-[#1F1B16]/[0.08] bg-[#F7F4EE] flex items-center justify-between">
                <div>
                  <h3 className="text-[16px] font-medium text-[#1F1B16]">
                    Xếp học viên — {managingClass.name}
                  </h3>
                  <p className="text-[12px] text-[#5E554A] mt-0.5">
                    Đã chọn {memberDraftIds.length} / {students.length} học viên
                  </p>
                </div>
                <button
                  onClick={() => setManagingClassId(null)}
                  className="p-1.5 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 border-b border-[#1F1B16]/[0.06] flex items-center gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#7B7266] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearch}
                    onChange={(e) => setMemberSearch(e.target.value)}
                    placeholder="Tìm tên hoặc email học viên..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] text-[13px] text-[#1F1B16]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setMemberDraftIds([])}
                  className="h-9 px-3 rounded-lg border border-[#1F1B16]/[0.12] text-[12px] text-[#5E554A] hover:bg-[#EFE9DF]"
                >
                  Bỏ chọn hết
                </button>
              </div>

              <div className="flex-1 overflow-y-auto divide-y divide-[#1F1B16]/[0.06] px-4">
                {students
                  .filter((st) => {
                    const q = memberSearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      st.fullName.toLowerCase().includes(q) || st.email.toLowerCase().includes(q)
                    );
                  })
                  .map((st) => {
                    const checked = memberDraftIds.includes(st.id);
                    return (
                      <label
                        key={st.id}
                        className="py-2.5 flex items-center gap-3 cursor-pointer hover:bg-[#EFE9DF]/35 px-2 rounded-lg"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setMemberDraftIds((prev) =>
                              checked ? prev.filter((id) => id !== st.id) : [...prev, st.id]
                            )
                          }
                          className="w-4 h-4 accent-[#5B21B6] rounded"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="text-[13px] font-medium text-[#1F1B16] truncate">
                            {st.fullName}
                          </div>
                          <div className="text-[12px] text-[#7B7266] truncate">{st.email}</div>
                        </div>
                        <span className="text-[11px] font-mono text-[#7B7266]">
                          {st.scoreHistory.length} bài
                        </span>
                      </label>
                    );
                  })}
              </div>

              <div className="px-6 py-3.5 border-t border-[#1F1B16]/[0.08] bg-[#F7F4EE] flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setManagingClassId(null)}
                  className="h-9 px-4 rounded-lg text-[13px] font-medium text-[#5E554A] hover:bg-[#EFE9DF]"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={savingMembers}
                  onClick={handleSaveMembers}
                  className="h-9 px-4 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[13px] font-medium disabled:opacity-50"
                >
                  {savingMembers ? 'Đang lưu...' : 'Lưu danh sách lớp'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
