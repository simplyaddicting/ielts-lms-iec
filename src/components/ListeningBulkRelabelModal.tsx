import React, { useState, useMemo } from 'react';
import { X, Wand2, Save, CheckCircle2, Search, Loader2, Tag } from 'lucide-react';
import { ListeningExam, ListeningQuestionType } from '../types';

interface ListeningBulkRelabelModalProps {
  open: boolean;
  exams: ListeningExam[];
  onClose: () => void;
  onSaveExam: (exam: ListeningExam) => Promise<void>;
  onDoneNotice: (msg: string) => void;
}

const LISTENING_TYPE_OPTIONS: ListeningQuestionType[] = [
  'Gap Filling',
  'Note Completion',
  'Form Completion',
  'Map, Diagram Label',
  'Multiple Choice (One Answer)',
  'Matching Information',
  'Multiple Choice (Many Answers)',
  'Matching',
  'Other Types'
];

export function suggestListeningGroupType(group: {
  type: ListeningQuestionType;
  instruction: string;
  imageUrl?: string;
  legend?: { key: string; text: string }[];
  questions: { options?: { key: string; text: string }[]; maxSelect?: number; answer: string }[];
}): ListeningQuestionType {
  const instr = (group.instruction || '').toLowerCase();

  if (
    group.imageUrl ||
    /\b(map|diagram|flow[\s-]?chart|floor[\s-]?plan|plan below|label the)\b/i.test(instr)
  ) {
    return 'Map, Diagram Label';
  }

  if (/\b(which (section|part|paragraph)|matching information)\b/i.test(instr)) {
    return 'Matching Information';
  }

  if (
    (group.legend && group.legend.length > 0) ||
    /\b(match|choose .* from the box|which opinion|which comment|who says|classify)\b/i.test(instr)
  ) {
    return 'Matching';
  }

  const hasMultiAnswerQ = group.questions.some(
    (q) => (q.maxSelect && q.maxSelect >= 2) || /^[A-H]\s*,\s*[A-H]/i.test(q.answer.trim())
  );
  if (
    hasMultiAnswerQ ||
    /\b(two|three|four|five)\s+(letters|answers|options|reasons|things|statements)\b/i.test(instr)
  ) {
    return 'Multiple Choice (Many Answers)';
  }

  if (
    group.questions.some((q) => q.options && q.options.length >= 2) ||
    /\bchoose the correct letter\b/i.test(instr)
  ) {
    return 'Multiple Choice (One Answer)';
  }

  if (/\bform\b/i.test(instr)) return 'Form Completion';
  if (/\bnotes?\b/i.test(instr)) return 'Note Completion';

  return group.type || 'Gap Filling';
}

