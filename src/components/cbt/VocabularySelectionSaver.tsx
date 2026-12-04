import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookmarkPlus, Save, X } from 'lucide-react';
import { VocabCard } from '../../types';

interface VocabularySelectionSaverProps {
  containerRef: React.RefObject<HTMLElement>;
  sourceTitle: string;
  existingCards: VocabCard[];
  onSave: (card: VocabCard) => void;
}

export const VocabularySelectionSaver: React.FC<VocabularySelectionSaverProps> = ({
  containerRef,
  sourceTitle,
  existingCards,
  onSave
}) => {
  const [selection, setSelection] = useState<{ word: string; example: string } | null>(null);
  const [toolbar, setToolbar] = useState<{ x: number; y: number } | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');
  const [word, setWord] = useState('');
  const [meaningVi, setMeaningVi] = useState('');
  const [pos, setPos] = useState('PHRASE');
  const [ipa, setIpa] = useState('');
  const [definitionEn, setDefinitionEn] = useState('');
  const [example, setExample] = useState('');
  const [collocations, setCollocations] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const handleMouseUp = () => {
      const activeSelection = window.getSelection();
      const container = containerRef.current;
      if (!activeSelection || activeSelection.isCollapsed || !container) {
        setToolbar(null);
        return;
      }

      const range = activeSelection.getRangeAt(0);
      const text = activeSelection.toString().trim().replace(/\s+/g, ' ');
      if (
        !container.contains(range.commonAncestorContainer) ||
        !text ||
        text.length > 120 ||
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName || '')
      ) {
        setToolbar(null);
        return;
      }

      const node = range.commonAncestorContainer;
      const element = node.nodeType === Node.ELEMENT_NODE ? node as Element : node.parentElement;
      const sourceText = element?.closest('[data-vocab-source]')?.textContent?.trim() || text;
      const rect = range.getBoundingClientRect();
      setSelection({ word: text, example: sourceText });
      setToolbar({
        x: Math.min(window.innerWidth - 115, Math.max(115, rect.left + rect.width / 2)),
        y: Math.max(56, rect.top - 10)
      });
    };

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('touchend', handleMouseUp);
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('touchend', handleMouseUp);
    };
  }, [containerRef]);

  const openForm = () => {
    if (!selection) return;
    setWord(selection.word);
    setMeaningVi('');
    setPos('PHRASE');
    setIpa('');
    setDefinitionEn('');
    setExample(selection.example);
    setCollocations('');
    setError('');
    setFormOpen(true);
    setToolbar(null);
    window.getSelection()?.removeAllRanges();
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanWord = word.trim();
    const cleanMeaning = meaningVi.trim();
    if (!cleanWord) {
      setError('Vui lòng nhập từ hoặc cụm từ cần lưu.');
      return;
    }
    if (existingCards.some((card) => card.word.trim().toLocaleLowerCase() === cleanWord.toLocaleLowerCase())) {
      setError('Cụm từ này đã có trong danh sách đã lưu.');
      return;
    }

    onSave({
      id: `saved-phrase-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      word: cleanWord,
      pos: pos.trim() || 'PHRASE',
      ipa: ipa.trim(),
      meaningVi: cleanMeaning,
      definitionEn: definitionEn.trim(),
      example: example.trim(),
      collocations: collocations.split(/[\n,;]/).map((item) => item.trim()).filter(Boolean),
      bandLevel: 'Cụm từ đã lưu'
    });
    setSelection(null);
    setFormOpen(false);
    setMeaningVi('');
    setSavedNotice('Đã lưu vào “Những cụm từ đã lưu”.');
    window.setTimeout(() => setSavedNotice(''), 2800);
  };

  return (
    <>
      {savedNotice && (
        <div className="fixed bottom-5 right-5 z-[85] rounded-xl bg-emerald-700 px-4 py-3 text-sm font-bold text-white shadow-xl">
          {savedNotice}
        </div>
      )}
      {toolbar && selection && (
        <div
          onMouseDown={(event) => event.preventDefault()}
          style={{
            position: 'fixed',
            left: `${toolbar.x}px`,
            top: `${toolbar.y}px`,
            transform: 'translate(-50%, -100%)'
          }}
          className="z-[75]"
        >
          <button
            type="button"
            onClick={openForm}
            className="inline-flex items-center gap-1.5 rounded-full bg-brand-950 px-3.5 py-2 text-xs font-bold text-white shadow-2xl hover:bg-brand-800"
          >
            <BookmarkPlus className="h-4 w-4 text-amber-300" /> Lưu vào flashcard
          </button>
        </div>
      )}

      {formOpen && createPortal(
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-brand-950/60 p-4 backdrop-blur-sm">
          <form onSubmit={submit} className="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl border border-brand-100 bg-white p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-extrabold text-brand-950">Lưu từ / cụm từ</h2>
                <p className="mt-1 text-xs text-slate-500">Từ {sourceTitle} · Thẻ sẽ nằm trong “Những cụm từ đã lưu”.</p>
              </div>
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100" aria-label="Đóng">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Từ hoặc cụm từ tiếng Anh</label>
              <input value={word} onChange={(event) => setWord(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-semibold text-brand-950 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100" required />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Nghĩa tiếng Việt (có thể bổ sung sau)</label>
              <input autoFocus value={meaningVi} onChange={(event) => setMeaningVi(event.target.value)} placeholder="Để trống nếu bạn chưa biết nghĩa" className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-100" />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">Từ loại</label>
                <input value={pos} onChange={(event) => setPos(event.target.value)} placeholder="PHRASE / NOUN / VERB" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600">Phiên âm IPA (không bắt buộc)</label>
                <input value={ipa} onChange={(event) => setIpa(event.target.value)} placeholder="/fəˈnɛtɪk/" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none" />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Định nghĩa tiếng Anh (không bắt buộc)</label>
              <input value={definitionEn} onChange={(event) => setDefinitionEn(event.target.value)} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none" />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Câu ví dụ / ngữ cảnh</label>
              <textarea value={example} onChange={(event) => setExample(event.target.value)} rows={3} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm leading-relaxed focus:border-brand-500 focus:outline-none" />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600">Collocations (ngăn cách bằng dấu phẩy)</label>
              <input value={collocations} onChange={(event) => setCollocations(event.target.value)} placeholder="academic phrase, common collocation" className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none" />
            </div>

            {error && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{error}</p>}
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-100">Hủy</button>
              <button type="submit" className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-sm font-bold text-white hover:bg-brand-800">
                <Save className="h-4 w-4" /> Lưu flashcard
              </button>
            </div>
          </form>
        </div>,
        document.body
      )}
    </>
  );
};
