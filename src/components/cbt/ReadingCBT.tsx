import { buildQuestionNumbers, formatQuestionNumber, formatGroupTitle, stripLeadingQuestionNumber } from '../../utils/ieltsQuestionNumbers';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Clock,
  Send,
  Eraser,
  Flag,
  CheckCircle2,
  XCircle,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Award,
  Maximize2,
  Minimize2,
  ShieldAlert,
  X
} from 'lucide-react';
import { ReadingExam, CBTConfig, InProgressAttempt, ScoreRecord, FullTestStepMeta } from '../../types';
import { useApp } from '../../context/AppContext';
import { SelectionHighlighter, clearAllHighlights } from './SelectionHighlighter';
import { VocabularySelectionSaver } from './VocabularySelectionSaver';
import { useExamProctoring, exitExamFullscreen } from '../../hooks/useExamProctoring';
import { ProctoringWarningModal } from './ProctoringWarningModal';
import { EarlySubmitConfirmModal } from './EarlySubmitConfirmModal';
import { TimeWarningBanner } from './TimeWarningBanner';
import { DraggableLegendBank, QuestionDropSlot, isDragDropGroupType } from './MatchingDropZone';
import { estimateIeltsSkillBand, isIeltsTextAnswerMatch } from '../../utils/ieltsScoring';

interface ReadingCBTProps {
  exam: ReadingExam;
  config: CBTConfig;
  initialDraft?: InProgressAttempt;
  reviewRecord?: ScoreRecord;
  fullTestMeta?: FullTestStepMeta;
  onExit: () => void;
}

