import React, { useState, useMemo, useEffect } from 'react';
import { X, Trash2, CheckCircle2, AlertTriangle, Loader2, CopyCheck } from 'lucide-react';
import { ListeningExam } from '../types';

interface ListeningDuplicateCleanupModalProps {
  open: boolean;
  exams: ListeningExam[];
  onClose: () => void;
  onDeleteExam: (id: string) => Promise<void>;
  onDoneNotice: (msg: string) => void;
}

interface DuplicateGroup {
  key: string;
  label: string;
  exams: ListeningExam[];
  recommendedKeepId: string;
}

function scoreExamQuality(ex: ListeningExam): number {
  let score = 0;
  if (ex.parts.some((p) => Boolean(p.audioUrl))) score += 100;
  if (ex.parts.some((p) => p.questionGroups.some((g) => Boolean(g.imageUrl)))) score += 50;
  if (ex.source && ex.source !== 'Not specified') score += 20;
  if (ex.tag === 'Bulk Import' || ex.id.includes('bulk')) score += 15;
  const tsMatch = ex.id.match(/(\d{13})/);
  if (tsMatch) score += Number(tsMatch[1]) / 1e13;
  return score;
}

export const ListeningDuplicateCleanupModal: React.FC<ListeningDuplicateCleanupModalProps> = ({
  open,
  exams,
  onClose,
  onDeleteExam,
  onDoneNotice
}) => {
  const duplicateGroups = useMemo<DuplicateGroup[]>(() => {
    const map = new Map<string, ListeningExam[]>();
    exams.forEach((ex) => {
      const key = `${ex.title.trim().toLowerCase()}::${ex.partLabel.trim().toLowerCase()}`;
      const list = map.get(key) || [];
      list.push(ex);
      map.set(key, list);
    });

    const groups: DuplicateGroup[] = [];
    map.forEach((list, key) => {
      if (list.length < 2) return;
      const sorted = [...list].sort((a, b) => scoreExamQuality(b) - scoreExamQuality(a));
      groups.push({
        key,
        label: `${sorted[0].title} (${sorted[0].partLabel})`,
        exams: sorted,
        recommendedKeepId: sorted[0].id
      });
    });

    return groups.sort((a, b) => a.label.localeCompare(b.label));
  }, [exams]);

  const [deleteIds, setDeleteIds] = useState<Record<string, boolean>>({});
  const [deleting, setDeleting] = useState(false);
  const [progressText, setProgressText] = useState('');

  useEffect(() => {
    if (!open) return;
    const initial: Record<string, boolean> = {};
    duplicateGroups.forEach((grp) => {
      grp.exams.forEach((ex) => {
        initial[ex.id] = ex.id !== grp.recommendedKeepId;
      });
    });
    setDeleteIds(initial);
  }, [open, duplicateGroups]);

  const selectedDeleteIds = useMemo(
    () => Object.entries(deleteIds).filter(([, checked]) => checked).map(([id]) => id),
    [deleteIds]
  );

  if (!open) return null;

  const handleDeleteSelected = async () => {
    if (selectedDeleteIds.length === 0) return;
    setDeleting(true);
    let deletedCount = 0;
    try {
      for (let i = 0; i < selectedDeleteIds.length; i++) {
        const id = selectedDeleteIds[i];
        setProgressText(`Đang xóa (${i + 1}/${selectedDeleteIds.length})...`);
        await onDeleteExam(id);
        deletedCount++;
      }
      onDoneNotice(`Đã xóa ${deletedCount} đề Listening trùng lặp!`);
      onClose();
    } finally {
      setDeleting(false);
      setProgressText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-white border border-brand-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-brand-100 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-base font-extrabold text-brand-950 flex items-center gap-2">
              <CopyCheck className="w-4 h-4 text-rose-600" />
              Kiểm tra & Xóa đề Listening trùng ({duplicateGroups.length} nhóm trùng)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Hệ thống tự giữ lại bản đầy đủ/mới nhất (có Audio MP3, Nguồn đề, Ảnh) và tích chọn sẵn các bản cũ bị trùng để xóa.
            </p>
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {duplicateGroups.length === 0 ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-8 text-center space-y-2">
              <CheckCircle2 className="w-8 h-8 text-emerald-600 mx-auto" />
              <div className="text-sm font-bold text-emerald-900">Không có đề Listening nào bị trùng lặp</div>
              <p className="text-xs text-emerald-700">Danh sách đề hiện tại đều có tên và Part riêng biệt.</p>
            </div>
          ) : (
            duplicateGroups.map((grp) => (
              <div key={grp.key} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-sm font-extrabold text-brand-950">{grp.label}</div>
                  <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-700 text-[11px] font-bold">
                    {grp.exams.length} bản
                  </span>
                </div>

                <div className="space-y-2">
                  {grp.exams.map((ex) => {
                    const markedDelete = Boolean(deleteIds[ex.id]);
                    const isRecommendedKeep = ex.id === grp.recommendedKeepId;
                    const hasAudio = ex.parts.some((p) => Boolean(p.audioUrl));
                    const hasDiagram = ex.parts.some((p) => p.questionGroups.some((g) => Boolean(g.imageUrl)));
                    return (
                      <label
                        key={ex.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-lg border cursor-pointer text-xs ${
                          markedDelete
                            ? 'border-rose-300 bg-rose-50/60'
                            : 'border-emerald-300 bg-emerald-50/50'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <input
                            type="checkbox"
                            checked={markedDelete}
                            onChange={() =>
                              setDeleteIds((prev) => ({ ...prev, [ex.id]: !prev[ex.id] }))
                            }
                            className="rounded accent-rose-600"
                          />
                          <div className="min-w-0">
                            <div className="font-bold text-slate-800 flex flex-wrap items-center gap-1.5">
                              <span>{markedDelete ? 'Sẽ xóa' : 'Giữ lại'}</span>
                              {isRecommendedKeep && (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px]">
                                  Khuyên giữ
                                </span>
                              )}
                              {ex.tag && (
                                <span className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px]">
                                  {ex.tag}
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                              Nguồn: {ex.source || 'Not specified'} · {hasAudio ? 'Có MP3' : 'Không có MP3'}
                              {hasDiagram ? ' · Có ảnh sơ đồ' : ''} · ID: {ex.id}
                            </div>
                          </div>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-brand-100 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5">
            {deleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
                <span>{progressText}</span>
              </>
            ) : (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>Đã chọn {selectedDeleteIds.length} đề trùng để xóa</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={deleting}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={deleting || selectedDeleteIds.length === 0}
              onClick={() => void handleDeleteSelected()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold"
            >
              {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
              Xác nhận xóa {selectedDeleteIds.length} đề trùng
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
