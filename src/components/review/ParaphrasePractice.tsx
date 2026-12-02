import React, { useState, useMemo } from 'react';
import {
  Repeat2,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  RotateCcw,
  BookOpen,
  Loader2,
  AlertTriangle,
  XCircle,
  Wand2
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { reviewParaphraseWithAI } from '../../lib/aiClient';
import { ParaphraseAIFeedback } from '../../types';

export const ParaphrasePractice: React.FC = () => {
  const { writingExams, aiUsage, recordAIUsage } = useApp();

  // Flatten all Writing tasks across all exams
  const allPrompts = useMemo(
    () =>
      writingExams.flatMap((exam) =>
        exam.tasks.map((task) => ({
          id: `${exam.id}-t${task.taskNumber}`,
          examTitle: exam.title,
          taskNumber: task.taskNumber,
          category: task.category,
          promptBody: task.promptBody,
          models: task.paraphraseModels
        }))
      ),
    [writingExams]
  );

  const [taskFilter, setTaskFilter] = useState<'all' | 1 | 2>('all');
  const filteredPrompts = useMemo(
    () =>
      taskFilter === 'all'
        ? allPrompts
        : allPrompts.filter((p) => p.taskNumber === taskFilter),
    [allPrompts, taskFilter]
  );

  const [selectedId, setSelectedId] = useState<string>(allPrompts[0]?.id || '');
  const [userInput, setUserInput] = useState('');
  const [checked, setChecked] = useState(false);

  // AI review state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiFeedback, setAiFeedback] = useState<ParaphraseAIFeedback | null>(null);
  const [aiError, setAiError] = useState('');

  const current =
    filteredPrompts.find((p) => p.id === selectedId) || filteredPrompts[0];

  // Instant lexical originality score
  const analysis = useMemo(() => {
    if (!current || !userInput.trim()) return null;
    const stopWords = new Set([
      'the', 'a', 'an', 'of', 'in', 'to', 'on', 'for', 'and', 'or', 'is', 'are', 'that', 'this', 'with', 'from', 'by', 'as', 'be', 'it'
    ]);
    const tokenize = (s: string) =>
      s
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, '')
        .split(/\s+/)
        .filter((w) => w.length > 2 && !stopWords.has(w));

    const origTokens = new Set(tokenize(current.promptBody));
    const userTokens = tokenize(userInput);
    const repeated = userTokens.filter((w) => origTokens.has(w));
    const originalityPct =
      userTokens.length === 0
        ? 0
        : Math.max(0, Math.round((1 - repeated.length / userTokens.length) * 100));

    return {
      wordCount: userInput.trim().split(/\s+/).length,
      originalityPct,
      repeatedWords: Array.from(new Set(repeated))
    };
  }, [current, userInput]);

  const handleSelectPrompt = (id: string) => {
    setSelectedId(id);
    setUserInput('');
    setChecked(false);
    setAiFeedback(null);
    setAiError('');
  };

  const handleSubmitParaphrase = async () => {
    if (!current || !userInput.trim()) return;
    setChecked(true);
    setAiLoading(true);
    setAiFeedback(null);
    setAiError('');

    try {
      const res = await reviewParaphraseWithAI({
        taskNumber: current.taskNumber,
        category: current.category,
        originalPrompt: current.promptBody,
        userParaphrase: userInput.trim()
      });
      setAiFeedback(res);
      recordAIUsage();
    } catch (err: any) {
      setAiError(err?.message || 'Không thể kết nối AI nhận xét lúc này.');
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-950 flex items-center gap-2.5">
            <Repeat2 className="w-6 h-6 text-brand-600" />
            Luyện tập Paraphrase đề bài Writing
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Tự động lọc toàn bộ đề bài từ kho Writing kèm <strong>AI nhận xét trực tiếp</strong> độ chuẩn nghĩa, ngữ pháp & từ vựng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start">
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-brand-100 text-xs font-bold text-brand-700 shadow-soft">
            <Sparkles className="w-3.5 h-3.5 text-accent-500" />
            AI hôm nay: {aiUsage.usedToday} lượt
          </span>
          {/* Filter Task 1 / Task 2 */}
          <div className="inline-flex bg-white p-1 rounded-xl border border-brand-100 shadow-soft">
            {(
              [
                { id: 'all', label: `Tất cả (${allPrompts.length})` },
                { id: 1, label: 'Task 1' },
                { id: 2, label: 'Task 2' }
              ] as const
            ).map((t) => (
              <button
                key={String(t.id)}
                onClick={() => {
                  setTaskFilter(t.id);
                  setChecked(false);
                  setUserInput('');
                  setAiFeedback(null);
                  setAiError('');
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  taskFilter === t.id
                    ? 'bg-brand-600 text-white'
                    : 'text-slate-600 hover:text-brand-800'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left List of Writing Prompts */}
        <div className="lg:col-span-4 space-y-2.5">
          {filteredPrompts.map((p) => {
            const active = current?.id === p.id;
            return (
              <button
                key={p.id}
                onClick={() => handleSelectPrompt(p.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-all ${
                  active
                    ? 'border-brand-600 bg-brand-50/70 shadow-soft'
                    : 'border-brand-100 bg-white hover:border-brand-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1.5">
                  <span className="px-2 py-0.5 rounded-md bg-brand-700 text-white text-[10px] font-bold">
                    Task {p.taskNumber}
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-accent-100 text-accent-700 text-[10px] font-bold">
                    {p.category}
                  </span>
                </div>
                <div className="text-xs font-bold text-brand-950 line-clamp-2">
                  {p.examTitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Practice Workspace (matching sketch #6: Prompt -> Input -> AI nhận xét) */}
        {current && (
          <div className="lg:col-span-8 rounded-3xl bg-white p-6 sm:p-8 border border-brand-100 shadow-card space-y-6">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-accent-500" />
                Nhìn đề bài gốc ({`Task ${current.taskNumber} · ${current.category}`})
              </div>
              <div className="rounded-2xl bg-brand-50/70 border border-brand-200/80 p-5 text-sm sm:text-base font-medium text-brand-950 leading-relaxed">
                “{current.promptBody}”
              </div>
            </div>

            {/* Rounded Input + Submit Arrow */}
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2">
                Viết câu Paraphrase của bạn rồi nhấn nút mũi tên để AI nhận xét:
              </label>
              <div className="relative">
                <textarea
                  rows={3}
                  value={userInput}
                  onChange={(e) => setUserInput(e.target.value)}
                  placeholder="Nhập câu viết lại bằng từ vựng và cấu trúc ngữ pháp khác..."
                  className="w-full rounded-2xl border-2 border-brand-200 focus:border-brand-600 px-4 py-3.5 pr-16 text-sm text-slate-800 focus:outline-none transition-colors"
                />
                <button
                  onClick={handleSubmitParaphrase}
                  disabled={!userInput.trim() || aiLoading}
                  title="Gửi để AI nhận xét"
                  className="absolute right-3 bottom-3 w-11 h-11 rounded-full bg-gradient-to-r from-brand-600 to-accent-500 text-white flex items-center justify-center shadow-glow-orange hover:scale-105 transition-transform disabled:opacity-40"
                >
                  {aiLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <ArrowRight className="w-5 h-5" />
                  )}
                </button>
              </div>
            </div>

            {/* Feedback & AI Review Section */}
            {checked && analysis && (
              <div className="space-y-4 pt-2 border-t border-brand-100">
                {/* AI Review Card */}
                {aiLoading && (
                  <div className="rounded-2xl bg-brand-50 border border-brand-200 p-5 flex items-center gap-3 text-brand-900">
                    <Loader2 className="w-5 h-5 text-brand-600 animate-spin shrink-0" />
                    <div className="text-xs font-bold">
                      AI đang kiểm tra độ sát nghĩa, ngữ pháp và cách dùng từ câu Paraphrase của bạn...
                    </div>
                  </div>
                )}

                {aiError && !aiLoading && (
                  <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2 text-xs text-rose-800">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{aiError}</span>
                    </div>
                    <button
                      onClick={handleSubmitParaphrase}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold shrink-0"
                    >
                      Thử lại
                    </button>
                  </div>
                )}

                {aiFeedback && !aiLoading && (
                  <div className="rounded-2xl border-2 border-brand-300 bg-gradient-to-br from-brand-50/80 via-white to-accent-50/50 p-5 space-y-4 shadow-soft">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-brand-700 to-accent-500 text-white font-extrabold text-sm shadow-sm">
                          {aiFeedback.scoreOutOf10}/10 · Band {aiFeedback.estimatedBand.toFixed(1)}
                        </div>
                        {aiFeedback.meaningPreserved ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Giữ đúng nghĩa đề gốc
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-700 text-[11px] font-bold">
                            <XCircle className="w-3.5 h-3.5" /> Bị lệch / thiếu ý đề gốc
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-bold text-slate-400">
                        AI: {aiFeedback.modelUsed}
                      </span>
                    </div>

                    <p className="text-xs sm:text-[13px] text-brand-950 leading-relaxed font-medium">
                      {aiFeedback.feedbackVi}
                    </p>

                    {aiFeedback.issues.length > 0 && (
                      <div className="space-y-2">
                        <div className="text-[11px] font-extrabold uppercase tracking-wider text-rose-700">
                          Điểm cần chỉnh sửa trong câu của bạn
                        </div>
                        {aiFeedback.issues.map((iss, i) => (
                          <div
                            key={i}
                            className="rounded-xl bg-white border border-slate-200 p-3 text-xs space-y-1"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 line-through">
                                {iss.original}
                              </span>
                              <ArrowRight className="w-3.5 h-3.5 text-accent-500" />
                              <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 font-bold">
                                {iss.fix}
                              </span>
                            </div>
                            {iss.reasonVi && (
                              <div className="text-[11px] text-slate-500">{iss.reasonVi}</div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                      {aiFeedback.improvedFromYours && (
                        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5">
                          <div className="text-[11px] font-extrabold text-emerald-800 mb-1 flex items-center gap-1">
                            <Wand2 className="w-3.5 h-3.5" /> Nâng cấp từ chính câu của bạn
                          </div>
                          <p className="text-xs text-slate-800 leading-relaxed">
                            {aiFeedback.improvedFromYours}
                          </p>
                        </div>
                      )}
                      {aiFeedback.alternativeBand8 && (
                        <div className="rounded-xl bg-brand-50/70 border border-brand-200 p-3.5">
                          <div className="text-[11px] font-extrabold text-brand-800 mb-1 flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-accent-500" /> Gợi ý tự nhiên Band 8.0+
                          </div>
                          <p className="text-xs text-slate-800 leading-relaxed">
                            {aiFeedback.alternativeBand8}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Instant Lexical Overlap Meter */}
                <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Sparkles className="w-5 h-5 text-brand-600 shrink-0" />
                    <div>
                      <div className="text-xs font-extrabold text-brand-950">
                        Độ biến đổi từ vựng: {analysis.originalityPct}% ({analysis.wordCount} từ)
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {analysis.repeatedWords.length > 0
                          ? `Từ nội dung còn lặp lại từ đề gốc: ${analysis.repeatedWords.slice(0, 6).join(', ')}`
                          : 'Tuyệt vời! Bạn đã tránh lặp lại hầu hết từ khóa của đề gốc.'}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setUserInput('');
                      setChecked(false);
                      setAiFeedback(null);
                      setAiError('');
                    }}
                    className="text-xs font-bold text-brand-700 hover:underline inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Thử lại
                  </button>
                </div>

                {/* Key Upgrades + Static Band Models */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-brand-50/50 border border-brand-100 p-4">
                    <div className="text-xs font-extrabold text-brand-700 mb-1.5 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Câu mẫu trung tâm (Band 7.0)
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{current.models.band7}</p>
                  </div>
                  <div className="rounded-2xl bg-accent-50/60 border border-accent-200 p-4">
                    <div className="text-xs font-extrabold text-accent-700 mb-1.5 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" /> Câu mẫu trung tâm (Band 8.0+)
                    </div>
                    <p className="text-xs text-slate-800 leading-relaxed">{current.models.band8}</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
