import React, { useState, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  Search,
  Filter,
  Users,
  ArrowRight,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  ClipboardCheck,
  ChevronDown,
  ChevronUp,
  GripVertical,
  ShieldCheck,
  Coffee,
  X,
  RotateCcw,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  Shuffle
} from 'lucide-react';
import {
  FullTestExam,
  SkillType,
  CBTConfig,
  ReadingExam,
  ListeningExam,
  WritingExam,
  SpeakingExam
} from '../types';
import { useApp } from '../context/AppContext';
import { SKILL_PALETTE } from '../utils/skillTheme';
import { resolveFullTestSpeaking, pickPairedSpeakingP2P3 } from '../utils/fullTestSpeaking';
import { requestExamFullscreen } from '../hooks/useExamProctoring';
import { LucideIcon } from 'lucide-react';

interface FullTestLibraryProps {
  onStartFullTest: (fullTestId: string, skillOrder: SkillType[], customFullTest?: FullTestExam) => boolean | void;
  onStartExam: (skill: SkillType, examId: string, config: CBTConfig) => boolean | void;
}

const SKILL_TABS: { id: SkillType; short: string; label: string; icon: LucideIcon }[] = [
  { id: 'listening', short: 'L', label: 'Listening', icon: Headphones },
  { id: 'speaking', short: 'S', label: 'Speaking', icon: Mic },
  { id: 'writing', short: 'W', label: 'Writing', icon: PenTool },
  { id: 'reading', short: 'R', label: 'Reading', icon: BookOpen }
];

const DEFAULT_ORDER: SkillType[] = ['listening', 'reading', 'writing', 'speaking'];

const QUESTION_TYPES_BY_SKILL: Record<SkillType, string[]> = {
  reading: [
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
  ],
  listening: [
    'Gap Filling',
    'Note Completion',
    'Form Completion',
    'Map, Diagram Label',
    'Multiple Choice (One Answer)',
    'Multiple Choice',
    'Matching Information',
    'Multiple Choice (Many Answers)',
    'Matching',
    'Other Types'
  ],
  writing: ['Task 1', 'Task 2', 'Line Graph', 'Bar Chart', 'Pie Chart', 'Table', 'Mixed', 'Process', 'Map', 'Opinion', 'Discussion', 'Problem & Solution'],
  speaking: ['Part 1', 'Part 2', 'Part 3', 'Full 3 Parts', 'Đề thường gặp', 'Đề mới quý này', 'Full Test CBT']
};

interface ResolvedFullTest {
  fullTest: FullTestExam;
  reading?: ReadingExam;
  listening?: ListeningExam;
  writing?: WritingExam;
  speaking?: SpeakingExam;
  typesBySkill: Record<SkillType, string[]>;
  sourcesBySkill: Record<SkillType, string>;
}

const normalizeSource = (source?: string) => source?.trim() || 'Not specified';

