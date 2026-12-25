import React, { useState, useMemo } from 'react';
import {
  X,
  FolderUp,
  FileUp,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Music,
  Image as ImageIcon,
  Layers
} from 'lucide-react';
import { ListeningExam, ListeningPart, ListeningQuestionType } from '../types';
import { parseListeningImportText } from '../utils/bulkImport';
import { suggestListeningGroupType } from './ListeningBulkRelabelModal';
import { uploadMediaFile } from '../lib/supabase';

interface ListeningBulkUploadModalProps {
  open: boolean;
  existingExams: ListeningExam[];
  onClose: () => void;
  onSaveExam: (exam: ListeningExam) => Promise<void>;
  onDoneNotice: (msg: string) => void;
}

interface ParsedBulkItem {
  id: string;
  selected: boolean;
  folderKey: string;
  fileName: string;
  title: string;
  partLabel: string;
  partNumber: number;
  source: string;
  transcript: { speaker: string; text: string }[];
  groups: ReturnType<typeof parseListeningImportText>['groups'];
  questionTypes: ListeningQuestionType[];
  totalQuestions: number;
  audioFile?: File;
  diagramFile?: File;
  duplicateOf?: ListeningExam;
}

function normalizeToken(str: string): string {
  return str
    .toLowerCase()
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function extractPartNum(name: string): number {
  const m = name.match(/part\s*(\d)/i);
  return m ? Number(m[1]) : 1;
}

export const ListeningBulkUploadModal: React.FC<ListeningBulkUploadModalProps> = ({
  open,
  existingExams,
  onClose,
  onSaveExam,
  onDoneNotice
}) => {
  const [items, setItems] = useState<ParsedBulkItem[]>([]);
  const [defaultSource, setDefaultSource] = useState('');
  const [autoBundleFull, setAutoBundleFull] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const selectedCount = useMemo(() => items.filter((i) => i.selected).length, [items]);
  const duplicateItems = useMemo(() => items.filter((i) => Boolean(i.duplicateOf)), [items]);

  if (!open) return null;

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg('');

    const files = Array.from(fileList);
    const txtFiles = files.filter((f) => /\.txt$/i.test(f.name) && !/^backtrack\.txt$/i.test(f.name));
    const audioFiles = files.filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f.name));
    const imageFiles = files.filter((f) => /\.(png|jpe?g|webp)$/i.test(f.name));

    if (txtFiles.length === 0) {
      setErrorMsg('Không tìm thấy file .txt đề Listening nào trong lựa chọn vừa rồi.');
      return;
    }

    const parsedItems: ParsedBulkItem[] = [];

    for (let idx = 0; idx < txtFiles.length; idx++) {
      const txtFile = txtFiles[idx];
      const relPath = (txtFile as any).webkitRelativePath || txtFile.name;
      const pathParts = relPath.split('/').filter(Boolean);
      const folderKey = pathParts.length > 1 ? pathParts.slice(0, -1).join(' / ') : 'Uploaded';

      const rawText = await txtFile.text();
      const parsed = parseListeningImportText(rawText);
      if (!parsed.title && parsed.groups.length === 0) continue;

      const partNumber = extractPartNum(parsed.partLabel || txtFile.name);
      const txtBase = normalizeToken(txtFile.name);

      // Pair audio file: prefer same folder + same base or "part X"
      const audioFile = audioFiles.find((af) => {
        const aRel = (af as any).webkitRelativePath || af.name;
        const aParts = aRel.split('/').filter(Boolean);
        const aFolder = aParts.length > 1 ? aParts.slice(0, -1).join(' / ') : 'Uploaded';
        if (pathParts.length > 1 && aParts.length > 1 && aFolder !== folderKey) return false;
        const aBase = normalizeToken(af.name);
        return (
          aBase === txtBase ||
          aBase === `${txtBase} audio` ||
          aBase.startsWith(`part ${partNumber}`) ||
          aBase.includes(`part ${partNumber}`)
        );
      });

      // Pair diagram image if folder/test/part matches
      const folderTokens = normalizeToken(folderKey);
      const diagramFile = imageFiles.find((img) => {
        const iBase = normalizeToken(img.name);
        if (iBase === txtBase) return true;
        if (folderTokens && folderTokens !== 'uploaded') {
          const testMatch = folderKey.match(/test\s*\d+/i)?.[0]?.toLowerCase();
          const volMatch = folderKey.match(/vol\s*\d+/i)?.[0]?.toLowerCase();
          const hasPart = iBase.includes(`part ${partNumber}`);
          const hasTest = !testMatch || iBase.includes(testMatch);
          const hasVol = !volMatch || iBase.includes(volMatch);
          return hasPart && hasTest && hasVol;
        }
        return false;
      });

      // Refine group types with smart suggestion (only use the group's own imageUrl, never the part-level diagramFile)
      const refinedGroups = parsed.groups.map((grp) => {
        const suggested = suggestListeningGroupType({
          type: grp.type as ListeningQuestionType,
          instruction: grp.instruction,
          imageUrl: grp.imageUrl,
          legend: grp.legend,
          questions: grp.questions.map((q) => ({
            options: q.options?.map((o) => ({ key: o.charAt(0), text: o })),
            maxSelect: q.maxSelect,
            answer: q.answer
          }))
        });
        return { ...grp, type: suggested };
      });

      const transcriptLines = parsed.transcriptText
        .split(/\n+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .map((line) => {
          const colonIdx = line.indexOf(':');
          if (colonIdx > 0 && colonIdx < 25) {
            return { speaker: line.slice(0, colonIdx).trim(), text: line.slice(colonIdx + 1).trim() };
          }
          return { speaker: 'Speaker', text: line };
        });

      const derivedSource =
        parsed.source?.trim() ||
        defaultSource.trim() ||
        (folderKey !== 'Uploaded' ? folderKey.replace(/\s*\/\s*/g, ' - ') : 'Đề trung tâm Cô Hòa');

      const normTitle = (parsed.title || txtFile.name.replace(/\.txt$/i, '')).trim().toLowerCase();
      const normPart = (parsed.partLabel || `Part ${partNumber}`).trim().toLowerCase();
      const duplicateOf = existingExams.find(
        (ex) =>
          ex.title.trim().toLowerCase() === normTitle &&
          ex.partLabel.trim().toLowerCase() === normPart
      );

      parsedItems.push({
        id: `${folderKey}-${txtFile.name}-${idx}`,
        selected: refinedGroups.length > 0,
        folderKey,
        fileName: txtFile.name,
        title: parsed.title || txtFile.name.replace(/\.txt$/i, ''),
        partLabel: parsed.partLabel || `Part ${partNumber}`,
        partNumber,
        source: derivedSource,
        transcript:
          transcriptLines.length > 0
            ? transcriptLines
            : [{ speaker: 'Audio', text: 'Nghe file MP3 đính kèm để trả lời câu hỏi.' }],
        groups: refinedGroups,
        questionTypes: Array.from(new Set(refinedGroups.map((g) => g.type as ListeningQuestionType))),
        totalQuestions: refinedGroups.reduce((s, g) => s + g.questions.length, 0),
        audioFile,
        diagramFile,
        duplicateOf
      });
    }

    parsedItems.sort((a, b) => a.folderKey.localeCompare(b.folderKey) || a.partNumber - b.partNumber);
    setItems(parsedItems);
  };

  const buildPartFromItem = (
    item: ParsedBulkItem,
    partNumber: number,
    audioUrl: string | undefined,
    diagramUrl: string | undefined,
    qStart: number
  ): { part: ListeningPart; nextQ: number } => {
    let qCounter = qStart;
    const questionGroups = item.groups.map((grp) => {
      const startNum = qCounter;
      const qs = grp.questions.map((q) => {
        const opts = q.options
          ? q.options.map((optStr) => {
              const m = optStr.match(/^([A-Z])[.)\s]+(.*)$/i);
              return m ? { key: m[1].toUpperCase(), text: m[2].trim() } : { key: optStr, text: optStr };
            })
          : undefined;
        return {
          id: qCounter++,
          type: grp.type as ListeningQuestionType,
          prompt: q.prompt,
          options: opts,
          maxSelect: q.maxSelect,
          answer: q.answer,
          hint: 'Chú ý nghe kỹ từ khóa liên quan.',
          explanation: q.explanation || `Đáp án đúng: ${q.answer}`
        };
      });
      const endNum = qCounter - 1;
      const needsDiagram = grp.type === 'Map, Diagram Label';
      return {
        title: startNum === endNum ? `Question ${startNum}` : `Questions ${startNum}–${endNum}`,
        instruction: grp.instruction,
        type: grp.type as ListeningQuestionType,
        legend: grp.legend,
        imageUrl: needsDiagram && diagramUrl ? diagramUrl : grp.imageUrl,
        questions: qs
      };
    });

    return {
      part: {
        partNumber,
        title: item.title,
        context: 'Audio bài nghe do trung tâm IELTS Cô Hòa đăng tải.',
        audioUrl,
        transcript: item.transcript,
        questionGroups
      },
      nextQ: qCounter
    };
  };

  const handleUploadAll = async () => {
    const activeItems = items.filter((i) => i.selected);
    if (activeItems.length === 0) return;

    setUploading(true);
    setErrorMsg('');
    try {
      const uploadedAudioUrls = new Map<string, string>();
      const uploadedImageUrls = new Map<string, string>();
      const singleExamIds = new Map<string, string>();

      for (let idx = 0; idx < activeItems.length; idx++) {
        const item = activeItems[idx];
        setProgressText(`Đang tải lên (${idx + 1}/${activeItems.length}): ${item.title}`);

        let audioUrl: string | undefined;
        if (item.audioFile) {
          audioUrl = await uploadMediaFile(item.audioFile, 'audio');
          uploadedAudioUrls.set(item.id, audioUrl);
        }

        let diagramUrl: string | undefined;
        if (item.diagramFile) {
          diagramUrl = await uploadMediaFile(item.diagramFile, 'images');
          uploadedImageUrls.set(item.id, diagramUrl);
        }

        const { part } = buildPartFromItem(item, 1, audioUrl, diagramUrl, 1);
        const singleId = `list-bulk-${Date.now()}-${idx}`;
        singleExamIds.set(item.id, singleId);
        const exam: ListeningExam = {
          id: singleId,
          title: item.title,
          format: 'single',
          source: defaultSource.trim() || item.source,
          partLabel: item.partLabel,
          questionTypes: item.questionTypes,
          defaultMinutes: 10,
          attemptsCount: 1,
          tag: 'Bulk Import',
          parts: [part]
        };
        await onSaveExam(exam);
      }

      // Optionally bundle folders that have 4 parts into Full Listening Exams
      let fullCreated = 0;
      if (autoBundleFull) {
        const byFolder = new Map<string, ParsedBulkItem[]>();
        activeItems.forEach((it) => {
          const list = byFolder.get(it.folderKey) || [];
          list.push(it);
          byFolder.set(it.folderKey, list);
        });

        for (const [folderKey, list] of byFolder.entries()) {
          const p1 = list.find((x) => x.partNumber === 1);
          const p2 = list.find((x) => x.partNumber === 2);
          const p3 = list.find((x) => x.partNumber === 3);
          const p4 = list.find((x) => x.partNumber === 4);
          if (p1 && p2 && p3 && p4) {
            let qNext = 1;
            const parts: ListeningPart[] = [];
            for (const [idx, pItem] of [p1, p2, p3, p4].entries()) {
              const built = buildPartFromItem(
                pItem,
                idx + 1,
                uploadedAudioUrls.get(pItem.id),
                uploadedImageUrls.get(pItem.id),
                qNext
              );
              parts.push({ ...built.part, sourceExamId: singleExamIds.get(pItem.id) });
              qNext = built.nextQ;
            }
            const fullTitle =
              folderKey !== 'Uploaded'
                ? `[Full Listening] ${folderKey.replace(/\s*\/\s*/g, ' - ')}`
                : `[Full Listening] ${p1.title}`;
            const fullExam: ListeningExam = {
              id: `list-full-bulk-${Date.now()}-${fullCreated}`,
              title: fullTitle,
              format: 'full',
              source: defaultSource.trim() || p1.source,
              partLabel: 'Full 4 Parts',
              questionTypes: Array.from(new Set(parts.flatMap((p) => p.questionGroups.map((g) => g.type)))),
              defaultMinutes: 35,
              attemptsCount: 1,
              tag: 'Full Test CBT',
              parts
            };
            await onSaveExam(fullExam);
            fullCreated++;
          }
        }
      }

      onDoneNotice(
        `Đã đăng thành công ${activeItems.length} bài Listening${
          fullCreated > 0 ? ` và tự động ghép ${fullCreated} đề Full 4 Parts` : ''
        }!`
      );
      setItems([]);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lỗi trong quá trình tải lên hàng loạt.');
    } finally {
      setUploading(false);
      setProgressText('');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-5xl max-h-[90vh] rounded-2xl bg-white border border-brand-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-brand-100 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-base font-extrabold text-brand-950 flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand-600" />
              Bulk Upload đề Listening (.txt + .mp3 + Diagram)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Chọn cả thư mục (VD: Vol 2 / Test 7) hoặc chọn nhiều file cùng lúc để tự động ghép Part, Audio MP3 và ảnh sơ đồ.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={uploading}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Upload Controls */}
        <div className="px-6 py-4 bg-brand-50/50 border-b border-brand-100 space-y-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold">
              <FolderUp className="w-4 h-4" /> Chọn cả thư mục (Vol / Test)
              <input
                type="file"
                {...({ webkitdirectory: '', directory: '' } as any)}
                multiple
                className="hidden"
                onChange={(e) => {
                  void handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>

            <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent-600 hover:bg-accent-700 text-white text-xs font-bold">
              <FileUp className="w-4 h-4" /> Chọn nhiều file (.txt, .mp3, ảnh)
              <input
                type="file"
                multiple
                accept=".txt,.mp3,.wav,.m4a,.ogg,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={(e) => {
                  void handleFilesSelected(e.target.files);
                  e.target.value = '';
                }}
              />
            </label>

            <input
              value={defaultSource}
              onChange={(e) => setDefaultSource(e.target.value)}
              placeholder="Nguồn đề chung (bỏ trống sẽ tự lấy theo tên thư mục)"
              className="flex-1 min-w-[220px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={autoBundleFull}
              onChange={(e) => setAutoBundleFull(e.target.checked)}
              className="rounded accent-brand-600"
            />
            Tự động ghép thành đề Full 4 Parts nếu thư mục có đủ Part 1 – Part 4
          </label>
        </div>

        {/* Preview List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {errorMsg}
            </div>
          )}

          {duplicateItems.length > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Phát hiện {duplicateItems.length} bài có tên và Part giống đề đã có trên hệ thống.
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) =>
                    prev.map((x) => (x.duplicateOf ? { ...x, selected: false } : x))
                  )
                }
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-[11px] font-bold text-amber-900"
              >
                Bỏ chọn {duplicateItems.length} bài trùng
              </button>
            </div>
          )}

          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                item.selected ? 'border-brand-200 bg-white' : 'border-slate-100 bg-slate-50 opacity-60'
              }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <input
                  type="checkbox"
                  checked={item.selected}
                  onChange={() =>
                    setItems((prev) =>
                      prev.map((x) => (x.id === item.id ? { ...x, selected: !x.selected } : x))
                    )
                  }
                  className="mt-1 rounded accent-brand-600"
                />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded bg-brand-100 text-brand-800 text-[11px] font-bold">
                      {item.partLabel}
                    </span>
                    <span className="text-xs font-extrabold text-brand-950 truncate">{item.title}</span>
                    {item.duplicateOf && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold">
                        Trùng đề cũ
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {item.folderKey} · {item.fileName} · {item.totalQuestions} câu · Nguồn: {defaultSource.trim() || item.source}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {item.questionTypes.map((qt) => (
                      <span
                        key={qt}
                        className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 text-[10px] font-semibold"
                      >
                        {qt}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0 text-[11px]">
                {item.audioFile ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    <Music className="w-3.5 h-3.5" /> {item.audioFile.name}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 font-semibold">
                    Chưa có MP3
                  </span>
                )}
                {item.diagramFile && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                    <ImageIcon className="w-3.5 h-3.5" /> {item.diagramFile.name}
                  </span>
                )}
              </div>
            </div>
          ))}

          {items.length === 0 && (
            <div className="text-center py-12 text-sm text-slate-500">
              Chưa chọn file nào. Hãy bấm <strong>Chọn cả thư mục</strong> hoặc <strong>Chọn nhiều file</strong> ở trên để xem trước danh sách đề.
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-brand-100 bg-slate-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1.5">
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-brand-600" />
                <span>{progressText}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Đã chọn {selectedCount} bài Listening sẵn sàng đăng</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              disabled={uploading}
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={uploading || selectedCount === 0}
              onClick={() => void handleUploadAll()}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 disabled:opacity-40 text-white text-xs font-bold"
            >
              {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileUp className="w-4 h-4" />}
              Tải lên & Đăng hàng loạt ({selectedCount})
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
