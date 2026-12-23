import React, { useState, useEffect, useRef } from 'react';
import {
  Coffee,
  ArrowRight,
  CheckCircle2,
  Clock,
  BookOpen,
  Headphones,
  PenTool,
  Mic,
  Award,
  LogOut,
  Loader2,
  Sparkles,
  AlertTriangle,
  LucideIcon
} from 'lucide-react';
import {
  SkillType,
  CBTConfig,
  FullTestExam,
  FullTestStepMeta,
  FullTestStepResult,
  WritingAIFeedback,
  SpeakingAIFeedback
} from '../../types';
import { useApp } from '../../context/AppContext';
import { SKILL_PALETTE } from '../../utils/skillTheme';
import { resolveFullTestSpeaking } from '../../utils/fullTestSpeaking';
import { gradeWritingWithAI, gradeSpeakingWithAI } from '../../lib/aiClient';
import { ReadingCBT } from './ReadingCBT';
import { ListeningCBT } from './ListeningCBT';
import { WritingCBT } from './WritingCBT';
import { SpeakingCBT } from './SpeakingCBT';
import { exitExamFullscreen } from '../../hooks/useExamProctoring';

interface FullTestRunnerProps {
  fullTestId: string;
  skillOrder: SkillType[];
  customFullTest?: FullTestExam;
  onExit: () => void;
  onNavigateDashboard: () => void;
}

const BREAK_SECONDS = 10 * 60; // 10 minutes break between skills

const SKILL_META: Record<SkillType, { label: string; icon: LucideIcon }> = {
  reading: { label: 'Reading', icon: BookOpen },
  listening: { label: 'Listening', icon: Headphones },
  writing: { label: 'Writing', icon: PenTool },
  speaking: { label: 'Speaking', icon: Mic }
};

function roundIeltsBand(avg: number): number {
  return Math.round(avg * 2) / 2;
}

