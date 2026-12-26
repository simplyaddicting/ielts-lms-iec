import React from 'react';
import { Check, AlertTriangle, ArrowRight } from 'lucide-react';
import { WritingAIFeedback } from '../../types';

interface WritingAIFeedbackPanelProps {
  taskNumber: 1 | 2;
  feedback: WritingAIFeedback;
}

const CATEGORY_LABEL: Record<string, string> = {
  Grammar: 'Ngữ pháp',
  Vocabulary: 'Từ vựng',
  Coherence: 'Mạch lạc',
  Task: 'Yêu cầu đề'
};

export const WritingAIFeedbackPanel: React.FC<WritingAIFeedbackPanelProps> = ({
  taskNumber,
  feedback
}) => {
  const criteriaList = [
    {
      key: 'ta',
      code: taskNumber === 1 ? 'TA' : 'TR',
      title: taskNumber === 1 ? 'Task Achievement' : 'Task Response',
      data: feedback.criteria.taskResponse
    },
    {
      key: 'cc',
      code: 'CC',
      title: 'Coherence & Cohesion',
      data: feedback.criteria.coherenceCohesion
    },
    {
      key: 'lr',
      code: 'LR',
      title: 'Lexical Resource',
      data: feedback.criteria.lexicalResource
    },
    {
      key: 'gra',
      code: 'GRA',
      title: 'Grammatical Range & Accuracy',
      data: feedback.criteria.grammaticalRange
    }
  ];

  return (
    <div className="space-y-6 text-[#1F1B16]">
      {/* Examiner Score Sheet Header */}
      <section className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1F1B16]/[0.08]">
          <div className="space-y-1">
            <div className="text-[12px] font-mono text-[#7B7266]">
              Phiếu đánh giá · Writing Task {taskNumber}
            </div>
            <h2 className="text-[18px] font-medium text-[#1F1B16] leading-snug">
              Nhận xét theo tiêu chí IELTS
            </h2>
            <p className="text-[12px] text-[#7B7266]">
              Thang điểm nguyên từng tiêu chí · Đã lưu vào lịch sử tiến độ
            </p>
          </div>

          <div className="flex items-baseline gap-3 px-4 py-3 rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] self-start sm:self-auto shrink-0">
            <span className="text-[12px] text-[#5E554A]">Band tổng</span>
            <span className="text-[32px] leading-none font-semibold font-mono tabular-nums text-[#5B21B6]">
              {feedback.overallBand.toFixed(1)}
            </span>
          </div>
        </div>

        {/* Compact 4-Band Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {criteriaList.map((item) => {
            const whole = Math.round(item.data.band);
            const pct = Math.min(100, Math.round((whole / 9) * 100));
            return (
              <div
                key={item.key}
                className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.06] p-3 space-y-2"
              >
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[12px] font-medium text-[#5E554A]">{item.code}</span>
                  <span className="text-[16px] font-semibold font-mono tabular-nums text-[#1F1B16]">
                    {whole}.0
                  </span>
                </div>
                <div className="h-1.5 rounded-full bg-[#1F1B16]/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#5B21B6]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {feedback.overallSummaryVi && (
          <p className="text-[14px] text-[#5E554A] leading-relaxed">
            {feedback.overallSummaryVi}
          </p>
        )}
      </section>

      {/* Detailed 4 Criteria */}
      <section className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] divide-y divide-[#1F1B16]/[0.08]">
        {criteriaList.map((item) => {
          const whole = Math.round(item.data.band);
          return (
            <div key={item.key} className="p-5 space-y-3">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[14px] font-medium text-[#1F1B16]">
                  {item.title} <span className="text-[#7B7266] font-mono text-[12px]">({item.code})</span>
                </h3>
                <span className="text-[14px] font-semibold font-mono tabular-nums text-[#5B21B6]">
                  Band {whole}
                </span>
              </div>

              <p className="text-[13px] text-[#5E554A] leading-relaxed">{item.data.commentVi}</p>

              {(item.data.strengths.length > 0 || item.data.weaknesses.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                  {item.data.strengths.length > 0 && (
                    <div className="space-y-1.5">
                      {item.data.strengths.map((s, idx) => (
                        <div key={idx} className="text-[12px] text-[#15803D] flex items-start gap-2">
                          <Check className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                          <span className="leading-relaxed">{s}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {item.data.weaknesses.length > 0 && (
                    <div className="space-y-1.5">
                      {item.data.weaknesses.map((w, idx) => (
                        <div key={idx} className="text-[12px] text-[#B45309] flex items-start gap-2">
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.5} />
                          <span className="leading-relaxed">{w}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Action Plan */}
      {feedback.actionPlanVi.length > 0 && (
        <section className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 space-y-3">
          <h3 className="text-[14px] font-medium text-[#1F1B16]">
            Ưu tiên cải thiện cho lần viết tiếp theo
          </h3>
          <ol className="space-y-2 text-[13px] text-[#5E554A]">
            {feedback.actionPlanVi.map((step, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="text-[12px] font-mono tabular-nums text-[#7B7266] w-4 shrink-0 pt-0.5">
                  {i + 1}.
                </span>
                <span className="leading-relaxed">{step}</span>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Sentence-by-sentence Corrections */}
      {feedback.corrections.length > 0 && (
        <section className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[14px] font-medium text-[#1F1B16]">
              Sửa lỗi trực tiếp & nâng cấp diễn đạt
            </h3>
            <span className="text-[12px] font-mono tabular-nums text-[#7B7266]">
              {feedback.corrections.length} điểm sửa
            </span>
          </div>

          <div className="divide-y divide-[#1F1B16]/[0.08]">
            {feedback.corrections.map((c, idx) => (
              <div key={idx} className="py-4 first:pt-0 last:pb-0 space-y-2.5 text-[13px]">
                <div className="flex items-center justify-between gap-2 text-[12px]">
                  <span className="font-mono tabular-nums text-[#7B7266]">Mục {idx + 1}</span>
                  <span className="px-2 py-0.5 rounded-md bg-[#EFE9DF] text-[#5E554A] font-medium">
                    {CATEGORY_LABEL[c.category] || c.category}
                  </span>
                </div>

                <div className="rounded-lg bg-[#FEF2F2]/70 border border-[#DC2626]/15 px-3 py-2 text-[#991B1B] line-through decoration-[#DC2626]/50 leading-relaxed">
                  {c.original}
                </div>

                <div className="flex items-start gap-2 rounded-lg bg-[#F0FDF4]/80 border border-[#16A34A]/20 px-3 py-2 text-[#14532D] font-medium leading-relaxed">
                  <ArrowRight className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span>{c.improved}</span>
                </div>

                {c.issueVi && (
                  <p className="text-[12px] text-[#5E554A] leading-relaxed">{c.issueVi}</p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Upgraded Reference Paragraph */}
      {feedback.upgradedParagraph && (
        <section className="rounded-2xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-5 space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[14px] font-medium text-[#1F1B16]">
              Đoạn viết tham khảo mức Band 8.0
            </h3>
            <span className="text-[12px] text-[#7B7266]">Giữ nguyên ý tưởng bài làm của bạn</span>
          </div>
          <p className="text-[14px] text-[#1F1B16] leading-relaxed whitespace-pre-line">
            {feedback.upgradedParagraph}
          </p>
        </section>
      )}
    </div>
  );
};
