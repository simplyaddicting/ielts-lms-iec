import { buildQuestionNumbers, formatQuestionNumber, formatGroupTitle, stripLeadingQuestionNumber } from '../../utils/ieltsQuestionNumbers';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  ArrowLeft,
  Clock,
  Send,
  Play,
  Pause,
  RotateCcw,
  Volume2,
  FileText,
  CheckCircle2,
  XCircle,
  Award,
  Eraser,
  Maximize2,
  Minimize2,
  ShieldAlert,
  ZoomIn,
  X
} from 'lucide-react';
import { ListeningExam, CBTConfig, InProgressAttempt, ScoreRecord, FullTestStepMeta } from '../../types';
import { useApp } from '../../context/AppContext';
import { SelectionHighlighter, clearAllHighlights } from './SelectionHighlighter';
import { VocabularySelectionSaver } from './VocabularySelectionSaver';
import { useExamProctoring, exitExamFullscreen } from '../../hooks/useExamProctoring';
import { ProctoringWarningModal } from './ProctoringWarningModal';
import { EarlySubmitConfirmModal } from './EarlySubmitConfirmModal';
import { DraggableLegendBank, QuestionDropSlot, isDragDropGroupType } from './MatchingDropZone';
import { estimateIeltsSkillBand, isIeltsTextAnswerMatch } from '../../utils/ieltsScoring';

interface ListeningCBTProps {
  exam: ListeningExam;
  config: CBTConfig;
  initialDraft?: InProgressAttempt;
  reviewRecord?: ScoreRecord;
  fullTestMeta?: FullTestStepMeta;
  onExit: () => void;
}

