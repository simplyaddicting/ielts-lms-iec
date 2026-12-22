import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowLeft,
  Mic,
  Square,
  Volume2,
  BrainCircuit,
  BookOpenCheck,
  Loader2,
  AlertTriangle,
  RotateCcw,
  Clock,
  Maximize2,
  Minimize2,
  ShieldAlert,
  ChevronRight,
  ChevronLeft,
  CheckCircle2
} from 'lucide-react';
import { SpeakingExam, CBTConfig, SpeakingAIFeedback, InProgressAttempt, FullTestStepMeta } from '../../types';
import { SpeakingAIFeedbackPanel } from './SpeakingAIFeedbackPanel';
import { useApp } from '../../context/AppContext';
import { gradeSpeakingWithAI } from '../../lib/aiClient';
import { useExamProctoring, exitExamFullscreen } from '../../hooks/useExamProctoring';
import { ProctoringWarningModal } from './ProctoringWarningModal';
import { EarlySubmitConfirmModal } from './EarlySubmitConfirmModal';

interface SpeakingCBTProps {
  exam: SpeakingExam;
  config: CBTConfig;
  initialDraft?: InProgressAttempt;
  fullTestMeta?: FullTestStepMeta;
  onExit: () => void;
}

interface RecordedAudio {
  blob: Blob;
  url: string;
  durationSec: number;
}

