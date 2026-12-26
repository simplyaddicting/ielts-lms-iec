import React, { useState } from 'react';
import { Check, AlertTriangle, ArrowRight, Volume2 } from 'lucide-react';
import { SpeakingAIFeedback, SpeakingWordPronunciation } from '../../types';

interface SpeakingAIFeedbackPanelProps {
  partNumber: 1 | 2 | 3;
  feedback: SpeakingAIFeedback;
}

export const SpeakingAIFeedbackPanel: React.FC<SpeakingAIFeedbackPanelProps> = ({
  partNumber,
  feedback
}) => {
  const wordAnalysis = feedback.wordAnalysis || [];
  const defaultSelectedIdx = wordAnalysis.findIndex((w) => w.status !== 'good');
  const [selectedWordIdx, setSelectedWordIdx] = useState<number>(
    defaultSelectedIdx >= 0 ? defaultSelectedIdx : 0
  );

  const criteriaList = [
    { key: 'fc', code: 'FC', title: 'Fluency & Coherence', data: feedback.criteria.fluencyCoherence },
    { key: 'lr', code: 'LR', title: 'Lexical Resource', data: feedback.criteria.lexicalResource },
    { key: 'gra', code: 'GRA', title: 'Grammatical Range & Accuracy', data: feedback.criteria.grammaticalRange },
    { key: 'pr', code: 'PR', title: 'Pronunciation', data: feedback.criteria.pronunciation }
  ];

  const speakWord = (text: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 0.88;
      window.speechSynthesis.speak(u);
    }
  };

  const wordCounts = {
    good: wordAnalysis.filter((w) => w.status === 'good').length,
    minor: wordAnalysis.filter((w) => w.status === 'minor').length,
    error: wordAnalysis.filter((w) => w.status === 'error').length
  };

  const activeWord: SpeakingWordPronunciation | undefined =
    wordAnalysis[selectedWordIdx] || wordAnalysis[0];

  const statusMeta = (status: SpeakingWordPronunciation['status']) => {
    if (status === 'error') {
      return {
        label: 'Cần sửa phát âm / trọng âm',
        chipClass: 'bg-[#FEF2F2] text-[#991B1B] border-[#DC2626]/30 underline decoration-[#DC2626] decoration-2 underline-offset-4',
        dotColor: '#DC2626'
      };
    }
    if (status === 'minor') {
      return {
        label: 'Chưa thật rõ / cần chú ý',
        chipClass: 'bg-[#FFFBEB] text-[#92400E] border-[#B45309]/30 underline decoration-[#D97706] decoration-dashed underline-offset-4',
        dotColor: '#D97706'
      };
    }
    return {
      label: 'Phát âm rõ & đúng trọng âm',
      chipClass: 'bg-[#FDFBF7] text-[#1F1B16] border-[#1F1B16]/[0.08] hover:border-[#1F1B16]/25',
      dotColor: '#15803D'
    };
  };

  return (
    <div className="space-y-6 text-[#1F1B16]">
      {/* Examiner Score Sheet Header */}
      <section className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1F1B16]/[0.08]">
          <div className="space-y-1">
            <div className="text-[12px] font-mono text-[#7B7266]">
              Phiếu đánh giá · Speaking Part {partNumber}
            </div>
            <h2 className="text-[18px] font-medium text-[#1F1B16] leading-snug">
              Kết quả đánh giá kỹ năng nói
            </h2>
            <p className="text-[12px] text-[#7B7266]">
              4 tiêu chí thang nguyên chuẩn IELTS · Đã lưu vào lịch sử tiến độ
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

      {/* Word-by-Word Pronunciation & Stress Analysis */}
      {wordAnalysis.length > 0 ? (
        <section className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[14px] font-medium text-[#1F1B16]">
                Phân tích phát âm & trọng âm từng từ
              </h3>
              <p className="text-[12px] text-[#7B7266] mt-0.5">
                Bấm vào bất kỳ từ nào để nghe phát âm chuẩn và xem phiên âm IPA, vị trí trọng âm
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[12px] font-mono tabular-nums text-[#5E554A]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#15803D]" /> Rõ ({wordCounts.good})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#D97706]" /> Chú ý ({wordCounts.minor})
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#DC2626]" /> Lỗi ({wordCounts.error})
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.06] p-4 flex flex-wrap gap-1.5 leading-relaxed">
            {wordAnalysis.map((item, idx) => {
              const meta = statusMeta(item.status);
              const isSelected = idx === selectedWordIdx;
              return (
                <button
                  key={`${item.word}-${idx}`}
                  type="button"
                  onClick={() => {
                    setSelectedWordIdx(idx);
                    speakWord(item.word);
                  }}
                  className={`px-2 py-1 rounded-md border text-[13px] font-medium transition-colors ${meta.chipClass} ${
                    isSelected ? 'ring-2 ring-[#5B21B6] ring-offset-1' : ''
                  }`}
                >
                  {item.word}
                </button>
              );
            })}
          </div>

          {activeWord && (
            <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="text-[16px] font-semibold text-[#1F1B16]">{activeWord.word}</span>
                  {activeWord.ipa && (
                    <span className="text-[13px] font-mono text-[#5B21B6]">{activeWord.ipa}</span>
                  )}
                  {activeWord.stress && (
                    <span className="px-2 py-0.5 rounded bg-[#EFE9DF] text-[12px] font-mono text-[#1F1B16]">
                      Trọng âm: {activeWord.stress}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 text-[12px] text-[#5E554A]">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: statusMeta(activeWord.status).dotColor }}
                  />
                  <span>{activeWord.noteVi || statusMeta(activeWord.status).label}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => speakWord(activeWord.word)}
                className="h-8 px-3 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[12px] font-medium text-[#1F1B16] inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center transition-colors"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#5E554A]" strokeWidth={1.5} />
                Nghe chuẩn
              </button>
            </div>
          )}
        </section>
      ) : feedback.transcript ? (
        <section className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 space-y-2">
          <h3 className="text-[13px] font-medium text-[#5E554A]">Nội dung ghi âm nghe được</h3>
          <p className="text-[14px] text-[#1F1B16] leading-relaxed">{feedback.transcript}</p>
        </section>
      ) : null}

      {/* Full Transcript (when wordAnalysis is shown, keep full transcript cleanly accessible below) */}
      {wordAnalysis.length > 0 && feedback.transcript && (
        <section className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 space-y-2">
          <h3 className="text-[13px] font-medium text-[#5E554A]">Nguyên văn bản ghi âm</h3>
          <p className="text-[14px] text-[#1F1B16] leading-relaxed">{feedback.transcript}</p>
        </section>
      )}

      {/* 4 Detailed Criteria */}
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

      {/* Recurring Pronunciation & Stress Notes */}
      {feedback.pronunciationNotes.length > 0 && (
        <section className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[14px] font-medium text-[#1F1B16]">
              Điểm cần chỉnh về phát âm, trọng âm & ngữ điệu
            </h3>
            <span className="text-[12px] font-mono tabular-nums text-[#7B7266]">
              {feedback.pronunciationNotes.length} ghi chú
            </span>
          </div>
          <div className="divide-y divide-[#1F1B16]/[0.08]">
            {feedback.pronunciationNotes.map((note, idx) => (
              <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-[14px] font-medium text-[#1F1B16]">
                    {note.wordOrPhrase}
                  </span>
                  <button
                    type="button"
                    onClick={() => speakWord(note.wordOrPhrase)}
                    className="h-7 px-2.5 rounded-lg bg-[#F7F4EE] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.1] text-[12px] font-medium text-[#5E554A] inline-flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    <Volume2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Nghe chuẩn
                  </button>
                </div>
                {note.issueVi && <p className="text-[12px] text-[#991B1B] leading-relaxed">{note.issueVi}</p>}
                {note.tipVi && <p className="text-[12px] text-[#5E554A] leading-relaxed">{note.tipVi}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Grammar & Vocabulary Corrections */}
      {feedback.corrections.length > 0 && (
        <section className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="text-[14px] font-medium text-[#1F1B16]">
              Sửa lỗi diễn đạt & nâng cấp câu nói
            </h3>
            <span className="text-[12px] font-mono tabular-nums text-[#7B7266]">
              {feedback.corrections.length} điểm sửa
            </span>
          </div>
          <div className="divide-y divide-[#1F1B16]/[0.08]">
            {feedback.corrections.map((c, idx) => (
              <div key={idx} className="py-3.5 first:pt-0 last:pb-0 space-y-2 text-[13px]">
                <div className="rounded-lg bg-[#FEF2F2]/70 border border-[#DC2626]/15 px-3 py-2 text-[#991B1B] line-through decoration-[#DC2626]/50 leading-relaxed">
                  {c.original}
                </div>
                <div className="flex items-start gap-2 rounded-lg bg-[#F0FDF4]/80 border border-[#16A34A]/20 px-3 py-2 text-[#14532D] font-medium leading-relaxed">
                  <ArrowRight className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" strokeWidth={1.5} />
                  <span>{c.improved}</span>
                </div>
                {c.issueVi && <p className="text-[12px] text-[#5E554A] leading-relaxed">{c.issueVi}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Action Plan */}
      {feedback.actionPlanVi.length > 0 && (
        <section className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 space-y-3">
          <h3 className="text-[14px] font-medium text-[#1F1B16]">
            Ưu tiên luyện tập cho lần nói tiếp theo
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

      {/* Upgraded Spoken Reference Answer */}
      {feedback.upgradedAnswer && (
        <section className="rounded-2xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[14px] font-medium text-[#1F1B16]">
              Câu trả lời tham khảo mức Band 8.0
            </h3>
            <button
              type="button"
              onClick={() => speakWord(feedback.upgradedAnswer)}
              className="h-7 px-2.5 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.1] text-[12px] font-medium text-[#5E554A] inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Volume2 className="w-3.5 h-3.5" strokeWidth={1.5} /> Nghe mẫu
            </button>
          </div>
          <p className="text-[14px] text-[#1F1B16] leading-relaxed whitespace-pre-line">
            {feedback.upgradedAnswer}
          </p>
        </section>
      )}
    </div>
  );
};
