import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Target,
  Calendar,
  Flame,
  Edit3,
  ArrowRight,
  PlayCircle,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  Sparkles,
  TrendingUp,
  X,
  CheckCircle2,
  Clock,
  Trash2,
  History,
  Eye,
  FileText
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';
import { NavSection, SkillType, UserGoals, InProgressAttempt, ScoreRecord } from '../types';
import { requestExamFullscreen } from '../hooks/useExamProctoring';
import { WritingAIFeedbackPanel } from './cbt/WritingAIFeedbackPanel';
import { SpeakingAIFeedbackPanel } from './cbt/SpeakingAIFeedbackPanel';

interface DashboardProps {
  onNavigate: (section: NavSection, videoId?: string) => void;
  onResumeAttempt: (attempt: InProgressAttempt) => void;
  onReviewAttempt: (record: ScoreRecord) => void;
}

type ChartFilter = 'all' | SkillType;

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, onResumeAttempt, onReviewAttempt }) => {
  const {
    goals,
    streakDays,
    scoreHistory,
    watchedVideoIds,
    videoLessons,
    inProgressAttempts,
    removeInProgressAttempt,
    updateGoals
  } = useApp();
  const { user } = useAuth();
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [chartFilter, setChartFilter] = useState<ChartFilter>('all');
  const [draftGoals, setDraftGoals] = useState<UserGoals>(goals);
  const [reviewRecord, setReviewRecord] = useState<ScoreRecord | null>(null);
  const [historyFilter, setHistoryFilter] = useState<'all' | SkillType>('all');

  const recentHistory = useMemo(() => {
    const list = [...scoreHistory].reverse();
    if (historyFilter === 'all') return list;
    return list.filter((s) => s.skill === historyFilter);
  }, [scoreHistory, historyFilter]);

  // Days remaining until exam
  const daysLeft = useMemo(() => {
    const target = new Date(goals.examDate);
    const now = new Date();
    const diff = Math.ceil((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  }, [goals.examDate]);

  const formattedExamDate = useMemo(() => {
    const parts = goals.examDate.split('-');
    if (parts.length !== 3) return goals.examDate;
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }, [goals.examDate]);

  const unwatchedVideos = useMemo(
    () => videoLessons.filter((v) => !watchedVideoIds.includes(v.id)),
    [videoLessons, watchedVideoIds]
  );

  const filteredScores = useMemo(() => {
    if (chartFilter === 'all') return scoreHistory;
    return scoreHistory.filter((s) => s.skill === chartFilter);
  }, [scoreHistory, chartFilter]);

  const activeTargetBand = useMemo(() => {
    if (chartFilter === 'reading') return goals.reading;
    if (chartFilter === 'listening') return goals.listening;
    if (chartFilter === 'writing') return goals.writing;
    if (chartFilter === 'speaking') return goals.speaking ?? 7.0;
    return goals.overall;
  }, [chartFilter, goals]);

  const openModal = () => {
    setDraftGoals({ ...goals, speaking: goals.speaking ?? 7.0 });
    setGoalModalOpen(true);
  };

  const handleSaveGoals = (e: React.FormEvent) => {
    e.preventDefault();
    updateGoals(draftGoals);
    setGoalModalOpen(false);
  };

  // SVG Chart dimensions
  const chartW = 640;
  const chartH = 220;
  const padX = 44;
  const padY = 24;
  const minBand = 4.0;
  const maxBand = 9.0;

  const bandToY = (band: number) => {
    const clamped = Math.max(minBand, Math.min(maxBand, band));
    const ratio = (clamped - minBand) / (maxBand - minBand);
    return chartH - padY - ratio * (chartH - padY * 2);
  };

  const points = useMemo(() => {
    if (filteredScores.length === 0) return [];
    const usableW = chartW - padX * 2;
    return filteredScores.map((item, idx) => {
      const x =
        filteredScores.length === 1
          ? padX + usableW / 2
          : padX + (idx / (filteredScores.length - 1)) * usableW;
      const y = bandToY(item.band);
      return { ...item, x, y };
    });
  }, [filteredScores]);

  const polylineStr = points.map((p) => `${p.x},${p.y}`).join(' ');
  const areaStr =
    points.length > 0
      ? `${points[0].x},${chartH - padY} ${polylineStr} ${points[points.length - 1].x},${chartH - padY}`
      : '';

  const skillColor = (skill: SkillType) => {
    if (skill === 'reading') return '#6D28D9';
    if (skill === 'listening') return '#F97316';
    if (skill === 'speaking') return '#EC4899';
    return '#0EA5E9';
  };

  const latestAvg = useMemo(() => {
    if (filteredScores.length === 0) return 0;
    const sum = filteredScores.reduce((acc, s) => acc + s.band, 0);
    return Math.round((sum / filteredScores.length) * 2) / 2;
  }, [filteredScores]);

  return (
    <div className="space-y-6 pb-8">
      {/* Top Hero Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-950 tracking-tight">
            {user ? `Chào mừng trở lại, ${user.fullName}` : 'Trang chủ luyện thi'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Theo dõi mục tiêu Band điểm, tiến độ từng kỹ năng và bài giảng mới từ trung tâm.
          </p>
        </div>
        <button
          onClick={openModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-brand-200 text-brand-700 font-semibold text-sm hover:bg-brand-50 hover:border-brand-300 transition-all shadow-soft self-start sm:self-auto"
        >
          <Edit3 className="w-4 h-4 text-accent-500" />
          Thiết lập mục tiêu & ngày thi
        </button>
      </div>

      {/* In-Progress Exam Banner (Bài thi đang làm dở) */}
      {inProgressAttempts.length > 0 && (
        <div className="rounded-2xl bg-gradient-to-r from-accent-50 via-amber-50 to-brand-50 border-2 border-accent-300/80 p-4 sm:p-5 shadow-soft space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-extrabold text-brand-950">
              <Clock className="w-5 h-5 text-accent-600" />
              Bạn có {inProgressAttempts.length} bài thi đang làm dở
            </div>
            <span className="text-[11px] font-bold text-accent-700 bg-white px-2.5 py-0.5 rounded-full border border-accent-200">
              Tự động lưu tiến độ
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {inProgressAttempts.map((att) => {
              const mins = Math.floor(att.secondsLeft / 60);
              const secs = att.secondsLeft % 60;
              const timeStr =
                att.config.durationMinutes === 0
                  ? 'Không giới hạn'
                  : `Còn ${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
              return (
                <div
                  key={att.id}
                  className="rounded-xl bg-white border border-accent-200/80 p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-brand-100 text-brand-800">
                        {att.skill}
                      </span>
                      <span className="text-[11px] font-semibold text-accent-600">{timeStr}</span>
                    </div>
                    <div className="text-xs font-bold text-brand-950 truncate">{att.examTitle}</div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        requestExamFullscreen();
                        onResumeAttempt(att);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-accent-500 hover:bg-accent-600 text-white text-xs font-bold inline-flex items-center gap-1 shadow-sm"
                    >
                      Tiếp tục <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => removeInProgressAttempt(att.id)}
                      title="Xóa bài làm dở"
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3 Main Summary Cards (Goal, Exam Date, Streak) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Mục tiêu */}
        <div
          onClick={openModal}
          className="cursor-pointer group rounded-2xl bg-white p-5 border border-brand-100 shadow-card hover:shadow-glow-purple hover:border-brand-300 transition-all relative overflow-hidden"
        >
          <div className="absolute right-0 top-0 w-24 h-24 bg-brand-100/50 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110" />
          <div className="flex items-center justify-between relative">
            <div className="w-11 h-11 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
              <Target className="w-6 h-6" />
            </div>
            <span className="text-xs font-semibold text-brand-600 bg-brand-50 px-2.5 py-1 rounded-full">
              Nhấn để sửa
            </span>
          </div>
          <div className="mt-4 relative">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Mục tiêu Overall
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold text-brand-950">
                {goals.overall.toFixed(1)}
              </span>
              <span className="text-xs font-medium text-slate-500">
                R {goals.reading.toFixed(1)} · L {goals.listening.toFixed(1)} · W {goals.writing.toFixed(1)} · S {(goals.speaking ?? 7.0).toFixed(1)}
              </span>
            </div>
          </div>
        </div>

        {/* Ngày thi */}
        <div
          onClick={openModal}
          className="cursor-pointer group rounded-2xl bg-white p-5 border border-brand-100 shadow-card hover:shadow-glow-orange hover:border-accent-300 transition-all relative overflow-hidden"
        >
          <div className="absolute right-0 top-0 w-24 h-24 bg-accent-100/60 rounded-bl-full -mr-4 -mt-4 transition-transform group-hover:scale-110" />
          <div className="flex items-center justify-between relative">
            <div className="w-11 h-11 rounded-xl bg-accent-100 text-accent-600 flex items-center justify-center">
              <Calendar className="w-6 h-6" />
            </div>
            <span className="text-xs font-bold text-accent-600 bg-accent-50 px-2.5 py-1 rounded-full">
              Còn {daysLeft} ngày
            </span>
          </div>
          <div className="mt-4 relative">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Ngày thi dự kiến
            </div>
            <div className="text-3xl font-extrabold text-brand-950 mt-1">
              {formattedExamDate}
            </div>
          </div>
        </div>

        {/* Chuỗi vào học */}
        <div className="rounded-2xl bg-gradient-to-br from-brand-800 via-brand-700 to-accent-600 p-5 text-white shadow-glow-purple relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-white/10 blur-xl" />
          <div className="flex items-center justify-between relative">
            <div className="w-11 h-11 rounded-xl bg-white/15 backdrop-blur flex items-center justify-center">
              <Flame className="w-6 h-6 text-amber-300" />
            </div>
            <span className="text-xs font-semibold bg-white/15 px-2.5 py-1 rounded-full">
              Duy trì tốt!
            </span>
          </div>
          <div className="mt-4 relative">
            <div className="text-xs font-semibold uppercase tracking-wider text-brand-100">
              Chuỗi vào học
            </div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-3xl font-extrabold">{streakDays} ngày</span>
              <span className="text-xs text-brand-100">liên tiếp</span>
            </div>
            {/* 7-day dots reflecting actual streak up to today */}
            <div className="flex items-center gap-1.5 mt-3">
              {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d, i) => {
                const jsDay = new Date().getDay(); // 0=Sun, 1=Mon..6=Sat
                const todayIdx = jsDay === 0 ? 6 : jsDay - 1;
                const isActive = i <= todayIdx && todayIdx - i < streakDays;
                const isToday = i === todayIdx;
                return (
                  <div
                    key={d}
                    className={`flex-1 text-center py-1 rounded-md text-[10px] font-bold transition-all ${
                      isToday
                        ? 'bg-amber-300 text-brand-950 ring-2 ring-white'
                        : isActive
                        ? 'bg-accent-400/90 text-white'
                        : 'bg-white/15 text-white/60'
                    }`}
                  >
                    {d}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid: Score Progress Chart + Quick Practice */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Progress Chart */}
        <div className="xl:col-span-2 rounded-2xl bg-white p-6 border border-brand-100 shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-brand-600" />
                <h2 className="text-lg font-bold text-brand-950">
                  Tiến độ điểm làm bài
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Trung bình hiện tại:{' '}
                <strong className="text-brand-700">
                  {latestAvg > 0 ? `Band ${latestAvg.toFixed(1)}` : 'Chưa có bài'}
                </strong>{' '}
                · Mục tiêu:{' '}
                <strong className="text-accent-600">Band {activeTargetBand.toFixed(1)}</strong>
              </p>
            </div>

            {/* Filter tabs L | R | W | S | Tất cả */}
            <div className="inline-flex bg-brand-50 p-1 rounded-xl border border-brand-100 self-start">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'listening', label: 'L' },
                  { id: 'reading', label: 'R' },
                  { id: 'writing', label: 'W' },
                  { id: 'speaking', label: 'S' }
                ] as { id: ChartFilter; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setChartFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    chartFilter === tab.id
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-brand-700 hover:bg-brand-100/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive SVG Line Chart */}
          <div className="w-full overflow-x-auto">
            {points.length === 0 ? (
              <div className="h-52 flex flex-col items-center justify-center text-slate-400 text-sm">
                Chưa có dữ liệu làm bài cho kỹ năng này. Hãy làm bài thi đầu tiên!
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-auto min-w-[460px]"
              >
                <defs>
                  <linearGradient id="scoreAreaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#7C3AED" stopOpacity="0.01" />
                  </linearGradient>
                </defs>

                {/* Horizontal Y-axis Gridlines */}
                {[4, 5, 6, 7, 8, 9].map((b) => {
                  const y = bandToY(b);
                  return (
                    <g key={b}>
                      <line
                        x1={padX}
                        y1={y}
                        x2={chartW - 16}
                        y2={y}
                        stroke="#EDE9FE"
                        strokeWidth="1"
                      />
                      <text
                        x={padX - 10}
                        y={y + 4}
                        textAnchor="end"
                        fontSize="11"
                        fill="#94A3B8"
                        fontWeight="600"
                      >
                        {b.toFixed(1)}
                      </text>
                    </g>
                  );
                })}

                {/* Target Dashed Line */}
                <line
                  x1={padX}
                  y1={bandToY(activeTargetBand)}
                  x2={chartW - 16}
                  y2={bandToY(activeTargetBand)}
                  stroke="#F97316"
                  strokeWidth="2"
                  strokeDasharray="6 5"
                />
                <rect
                  x={chartW - 106}
                  y={bandToY(activeTargetBand) - 20}
                  width="90"
                  height="18"
                  rx="6"
                  fill="#FFF7ED"
                  stroke="#FDBA74"
                />
                <text
                  x={chartW - 61}
                  y={bandToY(activeTargetBand) - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="#EA580C"
                >
                  Mục tiêu {activeTargetBand.toFixed(1)}
                </text>

                {/* Area Fill */}
                <polygon points={areaStr} fill="url(#scoreAreaGrad)" />

                {/* Main Trend Line */}
                <polyline
                  fill="none"
                  stroke="#6D28D9"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylineStr}
                />

                {/* Data Points */}
                {points.map((p) => (
                  <g key={p.id} className="group cursor-pointer">
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r="6"
                      fill="#FFFFFF"
                      stroke={skillColor(p.skill)}
                      strokeWidth="3"
                    />
                    <title>
                      {`${p.examTitle} (${p.skill.toUpperCase()}) — Band ${p.band.toFixed(1)} (${p.date})`}
                    </title>
                    <text
                      x={p.x}
                      y={p.y - 12}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="700"
                      fill="#2E1065"
                    >
                      {p.band.toFixed(1)}
                    </text>
                    <text
                      x={p.x}
                      y={chartH - 4}
                      textAnchor="middle"
                      fontSize="10"
                      fill="#64748B"
                    >
                      {p.date.slice(5)}
                    </text>
                  </g>
                ))}
              </svg>
            )}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-brand-600" /> Reading
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-accent-500" /> Listening
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Writing
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-pink-500" /> Speaking
            </span>
            <span className="ml-auto text-[11px] text-slate-400">
              Tổng cộng {scoreHistory.length} bài đã hoàn thành
            </span>
          </div>
        </div>

        {/* Quick Practice Shortcuts */}
        <div className="rounded-2xl bg-white p-6 border border-brand-100 shadow-card flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-brand-950 mb-1">
              Luyện thi nhanh hôm nay
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Chọn kỹ năng chuẩn CBT hoặc vào mục Ôn tập hằng ngày.
            </p>
            <div className="space-y-2.5">
              {[
                {
                  id: 'reading' as NavSection,
                  title: 'Luyện Reading CBT',
                  desc: 'Bài lẻ theo dạng câu & Full 3 Passages',
                  icon: BookOpen,
                  bg: 'bg-brand-50 text-brand-700'
                },
                {
                  id: 'listening' as NavSection,
                  title: 'Luyện Listening CBT',
                  desc: 'Audio chuẩn tốc độ thi & Transcript',
                  icon: Headphones,
                  bg: 'bg-accent-50 text-accent-600'
                },
                {
                  id: 'writing' as NavSection,
                  title: 'Luyện Writing CBT',
                  desc: 'Task 1 biểu đồ & Task 2 chấm AI chuẩn IELTS',
                  icon: PenTool,
                  bg: 'bg-purple-50 text-purple-700'
                },
                {
                  id: 'speaking' as NavSection,
                  title: 'Luyện Speaking AI',
                  desc: 'Ghi âm Part 1–3, Cue Card & chấm phát âm AI',
                  icon: Mic,
                  bg: 'bg-pink-50 text-pink-600'
                },
                {
                  id: 'vocabulary' as NavSection,
                  title: 'Ôn tập Từ vựng & Paraphrase',
                  desc: 'Flashcard lật thẻ, Paraphrase & Nghe chính tả',
                  icon: Sparkles,
                  bg: 'bg-amber-50 text-amber-600'
                }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className="w-full flex items-center gap-3.5 p-3 rounded-xl border border-slate-100 hover:border-brand-300 hover:bg-brand-50/40 transition-all text-left group"
                  >
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${item.bg}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-bold text-slate-800 group-hover:text-brand-700 truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-slate-500 truncate">{item.desc}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-accent-500 group-hover:translate-x-0.5 transition-all" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Unwatched Video Lessons Section (from sketch #2) */}
      <div className="rounded-2xl bg-white p-6 border border-brand-100 shadow-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-brand-950 flex items-center gap-2">
              <PlayCircle className="w-5 h-5 text-accent-500" />
              Bài giảng chưa xem qua
              <span className="text-xs font-bold bg-accent-100 text-accent-700 px-2.5 py-0.5 rounded-full">
                {unwatchedVideos.length} video
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Các video hướng dẫn chiến thuật làm bài do trung tâm đăng tải mà bạn chưa hoàn thành.
            </p>
          </div>
          <button
            onClick={() => onNavigate('videos')}
            className="text-xs font-bold text-brand-600 hover:text-accent-600 inline-flex items-center gap-1"
          >
            Xem tất cả <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {unwatchedVideos.length === 0 ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-emerald-800 text-sm font-medium">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
            Tuyệt vời! Bạn đã xem hết tất cả các bài giảng hướng dẫn hiện có.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {unwatchedVideos.slice(0, 3).map((vid) => (
              <div
                key={vid.id}
                onClick={() => onNavigate('videos', vid.id)}
                className="cursor-pointer group rounded-xl border border-brand-100 hover:border-accent-300 bg-[#FCFBFF] p-4 flex items-center justify-between gap-3 hover:shadow-soft transition-all"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-brand-100 text-brand-700">
                      {vid.category}
                    </span>
                    <span className="text-[11px] text-slate-400 font-medium">
                      {vid.duration}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-brand-950 group-hover:text-brand-700 line-clamp-2">
                    {vid.title}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">{vid.instructor}</div>
                </div>
                <div className="w-9 h-9 rounded-xl bg-accent-500 text-white flex items-center justify-center shrink-0 group-hover:bg-accent-600 group-hover:translate-x-0.5 transition-all shadow-sm">
                  <ArrowRight className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Exam & AI Grading Review History (Mục 2.1) */}
      <div className="rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-brand-950 flex items-center gap-2">
              <History className="w-5 h-5 text-brand-600" />
              Lịch sử bài đã làm & Xem lại
              <span className="text-xs font-bold bg-brand-100 text-brand-700 px-2.5 py-0.5 rounded-full">
                {recentHistory.length} bài
              </span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Xem lại đáp án và giải thích Reading/Listening, bài viết Writing và đánh giá Speaking đã lưu.
            </p>
          </div>
          <div className="inline-flex bg-brand-50 p-1 rounded-xl border border-brand-100 self-start">
            {(
              [
                { id: 'all', label: 'Tất cả' },
                { id: 'reading', label: 'Reading' },
                { id: 'listening', label: 'Listening' },
                { id: 'writing', label: 'Writing' },
                { id: 'speaking', label: 'Speaking' }
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setHistoryFilter(t.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                  historyFilter === t.id
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-brand-700 hover:bg-brand-100/70'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {recentHistory.length === 0 ? (
          <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            Chưa có bài thi nào được lưu cho kỹ năng này.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 max-h-[360px] overflow-y-auto pr-1">
            {recentHistory.slice(0, 20).map((rec) => (
              <div
                key={rec.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-brand-50/30 px-2 rounded-xl transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-1">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-brand-100 text-brand-800">
                      {rec.skill}
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {rec.mode === 'mock' ? 'Thi thử' : 'Luyện tập'}
                    </span>
                    <span className="text-[11px] text-slate-400">{rec.date}</span>
                    {typeof rec.correctCount === 'number' && typeof rec.totalQuestions === 'number' && (
                      <span className="text-[11px] font-semibold text-emerald-700">
                        · Đúng {rec.correctCount}/{rec.totalQuestions} câu
                      </span>
                    )}
                    {typeof rec.wordCount === 'number' && (
                      <span className="text-[11px] font-semibold text-sky-700">
                        · {rec.wordCount} từ
                      </span>
                    )}
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-brand-950 truncate">
                    {rec.examTitle}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="px-3 py-1 rounded-xl bg-gradient-to-r from-brand-700 to-accent-500 text-white text-xs font-extrabold">
                    Band {rec.band.toFixed(1)}
                  </div>
                  {rec.details ? (
                    <button
                      onClick={() => {
                        if ((rec.skill === 'reading' || rec.skill === 'listening') && rec.details?.questionItems) {
                          onReviewAttempt(rec);
                        } else {
                          setReviewRecord(rec);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-50 hover:bg-brand-100 border border-brand-200 text-brand-800 text-xs font-bold transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {(rec.skill === 'reading' || rec.skill === 'listening') && rec.details.questionItems
                        ? 'Mở giao diện bài thi'
                        : 'Xem bài làm'}
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400 italic px-2">Tóm tắt điểm</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Review Submitted Attempt Modal */}
      {reviewRecord &&
        createPortal(
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-brand-950/60 backdrop-blur-sm">
            <div className="bg-white rounded-3xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl border border-brand-100">
              <div className="px-6 py-4 border-b border-brand-100 flex items-center justify-between gap-3 bg-[#FCFBFF]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded bg-brand-700 text-white">
                      {reviewRecord.skill}
                    </span>
                    <span className="text-xs font-bold text-accent-600">
                      Band {reviewRecord.band.toFixed(1)}
                    </span>
                    <span className="text-xs text-slate-400">· {reviewRecord.date}</span>
                  </div>
                  <h3 className="text-base font-extrabold text-brand-950 truncate">
                    {reviewRecord.examTitle}
                  </h3>
                </div>
                <button
                  onClick={() => setReviewRecord(null)}
                  className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-6">
                {reviewRecord.details?.questionItems && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="text-sm font-extrabold text-brand-950">
                        Đáp án và phần giải thích ({reviewRecord.details.questionItems.length} câu)
                      </h4>
                      <span className="text-xs font-bold text-emerald-700">
                        Đúng {reviewRecord.correctCount ?? reviewRecord.details.questionItems.filter((item) => item.correct).length}/
                        {reviewRecord.totalQuestions ?? reviewRecord.details.questionItems.length}
                      </span>
                    </div>
                    {reviewRecord.details.questionItems.map((item, idx) => (
                      <div
                        key={`${item.questionId}-${idx}`}
                        className={`rounded-2xl border p-4 space-y-2 ${
                          item.correct ? 'border-emerald-200 bg-emerald-50/40' : 'border-rose-200 bg-rose-50/40'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <span className="mr-2 text-[10px] font-extrabold uppercase tracking-wide text-brand-600">
                              {item.sectionTitle}
                            </span>
                            <span className="text-[11px] font-bold text-slate-400">Câu {item.questionId}</span>
                          </div>
                          {item.correct
                            ? <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            : <X className="h-4 w-4 shrink-0 text-rose-600" />}
                        </div>
                        <p className="text-sm font-semibold leading-relaxed text-brand-950">{item.prompt}</p>
                        {item.options && item.options.length > 0 && (
                          <ul className="space-y-1 rounded-xl bg-white/80 p-3 text-xs text-slate-600">
                            {item.options.map((option, optionIdx) => (
                              <li key={`${optionIdx}-${option}`}>
                                {option}
                              </li>
                            ))}
                          </ul>
                        )}
                        <div className="grid gap-2 text-xs sm:grid-cols-2">
                          <p className="rounded-lg bg-white/80 p-2.5 text-slate-700">
                            <strong>Bạn đã chọn:</strong> {item.userAnswer || 'Chưa trả lời'}
                          </p>
                          <p className="rounded-lg bg-emerald-100/70 p-2.5 text-emerald-900">
                            <strong>Đáp án đúng:</strong> {item.correctAnswer}
                          </p>
                        </div>
                        {item.explanation && (
                          <p className="rounded-lg border border-brand-100 bg-white/80 p-3 text-xs leading-relaxed text-slate-600">
                            <strong className="text-brand-800">Giải thích: </strong>{item.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {reviewRecord.details?.essay && (
                  <div className="rounded-2xl bg-brand-50/60 border border-brand-100 p-5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-extrabold text-brand-900">
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-accent-500" />
                        Bài viết bạn đã nộp ({reviewRecord.wordCount || 0} từ)
                      </span>
                      {reviewRecord.details.taskNumber && (
                        <span>Task {reviewRecord.details.taskNumber}</span>
                      )}
                    </div>
                    <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line bg-white rounded-xl p-4 border border-brand-100">
                      {reviewRecord.details.essay}
                    </div>
                  </div>
                )}

                {reviewRecord.details?.writingFeedback && reviewRecord.details.taskNumber && (
                  <WritingAIFeedbackPanel
                    taskNumber={reviewRecord.details.taskNumber}
                    feedback={reviewRecord.details.writingFeedback}
                  />
                )}

                {reviewRecord.details?.speakingItems &&
                  reviewRecord.details.speakingItems.map((item, idx) => (
                    <div key={idx} className="space-y-4">
                      <div className="rounded-2xl bg-brand-50/70 border border-brand-100 p-4">
                        <div className="text-[11px] font-extrabold text-brand-700 mb-1">
                          Speaking Part {item.partNumber}
                        </div>
                        <div className="text-sm font-bold text-brand-950">{item.question}</div>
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

      {/* Goal & Exam Date Popup Modal */}
      {goalModalOpen &&
        createPortal(
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-brand-950/50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl border border-brand-100">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-100 text-brand-700 flex items-center justify-center">
                  <Target className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-brand-950 text-base">
                    Cập nhật Mục tiêu & Ngày thi
                  </h3>
                  <p className="text-xs text-slate-500">
                    Đường mục tiêu trên biểu đồ sẽ tự động cập nhật
                  </p>
                </div>
              </div>
              <button
                onClick={() => setGoalModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveGoals} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">
                  Ngày thi dự kiến
                </label>
                <input
                  type="date"
                  value={draftGoals.examDate}
                  onChange={(e) =>
                    setDraftGoals({ ...draftGoals, examDate: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    { key: 'overall', label: 'Overall Target', span: 'col-span-2' },
                    { key: 'reading', label: 'Reading Target', span: '' },
                    { key: 'listening', label: 'Listening Target', span: '' },
                    { key: 'writing', label: 'Writing Target', span: '' },
                    { key: 'speaking', label: 'Speaking Target', span: '' }
                  ] as const
                ).map((field) => (
                  <div key={field.key} className={field.span}>
                    <label className="block text-xs font-bold text-slate-600 mb-1">
                      {field.label}
                    </label>
                    <select
                      value={draftGoals[field.key] ?? 7.0}
                      onChange={(e) =>
                        setDraftGoals({
                          ...draftGoals,
                          [field.key]: parseFloat(e.target.value)
                        })
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-brand-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    >
                      {[5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0, 8.5, 9.0].map((b) => (
                        <option key={b} value={b}>
                          Band {b.toFixed(1)}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setGoalModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-brand-600 to-accent-500 hover:opacity-95 shadow-glow-purple"
                >
                  Lưu mục tiêu
                </button>
              </div>
            </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
