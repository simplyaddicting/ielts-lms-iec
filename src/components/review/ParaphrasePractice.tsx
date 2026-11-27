import React, { useState, useMemo } from 'react';
import {
  Repeat2,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  RotateCcw,
  BookOpen
} from 'lucide-react';
import { useApp } from '../../context/AppContext';

export const ParaphrasePractice: React.FC = () => {
  const { writingExams } = useApp();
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

  const current =
    filteredPrompts.find((p) => p.id === selectedId) || filteredPrompts[0];

  // Calculate simple lexical originality score (non-stopword overlap)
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
            Tự động lọc toàn bộ đề bài từ ngân hàng Writing để luyện viết lại mở bài ăn điểm Lexical Resource.
          </p>
        </div>

        {/* Filter Task 1 / Task 2 */}
        <div className="inline-flex bg-white p-1 rounded-xl border border-brand-100 shadow-soft self-start">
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

        {/* Right Practice Workspace (inspired by sketch #6) */}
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

            {/* Rounded Input + Submit Arrow like sketch #6 */}
            <div>
              <label className="block text-xs font-bold text-slate-600 mb-2">
                Viết câu Paraphrase của bạn:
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
                  onClick={() => userInput.trim() && setChecked(true)}
                  disabled={!userInput.trim()}
                  title="Kiểm tra & xem gợi ý"
                  className="absolute right-3 bottom-3 w-11 h-11 rounded-full bg-gradient-to-r from-brand-600 to-accent-500 text-white flex items-center justify-center shadow-glow-orange hover:scale-105 transition-transform disabled:opacity-40"
                >
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Feedback & Model Comparison */}
            {checked && analysis && (
              <div className="space-y-4 pt-2 border-t border-brand-100">
                <div className="rounded-2xl bg-gradient-to-r from-brand-50 to-accent-50 border border-brand-200 p-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Sparkles className="w-5 h-5 text-accent-500 shrink-0" />
                    <div>
                      <div className="text-sm font-extrabold text-brand-950">
                        Độ biến đổi từ vựng: {analysis.originalityPct}% ({analysis.wordCount} từ)
                      </div>
                      <div className="text-xs text-slate-600">
                        {analysis.repeatedWords.length > 0
                          ? `Các từ nội dung còn lặp lại từ đề gốc: ${analysis.repeatedWords.slice(0, 6).join(', ')}`
                          : 'Tuyệt vời! Bạn đã tránh lặp lại hầu hết từ khóa của đề gốc.'}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setUserInput('');
                      setChecked(false);
                    }}
                    className="text-xs font-bold text-brand-700 hover:underline inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Thử lại
                  </button>
                </div>

                {/* Key Upgrades */}
                <div className="rounded-2xl border border-slate-200 p-4 space-y-2.5">
                  <div className="text-xs font-extrabold uppercase tracking-wider text-brand-700">
                    Gợi ý nâng cấp cụm từ từ đề gốc
                  </div>
                  <div className="space-y-2">
                    {current.models.keyUpgrades.map((u, idx) => (
                      <div key={idx} className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-600 line-through">
                          {u.original}
                        </span>
                        <ArrowRight className="w-3.5 h-3.5 text-accent-500" />
                        <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-bold border border-emerald-200">
                          {u.upgraded}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Band 7 & 8 Models */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-brand-50/50 border border-brand-100 p-4">
                    <div className="text-xs font-extrabold text-brand-700 mb-1.5 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" /> Câu mẫu Band 7.0
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">{current.models.band7}</p>
                  </div>
                  <div className="rounded-2xl bg-accent-50/60 border border-accent-200 p-4">
                    <div className="text-xs font-extrabold text-accent-700 mb-1.5 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" /> Câu mẫu Band 8.0+
                    </div>
                    <p className="text-xs text-slate-800 leading-relaxed">{current.models.band8}</p>
                  </div>
                </div>

                <div className="text-[11px] text-slate-400 italic">
                  * Tính năng AI nhận xét ngữ pháp & sửa trực tiếp câu Paraphrase của bạn sẽ được mở khóa ở Bước 3.
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