export const SpeakingCBT: React.FC<SpeakingCBTProps> = ({
  exam,
  config,
  initialDraft,
  fullTestMeta,
  onExit
}) => {
  const {
    addScoreRecord,
    recordAIUsage,
    aiUsage,
    saveInProgressAttempt,
    removeInProgressAttempt
  } = useApp();

  const draftId = `speaking:${exam.id}`;
  const [qIdx, setQIdx] = useState(
    initialDraft && initialDraft.activePartIdx < exam.questions.length
      ? initialDraft.activePartIdx
      : 0
  );
  const [recordings, setRecordings] = useState<Record<number, RecordedAudio>>({});
  const [feedbackMap, setFeedbackMap] = useState<Record<number, SpeakingAIFeedback>>(
    initialDraft?.speakingFeedbacks || {}
  );
  const [errorMap, setErrorMap] = useState<Record<number, string>>({});
  const [gradingQId, setGradingQId] = useState<number | null>(null);
  const [rightTab, setRightTab] = useState<'ai' | 'sample'>('ai');

  // Part 2 Cue Card prep timer & notes
  const [prepLeft, setPrepLeft] = useState<number>(0);
  const [prepRunning, setPrepRunning] = useState(false);
  const [notes, setNotes] = useState<Record<number, string>>(initialDraft?.speakingNotes || {});

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordElapsed, setRecordElapsed] = useState(0);
  const [micError, setMicError] = useState('');
  const [mockEndedNotice, setMockEndedNotice] = useState('');
  const [confirmEarlySubmit, setConfirmEarlySubmit] = useState(false);
  const [mockSubmitted, setMockSubmitted] = useState(false);
  const [mockBatchGrading, setMockBatchGrading] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartRef = useRef<number>(0);
  const navScrollRef = useRef<HTMLDivElement | null>(null);

  const currentQ = exam.questions[qIdx];
  const currentRec = recordings[currentQ.id];
  const currentFeedback = feedbackMap[currentQ.id];
  const currentErr = errorMap[currentQ.id];

  // Cleanup microphone & object URLs on unmount
  useEffect(() => {
    return () => {
      stopRecordingCleanup();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Reset prep timer when switching question & auto-play question audio (Part 1, 2, 3)
  useEffect(() => {
    setPrepRunning(false);
    setPrepLeft(currentQ.prepSeconds || 0);
    setMicError('');
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    if (mockSubmitted) {
      return () => {
        if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      };
    }

    const timer = window.setTimeout(() => {
      speakPrompt(currentQ.question);
    }, 150);

    return () => {
      window.clearTimeout(timer);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [currentQ.id, currentQ.question, currentQ.prepSeconds, mockSubmitted]);

  useEffect(() => {
    const activeBtn = navScrollRef.current?.querySelector<HTMLElement>('[data-active-q="true"]');
    activeBtn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [qIdx]);

  // Cancel TTS audio immediately if the user switches browser tabs or hides the page
  useEffect(() => {
    const handleVisibilityOrHide = () => {
      if (document.hidden && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityOrHide);
    window.addEventListener('pagehide', handleVisibilityOrHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrHide);
      window.removeEventListener('pagehide', handleVisibilityOrHide);
    };
  }, []);

  // Prep countdown tick (Part 2 60s)
  useEffect(() => {
    if (!prepRunning) return;
    const t = window.setInterval(() => {
      setPrepLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          setPrepRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [prepRunning]);

  const stopRecordingCleanup = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // ignore
      }
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setIsRecording(false);
  };

  const proctoring = useExamProctoring({
    enabled: config.mode === 'mock' && !mockEndedNotice,
    maxLeaves: 2,
    onAutoSubmit: (reason) => {
      stopRecordingCleanup();
      setMockEndedNotice(reason);
    }
  });

  const speakPrompt = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = 0.94;
    window.speechSynthesis.speak(u);
  };

  const startRecording = async () => {
    setMicError('');
    if (config.mode === 'mock' && recordings[currentQ.id]) {
      return;
    }
    setPrepRunning(false);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Trình duyệt hiện tại không hỗ trợ ghi âm Micro.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus'
      ];
      const chosenMime = preferredTypes.find((t) => MediaRecorder.isTypeSupported(t));
      const recorder = new MediaRecorder(stream, {
        ...(chosenMime ? { mimeType: chosenMime } : {}),
        audioBitsPerSecond: 32000 // ~240 KB per minute — crisp speech & well under Vercel 4.5MB body limit
      });

      chunksRef.current = [];
      const targetQId = currentQ.id;
      recordStartRef.current = Date.now();
      setRecordElapsed(0);

      recorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      recorder.onstop = () => {
        const mime = recorder.mimeType || chosenMime || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: mime });
        const url = URL.createObjectURL(blob);
        const durationSec = Math.max(
          1,
          Math.round((Date.now() - recordStartRef.current) / 1000)
        );
        setRecordings((prev) => {
          if (prev[targetQId]?.url) URL.revokeObjectURL(prev[targetQId].url);
          return { ...prev, [targetQId]: { blob, url, durationSec } };
        });
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((tr) => tr.stop());
          streamRef.current = null;
        }
        setIsRecording(false);
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);

      const maxCap =
        config.mode === 'mock'
          ? currentQ.speakSeconds || 45
          : Math.max(60, (currentQ.speakSeconds || 60) + 30);
      recordTimerRef.current = window.setInterval(() => {
        const secs = Math.round((Date.now() - recordStartRef.current) / 1000);
        setRecordElapsed(secs);
        if (secs >= maxCap) {
          stopRecording();
        }
      }, 400);
    } catch {
      setMicError(
        'Không truy cập được Micro. Vui lòng bấm cho phép quyền Micro trên thanh địa chỉ trình duyệt rồi thử lại.'
      );
    }
  };

  const stopRecording = () => {
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
  };

  const handleGradeCurrent = async () => {
    const rec = recordings[currentQ.id];
    if (!rec) return;
    setGradingQId(currentQ.id);
    setRightTab('ai');
    setErrorMap((p) => ({ ...p, [currentQ.id]: '' }));

    try {
      const fb = await gradeSpeakingWithAI({
        partNumber: currentQ.partNumber,
        topicTitle: exam.title,
        question: currentQ.question,
        cueBullets: currentQ.cueBullets,
        audioBlob: rec.blob,
        durationSeconds: rec.durationSec
      });
      const nextFeedbackMap = { ...feedbackMap, [currentQ.id]: fb };
      setFeedbackMap(nextFeedbackMap);
      recordAIUsage();
      addScoreRecord({
        skill: 'speaking',
        examId: exam.id,
        examTitle:
          exam.questions.length > 1
            ? `${exam.title} (Câu ${qIdx + 1})`
            : exam.title,
        band: fb.overallBand,
        mode: config.mode,
        details: {
          speakingItems: [
            {
              questionId: currentQ.id,
              partNumber: currentQ.partNumber,
              question: currentQ.question,
              feedback: fb
            }
          ]
        }
      });
      if (exam.questions.every((q) => Boolean(nextFeedbackMap[q.id]))) {
        removeInProgressAttempt(draftId);
      }
    } catch (err: any) {
      setErrorMap((p) => ({
        ...p,
        [currentQ.id]: err?.message || 'Không thể chấm Speaking bằng AI lúc này.'
      }));
    } finally {
      setGradingQId(null);
    }
  };

  const hasUnfinishedDraft =
    !exam.questions.every((q) => Boolean(feedbackMap[q.id])) &&
    (Object.values(notes).some((n) => n.trim().length > 0) ||
      Object.keys(feedbackMap).length > 0);

  const finishFullTestSpeaking = () => {
    stopRecordingCleanup();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    removeInProgressAttempt(draftId);
    if (fullTestMeta) {
      const recEntries: Record<number, { blob: Blob; durationSec: number }> = {};
      Object.entries(recordings).forEach(([k, v]) => {
        recEntries[Number(k)] = { blob: v.blob, durationSec: v.durationSec };
      });
      fullTestMeta.onFinishStep({
        skill: 'speaking',
        examId: exam.id,
        examTitle: exam.title,
        questions: exam.questions,
        recordings: recEntries,
        notes: { ...notes }
      });
    }
  };

  const handleSubmitStandaloneMock = async () => {
    stopRecordingCleanup();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    removeInProgressAttempt(draftId);
    setMockSubmitted(true);
    setMockBatchGrading(true);

    for (let i = 0; i < exam.questions.length; i++) {
      const q = exam.questions[i];
      const rec = recordings[q.id];
      if (!rec || feedbackMap[q.id]) continue;
      try {
        const fb = await gradeSpeakingWithAI({
          partNumber: q.partNumber,
          topicTitle: exam.title,
          question: q.question,
          cueBullets: q.cueBullets,
          audioBlob: rec.blob,
          durationSeconds: rec.durationSec
        });
        setFeedbackMap((prev) => ({ ...prev, [q.id]: fb }));
        recordAIUsage();
        addScoreRecord({
          skill: 'speaking',
          examId: exam.id,
          examTitle: exam.questions.length > 1 ? `${exam.title} (Câu ${i + 1})` : exam.title,
          band: fb.overallBand,
          mode: 'mock',
          details: {
            speakingItems: [
              {
                questionId: q.id,
                partNumber: q.partNumber,
                question: q.question,
                feedback: fb
              }
            ]
          }
        });
      } catch (err: any) {
        setErrorMap((prev) => ({
          ...prev,
          [q.id]: err?.message || 'Không thể chấm Speaking bằng AI lúc này.'
        }));
      }
    }
    setMockBatchGrading(false);
  };

  const handleExit = () => {
    stopRecordingCleanup();
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    if (hasUnfinishedDraft) {
      saveInProgressAttempt({
        id: draftId,
        skill: 'speaking',
        examId: exam.id,
        examTitle: exam.title,
        config,
        speakingNotes: notes,
        speakingFeedbacks: feedbackMap,
        secondsLeft: 0,
        activePartIdx: qIdx,
        updatedAt: new Date().toISOString()
      });
    }
    exitExamFullscreen();
    onExit();
  };

  const formatMMSS = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  return (
    <div className="exam-screen fixed inset-0 z-50 bg-[#F7F4EE] flex flex-col">
      {/* Top Bar */}
      <header className="h-14 bg-white border-b border-brand-100 px-4 flex items-center justify-between gap-3 shrink-0 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <button
            onClick={handleExit}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-slate-600 hover:bg-brand-50 hover:text-brand-700"
          >
            <ArrowLeft className="w-4 h-4" /> {hasUnfinishedDraft ? 'Lưu & Thoát' : 'Thoát'}
          </button>
          <div className="truncate">
            <div className="text-xs font-bold text-brand-950 truncate">
              {fullTestMeta
                ? `[Full Test · Kĩ năng ${fullTestMeta.stepIndex + 1}/${fullTestMeta.totalSteps}] ${exam.title}`
                : exam.title}
            </div>
            <div className="text-[11px] text-slate-600">
              {config.mode === 'mock'
                ? 'Thi thử Speaking AI chuẩn CBT'
                : 'Luyện nói Speaking & Chấm phát âm AI'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!mockSubmitted && (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={qIdx === 0}
                onClick={() => {
                  if (isRecording) stopRecording();
                  setQIdx((i) => Math.max(0, i - 1));
                }}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-30 inline-flex items-center gap-1"
              >
                <ChevronLeft className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Câu trước</span>
              </button>
              <button
                type="button"
                disabled={qIdx === exam.questions.length - 1}
                onClick={() => {
                  if (isRecording) stopRecording();
                  setQIdx((i) => Math.min(exam.questions.length - 1, i + 1));
                }}
                className="px-2.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold disabled:opacity-30 inline-flex items-center gap-1"
              >
                <span className="hidden sm:inline">Câu tiếp</span> <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {config.mode === 'mock' && !mockEndedNotice && (
            <span
              className={`hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                proctoring.leaveCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-slate-100 text-slate-600'
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Rời màn hình: {proctoring.leaveCount}/
              {proctoring.maxLeaves}
            </span>
          )}
          {fullTestMeta ? (
            <button
              onClick={() => setConfirmEarlySubmit(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
            >
              Nộp phần Speaking
            </button>
          ) : config.mode === 'mock' && !mockSubmitted ? (
            <button
              onClick={handleSubmitStandaloneMock}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
            >
              Nộp bài thi
            </button>
          ) : null}
          {config.mode !== 'mock' && (
            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 border border-brand-100 text-[11px] font-bold text-brand-700">
              <BrainCircuit className="w-3.5 h-3.5 text-accent-500" />
              AI hôm nay: {aiUsage.usedToday} lượt
            </span>
          )}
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
        </div>
      </header>

      <ProctoringWarningModal
        open={proctoring.warningOpen}
        leaveCount={proctoring.leaveCount}
        maxLeaves={proctoring.maxLeaves}
        onReturn={proctoring.dismissWarning}
      />

      {mockEndedNotice && (
        <div className="bg-rose-600 text-white px-6 py-2 text-xs font-bold text-center shrink-0">
          {mockEndedNotice}
        </div>
      )}

      {/* Workspace */}
      {config.mode === 'mock' && !mockSubmitted ? (
        /* MOCK MODE: Centered, enlarged Question + Single-shot Recorder only (no AI button, no Band 8.0 sample) */
        <div className="flex-1 overflow-y-auto flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between gap-2">
              <span className="px-3.5 py-1.5 rounded-full bg-brand-700 text-white text-xs sm:text-sm font-bold">
                Speaking · Part {currentQ.partNumber} · Câu {qIdx + 1}/{exam.questions.length}
              </span>
              <button
                type="button"
                onClick={() => speakPrompt(currentQ.question)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-brand-200 text-xs sm:text-sm font-bold text-brand-700 hover:bg-brand-50 shadow-soft"
              >
                <Volume2 className="w-4 h-4 text-accent-500" /> Nghe câu hỏi
              </button>
            </div>

            {/* Enlarged Examiner Question Card */}
            <div className="rounded-2xl bg-white border border-brand-200 p-6 sm:p-8 shadow-card space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold text-brand-950 leading-snug">
                {currentQ.question}
              </h2>

              {currentQ.cueBullets && currentQ.cueBullets.length > 0 && (
                <div className="pt-3 border-t border-brand-100 space-y-2.5">
                  <div className="text-sm font-bold text-brand-700">You should say:</div>
                  <ul className="space-y-2 text-sm sm:text-base text-slate-700 list-disc pl-6">
                    {currentQ.cueBullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="text-xs sm:text-sm font-semibold text-slate-600 flex items-center gap-2 pt-2">
                <Clock className="w-4 h-4 text-accent-500" />
                Thời gian trả lời tối đa: {formatMMSS(currentQ.speakSeconds)}
              </div>
            </div>

            {/* Part 2 Preparation Timer + Scratchpad */}
            {currentQ.partNumber === 2 && (
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-5 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-amber-900">
                    Giấy nháp chuẩn bị Part 2 (1 phút)
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      if (prepRunning) setPrepRunning(false);
                      else {
                        if (prepLeft === 0) setPrepLeft(60);
                        setPrepRunning(true);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
                  >
                    {prepRunning ? `Đang đếm: ${formatMMSS(prepLeft)}` : `Bấm giờ 1 phút (${formatMMSS(prepLeft)})`}
                  </button>
                </div>
                <textarea
                  rows={3}
                  value={notes[currentQ.id] || ''}
                  onChange={(e) => setNotes((p) => ({ ...p, [currentQ.id]: e.target.value }))}
                  placeholder="Ghi nhanh từ khóa dàn ý cho Cue Card tại đây..."
                  className="w-full rounded-xl border border-amber-200 bg-white p-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>
            )}

            {/* Centered Enlarged Single-Shot Recorder */}
            <div className="rounded-2xl bg-[#EFE9DF] border border-[#1F1B16]/10 text-[#1F1B16] p-7 sm:p-8 shadow-soft space-y-4 text-center">
              <div className="flex items-center justify-center">
                {!isRecording ? (
                  <button
                    type="button"
                    disabled={Boolean(mockEndedNotice) || Boolean(currentRec)}
                    onClick={startRecording}
                    className="w-24 h-24 rounded-full bg-accent-700 active:scale-95 transition-transform flex items-center justify-center disabled:opacity-40 disabled:cursor-not-allowed"
                    title={currentRec ? 'Chỉ được ghi âm 1 lần trong chế độ Thi thử' : 'Bấm để bắt đầu ghi âm'}
                  >
                    <Mic className="w-10 h-10 text-white" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={stopRecording}
                    className="w-24 h-24 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center ring-4 ring-rose-200"
                    title="Bấm để dừng ghi âm"
                  >
                    <Square className="w-9 h-9 text-white fill-current" />
                  </button>
                )}
              </div>

              <div>
                {isRecording ? (
                  <div className="space-y-1.5">
                    <div className="text-2xl font-semibold text-brand-700 font-mono tabular-nums">
                      {formatMMSS(Math.max(0, currentQ.speakSeconds - recordElapsed))} / {formatMMSS(currentQ.speakSeconds)}
                    </div>
                    <div className="text-sm text-slate-600">
                      Đang ghi âm... Hệ thống sẽ tự động dừng khi hết giờ ({formatMMSS(currentQ.speakSeconds)}).
                    </div>
                  </div>
                ) : currentRec ? (
                  <div className="text-sm font-semibold text-emerald-700">
                    ✓ Đã ghi âm ({formatMMSS(currentRec.durationSec)}) · Chỉ được ghi âm 1 lần trong chế độ Thi thử
                  </div>
                ) : (
                  <div className="text-sm text-slate-600">
                    Nhấn nút Micro để bắt đầu trả lời (chỉ được ghi âm 1 lần trong thời gian cố định)
                  </div>
                )}
              </div>

              {micError && (
                <div className="rounded-xl bg-rose-500/20 border border-rose-400/40 px-3 py-2 text-xs text-rose-700">
                  {micError}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : config.mode === 'mock' && mockSubmitted ? (
        /* Standalone Mock Speaking Final Summary after submitting */
        <div className="flex-1 overflow-y-auto p-6 sm:p-10">
          <div className="max-w-3xl mx-auto rounded-2xl bg-white border border-brand-200 p-6 sm:p-8 space-y-5 shadow-card">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-brand-100">
              <div>
                <h2 className="text-xl font-bold text-brand-950">Kết quả Thi thử Speaking</h2>
                <p className="text-xs text-slate-500 mt-0.5">{exam.title}</p>
              </div>
              <button
                onClick={handleExit}
                className="px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
              >
                Về thư viện đề
              </button>
            </div>
            {mockBatchGrading && (
              <div className="rounded-xl bg-brand-50 border border-brand-200 p-4 flex items-center gap-3 text-xs text-brand-800">
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>Đang chấm điểm AI cho các câu trả lời đã ghi âm...</span>
              </div>
            )}
            <div className="space-y-4">
              {exam.questions.map((q, idx) => {
                const fb = feedbackMap[q.id];
                const err = errorMap[q.id];
                const rec = recordings[q.id];
                return (
                  <div key={q.id} className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-[#1F1B16]">
                        Part {q.partNumber} · Câu {idx + 1}: {q.question}
                      </span>
                      {fb && (
                        <span className="px-2.5 py-1 rounded-lg bg-brand-600 text-white text-xs font-mono font-bold shrink-0">
                          Band {fb.overallBand.toFixed(1)}
                        </span>
                      )}
                    </div>
                    {fb && <SpeakingAIFeedbackPanel partNumber={q.partNumber} feedback={fb} />}
                    {err && <div className="text-xs text-rose-700">{err}</div>}
                    {!rec && !fb && !err && (
                      <div className="text-xs text-slate-500">Chưa có bản ghi âm cho câu hỏi này.</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
      /* PRACTICE MODE: Original Split Workspace */
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
        {/* Left: Question, Part 2 Cue Card & Microphone Recorder */}
        <div className="lg:col-span-5 overflow-y-auto bg-[#F7F4EE] p-6 border-b lg:border-b-0 lg:border-r border-brand-100 space-y-5">
          <div className="flex items-center justify-between gap-2">
            <span className="px-3 py-1 rounded-full bg-brand-700 text-white text-xs font-extrabold">
              Speaking · Part {currentQ.partNumber} · Câu {qIdx + 1}/{exam.questions.length}
            </span>
            <button
              type="button"
              onClick={() => speakPrompt(currentQ.question)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-brand-200 text-xs font-bold text-brand-700 hover:bg-brand-50 shadow-soft"
            >
              <Volume2 className="w-4 h-4 text-accent-500" /> Nghe câu hỏi
            </button>
          </div>

          {/* Examiner Question Card */}
          <div className="rounded-2xl bg-white border border-brand-200 p-5 shadow-card space-y-3">
            <h2 className="text-base sm:text-lg font-extrabold text-brand-950 leading-snug">
              {currentQ.question}
            </h2>

            {currentQ.cueBullets && currentQ.cueBullets.length > 0 && (
              <div className="pt-2 border-t border-brand-100 space-y-2">
                <div className="text-xs font-bold text-brand-700">You should say:</div>
                <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700 list-disc pl-5">
                  {currentQ.cueBullets.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="text-[11px] font-semibold text-slate-600 flex items-center gap-1.5 pt-1">
              <Clock className="w-3.5 h-3.5 text-accent-500" />
              Thời lượng khuyến nghị: {formatMMSS(currentQ.speakSeconds)}
            </div>
          </div>

          {/* Part 2 Preparation Timer + Scratchpad */}
          {currentQ.partNumber === 2 && (
            <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-amber-900">
                  Giấy nháp chuẩn bị Part 2 (1 phút)
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (prepRunning) setPrepRunning(false);
                    else {
                      if (prepLeft === 0) setPrepLeft(60);
                      setPrepRunning(true);
                    }
                  }}
                  className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
                >
                  {prepRunning ? `Đang đếm: ${formatMMSS(prepLeft)}` : `Bấm giờ 1 phút (${formatMMSS(prepLeft)})`}
                </button>
              </div>
              <textarea
                rows={3}
                value={notes[currentQ.id] || ''}
                onChange={(e) => setNotes((p) => ({ ...p, [currentQ.id]: e.target.value }))}
                placeholder="Ghi nhanh từ khóa dàn ý cho Cue Card tại đây..."
                className="w-full rounded-xl border border-amber-200 bg-white p-3 text-xs focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
            </div>
          )}

          {/* Audio Recorder Console */}
          <div className="rounded-2xl bg-[#EFE9DF] border border-[#1F1B16]/10 text-[#1F1B16] p-6 shadow-soft space-y-4 text-center">
            <div className="flex items-center justify-center">
              {!isRecording ? (
                <button
                  type="button"
                  disabled={Boolean(mockEndedNotice) || gradingQId === currentQ.id}
                  onClick={startRecording}
                  className="w-20 h-20 rounded-full bg-accent-700 active:scale-95 transition-transform flex items-center justify-center disabled:opacity-40"
                  title="Bấm để bắt đầu ghi âm"
                >
                  <Mic className="w-9 h-9 text-white" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="w-20 h-20 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center ring-2 ring-rose-200"
                  title="Bấm để dừng ghi âm"
                >
                  <Square className="w-8 h-8 text-white fill-current" />
                </button>
              )}
            </div>

            <div>
              {isRecording ? (
                <div className="space-y-1">
                  <div className="text-lg font-semibold text-brand-700 font-mono tabular-nums">
                    {formatMMSS(recordElapsed)} / {formatMMSS(currentQ.speakSeconds)}
                  </div>
                  <div className="text-xs text-slate-600">
                    Đang thu âm giọng nói của bạn... Bấm nút vuông đỏ khi nói xong.
                  </div>
                </div>
              ) : currentRec ? (
                <div className="text-xs font-semibold text-emerald-700">
                  ✓ Đã ghi âm ({formatMMSS(currentRec.durationSec)}) — Nghe lại hoặc bấm Chấm AI bên dưới
                </div>
              ) : (
                <div className="text-xs text-slate-600">
                  Nhấn nút Micro màu cam để bắt đầu trả lời bằng tiếng Anh
                </div>
              )}
            </div>

            {micError && (
              <div className="rounded-xl bg-rose-500/20 border border-rose-400/40 px-3 py-2 text-xs text-rose-200">
                {micError}
              </div>
            )}

            {/* Playback & Grade Actions */}
            {currentRec && !isRecording && (
              <div className="space-y-3 pt-3 border-t border-[#1F1B16]/10">
                <audio src={currentRec.url} controls className="w-full h-9" />
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  {config.mode === 'practice' && (
                    <button
                      type="button"
                      onClick={startRecording}
                      disabled={gradingQId === currentQ.id}
                      className="px-3.5 py-2 rounded-lg bg-[#FDFBF7] hover:bg-[#F7F4EE] border border-[#1F1B16]/10 text-[#5E554A] text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Ghi âm lại
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleGradeCurrent}
                    disabled={gradingQId === currentQ.id}
                    className="px-5 py-2.5 rounded-lg bg-accent-700 hover:bg-accent-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {gradingQId === currentQ.id ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> AI đang nghe & chấm...
                      </>
                    ) : (
                      <>
                        <BrainCircuit className="w-4 h-4" /> Chấm Speaking bằng AI
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: AI Feedback Panel & Band 8.0 Sample Answer */}
        <div className="lg:col-span-7 overflow-y-auto bg-white p-6 lg:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-brand-100">
            <div className="inline-flex bg-brand-50 p-1 rounded-xl">
              <button
                onClick={() => setRightTab('ai')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                  rightTab === 'ai'
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-brand-800 hover:bg-brand-100'
                }`}
              >
                <BrainCircuit className="w-3.5 h-3.5" /> Đánh giá AI (4 tiêu chí + Phát âm)
              </button>
              <button
                onClick={() => setRightTab('sample')}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-all ${
                  rightTab === 'sample'
                    ? 'bg-accent-700 text-white shadow-sm'
                    : 'text-brand-800 hover:bg-brand-100'
                }`}
              >
                <BookOpenCheck className="w-3.5 h-3.5" /> Câu trả lời mẫu Band 8.0
              </button>
            </div>
          </div>

          {rightTab === 'ai' ? (
            <>
              {gradingQId === currentQ.id && (
                <div className="rounded-2xl bg-brand-50/70 border border-brand-200 p-10 text-center space-y-3">
                  <Loader2 className="w-10 h-10 text-brand-600 animate-spin mx-auto" />
                  <div className="text-sm font-extrabold text-brand-950">
                    Giám khảo AI đang nghe trực tiếp bản ghi âm của bạn...
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    Đang phân tích phát âm, ngữ điệu, độ trôi chảy, ngữ pháp, từ vựng và chấm 4 tiêu chí chuẩn IELTS (thường mất 5–12 giây).
                  </p>
                </div>
              )}

              {currentErr && gradingQId !== currentQ.id && (
                <div className="rounded-2xl bg-rose-50 border border-rose-200 p-5 space-y-3">
                  <div className="flex items-start gap-2.5 text-rose-800 text-xs">
                    <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-extrabold text-sm mb-1">Chưa chấm được bằng AI</div>
                      <p>{currentErr}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleGradeCurrent}
                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold"
                  >
                    Thử chấm lại
                  </button>
                </div>
              )}

              {currentFeedback && gradingQId !== currentQ.id && (
                <SpeakingAIFeedbackPanel
                  partNumber={currentQ.partNumber}
                  feedback={currentFeedback}
                />
              )}

              {!currentFeedback && !currentErr && gradingQId !== currentQ.id && (
                <div className="rounded-2xl border border-brand-200 bg-[#F7F4EE] p-10 text-center space-y-2.5">
                  <div className="w-12 h-12 rounded-2xl bg-brand-100 text-brand-600 flex items-center justify-center mx-auto">
                    <Mic className="w-6 h-6" />
                  </div>
                  <div className="text-sm font-extrabold text-brand-950">
                    Sẵn sàng nghe & chấm điểm giọng nói của bạn
                  </div>
                  <p className="text-xs text-slate-500 max-w-md mx-auto leading-relaxed">
                    Hãy bấm nút <strong>Micro màu cam</strong> bên trái để thu âm câu trả lời, sau đó bấm <strong>Chấm Speaking bằng AI</strong> để nhận điểm 4 tiêu chí, nhận xét phát âm/ngữ điệu và bài nâng cấp Band 8.0+.
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="rounded-2xl bg-[#F7F4EE] border border-brand-200 p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="font-extrabold text-sm text-brand-900 flex items-center gap-2">
                  <BookOpenCheck className="w-4 h-4 text-accent-500" />
                  Câu trả lời mẫu Band 8.0+ (Part {currentQ.partNumber})
                </div>
                <button
                  type="button"
                  onClick={() => speakPrompt(currentQ.sampleAnswer)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold"
                >
                  <Volume2 className="w-3.5 h-3.5" /> Nghe bài mẫu
                </button>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {currentQ.sampleAnswer}
              </p>
            </div>
          )}
        </div>
      </div>
      )}

      {/* Bottom Question Navigator */}
      <footer className="bg-white border-t border-brand-100 px-3 py-2 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => navScrollRef.current?.scrollBy({ left: -240, behavior: 'smooth' })}
          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 shrink-0"
          title="Cuộn sang trái"
          aria-label="Cuộn sang trái"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>

        <div
          ref={navScrollRef}
          onWheel={(e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              e.currentTarget.scrollLeft += e.deltaY;
            }
          }}
          className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto py-0.5"
        >
          {exam.questions.map((q, idx) => {
            const hasRec = Boolean(recordings[q.id]);
            const fb = feedbackMap[q.id];
            const active = idx === qIdx;
            return (
              <button
                key={q.id}
                data-active-q={active ? 'true' : undefined}
                onClick={() => {
                  if (isRecording) stopRecording();
                  setQIdx(idx);
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-all shrink-0 ${
                  active
                    ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                    : 'border-slate-200 text-slate-700 hover:border-brand-300 bg-white'
                }`}
              >
                <span>
                  P{q.partNumber} · Câu {idx + 1}
                </span>
                {fb ? (
                  <span className="px-1.5 py-0.5 rounded bg-amber-300 text-brand-950 text-[11px] font-extrabold">
                    {fb.overallBand.toFixed(1)}
                  </span>
                ) : hasRec ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                ) : null}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => navScrollRef.current?.scrollBy({ left: 240, behavior: 'smooth' })}
          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 shrink-0"
          title="Cuộn sang phải"
          aria-label="Cuộn sang phải"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </footer>

      <EarlySubmitConfirmModal
        open={confirmEarlySubmit}
        skillLabel="Speaking"
        isLastStep={Boolean(fullTestMeta?.isLastStep)}
        onCancel={() => setConfirmEarlySubmit(false)}
        onConfirm={() => {
          setConfirmEarlySubmit(false);
          finishFullTestSpeaking();
        }}
      />
    </div>
  );
};
