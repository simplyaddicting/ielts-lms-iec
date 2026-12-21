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
import { SKILL_PALETTE, REVIEW_PALETTE, VIDEO_CATEGORY_PALETTE } from '../utils/skillTheme';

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
  const [hoveredPointId, setHoveredPointId] = useState<string | null>(null);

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

  const skillColor = (skill: SkillType) => SKILL_PALETTE[skill].ink;

  const latestAvg = useMemo(() => {
    if (filteredScores.length === 0) return 0;
    const sum = filteredScores.reduce((acc, s) => acc + s.band, 0);
    return Math.round((sum / filteredScores.length) * 2) / 2;
  }, [filteredScores]);

  return (
    <div className="space-y-6 pb-8">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-[1.15] font-medium text-[#1F1B16] tracking-[-0.01em]">
            Tổng quan luyện thi
          </h1>
          <p className="text-[14px] text-[#5E554A] mt-1">
            {user ? `${user.fullName} · ` : ''}Theo dõi mục tiêu Band điểm và tiến độ từng kỹ năng
          </p>
        </div>
        <button
          onClick={openModal}
          className="h-9 inline-flex items-center gap-2 px-4 rounded-lg bg-[#FDFBF7] border border-[#1F1B16]/[0.12] text-[#1F1B16] font-medium text-[13px] hover:bg-[#EFE9DF] transition-colors duration-150 self-start sm:self-auto"
        >
          <Edit3 className="w-4 h-4 text-[#5E554A]" strokeWidth={1.5} />
          Thiết lập mục tiêu & ngày thi
        </button>
      </div>

      {/* In-Progress Exam Banner */}
      {inProgressAttempts.length > 0 && (
        <div className="rounded-xl bg-[#FFFBEB]/70 border border-[#B45309]/20 border-l-4 border-l-[#B45309] p-5 space-y-3 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[14px] font-medium text-[#1F1B16]">
              <Clock className="w-4 h-4 text-[#B45309]" strokeWidth={1.5} />
              <span>Bài thi đang làm dở ({inProgressAttempts.length})</span>
            </div>
            <span className="text-[12px] font-mono text-[#92400E]">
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
                  className="rounded-lg bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`text-[11px] font-mono px-1.5 py-0.5 rounded capitalize ${SKILL_PALETTE[att.skill].badgeClass}`}>
                        {att.skill}
                      </span>
                      <span className="text-[12px] font-mono tabular-nums text-[#92400E]">
                        {timeStr}
                      </span>
                    </div>
                    <div className="text-[13px] font-medium text-[#1F1B16] truncate">
                      {att.examTitle}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => {
                        requestExamFullscreen();
                        onResumeAttempt(att);
                      }}
                      className="h-8 px-3 rounded-lg bg-[#4338CA] hover:bg-[#3730A3] text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors duration-150"
                    >
                      Tiếp tục <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                    <button
                      onClick={() => removeInProgressAttempt(att.id)}
                      title="Xóa bài làm dở"
                      className="p-1.5 rounded-lg text-[#7B7266] hover:text-[#DC2626] hover:bg-[#EFE9DF] transition-colors duration-150"
                    >
                      <Trash2 className="w-4 h-4" strokeWidth={1.5} />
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
        <button
          type="button"
          onClick={openModal}
          className="text-left rounded-2xl bg-[#E31837] p-5 border border-[#E31837] shadow-card hover:bg-[#C91430] transition-colors duration-150 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-[13px] text-white flex items-center gap-2">
              <span className="w-7 h-7 rounded-md bg-white/20 text-white flex items-center justify-center">
                <Target className="w-4 h-4" strokeWidth={1.5} />
              </span>
              Mục tiêu Overall
            </span>
            <span className="text-[12px] text-white">Chỉnh sửa</span>
          </div>
          <div className="mt-4">
            <div className="text-[28px] leading-none font-medium font-mono tabular-nums text-white">
              {goals.overall.toFixed(1)}
            </div>
            <div className="text-[12px] font-mono tabular-nums text-white/[0.85] mt-2">
              R {goals.reading.toFixed(1)} · L {goals.listening.toFixed(1)} · W {goals.writing.toFixed(1)} · S {(goals.speaking ?? 7.0).toFixed(1)}
            </div>
          </div>
        </button>

        {/* Ngày thi */}
        <button
          type="button"
          onClick={openModal}
          className="text-left rounded-2xl bg-[#E31837] p-5 border border-[#E31837] shadow-card hover:bg-[#C91430] transition-colors duration-150 flex flex-col justify-between"
        >
          <div className="flex items-center justify-between w-full">
            <span className="text-[13px] text-white flex items-center gap-2">
              <span className="w-7 h-7 rounded-md bg-white/20 text-white flex items-center justify-center">
                <Calendar className="w-4 h-4" strokeWidth={1.5} />
              </span>
              Ngày thi dự kiến
            </span>
            <span className="text-[12px] px-2 py-0.5 rounded bg-white/20 text-white border border-white/25">
              Còn {daysLeft} ngày
            </span>
          </div>
          <div className="mt-4">
            <div className="text-[28px] leading-none font-medium font-mono tabular-nums text-white">
              {formattedExamDate}
            </div>
            <div className="text-[12px] text-white/[0.85] mt-2">
              Lộ trình ôn tập theo ngày thi
            </div>
          </div>
        </button>

        {/* Chuỗi vào học */}
        <div className="rounded-2xl bg-[#E31837] p-5 border border-[#E31837] shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-white flex items-center gap-2">
              <span className="w-7 h-7 rounded-md bg-white/20 text-white flex items-center justify-center">
                <Flame className="w-4 h-4" strokeWidth={1.5} />
              </span>
              Chuỗi vào học
            </span>
            <span className="text-[12px] text-white/[0.85]">7 ngày gần nhất</span>
          </div>
          <div className="mt-4">
            <div className="flex items-baseline gap-2">
              <span className="text-[28px] leading-none font-medium font-mono tabular-nums text-white">
                {streakDays} ngày
              </span>
              <span className="text-[12px] text-white/[0.85]">liên tiếp</span>
            </div>
            <div className="flex items-center gap-1.5 mt-3">
              {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d, i) => {
                const jsDay = new Date().getDay();
                const todayIdx = jsDay === 0 ? 6 : jsDay - 1;
                const isActive = i <= todayIdx && todayIdx - i < streakDays;
                const isToday = i === todayIdx;
                return (
                  <div
                    key={d}
                    className={`flex-1 text-center py-1 rounded text-[11px] font-mono transition-colors duration-150 ${
                      isToday
                        ? 'bg-white text-[#B8102A] font-medium'
                        : isActive
                        ? 'bg-white/20 text-white font-medium'
                        : 'bg-black/[0.15] text-white/[0.85]'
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
        <div className="xl:col-span-2 rounded-2xl bg-[#FDFBF7] p-6 border border-[#1F1B16]/[0.08] shadow-card">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#4338CA]" strokeWidth={1.5} />
                <h2 className="text-[16px] font-medium text-[#1F1B16]">
                  Tiến độ điểm làm bài
                </h2>
              </div>
              <p className="text-[13px] text-[#5E554A] mt-1 font-mono tabular-nums">
                Trung bình:{' '}
                <span className="text-[#4338CA] font-medium">
                  {latestAvg > 0 ? `Band ${latestAvg.toFixed(1)}` : 'Chưa có bài'}
                </span>{' '}
                · Mục tiêu:{' '}
                <span className="text-[#92400E] font-medium">Band {activeTargetBand.toFixed(1)}</span>
              </p>
            </div>

            {/* Filter tabs L | R | W | S | Tất cả */}
            <div className="inline-flex bg-[#EFE9DF] p-1 rounded-lg border border-[#1F1B16]/[0.06] self-start">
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
                  className={`px-3 py-1 rounded-md text-[12px] font-medium transition-colors duration-150 ${
                    chartFilter === tab.id
                      ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                      : 'text-[#5E554A] hover:text-[#1F1B16]'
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
              <div className="h-[260px] flex flex-col items-center justify-center text-[#7B7266] text-[13px]">
                Chưa có dữ liệu làm bài cho kỹ năng này. Chọn một đề để bắt đầu.
              </div>
            ) : (
              <svg
                viewBox={`0 0 ${chartW} ${chartH}`}
                className="w-full h-auto min-w-[460px]"
              >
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
                        stroke="rgba(31, 27, 22, 0.08)"
                        strokeWidth="1"
                      />
                      <text
                        x={padX - 10}
                        y={y + 4}
                        textAnchor="end"
                        fontSize="11"
                        fontFamily="'JetBrains Mono', monospace"
                        fill="#7B7266"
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
                  stroke="#B45309"
                  strokeOpacity="0.65"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />
                <rect
                  x={chartW - 104}
                  y={bandToY(activeTargetBand) - 20}
                  width="88"
                  height="17"
                  rx="4"
                  fill="#FEF3C7"
                  stroke="rgba(180, 83, 9, 0.25)"
                />
                <text
                  x={chartW - 60}
                  y={bandToY(activeTargetBand) - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="'JetBrains Mono', monospace"
                  fontWeight="500"
                  fill="#92400E"
                >
                  Mục tiêu {activeTargetBand.toFixed(1)}
                </text>

                {/* Area Fill */}
                <polygon points={areaStr} fill="#4338CA" fillOpacity="0.06" />

                {/* Main Trend Line */}
                <polyline
                  fill="none"
                  stroke="#4338CA"
                  strokeWidth="2.25"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={polylineStr}
                />

                {/* Data Points */}
                {points.map((p) => {
                  const isHovered = hoveredPointId === p.id;
                  const tooltipX = Math.min(Math.max(p.x, 76), chartW - 76);
                  const tooltipY = p.y > 46 ? p.y - 34 : p.y + 18;
                  return (
                    <g
                      key={p.id}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredPointId(p.id)}
                      onMouseLeave={() => setHoveredPointId((prev) => (prev === p.id ? null : prev))}
                    >
                      <circle cx={p.x} cy={p.y} r="14" fill="transparent" />
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={isHovered ? 6.5 : 5}
                        fill="#FDFBF7"
                        stroke={skillColor(p.skill)}
                        strokeWidth={isHovered ? 3 : 2.25}
                      />
                      <title>
                        {`${p.examTitle} (${p.skill.toUpperCase()}) — Band ${p.band.toFixed(1)} (${p.date})`}
                      </title>
                      <text
                        x={p.x}
                        y={p.y - 10}
                        textAnchor="middle"
                        fontSize="11"
                        fontFamily="'JetBrains Mono', monospace"
                        fontWeight="500"
                        fill="#1F1B16"
                      >
                        {p.band.toFixed(1)}
                      </text>
                      {isHovered && (
                        <g pointerEvents="none">
                          <rect
                            x={tooltipX - 66}
                            y={tooltipY}
                            width="132"
                            height="22"
                            rx="6"
                            fill="#1F1B16"
                          />
                          <text
                            x={tooltipX}
                            y={tooltipY + 14.5}
                            textAnchor="middle"
                            fontSize="10.5"
                            fontFamily="'JetBrains Mono', monospace"
                            fontWeight="500"
                            fill="#FDFBF7"
                          >
                            {`${p.date} · Band ${p.band.toFixed(1)}`}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </svg>
            )}
          </div>

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 mt-4 pt-3 border-t border-[#1F1B16]/[0.08] text-[12px] text-[#5E554A]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#4338CA]" /> Reading
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#B45309]" /> Listening
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" /> Writing
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#BE123C]" /> Speaking
            </span>
            <span className="ml-auto font-mono tabular-nums text-[#7B7266]">
              Tổng {scoreHistory.length} bài
            </span>
          </div>
        </div>

        {/* Quick Practice Shortcuts */}
        <div className="rounded-2xl bg-[#FDFBF7] p-6 border border-[#1F1B16]/[0.08] shadow-card flex flex-col justify-between">
          <div>
            <h2 className="text-[16px] font-medium text-[#1F1B16] mb-1">
              Luyện thi nhanh
            </h2>
            <p className="text-[13px] text-[#5E554A] mb-4">
              Chọn kỹ năng CBT hoặc ôn tập mỗi ngày
            </p>
            <div className="space-y-2">
              {[
                {
                  id: 'reading' as NavSection,
                  title: 'Reading CBT',
                  desc: 'Bài lẻ theo dạng câu & Full 3 Passages',
                  icon: BookOpen,
                  iconBox: SKILL_PALETTE.reading.iconBoxClass
                },
                {
                  id: 'listening' as NavSection,
                  title: 'Listening CBT',
                  desc: 'Audio chuẩn tốc độ thi & Transcript',
                  icon: Headphones,
                  iconBox: SKILL_PALETTE.listening.iconBoxClass
                },
                {
                  id: 'writing' as NavSection,
                  title: 'Writing CBT',
                  desc: 'Task 1 biểu đồ & Task 2 chấm AI',
                  icon: PenTool,
                  iconBox: SKILL_PALETTE.writing.iconBoxClass
                },
                {
                  id: 'speaking' as NavSection,
                  title: 'Speaking AI',
                  desc: 'Ghi âm Part 1–3 & đánh giá phát âm',
                  icon: Mic,
                  iconBox: SKILL_PALETTE.speaking.iconBoxClass
                },
                {
                  id: 'vocabulary' as NavSection,
                  title: 'Từ vựng & Paraphrase',
                  desc: 'Flashcard, Paraphrase & Nghe chính tả',
                  icon: BookOpen,
                  iconBox: REVIEW_PALETTE.iconBoxClass
                }
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => onNavigate(item.id)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl border border-[#1F1B16]/[0.08] hover:bg-[#EFE9DF]/50 transition-colors duration-150 text-left group"
                  >
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${item.iconBox}`}>
                      <Icon className="w-4 h-4" strokeWidth={1.5} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[14px] font-medium text-[#1F1B16] truncate">
                        {item.title}
                      </div>
                      <div className="text-[12px] text-[#7B7266] truncate">{item.desc}</div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#7B7266] group-hover:text-[#1F1B16] transition-colors duration-150 shrink-0" strokeWidth={1.5} />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Unwatched Video Lessons Section */}
      <div className="rounded-2xl bg-[#FDFBF7] p-6 border border-[#1F1B16]/[0.08] shadow-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-[16px] font-medium text-[#1F1B16] flex items-center gap-2">
              <PlayCircle className="w-4 h-4 text-[#4338CA]" strokeWidth={1.5} />
              <span>Bài giảng chưa xem</span>
              <span className="text-[12px] font-mono tabular-nums text-[#7B7266]">
                {unwatchedVideos.length} video
              </span>
            </h2>
            <p className="text-[13px] text-[#5E554A] mt-0.5">
              Video hướng dẫn chiến thuật làm bài chưa hoàn thành
            </p>
          </div>
          <button
            onClick={() => onNavigate('videos')}
            className="text-[13px] font-medium text-[#4338CA] hover:text-[#3730A3] inline-flex items-center gap-1 transition-colors duration-150"
          >
            Xem tất cả <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
          </button>
        </div>

        {unwatchedVideos.length === 0 ? (
          <div className="rounded-xl bg-[#16A34A]/[0.08] border border-[#16A34A]/20 p-4 flex items-center gap-3 text-[#16A34A] text-[14px]">
            <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            Bạn đã xem hết tất cả bài giảng hướng dẫn hiện có.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {unwatchedVideos.slice(0, 3).map((vid) => {
              const catPalette = VIDEO_CATEGORY_PALETTE[vid.category] ?? VIDEO_CATEGORY_PALETTE.Introduction;
              return (
                <button
                  type="button"
                  key={vid.id}
                  onClick={() => onNavigate('videos', vid.id)}
                  className="text-left group rounded-xl border border-[#1F1B16]/[0.08] hover:bg-[#EFE9DF]/50 bg-[#F7F4EE]/60 p-4 flex items-center justify-between gap-3 transition-colors duration-150"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded ${catPalette.badgeClass}`}>
                        {vid.category}
                      </span>
                      <span className="text-[12px] font-mono tabular-nums text-[#7B7266]">
                        {vid.duration}
                      </span>
                    </div>
                    <div className="text-[14px] font-medium text-[#1F1B16] line-clamp-2">
                      {vid.title}
                    </div>
                    <div className="text-[12px] text-[#7B7266] mt-1">{vid.instructor}</div>
                  </div>
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150"
                    style={{ backgroundColor: catPalette.bg, color: catPalette.ink }}
                  >
                    <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Exam & AI Grading Review History */}
      <div className="rounded-2xl bg-[#FDFBF7] p-6 border border-[#1F1B16]/[0.08] shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-medium text-[#1F1B16] flex items-center gap-2">
              <History className="w-4 h-4 text-[#7B7266]" strokeWidth={1.5} />
              <span>Lịch sử bài đã làm & Xem lại</span>
              <span className="text-[12px] font-mono tabular-nums text-[#7B7266]">
                {recentHistory.length} bài
              </span>
            </h2>
            <p className="text-[13px] text-[#5E554A] mt-0.5">
              Xem lại đáp án Reading/Listening, bài viết Writing và đánh giá Speaking đã lưu
            </p>
          </div>
          <div className="inline-flex bg-[#EFE9DF] p-1 rounded-lg border border-[#1F1B16]/[0.06] self-start">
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
                className={`px-2.5 py-1 rounded-md text-[12px] font-medium transition-colors duration-150 ${
                  historyFilter === t.id
                    ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                    : 'text-[#5E554A] hover:text-[#1F1B16]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {recentHistory.length === 0 ? (
          <div className="rounded-xl bg-[#F7F4EE] border border-dashed border-[#1F1B16]/[0.12] p-6 text-center text-[13px] text-[#7B7266]">
            Chưa có bài thi nào được lưu cho kỹ năng này.
          </div>
        ) : (
          <div className="divide-y divide-[#1F1B16]/[0.06] max-h-[360px] overflow-y-auto pr-1">
            {recentHistory.slice(0, 20).map((rec) => (
              <div
                key={rec.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[#EFE9DF]/40 px-2 rounded-lg transition-colors duration-150"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className={`text-[11px] font-mono px-1.5 py-0.5 rounded capitalize ${SKILL_PALETTE[rec.skill].badgeClass}`}>
                      {rec.skill}
                    </span>
                    <span className="text-[12px] text-[#7B7266]">
                      {rec.mode === 'mock' ? 'Thi thử' : 'Luyện tập'}
                    </span>
                    <span className="text-[12px] font-mono tabular-nums text-[#7B7266]">
                      · {rec.date}
                    </span>
                    {typeof rec.correctCount === 'number' && typeof rec.totalQuestions === 'number' && (
                      <span className="text-[12px] font-mono tabular-nums text-[#16A34A]">
                        · {rec.correctCount}/{rec.totalQuestions} câu
                      </span>
                    )}
                    {typeof rec.wordCount === 'number' && (
                      <span className="text-[12px] font-mono tabular-nums text-[#5E554A]">
                        · {rec.wordCount} từ
                      </span>
                    )}
                  </div>
                  <div className="text-[14px] font-medium text-[#1F1B16] truncate">
                    {rec.examTitle}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <div className="px-2.5 py-1 rounded-md bg-[#EEF2FF] text-[#3730A3] border border-[#4338CA]/15 font-mono tabular-nums text-[12px] font-medium">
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
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[#1F1B16] text-[12px] font-medium transition-colors duration-150"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#5E554A]" strokeWidth={1.5} />
                      {(rec.skill === 'reading' || rec.skill === 'listening') && rec.details.questionItems
                        ? 'Mở giao diện bài thi'
                        : 'Xem bài làm'}
                    </button>
                  ) : (
                    <span className="text-[12px] text-[#7B7266] px-2">Tóm tắt điểm</span>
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
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#1F1B16]/45 backdrop-blur-[2px]">
            <div className="bg-[#FDFBF7] rounded-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-floating border border-[#1F1B16]/[0.08]">
              <div className="px-6 py-4 border-b border-[#1F1B16]/[0.08] flex items-center justify-between gap-3 bg-[#F7F4EE]">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[12px] font-mono text-[#5B21B6] capitalize">
                      {reviewRecord.skill}
                    </span>
                    <span className="text-[12px] font-mono tabular-nums font-medium text-[#1F1B16]">
                      · Band {reviewRecord.band.toFixed(1)}
                    </span>
                    <span className="text-[12px] font-mono tabular-nums text-[#7B7266]">
                      · {reviewRecord.date}
                    </span>
                  </div>
                  <h3 className="text-[16px] font-medium text-[#1F1B16] truncate">
                    {reviewRecord.examTitle}
                  </h3>
                </div>
                <button
                  onClick={() => setReviewRecord(null)}
                  className="p-2 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#1F1B16] transition-colors duration-150"
                >
                  <X className="w-5 h-5" strokeWidth={1.5} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-6">
                {reviewRecord.details?.questionItems && (
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-3">
                      <h4 className="text-[14px] font-medium text-[#1F1B16]">
                        Đáp án và giải thích ({reviewRecord.details.questionItems.length} câu)
                      </h4>
                      <span className="text-[12px] font-mono tabular-nums font-medium text-[#16A34A]">
                        Đúng {reviewRecord.correctCount ?? reviewRecord.details.questionItems.filter((item) => item.correct).length}/
                        {reviewRecord.totalQuestions ?? reviewRecord.details.questionItems.length}
                      </span>
                    </div>
                    {reviewRecord.details.questionItems.map((item, idx) => (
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
                            <span className="text-[12px] font-mono text-[#7B7266]">Câu {item.questionId}</span>
                          </div>
                          {item.correct
                            ? <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" strokeWidth={1.5} />
                            : <X className="h-4 w-4 shrink-0 text-[#DC2626]" strokeWidth={1.5} />}
                        </div>
                        <p className="text-[14px] font-medium leading-relaxed text-[#1F1B16]">{item.prompt}</p>
                        {!item.correct && (item.pointsEarned || 0) > 0 && (
                          <span className="inline-flex rounded-md bg-[#D97706]/10 px-2 py-1 text-[12px] font-medium text-[#92400E]">
                            Đúng một phần: {item.pointsEarned}/{item.pointsPossible || 1} điểm
                          </span>
                        )}
                        {item.options && item.options.length > 0 && (
                          <ul className="space-y-1 rounded-lg bg-[#FDFBF7] p-3 text-[13px] text-[#5E554A] border border-[#1F1B16]/[0.06]">
                            {item.options.map((option, optionIdx) => (
                              <li key={`${optionIdx}-${option}`}>
                                {option}
                              </li>
                            ))}
                          </ul>
                        )}
                        <div className="grid gap-2 text-[13px] sm:grid-cols-2">
                          <p className="rounded-lg bg-[#FDFBF7] p-2.5 text-[#1F1B16] border border-[#1F1B16]/[0.06]">
                            <span className="font-medium">Bạn đã chọn:</span> {item.userAnswer || 'Chưa trả lời'}
                          </p>
                          <p className="rounded-lg bg-[#16A34A]/[0.08] p-2.5 text-[#1F1B16] border border-[#16A34A]/20">
                            <span className="font-medium">Đáp án đúng:</span> {item.correctAnswer}
                          </p>
                        </div>
                        {item.explanation && (
                          <p className="rounded-lg border border-[#1F1B16]/[0.08] bg-[#FDFBF7] p-3 text-[13px] leading-relaxed text-[#5E554A]">
                            <span className="font-medium text-[#1F1B16]">Giải thích: </span>{item.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
                {reviewRecord.details?.essay && (
                  <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-5 space-y-2">
                    <div className="flex items-center justify-between text-[13px] font-medium text-[#1F1B16]">
                      <span className="inline-flex items-center gap-1.5">
                        <FileText className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                        Bài viết bạn đã nộp ({reviewRecord.wordCount || 0} từ)
                      </span>
                      {reviewRecord.details.taskNumber && (
                        <span className="font-mono text-[#5E554A]">Task {reviewRecord.details.taskNumber}</span>
                      )}
                    </div>
                    <div className="text-[14px] text-[#1F1B16] leading-relaxed whitespace-pre-line bg-[#FDFBF7] rounded-lg p-4 border border-[#1F1B16]/[0.08]">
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
                      <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4">
                        <div className="text-[12px] font-mono text-[#5B21B6] mb-1">
                          Speaking Part {item.partNumber}
                        </div>
                        <div className="text-[14px] font-medium text-[#1F1B16]">{item.question}</div>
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
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#1F1B16]/45 backdrop-blur-[2px]">
            <div className="bg-[#FDFBF7] rounded-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 shadow-floating border border-[#1F1B16]/[0.08]">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#EFE9DF] text-[#5B21B6] flex items-center justify-center">
                  <Target className="w-4 h-4" strokeWidth={1.5} />
                </div>
                <div>
                  <h3 className="font-medium text-[#1F1B16] text-[15px]">
                    Cập nhật mục tiêu & ngày thi
                  </h3>
                  <p className="text-[12px] text-[#7B7266]">
                    Đường mục tiêu trên biểu đồ sẽ tự động cập nhật
                  </p>
                </div>
              </div>
              <button
                onClick={() => setGoalModalOpen(false)}
                className="p-1.5 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#1F1B16] transition-colors duration-150"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            <form onSubmit={handleSaveGoals} className="space-y-4">
              <div>
                <label className="block text-[13px] font-medium text-[#5E554A] mb-1.5">
                  Ngày thi dự kiến
                </label>
                <input
                  type="date"
                  value={draftGoals.examDate}
                  onChange={(e) =>
                    setDraftGoals({ ...draftGoals, examDate: e.target.value })
                  }
                  className="w-full rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] px-3 py-2 text-[14px] font-mono tabular-nums text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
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
                    <label className="block text-[12px] font-medium text-[#5E554A] mb-1">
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
                      className="w-full rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] px-3 py-2 text-[13px] font-mono tabular-nums text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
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
                  className="h-9 px-4 rounded-lg text-[13px] font-medium text-[#5E554A] hover:bg-[#EFE9DF] transition-colors duration-150"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg text-[13px] font-medium text-white bg-[#5B21B6] hover:bg-[#4C1D95] transition-colors duration-150"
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