export const ReadingCBT: React.FC<ReadingCBTProps> = ({
  exam: rawExam,
  config,
  initialDraft,
  reviewRecord,
  fullTestMeta,
  onExit
}) => {
  const exam = useMemo(() => {
    if (!config.shuffleQuestions) return rawExam;
    let qNum = 1;
    return {
      ...rawExam,
      parts: rawExam.parts.map((part) => ({
        ...part,
        questionGroups: part.questionGroups.map((group) => {
          const shuffled = [...group.questions];
          for (let i = shuffled.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
          }
          return {
            ...group,
            questions: shuffled.map((q) => ({ ...q, id: qNum++ }))
          };
        })
      }))
    };
  }, [rawExam, config.shuffleQuestions]);
  const questionNumbers = useMemo(() => buildQuestionNumbers(exam.parts), [exam]);
  const {
    addScoreRecord,
    saveInProgressAttempt,
    removeInProgressAttempt,
    savedVocabCards,
    addSavedVocabCard
  } = useApp();
  const draftId = `reading:${rawExam.id}`;
  const [activePartIdx, setActivePartIdx] = useState(initialDraft?.activePartIdx || 0);
  const [answers, setAnswers] = useState<Record<number, string>>(() =>
    reviewRecord?.details?.questionItems
      ? Object.fromEntries(reviewRecord.details.questionItems.map((item) => [item.questionId, item.userAnswer]))
      : initialDraft?.answers || {}
  );
  const [flagged, setFlagged] = useState<number[]>([]);
  const [submitted, setSubmitted] = useState(Boolean(reviewRecord));
  const submittedRef = useRef(Boolean(reviewRecord));
  const [confirmEarlySubmit, setConfirmEarlySubmit] = useState(false);
  const [autoSubmitNotice, setAutoSubmitNotice] = useState('');
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);
  const [dragSelectedKey, setDragSelectedKey] = useState<string | null>(null);
  const [fontSize, setFontSize] = useState(15);
  const [splitPercent, setSplitPercent] = useState(50);
  const [isDragging, setIsDragging] = useState(false);
  const [isDesktop, setIsDesktop] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const workspaceRef = useRef<HTMLDivElement>(null);
  const passageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onResize = () => setIsDesktop(window.innerWidth >= 1024);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Timer
  const [secondsLeft, setSecondsLeft] = useState(
    initialDraft
      ? initialDraft.secondsLeft
      : config.durationMinutes > 0
      ? config.durationMinutes * 60
      : 0
  );

  useEffect(() => {
    if (submitted || config.durationMinutes === 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [submitted, config.durationMinutes]);

  // Split drag handler
  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: MouseEvent) => {
      const pct = (e.clientX / window.innerWidth) * 100;
      setSplitPercent(Math.min(70, Math.max(30, pct)));
    };
    const onUp = () => setIsDragging(false);
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isDragging]);

  const allQuestions = useMemo(
    () => exam.parts.flatMap((p) => p.questionGroups.flatMap((g) => g.questions)),
    [exam]
  );

  const getQuestionScore = (qId: number, expected: string, maxSelect?: number, qType?: string) => {
    const userRaw = (answers[qId] || '').trim().toLowerCase();
    const expRaw = expected.trim().toLowerCase();
    const isMultiAnswer =
      qType === 'Multiple Choice (Many Answers)' ||
      qType === 'Multiple Choice (Two Answers)' ||
      (maxSelect !== undefined && maxSelect > 1);
    if (isMultiAnswer && expRaw.includes(',')) {
      const expectedAnswers = [...new Set(expRaw.split(',').map((x) => x.trim()).filter(Boolean))];
      const selectedAnswers = [...new Set(userRaw.split(',').map((x) => x.trim()).filter(Boolean))];
      const correctSelections = selectedAnswers.filter((answer) => expectedAnswers.includes(answer)).length;
      const possible = Math.max(maxSelect || expectedAnswers.length, expectedAnswers.length);
      return {
        earned: selectedAnswers.length > possible ? 0 : correctSelections,
        possible,
        fullyCorrect: correctSelections === expectedAnswers.length && selectedAnswers.length === expectedAnswers.length
      };
    }
    const fullyCorrect = isIeltsTextAnswerMatch(userRaw, expRaw);
    return { earned: fullyCorrect ? 1 : 0, possible: 1, fullyCorrect };
  };

  const isCorrect = (qId: number, expected: string, maxSelect?: number, qType?: string) =>
    getQuestionScore(qId, expected, maxSelect, qType).fullyCorrect;

  const getScoreTotals = () => allQuestions.reduce(
    (totals, question) => {
      const score = getQuestionScore(question.id, question.answer, question.maxSelect, question.type);
      return { earned: totals.earned + score.earned, possible: totals.possible + score.possible };
    },
    { earned: 0, possible: 0 }
  );

  const scoreSummary = useMemo(() => {
    const { earned: correctCount, possible: totalQuestions } = getScoreTotals();
    const band = estimateIeltsSkillBand('reading', correctCount, totalQuestions, exam.format);
    if (reviewRecord) {
      return {
        correctCount: reviewRecord.correctCount ?? correctCount,
        total: reviewRecord.totalQuestions ?? totalQuestions,
        band: reviewRecord.band
      };
    }
    return { correctCount, total: totalQuestions, band };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, allQuestions, reviewRecord]);

  const handleSubmit = (reason?: string) => {
    if (submittedRef.current || submitted) return;
    submittedRef.current = true;
    setSubmitted(true);
    if (reason) setAutoSubmitNotice(reason);
    removeInProgressAttempt(draftId);
    const { earned: correctCount, possible: totalQuestions } = getScoreTotals();
    const band = estimateIeltsSkillBand('reading', correctCount, totalQuestions, exam.format);
    addScoreRecord({
      skill: 'reading',
      examId: rawExam.id,
      examTitle: exam.title,
      band,
      correctCount,
      totalQuestions,
      mode: config.mode,
      details: {
        config,
        examSnapshot: exam,
        questionItems: exam.parts.flatMap((part) =>
          part.questionGroups.flatMap((group) =>
            group.questions.map((question) => ({
              questionId: question.id,
              sectionTitle: `${part.title} — ${group.title}`,
              prompt: question.prompt,
              userAnswer: answers[question.id] || '',
              correctAnswer: question.answer,
              explanation: question.explanation,
              correct: isCorrect(question.id, question.answer, question.maxSelect, question.type),
              pointsEarned: getQuestionScore(question.id, question.answer, question.maxSelect, question.type).earned,
              pointsPossible: getQuestionScore(question.id, question.answer, question.maxSelect, question.type).possible,
              options: question.options
            }))
          )
        )
      }
    });
    if (fullTestMeta) {
      fullTestMeta.onFinishStep({
        skill: 'reading',
        examTitle: exam.title,
        correctCount,
        totalQuestions,
        band
      });
    }
  };

  const handleSubmitRef = useRef(handleSubmit);
  handleSubmitRef.current = handleSubmit;

  useEffect(() => {
    if (!submitted && config.durationMinutes > 0 && secondsLeft === 0) {
      handleSubmitRef.current('Hết thời gian làm bài — hệ thống đã tự động nộp bài của bạn.');
    }
  }, [secondsLeft, submitted, config.durationMinutes]);

  const handleSaveAndExit = () => {
    if (!submitted && Object.keys(answers).length > 0) {
      saveInProgressAttempt({
        id: draftId,
        skill: 'reading',
        examId: rawExam.id,
        examTitle: rawExam.title,
        config,
        answers,
        secondsLeft,
        activePartIdx,
        updatedAt: new Date().toISOString()
      });
    }
    exitExamFullscreen();
    onExit();
  };

  const proctoring = useExamProctoring({
    enabled: config.mode === 'mock' && !submitted,
    maxLeaves: 2,
    onAutoSubmit: (reason) => handleSubmit(reason)
  });

  const toggleFlag = (qId: number) => {
    setFlagged((prev) =>
      prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
    );
  };

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const currentPart = exam.parts[activePartIdx];

  return (
    <div className="exam-screen fixed inset-0 z-50 bg-[#F7F4EE] flex flex-col">
      {/* CBT Top Bar */}
      <header className="h-14 bg-white border-b border-brand-100 px-4 flex items-center justify-between gap-3 shrink-0 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={handleSaveAndExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-brand-50 hover:text-brand-700"
          >
            <ArrowLeft className="w-4 h-4" /> {!submitted ? 'Lưu & Thoát' : 'Thoát'}
          </button>
          <div className="hidden sm:block h-5 w-px bg-slate-200" />
          <div className="truncate">
            <span className="text-xs font-bold text-brand-950 truncate block">
              {fullTestMeta
                ? `[Full Test · Kĩ năng ${fullTestMeta.stepIndex + 1}/${fullTestMeta.totalSteps}] ${exam.title}`
                : exam.title}
            </span>
            <span className="text-[11px] text-slate-600 font-medium">
              {config.mode === 'mock' ? 'Chế độ Thi thử chuẩn CBT' : 'Chế độ Luyện tập'}
            </span>
          </div>
        </div>

        {/* Center Timer + Mock Proctoring Counter */}
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-2 px-4 py-1.5 rounded-full border font-bold text-sm font-mono tabular-nums transition-colors ${
              config.durationMinutes > 0 && secondsLeft <= 300
                ? 'bg-[#FEF2F2] border-[#DC2626]/30 text-[#991B1B]'
                : config.durationMinutes > 0 && secondsLeft <= 900
                  ? 'bg-[#FFFBEB] border-[#B45309]/30 text-[#92400E]'
                  : 'bg-brand-50 border-brand-200 text-brand-800'
            }`}
          >
            <Clock
              className={`w-4 h-4 ${
                config.durationMinutes > 0 && secondsLeft <= 300
                  ? 'text-[#DC2626]'
                  : config.durationMinutes > 0 && secondsLeft <= 900
                    ? 'text-[#B45309]'
                    : 'text-accent-500'
              }`}
            />
            {config.durationMinutes === 0 ? (
              <span>Không giới hạn</span>
            ) : (
              <span>{formatTime(secondsLeft)} còn lại</span>
            )}
          </div>
          {config.mode === 'mock' && !submitted && (
            <span className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
              proctoring.leaveCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
            }`}>
              <ShieldAlert className="w-3.5 h-3.5" /> Rời màn hình: {proctoring.leaveCount}/{proctoring.maxLeaves}
            </span>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={proctoring.toggleFullscreen}
            title={proctoring.isFullscreen ? 'Thu nhỏ màn hình' : 'Bật toàn màn hình'}
            className="hidden sm:inline-flex p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-brand-50 hover:text-brand-700"
          >
            {proctoring.isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          <button
            onClick={() => clearAllHighlights(workspaceRef.current)}
            title="Xóa tất cả highlight (Bôi đen bất kỳ từ/câu nào để highlight)"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border bg-white border-slate-200 text-slate-600 hover:bg-amber-50 hover:border-amber-300 hover:text-amber-900 transition-all"
          >
            <Eraser className="w-3.5 h-3.5" />
            Xóa highlight
          </button>
          <div className="hidden sm:flex items-center border border-slate-200 rounded-lg overflow-hidden">
            <button
              onClick={() => setFontSize((f) => Math.max(12, f - 1))}
              className="p-1.5 hover:bg-slate-100 text-slate-600"
              title="Giảm cỡ chữ"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => setFontSize((f) => Math.min(20, f + 1))}
              className="p-1.5 hover:bg-slate-100 text-slate-600 border-l border-slate-200"
              title="Tăng cỡ chữ"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
          {!submitted ? (
            <button
              onClick={() => (fullTestMeta ? setConfirmEarlySubmit(true) : handleSubmit())}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-700 hover:bg-accent-800 text-white text-xs font-semibold transition-colors"
            >
              Nộp bài <Send className="w-3.5 h-3.5" />
            </button>
          ) : reviewRecord ? (
            <span className="px-3 py-2 text-xs font-bold text-brand-700">Đang xem lại bài đã nộp</span>
          ) : (
            <button
              onClick={() => {
                clearAllHighlights(workspaceRef.current);
                submittedRef.current = false;
                setSubmitted(false);
                setAutoSubmitNotice('');
                setAnswers({});
                setSecondsLeft(config.durationMinutes * 60);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Làm lại
            </button>
          )}
        </div>
      </header>

      <ProctoringWarningModal
        open={proctoring.warningOpen}
        leaveCount={proctoring.leaveCount}
        maxLeaves={proctoring.maxLeaves}
        onReturn={proctoring.dismissWarning}
      />

      {autoSubmitNotice && (
        <div className="bg-rose-600 text-white px-6 py-2 text-xs font-bold text-center shrink-0">
          {autoSubmitNotice}
        </div>
      )}

      <TimeWarningBanner
        secondsLeft={secondsLeft}
        durationMinutes={config.durationMinutes}
        submitted={submitted}
        skillLabel="Reading"
      />

      {/* Result Banner if submitted */}
      {submitted && (
        <div className="bg-[#EFE9DF] text-[#1F1B16] border-y border-[#1F1B16]/10 px-6 py-3 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <Award className="w-7 h-7 text-amber-300" />
            <div>
              <div className="text-sm font-extrabold">
                Kết quả Reading: Đúng {scoreSummary.correctCount}/{scoreSummary.total} câu — Band{' '}
                <span className="text-brand-700 text-base tabular-nums">{scoreSummary.band.toFixed(1)}</span>
              </div>
              <div className="text-xs text-slate-600">
                Điểm đã được tự động lưu vào biểu đồ tiến độ tại Trang chủ. Xem giải thích chi tiết từng câu bên phải.
              </div>
            </div>
          </div>
          <button
            onClick={
              fullTestMeta
                ? () => fullTestMeta.onFinishStep()
                : () => {
                    exitExamFullscreen();
                    onExit();
                  }
            }
            className={`px-4 py-1.5 rounded-lg text-xs font-semibold ${
              fullTestMeta
                ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                : 'bg-[#FDFBF7] hover:bg-[#F7F4EE] border border-[#1F1B16]/10'
            }`}
          >
            {fullTestMeta
              ? fullTestMeta.isLastStep
                ? 'Hoàn thành Full Test'
                : 'Tiếp tục (Nghỉ 10 phút)'
              : 'Quay về thư viện đề'}
          </button>
        </div>
      )}

      {/* Split Screen Workspace */}
      <div ref={workspaceRef} className="flex-1 flex flex-col lg:flex-row overflow-hidden">
        <SelectionHighlighter containerRef={workspaceRef} enabled={!submitted} resetKey={activePartIdx} />
        {/* Left Pane: Passage (all parts stay mounted so highlights & scroll persist across tab switches) */}
        <div
          ref={passageRef}
          className="h-1/2 lg:h-full overflow-hidden bg-[#F7F4EE] border-b lg:border-b-0 border-brand-100"
          style={{ width: isDesktop ? `${splitPercent}%` : '100%' }}
        >
          {exam.parts.map((part, partIdx) => (
            <div
              key={`passage-${part.partNumber}-${partIdx}`}
              className={partIdx === activePartIdx ? 'h-full overflow-y-auto p-6 lg:p-8' : 'hidden'}
            >
              <div className="max-w-2xl mx-auto">
                <div className="inline-block text-xs font-semibold text-brand-700 bg-brand-100 px-3 py-1 rounded-md mb-2">
                  Part {part.partNumber}
                </div>
                {part.subtitle && (
                  <p className="text-xs text-slate-500 italic mb-3">{part.subtitle}</p>
                )}
                <h2 className="text-xl font-extrabold text-brand-950 mb-4 leading-snug">
                  {part.title}
                </h2>
                <div className="mb-4 text-[11px] text-brand-700 bg-brand-50/80 border border-brand-100 px-3 py-1.5 rounded-lg">
                  {submitted
                    ? 'Bôi đen từ hoặc cụm từ chưa biết nghĩa để lưu thành flashcard.'
                    : <>Mẹo CBT: Bôi đen bất kỳ từ hoặc câu nào bằng chuột để chọn màu <strong>Highlight</strong> (nhấn vào chữ đã highlight để xóa).</>}
                </div>
                <div className="space-y-4 leading-relaxed text-slate-800" style={{ fontSize: `${fontSize}px` }}>
                  {part.paragraphs.map((para, pIdx) => {
                    const match = para.match(
                      /^((?:Paragraph|Section)\s+[A-Z0-9]+|[A-Z][.)]|\[[A-Z]\]|\d{1,2}[.)]|[A-Z](?=\s+[A-Z"“‘(])|\d{1,2}(?=\s+[A-Z"“‘(]))\s+([\s\S]*)$/
                    );
                    return (
                      <p key={`${part.partNumber}-${pIdx}`} data-vocab-source="true">
                        {match ? (
                          <>
                            <span className="inline-flex items-center justify-center px-2 py-0.5 mr-2 rounded-md bg-brand-100 text-brand-900 font-extrabold border border-brand-200 align-baseline">
                              {match[1]}
                            </span>
                            {match[2]}
                          </>
                        ) : (
                          para
                        )}
                      </p>
                    );
                  })}
                </div>
              </div>
            </div>
          ))}
          {submitted && (
            <VocabularySelectionSaver
              containerRef={passageRef}
              sourceTitle={`${exam.title} — ${currentPart.title}`}
              existingCards={savedVocabCards}
              onSave={addSavedVocabCard}
            />
          )}
        </div>

        {/* Resizer Handle (Desktop) */}
        <div
          onMouseDown={() => setIsDragging(true)}
          className="hidden lg:flex w-2 bg-brand-100 hover:bg-brand-400 cursor-col-resize items-center justify-center transition-colors shrink-0"
          title="Kéo để thay đổi độ rộng"
        >
          <div className="w-0.5 h-10 bg-brand-400 rounded-full" />
        </div>

        {/* Right Pane: Questions (all parts stay mounted so highlights & scroll persist across tab switches) */}
        <div className="h-1/2 lg:h-full overflow-hidden bg-white flex-1">
          {exam.parts.map((part, partIdx) => (
            <div
              key={`questions-${part.partNumber}-${partIdx}`}
              onDragOver={(e) => {
                const container = e.currentTarget;
                const rect = container.getBoundingClientRect();
                const edge = 70;
                if (e.clientY < rect.top + edge) container.scrollTop -= 14;
                else if (e.clientY > rect.bottom - edge) container.scrollTop += 14;
              }}
              className={partIdx === activePartIdx ? 'h-full overflow-y-auto p-6 lg:p-8' : 'hidden'}
            >
              <div className={`${part.questionGroups.some((g) => Boolean(g.imageUrl)) ? 'max-w-4xl' : 'max-w-2xl'} mx-auto space-y-8`}>
                {part.questionGroups.map((group, gIdx) => (
              <div key={gIdx} className="space-y-4">
                <div className="border-b border-brand-100 pb-3">
                  <h3 className="text-base font-extrabold text-brand-800">{formatGroupTitle(group.title, group.questions, questionNumbers)}</h3>
                  <p className="text-xs text-slate-600 mt-1">{group.instruction}</p>
                </div>

                <div className={group.imageUrl ? 'grid grid-cols-1 md:grid-cols-12 gap-5 items-start' : 'space-y-4'}>
                {group.imageUrl && (
                  <div className="md:col-span-7 md:sticky md:top-2 rounded-xl border border-slate-200 bg-[#FDFBF7] p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-slate-500">Sơ đồ / Flow chart đề bài</span>
                      <button
                        type="button"
                        onClick={() => setZoomedImageUrl(group.imageUrl!)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-slate-200 hover:border-brand-400 text-[11px] font-bold text-brand-700"
                      >
                        <ZoomIn className="w-3.5 h-3.5" /> Phóng to
                      </button>
                    </div>
                    <img
                      src={group.imageUrl}
                      alt={group.title}
                      onClick={() => setZoomedImageUrl(group.imageUrl!)}
                      className="w-full max-h-[65vh] object-contain rounded-lg cursor-zoom-in bg-white"
                    />
                  </div>
                )}

                <div className={`${group.imageUrl ? 'md:col-span-5' : ''} space-y-3`}>

                {/* Legend for Classification / Matching Headings / Drag & Drop */}
                {group.legend && group.legend.length > 0 && (
                  isDragDropGroupType(group.type, true) ? (
                    <DraggableLegendBank
                      title={
                        group.type === 'Matching Headings'
                          ? 'List of Headings — Kéo thả tiêu đề vào từng câu bên dưới (hoặc bấm chọn thẻ rồi bấm vào ô)'
                          : undefined
                      }
                      legend={group.legend}
                      usedKeys={
                        new Set(
                          group.questions
                            .map((q) => (answers[q.id] || '').trim())
                            .filter(Boolean)
                        )
                      }
                      selectedKey={dragSelectedKey}
                      submitted={submitted}
                      onSelectKey={setDragSelectedKey}
                      onDragStartKey={() => setDragSelectedKey(null)}
                    />
                  ) : (
                    <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-3.5 space-y-1.5">
                      {group.legend.map((item) => (
                        <div key={item.key} className="text-xs flex items-start gap-2.5">
                          <span className="min-w-[26px] h-6 px-1.5 rounded-md bg-brand-700 text-white font-bold flex items-center justify-center shrink-0">
                            {item.key}
                          </span>
                          <span className="font-semibold text-slate-700 pt-0.5">{item.text}</span>
                        </div>
                      ))}
                    </div>
                  )
                )}

                {/* Questions */}
                <div className="space-y-4">
                  {group.questions.map((q) => {
                    const userVal = answers[q.id] || '';
                    const questionScore = getQuestionScore(q.id, q.answer, q.maxSelect, q.type);
                    const correct = submitted ? questionScore.fullyCorrect : null;
                    const partiallyCorrect = submitted && questionScore.earned > 0 && !questionScore.fullyCorrect;
                    const isFlagged = flagged.includes(q.id);

                    return (
                      <div
                        key={q.id}
                        id={`read-q-${q.id}`}
                        className={`rounded-xl border p-4 transition-all ${
                          submitted
                            ? correct
                              ? 'border-emerald-300 bg-emerald-50/40'
                              : partiallyCorrect
                                ? 'border-amber-300 bg-amber-50/50'
                                : 'border-rose-300 bg-rose-50/40'
                            : 'border-slate-200 hover:border-brand-200 bg-white'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2.5">
                          <div className="flex items-start gap-2.5 text-sm font-medium text-slate-800 leading-relaxed flex-1">
                            <span className="min-w-[24px] h-6 px-1 rounded-full bg-brand-100 text-brand-800 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                              {formatQuestionNumber(questionNumbers.get(q.id))}
                            </span>
                            {!isDragDropGroupType(group.type, Boolean(group.legend?.length)) &&
                            (q.type === 'Gap Filling' || q.type === 'Map, Diagram Label' || q.type === 'Short Answer') &&
                            /_{3,}|\[blank\]/i.test(q.prompt) ? (
                              <span className="leading-[2.1]">
                                {stripLeadingQuestionNumber(q.prompt).split(/_{3,}|\[blank\]/i).map((seg, segIdx, arr) => (
                                  <React.Fragment key={segIdx}>
                                    {seg}
                                    {segIdx < arr.length - 1 && (
                                      <input
                                        type="text"
                                        disabled={submitted}
                                        value={userVal}
                                        onChange={(e) =>
                                          setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                                        }
                                        placeholder=""
                                        className="inline-block mx-1.5 w-36 sm:w-44 rounded-lg border-2 border-brand-300 bg-brand-50/40 px-2.5 py-0.5 text-sm font-bold text-brand-950 focus:outline-none focus:border-accent-500 focus:bg-white disabled:bg-slate-100"
                                      />
                                    )}
                                  </React.Fragment>
                                ))}
                              </span>
                            ) : (
                              <span>{stripLeadingQuestionNumber(q.prompt)}</span>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => toggleFlag(q.id)}
                              title="Đánh dấu xem lại"
                              className={`p-1.5 rounded-lg transition-colors ${
                                isFlagged
                                  ? 'bg-accent-100 text-accent-700'
                                  : 'text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              <Flag className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {/* Input by Question Type */}
                        {isDragDropGroupType(group.type, Boolean(group.legend?.length)) && group.legend ? (
                          <QuestionDropSlot
                            value={userVal}
                            legend={group.legend}
                            placeholder={
                              group.type === 'Matching Headings'
                                ? 'Kéo thả Heading vào đây'
                                : group.type === 'Matching Sentence Endings'
                                  ? 'Kéo thả vế câu kết thúc vào đây'
                                  : group.type === 'Summary Completion (Word Bank)'
                                    ? 'Kéo thả từ trong hộp vào đây'
                                    : 'Kéo thả đáp án vào đây'
                            }
                            submitted={submitted}
                            selectedKey={dragSelectedKey}
                            onChange={(nextVal) =>
                              setAnswers((prev) => ({ ...prev, [q.id]: nextVal }))
                            }
                            onClearSelectedKey={() => setDragSelectedKey(null)}
                          />
                        ) : q.type === 'Gap Filling' ||
                          q.type === 'Map, Diagram Label' ||
                          q.type === 'Short Answer' ||
                          q.type === 'Summary Completion (Word Bank)' ||
                          q.type === 'Other Types' ? (
                          (q.type === 'Gap Filling' || q.type === 'Map, Diagram Label' || q.type === 'Short Answer') &&
                          /_{3,}|\[blank\]/i.test(q.prompt) ? null : (
                            <input
                              type="text"
                              disabled={submitted}
                              value={userVal}
                              onChange={(e) =>
                                setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                              }
                              placeholder={q.type === 'Short Answer' ? 'Nhập câu trả lời ngắn...' : 'Nhập đáp án...'}
                              className="w-full sm:w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-brand-950 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:bg-slate-50"
                            />
                          )
                        ) : q.type === 'Classification' ||
                          q.type === 'Matching Headings' ||
                          q.type === 'Matching Information' ||
                          q.type === 'Matching Features' ||
                          q.type === 'Matching Sentence Endings' ? (
                          q.options && q.options.length > 0 ? (
                            <select
                              disabled={submitted}
                              value={userVal}
                              onChange={(e) =>
                                setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                              }
                              className="w-full sm:w-52 rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-brand-950 focus:outline-none focus:ring-2 focus:ring-brand-500"
                            >
                              <option value="">
                                {q.type === 'Matching Headings' ? '-- Chọn Heading --' : '-- Chọn đáp án --'}
                              </option>
                              {q.options.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              disabled={submitted}
                              value={userVal}
                              onChange={(e) =>
                                setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                              }
                              placeholder="Nhập chữ cái đáp án (VD: A, B, C...)"
                              className="w-full sm:w-52 rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-brand-950 focus:outline-none focus:ring-2 focus:ring-brand-500"
                            />
                          )
                        ) : q.type === 'True / False / Not Given' ||
                          q.type === 'True - False - Not Given' ||
                          q.type === 'Yes - No - Not Given' ? (
                          <div className="flex flex-wrap gap-2">
                            {(
                              q.options ||
                              (q.type === 'Yes - No - Not Given'
                                ? ['YES', 'NO', 'NOT GIVEN']
                                : ['TRUE', 'FALSE', 'NOT GIVEN'])
                            ).map((opt) => (
                              <button
                                key={opt}
                                type="button"
                                disabled={submitted}
                                onClick={() =>
                                  setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                                }
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                                  userVal === opt
                                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm'
                                    : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'
                                }`}
                              >
                                {opt}
                              </button>
                            ))}
                          </div>
                        ) : q.type === 'Multiple Choice (Two Answers)' ||
                          q.type === 'Multiple Choice (Many Answers)' ? (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-bold text-accent-700 mb-1">
                              Chọn đúng {q.maxSelect || 2} đáp án (Đã chọn:{' '}
                              {userVal ? userVal.split(',').filter(Boolean).length : 0}/{q.maxSelect || 2})
                            </div>
                            {(q.options && q.options.length > 0 ? q.options : ['A', 'B', 'C', 'D', 'E']).map((opt) => {
                              const key = opt.charAt(0).toUpperCase();
                              const selectedList = userVal
                                ? userVal.split(',').map((s) => s.trim()).filter(Boolean)
                                : [];
                              const checked = selectedList.includes(key);
                              const maxSel = q.maxSelect || 2;
                              return (
                                <label
                                  key={opt}
                                  className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-all ${
                                    checked
                                      ? 'border-brand-600 bg-brand-50 font-semibold text-brand-900'
                                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    disabled={submitted || (!checked && selectedList.length >= maxSel)}
                                    checked={checked}
                                    onChange={() => {
                                      const next = checked
                                        ? selectedList.filter((k) => k !== key)
                                        : [...selectedList, key].sort();
                                      setAnswers((prev) => ({ ...prev, [q.id]: next.join(',') }));
                                    }}
                                    className="accent-brand-600 rounded"
                                  />
                                  <span>{opt}</span>
                                </label>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            {(q.options && q.options.length > 0 ? q.options : ['A', 'B', 'C', 'D']).map((opt) => {
                              const key = opt.charAt(0);
                              return (
                                <label
                                  key={opt}
                                  className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition-all ${
                                    userVal === key
                                      ? 'border-brand-500 bg-brand-50 font-semibold text-brand-900'
                                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <input
                                    type="radio"
                                    disabled={submitted}
                                    name={`p-${part.partNumber}-q-${q.id}`}
                                    checked={userVal === key}
                                    onChange={() =>
                                      setAnswers((prev) => ({ ...prev, [q.id]: key }))
                                    }
                                    className="accent-brand-600"
                                  />
                                  <span>{opt}</span>
                                </label>
                              );
                            })}
                          </div>
                        )}

                        {/* Explanation after submit */}
                        {submitted && (
                          <div className="mt-3 pt-2.5 border-t border-slate-200/80 text-xs space-y-1">
                            <div className="flex items-center gap-1.5 font-bold">
                              {correct ? (
                                <span className="text-emerald-700 inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-4 h-4" /> Chính xác!
                                </span>
                              ) : partiallyCorrect ? (
                                <span className="text-amber-700 inline-flex items-center gap-1">
                                  Đúng một phần: {questionScore.earned}/{questionScore.possible} điểm — đáp án đầy đủ: <span className="underline">{q.answer}</span>
                                </span>
                              ) : (
                                <span className="text-rose-700 inline-flex items-center gap-1">
                                  <XCircle className="w-4 h-4" /> Đáp án đúng:{' '}
                                  <span className="underline">{q.answer}</span>
                                </span>
                              )}
                            </div>
                            <p className="text-slate-600">{q.explanation}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                </div>
                </div>
              </div>
            ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* CBT Bottom Navigation Bar */}
      <footer className="bg-white border-t border-brand-100 px-4 py-2.5 flex items-center gap-3 overflow-x-auto shrink-0">
        {exam.parts.map((part, idx) => {
          const partQs = part.questionGroups.flatMap((g) => g.questions);
          const answeredCount = partQs.filter((q) => (answers[q.id] || '').trim() !== '').length;
          const isActive = idx === activePartIdx;
          return (
            <div
              key={part.partNumber}
              onClick={() => setActivePartIdx(idx)}
              className={`cursor-pointer flex items-center gap-2.5 px-3.5 py-2 rounded-xl border transition-all shrink-0 ${
                isActive
                  ? 'border-brand-600 bg-brand-50/70'
                  : 'border-slate-200 hover:border-brand-300 bg-white'
              }`}
            >
              <span className="text-xs font-extrabold text-brand-900">
                Part {part.partNumber}
              </span>
              {isActive ? (
                <div className="flex items-center gap-1">
                  {partQs.map((q) => {
                    const hasAns = (answers[q.id] || '').trim() !== '';
                    const isFl = flagged.includes(q.id);
                    const questionScore = getQuestionScore(q.id, q.answer, q.maxSelect, q.type);
                    const ok = submitted ? questionScore.fullyCorrect : null;
                    const partial = submitted && questionScore.earned > 0 && !questionScore.fullyCorrect;
                    return (
                      <button
                        key={q.id}
                        onClick={(e) => {
                          e.stopPropagation();
                          document.getElementById(`read-q-${q.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                        }}
                        className={`min-w-[24px] px-1 h-6 rounded-md text-[11px] font-bold transition-all ${
                          submitted
                            ? ok
                              ? 'bg-emerald-500 text-white'
                              : partial
                                ? 'bg-amber-500 text-white'
                                : 'bg-rose-500 text-white'
                            : isFl
                            ? 'bg-accent-700 text-white'
                            : hasAns
                            ? 'bg-brand-600 text-white'
                            : 'bg-white border border-slate-300 text-slate-600'
                        }`}
                      >
                        {formatQuestionNumber(questionNumbers.get(q.id))}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <span className="text-[11px] text-slate-500 font-medium">
                  {answeredCount} of {partQs.length} questions
                </span>
              )}
            </div>
          );
        })}
      </footer>

      <EarlySubmitConfirmModal
        open={confirmEarlySubmit}
        skillLabel="Reading"
        isLastStep={Boolean(fullTestMeta?.isLastStep)}
        onCancel={() => setConfirmEarlySubmit(false)}
        onConfirm={() => {
          setConfirmEarlySubmit(false);
          handleSubmit();
        }}
      />

      {zoomedImageUrl && (
        <div
          onClick={() => setZoomedImageUrl(null)}
          className="fixed inset-0 z-[80] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full max-h-[90vh] rounded-2xl bg-white p-3 shadow-2xl flex flex-col"
          >
            <button
              type="button"
              onClick={() => setZoomedImageUrl(null)}
              className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-white text-slate-700 shadow-md flex items-center justify-center hover:bg-rose-50 hover:text-rose-600"
              aria-label="Đóng ảnh"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={zoomedImageUrl}
              alt="Phóng to sơ đồ"
              className="w-full max-h-[82vh] object-contain rounded-xl"
            />
          </div>
        </div>
      )}
    </div>
  );
};
