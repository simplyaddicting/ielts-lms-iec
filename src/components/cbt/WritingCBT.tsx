import React, { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Clock,
  Send,
  BookOpenCheck,
  CheckCircle2,
  Sparkles,
  RotateCcw,
  Maximize2,
  Minimize2,
  ShieldAlert
} from 'lucide-react';
import { WritingExam, CBTConfig, InProgressAttempt } from '../../types';
import { WritingChart } from './WritingChart';
import { useApp } from '../../context/AppContext';
import { useExamProctoring, exitExamFullscreen } from '../../hooks/useExamProctoring';
import { ProctoringWarningModal } from './ProctoringWarningModal';

interface WritingCBTProps {
  exam: WritingExam;
  config: CBTConfig;
  initialDraft?: InProgressAttempt;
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
  onExit
}) => {
  const { addScoreRecord, saveInProgressAttempt, removeInProgressAttempt } = useApp();
  const draftId = `writing:${exam.id}`;
  const [activeTaskIdx, setActiveTaskIdx] = useState(initialDraft?.activePartIdx || 0);
  const [essays, setEssays] = useState<Record<number, string>>(initialDraft?.essays || {});
  const [showSample, setShowSample] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [autoSubmitNotice, setAutoSubmitNotice] = useState('');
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

  useEffect(() => {
    if (submitted || config.durationMinutes === 0) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(t);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, config.durationMinutes]);

  const handleSubmit = (reason?: string) => {
    if (submitted) return;
    setSubmitted(true);
    setShowSample(true);
    if (reason) setAutoSubmitNotice(reason);
    removeInProgressAttempt(draftId);
    const totalWords = exam.tasks.reduce(
      (sum, t) => sum + countWords(essays[t.taskNumber] || ''),
      0
    );
    const targetWords = exam.tasks.reduce((sum, t) => sum + t.minWords, 0);
    const completionRatio = Math.min(1, totalWords / Math.max(1, targetWords));
    const estBand = Math.round((5.0 + completionRatio * 2.0) * 2) / 2;

    addScoreRecord({
      skill: 'writing',
      examTitle: exam.title,
      band: estBand,
      wordCount: totalWords,
      mode: config.mode
    });
  };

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
    <div className="fixed inset-0 z-50 bg-[#F8F7FC] flex flex-col">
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
            <div className="text-xs font-bold text-brand-950 truncate">{exam.title}</div>
            <div className="text-[11px] text-slate-400">
              {config.mode === 'mock' ? 'Thi thử Writing CBT' : 'Luyện tập Writing'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-50 border border-brand-200 text-brand-800 font-bold text-sm">
            <Clock className="w-4 h-4 text-accent-500" />
            {config.durationMinutes === 0 ? 'Không giới hạn' : `${formatTime(secondsLeft)} còn lại`}
          </div>
          {config.mode === 'mock' && !submitted && (
            <span className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
              proctoring.leaveCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
            }`}>
              <ShieldAlert className="w-3.5 h-3.5" /> Rời màn hình: {proctoring.leaveCount}/{proctoring.maxLeaves}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={proctoring.toggleFullscreen}
            title={proctoring.isFullscreen ? 'Thu nhỏ màn hình' : 'Bật toàn màn hình'}
            className="hidden sm:inline-flex p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-brand-50 hover:text-brand-700"
          >
            {proctoring.isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
          {!submitted ? (
            <button
              onClick={() => handleSubmit()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-500 hover:bg-accent-600 text-white text-xs font-bold shadow-glow-orange"
            >
              Nộp bài <Send className="w-3.5 h-3.5" />
            </button>
          ) : (
            <button
              onClick={() => {
                setSubmitted(false);
                setAutoSubmitNotice('');
                setShowSample(false);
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

      {/* Split Screen */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 overflow-hidden">
        {/* Left: Prompt + Chart + Hints/Sample */}
        <div className="overflow-y-auto bg-[#FBF9FF] p-6 lg:p-8 border-b lg:border-b-0 lg:border-r border-brand-100 space-y-5">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-3 py-1 rounded-full bg-brand-700 text-white text-xs font-extrabold">
                WRITING TASK {currentTask.taskNumber}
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
            <div className="rounded-2xl bg-white border border-brand-100 p-4 shadow-soft">
              <img
                src={currentTask.chartImageUrl}
                alt={currentTask.promptTitle}
                className="w-full max-h-80 object-contain rounded-xl"
              />
            </div>
          )}

          {/* Sample Answer after submit */}
          {submitted && showSample && (
            <div className="rounded-2xl bg-white border-2 border-brand-200 p-5 space-y-3 shadow-card">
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

        {/* Right: Essay Editor */}
        <div className="flex flex-col bg-white p-6 lg:p-8 overflow-y-auto">
          {submitted && (
            <div className="mb-4 rounded-xl bg-brand-50 border border-brand-200 p-4 flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-accent-500 shrink-0 mt-0.5" />
              <div className="text-xs text-brand-900 space-y-1">
                <div className="font-bold text-sm">
                  Đã lưu bài viết ({words} từ) vào tiến độ học tập!
                </div>
                <p className="text-slate-600">
                  Bạn có thể đối chiếu bài làm với <strong>Bài mẫu Band 8.0</strong> bên trái. Tính năng{' '}
                  <strong>AI chấm bài chi tiết 4 tiêu chí IELTS (TR, CC, LR, GRA)</strong> sẽ được tích hợp ở Bước 3.
                </p>
              </div>
            </div>
          )}

          <textarea
            value={currentText}
            disabled={submitted}
            onChange={(e) =>
              setEssays((prev) => ({ ...prev, [currentTask.taskNumber]: e.target.value }))
            }
            placeholder={`Nhập bài viết IELTS Writing Task ${currentTask.taskNumber} của bạn tại đây...`}
            className="flex-1 min-h-[320px] w-full rounded-2xl border border-slate-200 p-5 text-sm sm:text-[15px] leading-relaxed text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none disabled:bg-slate-50"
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
            <span className="text-slate-400">Tự động lưu tạm</span>
          </div>
        </div>
      </div>

      {/* Bottom Task Switcher */}
      <footer className="bg-white border-t border-brand-100 px-4 py-2.5 flex items-center gap-3 shrink-0">
        {exam.tasks.map((t, idx) => (
          <button
            key={t.taskNumber}
            onClick={() => setActiveTaskIdx(idx)}
            className={`flex-1 max-w-xs py-2 px-4 rounded-xl border text-xs font-extrabold transition-all ${
              idx === activeTaskIdx
                ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                : 'border-slate-200 text-slate-700 hover:border-brand-300'
            }`}
          >
            Task {t.taskNumber} ({countWords(essays[t.taskNumber] || '')} từ)
          </button>
        ))}
      </footer>
    </div>
  );
};
