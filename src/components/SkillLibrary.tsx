import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  Filter,
  Clock,
  Users,
  ArrowRight,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  Sliders,
  ShieldCheck,
  X,
  CheckCircle2,
  AlertTriangle,
  Shuffle
} from 'lucide-react';
import {
  SkillType,
  ExamFormat,
  CBTConfig,
  ReadingExam,
  ListeningExam,
  WritingExam,
  SpeakingExam
} from '../types';
import { useApp } from '../context/AppContext';
import { WritingChart } from './cbt/WritingChart';
import { requestExamFullscreen } from '../hooks/useExamProctoring';
import { SKILL_PALETTE } from '../utils/skillTheme';

interface SkillLibraryProps {
  skill: SkillType;
  onStartExam: (skill: SkillType, examId: string, config: CBTConfig) => boolean | void;
}

export const SkillLibrary: React.FC<SkillLibraryProps> = ({ skill, onStartExam }) => {
  const { readingExams, listeningExams, writingExams, speakingExams } = useApp();
  const [formatFilter, setFormatFilter] = useState<'all' | ExamFormat>('all');
  const [subPartFilter, setSubPartFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Mode selection popup state
  const [selectedExam, setSelectedExam] = useState<{
    id: string;
    title: string;
    defaultMinutes: number;
    label: string;
  } | null>(null);
  const [chosenMode, setChosenMode] = useState<'practice' | 'mock'>('practice');
  const [customMinutes, setCustomMinutes] = useState<number>(20);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(false);

  // Reset filters when switching skill
  React.useEffect(() => {
    setFormatFilter('all');
    setSubPartFilter('all');
    setTypeFilter('all');
    setSourceFilter('all');
    setSearchQuery('');
  }, [skill]);

  const meta = {
    reading: {
      title: 'Luyện thi IELTS Reading',
      subtitle: 'Làm bài lẻ theo từng Passage & dạng câu hỏi hoặc thi Full 3 Passages chuẩn CBT.',
      icon: BookOpen,
      subPartLabel: 'Passage',
      subPartOptions: ['Passage 1', 'Passage 2', 'Passage 3'],
      typeLabel: 'Loại câu hỏi',
      typeOptions: [
        'Matching Headings',
        'True - False - Not Given',
        'Yes - No - Not Given',
        'Multiple Choice (One Answer)',
        'Matching Information',
        'Matching Features',
        'Matching Sentence Endings',
        'Classification',
        'Multiple Choice (Many Answers)',
        'Summary Completion (Word Bank)',
        'Map, Diagram Label',
        'Gap Filling',
        'Short Answer',
        'Other Types'
      ]
    },
    listening: {
      title: 'Luyện thi IELTS Listening',
      subtitle: 'Luyện nghe theo từng Part hoặc thi thử Full Test với trình phát âm thanh chuẩn CBT.',
      icon: Headphones,
      subPartLabel: 'Part',
      subPartOptions: ['Part 1', 'Part 2', 'Part 3', 'Part 4'],
      typeLabel: 'Loại câu hỏi',
      typeOptions: [
        'Gap Filling',
        'Map, Diagram Label',
        'Multiple Choice (One Answer)',
        'Matching Information',
        'Multiple Choice (Many Answers)',
        'Matching',
        'Other Types'
      ]
    },
    writing: {
      title: 'Luyện thi IELTS Writing',
      subtitle: 'Kho đề Task 1 (Biểu đồ trực quan) & Task 2 kèm dàn ý gợi ý và bộ đếm từ tự động.',
      icon: PenTool,
      subPartLabel: 'Task',
      subPartOptions: ['Task 1', 'Task 2'],
      typeLabel: 'Dạng đề',
      typeOptions: ['Line Graph', 'Bar Chart', 'Pie Chart', 'Table', 'Mixed', 'Process', 'Map', 'Opinion', 'Discussion', 'Problem & Solution']
    },
    speaking: {
      title: 'Luyện thi IELTS Speaking',
      subtitle: 'Ghi âm trực tiếp Part 1, Cue Card Part 2 (60s chuẩn bị), Part 3 & AI chấm phát âm chuẩn IELTS.',
      icon: Mic,
      subPartLabel: 'Part',
      subPartOptions: ['Part 1', 'Part 2', 'Part 3'],
      typeLabel: 'Chủ đề / Tag',
      typeOptions: ['Đề thường gặp', 'Đề mới quý này', 'Thảo luận chuyên sâu', 'Full Test CBT']
    }
  }[skill];

  const normalizeSource = (source?: string) => source?.trim() || 'Not specified';
  const sourceItems = skill === 'reading'
    ? readingExams
    : skill === 'listening'
      ? listeningExams
      : skill === 'writing'
        ? writingExams
        : speakingExams;
  const sources = Array.from(new Set(sourceItems.map((exam) => normalizeSource(exam.source))))
    .sort((a, b) => a.localeCompare(b));

  const filteredReading = useMemo(() => {
    if (skill !== 'reading') return [];
    return readingExams.filter((e) => {
      if (formatFilter !== 'all' && e.format !== formatFilter) return false;
      if (subPartFilter !== 'all' && e.passageLabel !== subPartFilter) return false;
      if (typeFilter !== 'all' && !e.questionTypes.includes(typeFilter as any)) return false;
      if (sourceFilter !== 'all' && normalizeSource(e.source) !== sourceFilter) return false;
      if (searchQuery && !e.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [skill, readingExams, formatFilter, subPartFilter, typeFilter, sourceFilter, searchQuery]);

  const filteredListening = useMemo(() => {
    if (skill !== 'listening') return [];
    return listeningExams.filter((e) => {
      if (formatFilter !== 'all' && e.format !== formatFilter) return false;
      if (subPartFilter !== 'all' && e.partLabel !== subPartFilter) return false;
      if (typeFilter !== 'all' && !e.questionTypes.includes(typeFilter as any)) return false;
      if (sourceFilter !== 'all' && normalizeSource(e.source) !== sourceFilter) return false;
      if (searchQuery && !e.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [skill, listeningExams, formatFilter, subPartFilter, typeFilter, sourceFilter, searchQuery]);

  const filteredWriting = useMemo(() => {
    if (skill !== 'writing') return [];
    return writingExams.filter((e) => {
      if (formatFilter !== 'all' && e.format !== formatFilter) return false;
      if (subPartFilter !== 'all' && e.taskType !== subPartFilter) return false;
      if (typeFilter !== 'all' && e.category !== typeFilter && !e.tasks.some((t) => t.category === typeFilter)) {
        return false;
      }
      if (sourceFilter !== 'all' && normalizeSource(e.source) !== sourceFilter) return false;
      if (searchQuery && !e.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [skill, writingExams, formatFilter, subPartFilter, typeFilter, sourceFilter, searchQuery]);

  const filteredSpeaking = useMemo(() => {
    if (skill !== 'speaking') return [];
    return speakingExams.filter((e) => {
      if (formatFilter !== 'all' && e.format !== formatFilter) return false;
      if (subPartFilter !== 'all' && e.partLabel !== subPartFilter) return false;
      if (typeFilter !== 'all' && e.tag !== typeFilter) return false;
      if (sourceFilter !== 'all' && normalizeSource(e.source) !== sourceFilter) return false;
      if (
        searchQuery &&
        !e.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !e.questions.some((q) => q.question.toLowerCase().includes(searchQuery.toLowerCase()))
      ) {
        return false;
      }
      return true;
    });
  }, [skill, speakingExams, formatFilter, subPartFilter, typeFilter, sourceFilter, searchQuery]);

  const openModeModal = (exam: ReadingExam | ListeningExam | WritingExam | SpeakingExam, label: string) => {
    setSelectedExam({
      id: exam.id,
      title: exam.title,
      defaultMinutes: exam.defaultMinutes,
      label
    });
    setChosenMode('practice');
    setCustomMinutes(exam.defaultMinutes);
    setShuffleQuestions(false);
  };

  const handleConfirmStart = () => {
    if (!selectedExam) return;
    const config: CBTConfig =
      chosenMode === 'mock'
        ? {
            mode: 'mock',
            durationMinutes: selectedExam.defaultMinutes,
            showHints: false,
            shuffleQuestions: false
          }
        : {
            mode: 'practice',
            durationMinutes: customMinutes,
            showHints: false,
            shuffleQuestions
          };
    const started = onStartExam(skill, selectedExam.id, config);
    if (started === false) return;

    requestExamFullscreen();
    setSelectedExam(null);
  };

  const handleOpenRandomSkillExam = () => {
    const pool =
      skill === 'reading'
        ? filteredReading.map((e) => ({ exam: e, label: e.passageLabel || 'Reading' }))
        : skill === 'listening'
          ? filteredListening.map((e) => ({ exam: e, label: e.partLabel || 'Listening' }))
          : skill === 'writing'
            ? filteredWriting.map((e) => ({ exam: e, label: e.taskLabel || 'Writing' }))
            : filteredSpeaking.map((e) => ({ exam: e, label: e.partLabel || 'Speaking' }));
    if (pool.length === 0) return;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    openModeModal(picked.exam, picked.label);
  };

  const Icon = meta.icon;
  const palette = SKILL_PALETTE[skill];

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl border border-[#1F1B16]/[0.08] flex items-center justify-center shrink-0 ${palette.iconBoxClass}`}>
            <Icon className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-[24px] leading-[1.2] font-medium text-[#1F1B16]">{meta.title}</h1>
            <p className="text-[14px] text-[#5E554A] mt-0.5">{meta.subtitle}</p>
          </div>
        </div>

        {/* Random + Search input */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            type="button"
            onClick={handleOpenRandomSkillExam}
            className="h-9 px-3.5 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[12px] font-medium text-[#1F1B16] inline-flex items-center gap-1.5 transition-colors shrink-0"
            title="Chọn ngẫu nhiên 1 đề từ danh sách đang lọc"
          >
            <Shuffle className="w-3.5 h-3.5" style={{ color: palette.ink }} strokeWidth={1.5} />
            Chọn ngẫu nhiên
          </button>
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-[#7B7266] absolute left-3 top-1/2 -translate-y-1/2" strokeWidth={1.5} />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm đề thi"
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#FDFBF7] border border-[#1F1B16]/[0.12] text-[13px] text-[#1F1B16] placeholder:text-[#7B7266] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
            />
          </div>
        </div>
      </div>

      {/* Layout: Left Filter Panel + Right Exam Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Filter Sidebar */}
        <div className="lg:col-span-3 rounded-2xl bg-[#FDFBF7] p-5 border border-[#1F1B16]/[0.08] shadow-card space-y-5">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[14px] text-[#1F1B16] flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#7B7266]" strokeWidth={1.5} />
              Bộ lọc đề thi
            </span>
            {(formatFilter !== 'all' ||
              subPartFilter !== 'all' ||
              typeFilter !== 'all' ||
              sourceFilter !== 'all') && (
              <button
                onClick={() => {
                  setFormatFilter('all');
                  setSubPartFilter('all');
                  setTypeFilter('all');
                  setSourceFilter('all');
                }}
                className="text-[12px] font-medium text-[#5B21B6] hover:underline"
              >
                Xóa lọc
              </button>
            )}
          </div>

          {/* Bài lẻ / Full đề */}
          <div>
            <div className="text-[12px] font-medium text-[#5E554A] mb-2">
              Hình thức đề
            </div>
            <div className="grid grid-cols-3 gap-1 bg-[#EFE9DF] p-1 rounded-lg border border-[#1F1B16]/[0.06]">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'single', label: 'Bài lẻ' },
                  { id: 'full', label: 'Full đề' }
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFormatFilter(tab.id)}
                  className={`py-1.5 rounded-md text-[12px] font-medium transition-colors duration-150 ${
                    formatFilter === tab.id
                      ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                      : 'text-[#5E554A] hover:text-[#1F1B16]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-part (Passage / Part / Task) */}
          <div>
            <label className="block text-[12px] font-medium text-[#5E554A] mb-2">
              {meta.subPartLabel}
            </label>
            <select
              value={subPartFilter}
              onChange={(e) => setSubPartFilter(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] px-3 text-[13px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
            >
              <option value="all">Tất cả {meta.subPartLabel}</option>
              {meta.subPartOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Question Type / Category */}
          <div>
            <label className="block text-[12px] font-medium text-[#5E554A] mb-2">
              {meta.typeLabel}
            </label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] px-3 text-[13px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
            >
              <option value="all">Tất cả {meta.typeLabel.toLowerCase()}</option>
              {meta.typeOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Source */}
          <div>
            <label className="block text-[12px] font-medium text-[#5E554A] mb-2">
              Nguồn đề
            </label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full h-9 rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] px-3 text-[13px] text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
            >
              <option value="all">Tất cả nguồn đề</option>
              {sources.map((src) => (
                <option key={src} value={src}>
                  {src}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Exam Cards Grid */}
        <div className="lg:col-span-9">
          {/* READING CARDS */}
          {skill === 'reading' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredReading.map((exam) => (
                <div
                  key={exam.id}
                  style={palette.topAccentStyle}
                  className="rounded-2xl bg-[#F6EAE0] border border-[#1F1B16]/[0.10] border-t-2 shadow-card p-5 flex flex-col justify-between gap-4 hover:bg-[#F2E0D2] transition-colors duration-150"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={`px-2 py-0.5 rounded text-[12px] font-mono font-medium ${palette.badgeClass}`}>
                        {exam.passageLabel}
                      </span>
                      <span className="text-[12px] font-mono tabular-nums text-[#7B7266] inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
                        {exam.attemptsCount.toLocaleString()}
                      </span>
                    </div>
                    <h2 className="font-medium text-[#1F1B16] text-[15px] leading-snug mb-1">
                      {exam.title}
                    </h2>
                    <div className="text-[12px] text-[#7B7266] mb-3">{normalizeSource(exam.source)}</div>
                    <div className="space-y-1">
                      {exam.questionTypes.map((qt) => (
                        <div key={qt} className="text-[12px] text-[#5E554A] flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: palette.ink }} />
                          <span className="truncate">{qt}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#1F1B16]/[0.06]">
                    <span className="text-[12px] font-mono tabular-nums text-[#5E554A] inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#7B7266]" strokeWidth={1.5} />
                      {exam.defaultMinutes} phút
                    </span>
                    <button
                      onClick={() => openModeModal(exam, exam.passageLabel || 'Reading')}
                      style={{ backgroundColor: palette.ink }}
                      className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg hover:opacity-90 text-white text-[12px] font-medium transition-opacity duration-150"
                    >
                      Làm bài <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              ))}
              {filteredReading.length === 0 && (
                <div className="col-span-full rounded-2xl bg-[#FDFBF7] p-10 text-center text-[14px] text-[#7B7266] border border-[#1F1B16]/[0.08]">
                  Không tìm thấy đề Reading phù hợp với bộ lọc hiện tại.
                </div>
              )}
            </div>
          )}

          {/* LISTENING CARDS */}
          {skill === 'listening' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredListening.map((exam) => (
                <div
                  key={exam.id}
                  style={palette.topAccentStyle}
                  className="rounded-2xl bg-[#F6EAE0] border border-[#1F1B16]/[0.10] border-t-2 shadow-card p-5 flex flex-col justify-between gap-4 hover:bg-[#F2E0D2] transition-colors duration-150"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className={`px-2 py-0.5 rounded text-[12px] font-mono font-medium ${palette.badgeClass}`}>
                        {exam.partLabel}
                      </span>
                      <span className="text-[12px] font-mono tabular-nums text-[#7B7266] inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
                        {exam.attemptsCount.toLocaleString()} lượt
                      </span>
                    </div>
                    <h2 className="font-medium text-[#1F1B16] text-[15px] mb-1">{exam.title}</h2>
                    <div className="text-[12px] text-[#7B7266] mb-3">{normalizeSource(exam.source)}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {exam.questionTypes.map((qt) => (
                        <span
                          key={qt}
                          className="text-[12px] px-2 py-0.5 rounded bg-[#EFE9DF]/80 text-[#5E554A]"
                        >
                          {qt}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-[#1F1B16]/[0.06]">
                    <span className="text-[12px] font-mono tabular-nums text-[#5E554A] inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#7B7266]" strokeWidth={1.5} />
                      {exam.defaultMinutes} phút
                    </span>
                    <button
                      onClick={() => openModeModal(exam, exam.partLabel)}
                      style={{ backgroundColor: palette.ink }}
                      className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg hover:opacity-90 text-white text-[12px] font-medium transition-opacity duration-150"
                    >
                      Vào phòng nghe <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              ))}
              {filteredListening.length === 0 && (
                <div className="col-span-full rounded-2xl bg-[#FDFBF7] p-10 text-center text-[14px] text-[#7B7266] border border-[#1F1B16]/[0.08]">
                  Không tìm thấy đề Listening phù hợp với bộ lọc hiện tại.
                </div>
              )}
            </div>
          )}

          {/* WRITING CARDS */}
          {skill === 'writing' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredWriting.map((exam) => {
                const firstTask = exam.tasks[0];
                return (
                  <div
                    key={exam.id}
                    style={palette.topAccentStyle}
                    className="rounded-2xl bg-[#F6EAE0] border border-[#1F1B16]/[0.10] border-t-2 shadow-card p-5 flex flex-col justify-between gap-4 hover:bg-[#F2E0D2] transition-colors duration-150"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded bg-[#1F1B16] text-[#FDFBF7] text-[12px] font-medium">
                            {exam.category}
                          </span>
                          <span className={`px-2 py-0.5 rounded text-[12px] font-mono font-medium ${palette.badgeClass}`}>
                            {exam.taskLabel}
                          </span>
                        </div>
                        <span className="text-[12px] text-[#7B7266]">{normalizeSource(exam.source)}</span>
                      </div>
                      <h2 className="font-medium text-[#1F1B16] text-[15px] mb-1.5">{exam.title}</h2>
                      <p className="text-[13px] text-[#5E554A] line-clamp-3 leading-relaxed mb-3">
                        {firstTask.promptBody}
                      </p>
                      {firstTask.chart && (
                        <div className="mt-2 pointer-events-none">
                          <WritingChart chart={firstTask.chart} compact />
                        </div>
                      )}
                      {!firstTask.chart && firstTask.chartImageUrl && (
                        <img
                          src={firstTask.chartImageUrl}
                          alt={firstTask.promptTitle}
                          className="mt-2 rounded-lg border border-[#1F1B16]/[0.08] max-h-44 w-full object-contain bg-white"
                        />
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-[#1F1B16]/[0.06]">
                      <span className="text-[12px] font-mono tabular-nums text-[#5E554A] inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#7B7266]" strokeWidth={1.5} />
                        {exam.defaultMinutes} phút · Tối thiểu {firstTask.minWords} từ
                      </span>
                      <button
                        onClick={() => openModeModal(exam, exam.taskLabel)}
                        style={{ backgroundColor: palette.ink }}
                        className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg hover:opacity-90 text-white text-[12px] font-medium transition-opacity duration-150"
                      >
                        Luyện viết <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                );
              })}
              {filteredWriting.length === 0 && (
                <div className="col-span-full rounded-2xl bg-[#FDFBF7] p-10 text-center text-[14px] text-[#7B7266] border border-[#1F1B16]/[0.08]">
                  Không tìm thấy đề Writing phù hợp với bộ lọc hiện tại.
                </div>
              )}
            </div>
          )}

          {/* SPEAKING CARDS */}
          {skill === 'speaking' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredSpeaking.map((exam) => (
                <div
                  key={exam.id}
                  style={palette.topAccentStyle}
                  className="rounded-2xl bg-[#F6EAE0] border border-[#1F1B16]/[0.10] border-t-2 shadow-card p-5 flex flex-col justify-between gap-4 hover:bg-[#F2E0D2] transition-colors duration-150"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[12px] font-mono font-medium ${palette.badgeClass}`}>
                          {exam.partLabel}
                        </span>
                        {exam.tag && (
                          <span className="px-2 py-0.5 rounded bg-[#F7F4EE] border border-[#1F1B16]/[0.08] text-[#5E554A] text-[12px]">
                            {exam.tag}
                          </span>
                        )}
                      </div>
                      <span className="text-[12px] font-mono tabular-nums text-[#7B7266] inline-flex items-center gap-1 shrink-0">
                        <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
                        {exam.attemptsCount.toLocaleString()}
                      </span>
                    </div>

                    <h2 className="font-medium text-[#1F1B16] text-[15px] leading-snug mb-1">
                      {exam.title}
                    </h2>
                    <div className="text-[12px] text-[#7B7266] mb-3">{normalizeSource(exam.source)}</div>

                    {/* Preview of up to 3 questions */}
                    <div className="space-y-1.5 bg-[#F7F4EE] border border-[#1F1B16]/[0.06] rounded-xl p-3">
                      {exam.questions.slice(0, 3).map((q) => (
                        <div key={q.id} className="flex items-start gap-2 text-[12px] text-[#5E554A]">
                          <span className={`text-[11px] font-mono px-1.5 py-0.5 rounded shrink-0 mt-0.5 ${palette.badgeClass}`}>
                            P{q.partNumber}
                          </span>
                          <span className="line-clamp-1 leading-relaxed">{q.question}</span>
                        </div>
                      ))}
                      {exam.questions.length > 3 && (
                        <div className="text-[12px] font-mono text-[#7B7266] pl-8">
                          +{exam.questions.length - 3} câu hỏi khác
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-[#1F1B16]/[0.06]">
                    <span className="text-[12px] font-mono tabular-nums text-[#5E554A] inline-flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-[#7B7266]" strokeWidth={1.5} />
                      {exam.defaultMinutes} phút · {exam.questions.length} câu hỏi
                    </span>
                    <button
                      onClick={() => openModeModal(exam, exam.partLabel)}
                      style={{ backgroundColor: palette.ink }}
                      className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg hover:opacity-90 text-white text-[12px] font-medium transition-opacity duration-150"
                    >
                      Luyện nói <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              ))}
              {filteredSpeaking.length === 0 && (
                <div className="col-span-full rounded-2xl bg-[#FDFBF7] p-10 text-center text-[14px] text-[#7B7266] border border-[#1F1B16]/[0.08]">
                  Không tìm thấy đề Speaking phù hợp với bộ lọc hiện tại.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* CBT Mode Selection Modal (Practice vs Mock Exam) rendered via Portal to stay viewport-centered */}
      {selectedExam &&
        createPortal(
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-[#1F1B16]/45 backdrop-blur-[2px]">
            <div className="bg-[#FDFBF7] rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 shadow-floating border border-[#1F1B16]/[0.08]">
            <div className="flex items-start justify-between gap-3 mb-5">
              <div>
                <span className="inline-block text-[12px] font-mono text-[#5B21B6] mb-1">
                  Phòng thi CBT · {selectedExam.label}
                </span>
                <h2 className="text-[17px] font-medium text-[#1F1B16] leading-snug">
                  {selectedExam.title}
                </h2>
              </div>
              <button
                onClick={() => setSelectedExam(null)}
                className="p-1.5 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#1F1B16] transition-colors duration-150"
              >
                <X className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>

            {/* 2 Mode Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              <button
                type="button"
                onClick={() => setChosenMode('practice')}
                className={`text-left p-4 rounded-xl border transition-colors duration-150 ${
                  chosenMode === 'practice'
                    ? 'border-[#5B21B6] bg-[#5B21B6]/[0.05]'
                    : 'border-[#1F1B16]/[0.1] hover:bg-[#EFE9DF]/50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-lg bg-[#EFE9DF] text-[#5B21B6] flex items-center justify-center">
                    <Sliders className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  {chosenMode === 'practice' && (
                    <CheckCircle2 className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                  )}
                </div>
                <div className="font-medium text-[14px] text-[#1F1B16]">Chế độ Luyện tập</div>
                <p className="text-[12px] text-[#5E554A] mt-1 leading-relaxed">
                  Tùy chỉnh thời gian làm bài, xáo trộn câu hỏi và lưu bài làm dở linh hoạt.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setChosenMode('mock')}
                className={`text-left p-4 rounded-xl border transition-colors duration-150 ${
                  chosenMode === 'mock'
                    ? 'border-[#5B21B6] bg-[#5B21B6]/[0.05]'
                    : 'border-[#1F1B16]/[0.1] hover:bg-[#EFE9DF]/50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-8 h-8 rounded-lg bg-[#EFE9DF] text-[#1F1B16] flex items-center justify-center">
                    <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
                  </div>
                  {chosenMode === 'mock' && (
                    <CheckCircle2 className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                  )}
                </div>
                <div className="font-medium text-[14px] text-[#1F1B16]">Chế độ Thi thử</div>
                <p className="text-[12px] text-[#5E554A] mt-1 leading-relaxed">
                  Chuẩn thời gian thật ({selectedExam.defaultMinutes} phút), giám sát rời màn hình.
                </p>
              </button>
            </div>

            {/* Practice Options */}
            {chosenMode === 'practice' ? (
              <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 space-y-3 mb-5">
                <div>
                  <label className="block text-[12px] font-medium text-[#5E554A] mb-2">
                    Tùy chỉnh thời gian làm bài
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(skill === 'speaking' ? [0, 5, 10, 14, 20] : [0, 15, 20, 30, 40, 60]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setCustomMinutes(m)}
                        className={`px-3 py-1.5 rounded-lg text-[12px] font-mono tabular-nums border transition-colors duration-150 ${
                          customMinutes === m
                            ? 'bg-[#5B21B6] text-white border-[#5B21B6]'
                            : 'bg-[#FDFBF7] text-[#5E554A] border-[#1F1B16]/[0.12] hover:text-[#1F1B16]'
                        }`}
                      >
                        {m === 0 ? 'Không giới hạn' : `${m} phút`}
                      </button>
                    ))}
                  </div>
                </div>

                {skill === 'reading' && (
                  <label className="flex items-center justify-between pt-2.5 border-t border-[#1F1B16]/[0.08] cursor-pointer">
                    <span className="flex items-center gap-2 text-[13px] text-[#1F1B16]">
                      <Sliders className="w-4 h-4 text-[#7B7266]" strokeWidth={1.5} />
                      Xáo trộn thứ tự câu hỏi trong từng nhóm
                    </span>
                    <input
                      type="checkbox"
                      checked={shuffleQuestions}
                      onChange={(e) => setShuffleQuestions(e.target.checked)}
                      className="w-4 h-4 accent-[#5B21B6] rounded"
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-[#DC2626]/[0.06] border border-[#DC2626]/20 p-3.5 text-[13px] text-[#1F1B16] mb-5 flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" strokeWidth={1.5} />
                <div className="space-y-1 leading-relaxed">
                  <div className="font-medium">Quy định phòng thi thử chuẩn CBT</div>
                  <p className="text-[12px] text-[#5E554A]">
                    • Thời gian cố định <span className="font-mono text-[#1F1B16]">{selectedExam.defaultMinutes} phút</span>, tự động bật Toàn màn hình, khóa tua audio (Listening) và khóa ghi âm lại (Speaking).
                  </p>
                  <p className="text-[12px] text-[#5E554A]">
                    • Hệ thống đếm số lượt rời màn hình / chuyển tab. Nếu rời màn hình quá 2 lần, bài thi sẽ tự động nộp.
                  </p>
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5">
              <button
                onClick={() => setSelectedExam(null)}
                className="h-9 px-4 rounded-lg text-[13px] font-medium text-[#5E554A] hover:bg-[#EFE9DF] transition-colors duration-150"
              >
                Hủy
              </button>
              <button
                onClick={handleConfirmStart}
                className="h-9 px-4 rounded-lg text-[13px] font-medium text-white bg-[#5B21B6] hover:bg-[#4C1D95] transition-colors duration-150 inline-flex items-center gap-2"
              >
                Bắt đầu làm bài <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
              </button>
            </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
