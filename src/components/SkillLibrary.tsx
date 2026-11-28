import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Clock,
  Users,
  ArrowRight,
  BookOpen,
  Headphones,
  PenTool,
  Sliders,
  ShieldCheck,
  Lightbulb,
  X,
  CheckCircle2
} from 'lucide-react';
import {
  SkillType,
  ExamFormat,
  CBTConfig,
  ReadingExam,
  ListeningExam,
  WritingExam
} from '../types';
import { useApp } from '../context/AppContext';
import { WritingChart } from './cbt/WritingChart';

interface SkillLibraryProps {
  skill: SkillType;
  onStartExam: (skill: SkillType, examId: string, config: CBTConfig) => void;
}

export const SkillLibrary: React.FC<SkillLibraryProps> = ({ skill, onStartExam }) => {
  const { readingExams, listeningExams, writingExams } = useApp();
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
  const [enableHints, setEnableHints] = useState<boolean>(true);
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
        'Multiple Choice (Many Answers)',
        'Map, Diagram Label',
        'Gap Filling',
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
      typeOptions: ['Line Graph', 'Bar Chart', 'Pie Chart', 'Opinion', 'Discussion', 'Problem & Solution']
    }
  }[skill];

  const sources = ['Đề trung tâm Cô Hòa', 'Simulation Q4', 'Bộ đề chuẩn Cô Hòa 2026'];

  const filteredReading = useMemo(() => {
    if (skill !== 'reading') return [];
    return readingExams.filter((e) => {
      if (formatFilter !== 'all' && e.format !== formatFilter) return false;
      if (subPartFilter !== 'all' && e.passageLabel !== subPartFilter) return false;
      if (typeFilter !== 'all' && !e.questionTypes.includes(typeFilter as any)) return false;
      if (sourceFilter !== 'all' && e.source !== sourceFilter) return false;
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
      if (sourceFilter !== 'all' && e.source !== sourceFilter) return false;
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
      if (sourceFilter !== 'all' && e.source !== sourceFilter) return false;
      if (searchQuery && !e.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    });
  }, [skill, writingExams, formatFilter, subPartFilter, typeFilter, sourceFilter, searchQuery]);

  const openModeModal = (exam: ReadingExam | ListeningExam | WritingExam, label: string) => {
    setSelectedExam({
      id: exam.id,
      title: exam.title,
      defaultMinutes: exam.defaultMinutes,
      label
    });
    setChosenMode('practice');
    setCustomMinutes(exam.defaultMinutes);
    setEnableHints(true);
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
            showHints: enableHints,
            shuffleQuestions
          };
    onStartExam(skill, selectedExam.id, config);
    setSelectedExam(null);
  };

  const Icon = meta.icon;

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-brand-700 to-accent-500 text-white flex items-center justify-center shadow-glow-purple">
            <Icon className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-brand-950">{meta.title}</h1>
            <p className="text-sm text-slate-500">{meta.subtitle}</p>
          </div>
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm tên đề thi..."
            className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-brand-100 text-sm focus:outline-none focus:ring-2 focus:ring-brand-500 shadow-soft"
          />
        </div>
      </div>

      {/* Layout: Left Filter Panel + Right Exam Grid (inspired by sketch #3 & YouPass) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Filter Sidebar */}
        <div className="lg:col-span-3 rounded-2xl bg-white p-5 border border-brand-100 shadow-card space-y-5">
          <div className="flex items-center justify-between">
            <span className="font-bold text-sm text-brand-950 flex items-center gap-2">
              <Filter className="w-4 h-4 text-brand-600" />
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
                className="text-xs font-semibold text-accent-600 hover:underline"
              >
                Xóa lọc
              </button>
            )}
          </div>

          {/* Bài lẻ / Full đề */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Hình thức đề
            </div>
            <div className="grid grid-cols-3 gap-1.5 bg-brand-50 p-1 rounded-xl">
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
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                    formatFilter === tab.id
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-brand-800 hover:bg-brand-100/70'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Sub-part (Passage / Part / Task) */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              {meta.subPartLabel}
            </label>
            <select
              value={subPartFilter}
              onChange={(e) => setSubPartFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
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
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              {meta.typeLabel}
            </label>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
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
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
              Nguồn đề
            </label>
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500"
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
                  className="rounded-2xl bg-white border border-brand-100 shadow-card hover:shadow-glow-purple hover:border-brand-300 transition-all overflow-hidden flex flex-col"
                >
                  <div className={`h-28 bg-gradient-to-br ${exam.coverGradient} p-4 flex flex-col justify-between text-white relative`}>
                    <div className="flex items-center justify-between text-[11px] font-semibold">
                      <span className="bg-black/25 backdrop-blur-sm px-2.5 py-0.5 rounded-full inline-flex items-center gap-1">
                        <Users className="w-3 h-3" /> {exam.attemptsCount.toLocaleString()} lượt làm
                      </span>
                      <span className="bg-accent-500 px-2.5 py-0.5 rounded-full font-bold">
                        {exam.passageLabel}
                      </span>
                    </div>
                    <div className="text-xs font-medium text-white/90">{exam.source}</div>
                  </div>
                  <div className="p-4 flex-1 flex flex-col">
                    <h3 className="font-bold text-brand-950 text-[15px] leading-snug mb-2">
                      {exam.title}
                    </h3>
                    <div className="space-y-1 mb-4 flex-1">
                      {exam.questionTypes.map((qt) => (
                        <div key={qt} className="text-xs text-slate-500 flex items-center gap-1.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-accent-500" />
                          {qt}
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-brand-500" /> {exam.defaultMinutes} phút
                      </span>
                      <button
                        onClick={() => openModeModal(exam, exam.passageLabel || 'Reading')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-brand-600 hover:bg-accent-500 text-white text-xs font-bold transition-colors"
                      >
                        Làm bài <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
              {filteredReading.length === 0 && (
                <div className="col-span-full rounded-2xl bg-white p-10 text-center text-slate-400 border border-brand-100">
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
                  className="rounded-2xl bg-white border border-brand-100 shadow-card hover:shadow-glow-orange hover:border-accent-300 transition-all p-5 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-2.5 py-1 rounded-lg bg-accent-100 text-accent-700 text-xs font-bold">
                        {exam.partLabel}
                      </span>
                      <span className="text-xs text-slate-400 font-medium inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> {exam.attemptsCount.toLocaleString()} lượt
                      </span>
                    </div>
                    <h3 className="font-bold text-brand-950 text-base mb-1.5">{exam.title}</h3>
                    <div className="text-xs text-slate-500 mb-3">{exam.source}</div>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {exam.questionTypes.map((qt) => (
                        <span
                          key={qt}
                          className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-brand-50 text-brand-700"
                        >
                          {qt}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                    <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-accent-500" /> {exam.defaultMinutes} phút
                    </span>
                    <button
                      onClick={() => openModeModal(exam, exam.partLabel)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white text-xs font-bold shadow-sm hover:opacity-95"
                    >
                      Vào phòng nghe <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
              {filteredListening.length === 0 && (
                <div className="col-span-full rounded-2xl bg-white p-10 text-center text-slate-400 border border-brand-100">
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
                    className="rounded-2xl bg-white border border-brand-100 shadow-card hover:shadow-glow-purple hover:border-brand-300 transition-all p-5 flex flex-col justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex items-center gap-2">
                          <span className="px-2.5 py-1 rounded-lg bg-brand-900 text-white text-xs font-bold">
                            {exam.category}
                          </span>
                          <span className="px-2.5 py-1 rounded-lg bg-accent-100 text-accent-700 text-xs font-bold">
                            {exam.taskLabel}
                          </span>
                        </div>
                        <span className="text-xs text-slate-400">{exam.source}</span>
                      </div>
                      <h3 className="font-bold text-brand-950 text-base mb-2">{exam.title}</h3>
                      <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed mb-3">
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
                          className="mt-2 rounded-xl border border-slate-200 max-h-44 w-full object-contain bg-white"
                        />
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                      <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-brand-600" /> {exam.defaultMinutes} phút · Tối thiểu {firstTask.minWords} từ
                      </span>
                      <button
                        onClick={() => openModeModal(exam, exam.taskLabel)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-accent-500 text-white text-xs font-bold transition-colors"
                      >
                        Luyện viết <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
              {filteredWriting.length === 0 && (
                <div className="col-span-full rounded-2xl bg-white p-10 text-center text-slate-400 border border-brand-100">
                  Không tìm thấy đề Writing phù hợp với bộ lọc hiện tại.
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* CBT Mode Selection Modal (Practice vs Mock Exam) */}
      {selectedExam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-brand-950/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-brand-100">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-accent-600 bg-accent-50 px-2.5 py-0.5 rounded-full mb-1">
                  Chọn chế độ phòng thi CBT · {selectedExam.label}
                </span>
                <h3 className="text-lg font-extrabold text-brand-950 leading-snug">
                  {selectedExam.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedExam(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* 2 Mode Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">
              <button
                type="button"
                onClick={() => setChosenMode('practice')}
                className={`text-left p-4 rounded-xl border-2 transition-all ${
                  chosenMode === 'practice'
                    ? 'border-brand-600 bg-brand-50/60 shadow-soft'
                    : 'border-slate-200 hover:border-brand-200'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-9 h-9 rounded-lg bg-brand-100 text-brand-700 flex items-center justify-center">
                    <Sliders className="w-5 h-5" />
                  </div>
                  {chosenMode === 'practice' && (
                    <CheckCircle2 className="w-5 h-5 text-brand-600" />
                  )}
                </div>
                <div className="font-bold text-sm text-brand-950">Chế độ Luyện tập</div>
                <p className="text-xs text-slate-500 mt-1">
                  Tùy chỉnh thời gian làm bài, bật gợi ý đáp án / dàn ý / transcript.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setChosenMode('mock')}
                className={`text-left p-4 rounded-xl border-2 transition-all ${
                  chosenMode === 'mock'
                    ? 'border-accent-500 bg-accent-50/60 shadow-soft'
                    : 'border-slate-200 hover:border-accent-200'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="w-9 h-9 rounded-lg bg-accent-100 text-accent-600 flex items-center justify-center">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  {chosenMode === 'mock' && (
                    <CheckCircle2 className="w-5 h-5 text-accent-500" />
                  )}
                </div>
                <div className="font-bold text-sm text-brand-950">Chế độ Thi thử</div>
                <p className="text-xs text-slate-500 mt-1">
                  Chuẩn thời gian thật ({selectedExam.defaultMinutes} phút), tắt mọi gợi ý, mô phỏng thi thật.
                </p>
              </button>
            </div>

            {/* Practice Options */}
            {chosenMode === 'practice' ? (
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-4 space-y-3 mb-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Tùy chỉnh thời gian làm bài
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {[0, 15, 20, 30, 40, 60].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setCustomMinutes(m)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                          customMinutes === m
                            ? 'bg-brand-600 text-white border-brand-600'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'
                        }`}
                      >
                        {m === 0 ? 'Không giới hạn' : `${m} phút`}
                      </button>
                    ))}
                  </div>
                </div>

                <label className="flex items-center justify-between pt-2 border-t border-slate-200 cursor-pointer">
                  <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <Lightbulb className="w-4 h-4 text-accent-500" />
                    Cho phép xem Gợi ý (Hints / Dàn ý / Transcript)
                  </span>
                  <input
                    type="checkbox"
                    checked={enableHints}
                    onChange={(e) => setEnableHints(e.target.checked)}
                    className="w-4 h-4 accent-brand-600 rounded"
                  />
                </label>

                {skill !== 'writing' && (
                  <label className="flex items-center justify-between pt-2 border-t border-slate-200 cursor-pointer">
                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                      <Sliders className="w-4 h-4 text-brand-600" />
                      Xáo trộn thứ tự câu hỏi trong từng nhóm
                    </span>
                    <input
                      type="checkbox"
                      checked={shuffleQuestions}
                      onChange={(e) => setShuffleQuestions(e.target.checked)}
                      className="w-4 h-4 accent-brand-600 rounded"
                    />
                  </label>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-accent-50 border border-accent-200 p-3.5 text-xs text-accent-800 mb-5">
                <strong>Lưu ý phòng thi thử:</strong> Đồng hồ đếm ngược cố định{' '}
                <strong>{selectedExam.defaultMinutes} phút</strong>, hệ thống tự động tắt gợi ý và khóa tua audio (với Listening) giống kỳ thi IELTS trên máy tính.
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5">
              <button
                onClick={() => setSelectedExam(null)}
                className="px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                onClick={handleConfirmStart}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-white bg-gradient-to-r from-brand-600 to-accent-500 hover:opacity-95 shadow-glow-purple inline-flex items-center gap-2"
              >
                Bắt đầu làm bài <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