export const FullTestLibrary: React.FC<FullTestLibraryProps> = ({
  onStartFullTest,
  onStartExam
}) => {
  const { fullTests, readingExams, listeningExams, writingExams, speakingExams } = useApp();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTypeSkill, setActiveTypeSkill] = useState<SkillType>('listening');
  const [activeSourceSkill, setActiveSourceSkill] = useState<SkillType>('listening');

  const [selectedTypes, setSelectedTypes] = useState<Record<SkillType, string[]>>({
    listening: [],
    speaking: [],
    writing: [],
    reading: []
  });

  const [selectedSources, setSelectedSources] = useState<Record<SkillType, string[]>>({
    listening: [],
    speaking: [],
    writing: [],
    reading: []
  });

  const [expandedCards, setExpandedCards] = useState<Record<string, boolean>>({});

  // Full Test pre-start modal + Drag & Drop order state
  const [modalFullTest, setModalFullTest] = useState<ResolvedFullTest | null>(null);
  const [customRandomFullTest, setCustomRandomFullTest] = useState<FullTestExam | null>(null);
  const [skillOrder, setSkillOrder] = useState<SkillType[]>(DEFAULT_ORDER);
  const [draggedIdx, setDraggedIdx] = useState<number | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  // Single-skill CBT mode modal (when clicking circular L/R/W/S icons)
  const [selectedSingleExam, setSelectedSingleExam] = useState<{
    skill: SkillType;
    id: string;
    title: string;
    defaultMinutes: number;
    label: string;
  } | null>(null);
  const [chosenMode, setChosenMode] = useState<'practice' | 'mock'>('practice');
  const [customMinutes, setCustomMinutes] = useState<number>(20);
  const [shuffleQuestions, setShuffleQuestions] = useState<boolean>(false);

  const resolvedTests = useMemo<ResolvedFullTest[]>(() => {
    return fullTests.map((ft) => {
      const reading = readingExams.find((e) => e.id === ft.readingId);
      const listening = listeningExams.find((e) => e.id === ft.listeningId);
      const writing = writingExams.find((e) => e.id === ft.writingId);
      const speaking = resolveFullTestSpeaking(ft, speakingExams);

      const writingTypes: string[] = writing
        ? (Array.from(
            new Set(
              [
                writing.taskType,
                writing.category,
                ...writing.tasks.map((t) => t.category)
              ].filter(Boolean)
            )
          ) as string[])
        : [];

      const speakingTypes = speaking
        ? Array.from(new Set([speaking.partLabel, speaking.tag]))
        : [];

      return {
        fullTest: ft,
        reading,
        listening,
        writing,
        speaking,
        typesBySkill: {
          reading: reading?.questionTypes || [],
          listening: listening?.questionTypes || [],
          writing: writingTypes,
          speaking: speakingTypes
        },
        sourcesBySkill: {
          reading: normalizeSource(reading?.source),
          listening: normalizeSource(listening?.source),
          writing: normalizeSource(writing?.source),
          speaking: normalizeSource(speaking?.source)
        }
      };
    });
  }, [fullTests, readingExams, listeningExams, writingExams, speakingExams]);

  const availableSourcesBySkill = useMemo<Record<SkillType, string[]>>(() => {
    const uniq = (arr: string[]) => Array.from(new Set(arr)).sort((a, b) => a.localeCompare(b));
    return {
      reading: uniq(readingExams.map((e) => normalizeSource(e.source))),
      listening: uniq(listeningExams.map((e) => normalizeSource(e.source))),
      writing: uniq(writingExams.map((e) => normalizeSource(e.source))),
      speaking: uniq(speakingExams.map((e) => normalizeSource(e.source)))
    };
  }, [readingExams, listeningExams, writingExams, speakingExams]);

  const hasActiveFilters = useMemo(() => {
    const hasTypes = Object.values(selectedTypes).some((arr) => arr.length > 0);
    const hasSources = Object.values(selectedSources).some((arr) => arr.length > 0);
    return hasTypes || hasSources || searchQuery.trim().length > 0;
  }, [selectedTypes, selectedSources, searchQuery]);

  const clearAllFilters = () => {
    setSelectedTypes({ listening: [], speaking: [], writing: [], reading: [] });
    setSelectedSources({ listening: [], speaking: [], writing: [], reading: [] });
    setSearchQuery('');
  };

  const toggleTypeFilter = (skill: SkillType, value: string) => {
    setSelectedTypes((prev) => {
      const curr = prev[skill];
      const next = curr.includes(value) ? curr.filter((v) => v !== value) : [...curr, value];
      return { ...prev, [skill]: next };
    });
  };

  const toggleSourceFilter = (skill: SkillType, value: string) => {
    setSelectedSources((prev) => {
      const curr = prev[skill];
      const next = curr.includes(value) ? curr.filter((v) => v !== value) : [...curr, value];
      return { ...prev, [skill]: next };
    });
  };

  const filteredTests = useMemo(() => {
    return resolvedTests.filter((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = item.fullTest.title.toLowerCase().includes(q);
        const matchLinked =
          item.reading?.title.toLowerCase().includes(q) ||
          item.listening?.title.toLowerCase().includes(q) ||
          item.writing?.title.toLowerCase().includes(q) ||
          item.speaking?.title.toLowerCase().includes(q);
        if (!matchTitle && !matchLinked) return false;
      }

      for (const s of ['listening', 'speaking', 'writing', 'reading'] as SkillType[]) {
        if (selectedTypes[s].length > 0) {
          const normalizedExamTypes = item.typesBySkill[s].map((t) =>
            t === 'True / False / Not Given'
              ? 'True - False - Not Given'
              : t === 'Multiple Choice'
                ? 'Multiple Choice (One Answer)'
                : t
          );
          const hasAny = selectedTypes[s].some((t) => normalizedExamTypes.includes(t));
          if (!hasAny) return false;
        }
        if (selectedSources[s].length > 0) {
          if (!selectedSources[s].includes(item.sourcesBySkill[s])) return false;
        }
      }
      return true;
    });
  }, [resolvedTests, searchQuery, selectedTypes, selectedSources]);

  const toggleCardExpand = (id: string) => {
    setExpandedCards((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openStartModal = (item: ResolvedFullTest) => {
    setCustomRandomFullTest(null);
    setModalFullTest(item);
    setSkillOrder(DEFAULT_ORDER);
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  const pickRandom = <T,>(arr: T[]): T | undefined =>
    arr.length > 0 ? arr[Math.floor(Math.random() * arr.length)] : undefined;

  const handleOpenRandomExisting = () => {
    const completePool = filteredTests.filter(
      (item) => item.reading && item.listening && item.writing && item.speaking
    );
    const fallbackPool = resolvedTests.filter(
      (item) => item.reading && item.listening && item.writing && item.speaking
    );
    const chosen = pickRandom(completePool.length > 0 ? completePool : fallbackPool);
    if (chosen) {
      openStartModal(chosen);
    }
  };

  const handleOpenRandomComposed = () => {
    const usedReadingIds = new Set(fullTests.map((ft) => ft.readingId));
    const usedListeningIds = new Set(fullTests.map((ft) => ft.listeningId));
    const usedWritingIds = new Set(fullTests.map((ft) => ft.writingId));
    const usedSpeakingIds = new Set(
      fullTests.flatMap((ft) =>
        [ft.speakingId, ...(ft.speakingPart1Ids || []), ft.speakingPart2Id, ft.speakingPart3Id].filter(
          (id): id is string => Boolean(id)
        )
      )
    );

    const rPool = readingExams.filter((e) => e.parts.length >= 3);
    const lPool = listeningExams.filter((e) => e.parts.length >= 4);
    const wPool = writingExams.filter((e) => e.tasks.length >= 2);

    const unusedR = rPool.filter((e) => !usedReadingIds.has(e.id));
    const unusedL = lPool.filter((e) => !usedListeningIds.has(e.id));
    const unusedW = wPool.filter((e) => !usedWritingIds.has(e.id));

    const reading = pickRandom(unusedR.length > 0 ? unusedR : rPool.length > 0 ? rPool : readingExams);
    const listening = pickRandom(unusedL.length > 0 ? unusedL : lPool.length > 0 ? lPool : listeningExams);
    const writing = pickRandom(unusedW.length > 0 ? unusedW : wPool.length > 0 ? wPool : writingExams);

    const p1PoolAll = speakingExams.filter((e) => e.partLabel === 'Part 1');
    const p2PoolAll = speakingExams.filter((e) => e.partLabel === 'Part 2');
    const p3PoolAll = speakingExams.filter((e) => e.partLabel === 'Part 3');
    const fullSpPoolAll = speakingExams.filter((e) => e.partLabel === 'Full 3 Parts');

    const unusedP1 = p1PoolAll.filter((e) => !usedSpeakingIds.has(e.id));
    const unusedP2 = p2PoolAll.filter((e) => !usedSpeakingIds.has(e.id));
    const unusedP3 = p3PoolAll.filter((e) => !usedSpeakingIds.has(e.id));
    const unusedFullSp = fullSpPoolAll.filter((e) => !usedSpeakingIds.has(e.id));

    const p1Source = unusedP1.length >= 3 ? unusedP1 : p1PoolAll;
    const p2Source = unusedP2.length >= 1 ? unusedP2 : p2PoolAll;
    const p3Source = unusedP3.length >= 1 ? unusedP3 : p3PoolAll;
    const fullSpSource = unusedFullSp.length > 0 ? unusedFullSp : fullSpPoolAll;

    let speakingPart1Ids: string[] | undefined;
    let speakingPart2Id: string | undefined;
    let speakingPart3Id: string | undefined;
    let speakingId = fullSpSource[0]?.id || speakingExams[0]?.id || '';

    if (p1Source.length >= 3 && p2Source.length >= 1 && p3Source.length >= 1) {
      const shuffledP1 = [...p1Source].sort(() => Math.random() - 0.5).slice(0, 3);
      speakingPart1Ids = shuffledP1.map((e) => e.id);
      const { p2, p3 } = pickPairedSpeakingP2P3(p2Source, p3Source);
      speakingPart2Id = p2?.id;
      speakingPart3Id = p3?.id;
    } else if (fullSpSource.length > 0) {
      speakingId = pickRandom(fullSpSource)!.id;
    }

    if (!reading || !listening || !writing || !speakingId) return;

    const adhoc: FullTestExam = {
      id: `full-random-${Date.now()}`,
      title: 'Full Test Ngẫu Nhiên (L · R · W · S)',
      readingId: reading.id,
      listeningId: listening.id,
      writingId: writing.id,
      speakingId,
      speakingPart1Ids,
      speakingPart2Id,
      speakingPart3Id,
      source: 'Ghép ngẫu nhiên từ kho đề',
      tag: 'Full 4 Kĩ năng Ngẫu nhiên',
      attemptsCount: 0
    };

    const speaking = resolveFullTestSpeaking(adhoc, speakingExams);
    if (!speaking) return;

    setCustomRandomFullTest(adhoc);
    setModalFullTest({
      fullTest: adhoc,
      reading,
      listening,
      writing,
      speaking,
      typesBySkill: {
        reading: reading.questionTypes,
        listening: listening.questionTypes,
        writing: Array.from(new Set([writing.taskType, writing.category, ...writing.tasks.map((t) => t.category)].filter(Boolean) as string[])),
        speaking: Array.from(new Set([speaking.partLabel, speaking.tag]))
      },
      sourcesBySkill: {
        reading: normalizeSource(reading.source),
        listening: normalizeSource(listening.source),
        writing: normalizeSource(writing.source),
        speaking: normalizeSource(speaking.source)
      }
    });
    setSkillOrder(DEFAULT_ORDER);
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  const handleDragStart = (idx: number) => {
    setDraggedIdx(idx);
  };

  const handleDragEnter = (idx: number) => {
    if (draggedIdx === null || draggedIdx === idx) return;
    setDragOverIdx(idx);
    setSkillOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(draggedIdx, 1);
      next.splice(idx, 0, moved);
      return next;
    });
    setDraggedIdx(idx);
  };

  const handleDragEnd = () => {
    setDraggedIdx(null);
    setDragOverIdx(null);
  };

  const handleConfirmStartFullTest = () => {
    if (!modalFullTest) return;
    const started = onStartFullTest(
      modalFullTest.fullTest.id,
      skillOrder,
      customRandomFullTest || undefined
    );
    if (started === false) return;
    requestExamFullscreen();
    setModalFullTest(null);
    setCustomRandomFullTest(null);
  };

  const openSingleSkillModal = (item: ResolvedFullTest, skill: SkillType) => {
    const exam =
      skill === 'reading'
        ? item.reading
        : skill === 'listening'
          ? item.listening
          : skill === 'writing'
            ? item.writing
            : item.speaking;
    if (!exam) return;
    const labelMap: Record<SkillType, string> = {
      reading: (exam as ReadingExam).passageLabel || 'Reading',
      listening: (exam as ListeningExam).partLabel || 'Listening',
      writing: (exam as WritingExam).taskLabel || 'Writing',
      speaking: (exam as SpeakingExam).partLabel || 'Speaking'
    };
    setSelectedSingleExam({
      skill,
      id: exam.id,
      title: exam.title,
      defaultMinutes: exam.defaultMinutes,
      label: labelMap[skill]
    });
    setChosenMode('practice');
    setCustomMinutes(exam.defaultMinutes);
    setShuffleQuestions(false);
  };

  const handleConfirmStartSingle = () => {
    if (!selectedSingleExam) return;
    const config: CBTConfig =
      chosenMode === 'mock'
        ? {
            mode: 'mock',
            durationMinutes: selectedSingleExam.defaultMinutes,
            showHints: false,
            shuffleQuestions: false
          }
        : {
            mode: 'practice',
            durationMinutes: customMinutes,
            showHints: false,
            shuffleQuestions
          };
    const started = onStartExam(selectedSingleExam.skill, selectedSingleExam.id, config);
    if (started === false) return;
    requestExamFullscreen();
    setSelectedSingleExam(null);
  };

  const getExamForSkill = (item: ResolvedFullTest, skill: SkillType) => {
    if (skill === 'reading') return item.reading;
    if (skill === 'listening') return item.listening;
    if (skill === 'writing') return item.writing;
    return item.speaking;
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl border border-[#DC2626]/20 bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h1 className="text-[24px] leading-[1.2] font-medium text-[#1F1B16]">
              Luyện thi IELTS Full Test
            </h1>
            <p className="text-[14px] text-[#5E554A] mt-0.5">
              Tổng hợp trọn gói 4 kĩ năng LRWS theo chế độ Thi thử CBT · Nghỉ 10 phút giữa các kĩ năng.
            </p>
          </div>
        </div>

        {/* Random + Search */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            type="button"
            onClick={handleOpenRandomExisting}
            className="h-9 px-3.5 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[12px] font-medium text-[#1F1B16] inline-flex items-center gap-1.5 transition-colors shrink-0"
            title="Chọn ngẫu nhiên 1 bộ Full Test có sẵn"
          >
            <Shuffle className="w-3.5 h-3.5 text-[#DC2626]" strokeWidth={1.5} />
            Chọn ngẫu nhiên
          </button>
          <button
            type="button"
            onClick={handleOpenRandomComposed}
            className="h-9 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[12px] font-medium inline-flex items-center gap-1.5 transition-colors shrink-0"
            title="Tự động ghép ngẫu nhiên 4 kĩ năng (L/R/W/S) thành 1 bài Full Test mới"
          >
            <Shuffle className="w-3.5 h-3.5" strokeWidth={1.5} />
            Ghép ngẫu nhiên 4 kĩ năng
          </button>
          <div className="relative flex-1 md:w-64">
            <Search
              className="w-4 h-4 text-[#7B7266] absolute left-3 top-1/2 -translate-y-1/2"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm đề Full Test"
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#FDFBF7] border border-[#1F1B16]/[0.12] text-[13px] text-[#1F1B16] placeholder:text-[#7B7266] focus:outline-none focus:ring-2 focus:ring-[#DC2626]"
            />
          </div>
        </div>
      </div>

      {/* Main Grid: Left Filter + Right Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Filter Sidebar */}
        <div className="lg:col-span-3 rounded-2xl bg-[#FDFBF7] p-5 border border-[#1F1B16]/[0.08] shadow-card space-y-5">
          <div className="flex items-center justify-between">
            <span className="font-medium text-[14px] text-[#1F1B16] flex items-center gap-2">
              <Filter className="w-4 h-4 text-[#7B7266]" strokeWidth={1.5} />
              Bộ lọc
            </span>
            {hasActiveFilters && (
              <button
                onClick={clearAllFilters}
                className="text-[12px] font-medium text-[#DC2626] hover:underline"
              >
                Xóa lọc
              </button>
            )}
          </div>

          {/* Các loại câu hỏi (L | S | W | R) */}
          <div className="space-y-2.5">
            <div className="text-[12px] font-medium text-[#5E554A]">Các loại câu hỏi</div>
            <div className="grid grid-cols-4 gap-1 bg-[#EFE9DF] p-1 rounded-lg border border-[#1F1B16]/[0.06]">
              {SKILL_TABS.map((t) => {
                const active = activeTypeSkill === t.id;
                const count = selectedTypes[t.id].length;
                const p = SKILL_PALETTE[t.id];
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveTypeSkill(t.id)}
                    className={`relative py-1.5 rounded-md text-[12px] font-medium transition-colors duration-150 ${
                      active
                        ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                        : 'text-[#5E554A] hover:text-[#1F1B16]'
                    }`}
                  >
                    {t.short}
                    {count > 0 && (
                      <span
                        className="ml-1 inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] text-white font-mono"
                        style={{ backgroundColor: p.ink }}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="max-h-44 overflow-y-auto pr-1 space-y-1">
              {QUESTION_TYPES_BY_SKILL[activeTypeSkill].map((qt) => {
                const checked = selectedTypes[activeTypeSkill].includes(qt);
                return (
                  <label
                    key={qt}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#EFE9DF] text-[#1F1B16] font-medium'
                        : 'text-[#5E554A] hover:bg-[#EFE9DF]/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleTypeFilter(activeTypeSkill, qt)}
                      className="rounded border-[#1F1B16]/25 text-[#DC2626] focus:ring-[#DC2626]"
                    />
                    <span className="truncate">{qt}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Nguồn đề (L | S | W | R - chọn nhiều) */}
          <div className="space-y-2.5 pt-3 border-t border-[#1F1B16]/[0.06]">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#5E554A]">Nguồn đề</span>
              <span className="text-[11px] text-[#7B7266]">Chọn nhiều</span>
            </div>
            <div className="grid grid-cols-4 gap-1 bg-[#EFE9DF] p-1 rounded-lg border border-[#1F1B16]/[0.06]">
              {SKILL_TABS.map((t) => {
                const active = activeSourceSkill === t.id;
                const count = selectedSources[t.id].length;
                const p = SKILL_PALETTE[t.id];
                return (
                  <button
                    key={t.id}
                    onClick={() => setActiveSourceSkill(t.id)}
                    className={`relative py-1.5 rounded-md text-[12px] font-medium transition-colors duration-150 ${
                      active
                        ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                        : 'text-[#5E554A] hover:text-[#1F1B16]'
                    }`}
                  >
                    {t.short}
                    {count > 0 && (
                      <span
                        className="ml-1 inline-flex items-center justify-center w-4 h-4 rounded-full text-[10px] text-white font-mono"
                        style={{ backgroundColor: p.ink }}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="max-h-36 overflow-y-auto pr-1 space-y-1">
              {availableSourcesBySkill[activeSourceSkill].map((src) => {
                const checked = selectedSources[activeSourceSkill].includes(src);
                return (
                  <label
                    key={src}
                    className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[12px] cursor-pointer transition-colors ${
                      checked
                        ? 'bg-[#EFE9DF] text-[#1F1B16] font-medium'
                        : 'text-[#5E554A] hover:bg-[#EFE9DF]/50'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSourceFilter(activeSourceSkill, src)}
                      className="rounded border-[#1F1B16]/25 text-[#DC2626] focus:ring-[#DC2626]"
                    />
                    <span className="truncate">{src}</span>
                  </label>
                );
              })}
              {availableSourcesBySkill[activeSourceSkill].length === 0 && (
                <div className="text-[12px] text-[#7B7266] px-2 py-1">Chưa có nguồn đề.</div>
              )}
            </div>
          </div>
        </div>

        {/* Full Test Cards Grid */}
        <div className="lg:col-span-9">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredTests.map((item) => {
              const { fullTest } = item;
              const isExpanded = Boolean(expandedCards[fullTest.id]);
              const isComplete = Boolean(item.reading && item.listening && item.writing && item.speaking);

              return (
                <div
                  key={fullTest.id}
                  style={{ borderTopColor: '#DC2626' }}
                  className="rounded-2xl bg-[#F6EAE0] border border-[#1F1B16]/[0.10] border-t-2 shadow-card p-5 flex flex-col justify-between gap-4 hover:bg-[#F2E0D2] transition-colors duration-150"
                >
                  <div>
                    {/* Top Badges */}
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded text-[12px] font-mono font-medium bg-[#FEF2F2] text-[#991B1B] border border-[#DC2626]/20">
                          Full 4 Kĩ năng
                        </span>
                        <span className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#EFE9DF] text-[#5E554A]">
                          Thi thử CBT
                        </span>
                      </div>
                      <span className="text-[12px] font-mono tabular-nums text-[#7B7266] inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" strokeWidth={1.5} />
                        {fullTest.attemptsCount.toLocaleString()}
                      </span>
                    </div>

                    {/* Title + Dropdown Toggle ("Xem các dạng bài có trong đề") */}
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <h2 className="font-medium text-[#1F1B16] text-[15px] leading-snug">
                        {fullTest.title}
                      </h2>
                      <button
                        type="button"
                        onClick={() => toggleCardExpand(fullTest.id)}
                        title="Xem các dạng bài có trong đề"
                        className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-[#5E554A] hover:text-[#1F1B16] hover:bg-[#EFE9DF] transition-colors"
                      >
                        <span>Dạng bài</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" strokeWidth={1.5} />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" strokeWidth={1.5} />
                        )}
                      </button>
                    </div>

                    {fullTest.source && (
                      <div className="text-[12px] text-[#7B7266] mb-4">{fullTest.source}</div>
                    )}

                    {/* 4 Circular Interactive Skill Icon Buttons (L / R / W / S) */}
                    <div className="flex items-center gap-3">
                      {(
                        [
                          { id: 'listening' as const, label: 'Listening', exam: item.listening, icon: Headphones },
                          { id: 'reading' as const, label: 'Reading', exam: item.reading, icon: BookOpen },
                          { id: 'writing' as const, label: 'Writing', exam: item.writing, icon: PenTool },
                          { id: 'speaking' as const, label: 'Speaking', exam: item.speaking, icon: Mic }
                        ]
                      ).map((sk) => {
                        const SIcon = sk.icon;
                        const p = SKILL_PALETTE[sk.id];
                        return (
                          <button
                            key={sk.id}
                            type="button"
                            disabled={!sk.exam}
                            onClick={() => openSingleSkillModal(item, sk.id)}
                            title={
                              sk.exam
                                ? `Mở bài lẻ ${sk.label}: ${sk.exam.title}`
                                : `Chưa có bài ${sk.label}`
                            }
                            style={{
                              backgroundColor: p.softBg,
                              color: p.ink,
                              borderColor: p.softBorder
                            }}
                            className="w-10 h-10 rounded-full border flex items-center justify-center transition-transform duration-150 hover:scale-110 active:scale-95 disabled:opacity-40"
                          >
                            <SIcon className="w-4 h-4" strokeWidth={1.75} />
                          </button>
                        );
                      })}
                    </div>

                    {/* Expandable Details: Xem các dạng bài có trong đề */}
                    {isExpanded && (
                      <div className="mt-4 pt-3 border-t border-[#1F1B16]/[0.08] space-y-2.5 text-[12px]">
                        {(
                          [
                            { id: 'listening' as const, name: 'Listening', exam: item.listening },
                            { id: 'reading' as const, name: 'Reading', exam: item.reading },
                            { id: 'writing' as const, name: 'Writing', exam: item.writing },
                            { id: 'speaking' as const, name: 'Speaking', exam: item.speaking }
                          ]
                        ).map((sk) => {
                          const p = SKILL_PALETTE[sk.id];
                          const types = item.typesBySkill[sk.id];
                          return (
                            <div key={sk.id} className="rounded-lg bg-[#F7F4EE] p-2.5 border border-[#1F1B16]/[0.06]">
                              <div className="font-medium mb-1" style={{ color: p.textOnSoft }}>
                                {sk.name}: {sk.exam?.title || 'Chưa gắn đề'}
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {types.map((t) => (
                                  <span
                                    key={t}
                                    className="px-1.5 py-0.5 rounded bg-[#FDFBF7] border border-[#1F1B16]/[0.08] text-[11px] text-[#5E554A]"
                                  >
                                    {t}
                                  </span>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Card Footer */}
                  <div className="flex items-center justify-between pt-3 border-t border-[#1F1B16]/[0.06]">
                    <span className="text-[12px] text-[#7B7266]">
                      Nhấn biểu tượng tròn để làm lẻ
                    </span>
                    <button
                      disabled={!isComplete}
                      onClick={() => openStartModal(item)}
                      className="h-8 inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] disabled:opacity-50 text-white text-[12px] font-medium transition-colors duration-150"
                    >
                      Làm full <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                </div>
              );
            })}

            {filteredTests.length === 0 && (
              <div className="col-span-full rounded-2xl bg-[#FDFBF7] p-10 text-center text-[14px] text-[#7B7266] border border-[#1F1B16]/[0.08]">
                Không tìm thấy đề Full Test phù hợp với bộ lọc hiện tại.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Pre-Start Full Test Modal: Animated Drag-and-Drop Skill Order */}
      {modalFullTest &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-[#1F1B16]/50 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-lg rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.12] shadow-xl p-6 space-y-5 my-auto">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-[#FEF2F2] text-[#991B1B] border border-[#DC2626]/20 text-[11px] font-medium mb-2">
                    <ShieldCheck className="w-3.5 h-3.5" strokeWidth={1.5} />
                    Chế độ Thi thử CBT · Full 4 Kĩ năng
                  </div>
                  <h3 className="text-[18px] font-medium text-[#1F1B16] leading-snug">
                    {modalFullTest.fullTest.title}
                  </h3>
                  <p className="text-[12px] text-[#5E554A] mt-1">
                    Nghỉ giải lao 10 phút giữa mỗi kĩ năng · Kết quả tổng hợp sẽ trả ở cuối bài thi.
                  </p>
                </div>
                <button
                  onClick={() => setModalFullTest(null)}
                  className="p-1.5 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#1F1B16]"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>

              {/* Drag-and-Drop Reorderable Order */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-[13px] font-medium text-[#1F1B16]">
                    Kéo thả để tùy chỉnh thứ tự kĩ năng
                  </span>
                  <button
                    type="button"
                    onClick={() => setSkillOrder(DEFAULT_ORDER)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5E554A] hover:text-[#1F1B16]"
                  >
                    <RotateCcw className="w-3 h-3" strokeWidth={1.5} /> Mặc định (L→R→W→S)
                  </button>
                </div>

                <div className="space-y-2">
                  {skillOrder.map((skill, idx) => {
                    const tab = SKILL_TABS.find((t) => t.id === skill)!;
                    const Icon = tab.icon;
                    const p = SKILL_PALETTE[skill];
                    const linked = getExamForSkill(modalFullTest, skill);
                    const isDragging = draggedIdx === idx;
                    const isOver = dragOverIdx === idx && draggedIdx !== idx;

                    return (
                      <React.Fragment key={skill}>
                        <div
                          draggable
                          onDragStart={() => handleDragStart(idx)}
                          onDragEnter={() => handleDragEnter(idx)}
                          onDragOver={(e) => e.preventDefault()}
                          onDragEnd={handleDragEnd}
                          className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-grab active:cursor-grabbing select-none transition-[transform,opacity,box-shadow,background-color,border-color] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isDragging
                              ? 'scale-[0.98] opacity-65 bg-[#EFE9DF] border-[#DC2626]/40 shadow-md'
                              : isOver
                                ? 'scale-[1.01] bg-[#FEF2F2]/60 border-[#DC2626]/50 ring-2 ring-[#DC2626]/20'
                                : 'bg-[#F7F4EE] border-[#1F1B16]/[0.08] hover:border-[#1F1B16]/20'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <GripVertical className="w-4 h-4 text-[#7B7266] shrink-0" strokeWidth={1.5} />
                            <span className="w-6 h-6 rounded-full bg-[#FDFBF7] border border-[#1F1B16]/[0.12] flex items-center justify-center text-[12px] font-mono font-medium text-[#1F1B16] shrink-0">
                              {idx + 1}
                            </span>
                            <span
                              className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                              style={{ backgroundColor: p.softBg, color: p.ink }}
                            >
                              <Icon className="w-4 h-4" strokeWidth={1.5} />
                            </span>
                            <div className="min-w-0">
                              <div className="text-[13px] font-medium text-[#1F1B16]">
                                {tab.label}
                              </div>
                              <div className="text-[11px] text-[#5E554A] truncate">
                                {linked?.title}
                              </div>
                            </div>
                          </div>
                        </div>

                        {idx < skillOrder.length - 1 && (
                          <div className="flex items-center justify-center gap-1.5 text-[11px] text-[#7B7266]">
                            <Coffee className="w-3 h-3" strokeWidth={1.5} />
                            <span>Nghỉ giải lao 10 phút</span>
                          </div>
                        )}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#1F1B16]/[0.08]">
                <button
                  type="button"
                  onClick={() => setModalFullTest(null)}
                  className="h-9 px-4 rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] hover:bg-[#EFE9DF] text-[13px] font-medium text-[#5E554A]"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleConfirmStartFullTest}
                  className="h-9 px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
                >
                  Bắt đầu thi Full Test <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Single Skill Mode Modal (when clicking L/R/W/S circular icon) */}
      {selectedSingleExam &&
        createPortal(
          <div className="fixed inset-0 z-50 bg-[#1F1B16]/40 backdrop-blur-[2px] flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-lg rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.12] shadow-lg overflow-hidden my-auto max-h-[90vh] flex flex-col">
              <div className="px-6 py-4 border-b border-[#1F1B16]/[0.08] flex items-center justify-between shrink-0">
                <div className="min-w-0 pr-3">
                  <div className="text-[11px] font-mono font-medium text-[#7B7266] truncate">
                    Phòng thi CBT · {selectedSingleExam.label}
                  </div>
                  <h3 className="text-[16px] font-medium text-[#1F1B16] truncate mt-0.5">
                    {selectedSingleExam.title}
                  </h3>
                </div>
                <button
                  onClick={() => setSelectedSingleExam(null)}
                  className="p-1.5 rounded-lg text-[#7B7266] hover:text-[#1F1B16] hover:bg-[#EFE9DF] shrink-0"
                  aria-label="Đóng"
                >
                  <X className="w-4 h-4" strokeWidth={1.5} />
                </button>
              </div>

              <div className="p-6 space-y-5 overflow-y-auto">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setChosenMode('practice')}
                    className={`text-left p-4 rounded-xl border transition-colors ${
                      chosenMode === 'practice'
                        ? 'border-[#5B21B6] bg-[#EEF2FF]/60'
                        : 'border-[#1F1B16]/[0.08] bg-[#F7F4EE] hover:border-[#1F1B16]/20'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 rounded-lg bg-[#FDFBF7] border border-[#1F1B16]/[0.08] text-[#5B21B6] flex items-center justify-center">
                        <Sliders className="w-4 h-4" strokeWidth={1.5} />
                      </div>
                      {chosenMode === 'practice' && (
                        <CheckCircle2 className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="font-medium text-[14px] text-[#1F1B16]">Chế độ Luyện tập</div>
                    <p className="text-[12px] text-[#5E554A] mt-1 leading-relaxed">
                      Tùy chỉnh thời gian, bật xáo trộn câu hỏi và lưu bài làm dở linh hoạt.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setChosenMode('mock')}
                    className={`text-left p-4 rounded-xl border transition-colors ${
                      chosenMode === 'mock'
                        ? 'border-[#B45309] bg-[#FEF3C7]/40'
                        : 'border-[#1F1B16]/[0.08] bg-[#F7F4EE] hover:border-[#1F1B16]/20'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="w-8 h-8 rounded-lg bg-[#FDFBF7] border border-[#1F1B16]/[0.08] text-[#B45309] flex items-center justify-center">
                        <ShieldCheck className="w-4 h-4" strokeWidth={1.5} />
                      </div>
                      {chosenMode === 'mock' && (
                        <CheckCircle2 className="w-4 h-4 text-[#B45309]" strokeWidth={1.5} />
                      )}
                    </div>
                    <div className="font-medium text-[14px] text-[#1F1B16]">Chế độ Thi thử</div>
                    <p className="text-[12px] text-[#5E554A] mt-1 leading-relaxed">
                      Chuẩn thời gian thật ({selectedSingleExam.defaultMinutes} phút), giám sát rời màn hình.
                    </p>
                  </button>
                </div>

                {chosenMode === 'practice' ? (
                  <div className="rounded-xl bg-[#F7F4EE] p-4 border border-[#1F1B16]/[0.08] space-y-4">
                    <div>
                      <div className="text-[12px] font-medium text-[#1F1B16] mb-2">
                        Tùy chỉnh thời gian làm bài
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {[0, 15, 20, 30, 40, 60].map((m) => (
                          <button
                            key={m}
                            type="button"
                            onClick={() => setCustomMinutes(m)}
                            className={`px-3 py-1.5 rounded-lg text-[12px] font-mono font-medium border transition-colors ${
                              customMinutes === m
                                ? 'bg-[#5B21B6] text-white border-[#5B21B6]'
                                : 'bg-[#FDFBF7] text-[#5E554A] border-[#1F1B16]/[0.1] hover:border-[#5B21B6]/50'
                            }`}
                          >
                            {m === 0 ? 'Không giới hạn' : `${m} phút`}
                          </button>
                        ))}
                      </div>
                    </div>

                    {selectedSingleExam.skill === 'reading' && (
                      <label className="flex items-center justify-between cursor-pointer pt-3 border-t border-[#1F1B16]/[0.08]">
                        <div>
                          <div className="text-[13px] font-medium text-[#1F1B16]">
                            Xáo trộn thứ tự câu hỏi
                          </div>
                          <div className="text-[12px] text-[#7B7266]">
                            Đảo ngẫu nhiên câu hỏi trong cùng nhóm dạng bài.
                          </div>
                        </div>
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
                  <div className="rounded-xl bg-[#FEF3C7]/45 border border-[#B45309]/25 p-4 flex items-start gap-3">
                    <AlertTriangle className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" strokeWidth={1.5} />
                    <div className="text-[12px] text-[#78350F] leading-relaxed">
                      <span className="font-medium block mb-0.5">Quy định phòng thi thật:</span>
                      Hệ thống sẽ bật toàn màn hình và khóa tua âm thanh (với Listening). Rời khỏi màn hình thi quá 2 lần sẽ tự động nộp bài.
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-end gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedSingleExam(null)}
                    className="h-9 px-4 rounded-lg text-[13px] font-medium text-[#5E554A] hover:bg-[#EFE9DF]"
                  >
                    Hủy
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmStartSingle}
                    style={{ backgroundColor: SKILL_PALETTE[selectedSingleExam.skill].ink }}
                    className="h-9 px-5 rounded-lg hover:opacity-90 text-white text-[13px] font-medium inline-flex items-center gap-1.5"
                  >
                    Bắt đầu làm bài <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
