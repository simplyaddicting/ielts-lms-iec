import React, { useState, useEffect } from 'react';
import {
  Mic2,
  Play,
  Pause,
  RotateCcw,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Lightbulb,
  ChevronRight,
  ChevronLeft,
  Shuffle
} from 'lucide-react';
import { DictationTopic } from '../../types';
import { useApp } from '../../context/AppContext';

export const DictationPractice: React.FC = () => {
  const { dictationTopics } = useApp();
  const [activeTopic, setActiveTopic] = useState<DictationTopic | null>(null);
  const [sentenceIdx, setSentenceIdx] = useState(0);
  const [inputs, setInputs] = useState<Record<number, string>>({});
  const [checked, setChecked] = useState(false);
  const [showFull, setShowFull] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [rate, setRate] = useState(0.95);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const stopSpeech = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setIsPlaying(false);
  };

  const playSentence = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB';
    u.rate = rate;
    u.onstart = () => setIsPlaying(true);
    u.onend = () => setIsPlaying(false);
    u.onerror = () => setIsPlaying(false);
    window.speechSynthesis.speak(u);
  };

  const selectTopic = (topic: DictationTopic) => {
    stopSpeech();
    setActiveTopic(topic);
    setSentenceIdx(0);
    setInputs({});
    setChecked(false);
    setShowFull(false);
  };

  const goSentence = (newIdx: number) => {
    stopSpeech();
    setSentenceIdx(newIdx);
    setInputs({});
    setChecked(false);
    setShowFull(false);
  };

  const shuffleSentences = () => {
    if (!activeTopic) return;
    stopSpeech();
    const copy = [...activeTopic.sentences];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setActiveTopic({ ...activeTopic, sentences: copy });
    setSentenceIdx(0);
    setInputs({});
    setChecked(false);
    setShowFull(false);
  };

  if (!activeTopic) {
    return (
      <div className="space-y-6 pb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-950 flex items-center gap-2.5">
            <Mic2 className="w-6 h-6 text-accent-500" />
            Nghe chép chính tả (Dictation)
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Chọn chủ đề, nghe audio và điền từ còn thiếu vào bài tập đục lỗ để luyện phản xạ bắt âm.
          </p>
        </div>

        {/* Topic Grid (inspired by sketch #6) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {dictationTopics.map((topic) => (
            <div
              key={topic.id}
              onClick={() => selectTopic(topic)}
              className="cursor-pointer group rounded-2xl bg-white p-5 border border-brand-100 shadow-card hover:shadow-glow-orange hover:border-accent-300 transition-all flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="px-2.5 py-1 rounded-lg bg-brand-100 text-brand-800 text-xs font-bold">
                    {topic.level}
                  </span>
                  <span className="text-xs text-slate-400 font-medium">
                    {topic.sentences.length} câu luyện nghe
                  </span>
                </div>
                <h3 className="font-extrabold text-brand-950 text-base group-hover:text-brand-700">
                  {topic.title}
                </h3>
                <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                  {topic.description}
                </p>
              </div>
              <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
                <span className="text-slate-400 font-medium">{topic.accent}</span>
                <span className="font-bold text-accent-600 inline-flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Bắt đầu nghe <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const sentence = activeTopic.sentences[sentenceIdx];
  const tokens = sentence.fullText.split(' ');

  // Match blank tokens cleanly (ignoring trailing punctuation)
  let blankCounter = 0;
  const renderedParts = tokens.map((token, idx) => {
    const clean = token.replace(/[.,?!]/g, '');
    const punct = token.slice(clean.length);
    const isBlank = sentence.blanks.some((b) => b.toLowerCase() === clean.toLowerCase());
    if (isBlank) {
      const bIdx = blankCounter++;
      return { isBlank: true as const, expected: clean, punct, bIdx, key: idx };
    }
    return { isBlank: false as const, text: token, key: idx };
  });

  const fillHints = () => {
    const next: Record<number, string> = { ...inputs };
    renderedParts.forEach((p) => {
      if (p.isBlank && !(next[p.bIdx] || '').trim()) {
        next[p.bIdx] = p.expected.slice(0, 2);
      }
    });
    setInputs(next);
  };

  return (
    <div className="space-y-6 pb-8 max-w-3xl mx-auto">
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={() => {
            stopSpeech();
            setActiveTopic(null);
          }}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-brand-100 text-xs font-bold text-brand-800 hover:bg-brand-50"
        >
          <ArrowLeft className="w-4 h-4" /> Chọn chủ đề khác
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={shuffleSentences}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-accent-50 hover:bg-accent-100 text-accent-700 text-xs font-bold"
          >
            <Shuffle className="w-3.5 h-3.5" /> Xáo trộn câu
          </button>
          <span className="text-xs font-extrabold px-3 py-1 rounded-full bg-brand-100 text-brand-800">
            Câu {sentenceIdx + 1} / {activeTopic.sentences.length}
          </span>
        </div>
      </div>

      <div className="rounded-3xl bg-white p-6 sm:p-8 border border-brand-100 shadow-card space-y-6">
        <div>
          <h2 className="text-lg font-extrabold text-brand-950">{activeTopic.title}</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Nhấn nút Play để nghe audio và điền chính xác các từ còn thiếu vào ô trống.
          </p>
        </div>

        {/* Waveform Audio Player (real MP3 if uploaded, else Web Speech API) */}
        {sentence.audioUrl ? (
          <div className="rounded-2xl bg-brand-900 p-4 text-white flex flex-wrap items-center gap-3">
            <span className="text-xs font-bold text-accent-300">File nghe MP3:</span>
            <audio key={sentence.audioUrl} src={sentence.audioUrl} controls className="flex-1 h-9" />
          </div>
        ) : (
        <div className="rounded-2xl bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 p-4 flex flex-wrap items-center gap-4 text-white">
          <button
            onClick={() => (isPlaying ? stopSpeech() : playSentence(sentence.fullText))}
            className="w-12 h-12 rounded-full bg-accent-500 hover:bg-accent-600 flex items-center justify-center text-white shadow-glow-orange shrink-0 transition-transform active:scale-95"
          >
            {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
          </button>

          {/* Waveform Bars */}
          <div className="flex-1 flex items-center gap-1 h-10 overflow-hidden min-w-[160px]">
            {[18, 32, 24, 38, 20, 34, 28, 40, 22, 30, 36, 16, 32, 26, 38, 24, 30, 18, 34, 28, 22, 36, 20, 28].map(
              (h, i) => (
                <div
                  key={i}
                  className={`flex-1 rounded-full transition-all duration-300 ${
                    isPlaying ? 'bg-accent-400 animate-pulse' : 'bg-white/30'
                  }`}
                  style={{
                    height: `${h}px`,
                    animationDelay: `${(i % 5) * 100}ms`
                  }}
                />
              )
            )}
          </div>

          <div className="flex items-center gap-1 bg-white/10 rounded-xl p-1">
            {[0.8, 0.95, 1.15].map((r) => (
              <button
                key={r}
                onClick={() => setRate(r)}
                className={`px-2 py-1 rounded-lg text-[11px] font-bold ${
                  rate === r ? 'bg-accent-500 text-white' : 'text-brand-200 hover:text-white'
                }`}
              >
                {r === 0.95 ? '1x' : `${r}x`}
              </button>
            ))}
          </div>
        </div>
        )}

        {/* Cloze Fill-in-the-blanks */}
        <div className="rounded-2xl bg-[#FBF9FF] border border-brand-100 p-6 leading-[2.6] text-base sm:text-lg font-medium text-brand-950">
          {renderedParts.map((part) => {
            if (!part.isBlank) {
              return <span key={part.key} className="mr-1.5">{part.text}</span>;
            }
            const val = inputs[part.bIdx] || '';
            const ok = checked && val.trim().toLowerCase() === part.expected.toLowerCase();
            const bad = checked && !ok;
            return (
              <span key={part.key} className="inline-flex items-baseline mr-1.5">
                <input
                  type="text"
                  value={val}
                  onChange={(e) => {
                    setInputs((p) => ({ ...p, [part.bIdx]: e.target.value }));
                    if (checked) setChecked(false);
                  }}
                  placeholder="......"
                  style={{ width: `${Math.max(85, part.expected.length * 11)}px` }}
                  className={`px-2.5 py-0.5 rounded-lg border-b-2 text-center font-bold text-sm sm:text-base focus:outline-none transition-colors ${
                    ok
                      ? 'bg-emerald-50 border-emerald-500 text-emerald-700'
                      : bad
                      ? 'bg-rose-50 border-rose-500 text-rose-700'
                      : 'bg-white border-brand-400 text-brand-900 focus:border-accent-500'
                  }`}
                />
                {bad && (
                  <span className="ml-1 text-xs font-bold text-emerald-600">
                    ({part.expected})
                  </span>
                )}
                {part.punct && <span>{part.punct}</span>}
              </span>
            );
          })}
        </div>

        {/* Full Answer / Translation */}
        {showFull && (
          <div className="rounded-xl bg-brand-50 border border-brand-200 p-4 text-xs space-y-1">
            <div className="font-bold text-brand-900">{sentence.fullText}</div>
            <div className="text-slate-600 italic">Dịch nghĩa: {sentence.translationVi}</div>
          </div>
        )}

        {/* Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-2">
            <button
              onClick={fillHints}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 text-xs font-bold"
            >
              <Lightbulb className="w-3.5 h-3.5" /> Gợi ý chữ đầu
            </button>
            <button
              onClick={() => setShowFull(!showFull)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
            >
              <Eye className="w-3.5 h-3.5" /> {showFull ? 'Ẩn đáp án' : 'Hiện đáp án & dịch'}
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setInputs({});
                setChecked(false);
              }}
              className="p-2 rounded-xl text-slate-500 hover:bg-slate-100"
              title="Làm lại câu này"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={() => setChecked(true)}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white text-xs font-bold shadow-glow-purple"
            >
              <CheckCircle2 className="w-4 h-4" /> Kiểm tra
            </button>
          </div>
        </div>

        {/* Navigation between sentences */}
        <div className="flex items-center justify-between pt-2">
          <button
            disabled={sentenceIdx === 0}
            onClick={() => goSentence(sentenceIdx - 1)}
            className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 hover:text-brand-700 disabled:opacity-30"
          >
            <ChevronLeft className="w-4 h-4" /> Câu trước
          </button>
          <button
            disabled={sentenceIdx === activeTopic.sentences.length - 1}
            onClick={() => goSentence(sentenceIdx + 1)}
            className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:text-accent-600 disabled:opacity-30"
          >
            Câu tiếp theo <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