export const ListeningBulkRelabelModal: React.FC<ListeningBulkRelabelModalProps> = ({
  open,
  exams,
  onClose,
  onSaveExam,
  onDoneNotice
}) => {
  const [filterMode, setFilterMode] = useState<'suspect' | 'gap' | 'all'>('suspect');
  const [search, setSearch] = useState('');
  const [draftTypes, setDraftTypes] = useState<Record<string, ListeningQuestionType>>({});
  const [saving, setSaving] = useState(false);

  const makeKey = (examId: string, pIdx: number, gIdx: number) => `${examId}::${pIdx}::${gIdx}`;

  const getEffectiveType = (
    examId: string,
    pIdx: number,
    gIdx: number,
    original: ListeningQuestionType
  ) => draftTypes[makeKey(examId, pIdx, gIdx)] ?? original;

  const suggestionsMap = useMemo(() => {
    const map = new Map<string, ListeningQuestionType>();
    exams.forEach((ex) => {
      ex.parts.forEach((part, pIdx) => {
        part.questionGroups.forEach((grp, gIdx) => {
          const suggested = suggestListeningGroupType(grp);
          if (suggested !== grp.type) {
            map.set(makeKey(ex.id, pIdx, gIdx), suggested);
          }
        });
      });
    });
    return map;
  }, [exams]);

  const modifiedExamIds = useMemo(() => {
    const ids = new Set<string>();
    exams.forEach((ex) => {
      ex.parts.forEach((part, pIdx) => {
        part.questionGroups.forEach((grp, gIdx) => {
          const next = draftTypes[makeKey(ex.id, pIdx, gIdx)];
          if (next && next !== grp.type) ids.add(ex.id);
        });
      });
    });
    return ids;
  }, [exams, draftTypes]);

  const visibleExams = useMemo(() => {
    const q = search.trim().toLowerCase();
    return exams.filter((ex) => {
      if (q) {
        const matchTitle = ex.title.toLowerCase().includes(q);
        const matchInstr = ex.parts.some((p) =>
          p.questionGroups.some((g) => g.instruction.toLowerCase().includes(q))
        );
        if (!matchTitle && !matchInstr) return false;
      }
      if (filterMode === 'suspect') {
        return ex.parts.some((p, pIdx) =>
          p.questionGroups.some((_, gIdx) => suggestionsMap.has(makeKey(ex.id, pIdx, gIdx)))
        );
      }
      if (filterMode === 'gap') {
        return ex.parts.some((p) =>
          p.questionGroups.some((g) => g.type === 'Gap Filling')
        );
      }
      return true;
    });
  }, [exams, filterMode, search, suggestionsMap]);

  if (!open) return null;

  const handleApplyAllSuggestions = () => {
    const next: Record<string, ListeningQuestionType> = { ...draftTypes };
    suggestionsMap.forEach((val, key) => {
      next[key] = val;
    });
    setDraftTypes(next);
  };

  const handleSaveAll = async () => {
    if (modifiedExamIds.size === 0) return;
    setSaving(true);
    let savedCount = 0;
    try {
      for (const ex of exams) {
        if (!modifiedExamIds.has(ex.id)) continue;
        const nextParts = ex.parts.map((part, pIdx) => ({
          ...part,
          questionGroups: part.questionGroups.map((grp, gIdx) => {
            const newType = getEffectiveType(ex.id, pIdx, gIdx, grp.type);
            if (newType === grp.type) return grp;
            return {
              ...grp,
              type: newType,
              questions: grp.questions.map((q) => ({ ...q, type: newType }))
            };
          })
        }));
        const nextQuestionTypes = Array.from(
          new Set(nextParts.flatMap((p) => p.questionGroups.map((g) => g.type)))
        );
        await onSaveExam({
          ...ex,
          parts: nextParts,
          questionTypes: nextQuestionTypes
        });
        savedCount++;
      }
      onDoneNotice(`Đã cập nhật nhãn câu hỏi cho ${savedCount} đề Listening!`);
      setDraftTypes({});
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl bg-white border border-brand-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-brand-100 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-base font-extrabold text-brand-950 flex items-center gap-2">
              <Tag className="w-4 h-4 text-brand-600" />
              Sửa nhãn loại câu hỏi Listening hàng loạt ({exams.length} đề)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Phát hiện {suggestionsMap.size} nhóm có thể đang gán nhầm nhãn (VD: Flow-chart / Diagram / Matching bị gắn thành Gap Filling).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="px-6 py-3 bg-brand-50/50 border-b border-brand-100 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'suspect', label: `Nghi ngờ sai nhãn (${suggestionsMap.size} nhóm)` },
                { id: 'gap', label: 'Đang gắn Gap Filling' },
                { id: 'all', label: `Tất cả (${exams.length} đề)` }
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilterMode(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold border ${
                  filterMode === t.id
                    ? 'bg-brand-600 text-white border-brand-600'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-brand-300'
                }`}
              >
                {t.label}
              </button>
            ))}

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên đề hoặc instruction..."
                className="pl-8 pr-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs w-56"
              />
            </div>
          </div>

          <button
            type="button"
            disabled={suggestionsMap.size === 0}
            onClick={handleApplyAllSuggestions}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-40 text-white text-xs font-bold"
          >
            <Wand2 className="w-3.5 h-3.5" /> Tự động áp dụng {suggestionsMap.size} gợi ý
          </button>
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {visibleExams.map((ex) => (
            <div key={ex.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm font-extrabold text-brand-950">{ex.title}</div>
                {modifiedExamIds.has(ex.id) && (
                  <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                    Đã chỉnh sửa
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {ex.parts.map((part, pIdx) =>
                  part.questionGroups.map((grp, gIdx) => {
                    const key = makeKey(ex.id, pIdx, gIdx);
                    const currentType = getEffectiveType(ex.id, pIdx, gIdx, grp.type);
                    const suggested = suggestionsMap.get(key);
                    const changed = currentType !== grp.type;
                    return (
                      <div
                        key={key}
                        className={`rounded-lg border p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                          changed
                            ? 'border-emerald-300 bg-emerald-50/40'
                            : suggested
                              ? 'border-amber-300 bg-amber-50/40'
                              : 'border-slate-100 bg-slate-50/60'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-800">
                            Part {part.partNumber} · {grp.title} ({grp.questions.length} câu)
                            {grp.imageUrl && (
                              <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded bg-brand-100 text-brand-700">
                                Có ảnh
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">
                            {grp.instruction}
                          </div>
                          {suggested && !changed && (
                            <div className="text-[11px] text-amber-700 font-semibold mt-1">
                              Gợi ý: {suggested}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <select
                            value={currentType}
                            onChange={(e) =>
                              setDraftTypes((prev) => ({
                                ...prev,
                                [key]: e.target.value as ListeningQuestionType
                              }))
                            }
                            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-brand-950"
                          >
                            {LISTENING_TYPE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          ))}

          {visibleExams.length === 0 && (
            <div className="text-center py-10 text-sm text-slate-500">
              Không có đề Listening nào khớp với bộ lọc hiện tại.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-brand-100 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Đã thay đổi {modifiedExamIds.size} đề Listening
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={saving || modifiedExamIds.size === 0}
              onClick={() => void handleSaveAll()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white text-xs font-bold"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Lưu tất cả thay đổi ({modifiedExamIds.size} đề)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
