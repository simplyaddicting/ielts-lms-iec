import React, { useState } from 'react';
import {
  BookOpen,
  Volume2,
  RotateCw,
  Check,
  RefreshCw,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  CheckCircle2,
  XCircle,
  Leaf,
  Cpu,
  GraduationCap,
  Building2,
  Shuffle
} from 'lucide-react';
import { VocabTopic } from '../../types';
import { useApp } from '../../context/AppContext';

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Leaf,
  Cpu,
  GraduationCap,
  Building2
};

export const VocabularyPractice: React.FC = () => {
  const { vocabTopics, learnedVocabIds, reviewVocabIds, markVocabStatus } = useApp();
  const [activeTopic, setActiveTopic] = useState<VocabTopic | null>(null);
  const [tab, setTab] = useState<'flashcard' | 'quiz'>('flashcard');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);

  const speakWord = (text: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'en-GB';
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    }
  };

  const openTopic = (topic: VocabTopic) => {
    setActiveTopic(topic);
    setTab('flashcard');
    setCardIdx(0);
    setFlipped(false);
    setQuizAnswers({});
    setQuizChecked(false);
  };

  const shuffleActiveCards = () => {
    if (!activeTopic) return;
    const copy = [...activeTopic.cards];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setActiveTopic({ ...activeTopic, cards: copy });
    setCardIdx(0);
    setFlipped(false);
  };

  if (!activeTopic) {
    return (
      <div className="space-y-6 pb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-950">
            Ôn tập Từ vựng theo chủ đề
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Học từ vựng học thuật IELTS bằng Flashcard lật thẻ 3D kết hợp bài tập ngắn củng cố.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {vocabTopics.map((topic) => {
            const Icon = ICON_MAP[topic.iconName] || BookOpen;
            const learnedCount = topic.cards.filter((c) => learnedVocabIds.includes(c.id)).length;
            const pct = Math.round((learnedCount / topic.cards.length) * 100);
            return (
              <div
                key={topic.id}
                onClick={() => openTopic(topic)}
                className="cursor-pointer group rounded-2xl bg-white border border-brand-100 shadow-card hover:shadow-glow-purple hover:border-brand-300 transition-all overflow-hidden flex flex-col"
              >
                <div className={`h-24 bg-gradient-to-r ${topic.color} p-5 flex items-center justify-between text-white`}>
                  <div className="flex items-center gap-3.5">
                    <div className="w-12 h-12 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center">
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider bg-black/20 px-2.5 py-0.5 rounded-full">
                        {topic.bandRange}
                      </span>
                      <h3 className="font-extrabold text-lg leading-tight mt-1">{topic.title}</h3>
                    </div>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <p className="text-xs text-slate-600 leading-relaxed">{topic.subtitle}</p>
                  <div>
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="text-brand-800">
                        Đã thuộc {learnedCount}/{topic.cards.length} từ
                      </span>
                      <span className="text-accent-600">{topic.quiz.length} câu bài tập</span>
                    </div>
                    <div className="h-2 rounded-full bg-brand-50 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-brand-600 to-accent-500 transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const card = activeTopic.cards[cardIdx];
  const isLearned = learnedVocabIds.includes(card.id);
  const isReview = reviewVocabIds.includes(card.id);

  return (
    <div className="space-y-6 pb-8 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={() => setActiveTopic(null)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-brand-100 text-xs font-bold text-brand-800 hover:bg-brand-50"
        >
          <ArrowLeft className="w-4 h-4" /> Chọn chủ đề khác
        </button>

        <div className="inline-flex bg-white p-1 rounded-xl border border-brand-100 shadow-soft">
          <button
            onClick={() => setTab('flashcard')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
              tab === 'flashcard'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-600 hover:text-brand-800'
            }`}
          >
            Flashcards ({activeTopic.cards.length})
          </button>
          <button
            onClick={() => setTab('quiz')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
              tab === 'quiz'
                ? 'bg-accent-500 text-white shadow-sm'
                : 'text-slate-600 hover:text-brand-800'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5" /> Bài tập ngắn ({activeTopic.quiz.length})
          </button>
        </div>
      </div>

      {/* FLASHCARD VIEW (inspired by image 14) */}
      {tab === 'flashcard' && (
        <div className="rounded-3xl bg-white p-6 sm:p-8 border border-brand-100 shadow-card">
          <div className="flex items-center justify-between mb-5">
            <div>
              <h2 className="text-lg font-extrabold text-brand-950">{activeTopic.title}</h2>
              <p className="text-xs text-slate-500">
                Bấm vào thẻ để lật xem nghĩa tiếng Việt, ví dụ & collocations
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={shuffleActiveCards}
                className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-accent-50 hover:bg-accent-100 text-accent-700 text-xs font-bold transition-colors"
                title="Xáo trộn thứ tự thẻ"
              >
                <Shuffle className="w-3.5 h-3.5" /> Xáo trộn
              </button>
              <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-brand-50 text-brand-700">
                {cardIdx + 1} / {activeTopic.cards.length}
              </span>
            </div>
          </div>

          {/* 3D Flip Card */}
          <div
            onClick={() => setFlipped(!flipped)}
            className="perspective-1000 cursor-pointer w-full h-72 sm:h-80 select-none"
          >
            <div
              className={`relative w-full h-full transition-transform duration-500 transform-style-3d ${
                flipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front Face */}
              <div className="absolute inset-0 backface-hidden rounded-3xl bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white p-8 flex flex-col items-center justify-center text-center shadow-glow-purple">
                <div className="absolute top-5 left-5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-white/10 text-brand-100">
                  {card.bandLevel}
                </div>
                {isLearned && (
                  <div className="absolute top-5 right-5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                    ✓ Đã thuộc
                  </div>
                )}
                {isReview && (
                  <div className="absolute top-5 right-5 text-[11px] font-bold px-2.5 py-1 rounded-full bg-accent-500/25 text-accent-200 border border-accent-400/30">
                    Cần ôn lại
                  </div>
                )}

                <span className="text-xs font-extrabold tracking-widest text-accent-400 uppercase mb-2">
                  {card.pos}
                </span>
                <h3 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3">
                  {card.word}
                </h3>
                <div className="flex items-center gap-2.5 text-brand-200 text-sm">
                  {card.ipa && <span>{card.ipa}</span>}
                  <button
                    onClick={(e) => speakWord(card.word, e)}
                    className="w-9 h-9 rounded-full bg-white/15 hover:bg-accent-500 flex items-center justify-center transition-colors"
                    title="Nghe phát âm"
                  >
                    <Volume2 className="w-4 h-4 text-white" />
                  </button>
                </div>
                <div className="mt-8 text-xs text-brand-300 inline-flex items-center gap-1.5">
                  <RotateCw className="w-3.5 h-3.5" /> Chạm để lật mặt sau
                </div>
              </div>

              {/* Back Face */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 rounded-3xl bg-white border-2 border-brand-200 p-6 sm:p-7 flex flex-col justify-between overflow-y-auto shadow-card">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="text-base sm:text-lg font-extrabold text-brand-900 leading-tight">{card.word}</span>
                    <span className="text-[11px] font-bold text-accent-600 bg-accent-50 px-2.5 py-0.5 rounded-full shrink-0">
                      {card.pos}
                    </span>
                  </div>
                  <div className="text-sm sm:text-base font-bold text-brand-700 mb-1.5">{card.meaningVi}</div>
                  {card.definitionEn && card.definitionEn !== card.meaningVi && (
                    <p className="text-xs text-slate-500 italic mb-2.5">{card.definitionEn}</p>
                  )}
                  {card.example && (
                    <div className="rounded-xl bg-brand-50/70 border border-brand-100 p-2.5 text-xs text-slate-700 mb-2.5">
                      <span className="font-bold text-brand-800">Ví dụ: </span>
                      {card.example}
                    </div>
                  )}
                </div>

                {card.synonyms || card.antonyms ? (
                  <div className="space-y-2 pt-1">
                    {card.synonyms && card.synonyms.length > 0 && (
                      <div>
                        <div className="text-[10px] font-extrabold text-emerald-700 uppercase mb-1">
                          Từ đồng nghĩa (Synonyms)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {card.synonyms.map((syn) => (
                            <span
                              key={syn}
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200"
                            >
                              {syn}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {card.antonyms && card.antonyms.length > 0 && (
                      <div>
                        <div className="text-[10px] font-extrabold text-rose-700 uppercase mb-1">
                          Từ trái nghĩa (Antonyms)
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {card.antonyms.map((ant) => (
                            <span
                              key={ant}
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-rose-50 text-rose-800 border border-rose-200"
                            >
                              {ant}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase mb-1.5">
                      Collocations hay dùng
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {card.collocations.map((col) => (
                        <span
                          key={col}
                          className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-accent-50 text-accent-700 border border-accent-200/70"
                        >
                          {col}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-3 mt-6">
            <button
              onClick={() => {
                markVocabStatus(card.id, 'review');
                setFlipped(false);
                setCardIdx((i) => (i + 1) % activeTopic.cards.length);
              }}
              className="py-3 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-200 text-amber-800 font-bold text-sm inline-flex items-center justify-center gap-2 transition-colors"
            >
              <RefreshCw className="w-4 h-4" /> Cần ôn lại
            </button>
            <button
              onClick={() => {
                markVocabStatus(card.id, 'learned');
                setFlipped(false);
                setCardIdx((i) => (i + 1) % activeTopic.cards.length);
              }}
              className="py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Check className="w-4 h-4" /> Đã thuộc từ này
            </button>
          </div>

          {/* Prev / Next */}
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-100">
            <button
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i - 1 + activeTopic.cards.length) % activeTopic.cards.length);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-brand-700"
            >
              <ChevronLeft className="w-4 h-4" /> Thẻ trước
            </button>
            <button
              onClick={() => {
                setFlipped(false);
                setCardIdx((i) => (i + 1) % activeTopic.cards.length);
              }}
              className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-brand-700"
            >
              Thẻ tiếp theo <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* MINI QUIZ VIEW */}
      {tab === 'quiz' && (
        <div className="rounded-3xl bg-white p-6 sm:p-8 border border-brand-100 shadow-card space-y-5">
          <div>
            <h2 className="text-lg font-extrabold text-brand-950">
              Bài tập ngắn: {activeTopic.title}
            </h2>
            <p className="text-xs text-slate-500">
              Chọn từ vựng phù hợp nhất để hoàn thành các câu văn học thuật IELTS.
            </p>
          </div>

          <div className="space-y-4">
            {activeTopic.quiz.map((q, idx) => {
              const selected = quizAnswers[q.id];
              const isCorrect = selected === q.correctIndex;
              return (
                <div
                  key={q.id}
                  className={`rounded-2xl border p-5 ${
                    quizChecked
                      ? isCorrect
                        ? 'border-emerald-300 bg-emerald-50/40'
                        : 'border-rose-300 bg-rose-50/40'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="font-semibold text-sm text-brand-950 mb-3">
                    <span className="text-brand-600 font-extrabold mr-2">Câu {idx + 1}.</span>
                    {q.question}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options.map((opt, optIdx) => (
                      <button
                        key={opt}
                        type="button"
                        disabled={quizChecked}
                        onClick={() => setQuizAnswers((p) => ({ ...p, [q.id]: optIdx }))}
                        className={`text-left px-4 py-2.5 rounded-xl border text-xs font-bold transition-all ${
                          selected === optIdx
                            ? 'border-brand-600 bg-brand-600 text-white'
                            : 'border-slate-200 hover:border-brand-300 text-slate-700 bg-white'
                        }`}
                      >
                        {String.fromCharCode(65 + optIdx)}. {opt}
                      </button>
                    ))}
                  </div>
                  {quizChecked && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200 text-xs flex items-start gap-2">
                      {isCorrect ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                      )}
                      <span className="text-slate-700">{q.explanation}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            {quizChecked ? (
              <button
                onClick={() => {
                  setQuizAnswers({});
                  setQuizChecked(false);
                }}
                className="px-5 py-2.5 rounded-xl bg-brand-600 text-white text-xs font-bold"
              >
                Làm lại bài tập
              </button>
            ) : (
              <button
                onClick={() => setQuizChecked(true)}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white text-xs font-bold shadow-glow-purple"
              >
                Kiểm tra đáp án
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
