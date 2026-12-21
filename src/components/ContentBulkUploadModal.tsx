import React, { useState, useMemo, useEffect } from 'react';
import {
  X,
  FolderUp,
  FileUp,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Layers,
  Image as ImageIcon,
  Music,
  Video
} from 'lucide-react';
import {
  ContentKind,
  ReadingExam,
  ReadingQuestionType,
  WritingExam,
  WritingCategory,
  SpeakingExam,
  VocabTopic,
  DictationTopic,
  VideoLesson,
  VideoCategory
} from '../types';
import {
  parseReadingImportText,
  parseWritingImportText,
  parseSpeakingImportText,
  parseVocabCsv,
  parseDictationImportText
} from '../utils/bulkImport';
import { uploadMediaFile, uploadVideoFile } from '../lib/supabase';

export type BulkUploadKind = Exclude<ContentKind, 'listening' | 'fulltest'>;

interface ContentBulkUploadModalProps {
  open: boolean;
  kind: BulkUploadKind;
  existingTitles: string[];
  onClose: () => void;
  onSaveItem: (kind: ContentKind, item: any) => Promise<void>;
  onDoneNotice: (msg: string) => void;
}

interface BulkPreviewItem {
  id: string;
  selected: boolean;
  folderKey: string;
  fileName: string;
  title: string;
  subtitle: string;
  source: string;
  isDuplicate: boolean;
  mediaFile?: File;
  videoFile?: File;
  payload: any;
}

const KIND_LABELS: Record<BulkUploadKind, { title: string; accept: string; hint: string }> = {
  reading: {
    title: 'Bulk Upload đề Reading (.txt + ảnh sơ đồ)',
    accept: '.txt,.png,.jpg,.jpeg,.webp',
    hint: 'Chọn thư mục hoặc nhiều file .txt chuẩn Reading (có thể kèm ảnh sơ đồ trùng tên).'
  },
  writing: {
    title: 'Bulk Upload đề Writing (.txt + ảnh biểu đồ)',
    accept: '.txt,.png,.jpg,.jpeg,.webp',
    hint: 'Chọn nhiều file .txt đề Writing Task 1 / Task 2 (có thể kèm ảnh biểu đồ Task 1).'
  },
  speaking: {
    title: 'Bulk Upload đề Speaking (.txt)',
    accept: '.txt',
    hint: 'Chọn nhiều file .txt đề Speaking (Part 1 / Part 2 / Part 3 / Full 3 Parts).'
  },
  vocabulary: {
    title: 'Bulk Upload bộ Từ vựng (.csv / .txt)',
    accept: '.csv,.tsv,.txt',
    hint: 'Mỗi file CSV/TSV tạo thành 1 chủ đề Từ vựng Flashcard.'
  },
  dictation: {
    title: 'Bulk Upload bài Nghe chính tả (.txt + .mp3)',
    accept: '.txt,.mp3,.wav,.m4a,.ogg',
    hint: 'Chọn các file .txt Nghe chính tả (có thể kèm file .mp3 trùng tên).'
  },
  video: {
    title: 'Bulk Upload Video hướng dẫn (.mp4 / .webm)',
    accept: 'video/*,.mp4,.webm,.mov',
    hint: 'Chọn nhiều file video (< 500MB/file) để đăng hàng loạt lên Kho Video.'
  }
};