function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export const FullTestRunner: React.FC<FullTestRunnerProps> = ({
  fullTestId,
  skillOrder,
  customFullTest,
  onExit,
  onNavigateDashboard
}) => {
  const {
    fullTests,
    readingExams,
    listeningExams,
    writingExams,
    speakingExams,
    addScoreRecord,
    recordAIUsage,
    saveWritingReview
  } = useApp();

  const fullTest = customFullTest || fullTests.find((ft) => ft.id === fullTestId);
  const reading = fullTest ? readingExams.find((e) => e.id === fullTest.readingId) : undefined;
  const listening = fullTest ? listeningExams.find((e) => e.id === fullTest.listeningId) : undefined;
  const writing = fullTest ? writingExams.find((e) => e.id === fullTest.writingId) : undefined;
  const speaking = fullTest ? resolveFullTestSpeaking(fullTest, speakingExams) : undefined;

  const [stepIndex, setStepIndex] = useState(0);
  const [phase, setPhase] = useState<'exam' | 'break' | 'summary'>('exam');
  const [breakSecondsLeft, setBreakSecondsLeft] = useState(BREAK_SECONDS);

  const [stepResults, setStepResults] = useState<Partial<Record<SkillType, FullTestStepResult>>>({});

  // AI Grading state triggered automatically when phase === 'summary'
  const [writingGrading, setWritingGrading] = useState(false);
  const [writingFeedbacks, setWritingFeedbacks] = useState<Record<number, WritingAIFeedback>>({});
  const [writingErrors, setWritingErrors] = useState<Record<number, string>>({});

  const [speakingGrading, setSpeakingGrading] = useState(false);
  const [speakingFeedbacks, setSpeakingFeedbacks] = useState<Record<number, SpeakingAIFeedback>>({});
  const [speakingErrors, setSpeakingErrors] = useState<Record<number, string>>({});

  const aiTriggeredRef = useRef(false);

  // Break countdown
  useEffect(() => {
    if (phase !== 'break') return;
    const timer = window.setInterval(() => {
      setBreakSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setStepIndex((idx) => idx + 1);
          setPhase('exam');
          return BREAK_SECONDS;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Automatic AI grading for Writing & Speaking upon completing all 4 skills
  useEffect(() => {
    if (phase !== 'summary' || aiTriggeredRef.current) return;
    aiTriggeredRef.current = true;

    const writingRes = stepResults.writing;
    if (writingRes && writingRes.skill === 'writing') {
      const gradableTasks = writingRes.tasks.filter(
        (t) => countWords(writingRes.essays[t.taskNumber] || '') >= 30
      );
      if (gradableTasks.length > 0) {
        setWritingGrading(true);
        (async () => {
          for (const task of gradableTasks) {
            const essay = (writingRes.essays[task.taskNumber] || '').trim();
            try {
              const fb = await gradeWritingWithAI({
                taskNumber: task.taskNumber,
                category: task.category,
                promptTitle: task.promptTitle,
                promptBody: task.promptBody,
                essay
              });
              setWritingFeedbacks((prev) => ({ ...prev, [task.taskNumber]: fb }));
              recordAIUsage();
              saveWritingReview(`${writingRes.examId}:task${task.taskNumber}`, fb);
              addScoreRecord({
                skill: 'writing',
                examId: writingRes.examId,
                examTitle:
                  writingRes.tasks.length > 1
                    ? `${writingRes.examTitle} (Task ${task.taskNumber})`
                    : writingRes.examTitle,
                band: fb.overallBand,
                wordCount: countWords(essay),
                mode: 'mock',
                details: {
                  essay,
                  taskNumber: task.taskNumber,
                  promptTitle: task.promptTitle,
                  writingFeedback: fb
                }
              });
            } catch (err: any) {
              setWritingErrors((prev) => ({
                ...prev,
                [task.taskNumber]: err?.message || 'Không thể chấm AI phần Writing lúc này.'
              }));
            }
          }
          setWritingGrading(false);
        })();
      }
    }

    const speakingRes = stepResults.speaking;
    if (speakingRes && speakingRes.skill === 'speaking') {
      const gradableQs = speakingRes.questions.filter((q) => Boolean(speakingRes.recordings[q.id]));
      if (gradableQs.length > 0) {
        setSpeakingGrading(true);
        (async () => {
          for (let i = 0; i < speakingRes.questions.length; i++) {
            const q = speakingRes.questions[i];
            const rec = speakingRes.recordings[q.id];
            if (!rec) continue;
            try {
              const fb = await gradeSpeakingWithAI({
                partNumber: q.partNumber,
                topicTitle: speakingRes.examTitle,
                question: q.question,
                cueBullets: q.cueBullets,
                audioBlob: rec.blob,
                durationSeconds: rec.durationSec
              });
              setSpeakingFeedbacks((prev) => ({ ...prev, [q.id]: fb }));
              recordAIUsage();
              addScoreRecord({
                skill: 'speaking',
                examId: speakingRes.examId,
                examTitle:
                  speakingRes.questions.length > 1
                    ? `${speakingRes.examTitle} (Câu ${i + 1})`
                    : speakingRes.examTitle,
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
              setSpeakingErrors((prev) => ({
                ...prev,
                [q.id]: err?.message || 'Không thể chấm AI phần Speaking lúc này.'
              }));
            }
          }
          setSpeakingGrading(false);
        })();
      }
    }
  }, [phase, stepResults, addScoreRecord, recordAIUsage, saveWritingReview]);

  if (!fullTest || !reading || !listening || !writing || !speaking) {
    return (
      <div className="min-h-screen bg-[#F7F4EE] p-6 flex items-center justify-center">
        <div className="max-w-md rounded-2xl border border-[#1F1B16]/[0.08] bg-[#FDFBF7] p-6 text-center shadow-card">
          <h2 className="text-lg font-medium text-[#1F1B16]">Không tìm thấy đủ 4 bài thi cho Full Test</h2>
          <p className="mt-2 text-sm text-[#5E554A]">
            Một trong các bài thi thành phần (L/R/W/S) đã bị xóa hoặc chưa được gắn.
          </p>
          <button
            onClick={() => {
              exitExamFullscreen();
              onExit();
            }}
            className="mt-5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] px-4 py-2 text-sm font-medium text-white"
          >
            Quay về thư viện Full Test
          </button>
        </div>
      </div>
    );
  }

  const currentSkill = skillOrder[stepIndex];
  const isLastStep = stepIndex >= skillOrder.length - 1;

  const handleFinishStep = (result?: FullTestStepResult) => {
    if (result) {
      setStepResults((prev) => ({ ...prev, [result.skill]: result }));
    }
    if (isLastStep) {
      exitExamFullscreen();
      setPhase('summary');
    } else {
      setBreakSecondsLeft(BREAK_SECONDS);
      setPhase('break');
    }
  };

  const handleSkipBreak = () => {
    setStepIndex((idx) => idx + 1);
    setBreakSecondsLeft(BREAK_SECONDS);
    setPhase('exam');
  };

  const handleAbortFullTest = () => {
    exitExamFullscreen();
    onExit();
  };

  const formatMMSS = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  if (phase === 'break') {
    const completedSkill = skillOrder[stepIndex];
    const nextSkill = skillOrder[stepIndex + 1];
    const NextIcon = SKILL_META[nextSkill].icon;
    const nextPalette = SKILL_PALETTE[nextSkill];
    const nextExam =
      nextSkill === 'reading'
        ? reading
        : nextSkill === 'listening'
          ? listening
          : nextSkill === 'writing'
            ? writing
            : speaking;

    return (
      <div className="fixed inset-0 z-50 bg-[#F7F4EE] flex items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] shadow-xl p-6 sm:p-8 space-y-6 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#F7FEE7] text-[#365314] border border-[#3F6212]/20 text-[12px] font-medium">
            <CheckCircle2 className="w-4 h-4" strokeWidth={1.5} />
            Đã nộp bài {stepIndex + 1}/{skillOrder.length}: {SKILL_META[completedSkill].label}
          </div>

          <div className="space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center mx-auto">
              <Coffee className="w-6 h-6" strokeWidth={1.5} />
            </div>
            <h2 className="text-[22px] font-medium text-[#1F1B16]">Thời gian nghỉ giữa giờ</h2>
            <p className="text-[13px] text-[#5E554A]">
              Hệ thống sẽ tự động chuyển sang kĩ năng tiếp theo khi hết 10 phút nghỉ, hoặc bạn có thể bắt đầu ngay. Kết quả sẽ hiển thị sau khi hoàn thành cả 4 kĩ năng.
            </p>
          </div>

          <div className="py-4 px-6 rounded-2xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] inline-flex items-center gap-3">
            <Clock className="w-5 h-5 text-[#B45309]" strokeWidth={1.5} />
            <span className="text-[36px] leading-none font-mono font-semibold tabular-nums text-[#1F1B16]">
              {formatMMSS(breakSecondsLeft)}
            </span>
          </div>

          <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 text-left flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: nextPalette.softBg, color: nextPalette.ink }}
            >
              <NextIcon className="w-5 h-5" strokeWidth={1.5} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[12px] text-[#7B7266]">
                Kĩ năng tiếp theo ({stepIndex + 2}/{skillOrder.length})
              </div>
              <div className="text-[14px] font-medium text-[#1F1B16] truncate">
                {SKILL_META[nextSkill].label}: {nextExam.title}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              onClick={handleAbortFullTest}
              className="h-10 px-4 rounded-xl border border-[#1F1B16]/[0.12] bg-[#F7F4EE] hover:bg-[#EFE9DF] text-[13px] font-medium text-[#5E554A] inline-flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" strokeWidth={1.5} /> Thoát Full Test
            </button>
            <button
              onClick={handleSkipBreak}
              className="h-10 px-5 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
            >
              Vào {SKILL_META[nextSkill].label} ngay <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'summary') {
    const readingRes = stepResults.reading?.skill === 'reading' ? stepResults.reading : undefined;
    const listeningRes = stepResults.listening?.skill === 'listening' ? stepResults.listening : undefined;
    const writingRes = stepResults.writing?.skill === 'writing' ? stepResults.writing : undefined;
    const speakingRes = stepResults.speaking?.skill === 'speaking' ? stepResults.speaking : undefined;

    const writingBandList = Object.values(writingFeedbacks).map((fb) => fb.overallBand);
    const writingAvgBand =
      writingBandList.length > 0
        ? roundIeltsBand(writingBandList.reduce((a, b) => a + b, 0) / writingBandList.length)
        : null;

    const speakingBandList = Object.values(speakingFeedbacks).map((fb) => fb.overallBand);
    const speakingAvgBand =
      speakingBandList.length > 0
        ? roundIeltsBand(speakingBandList.reduce((a, b) => a + b, 0) / speakingBandList.length)
        : null;

    const availableBands: number[] = [];
    if (readingRes) availableBands.push(readingRes.band);
    if (listeningRes) availableBands.push(listeningRes.band);
    if (writingAvgBand !== null) availableBands.push(writingAvgBand);
    if (speakingAvgBand !== null) availableBands.push(speakingAvgBand);

    const overallBand =
      availableBands.length > 0
        ? roundIeltsBand(availableBands.reduce((a, b) => a + b, 0) / availableBands.length)
        : null;

    const isGradingAny = writingGrading || speakingGrading;

    return (
      <div className="fixed inset-0 z-50 bg-[#F7F4EE] overflow-y-auto p-4 sm:p-8">
        <div className="max-w-3xl mx-auto rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] shadow-xl p-6 sm:p-8 space-y-6">
          {/* Header + Overall Band */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1F1B16]/[0.08]">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
                <Award className="w-6 h-6" strokeWidth={1.5} />
              </div>
              <div>
                <h2 className="text-[20px] font-medium text-[#1F1B16]">
                  Kết quả Full Test 4 Kĩ năng
                </h2>
                <p className="text-[13px] text-[#5E554A] mt-0.5">{fullTest.title}</p>
              </div>
            </div>

            <div className="px-5 py-3 rounded-2xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] text-center shrink-0">
              <div className="text-[11px] font-medium text-[#7B7266]">Overall Band</div>
              <div className="text-[28px] leading-tight font-mono font-semibold tabular-nums text-[#DC2626]">
                {overallBand !== null ? overallBand.toFixed(1) : '—'}
              </div>
            </div>
          </div>

          {isGradingAny && (
            <div className="rounded-xl bg-[#EEF2FF] border border-[#4338CA]/20 px-4 py-3 flex items-center gap-3 text-[13px] text-[#3730A3]">
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              <span>
                Đang tự động chấm điểm AI cho phần{' '}
                {writingGrading && speakingGrading
                  ? 'Writing & Speaking'
                  : writingGrading
                    ? 'Writing'
                    : 'Speaking'}
                ... Điểm sẽ cập nhật ngay bên dưới.
              </span>
            </div>
          )}

          {/* 4 Skills Results */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Reading */}
            <div
              style={SKILL_PALETTE.reading.topAccentStyle}
              className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] border-t-2 p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#3730A3]">
                  <BookOpen className="w-4 h-4" strokeWidth={1.5} /> Reading
                </span>
                <span className="text-[18px] font-mono font-semibold tabular-nums text-[#1F1B16]">
                  {readingRes ? readingRes.band.toFixed(1) : '—'}
                </span>
              </div>
              <div className="text-[12px] text-[#5E554A]">
                {readingRes
                  ? `Đúng ${readingRes.correctCount}/${readingRes.totalQuestions} câu`
                  : 'Chưa có dữ liệu bài làm.'}
              </div>
            </div>

            {/* Listening */}
            <div
              style={SKILL_PALETTE.listening.topAccentStyle}
              className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] border-t-2 p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#92400E]">
                  <Headphones className="w-4 h-4" strokeWidth={1.5} /> Listening
                </span>
                <span className="text-[18px] font-mono font-semibold tabular-nums text-[#1F1B16]">
                  {listeningRes ? listeningRes.band.toFixed(1) : '—'}
                </span>
              </div>
              <div className="text-[12px] text-[#5E554A]">
                {listeningRes
                  ? `Đúng ${listeningRes.correctCount}/${listeningRes.totalQuestions} câu`
                  : 'Chưa có dữ liệu bài làm.'}
              </div>
            </div>

            {/* Writing */}
            <div
              style={SKILL_PALETTE.writing.topAccentStyle}
              className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] border-t-2 p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#115E59]">
                  <PenTool className="w-4 h-4" strokeWidth={1.5} /> Writing (AI)
                </span>
                <span className="text-[18px] font-mono font-semibold tabular-nums text-[#1F1B16]">
                  {writingGrading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />
                  ) : writingAvgBand !== null ? (
                    writingAvgBand.toFixed(1)
                  ) : (
                    '—'
                  )}
                </span>
              </div>
              <div className="space-y-1.5 text-[12px] text-[#5E554A]">
                {writingRes?.tasks.map((t) => {
                  const fb = writingFeedbacks[t.taskNumber];
                  const err = writingErrors[t.taskNumber];
                  const wc = countWords(writingRes.essays[t.taskNumber] || '');
                  return (
                    <div key={t.taskNumber} className="rounded-lg bg-[#FDFBF7] p-2 border border-[#1F1B16]/[0.06]">
                      <div className="flex items-center justify-between font-medium text-[#1F1B16]">
                        <span>Task {t.taskNumber} ({wc} từ)</span>
                        {fb && <span className="font-mono text-[#0F766E]">Band {fb.overallBand.toFixed(1)}</span>}
                      </div>
                      {fb && <p className="text-[11px] text-[#5E554A] mt-1">{fb.overallSummaryVi}</p>}
                      {err && (
                        <p className="text-[11px] text-rose-700 mt-1 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" /> {err}
                        </p>
                      )}
                      {!fb && !err && !writingGrading && wc < 30 && (
                        <p className="text-[11px] text-[#7B7266] mt-0.5">Chưa đủ 30 từ để AI chấm.</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Speaking */}
            <div
              style={SKILL_PALETTE.speaking.topAccentStyle}
              className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] border-t-2 p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#9F1239]">
                  <Mic className="w-4 h-4" strokeWidth={1.5} /> Speaking (AI)
                </span>
                <span className="text-[18px] font-mono font-semibold tabular-nums text-[#1F1B16]">
                  {speakingGrading ? (
                    <Loader2 className="w-4 h-4 animate-spin text-[#BE123C]" />
                  ) : speakingAvgBand !== null ? (
                    speakingAvgBand.toFixed(1)
                  ) : (
                    '—'
                  )}
                </span>
              </div>
              <div className="space-y-1.5 text-[12px] text-[#5E554A]">
                {speakingRes?.questions.map((q, idx) => {
                  const fb = speakingFeedbacks[q.id];
                  const err = speakingErrors[q.id];
                  const hasRec = Boolean(speakingRes.recordings[q.id]);
                  return (
                    <div key={q.id} className="rounded-lg bg-[#FDFBF7] p-2 border border-[#1F1B16]/[0.06]">
                      <div className="flex items-center justify-between font-medium text-[#1F1B16]">
                        <span className="truncate pr-2">Part {q.partNumber} · Câu {idx + 1}</span>
                        {fb && <span className="font-mono text-[#BE123C] shrink-0">Band {fb.overallBand.toFixed(1)}</span>}
                      </div>
                      {fb && <p className="text-[11px] text-[#5E554A] mt-1">{fb.overallSummaryVi}</p>}
                      {err && (
                        <p className="text-[11px] text-rose-700 mt-1 flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3 shrink-0" /> {err}
                        </p>
                      )}
                      {!fb && !err && !speakingGrading && !hasRec && (
                        <p className="text-[11px] text-[#7B7266] mt-0.5">Chưa có bản ghi âm.</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3 pt-2 border-t border-[#1F1B16]/[0.08]">
            <span className="text-[12px] text-[#7B7266] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#5B21B6]" />
              Điểm các kĩ năng đã tự động lưu vào biểu đồ Trang chủ.
            </span>
            <div className="flex items-center gap-2.5">
              <button
                onClick={onExit}
                className="h-9 px-4 rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] hover:bg-[#EFE9DF] text-[13px] font-medium text-[#5E554A]"
              >
                Về thư viện Full Test
              </button>
              <button
                onClick={onNavigateDashboard}
                className="h-9 px-5 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13px] font-medium"
              >
                Xem kết quả tại Trang chủ
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const fullTestMeta: FullTestStepMeta = {
    stepIndex,
    totalSteps: skillOrder.length,
    testTitle: fullTest.title,
    isLastStep,
    onFinishStep: handleFinishStep
  };

  if (currentSkill === 'reading') {
    const config: CBTConfig = {
      mode: 'mock',
      durationMinutes: reading.defaultMinutes,
      showHints: false,
      shuffleQuestions: false
    };
    return (
      <ReadingCBT
        key={`ft-${fullTest.id}-reading`}
        exam={reading}
        config={config}
        fullTestMeta={fullTestMeta}
        onExit={handleAbortFullTest}
      />
    );
  }

  if (currentSkill === 'listening') {
    const config: CBTConfig = {
      mode: 'mock',
      durationMinutes: listening.defaultMinutes,
      showHints: false,
      shuffleQuestions: false
    };
    return (
      <ListeningCBT
        key={`ft-${fullTest.id}-listening`}
        exam={listening}
        config={config}
        fullTestMeta={fullTestMeta}
        onExit={handleAbortFullTest}
      />
    );
  }

  if (currentSkill === 'writing') {
    const config: CBTConfig = {
      mode: 'mock',
      durationMinutes: writing.defaultMinutes,
      showHints: false,
      shuffleQuestions: false
    };
    return (
      <WritingCBT
        key={`ft-${fullTest.id}-writing`}
        exam={writing}
        config={config}
        fullTestMeta={fullTestMeta}
        onExit={handleAbortFullTest}
      />
    );
  }

  const speakingConfig: CBTConfig = {
    mode: 'mock',
    durationMinutes: speaking.defaultMinutes,
    showHints: false,
    shuffleQuestions: false
  };
  return (
    <SpeakingCBT
      key={`ft-${fullTest.id}-speaking`}
      exam={speaking}
      config={speakingConfig}
      fullTestMeta={fullTestMeta}
      onExit={handleAbortFullTest}
    />
  );
};
