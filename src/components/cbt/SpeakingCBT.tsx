import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  ArrowLeft,
  Mic,
  Square,
  RotateCcw,
  Volume2,
  BrainCircuit,
  Clock,
  BookOpenCheck,
  Loader2,
  AlertTriangle,
  Maximize2,
  Minimize2,
  ShieldAlert,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ArrowRight
} from 'lucide-react';
import {
  SpeakingExam,
  CBTConfig,
  InProgressAttempt,
  SpeakingAIFeedback,
  FullTestStepMeta,
  SpeakingQuestionItem
} from '../../types';
import { useApp } from '../../context/AppContext';
import { gradeSpeakingWithAI } from '../../lib/aiClient';
import { SpeakingAIFeedbackPanel } from './SpeakingAIFeedbackPanel';
import { useExamProctoring, exitExamFullscreen } from '../../hooks/useExamProctoring';
import { ProctoringWarningModal } from './ProctoringWarningModal';
import { EarlySubmitConfirmModal } from './EarlySubmitConfirmModal';
import { normalizeFullSpeakingExam } from '../../utils/fullTestSpeaking';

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

type AutoPhase = 'reading_prompt' | 'part2_prep' | 'countdown_5s' | 'recording' | 'advancing';

function playShortBeep(freq = 780, durationSec = 0.14) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + durationSec + 0.02);
  } catch {
    // ignore audio restrictions
  }
}

function getContinuousSpeakDuration(q: SpeakingQuestionItem): number {
  if (q.partNumber === 2) return 120;
  return 45;
}

