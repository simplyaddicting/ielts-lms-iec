import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Clock,
  Send,
  BookOpenCheck,
  CheckCircle2,
  BrainCircuit,
  RotateCcw,
  Maximize2,
  Minimize2,
  ShieldAlert,
  Loader2,
  AlertTriangle,
  ZoomIn,
  ZoomOut
} from 'lucide-react';
import { WritingExam, CBTConfig, InProgressAttempt, WritingAIFeedback, FullTestStepMeta } from '../../types';
import { WritingChart } from './WritingChart';
import { WritingAIFeedbackPanel } from './WritingAIFeedbackPanel';
import { useApp } from '../../context/AppContext';
import { useExamProctoring, exitExamFullscreen } from '../../hooks/useExamProctoring';
import { ProctoringWarningModal } from './ProctoringWarningModal';
import { EarlySubmitConfirmModal } from './EarlySubmitConfirmModal';
import { TimeWarningBanner } from './TimeWarningBanner';
import { gradeWritingWithAI } from '../../lib/aiClient';

interface WritingCBTProps {
  exam: WritingExam;
  config: CBTConfig;
  initialDraft?: InProgressAttempt;
  fullTestMeta?: FullTestStepMeta;
  onExit: () => void;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export const WritingCBT: React.FC<WritingCBTProps> = ({
  exam,
  config,
  initialDraft,
  fullTestMeta,
  onExit
}) => {
  const {
    addScoreRecord,
    saveInProgressAttempt,
    removeInProgressAttempt,
    saveWritingReview,
    writingReviews,
    aiUsage
  } = useApp();

  const draftId = `writing:${exam.id}`;
  const [activeTaskIdx, setActiveTaskIdx] = useState(initialDraft?.activePartIdx || 0);
  const [essays, setEssays] = useState<Record<number, string>>(initialDraft?.essays || {});
  const [submitted, setSubmitted] = useState(false);
  const submittedRef = useRef(false);
  const [confirmEarlySubmit, setConfirmEarlySubmit] = useState(false);
  const [imgZoom, setImgZoom] = useState(100);
  const [autoSubmitNotice, setAutoSubmitNotice] = useState('');
  const [rightTab, setRightTab] = useState<'ai' | 'sample'>('ai');

  // AI Grading state per taskNumber
  const [aiFeedbackByTask, setAiFeedbackByTask] = useState<Record<number, WritingAIFeedback>>({});
  const [gradingTaskNum, setGradingTaskNum] = useState<number | null>(null);
  const [aiErrorByTask, setAiErrorByTask] = useState<Record<number, string>>({});

  const [secondsLeft, setSecondsLeft] = useState(
    initialDraft
      ? initialDraft.secondsLeft
      : config.durationMinutes > 0
      ? config.durationMinutes * 60
      : 0
  );

  const currentTask = exam.tasks[activeTaskIdx];
  const currentText = essays[currentTask.taskNumber] || '';
  const words = countWords(currentText);
  const cachedReviewKey = `${exam.id}:task${currentTask.taskNumber}`;
  const currentFeedback = aiFeedbackByTask[currentTask.taskNumber];
  const previousCachedFeedback = writingReviews[cachedReviewKey];

  useEffect(() => {
    if (submitted || config.durationMinutes === 0) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [submitted, config.durationMinutes]);

  const runAIGradingForTask = async (taskIndex: number) => {
    const task = exam.tasks[taskIndex];
    if (!task) return;
    const essayText = (essays[task.taskNumber] || '').trim();
    const wc = countWords(essayText);

    if (wc < 30) {
      setAiErrorByTask((prev) => ({
        ...prev,
        [task.taskNumber]: 'Cần viết tối thiểu 30 từ để AI có thể phân tích và chấm điểm.'
      }));
      return;
    }

    setGradingTaskNum(task.taskNumber);
    setAiErrorByTask((prev) => ({ ...prev, [task.taskNumber]: '' }));

    try {
      const feedback = await gradeWritingWithAI({
        taskNumber: task.taskNumber,
        category: task.category,
        promptTitle: task.promptTitle,
        promptBody: task.promptBody,
        essay: essayText,
        chart: task.chart,
        chartImageUrl: task.chartImageUrl
      });

      setAiFeedbackByTask((prev) => ({ ...prev, [task.taskNumber]: feedback }));
      saveWritingReview(`${exam.id}:task${task.taskNumber}`, feedback);

      addScoreRecord({
        skill: 'writing',
        examId: exam.id,
        examTitle:
          exam.tasks.length > 1
            ? `${exam.title} (Task ${task.taskNumber})`
            : exam.title,
        band: feedback.overallBand,
        wordCount: wc,
        mode: config.mode,
        details: {
          essay: essayText,
          taskNumber: task.taskNumber,
          promptTitle: task.promptTitle,
          writingFeedback: feedback
        }
      });
    } catch (err: any) {
      setAiErrorByTask((prev) => ({
        ...prev,
        [task.taskNumber]:
          err?.message || 'Không thể kết nối AI chấm bài lúc này. Vui lòng thử lại.'
      }));
    } finally {
      setGradingTaskNum(null);
    }
  };

  const handleSubmit = (reason?: string) => {
    if (submittedRef.current || submitted) return;
    submittedRef.current = true;
    setSubmitted(true);
    if (reason) setAutoSubmitNotice(reason);
    removeInProgressAttempt(draftId);

    if (fullTestMeta) {
      fullTestMeta.onFinishStep({
        skill: 'writing',
        examId: exam.id,
        examTitle: exam.title,
        essays: { ...essays },
        tasks: exam.tasks
      });
      return;
    }

    setRightTab('ai');

    // Automatically trigger AI grading for the currently active task if it has >= 30 words
    const activeEssayWords = countWords(essays[currentTask.taskNumber] || '');
    if (activeEssayWords >= 30) {
      runAIGradingForTask(activeTaskIdx);
    } else {
      // Find any task that has enough words
      const idxWithText = exam.tasks.findIndex(
        (t) => countWords(essays[t.taskNumber] || '') >= 30
      );
      if (idxWithText >= 0) {
        setActiveTaskIdx(idxWithText);
        runAIGradingForTask(idxWithText);
      } else {
        setAiErrorByTask((prev) => ({
          ...prev,
          [currentTask.taskNumber]:
            'Bài viết chưa đủ 30 từ nên AI chưa thể chấm điểm. Bạn có thể tham khảo Bài mẫu Band 8.0 hoặc bấm Viết lại.'
        }));
      }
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
    const hasContent = Object.values(essays).some((t) => t.trim().length > 0);
    if (!submitted && hasContent) {
      saveInProgressAttempt({
        id: draftId,
        skill: 'writing',
        examId: exam.id,
        examTitle: exam.title,
        config,
        essays,
        secondsLeft,
        activePartIdx: activeTaskIdx,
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

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="exam-screen fixed inset-0 z-50 bg-[#F7F4EE] flex flex-col">
      {/* Top Bar */}
      <header className="h-14 bg-white border-b border-brand-100 px-4 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={handleSaveAndExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-brand-50 hover:text-brand-700"
          >
            <ArrowLeft className="w-4 h-4" /> {!submitted ? 'Lưu & Thoát' : 'Thoát'}
          </button>
          <div className="truncate">
            <div className="text-xs font-bold text-brand-950 truncate">
              {fullTestMeta
                ? `[Full Test · Kĩ năng ${fullTestMeta.stepIndex + 1}/${fullTestMeta.totalSteps}] ${exam.title}`
                : exam.title}
            </div>
            <div className="text-[11px] text-slate-600">
              {config.mode === 'mock' ? 'Thi thử Writing CBT' : 'Luyện tập Writing'}
            </div>
          </div>
        </div>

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
            {config.durationMinutes === 0 ? 'Không giới hạn' : `${formatTime(secondsLeft)} còn lại`}
          </div>
          {config.mode === 'mock' && !submitted && (
            <span
              className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                proctoring.leaveCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Rời màn hình: {proctoring.leaveCount}/
              {proctoring.maxLeaves}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span
            className="hidden lg:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 border border-brand-100 text-[11px] font-bold text-brand-700"
            title="Số lượt chấm AI đã dùng hôm nay"
          >
            <BrainCircuit className="w-3.5 h-3.5 text-accent-500" />
            AI hôm nay: {aiUsage.usedToday} lượt
          </span>
          <button
            onClick={proctoring.toggleFullscreen}
            title={proctoring.isFullscreen ? 'Thu nhỏ màn hình' : 'Bật toàn màn hình'}
            className="hidden sm:inline-flex p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-brand-50 hover:text-brand-700"
          >
            {proctoring.isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
          {!submitted ? (
            <button
              onClick={() => (fullTestMeta ? setConfirmEarlySubmit(true) : handleSubmit())}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-700 hover:bg-accent-800 text-white text-xs font-semibold"
            >
              {fullTestMeta ? 'Nộp bài' : 'Nộp & Chấm AI'} <Send className="w-3.5 h-3.5" />
            </button>
          ) : fullTestMeta ? (
            <button
              onClick={() => fullTestMeta.onFinishStep()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
            >
              {fullTestMeta.isLastStep ? 'Hoàn thành Full Test' : 'Tiếp tục (Nghỉ 10 phút)'}
            </button>
          ) : (
            <button
              onClick={() => {
                submittedRef.current = false;
                setSubmitted(false);
                setAutoSubmitNotice('');
                setAiFeedbackByTask({});
                setAiErrorByTask({});
                setSecondsLeft(config.durationMinutes * 60);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Viết lại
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
        skillLabel="Writing"
      />

      {/* Split Screen */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 overflow-hidden">
        {/* Left: Prompt + Chart + Essay preview when submitted */}
        <div className="overflow-y-auto bg-[#F7F4EE] p-6 lg:p-8 border-b lg:border-b-0 lg:border-r border-brand-100 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-md bg-brand-700 text-white text-xs font-semibold">
                Writing task {currentTask.taskNumber}
              </span>
              <span className="px-3 py-1 rounded-full bg-accent-100 text-accent-700 text-xs font-bold">
                {currentTask.category}
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              You should spend about <strong>{currentTask.recommendedMinutes} minutes</strong> on this task. Write at least{' '}
              <strong>{currentTask.minWords} words</strong>.
            </p>
            <div className="rounded-2xl bg-white border border-brand-100 p-5 shadow-soft">
              <h2 className="font-bold text-brand-950 text-base mb-2">{currentTask.promptTitle}</h2>
              <p className="text-sm text-slate-700 leading-relaxed">{currentTask.promptBody}</p>
            </div>
          </div>

          {currentTask.chart && <WritingChart chart={currentTask.chart} />}
          {!currentTask.chart && currentTask.chartImageUrl && (
            <div className="rounded-2xl bg-white border border-brand-100 p-4 shadow-soft space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-500">
                  Ảnh biểu đồ / bản đồ (bấm vào ảnh hoặc nút để phóng to)
                </span>
                <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setImgZoom((z) => Math.max(100, z - 25))}
                    disabled={imgZoom <= 100}
                    className="p-1 rounded bg-white text-slate-700 hover:text-brand-700 disabled:opacity-40"
                    title="Thu nhỏ"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setImgZoom(100)}
                    className="px-2 py-0.5 text-[11px] font-mono font-bold text-slate-700 hover:text-brand-700"
                    title="Đặt lại 100%"
                  >
                    {imgZoom}%
                  </button>
                  <button
                    type="button"
                    onClick={() => setImgZoom((z) => Math.min(250, z + 25))}
                    disabled={imgZoom >= 250}
                    className="p-1 rounded bg-white text-slate-700 hover:text-brand-700 disabled:opacity-40"
                    title="Phóng to"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              <div className="max-h-[420px] overflow-auto rounded-xl border border-slate-100 bg-white">
                <img
                  src={currentTask.chartImageUrl}
                  alt={currentTask.promptTitle}
                  onClick={() => setImgZoom((z) => (z > 100 ? 100 : 160))}
                  style={{ width: `${imgZoom}%`, maxWidth: 'none' }}
                  className={`h-auto object-contain rounded-lg select-none transition-[width] duration-150 ${
                    imgZoom > 100 ? 'cursor-zoom-out' : 'cursor-zoom-in'
                  }`}
                />
              </div>
            </div>
          )}

          {/* Show Student Essay cleanly on the left once submitted so right pane shows full AI report */}
          {submitted && (
            <div className="rounded-2xl bg-white border border-brand-200 p-5 space-y-2.5 shadow-soft">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-brand-800">
                  Bài làm của bạn (Task {currentTask.taskNumber})
                </span>
                <span className="text-xs font-bold text-brand-700 bg-brand-50 px-2.5 py-0.5 rounded-full">
                  {words} từ
                </span>
              </div>
              <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {currentText || <span className="italic text-slate-600">Chưa nhập nội dung cho Task này.</span>}
              </div>
            </div>
          )}

          {/* Optional previous cached AI report hint before submitting */}
          {!submitted && previousCachedFeedback && (
            <div className="rounded-xl bg-brand-50/70 border border-brand-200 p-3.5 text-xs text-brand-900 flex items-center justify-between gap-2">
              <span>
                Lần chấm AI gần nhất cho Task {currentTask.taskNumber}:{' '}
                <strong className="text-accent-700">
                  Band {previousCachedFeedback.overallBand.toFixed(1)}
                </strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  submittedRef.current = true;
                  setSubmitted(true);
                  setAiFeedbackByTask((p) => ({
                    ...p,
                    [currentTask.taskNumber]: previousCachedFeedback
                  }));
                }}
                className="text-xs font-bold text-brand-700 underline shrink-0"
              >
                Xem lại báo cáo cũ
              </button>
            </div>
          )}
        </div>

        {/* Right: Essay Editor (while writing) OR Full AI Report + Sample Essay (after submit) */}
        <div className="flex flex-col bg-white p-6 lg:p-8 overflow-y-auto">
          {!submitted ? (
            <>
              <textarea
                value={currentText}
                onChange={(e) =>
                  setEssays((prev) => ({ ...prev, [currentTask.taskNumber]: e.target.value }))
                }
                placeholder={`Nhập bài viết IELTS Writing Task ${currentTask.taskNumber} của bạn tại đây...`}
                className="flex-1 min-h-[320px] w-full rounded-2xl border border-slate-200 p-5 text-sm sm:text-[15px] leading-relaxed text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
              />

              <div className="mt-3 flex items-center justify-between text-xs font-semibold">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Words Count:</span>
                  <span
                    className={`px-2.5 py-1 rounded-lg font-extrabold ${
                      words >= currentTask.minWords
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-brand-50 text-brand-800'
                    }`}
                  >
                    {words} / {currentTask.minWords}+ từ
                  </span>
                  {words >= currentTask.minWords && (
                    <span className="text-emerald-600 inline-flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Đạt tối thiểu
                    </span>
                  )}
                </div>
                <span className="text-slate-600">Bấm Nộp & Chấm AI khi hoàn tất</span>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              {/* Result View Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-brand-100">
                <div className="inline-flex bg-brand-50 p-1 rounded-xl">
                  <button
                    onClick={() => setRightTab('ai')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                      rightTab === 'ai'
                        ? 'bg-brand-600 text-white shadow-sm'
                        : 'text-brand-800 hover:bg-brand-100'
                    }`}
                  >
                    <BrainCircuit className="w-3.5 h-3.5" /> Báo cáo AI chấm bài
                  </button>
                  <button
                    onClick={() => setRightTab('sample')}
                    className={`px-4 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                      rightTab === 'sample'
                        ? 'bg-accent-700 text-white shadow-sm'
                        : 'text-brand-800 hover:bg-brand-100'
                    }`}
                  >
                    <BookOpenCheck className="w-3.5 h-3.5" /> Bài mẫu Band 8.0
                  </button>
                </div>

                {rightTab === 'ai' &&
                  !currentFeedback &&
                  gradingTaskNum !== currentTask.taskNumber && (
                    <button
                      onClick={() => runAIGradingForTask(activeTaskIdx)}
                      className="px-4 py-1.5 rounded-lg bg-brand-700 text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <BrainCircuit className="w-3.5 h-3.5" /> Chấm Task {currentTask.taskNumber} bằng AI
                    </button>
                  )}
              </div>

              {rightTab === 'ai' ? (
                <>
                  {gradingTaskNum === currentTask.taskNumber && (
                    <div className="rounded-2xl bg-brand-50/70 border border-brand-200 p-8 text-center space-y-3">
                      <Loader2 className="w-9 h-9 text-brand-600 animate-spin mx-auto" />
                      <div className="text-sm font-extrabold text-brand-950">
                        Giám khảo AI đang chấm bài Writing Task {currentTask.taskNumber}...
                      </div>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto leading-relaxed">
                        Đang phân tích 4 tiêu chí IELTS (TA/TR, CC, LR, GRA), trích xuất lỗi sai từng câu và viết đoạn nâng cấp Band 8.0+ (thường mất 6–15 giây).
                      </p>
                    </div>
                  )}

                  {aiErrorByTask[currentTask.taskNumber] &&
                    gradingTaskNum !== currentTask.taskNumber && (
                      <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 space-y-3">
                        <div className="flex items-start gap-2.5 text-rose-800">
                          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                          <div className="text-xs leading-relaxed">
                            <div className="font-extrabold text-sm mb-1">
                              Chưa chấm được bằng AI
                            </div>
                            <p>{aiErrorByTask[currentTask.taskNumber]}</p>
                          </div>
                        </div>
                        <button
                          onClick={() => runAIGradingForTask(activeTaskIdx)}
                          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                        >
                          Thử chấm lại
                        </button>
                      </div>
                    )}

                  {currentFeedback && gradingTaskNum !== currentTask.taskNumber && (
                    <WritingAIFeedbackPanel
                      taskNumber={currentTask.taskNumber}
                      feedback={currentFeedback}
                    />
                  )}
                </>
              ) : (
                <div className="rounded-2xl bg-[#F7F4EE] border border-brand-200 p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="font-extrabold text-sm text-brand-900 flex items-center gap-2">
                      <BookOpenCheck className="w-4 h-4 text-brand-600" />
                      Bài mẫu tham khảo (Band 8.0)
                    </div>
                    <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-700">
                      {countWords(currentTask.sampleAnswer)} từ
                    </span>
                  </div>
                  <div className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                    {currentTask.sampleAnswer}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Task Switcher */}
      <footer className="bg-white border-t border-brand-100 px-4 py-2.5 flex items-center gap-3 shrink-0">
        {exam.tasks.map((t, idx) => {
          const graded = aiFeedbackByTask[t.taskNumber];
          return (
            <button
              key={t.taskNumber}
              onClick={() => setActiveTaskIdx(idx)}
              className={`flex-1 max-w-xs py-2 px-4 rounded-xl border text-xs font-extrabold transition-all flex items-center justify-center gap-2 ${
                idx === activeTaskIdx
                  ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                  : 'border-slate-200 text-slate-700 hover:border-brand-300'
              }`}
            >
              <span>
                Task {t.taskNumber} ({countWords(essays[t.taskNumber] || '')} từ)
              </span>
              {graded && (
                <span className="px-2 py-0.5 rounded-md bg-amber-300 text-brand-950 text-[11px] font-extrabold">
                  Band {graded.overallBand.toFixed(1)}
                </span>
              )}
            </button>
          );
        })}
      </footer>

      <EarlySubmitConfirmModal
        open={confirmEarlySubmit}
        skillLabel="Writing"
        isLastStep={Boolean(fullTestMeta?.isLastStep)}
        onCancel={() => setConfirmEarlySubmit(false)}
        onConfirm={() => {
          setConfirmEarlySubmit(false);
          handleSubmit();
        }}
      />
    </div>
  );
};