function norm(s: string): string {
  return s.toLowerCase().replace(/\.[a-z0-9]+$/i, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

export const ContentBulkUploadModal: React.FC<ContentBulkUploadModalProps> = ({
  open,
  kind,
  existingTitles,
  onClose,
  onSaveItem,
  onDoneNotice
}) => {
  const [items, setItems] = useState<BulkPreviewItem[]>([]);
  const [defaultSource, setDefaultSource] = useState('');
  const [videoCategory, setVideoCategory] = useState<VideoCategory>('Reading');
  const [uploading, setUploading] = useState(false);
  const [progressText, setProgressText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setItems([]);
    setErrorMsg('');
    setProgressText('');
  }, [kind, open]);

  const existingSet = useMemo(
    () => new Set(existingTitles.map((t) => t.trim().toLowerCase())),
    [existingTitles]
  );

  const selectedCount = useMemo(() => items.filter((i) => i.selected).length, [items]);
  const duplicateCount = useMemo(() => items.filter((i) => i.isDuplicate).length, [items]);

  if (!open) return null;

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg('');
    const files = Array.from(fileList);
    const parsedItems: BulkPreviewItem[] = [];

    if (kind === 'video') {
      const videoFiles = files.filter((f) => /\.(mp4|webm|mov|m4v)$/i.test(f.name) || f.type.startsWith('video/'));
      if (videoFiles.length === 0) {
        setErrorMsg('Không tìm thấy file video (.mp4, .webm, .mov) nào.');
        return;
      }
      videoFiles.forEach((vf, idx) => {
        const title = vf.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
        const tooBig = vf.size > 500 * 1024 * 1024;
        parsedItems.push({
          id: `vid-${idx}-${vf.name}`,
          selected: !tooBig,
          folderKey: 'Video',
          fileName: vf.name,
          title,
          subtitle: `${(vf.size / (1024 * 1024)).toFixed(1)} MB${tooBig ? ' (Vượt 500MB)' : ''}`,
          source: videoCategory,
          isDuplicate: existingSet.has(title.toLowerCase()),
          videoFile: vf,
          payload: { title }
        });
      });
      setItems(parsedItems);
      return;
    }

    const txtFiles = files.filter((f) =>
      kind === 'vocabulary' ? /\.(csv|tsv|txt)$/i.test(f.name) : /\.txt$/i.test(f.name)
    );
    const imgFiles = files.filter((f) => /\.(png|jpe?g|webp)$/i.test(f.name));
    const audioFiles = files.filter((f) => /\.(mp3|wav|m4a|ogg)$/i.test(f.name));

    if (txtFiles.length === 0) {
      setErrorMsg('Không tìm thấy file nội dung phù hợp (.txt / .csv).');
      return;
    }

    for (let idx = 0; idx < txtFiles.length; idx++) {
      const file = txtFiles[idx];
      const relPath = (file as any).webkitRelativePath || file.name;
      const pathParts = relPath.split('/').filter(Boolean);
      const folderKey = pathParts.length > 1 ? pathParts.slice(0, -1).join(' / ') : 'Uploaded';
      const base = norm(file.name);
      const rawText = await file.text();

      if (kind === 'reading') {
        const parsed = parseReadingImportText(rawText);
        if (!parsed.title && parsed.groups.length === 0) continue;
        const title = parsed.title || file.name.replace(/\.txt$/i, '');
        const img = imgFiles.find((im) => norm(im.name) === base);
        const totalQ = parsed.groups.reduce((s, g) => s + g.questions.length, 0);
        parsedItems.push({
          id: `read-${idx}-${file.name}`,
          selected: parsed.groups.length > 0,
          folderKey,
          fileName: file.name,
          title,
          subtitle: `${parsed.passageLabel} · ${totalQ} câu`,
          source: parsed.source || defaultSource.trim() || 'Đề trung tâm Cô Hòa',
          isDuplicate: existingSet.has(title.toLowerCase()),
          mediaFile: img,
          payload: parsed
        });
      } else if (kind === 'writing') {
        const parsed = parseWritingImportText(rawText);
        const title = parsed.title || file.name.replace(/\.txt$/i, '');
        const img = imgFiles.find((im) => norm(im.name) === base);
        parsedItems.push({
          id: `write-${idx}-${file.name}`,
          selected: Boolean(parsed.promptBody),
          folderKey,
          fileName: file.name,
          title,
          subtitle: `Task ${parsed.taskNumber} · ${parsed.category}`,
          source: parsed.source || defaultSource.trim() || 'Đề trung tâm Cô Hòa',
          isDuplicate: existingSet.has(title.toLowerCase()),
          mediaFile: img,
          payload: parsed
        });
      } else if (kind === 'speaking') {
        const parsed = parseSpeakingImportText(rawText);
        const title = parsed.title || file.name.replace(/\.txt$/i, '');
        parsedItems.push({
          id: `speak-${idx}-${file.name}`,
          selected: parsed.questions.length > 0,
          folderKey,
          fileName: file.name,
          title,
          subtitle: `${parsed.partLabel} · ${parsed.questions.length} câu`,
          source: parsed.source || defaultSource.trim() || 'Đề trung tâm Cô Hòa',
          isDuplicate: existingSet.has(title.toLowerCase()),
          payload: parsed
        });
      } else if (kind === 'vocabulary') {
        const cards = parseVocabCsv(rawText);
        const title = file.name.replace(/\.(csv|tsv|txt)$/i, '').replace(/[_-]+/g, ' ').trim();
        parsedItems.push({
          id: `vocab-${idx}-${file.name}`,
          selected: cards.length > 0,
          folderKey,
          fileName: file.name,
          title,
          subtitle: `${cards.length} thẻ từ vựng`,
          source: defaultSource.trim() || 'Band 6.5 – 8.0+',
          isDuplicate: existingSet.has(title.toLowerCase()),
          payload: cards
        });
      } else if (kind === 'dictation') {
        const parsed = parseDictationImportText(rawText);
        const title = parsed.title || file.name.replace(/\.txt$/i, '');
        const audio = audioFiles.find((af) => norm(af.name) === base);
        parsedItems.push({
          id: `dict-${idx}-${file.name}`,
          selected: parsed.sentences.length > 0,
          folderKey,
          fileName: file.name,
          title,
          subtitle: `${parsed.level} · ${parsed.sentences.length} câu`,
          source: defaultSource.trim() || parsed.level,
          isDuplicate: existingSet.has(title.toLowerCase()),
          mediaFile: audio,
          payload: parsed
        });
      }
    }

    setItems(parsedItems);
  };

  const handleUploadAll = async () => {
    const active = items.filter((i) => i.selected);
    if (active.length === 0) return;
    setUploading(true);
    setErrorMsg('');

    try {
      for (let idx = 0; idx < active.length; idx++) {
        const item = active[idx];
        setProgressText(`Đang đăng (${idx + 1}/${active.length}): ${item.title}`);

        if (kind === 'reading') {
          const p = item.payload as ReturnType<typeof parseReadingImportText>;
          let imgUrl: string | undefined;
          if (item.mediaFile) {
            imgUrl = await uploadMediaFile(item.mediaFile, 'images');
          }
          let qCounter = 1;
          const questionGroups = p.groups.map((grp) => {
            const startNum = qCounter;
            const qs = grp.questions.map((q) => ({
              id: qCounter++,
              type: grp.type as ReadingQuestionType,
              prompt: q.prompt,
              options: q.options,
              maxSelect: q.maxSelect,
              answer: q.answer,
              hint: 'Đọc kỹ từ khóa trong câu hỏi và đối chiếu đoạn văn.',
              explanation: q.explanation || `Đáp án chuẩn: ${q.answer}`
            }));
            const endNum = qCounter - 1;
            return {
              title: startNum === endNum ? `Question ${startNum}` : `Questions ${startNum}–${endNum}`,
              instruction: grp.instruction,
              type: grp.type as ReadingQuestionType,
              legend: grp.legend,
              imageUrl: grp.type === 'Map, Diagram Label' && imgUrl ? imgUrl : grp.imageUrl,
              questions: qs
            };
          });
          const exam: ReadingExam = {
            id: `read-bulk-${Date.now()}-${idx}`,
            title: item.title,
            format: 'single',
            source: defaultSource.trim() || item.source,
            passageLabel: p.passageLabel || 'Passage 1',
            questionTypes: Array.from(new Set(p.groups.map((g) => g.type as ReadingQuestionType))),
            defaultMinutes: 20,
            attemptsCount: 1,
            coverGradient: 'from-brand-700 via-brand-600 to-accent-500',
            tag: 'Bulk Import',
            parts: [
              {
                partNumber: 1,
                title: item.title,
                paragraphs: p.paragraphsText.split(/\n+/).map((x) => x.trim()).filter(Boolean),
                questionGroups
              }
            ]
          };
          await onSaveItem('reading', exam);
        } else if (kind === 'writing') {
          const p = item.payload as ReturnType<typeof parseWritingImportText>;
          let imgUrl: string | undefined;
          if (item.mediaFile) {
            imgUrl = await uploadMediaFile(item.mediaFile, 'images');
          }
          const cat = p.category as WritingCategory;
          const exam: WritingExam = {
            id: `write-bulk-${Date.now()}-${idx}`,
            title: item.title,
            format: 'single',
            source: defaultSource.trim() || item.source,
            taskLabel: `Task ${p.taskNumber}`,
            taskType: `Task ${p.taskNumber}`,
            category: cat,
            defaultMinutes: p.taskNumber === 1 ? 20 : 40,
            attemptsCount: 1,
            tag: cat,
            tasks: [
              {
                taskNumber: p.taskNumber,
                minWords: p.taskNumber === 1 ? 150 : 250,
                recommendedMinutes: p.taskNumber === 1 ? 20 : 40,
                category: cat,
                promptTitle: p.promptTitle,
                promptBody: p.promptBody,
                chartImageUrl: imgUrl,
                hints: {
                  outline: p.outline.length > 0 ? p.outline : ['Introduction', 'Overview / Thesis', 'Body 1', 'Body 2'],
                  usefulVocab: p.usefulVocab
                },
                sampleAnswer: p.sampleAnswer || 'Bài mẫu đang được cập nhật.',
                paraphraseModels: {
                  band7: p.band7 || p.promptBody,
                  band8: p.band8 || p.promptBody,
                  keyUpgrades: []
                }
              }
            ]
          };
          await onSaveItem('writing', exam);
        } else if (kind === 'speaking') {
          const p = item.payload as ReturnType<typeof parseSpeakingImportText>;
          const exam: SpeakingExam = {
            id: `speak-bulk-${Date.now()}-${idx}`,
            title: item.title,
            format: p.partLabel === 'Full 3 Parts' ? 'full' : 'single',
            source: defaultSource.trim() || item.source,
            partLabel: p.partLabel,
            tag: p.tag,
            defaultMinutes: p.defaultMinutes,
            attemptsCount: 1,
            questions: p.questions.map((q, qIdx) => ({ ...q, id: qIdx + 1 }))
          };
          await onSaveItem('speaking', exam);
        } else if (kind === 'vocabulary') {
          const cards = item.payload as ReturnType<typeof parseVocabCsv>;
          const topic: VocabTopic = {
            id: `vocab-bulk-${Date.now()}-${idx}`,
            title: item.title,
            subtitle: `Bộ ${cards.length} từ vựng học thuật`,
            iconName: 'BookOpen',
            color: '#4338CA',
            bandRange: defaultSource.trim() || 'Band 6.5 – 8.0+',
            cards: cards.map((c, cIdx) => ({
              id: `vc-${Date.now()}-${idx}-${cIdx}`,
              word: c.word,
              pos: c.pos,
              ipa: c.ipa,
              meaningVi: c.meaningVi,
              definitionEn: c.meaningVi,
              example: c.example,
              collocations: [],
              bandLevel: '7.0+'
            })),
            quiz: []
          };
          await onSaveItem('vocabulary', topic);
        } else if (kind === 'dictation') {
          const p = item.payload as ReturnType<typeof parseDictationImportText>;
          let audioUrl: string | undefined;
          if (item.mediaFile) {
            audioUrl = await uploadMediaFile(item.mediaFile, 'audio');
          }
          const topic: DictationTopic = {
            id: `dict-bulk-${Date.now()}-${idx}`,
            title: item.title,
            level: p.level,
            accent: 'British / Academic',
            description: `Luyện nghe chính tả ${p.level} (${p.sentences.length} câu)`,
            sentences: p.sentences.map((s, sIdx) => ({
              id: `ds-${Date.now()}-${idx}-${sIdx}`,
              fullText: s.fullText,
              blanks: s.blanks,
              translationVi: s.translationVi,
              audioUrl
            }))
          };
          await onSaveItem('dictation', topic);
        } else if (kind === 'video' && item.videoFile) {
          const url = await uploadVideoFile(item.videoFile);
          const lesson: VideoLesson = {
            id: `vid-bulk-${Date.now()}-${idx}`,
            title: item.title,
            category: videoCategory,
            duration: '15:00',
            instructor: 'Cô Hòa IELTS',
            thumbnailGradient: 'from-brand-700 to-accent-500',
            embedUrl: url,
            description: `Video bài giảng ${videoCategory}: ${item.title}`,
            keyTakeaways: ['Nắm vững chiến thuật làm bài chuẩn IELTS']
          };
          await onSaveItem('video', lesson);
        }
      }

      onDoneNotice(`Đã Bulk Upload thành công ${active.length} mục!`);
      setItems([]);
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lỗi trong quá trình tải lên hàng loạt.');
    } finally {
      setUploading(false);
      setProgressText('');
    }
  };

  const meta = KIND_LABELS[kind];

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-4xl max-h-[90vh] rounded-2xl bg-white border border-brand-200 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-brand-100 flex items-center justify-between gap-3 shrink-0">
          <div>
            <h3 className="text-base font-extrabold text-brand-950 flex items-center gap-2">
              <Layers className="w-4 h-4 text-brand-600" />
              {meta.title}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">{meta.hint}</p>
          </div>
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-40"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Controls */}
        <div className="px-6 py-4 bg-brand-50/50 border-b border-brand-100 flex flex-wrap items-center gap-2.5 shrink-0">
          <label className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold">
            <FolderUp className="w-4 h-4" /> Chọn cả thư mục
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
            <FileUp className="w-4 h-4" /> Chọn nhiều file
            <input
              type="file"
              multiple
              accept={meta.accept}
              className="hidden"
              onChange={(e) => {
                void handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
          </label>

          {kind === 'video' ? (
            <select
              value={videoCategory}
              onChange={(e) => setVideoCategory(e.target.value as VideoCategory)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
            >
              {(['Introduction', 'Reading', 'Listening', 'Writing', 'Speaking'] as VideoCategory[]).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          ) : (
            <input
              value={defaultSource}
              onChange={(e) => setDefaultSource(e.target.value)}
              placeholder="Nguồn chung (tùy chọn)"
              className="flex-1 min-w-[200px] rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            />
          )}
        </div>

        {/* Preview */}
        <div className="flex-1 overflow-y-auto p-6 space-y-3">
          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {errorMsg}
            </div>
          )}

          {duplicateCount > 0 && (
            <div className="rounded-xl bg-amber-50 border border-amber-300 px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
              <span className="font-semibold">
                Phát hiện {duplicateCount} mục có tên trùng với nội dung đã có trên hệ thống.
              </span>
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => prev.map((x) => (x.isDuplicate ? { ...x, selected: false } : x)))
                }
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 hover:bg-amber-100 text-[11px] font-bold"
              >
                Bỏ chọn {duplicateCount} mục trùng
              </button>
            </div>
          )}

          {items.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-3.5 flex items-center justify-between gap-3 ${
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
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-extrabold text-brand-950 truncate">{item.title}</span>
                    {item.isDuplicate && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold">
                        Trùng đề cũ
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    {item.subtitle} · {item.fileName}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0 text-[11px]">
                {item.mediaFile && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 font-semibold">
                    {kind === 'dictation' ? <Music className="w-3.5 h-3.5" /> : <ImageIcon className="w-3.5 h-3.5" />}
                    {item.mediaFile.name}
                  </span>
                )}
                {item.videoFile && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 font-semibold">
                    <Video className="w-3.5 h-3.5" /> Video
                  </span>
                )}
              </div>
            </div>
          ))}

          {items.length === 0 && (
            <div className="text-center py-12 text-sm text-slate-500">
              Chưa chọn file nào. Hãy bấm <strong>Chọn cả thư mục</strong> hoặc <strong>Chọn nhiều file</strong> ở trên.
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
                <span>Đã chọn {selectedCount} mục sẵn sàng đăng</span>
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