export const SpeakingCBT: React.FC<SpeakingCBTProps> = ({
  exam: rawExam,
  config,
  initialDraft,
  fullTestMeta,
  onExit
}) => {
  const exam = useMemo(() => normalizeFullSpeakingExam(rawExam), [rawExam]);
  const {
    addScoreRecord,
    recordAIUsage,
    aiUsage,
    saveInProgressAttempt,
    removeInProgressAttempt,
    gradingJobs,
    enqueueSpeakingGradingJob
  } = useApp();

  // Continuous hands-free session for Full Speaking exams, Full Test Speaking, and Mock Speaking
  const isContinuousFlow = config.mode === 'mock' || exam.format === 'full';

  const draftId = `speaking:${exam.id}`;
  const [qIdx, setQIdx] = useState(
    initialDraft && initialDraft.activePartIdx < exam.questions.length
      ? initialDraft.activePartIdx
      : 0
  );
  const [recordings, setRecordings] = useState<Record<number, RecordedAudio>>({});
  const recordingsRef = useRef<Record<number, RecordedAudio>>({});
  useEffect(() => {
    recordingsRef.current = recordings;
  }, [recordings]);

  const [feedbackMap, setFeedbackMap] = useState<Record<number, SpeakingAIFeedback>>(
    initialDraft?.speakingFeedbacks || {}
  );
  const [errorMap, setErrorMap] = useState<Record<number, string>>({});
  const [gradingQId, setGradingQId] = useState<number | null>(null);
  const [rightTab, setRightTab] = useState<'ai' | 'sample'>('ai');

  // Practice mode Part 2 prep timer & notes
  const [prepLeft, setPrepLeft] = useState<number>(0);
  const [prepRunning, setPrepRunning] = useState(false);
  const [notes, setNotes] = useState<Record<number, string>>(initialDraft?.speakingNotes || {});

  // Continuous flow state machine
  const [autoPhase, setAutoPhase] = useState<AutoPhase>('reading_prompt');
  const [phaseSecondsLeft, setPhaseSecondsLeft] = useState<number>(0);
  const [activeGradingJobId, setActiveGradingJobId] = useState<string | null>(null);

  // Recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordElapsed, setRecordElapsed] = useState(0);
  const [micError, setMicError] = useState('');
  const [mockEndedNotice, setMockEndedNotice] = useState('');
  const [confirmEarlySubmit, setConfirmEarlySubmit] = useState(false);
  const [mockSubmitted, setMockSubmitted] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const recordTimerRef = useRef<number | null>(null);
  const recordStartRef = useRef<number>(0);
  const stopResolversRef = useRef<Array<(recs: Record<number, RecordedAudio>) => void>>([]);
  const navScrollRef = useRef<HTMLDivElement | null>(null);
  const autoAdvanceHandledRef = useRef(false);
  const submittedRef = useRef(false);
  const recordingSessionRef = useRef(0);

  const currentQ = exam.questions[qIdx];
  const currentRec = recordings[currentQ.id];
  const currentFeedback = feedbackMap[currentQ.id];
  const currentErr = errorMap[currentQ.id];
  const continuousDurationSec = getContinuousSpeakDuration(currentQ);

  const activeBackgroundJob = activeGradingJobId
    ? gradingJobs.find((j) => j.id === activeGradingJobId)
    : undefined;

  const stopRecordingCleanup = () => {
    recordingSessionRef.current += 1;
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

  // Stop recording and wait for MediaRecorder.onstop so the audio Blob is guaranteed to be saved
  const stopRecordingAndWait = (): Promise<Record<number, RecordedAudio>> => {
    recordingSessionRef.current += 1;
    if (recordTimerRef.current) {
      window.clearInterval(recordTimerRef.current);
      recordTimerRef.current = null;
    }
    if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
      setIsRecording(false);
      return Promise.resolve(recordingsRef.current);
    }
    return new Promise((resolve) => {
      stopResolversRef.current.push(resolve);
      try {
        mediaRecorderRef.current?.stop();
      } catch {
        const resolvers = stopResolversRef.current.splice(0);
        resolvers.forEach((fn) => fn(recordingsRef.current));
      }
      // Safety timeout in case browser never fires onstop
      window.setTimeout(() => {
        if (stopResolversRef.current.length > 0) {
          const resolvers = stopResolversRef.current.splice(0);
          resolvers.forEach((fn) => fn(recordingsRef.current));
        }
      }, 1500);
    });
  };

  // Cleanup microphone & TTS on unmount
  useEffect(() => {
    return () => {
      stopRecordingCleanup();
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cancel TTS immediately if user hides tab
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

  // Center active pill in bottom navigator
  useEffect(() => {
    const activeBtn = navScrollRef.current?.querySelector<HTMLElement>('[data-active-q="true"]');
    activeBtn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [qIdx]);

  const speakPrompt = (text: string, onDone?: () => void) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      if (onDone) globalThis.setTimeout(onDone, 1200);
      return () => {};
    }
    window.speechSynthesis.cancel();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      onDone?.();
    };
    const words = text.trim().split(/\s+/).length;
    const fallbackMs = Math.max(2500, Math.min(18000, words * 450 + 2200));
    const fallbackTimer = onDone ? window.setTimeout(finish, fallbackMs) : null;

    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = 0.94;
    if (onDone) {
      u.onend = finish;
      u.onerror = finish;
    }
    window.speechSynthesis.speak(u);

    return () => {
      settled = true;
      if (fallbackTimer) window.clearTimeout(fallbackTimer);
      window.speechSynthesis.cancel();
    };
  };

  // Practice-mode question switch: reset prep timer & auto-play question once
  useEffect(() => {
    if (isContinuousFlow) return;
    setPrepRunning(false);
    setPrepLeft(currentQ.prepSeconds || 0);
    setMicError('');
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    const timer = window.setTimeout(() => {
      speakPrompt(currentQ.question);
    }, 150);

    return () => {
      window.clearTimeout(timer);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, [isContinuousFlow, currentQ.id, currentQ.question, currentQ.prepSeconds]);

  // Practice-mode Part 2 prep countdown
  useEffect(() => {
    if (isContinuousFlow || !prepRunning) return;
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
  }, [isContinuousFlow, prepRunning]);

  // Continuous flow: Stage 1 — enter question -> read prompt -> Part 2 prep (60s) or 5s countdown
  useEffect(() => {
    if (!isContinuousFlow || mockSubmitted || mockEndedNotice) return;

    autoAdvanceHandledRef.current = false;
    setMicError('');
    setRecordElapsed(0);
    setAutoPhase('reading_prompt');
    setPhaseSecondsLeft(0);

    const promptToSpeak =
      currentQ.partNumber === 2 && currentQ.cueBullets && currentQ.cueBullets.length > 0
        ? `${currentQ.question}. You have one minute to prepare.`
        : currentQ.question;

    let cancelSpeak: (() => void) | null = null;
    const startTimer = window.setTimeout(() => {
      cancelSpeak = speakPrompt(promptToSpeak, () => {
        if (currentQ.partNumber === 2) {
          setAutoPhase('part2_prep');
          setPhaseSecondsLeft(60);
        } else {
          setAutoPhase('countdown_5s');
          setPhaseSecondsLeft(5);
        }
      });
    }, 220);

    return () => {
      window.clearTimeout(startTimer);
      cancelSpeak?.();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isContinuousFlow, qIdx, mockSubmitted, mockEndedNotice]);

  // Continuous flow: Stage 2 — tick part2_prep (60s) and countdown_5s (5s)
  useEffect(() => {
    if (!isContinuousFlow || mockSubmitted || mockEndedNotice) return;
    if (autoPhase !== 'part2_prep' && autoPhase !== 'countdown_5s') return;

    if (phaseSecondsLeft <= 0) {
      if (autoPhase === 'part2_prep') {
        playShortBeep(640, 0.12);
        setAutoPhase('countdown_5s');
        setPhaseSecondsLeft(5);
      } else if (autoPhase === 'countdown_5s') {
        playShortBeep(880, 0.16);
        setAutoPhase('recording');
        void startRecording(continuousDurationSec);
      }
      return;
    }

    const t = window.setTimeout(() => {
      setPhaseSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isContinuousFlow, autoPhase, phaseSecondsLeft, mockSubmitted, mockEndedNotice, continuousDurationSec]);

  const startRecording = async (forcedDurationSec?: number) => {
    setMicError('');
    if (!isContinuousFlow && config.mode === 'mock' && recordingsRef.current[currentQ.id]) {
      return;
    }
    setPrepRunning(false);
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setMicError('Trình duyệt hiện tại không hỗ trợ ghi âm Micro.');
      return;
    }

    const sessionToken = ++recordingSessionRef.current;

    try {
      const preferredMicId = localStorage.getItem('ielts_preferred_mic_id');
      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: preferredMicId ? { deviceId: { ideal: preferredMicId } } : true
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }
      // Abort if user moved to another question, submitted, or exited while getUserMedia was pending
      if (sessionToken !== recordingSessionRef.current || submittedRef.current) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }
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
        audioBitsPerSecond: 32000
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
        const prevMap = recordingsRef.current;
        if (prevMap[targetQId]?.url) URL.revokeObjectURL(prevMap[targetQId].url);
        const nextMap = { ...prevMap, [targetQId]: { blob, url, durationSec } };
        recordingsRef.current = nextMap;
        setRecordings(nextMap);

        if (streamRef.current) {
          streamRef.current.getTracks().forEach((tr) => tr.stop());
          streamRef.current = null;
        }
        setIsRecording(false);

        const resolvers = stopResolversRef.current.splice(0);
        resolvers.forEach((fn) => fn(nextMap));
      };

      mediaRecorderRef.current = recorder;
      recorder.start(250);
      setIsRecording(true);

      const maxCap = forcedDurationSec
        ? forcedDurationSec
        : isContinuousFlow
          ? continuousDurationSec
          : Math.max(60, (currentQ.speakSeconds || 60) + 30);

      recordTimerRef.current = window.setInterval(() => {
        const secs = Math.round((Date.now() - recordStartRef.current) / 1000);
        setRecordElapsed(secs);
        if (secs >= maxCap) {
          if (isContinuousFlow) {
            void handleAutoTimeUpRef.current();
          } else {
            stopRecording();
          }
        }
      }, 350);
    } catch {
      setMicError(
        'Không truy cập được Micro. Vui lòng bấm cho phép quyền Micro trên thanh địa chỉ trình duyệt hoặc kiểm tra thiết bị rồi thử lại.'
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

  const finishFullTestSpeaking = async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    const latestRecs = await stopRecordingAndWait();
    removeInProgressAttempt(draftId);
    if (fullTestMeta) {
      const recEntries: Record<number, { blob: Blob; durationSec: number }> = {};
      Object.entries(latestRecs).forEach(([k, v]) => {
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

  const handleSubmitStandaloneContinuous = async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    const latestRecs = await stopRecordingAndWait();
    removeInProgressAttempt(draftId);
    setMockSubmitted(true);

    const itemsToGrade = exam.questions
      .map((q, idx) => {
        const rec = latestRecs[q.id];
        if (!rec || feedbackMap[q.id]) return null;
        return {
          questionId: q.id,
          questionIndex: idx,
          partNumber: q.partNumber,
          question: q.question,
          cueBullets: q.cueBullets,
          audioBlob: rec.blob,
          durationSeconds: rec.durationSec
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x));

    if (itemsToGrade.length > 0) {
      const jobId = enqueueSpeakingGradingJob({
        examId: exam.id,
        examTitle: exam.title,
        mode: config.mode,
        totalQuestionsInExam: exam.questions.length,
        items: itemsToGrade
      });
      setActiveGradingJobId(jobId);
    }
  };

  const handleContinuousNext = async () => {
    if (autoPhase === 'advancing') return;
    setAutoPhase('advancing');
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    await stopRecordingAndWait();
    if (qIdx < exam.questions.length - 1) {
      setQIdx((i) => i + 1);
    } else if (fullTestMeta) {
      await finishFullTestSpeaking();
    } else {
      await handleSubmitStandaloneContinuous();
    }
  };

  const handleAutoTimeUp = async () => {
    if (autoAdvanceHandledRef.current || submittedRef.current) return;
    autoAdvanceHandledRef.current = true;
    playShortBeep(520, 0.16);
    await handleContinuousNext();
  };
  const handleAutoTimeUpRef = useRef(handleAutoTimeUp);
  handleAutoTimeUpRef.current = handleAutoTimeUp;

  const proctoring = useExamProctoring({
    enabled: config.mode === 'mock' && !mockEndedNotice && !mockSubmitted,
    maxLeaves: 2,
    onAutoSubmit: (reason) => {
      setMockEndedNotice(reason);
      if (isContinuousFlow) {
        if (fullTestMeta) {
          void finishFullTestSpeaking();
        } else {
          void handleSubmitStandaloneContinuous();
        }
      } else {
        stopRecordingCleanup();
      }
    }
  });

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
    !isContinuousFlow &&
    !exam.questions.every((q) => Boolean(feedbackMap[q.id])) &&
    (Object.values(notes).some((n) => n.trim().length > 0) ||
      Object.keys(feedbackMap).length > 0);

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

  const isLastQuestion = qIdx >= exam.questions.length - 1;
  const remainingSpeakSec = Math.max(0, continuousDurationSec - recordElapsed);
  const recordingProgressPct = Math.min(100, Math.round((recordElapsed / continuousDurationSec) * 100));

  const mergedFeedbackMap: Record<number, SpeakingAIFeedback> = {
    ...feedbackMap,
    ...(activeBackgroundJob?.feedbacks || {})
  };
  const mergedErrorMap: Record<number, string> = {
    ...errorMap,
    ...(activeBackgroundJob?.errors || {})
  };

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
              {isContinuousFlow
                ? 'Phòng thi Speaking xuyên suốt chuẩn CBT'
                : 'Luyện nói Speaking & Chấm phát âm'}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!isContinuousFlow && !mockSubmitted && (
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
                disabled={isLastQuestion}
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

          {config.mode === 'mock' && !mockEndedNotice && !mockSubmitted && (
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
          ) : isContinuousFlow && !mockSubmitted ? (
            <button
              onClick={() => void handleSubmitStandaloneContinuous()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-semibold"
            >
              Nộp bài thi
            </button>
          ) : null}

          {!isContinuousFlow && (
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
      {isContinuousFlow && !mockSubmitted ? (
        /* CONTINUOUS HANDS-FREE MODE: TTS -> (Part 2 1m prep) -> 5s countdown -> auto-record (45s/120s/45s) -> auto-next */
        <div className="flex-1 overflow-y-auto flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-3xl mx-auto space-y-6">
            {/* Step progress badge */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-3.5 py-1.5 rounded-full bg-brand-700 text-white text-xs sm:text-sm font-semibold">
                Speaking · Part {currentQ.partNumber} · Câu {qIdx + 1}/{exam.questions.length}
              </span>
              <span className="text-xs font-mono text-[#5E554A]">
                {autoPhase === 'reading_prompt' && 'Giám khảo đang đọc câu hỏi...'}
                {autoPhase === 'part2_prep' && `Thời gian nháp Part 2: ${formatMMSS(phaseSecondsLeft)}`}
                {autoPhase === 'countdown_5s' && `Chuẩn bị trả lời sau ${phaseSecondsLeft}s`}
                {autoPhase === 'recording' && `Đang ghi âm · Còn ${formatMMSS(remainingSpeakSec)}`}
                {autoPhase === 'advancing' && 'Đang lưu bản ghi âm...'}
              </span>
            </div>

            {/* Enlarged Examiner Question Card */}
            <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.1] p-6 sm:p-8 shadow-card space-y-4">
              <div className="flex items-start justify-between gap-3">
                <h2 className="text-xl sm:text-2xl font-semibold text-[#1F1B16] leading-snug">
                  {currentQ.question}
                </h2>
                {autoPhase === 'reading_prompt' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EEF2FF] text-[#4338CA] text-xs font-medium shrink-0">
                    <Volume2 className="w-4 h-4" /> Đang đọc
                  </span>
                )}
              </div>

              {currentQ.cueBullets && currentQ.cueBullets.length > 0 && (
                <div className="pt-3 border-t border-[#1F1B16]/[0.08] space-y-2">
                  <div className="text-sm font-medium text-[#5B21B6]">You should say:</div>
                  <ul className="space-y-1.5 text-sm sm:text-base text-[#5E554A] list-disc pl-6">
                    {currentQ.cueBullets.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="text-xs text-[#7B7266] flex items-center gap-2 pt-1 font-mono">
                <Clock className="w-4 h-4 text-[#5E554A]" strokeWidth={1.5} />
                {currentQ.partNumber === 2
                  ? '1 phút chuẩn bị → 5 giây đếm ngược → 2 phút trả lời'
                  : '5 giây suy nghĩ → 45 giây trả lời (tự chuyển câu khi hết giờ)'}
              </div>
            </div>

            {/* Part 2 Scratchpad (visible during prep, countdown, and recording so student can glance at notes) */}
            {currentQ.partNumber === 2 && (
              <div className="rounded-2xl bg-[#FDFBF7] border border-[#B45309]/25 p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium text-[#92400E]">
                    Giấy nháp Part 2 (1 phút chuẩn bị)
                  </span>
                  {autoPhase === 'part2_prep' && (
                    <div className="flex items-center gap-2">
                      <span className="px-3 py-1 rounded-lg bg-[#FFFBEB] border border-[#B45309]/25 font-mono text-sm font-semibold text-[#92400E] tabular-nums">
                        {formatMMSS(phaseSecondsLeft)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAutoPhase('countdown_5s');
                          setPhaseSecondsLeft(5);
                        }}
                        className="px-3 py-1 rounded-lg bg-[#EFE9DF] hover:bg-[#E5DDD0] text-[#1F1B16] text-xs font-medium transition-colors"
                      >
                        Xong nháp sớm → Đếm 5s
                      </button>
                    </div>
                  )}
                </div>
                <textarea
                  rows={3}
                  value={notes[currentQ.id] || ''}
                  onChange={(e) => setNotes((p) => ({ ...p, [currentQ.id]: e.target.value }))}
                  placeholder="Ghi nhanh từ khóa dàn ý cho Cue Card tại đây..."
                  className="w-full rounded-xl border border-[#1F1B16]/[0.12] bg-[#F7F4EE] p-3 text-sm text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                />
              </div>
            )}

            {/* Live Automatic Stage Card */}
            <div className="rounded-2xl bg-[#EFE9DF] border border-[#1F1B16]/[0.1] text-[#1F1B16] p-7 sm:p-8 space-y-5 text-center">
              {autoPhase === 'reading_prompt' && (
                <div className="space-y-3 py-2">
                  <div className="w-16 h-16 rounded-full bg-[#FDFBF7] border border-[#1F1B16]/[0.1] mx-auto flex items-center justify-center">
                    <Volume2 className="w-7 h-7 text-[#5B21B6]" strokeWidth={1.5} />
                  </div>
                  <div className="text-base font-medium text-[#1F1B16]">
                    Hãy nghe câu hỏi của giám khảo
                  </div>
                  <p className="text-xs text-[#5E554A]">
                    Sau khi đọc xong, hệ thống sẽ tự chuyển sang {currentQ.partNumber === 2 ? '1 phút nháp' : '5 giây đếm ngược suy nghĩ'}.
                  </p>
                </div>
              )}

              {autoPhase === 'part2_prep' && (
                <div className="space-y-2 py-2">
                  <div className="text-4xl font-semibold font-mono tabular-nums text-[#B45309]">
                    {formatMMSS(phaseSecondsLeft)}
                  </div>
                  <div className="text-sm font-medium text-[#1F1B16]">
                    Thời gian chuẩn bị ý tưởng cho Part 2
                  </div>
                  <p className="text-xs text-[#5E554A]">
                    Hết 1 phút hệ thống sẽ đếm ngược 5 giây rồi tự động bật Micro thu âm 2 phút.
                  </p>
                </div>
              )}

              {autoPhase === 'countdown_5s' && (
                <div className="space-y-3 py-2">
                  <div className="w-20 h-20 rounded-full bg-[#FDFBF7] border-2 border-[#5B21B6] mx-auto flex items-center justify-center">
                    <span className="text-3xl font-semibold font-mono tabular-nums text-[#5B21B6]">
                      {phaseSecondsLeft}
                    </span>
                  </div>
                  <div className="text-base font-medium text-[#1F1B16]">
                    Chuẩn bị trả lời trong {phaseSecondsLeft} giây
                  </div>
                  <p className="text-xs text-[#5E554A]">
                    Micro sẽ tự động bật khi đếm về 0 ({formatMMSS(continuousDurationSec)} trả lời).
                  </p>
                </div>
              )}

              {autoPhase === 'recording' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-center gap-3">
                    <span className="w-3.5 h-3.5 rounded-full bg-[#DC2626] animate-pulse" />
                    <span className="text-3xl sm:text-4xl font-semibold font-mono tabular-nums text-[#1F1B16]">
                      {formatMMSS(remainingSpeakSec)}
                    </span>
                    <span className="text-sm font-mono text-[#7B7266]">
                      / {formatMMSS(continuousDurationSec)}
                    </span>
                  </div>

                  <div className="max-w-md mx-auto h-2 rounded-full bg-[#FDFBF7] overflow-hidden border border-[#1F1B16]/[0.08]">
                    <div
                      className="h-full bg-[#DC2626] transition-[width] duration-300"
                      style={{ width: `${recordingProgressPct}%` }}
                    />
                  </div>

                  <p className="text-xs sm:text-sm text-[#5E554A]">
                    {isRecording
                      ? 'Đang tự động ghi âm câu trả lời của bạn. Hết giờ sẽ tự dừng và chuyển tiếp.'
                      : 'Đang khởi động Micro...'}
                  </p>
                </div>
              )}

              {autoPhase === 'advancing' && (
                <div className="py-4 flex items-center justify-center gap-2 text-sm text-[#5E554A]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#5B21B6]" />
                  <span>Đang lưu bản ghi âm và chuyển câu...</span>
                </div>
              )}

              {micError && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#DC2626]/25 px-4 py-3 text-xs text-[#991B1B] space-y-2">
                  <div>{micError}</div>
                  <button
                    type="button"
                    onClick={() => void startRecording(continuousDurationSec)}
                    className="px-3.5 py-1.5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-medium"
                  >
                    Thử mở lại Micro
                  </button>
                </div>
              )}

              {/* Primary student action: ONLY Next Question or Submit */}
              <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                {!isLastQuestion ? (
                  <button
                    type="button"
                    disabled={autoPhase === 'advancing'}
                    onClick={() => void handleContinuousNext()}
                    className="h-11 px-6 rounded-xl bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                  >
                    Câu tiếp theo <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={autoPhase === 'advancing'}
                    onClick={() =>
                      fullTestMeta
                        ? void finishFullTestSpeaking()
                        : void handleSubmitStandaloneContinuous()
                    }
                    className="h-11 px-6 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-medium inline-flex items-center gap-2 transition-colors disabled:opacity-50"
                  >
                    {fullTestMeta ? 'Hoàn thành phần Speaking' : 'Nộp bài thi'}
                    <ArrowRight className="w-4 h-4" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : isContinuousFlow && mockSubmitted ? (
        /* Standalone Full/Mock Speaking Final Summary (backed by global parallel background grading queue) */
        <div className="flex-1 overflow-y-auto p-6 sm:p-10">
          <div className="max-w-3xl mx-auto rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-6 sm:p-8 space-y-6 shadow-card">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#1F1B16]/[0.08]">
              <div>
                <h2 className="text-xl font-medium text-[#1F1B16]">Kết quả Speaking</h2>
                <p className="text-xs text-[#5E554A] mt-0.5">{exam.title}</p>
              </div>
              <button
                onClick={handleExit}
                className="h-9 px-4 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-xs font-medium transition-colors"
              >
                Về thư viện đề
              </button>
            </div>

            {activeBackgroundJob && activeBackgroundJob.status === 'running' && (
              <div className="rounded-xl bg-[#EEF2FF] border border-[#4338CA]/20 p-4 space-y-2">
                <div className="flex items-center gap-2.5 text-xs font-medium text-[#3730A3]">
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>
                    Đang chấm song song ({activeBackgroundJob.completed + activeBackgroundJob.failed}/
                    {activeBackgroundJob.total} câu)...
                  </span>
                </div>
                <p className="text-xs text-[#5E554A]">
                  Bạn có thể bấm <strong>Về thư viện đề</strong> ngay lúc này — hệ thống vẫn tiếp tục chấm ngầm tất cả các câu còn lại và tự lưu đầy đủ điểm vào Trang chủ.
                </p>
              </div>
            )}

            <div className="space-y-5">
              {exam.questions.map((q, idx) => {
                const fb = mergedFeedbackMap[q.id];
                const err = mergedErrorMap[q.id];
                const rec = recordings[q.id];
                return (
                  <div
                    key={q.id}
                    className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-medium text-[#1F1B16]">
                        Part {q.partNumber} · Câu {idx + 1}: {q.question}
                      </span>
                      {fb ? (
                        <span className="px-2.5 py-1 rounded-md bg-[#EEF2FF] text-[#3730A3] border border-[#4338CA]/15 text-xs font-mono font-semibold shrink-0">
                          Band {fb.overallBand.toFixed(1)}
                        </span>
                      ) : err ? (
                        <span className="px-2 py-0.5 rounded-md bg-[#FEF2F2] text-[#B91C1C] border border-[#DC2626]/20 text-[11px] font-medium shrink-0">
                          Lỗi chấm
                        </span>
                      ) : rec && activeBackgroundJob?.status === 'running' ? (
                        <span className="inline-flex items-center gap-1.5 text-xs text-[#5E554A] shrink-0">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#5B21B6]" /> Đang chấm
                        </span>
                      ) : null}
                    </div>
                    {fb && <SpeakingAIFeedbackPanel partNumber={q.partNumber} feedback={fb} />}
                    {err && <div className="text-xs text-[#B91C1C]">{err}</div>}
                    {!rec && !fb && !err && (
                      <div className="text-xs text-[#7B7266]">Chưa có bản ghi âm cho câu hỏi này.</div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* PRACTICE MODE (Single topics): Original Split Workspace */
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          <div className="lg:col-span-5 overflow-y-auto bg-[#F7F4EE] p-6 border-b lg:border-b-0 lg:border-r border-brand-100 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <span className="px-3 py-1 rounded-full bg-brand-700 text-white text-xs font-semibold">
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

            <div className="rounded-2xl bg-white border border-brand-200 p-5 shadow-card space-y-3">
              <h2 className="text-base sm:text-lg font-semibold text-brand-950 leading-snug">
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

            {currentQ.partNumber === 2 && (
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-900">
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

            <div className="rounded-2xl bg-[#EFE9DF] border border-[#1F1B16]/10 text-[#1F1B16] p-6 shadow-soft space-y-4 text-center">
              <div className="flex items-center justify-center">
                {!isRecording ? (
                  <button
                    type="button"
                    disabled={Boolean(mockEndedNotice) || gradingQId === currentQ.id}
                    onClick={() => void startRecording()}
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
                    ✓ Đã ghi âm ({formatMMSS(currentRec.durationSec)}) — Nghe lại hoặc bấm Chấm điểm bên dưới
                  </div>
                ) : (
                  <div className="text-xs text-slate-600">
                    Nhấn nút Micro để bắt đầu trả lời bằng tiếng Anh
                  </div>
                )}
              </div>

              {micError && (
                <div className="rounded-xl bg-rose-500/20 border border-rose-400/40 px-3 py-2 text-xs text-rose-700">
                  {micError}
                </div>
              )}

              {currentRec && !isRecording && (
                <div className="space-y-3 pt-3 border-t border-[#1F1B16]/10">
                  <audio src={currentRec.url} controls className="w-full h-9" />
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => void startRecording()}
                      disabled={gradingQId === currentQ.id}
                      className="px-3.5 py-2 rounded-lg bg-[#FDFBF7] hover:bg-[#F7F4EE] border border-[#1F1B16]/10 text-[#5E554A] text-xs font-medium inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Ghi âm lại
                    </button>
                    <button
                      type="button"
                      onClick={handleGradeCurrent}
                      disabled={gradingQId === currentQ.id}
                      className="px-5 py-2.5 rounded-lg bg-accent-700 hover:bg-accent-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {gradingQId === currentQ.id ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" /> Đang phân tích bản ghi âm...
                        </>
                      ) : (
                        <>
                          <BrainCircuit className="w-4 h-4" /> Chấm Speaking
                        </>
                      )}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 overflow-y-auto bg-white p-6 lg:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-brand-100">
              <div className="inline-flex bg-brand-50 p-1 rounded-xl">
                <button
                  onClick={() => setRightTab('ai')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    rightTab === 'ai'
                      ? 'bg-brand-600 text-white shadow-sm'
                      : 'text-brand-800 hover:bg-brand-100'
                  }`}
                >
                  <BrainCircuit className="w-3.5 h-3.5" /> Phiếu chấm (4 tiêu chí + Phát âm)
                </button>
                <button
                  onClick={() => setRightTab('sample')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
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
                  <div className="rounded-2xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-10 text-center space-y-3">
                    <Loader2 className="w-8 h-8 text-[#5B21B6] animate-spin mx-auto" />
                    <div className="text-sm font-medium text-[#1F1B16]">
                      Đang nghe và phân tích bản ghi âm của bạn
                    </div>
                    <p className="text-xs text-[#5E554A] max-w-md mx-auto leading-relaxed">
                      Đang đánh giá 4 tiêu chí chuẩn IELTS cùng phát âm & trọng âm từng từ.
                    </p>
                  </div>
                )}

                {currentErr && gradingQId !== currentQ.id && (
                  <div className="rounded-2xl bg-[#FEF2F2] border border-[#DC2626]/20 p-5 space-y-3">
                    <div className="flex items-start gap-2.5 text-[#991B1B] text-xs">
                      <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <div className="font-semibold text-sm mb-1">Chưa chấm được bài nói</div>
                        <p>{currentErr}</p>
                      </div>
                    </div>
                    <button
                      onClick={handleGradeCurrent}
                      className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-medium"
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
                  <div className="rounded-2xl border border-[#1F1B16]/[0.08] bg-[#F7F4EE] p-10 text-center space-y-2.5">
                    <div className="w-11 h-11 rounded-xl bg-[#EFE9DF] text-[#5B21B6] flex items-center justify-center mx-auto">
                      <Mic className="w-5 h-5" strokeWidth={1.5} />
                    </div>
                    <div className="text-sm font-medium text-[#1F1B16]">
                      Sẵn sàng ghi âm & phân tích phát âm
                    </div>
                    <p className="text-xs text-[#5E554A] max-w-md mx-auto leading-relaxed">
                      Nhấn nút Micro bên trái để thu âm câu trả lời, sau đó bấm Chấm Speaking để xem phiếu điểm 4 tiêu chí, phân tích phát âm/trọng âm từng từ và bài tham khảo Band 8.0.
                    </p>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-2xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-6 space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium text-sm text-[#1F1B16] flex items-center gap-2">
                    <BookOpenCheck className="w-4 h-4 text-[#5B21B6]" strokeWidth={1.5} />
                    Câu trả lời mẫu Band 8.0 (Part {currentQ.partNumber})
                  </div>
                  <button
                    type="button"
                    onClick={() => speakPrompt(currentQ.sampleAnswer)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-xs font-medium"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Nghe bài mẫu
                  </button>
                </div>
                <p className="text-sm text-[#1F1B16] leading-relaxed whitespace-pre-line">
                  {currentQ.sampleAnswer}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Question Progress Strip (interactive in Practice; read-only progress indicator in Continuous Flow) */}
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
            const fb = mergedFeedbackMap[q.id];
            const active = idx === qIdx;
            return (
              <button
                key={q.id}
                data-active-q={active ? 'true' : undefined}
                disabled={isContinuousFlow && !mockSubmitted}
                onClick={() => {
                  if (isContinuousFlow && !mockSubmitted) return;
                  if (isRecording) stopRecording();
                  setQIdx(idx);
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors shrink-0 disabled:cursor-default ${
                  active
                    ? 'border-brand-600 bg-brand-600 text-white shadow-sm'
                    : hasRec
                      ? 'border-emerald-300 bg-emerald-50/70 text-emerald-800'
                      : 'border-slate-200 text-slate-600 bg-white'
                }`}
              >
                <span>
                  P{q.partNumber} · Câu {idx + 1}
                </span>
                {fb ? (
                  <span className="px-1.5 py-0.5 rounded bg-amber-300 text-brand-950 text-[11px] font-bold">
                    {fb.overallBand.toFixed(1)}
                  </span>
                ) : hasRec ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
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
          void finishFullTestSpeaking();
        }}
      />
    </div>
  );
};