export const ListeningCBT: React.FC<ListeningCBTProps> = ({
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
  const draftId = `listening:${rawExam.id}`;
  const [activePartIdx, setActivePartIdx] = useState(initialDraft?.activePartIdx || 0);
  const [answers, setAnswers] = useState<Record<number, string>>(() =>
    reviewRecord?.details?.questionItems
      ? Object.fromEntries(reviewRecord.details.questionItems.map((item) => [item.questionId, item.userAnswer]))
      : initialDraft?.answers || {}
  );
  const [showTranscript, setShowTranscript] = useState(Boolean(reviewRecord));
  const [submitted, setSubmitted] = useState(Boolean(reviewRecord));
  const submittedRef = useRef(Boolean(reviewRecord));
  const [confirmEarlySubmit, setConfirmEarlySubmit] = useState(false);
  const [autoSubmitNotice, setAutoSubmitNotice] = useState('');
  const [zoomedImageUrl, setZoomedImageUrl] = useState<string | null>(null);
  const [dragSelectedKey, setDragSelectedKey] = useState<string | null>(null);

  // Audio playback via Web Speech API
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentLineIdx, setCurrentLineIdx] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const playingRef = useRef(false);
  const workspaceRef = useRef<HTMLDivElement>(null);
  const transcriptRef = useRef<HTMLDivElement>(null);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const lastAllowedByPartRef = useRef<Record<number, number>>({});
  const [mp3Playing, setMp3Playing] = useState(false);
  const [mp3CurrentTime, setMp3CurrentTime] = useState(0);
  const [mp3Duration, setMp3Duration] = useState(0);
  const [mp3Volume, setMp3Volume] = useState(1);
  const [mp3FinishedByPart, setMp3FinishedByPart] = useState<Record<number, boolean>>({});

  const [secondsLeft, setSecondsLeft] = useState(
    initialDraft
      ? initialDraft.secondsLeft
      : config.durationMinutes > 0
      ? config.durationMinutes * 60
      : 0
  );

  const currentPart = exam.parts[activePartIdx];
  const currentPartNum = currentPart.partNumber;
  const mp3FinishedOnce = Boolean(mp3FinishedByPart[currentPartNum]);

  useEffect(() => {
    return () => {
      playingRef.current = false;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    // Stop audio when changing part; preserve mock playback lock per partNumber
    stopAudio();
    setCurrentLineIdx(0);
    const savedTime = lastAllowedByPartRef.current[currentPartNum] || 0;
    setMp3CurrentTime(savedTime);
    setMp3Duration(0);
    setMp3Playing(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activePartIdx, currentPartNum]);

  useEffect(() => {
    if (submitted || config.durationMinutes === 0) return;
    const t = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [submitted, config.durationMinutes]);

  const stopAudio = () => {
    playingRef.current = false;
    setIsPlaying(false);
    if (audioElRef.current) {
      audioElRef.current.pause();
      setMp3Playing(false);
    }
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  const speakFromLine = (startIndex: number) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    playingRef.current = true;
    setIsPlaying(true);

    const lines = currentPart.transcript;
    const playNext = (idx: number) => {
      if (!playingRef.current || idx >= lines.length) {
        playingRef.current = false;
        setIsPlaying(false);
        return;
      }
      setCurrentLineIdx(idx);
      const utter = new SpeechSynthesisUtterance(lines[idx].text);
      utter.lang = 'en-GB';
      utter.rate = playbackRate;
      utter.onend = () => {
        if (playingRef.current) {
          playNext(idx + 1);
        }
      };
      utter.onerror = () => {
        playingRef.current = false;
        setIsPlaying(false);
      };
      window.speechSynthesis.speak(utter);
    };

    playNext(startIndex);
  };

  const togglePlay = () => {
    if (isPlaying) {
      stopAudio();
    } else {
      const start = currentLineIdx >= currentPart.transcript.length ? 0 : currentLineIdx;
      speakFromLine(start);
    }
  };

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
    if (reviewRecord) {
      return {
        correctCount: reviewRecord.correctCount ?? correctCount,
        total: reviewRecord.totalQuestions ?? totalQuestions,
        band: reviewRecord.band
      };
    }
    return {
      correctCount,
      total: totalQuestions,
      band: estimateIeltsSkillBand('listening', correctCount, totalQuestions, exam.format)
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers, allQuestions, reviewRecord]);

  const handleSubmit = (reason?: string) => {
    if (submittedRef.current || submitted) return;
    submittedRef.current = true;
    stopAudio();
    setSubmitted(true);
    setShowTranscript(true);
    if (reason) setAutoSubmitNotice(reason);
    removeInProgressAttempt(draftId);
    const { earned: correctCount, possible: totalQuestions } = getScoreTotals();
    const band = estimateIeltsSkillBand('listening', correctCount, totalQuestions, exam.format);
    addScoreRecord({
      skill: 'listening',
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
              options: question.options?.map((option) => `${option.key}. ${option.text}`)
            }))
          )
        )
      }
    });
    if (fullTestMeta) {
      fullTestMeta.onFinishStep({
        skill: 'listening',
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
    stopAudio();
    if (!submitted && Object.keys(answers).length > 0) {
      saveInProgressAttempt({
        id: draftId,
        skill: 'listening',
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

  const formatTime = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const progressPct =
    currentPart.transcript.length > 0
      ? Math.round(((currentLineIdx + (isPlaying ? 0.5 : 0)) / currentPart.transcript.length) * 100)
      : 0;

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
              {config.mode === 'mock' ? 'Thi thử Listening CBT (Khóa tua)' : 'Luyện tập Listening'}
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
          <button
            onClick={() => clearAllHighlights(workspaceRef.current)}
            title="Xóa tất cả highlight (Bôi đen từ/câu bằng chuột để highlight)"
            className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border bg-white border-slate-200 text-slate-600 hover:bg-amber-50 hover:border-amber-300"
          >
            <Eraser className="w-3.5 h-3.5" /> Xóa highlight
          </button>
          {submitted && (
            <button
              onClick={() => setShowTranscript(!showTranscript)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border transition-all ${
                showTranscript
                  ? 'bg-brand-600 text-white border-brand-600'
                  : 'bg-white text-brand-700 border-brand-200 hover:bg-brand-50'
              }`}
            >
              <FileText className="w-3.5 h-3.5" /> Transcript
            </button>
          )}
          {!submitted ? (
            <button
              onClick={() => (fullTestMeta ? setConfirmEarlySubmit(true) : handleSubmit())}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-700 hover:bg-accent-800 text-white text-xs font-semibold"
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
                setShowTranscript(false);
                setAutoSubmitNotice('');
                setAnswers({});
                lastAllowedByPartRef.current = {};
                setMp3FinishedByPart({});
                setMp3CurrentTime(0);
                setSecondsLeft(config.durationMinutes * 60);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 text-white text-xs font-bold"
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

      {/* CBT Audio Player Bar */}
      <div className="bg-[#EFE9DF] text-[#1F1B16] border-y border-[#1F1B16]/10 px-4 sm:px-8 py-3 flex flex-wrap items-center gap-4 shrink-0">
        {currentPart.audioUrl ? (
          config.mode === 'mock' && !submitted ? (
            <div className="w-full flex flex-wrap items-center gap-4">
              <audio
                key={`${currentPart.partNumber}-${currentPart.audioUrl}-mock`}
                ref={audioElRef}
                src={currentPart.audioUrl}
                onLoadedMetadata={(e) => {
                  const el = e.currentTarget;
                  setMp3Duration(el.duration || 0);
                  el.volume = mp3Volume;
                  const savedTime = lastAllowedByPartRef.current[currentPartNum] || 0;
                  if (savedTime > 0 && savedTime < (el.duration || Infinity)) {
                    el.currentTime = savedTime;
                  }
                }}
                onTimeUpdate={(e) => {
                  const ct = e.currentTarget.currentTime;
                  const prevAllowed = lastAllowedByPartRef.current[currentPartNum] || 0;
                  if (ct >= prevAllowed && ct - prevAllowed <= 1.5) {
                    lastAllowedByPartRef.current[currentPartNum] = ct;
                  }
                  setMp3CurrentTime(ct);
                }}
                onSeeking={(e) => {
                  const el = e.currentTarget;
                  const allowed = lastAllowedByPartRef.current[currentPartNum] || 0;
                  if (Math.abs(el.currentTime - allowed) > 1.5) {
                    el.currentTime = allowed;
                  }
                }}
                onPlay={() => setMp3Playing(true)}
                onPause={() => setMp3Playing(false)}
                onEnded={() => {
                  setMp3Playing(false);
                  setMp3FinishedByPart((prev) => ({ ...prev, [currentPartNum]: true }));
                }}
                className="hidden"
              />
              <button
                type="button"
                disabled={mp3FinishedOnce}
                onClick={() => {
                  const el = audioElRef.current;
                  if (!el || mp3FinishedOnce) return;
                  if (el.paused) {
                    void el.play();
                  } else {
                    el.pause();
                  }
                }}
                className="w-10 h-10 rounded-full bg-accent-700 hover:bg-accent-800 disabled:opacity-40 flex items-center justify-center text-white shadow-sm shrink-0"
                title={mp3FinishedOnce ? 'Đã phát hết audio (chế độ Thi thử)' : mp3Playing ? 'Tạm dừng' : 'Phát Audio'}
              >
                {mp3Playing ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>

              <div className="flex-1 min-w-[200px]">
                <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                  <span className="font-semibold inline-flex items-center gap-1.5 text-brand-700">
                    <Volume2 className="w-3.5 h-3.5" />
                    {mp3FinishedOnce
                      ? `Part ${currentPart.partNumber} — Đã phát hết (Khóa tua trong Thi thử)`
                      : mp3Playing
                        ? `Đang phát Audio chính thức — Part ${currentPart.partNumber} (Khóa tua)`
                        : `Audio chính thức — Part ${currentPart.partNumber} (Khóa tua)`}
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatTime(Math.floor(mp3CurrentTime))} / {formatTime(Math.floor(mp3Duration))}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#D8D0C3] overflow-hidden select-none pointer-events-none">
                  <div
                    className="h-full bg-brand-600"
                    style={{
                      width: `${mp3Duration > 0 ? Math.min(100, (mp3CurrentTime / mp3Duration) * 100) : 0}%`
                    }}
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <Volume2 className="w-4 h-4 text-slate-600" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={mp3Volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setMp3Volume(v);
                    if (audioElRef.current) audioElRef.current.volume = v;
                  }}
                  aria-label="Âm lượng"
                  className="w-20 accent-brand-600 cursor-pointer"
                />
              </div>
            </div>
          ) : (
            <div className="w-full flex flex-wrap items-center gap-4">
              <span className="text-xs font-semibold text-brand-700 inline-flex items-center gap-1.5">
                <Volume2 className="w-4 h-4" /> Audio chính thức — Part {currentPart.partNumber}
              </span>
              <audio
                key={currentPart.audioUrl}
                src={currentPart.audioUrl}
                controls
                className="flex-1 h-9 min-w-[240px]"
              />
            </div>
          )
        ) : (
          <>
            <div className="flex items-center gap-2">
              <button
                onClick={togglePlay}
                className="w-10 h-10 rounded-full bg-accent-700 hover:bg-accent-800 flex items-center justify-center text-white shadow-sm transition-transform active:scale-95"
                title={isPlaying ? 'Tạm dừng' : 'Phát Audio'}
              >
                {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
              </button>
              {config.mode === 'practice' && (
                <button
                  onClick={() => speakFromLine(0)}
                  className="px-3 py-2 rounded-lg bg-[#FDFBF7] hover:bg-[#F7F4EE] border border-[#1F1B16]/10 text-[#5E554A] text-xs font-medium inline-flex items-center gap-1"
                  title="Nghe lại từ đầu Part"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Nghe lại
                </button>
              )}
            </div>

            {/* Progress Bar */}
            <div className="flex-1 min-w-[200px]">
              <div className="flex items-center justify-between text-[11px] text-slate-600 mb-1">
                <span className="font-semibold inline-flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-brand-700" />
                  {isPlaying
                    ? `Đang phát: ${currentPart.transcript[currentLineIdx]?.speaker || 'Audio'}`
                    : `Part ${currentPart.partNumber} — Nhấn Play để bắt đầu nghe`}
                </span>
                <span>
                  Đoạn {Math.min(currentLineIdx + 1, currentPart.transcript.length)}/{currentPart.transcript.length}
                </span>
              </div>
              <div className="h-2 rounded-full bg-[#D8D0C3] overflow-hidden">
                <div
                  className="h-full bg-brand-600 transition-colors duration-300"
                  style={{ width: `${Math.min(100, Math.max(4, progressPct))}%` }}
                />
              </div>
            </div>

            {/* Speed Selector (Practice mode only) */}
            {config.mode === 'practice' && (
              <div className="flex items-center gap-1 bg-[#F7F4EE] border border-[#1F1B16]/10 rounded-lg p-1">
                {[0.85, 1, 1.2].map((spd) => (
                  <button
                    key={spd}
                    onClick={() => setPlaybackRate(spd)}
                    className={`px-2 py-1 rounded text-[11px] font-bold ${
                      playbackRate === spd ? 'bg-brand-600 text-white' : 'text-slate-600 hover:text-brand-700'
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Result Banner */}
      {submitted && (
        <div className="bg-[#EFE9DF] text-[#1F1B16] border-y border-[#1F1B16]/10 px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <Award className="w-6 h-6 text-brand-700" />
            <div className="text-sm font-bold">
              Kết quả Listening: {scoreSummary.correctCount}/{scoreSummary.total} câu đúng — Band{' '}
              <span className="text-brand-700 tabular-nums">{scoreSummary.band.toFixed(1)}</span> (đã lưu vào Trang chủ)
            </div>
          </div>
          <button
            onClick={
              fullTestMeta
                ? () => fullTestMeta.onFinishStep()
                : () => {
                    stopAudio();
                    exitExamFullscreen();
                    onExit();
                  }
            }
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold ${
              fullTestMeta
                ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                : 'bg-[#FDFBF7] hover:bg-[#F7F4EE] border border-[#1F1B16]/10'
            }`}
          >
            {fullTestMeta
              ? fullTestMeta.isLastStep
                ? 'Hoàn thành Full Test'
                : 'Tiếp tục (Nghỉ 10 phút)'
              : 'Về thư viện đề'}
          </button>
        </div>
      )}

      {/* Main Content (all parts stay mounted so highlights & scroll persist across tab switches) */}
      <div ref={workspaceRef} className="flex-1 overflow-hidden">
        <SelectionHighlighter containerRef={workspaceRef} enabled={!submitted} resetKey={activePartIdx} />
        {exam.parts.map((part, partIdx) => {
          const isCurrentPart = partIdx === activePartIdx;
          const hasDiagram = part.questionGroups.some((g) => Boolean(g.imageUrl));
          return (
        <div
          key={`lpart-${part.partNumber}-${partIdx}`}
          onDragOver={(e) => {
            const container = e.currentTarget;
            const rect = container.getBoundingClientRect();
            const edge = 70;
            if (e.clientY < rect.top + edge) container.scrollTop -= 14;
            else if (e.clientY > rect.bottom - edge) container.scrollTop += 14;
          }}
          className={isCurrentPart ? 'h-full overflow-y-auto p-6' : 'hidden'}
        >
        <div className={`mx-auto grid gap-6 ${showTranscript ? 'max-w-6xl lg:grid-cols-12' : hasDiagram ? 'max-w-5xl grid-cols-1' : 'max-w-3xl grid-cols-1'}`}>
          {/* Questions Area */}
          <div className={`${showTranscript ? 'lg:col-span-7' : ''} space-y-6`}>
            <div className="rounded-2xl bg-white p-6 border border-brand-100 shadow-card">
              <span className="inline-block text-xs font-semibold text-accent-700 bg-accent-50 px-3 py-1 rounded-md mb-2">
                Part {part.partNumber}
              </span>
              <h2 className="text-xl font-extrabold text-brand-950">{part.title}</h2>
              <p className="text-xs text-slate-500 mt-1">{part.context}</p>
            </div>

            {part.questionGroups.map((group, gIdx) => (
              <div key={gIdx} className="rounded-2xl bg-white p-6 border border-brand-100 shadow-card space-y-4">
                <div className="border-b border-brand-100 pb-3">
                  <h3 className="text-base font-extrabold text-brand-800">{formatGroupTitle(group.title, group.questions, questionNumbers)}</h3>
                  <p className="text-xs text-slate-500 mt-1">{group.instruction}</p>
                </div>

                <div className={group.imageUrl ? 'grid grid-cols-1 md:grid-cols-12 gap-6 items-start' : 'space-y-4'}>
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
                      className={`w-full ${!showTranscript ? 'max-h-[68vh]' : 'max-h-96'} object-contain rounded-lg cursor-zoom-in bg-white`}
                    />
                  </div>
                )}

                <div className={`${group.imageUrl ? 'md:col-span-5' : ''} space-y-3`}>
                {group.legend && group.legend.length > 0 && (
                  isDragDropGroupType(group.type, true) ? (
                    <DraggableLegendBank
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

                <div className="space-y-4">
                  {group.questions.map((q) => {
                    const val = answers[q.id] || '';
                    const questionScore = getQuestionScore(q.id, q.answer, q.maxSelect, q.type);
                    const ok = submitted ? questionScore.fullyCorrect : null;
                    const partiallyCorrect = submitted && questionScore.earned > 0 && !questionScore.fullyCorrect;
                    return (
                      <div
                        key={q.id}
                        className={`rounded-xl border p-4 ${
                          submitted
                            ? ok
                              ? 'border-emerald-300 bg-emerald-50/40'
                              : partiallyCorrect
                                ? 'border-amber-300 bg-amber-50/50'
                                : 'border-rose-300 bg-rose-50/40'
                            : 'border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2 mb-2.5">
                          <div className="flex items-start gap-2.5 text-sm font-medium text-slate-800 leading-relaxed flex-1">
                            <span className="min-w-[24px] h-6 px-1 rounded-full bg-brand-100 text-brand-800 font-extrabold text-xs flex items-center justify-center shrink-0 mt-0.5">
                              {formatQuestionNumber(questionNumbers.get(q.id))}
                            </span>
                            {!isDragDropGroupType(group.type, Boolean(group.legend?.length)) &&
                            !(q.options && q.options.length > 0) &&
                            /_{3,}|\[blank\]/i.test(q.prompt) ? (
                              <span className="leading-[2.1]">
                                {stripLeadingQuestionNumber(q.prompt).split(/_{3,}|\[blank\]/i).map((seg, segIdx, arr) => (
                                  <React.Fragment key={segIdx}>
                                    {seg}
                                    {segIdx < arr.length - 1 && (
                                      <input
                                        type="text"
                                        disabled={submitted}
                                        value={val}
                                        onChange={(e) =>
                                          setAnswers((p) => ({ ...p, [q.id]: e.target.value }))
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
                        </div>

                        {isDragDropGroupType(group.type, Boolean(group.legend?.length)) && group.legend ? (
                          <QuestionDropSlot
                            value={val}
                            legend={group.legend}
                            submitted={submitted}
                            selectedKey={dragSelectedKey}
                            onChange={(nextVal) => setAnswers((p) => ({ ...p, [q.id]: nextVal }))}
                            onClearSelectedKey={() => setDragSelectedKey(null)}
                          />
                        ) : (q.type === 'Matching' || q.type === 'Matching Information') &&
                          q.options &&
                          q.options.length > 0 ? (
                          <select
                            disabled={submitted}
                            value={val}
                            onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                            className="w-full sm:w-52 rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-brand-950 focus:outline-none focus:ring-2 focus:ring-brand-500"
                          >
                            <option value="">-- Chọn đáp án --</option>
                            {q.options.map((opt) => (
                              <option key={opt.key} value={opt.key}>
                                {opt.key}
                              </option>
                            ))}
                          </select>
                        ) : q.type === 'Multiple Choice (Two Answers)' ||
                          q.type === 'Multiple Choice (Many Answers)' ? (
                          <div className="space-y-1.5">
                            <div className="text-[11px] font-bold text-accent-700 mb-1">
                              Chọn đúng {q.maxSelect || 2} đáp án (Đã chọn:{' '}
                              {val ? val.split(',').filter(Boolean).length : 0}/{q.maxSelect || 2})
                            </div>
                            {(q.options && q.options.length > 0
                              ? q.options
                              : ['A', 'B', 'C', 'D', 'E'].map((k) => ({ key: k, text: `Option ${k}` }))
                            ).map((opt) => {
                              const selectedList = val
                                ? val.split(',').map((s) => s.trim()).filter(Boolean)
                                : [];
                              const checked = selectedList.includes(opt.key);
                              const maxSel = q.maxSelect || 2;
                              return (
                                <label
                                  key={opt.key}
                                  className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer ${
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
                                        ? selectedList.filter((k) => k !== opt.key)
                                        : [...selectedList, opt.key].sort();
                                      setAnswers((p) => ({ ...p, [q.id]: next.join(',') }));
                                    }}
                                    className="accent-brand-600 rounded"
                                  />
                                  <span className="font-bold text-brand-700">{opt.key}.</span>
                                  <span>{opt.text}</span>
                                </label>
                              );
                            })}
                          </div>
                        ) : q.options && q.options.length > 0 ? (
                          <div className="space-y-1.5">
                            {q.options.map((opt) => (
                              <label
                                key={opt.key}
                                className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer ${
                                  val === opt.key
                                    ? 'border-brand-500 bg-brand-50 font-semibold text-brand-900'
                                    : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                                }`}
                              >
                                <input
                                  type="radio"
                                  disabled={submitted}
                                  name={`lq-${part.partNumber}-${q.id}`}
                                  checked={val === opt.key}
                                  onChange={() => setAnswers((p) => ({ ...p, [q.id]: opt.key }))}
                                  className="accent-brand-600"
                                />
                                <span className="font-bold text-brand-700">{opt.key}.</span>
                                <span>{opt.text}</span>
                              </label>
                            ))}
                          </div>
                        ) : /_{3,}|\[blank\]/i.test(q.prompt) ? null : (
                          <input
                            type="text"
                            disabled={submitted}
                            value={val}
                            onChange={(e) => setAnswers((p) => ({ ...p, [q.id]: e.target.value }))}
                            placeholder="Điền từ nghe được..."
                            className={`${group.imageUrl ? 'w-full' : 'w-full sm:w-64'} rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-brand-950 focus:outline-none focus:ring-2 focus:ring-brand-500`}
                          />
                        )}

                        {submitted && (
                          <div className="mt-3 pt-2.5 border-t border-slate-200 text-xs space-y-1">
                            <div className="font-bold">
                              {ok ? (
                                <span className="text-emerald-700 inline-flex items-center gap-1">
                                  <CheckCircle2 className="w-4 h-4" /> Chính xác!
                                </span>
                              ) : partiallyCorrect ? (
                                <span className="text-amber-700 inline-flex items-center gap-1">
                                  Đúng một phần: {questionScore.earned}/{questionScore.possible} điểm — đáp án đầy đủ: <span className="underline">{q.answer}</span>
                                </span>
                              ) : (
                                <span className="text-rose-700 inline-flex items-center gap-1">
                                  <XCircle className="w-4 h-4" /> Đáp án đúng: <span className="underline">{q.answer}</span>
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

          {/* Optional Transcript Panel */}
          {showTranscript && (
            <div className="lg:col-span-5">
              <div className="rounded-2xl bg-white p-5 border border-brand-200 shadow-card sticky top-4 space-y-3">
                <div className="font-bold text-sm text-brand-950 flex items-center gap-2 border-b border-brand-100 pb-2.5">
                  <FileText className="w-4 h-4 text-brand-600" />
                  Audio Transcript — Part {part.partNumber}
                </div>
                <div
                  ref={isCurrentPart ? transcriptRef : undefined}
                  className="space-y-3 max-h-[60vh] overflow-y-auto pr-1"
                >
                  {part.transcript.map((line, i) => (
                    <div
                      key={i}
                      onClick={() => config.mode === 'practice' && isCurrentPart && speakFromLine(i)}
                      className={`p-3 rounded-xl text-xs leading-relaxed transition-all ${
                        config.mode === 'practice' ? 'cursor-pointer hover:bg-brand-50' : ''
                      } ${
                        isCurrentPart && i === currentLineIdx && isPlaying
                          ? 'bg-brand-100 border border-brand-300 text-brand-950'
                          : 'bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="font-bold text-brand-700 mb-0.5">{line.speaker}:</div>
                      <div data-vocab-source="true">{line.text}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
        </div>
          );
        })}
        {submitted && showTranscript && (
          <VocabularySelectionSaver
            containerRef={transcriptRef}
            sourceTitle={`${exam.title} — Listening Part ${currentPart.partNumber}`}
            existingCards={savedVocabCards}
            onSave={addSavedVocabCard}
          />
        )}
      </div>

      {/* Bottom Part Switcher */}
      <footer className="bg-white border-t border-brand-100 px-4 py-2.5 flex items-center gap-3 overflow-x-auto shrink-0">
        {exam.parts.map((p, idx) => {
          const qs = p.questionGroups.flatMap((g) => g.questions);
          const done = qs.filter((q) => (answers[q.id] || '').trim() !== '').length;
          return (
            <button
              key={p.partNumber}
              onClick={() => setActivePartIdx(idx)}
              className={`px-4 py-2 rounded-xl border text-xs font-bold transition-all ${
                idx === activePartIdx
                  ? 'border-brand-600 bg-brand-600 text-white'
                  : 'border-slate-200 text-slate-700 hover:border-brand-300'
              }`}
            >
              Part {p.partNumber} ({done}/{qs.length})
            </button>
          );
        })}
      </footer>

      <EarlySubmitConfirmModal
        open={confirmEarlySubmit}
        skillLabel="Listening"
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
