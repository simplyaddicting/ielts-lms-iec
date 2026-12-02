import React from 'react';
import {
  Sparkles,
  Award,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Wand2,
  Target
} from 'lucide-react';
import { WritingAIFeedback } from '../../types';

interface WritingAIFeedbackPanelProps {
  taskNumber: 1 | 2;
  feedback: WritingAIFeedback;
}

const CATEGORY_STYLE: Record<string, string> = {
  Grammar: 'bg-rose-100 text-rose-700',
  Vocabulary: 'bg-brand-100 text-brand-700',
  Coherence: 'bg-sky-100 text-sky-700',
  Task: 'bg-accent-100 text-accent-700'
};

export const WritingAIFeedbackPanel: React.FC<WritingAIFeedbackPanelProps> = ({
  taskNumber,
  feedback
}) => {
  const criteriaList = [
    {
      key: 'ta',
      title: taskNumber === 1 ? 'Task Achievement (TA)' : 'Task Response (TR)',
      data: feedback.criteria.taskResponse
    },
    {
      key: 'cc',
      title: 'Coherence & Cohesion (CC)',
      data: feedback.criteria.coherenceCohesion
    },
    {
      key: 'lr',
      title: 'Lexical Resource (LR)',
      data: feedback.criteria.lexicalResource
    },
    {
      key: 'gra',
      title: 'Grammatical Range & Accuracy (GRA)',
      data: feedback.criteria.grammaticalRange
    }
  ];

  return (
    <div className="space-y-5">
      {/* Overall Band Banner */}
      <div className="rounded-2xl bg-gradient-to-br from-brand-900 via-brand-700 to-accent-600 text-white p-5 shadow-glow-purple">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-16 h-16 rounded-2xl bg-white/15 backdrop-blur border border-white/25 flex flex-col items-center justify-center shrink-0">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand-100">
                Band
              </span>
              <span className="text-2xl font-extrabold text-amber-300 leading-none">
                {feedback.overallBand.toFixed(1)}
              </span>
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold bg-white/15 px-2.5 py-0.5 rounded-full mb-1">
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                AI Chấm chuẩn IELTS ({feedback.modelUsed})
              </div>
              <h3 className="text-base font-extrabold leading-snug">
                Đánh giá chi tiết Writing Task {taskNumber}
              </h3>
              <p className="text-[11px] text-brand-100/90 mt-0.5">
                Điểm AI tham khảo theo IELTS Public Band Descriptors · Đã lưu lên biểu đồ Trang chủ
              </p>
            </div>
          </div>
          <Award className="w-8 h-8 text-amber-300/90 hidden sm:block" />
        </div>

        {feedback.overallSummaryVi && (
          <p className="mt-4 pt-3.5 border-t border-white/15 text-xs sm:text-[13px] text-brand-50 leading-relaxed">
            {feedback.overallSummaryVi}
          </p>
        )}
      </div>

      {/* 4 Criteria Breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {criteriaList.map((item) => {
          const pct = Math.min(100, Math.round((item.data.band / 9) * 100));
          return (
            <div
              key={item.key}
              className="rounded-2xl bg-white border border-brand-100 p-4 shadow-soft space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-brand-950">{item.title}</span>
                <span className="px-2.5 py-0.5 rounded-lg bg-brand-600 text-white text-xs font-extrabold">
                  Band {Math.round(item.data.band)}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-brand-50 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-brand-600 to-accent-500 rounded-full"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{item.data.commentVi}</p>

              {item.data.strengths.length > 0 && (
                <div className="space-y-1 pt-1">
                  {item.data.strengths.map((s, idx) => (
                    <div
                      key={idx}
                      className="text-[11px] text-emerald-700 flex items-start gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              )}

              {item.data.weaknesses.length > 0 && (
                <div className="space-y-1">
                  {item.data.weaknesses.map((w, idx) => (
                    <div
                      key={idx}
                      className="text-[11px] text-amber-800 flex items-start gap-1.5"
                    >
                      <AlertCircle className="w-3.5 h-3.5 text-accent-500 shrink-0 mt-0.5" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Action Plan */}
      {feedback.actionPlanVi.length > 0 && (
        <div className="rounded-2xl bg-accent-50/70 border border-accent-200 p-4 space-y-2">
          <div className="text-xs font-extrabold text-accent-800 flex items-center gap-1.5">
            <Target className="w-4 h-4 text-accent-600" />
            Ưu tiên cải thiện để lên Band tiếp theo
          </div>
          <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
            {feedback.actionPlanVi.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Sentence-by-sentence Corrections */}
      {feedback.corrections.length > 0 && (
        <div className="rounded-2xl bg-white border border-brand-100 p-4 sm:p-5 shadow-soft space-y-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-brand-800">
            Sửa lỗi trực tiếp & Nâng cấp câu ({feedback.corrections.length} gợi ý)
          </div>
          <div className="space-y-3">
            {feedback.corrections.map((c, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-slate-200/90 bg-[#FCFBFF] p-3.5 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-slate-400">Gợi ý #{idx + 1}</span>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${
                      CATEGORY_STYLE[c.category] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {c.category}
                  </span>
                </div>
                <div className="rounded-lg bg-rose-50 border border-rose-200/80 px-3 py-2 text-rose-800 line-through decoration-rose-400">
                  {c.original}
                </div>
                <div className="flex items-start gap-2 rounded-lg bg-emerald-50 border border-emerald-200/80 px-3 py-2 text-emerald-900 font-semibold">
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{c.improved}</span>
                </div>
                {c.issueVi && (
                  <p className="text-[11.5px] text-slate-600 leading-relaxed pl-1">
                    {c.issueVi}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Upgraded Band 8.0 Paragraph */}
      {feedback.upgradedParagraph && (
        <div className="rounded-2xl bg-brand-50/70 border border-brand-200 p-4 sm:p-5 space-y-2">
          <div className="text-xs font-extrabold text-brand-900 flex items-center gap-1.5">
            <Wand2 className="w-4 h-4 text-accent-500" />
            Đoạn văn nâng cấp Band 8.0+ (dựa trên ý tưởng của chính bạn)
          </div>
          <p className="text-xs sm:text-sm text-brand-950 leading-relaxed whitespace-pre-line">
            {feedback.upgradedParagraph}
          </p>
        </div>
      )}
    </div>
  );
};
