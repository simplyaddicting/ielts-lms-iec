import React, { useState } from 'react';
import { createPortal } from 'react-dom';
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
  Shuffle,
  Trash2,
  Edit3,
  Users,
  HeartHandshake,
  Heart,
  Smile,
  Brain,
  TrendingUp,
  Briefcase,
  Globe,
  Plane,
  Utensils,
  Stethoscope,
  Scale,
  Tv,
  Palette,
  Dumbbell,
  Coins,
  Clock,
  Bookmark,
  MessageCircle,
  Lightbulb,
  LucideIcon
} from 'lucide-react';
import { VocabCard, VocabTopic } from '../../types';
import { useApp } from '../../context/AppContext';

type IconComponent = LucideIcon;

const ICON_MAP: Record<string, IconComponent> = {
  Leaf,
  Cpu,
  GraduationCap,
  Building2,
  Users,
  HeartHandshake,
  Heart,
  Smile,
  Brain,
  TrendingUp,
  Briefcase,
  Globe,
  Plane,
  Utensils,
  Stethoscope,
  Scale,
  Tv,
  Palette,
  Dumbbell,
  Coins,
  Clock,
  Bookmark,
  MessageCircle,
  Lightbulb
};

interface VocabThemePreset {
  headerBg: string;
  barBg: string;
  accentText: string;
  badgeBg: string;
}

const VOCAB_THEME_PALETTE: VocabThemePreset[] = [
  { headerBg: '#0F766E', barBg: '#0F766E', accentText: '#0F766E', badgeBg: 'rgba(15, 118, 110, 0.12)' }, // Teal
  { headerBg: '#4338CA', barBg: '#4338CA', accentText: '#4338CA', badgeBg: 'rgba(67, 56, 202, 0.12)' }, // Indigo
  { headerBg: '#B45309', barBg: '#B45309', accentText: '#B45309', badgeBg: 'rgba(180, 83, 9, 0.12)' },  // Amber
  { headerBg: '#BE123C', barBg: '#BE123C', accentText: '#BE123C', badgeBg: 'rgba(190, 18, 60, 0.12)' }, // Rose
  { headerBg: '#15803D', barBg: '#15803D', accentText: '#15803D', badgeBg: 'rgba(21, 128, 61, 0.12)' }, // Emerald
  { headerBg: '#0369A1', barBg: '#0369A1', accentText: '#0369A1', badgeBg: 'rgba(3, 105, 161, 0.12)' }, // Ocean
  { headerBg: '#7C3AED', barBg: '#7C3AED', accentText: '#7C3AED', badgeBg: 'rgba(124, 58, 237, 0.12)' }, // Violet
  { headerBg: '#C2410C', barBg: '#C2410C', accentText: '#C2410C', badgeBg: 'rgba(194, 65, 12, 0.12)' }, // Terracotta
  { headerBg: '#4D7C0F', barBg: '#4D7C0F', accentText: '#4D7C0F', badgeBg: 'rgba(77, 124, 15, 0.12)' }, // Olive
  { headerBg: '#9D174D', barBg: '#9D174D', accentText: '#9D174D', badgeBg: 'rgba(157, 23, 77, 0.12)' }  // Berry
];

