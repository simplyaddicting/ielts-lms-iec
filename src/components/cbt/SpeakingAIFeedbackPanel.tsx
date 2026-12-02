import React from 'react';
import {
  Sparkles,
  Award,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Wand2,
  Target,
  Volume2,
  Quote
} from 'lucide-react';
import { SpeakingAIFeedback } from '../../types';

interface SpeakingAIFeedbackPanelProps {
  partNumber: 1 | 2 | 3;
  feedback: SpeakingAIFeedback;
}

export const SpeakingAIFeedbackPanel: React.FC<SpeakingAIFeedbackPanelProps> = ({
  partNumber,
  feedback
}) => {
  const criteriaList = [
    { key: 'fc', title: 'Fluency & Coherence (FC)', data: feedback.criteria.fluencyCoherence },
    { key: 'lr', title: 'Lexical Resource (LR)', data: feedback.criteria.lexicalResource },
    { key: 'gra', title: 'Grammatical Range & Accuracy (GRA)', data: feedback.criteria.grammaticalRange },
    { key: 'pr', title: 'Pronunciation (PR)', data: feedback.criteria.pronunciation }
  ];

  const speakWord = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 0.9;
      window.speechSynthesis.speak(u);
    }
  };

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
                AI Nghe & Chấm Speaking ({feedback.modelUsed})
              </div>
              <h3 className="text-base font-extrabold leading-snug">
                Đánh giá chi tiết Speaking Part {partNumber}
              </h3>
              <p className="text-[11px] text-brand-100/90 mt-0.5">
                4 tiêu chí chấm thang nguyên chuẩn IELTS · Đã lưu điểm lên biểu đồ Trang chủ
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

      {/* Transcript Heard by AI */}
      {feedback.transcript && (
        <div className="rounded-2xl bg-[#FCFBFF] border border-brand-200 p-4 space-y-1.5">
          <div className="text-xs font-extrabold text-brand-800 flex items-center gap-1.5">
            <Quote className="w-4 h-4 text-accent-500" />
            Transcript AI nghe được từ bản ghi âm của bạn
          </div>
          <p className="text-xs sm:text-sm text-slate-700 leading-relaxed italic">
            “{feedback.transcript}”
          </p>
        </div>
      )}

      {/* 4 Whole-Band Criteria */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {criteriaList.map((item) => {
          const whole = Math.round(item.data.band);
          const pct = Math.min(100, Math.round((whole / 9) * 100));
          return (
            <div
              key={item.key}
              className="rounded-2xl bg-white border border-brand-100 p-4 shadow-soft space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-brand-950">{item.title}</span>
                <span className="px-2.5 py-0.5 rounded-lg bg-brand-600 text-white text-xs font-extrabold">
                  Band {whole}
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
                    <div key={idx} className="text-[11px] text-emerald-700 flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </div>
                  ))}
                </div>
              )}

              {item.data.weaknesses.length > 0 && (
                <div className="space-y-1">
                  {item.data.weaknesses.map((w, idx) => (
                    <div key={idx} className="text-[11px] text-amber-800 flex items-start gap-1.5">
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

      {/* Pronunciation & Intonation Notes */}
      {feedback.pronunciationNotes.length > 0 && (
        <div className="rounded-2xl bg-white border border-accent-200 p-4 sm:p-5 shadow-soft space-y-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-accent-700 flex items-center gap-1.5">
            <Volume2 className="w-4 h-4" />
            Ghi chú Phát âm, Trọng âm & Ngữ điệu ({feedback.pronunciationNotes.length})
          </div>
          <div className="space-y-2.5">
            {feedback.pronunciationNotes.map((note, idx) => (
              <div
                key={idx}
                className="rounded-xl bg-accent-50/50 border border-accent-200/70 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-extrabold text-brand-950 text-sm">
                    {note.wordOrPhrase}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakWord(note.wordOrPhrase)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-accent-200 text-[11px] font-bold text-accent-700 hover:bg-accent-100"
                  >
                    <Volume2 className="w-3.5 h-3.5" /> Nghe chuẩn
                  </button>
                </div>
                {note.issueVi && <div className="text-rose-700 font-medium">{note.issueVi}</div>}
                {note.tipVi && <div className="text-slate-600">Mẹo chỉnh: {note.tipVi}</div>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Grammar & Vocabulary Corrections */}
      {feedback.corrections.length > 0 && (
        <div className="rounded-2xl bg-white border border-brand-100 p-4 sm:p-5 shadow-soft space-y-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-brand-800">
            Sửa lỗi diễn đạt & Nâng cấp câu nói ({feedback.corrections.length})
          </div>
          <div className="space-y-2.5">
            {feedback.corrections.map((c, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-[#FCFBFF] p-3 text-xs space-y-1.5">
                <div className="rounded-lg bg-rose-50 border border-rose-200/80 px-2.5 py-1.5 text-rose-800 line-through">
                  {c.original}
                </div>
                <div className="flex items-start gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200/80 px-2.5 py-1.5 text-emerald-900 font-semibold">
                  <ArrowRight className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{c.improved}</span>
                </div>
                {c.issueVi && <p className="text-[11.5px] text-slate-600">{c.issueVi}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Action Plan */}
      {feedback.actionPlanVi.length > 0 && (
        <div className="rounded-2xl bg-accent-50/70 border border-accent-200 p-4 space-y-2">
          <div className="text-xs font-extrabold text-accent-800 flex items-center gap-1.5">
            <Target className="w-4 h-4 text-accent-600" />
            Ưu tiên luyện tập để tăng Band Speaking
          </div>
          <ul className="space-y-1.5 text-xs text-slate-700 list-disc pl-4">
            {feedback.actionPlanVi.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Upgraded Spoken Band 8.0 Answer */}
      {feedback.upgradedAnswer && (
        <div className="rounded-2xl bg-brand-50/70 border border-brand-200 p-4 sm:p-5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-brand-900 flex items-center gap-1.5">
              <Wand2 className="w-4 h-4 text-accent-500" />
              Câu trả lời nâng cấp Band 8.0+ (dựa trên ý của bạn)
            </div>
            <button
              type="button"
              onClick={() => speakWord(feedback.upgradedAnswer)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-brand-200 text-[11px] font-bold text-brand-700 hover:bg-brand-100"
            >
              <Volume2 className="w-3.5 h-3.5" /> Nghe mẫu
            </button>
          </div>
          <p className="text-xs sm:text-sm text-brand-950 leading-relaxed whitespace-pre-line">
            {feedback.upgradedAnswer}
          </p>
        </div>
      )}
    </div>
  );
};