function hashTopicSeed(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function getTopicVisual(topic: VocabTopic, index: number): { icon: IconComponent; theme: VocabThemePreset } {
  if (topic.id === SAVED_PHRASES_TOPIC_ID) {
    return { icon: Bookmark, theme: VOCAB_THEME_PALETTE[1] };
  }

  const key = `${topic.title} ${topic.subtitle}`.toLowerCase();
  const keywordRules: [RegExp, IconComponent, number][] = [
    [/change|trend|develop|progress|evolv|transform|growth/, TrendingUp, 5],
    [/family|parent|child|relative|home|household/, Users, 2],
    [/relation|friend|partner|social|communicat|community/, HeartHandshake, 3],
    [/appear|look|beauty|fashion|cloth|style|face/, Smile, 7],
    [/character|behavi|personal|psycholog|mind|habit|attitude/, Brain, 6],
    [/feel|emot|mood|happy|stress|mental|joy/, Heart, 9],
    [/environ|nature|climat|eco|green|animal|planet|weather/, Leaf, 4],
    [/tech|comput|digital|internet|ai|science|innovat/, Cpu, 1],
    [/edu|school|study|learn|univers|academic|student/, GraduationCap, 2],
    [/city|urban|hous|build|architect|town|transport/, Building2, 0],
    [/work|job|career|business|compan|office|employ/, Briefcase, 5],
    [/travel|tour|holiday|trip|flight|journey|vacation/, Plane, 0],
    [/food|diet|cook|eat|restaurant|nutrit|meal/, Utensils, 7],
    [/health|medic|doctor|ill|disease|fit|hospital/, Stethoscope, 4],
    [/law|crime|govern|politic|justice|rule|right/, Scale, 8],
    [/media|news|tv|film|movie|advert|press/, Tv, 6],
    [/art|music|cultur|paint|design|creat|literat/, Palette, 9],
    [/sport|exercise|game|hobby|leisure|free time/, Dumbbell, 0],
    [/money|econom|financ|shop|buy|price|cost|spend/, Coins, 2],
    [/time|histor|past|future|age|schedule/, Clock, 1],
    [/global|world|internat|countr|language/, Globe, 5],
    [/speak|talk|opinion|discuss|argu|debate/, MessageCircle, 3]
  ];

  for (const [pattern, icon, paletteIdx] of keywordRules) {
    if (pattern.test(key)) {
      return { icon, theme: VOCAB_THEME_PALETTE[paletteIdx] };
    }
  }

  const explicitIcon = ICON_MAP[topic.iconName];
  const fallbackIcons: IconComponent[] = [
    BookOpen,
    Lightbulb,
    Globe,
    TrendingUp,
    Brain,
    Palette,
    Briefcase,
    Leaf
  ];
  const seed = hashTopicSeed(topic.id || topic.title || String(index));
  return {
    icon: explicitIcon || fallbackIcons[index % fallbackIcons.length],
    theme: VOCAB_THEME_PALETTE[(seed + index) % VOCAB_THEME_PALETTE.length]
  };
}

const SAVED_PHRASES_TOPIC_ID = 'saved-vocabulary-phrases';

export const VocabularyPractice: React.FC = () => {
  const {
    vocabTopics,
    savedVocabCards,
    learnedVocabIds,
    reviewVocabIds,
    markVocabStatus,
    deleteSavedVocabCard,
    updateSavedVocabCard
  } = useApp();
  const [activeTopic, setActiveTopic] = useState<VocabTopic | null>(null);
  const [tab, setTab] = useState<'flashcard' | 'quiz'>('flashcard');
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  // Quiz state
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number>>({});
  const [quizChecked, setQuizChecked] = useState(false);
  const [editingCard, setEditingCard] = useState<VocabCard | null>(null);
  const savedPhrasesTopic: VocabTopic = {
    id: SAVED_PHRASES_TOPIC_ID,
    title: 'Những cụm từ đã lưu',
    subtitle: 'Các từ và cụm từ bạn lưu từ bài Reading và Listening, kèm nghĩa và ngữ cảnh.',
    iconName: 'BookOpen',
    color: 'from-indigo-700 to-violet-500',
    bandRange: 'Cá nhân',
    cards: savedVocabCards,
    quiz: []
  };
  const availableTopics = [...vocabTopics, savedPhrasesTopic];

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
          <p className="text-sm text-slate-600 mt-1">
            Học từ vựng học thuật IELTS bằng Flashcard lật thẻ 3D kết hợp bài tập ngắn củng cố.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {availableTopics.map((topic, idx) => {
            const { icon: Icon, theme } = getTopicVisual(topic, idx);
            const learnedCount = topic.cards.filter((c) => learnedVocabIds.includes(c.id)).length;
            const pct = topic.cards.length ? Math.round((learnedCount / topic.cards.length) * 100) : 0;
            return (
              <div
                key={topic.id}
                onClick={() => openTopic(topic)}
                className="cursor-pointer group rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] shadow-card hover:border-[#1F1B16]/20 transition-colors overflow-hidden flex flex-col"
              >
                <div
                  className="h-24 p-5 flex items-center justify-between text-white"
                  style={{ backgroundColor: theme.headerBg }}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                      <Icon className="w-6 h-6" strokeWidth={1.6} />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[11px] font-medium bg-black/20 px-2.5 py-0.5 rounded-full">
                        {topic.bandRange}
                      </span>
                      <h2 className="font-semibold text-lg leading-tight mt-1 truncate">{topic.title}</h2>
                    </div>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <p className="text-xs text-[#5E554A] leading-relaxed">
                    {topic.cards.length ? topic.subtitle : 'Chưa có cụm từ. Sau khi nộp Reading hoặc Listening, bôi đen cụm từ chưa biết để lưu.'}
                  </p>
                  <div>
                    <div className="flex items-center justify-between text-xs font-medium mb-1.5">
                      <span className="text-[#1F1B16] font-mono tabular-nums">
                        {topic.cards.length ? `Đã thuộc ${learnedCount}/${topic.cards.length} từ` : 'Chưa có thẻ nào'}
                      </span>
                      <span
                        className="font-mono tabular-nums px-2 py-0.5 rounded-md"
                        style={{ color: theme.accentText, backgroundColor: theme.badgeBg }}
                      >
                        {topic.quiz.length ? `${topic.quiz.length} câu bài tập` : `${topic.cards.length} flashcard`}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EFE9DF] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-[width] duration-300"
                        style={{ width: `${pct}%`, backgroundColor: theme.barBg }}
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
  if (!card) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-brand-100 bg-white p-8 text-center shadow-card">
        <BookOpen className="mx-auto mb-3 h-9 w-9 text-brand-500" />
        <h2 className="text-lg font-extrabold text-brand-950">Chưa có cụm từ đã lưu</h2>
        <p className="mt-2 text-sm text-slate-500">
          Sau khi nộp bài Reading hoặc Listening, bôi đen từ/cụm từ trong bài rồi chọn “Lưu vào flashcard”.
        </p>
        <button onClick={() => setActiveTopic(null)} className="mt-5 rounded-xl bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800">
          Chọn chủ đề khác
        </button>
      </div>
    );
  }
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
          {activeTopic.quiz.length > 0 && (
            <button
              onClick={() => setTab('quiz')}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
                tab === 'quiz'
                  ? 'bg-accent-700 text-white shadow-sm'
                  : 'text-slate-600 hover:text-brand-800'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" /> Bài tập ngắn ({activeTopic.quiz.length})
            </button>
          )}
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
              {activeTopic.id === SAVED_PHRASES_TOPIC_ID && (
                <>
                  <button
                    onClick={() => setEditingCard({ ...card, collocations: [...card.collocations] })}
                    className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700 transition-colors hover:bg-brand-100"
                    title="Bổ sung nghĩa và thông tin flashcard"
                  >
                    <Edit3 className="h-3.5 w-3.5" /> Sửa thẻ
                  </button>
                  <button
                    onClick={() => {
                      deleteSavedVocabCard(card.id);
                      const remaining = activeTopic.cards.filter((item) => item.id !== card.id);
                      setActiveTopic({ ...activeTopic, cards: remaining });
                      setCardIdx((index) => Math.min(index, remaining.length - 1));
                      setFlipped(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700 transition-colors hover:bg-rose-100"
                    title="Xóa cụm từ đã lưu"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Xóa
                  </button>
                </>
              )}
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
                    <span className="text-[11px] font-bold text-accent-700 bg-accent-50 px-2.5 py-0.5 rounded-full shrink-0">
                      {card.pos}
                    </span>
                  </div>
                  <div className="text-sm sm:text-base font-bold text-brand-700 mb-1.5">
                    {card.meaningVi || 'Chưa thêm nghĩa tiếng Việt — dùng “Sửa thẻ” sau khi tra từ.'}
                  </div>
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
                        <div className="text-[11px] font-extrabold text-emerald-700 uppercase mb-1">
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
                        <div className="text-[11px] font-extrabold text-rose-700 uppercase mb-1">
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
                    <div className="text-[11px] font-bold text-slate-600 uppercase mb-1.5">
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
                className="px-6 py-2.5 rounded-xl bg-brand-700 hover:bg-brand-800 text-white text-xs font-bold shadow-sm"
              >
                Kiểm tra đáp án
              </button>
            )}
          </div>
        </div>
      )}

      {editingCard && createPortal(
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-sm">
          <form
            onSubmit={(event) => {
              event.preventDefault();
              const updated = {
                ...editingCard,
                word: editingCard.word.trim(),
                meaningVi: editingCard.meaningVi.trim(),
                pos: editingCard.pos.trim() || 'PHRASE',
                ipa: editingCard.ipa.trim(),
                definitionEn: editingCard.definitionEn.trim(),
                example: editingCard.example.trim(),
                collocations: editingCard.collocations.map((item) => item.trim()).filter(Boolean)
              };
              updateSavedVocabCard(updated);
              setActiveTopic((topic) => topic ? {
                ...topic,
                cards: topic.cards.map((item) => item.id === updated.id ? updated : item)
              } : topic);
              setEditingCard(null);
            }}
            className="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl border border-brand-100 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div>
              <h2 className="text-lg font-extrabold text-brand-950">Chỉnh sửa flashcard</h2>
              <p className="mt-1 text-sm font-semibold text-brand-700">{editingCard.word}</p>
            </div>
            <label className="block text-xs font-bold text-slate-600">
              Nghĩa tiếng Việt
              <input
                autoFocus
                value={editingCard.meaningVi}
                onChange={(event) => setEditingCard({ ...editingCard, meaningVi: event.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-normal focus:border-brand-500 focus:outline-none"
                placeholder="Có thể để trống và bổ sung sau"
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold text-slate-600">
                Từ loại
                <input value={editingCard.pos} onChange={(event) => setEditingCard({ ...editingCard, pos: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal focus:border-brand-500 focus:outline-none" />
              </label>
              <label className="block text-xs font-bold text-slate-600">
                Phiên âm IPA
                <input value={editingCard.ipa} onChange={(event) => setEditingCard({ ...editingCard, ipa: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal focus:border-brand-500 focus:outline-none" />
              </label>
            </div>
            <label className="block text-xs font-bold text-slate-600">
              Định nghĩa tiếng Anh
              <input value={editingCard.definitionEn} onChange={(event) => setEditingCard({ ...editingCard, definitionEn: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal focus:border-brand-500 focus:outline-none" />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Câu ví dụ / ngữ cảnh
              <textarea rows={3} value={editingCard.example} onChange={(event) => setEditingCard({ ...editingCard, example: event.target.value })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal leading-relaxed focus:border-brand-500 focus:outline-none" />
            </label>
            <label className="block text-xs font-bold text-slate-600">
              Collocations (ngăn cách bằng dấu phẩy)
              <input value={editingCard.collocations.join(', ')} onChange={(event) => setEditingCard({ ...editingCard, collocations: event.target.value.split(',').map((item) => item.trim()).filter(Boolean) })} className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal focus:border-brand-500 focus:outline-none" />
            </label>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => setEditingCard(null)} className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Hủy</button>
              <button type="submit" className="rounded-xl bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800">Lưu thay đổi</button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </div>
  );
};
