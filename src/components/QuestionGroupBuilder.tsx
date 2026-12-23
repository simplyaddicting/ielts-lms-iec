import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, Layers, ArrowUp, ArrowDown, Shuffle, Upload, Pencil, X } from 'lucide-react';
import { ReadingQuestionType, ListeningQuestionType } from '../types';
import { uploadMediaFile } from '../lib/supabase';

export interface BuiltQuestion {
  prompt: string;
  options?: string[];
  answer: string;
  maxSelect?: number;
  explanation: string;
}

export interface BuiltQuestionGroup {
  id: string;
  type: ReadingQuestionType | ListeningQuestionType;
  instruction: string;
  legend?: { key: string; text: string }[];
  imageUrl?: string;
  questions: BuiltQuestion[];
}

interface QuestionGroupBuilderProps {
  mode: 'reading' | 'listening';
  groups: BuiltQuestionGroup[];
  onChange: (groups: BuiltQuestionGroup[]) => void;
}

const READING_TYPES: ReadingQuestionType[] = [
  'Matching Headings',
  'True - False - Not Given',
  'Yes - No - Not Given',
  'Multiple Choice (One Answer)',
  'Matching Information',
  'Matching Features',
  'Matching Sentence Endings',
  'Classification',
  'Multiple Choice (Many Answers)',
  'Summary Completion (Word Bank)',
  'Map, Diagram Label',
  'Gap Filling',
  'Short Answer',
  'Other Types'
];

const LISTENING_TYPES: ListeningQuestionType[] = [
  'Gap Filling',
  'Map, Diagram Label',
  'Multiple Choice (One Answer)',
  'Matching Information',
  'Multiple Choice (Many Answers)',
  'Matching',
  'Other Types'
];

const DEFAULT_INSTRUCTIONS: Record<string, string> = {
  'Matching Headings': 'Choose the correct heading for each paragraph from the list of headings below.',
  'True - False - Not Given': 'Do the following statements agree with the information given in the passage? Choose TRUE, FALSE, or NOT GIVEN.',
  'Yes - No - Not Given': 'Do the following statements agree with the claims of the writer? Choose YES, NO, or NOT GIVEN.',
  'Multiple Choice (One Answer)': 'Choose the correct letter, A, B, C, or D.',
  'Matching Information': 'Which paragraph/section contains the following information? Choose the correct letter.',
  'Matching Features': 'Match each statement with the correct person/category from the list below.',
  'Matching Sentence Endings': 'Complete each sentence with the correct ending, A–G, below.',
  Classification: 'Classify the following statements as belonging to the categories below.',
  'Multiple Choice (Many Answers)': 'Choose TWO (or more) letters, A–E.',
  'Summary Completion (Word Bank)': 'Complete the summary using the list of words/phrases, A–J, below.',
  'Map, Diagram Label': 'Label the map / diagram below. Write the correct letter or word for each answer.',
  'Gap Filling': 'Complete the notes/summary/table/flow-chart below. Write ONE WORD AND/OR A NUMBER for each answer.',
  'Short Answer': 'Answer the questions below. Choose NO MORE THAN THREE WORDS AND/OR A NUMBER from the passage for each answer.',
  Matching: 'Match each item with the correct option from the list below.',
  'Other Types': 'Answer the questions below carefully.'
};

const ROMAN_KEYS = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x', 'xi', 'xii'];
const ALPHA_KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'];

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function moveItem<T>(arr: T[], idx: number, dir: -1 | 1): T[] {
  const target = idx + dir;
  if (target < 0 || target >= arr.length) return arr;
  const copy = [...arr];
  [copy[idx], copy[target]] = [copy[target], copy[idx]];
  return copy;
}

export const QuestionGroupBuilder: React.FC<QuestionGroupBuilderProps> = ({
  mode,
  groups,
  onChange
}) => {
  const typeList = mode === 'reading' ? READING_TYPES : LISTENING_TYPES;

  const [groupType, setGroupType] = useState<ReadingQuestionType | ListeningQuestionType>(typeList[0]);
  const [instruction, setInstruction] = useState(DEFAULT_INSTRUCTIONS[typeList[0]]);
  const [groupImageUrl, setGroupImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadingGroupId, setUploadingGroupId] = useState<string | null>(null);
  const [groupImgError, setGroupImgError] = useState('');

  const [legendText, setLegendText] = useState('');
  const [legendItems, setLegendItems] = useState<{ key: string; text: string }[]>([]);

  const [qPrompt, setQPrompt] = useState('');
  const [qAnswer, setQAnswer] = useState(typeList[0] === 'True - False - Not Given' ? 'TRUE' : '');
  const [qManyAnswers, setQManyAnswers] = useState<string[]>([]);
  const [qOptionsRaw, setQOptionsRaw] = useState(
    'A. Option 1\nB. Option 2\nC. Option 3\nD. Option 4\nE. Option 5'
  );
  const [qExplain, setQExplain] = useState('');
  const [draftQuestions, setDraftQuestions] = useState<BuiltQuestion[]>([]);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);

  const updateSavedGroup = (groupId: string, update: (group: BuiltQuestionGroup) => BuiltQuestionGroup) => {
    onChange(groups.map((group) => group.id === groupId ? update(group) : group));
  };

  const needsLegend =
    groupType === 'Matching Headings' ||
    groupType === 'Matching Information' ||
    groupType === 'Matching Features' ||
    groupType === 'Matching Sentence Endings' ||
    groupType === 'Classification' ||
    groupType === 'Summary Completion (Word Bank)' ||
    groupType === 'Matching';

  const isMC1 = groupType === 'Multiple Choice (One Answer)';
  const isMCMany = groupType === 'Multiple Choice (Many Answers)';
  const isTFNG = groupType === 'True - False - Not Given';
  const isYNNG = groupType === 'Yes - No - Not Given';
  const isMapDiagram = groupType === 'Map, Diagram Label';

  const handleTypeChange = (nextType: ReadingQuestionType | ListeningQuestionType) => {
    setGroupType(nextType);
    setInstruction(DEFAULT_INSTRUCTIONS[nextType] || '');
    setLegendItems([]);
    setGroupImageUrl('');
    setDraftQuestions([]);
    setQPrompt('');
    setQManyAnswers([]);
    setQExplain('');
    if (nextType === 'True - False - Not Given') setQAnswer('TRUE');
    else if (nextType === 'Yes - No - Not Given') setQAnswer('YES');
    else if (nextType === 'Multiple Choice (One Answer)') setQAnswer('A');
    else setQAnswer('');
  };

  const addLegendItem = () => {
    if (!legendText.trim()) return;
    const keys = groupType === 'Matching Headings' ? ROMAN_KEYS : ALPHA_KEYS;
    const nextKey = keys[legendItems.length] || String(legendItems.length + 1);
    const nextList = [...legendItems, { key: nextKey, text: legendText.trim() }];
    setLegendItems(nextList);
    if (!qAnswer) setQAnswer(nextKey);
    setLegendText('');
  };

  const handleUploadDiagram = async (file: File | undefined) => {
    if (!file) return;
    setUploadingImg(true);
    try {
      const url = await uploadMediaFile(file, 'images');
      setGroupImageUrl(url);
    } finally {
      setUploadingImg(false);
    }
  };

  const handleUploadGroupImage = async (groupId: string, file: File | undefined) => {
    if (!file) return;
    setUploadingGroupId(groupId);
    setGroupImgError('');
    try {
      const url = await uploadMediaFile(file, 'images');
      updateSavedGroup(groupId, (group) => ({ ...group, imageUrl: url }));
    } catch (err: any) {
      setGroupImgError(err?.message || 'Không thể tải ảnh lên. Vui lòng thử lại.');
    } finally {
      setUploadingGroupId(null);
    }
  };

  const parsedMcOptions = qOptionsRaw
    .split(/\n+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const mcOptionKeys = parsedMcOptions.map((line, i) => {
    const m = line.match(/^([A-H])[.)\s]/i);
    return m ? m[1].toUpperCase() : ALPHA_KEYS[i] || String(i + 1);
  });

  const addQuestionToDraftGroup = () => {
    if (!qPrompt.trim()) return;

    if (isMCMany) {
      if (parsedMcOptions.length < 3 || qManyAnswers.length < 2) return;
      const formattedOpts = parsedMcOptions.map((line, i) =>
        /^[A-H][.)\s]/i.test(line) ? line : `${ALPHA_KEYS[i]}. ${line}`
      );
      setDraftQuestions((p) => [
        ...p,
        {
          prompt: qPrompt.trim(),
          options: formattedOpts,
          maxSelect: qManyAnswers.length,
          answer: [...qManyAnswers].sort().join(','),
          explanation: qExplain.trim()
        }
      ]);
      setQPrompt('');
      setQManyAnswers([]);
      setQExplain('');
      return;
    }

    if (isMC1) {
      if (parsedMcOptions.length < 2 || !qAnswer.trim()) return;
      const formattedOpts = parsedMcOptions.map((line, i) =>
        /^[A-H][.)\s]/i.test(line) ? line : `${ALPHA_KEYS[i]}. ${line}`
      );
      setDraftQuestions((p) => [
        ...p,
        {
          prompt: qPrompt.trim(),
          options: formattedOpts,
          answer: qAnswer.trim().toUpperCase(),
          explanation: qExplain.trim()
        }
      ]);
      setQPrompt('');
      setQExplain('');
      return;
    }

    if (needsLegend) {
      if (legendItems.length === 0 || !qAnswer.trim()) return;
      setDraftQuestions((p) => [
        ...p,
        {
          prompt: qPrompt.trim(),
          options: legendItems.map((l) => l.key),
          answer: qAnswer.trim(),
          explanation: qExplain.trim()
        }
      ]);
      setQPrompt('');
      setQExplain('');
      return;
    }

    if (!qAnswer.trim()) return;
    setDraftQuestions((p) => [
      ...p,
      {
        prompt: qPrompt.trim(),
        options: isTFNG
          ? ['TRUE', 'FALSE', 'NOT GIVEN']
          : isYNNG
          ? ['YES', 'NO', 'NOT GIVEN']
          : undefined,
        answer: qAnswer.trim(),
        explanation: qExplain.trim()
      }
    ]);
    setQPrompt('');
    setQExplain('');
  };

  const commitGroupToExam = () => {
    if (draftQuestions.length === 0) return;
    const newGroup: BuiltQuestionGroup = {
      id: `grp-${Date.now()}`,
      type: groupType,
      instruction: instruction.trim() || DEFAULT_INSTRUCTIONS[groupType] || '',
      legend: needsLegend ? legendItems : undefined,
      imageUrl: isMapDiagram && groupImageUrl ? groupImageUrl : undefined,
      questions: draftQuestions
    };
    onChange([...groups, newGroup]);
    setDraftQuestions([]);
    setLegendItems([]);
    setGroupImageUrl('');
    setQPrompt('');
    setQManyAnswers([]);
    setQExplain('');
  };

  return (
    <div className="space-y-4">
      {/* Saved Groups Preview */}
      {groups.length > 0 && (
        <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-extrabold text-emerald-900 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              Đã thêm {groups.length} nhóm câu hỏi vào đề ({groups.reduce((s, g) => s + g.questions.length, 0)} câu)
            </div>
            {groups.length > 1 && (
              <button
                type="button"
                onClick={() => onChange(shuffleArray(groups))}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-emerald-300 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100"
              >
                <Shuffle className="w-3 h-3" /> Đảo nhóm
              </button>
            )}
          </div>
          {groups.map((g, idx) => (
            <div key={g.id} className="bg-white rounded-lg border border-emerald-200/80 px-3 py-2 text-xs space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 truncate">
                  <span className="font-extrabold text-brand-800">Nhóm {idx + 1}:</span>{' '}
                  <span className="font-bold text-accent-600">{g.type}</span>{' '}
                  <span className="text-slate-500">
                    ({g.questions.length} câu{g.legend ? ` · ${g.legend.length} mục` : ''}{g.imageUrl ? ' · Có ảnh sơ đồ' : ''})
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button type="button" onClick={() => setEditingGroupId(editingGroupId === g.id ? null : g.id)} className={`inline-flex items-center gap-1 rounded-md px-2 py-1 font-bold ${editingGroupId === g.id ? 'bg-amber-100 text-amber-800' : 'text-brand-700 hover:bg-brand-50'}`}>
                    {editingGroupId === g.id ? <X className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />}
                    {editingGroupId === g.id ? 'Đóng sửa' : 'Sửa câu hỏi'}
                  </button>
                  <button type="button" disabled={idx === 0} onClick={() => onChange(moveItem(groups, idx, -1))} title="Chuyển nhóm lên" className="p-1 rounded text-slate-400 hover:text-brand-700 disabled:opacity-30">
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" disabled={idx === groups.length - 1} onClick={() => onChange(moveItem(groups, idx, 1))} title="Chuyển nhóm xuống" className="p-1 rounded text-slate-400 hover:text-brand-700 disabled:opacity-30">
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button type="button" onClick={() => { onChange(groups.filter((x) => x.id !== g.id)); if (editingGroupId === g.id) setEditingGroupId(null); }} title="Xóa nhóm" className="text-slate-400 hover:text-rose-600 p-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {editingGroupId === g.id && (
                <div className="space-y-3 border-t border-emerald-100 pt-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1">Hướng dẫn nhóm</label>
                    <input value={g.instruction} onChange={(e) => updateSavedGroup(g.id, (group) => ({ ...group, instruction: e.target.value }))} className="w-full rounded-lg border border-slate-200 px-2.5 py-2 text-xs" />
                  </div>
                  <div className="rounded-lg border border-brand-200 bg-brand-50/40 p-2.5 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-brand-900">
                        Ảnh sơ đồ / Flow chart / Bản đồ {g.imageUrl ? '— Đã gắn ảnh ✓' : '(tùy chọn)'}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <label className="cursor-pointer inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-brand-600 hover:bg-brand-700 text-white text-[11px] font-bold">
                          <Upload className="w-3 h-3" />
                          {uploadingGroupId === g.id ? 'Đang tải...' : g.imageUrl ? 'Đổi ảnh' : 'Tải ảnh lên'}
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              void handleUploadGroupImage(g.id, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {g.imageUrl && (
                          <button
                            type="button"
                            onClick={() => updateSavedGroup(g.id, (group) => ({ ...group, imageUrl: undefined }))}
                            className="px-2 py-1 rounded-md bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 text-[11px] font-bold"
                          >
                            Xóa ảnh
                          </button>
                        )}
                      </div>
                    </div>
                    {groupImgError && (
                      <div className="text-[11px] text-rose-600 font-semibold">{groupImgError}</div>
                    )}
                    {g.imageUrl && (
                      <img src={g.imageUrl} alt="Ảnh sơ đồ nhóm" className="max-h-48 w-full object-contain rounded-md bg-white border border-slate-200 p-1" />
                    )}
                  </div>
                  {g.legend && (
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">Danh sách lựa chọn chung (mỗi dòng: mã. nội dung)</label>
                      <textarea rows={Math.min(8, Math.max(2, g.legend.length))} value={g.legend.map((item) => `${item.key}. ${item.text}`).join('\n')} onChange={(e) => updateSavedGroup(g.id, (group) => ({ ...group, legend: e.target.value.split(/\r?\n/).filter((line) => line.trim()).map((line, i) => { const match = line.match(/^([A-Za-z0-9]+)[.)\s]+(.*)$/); return match ? { key: match[1], text: match[2] } : { key: String(i + 1), text: line.trim() }; }) }))} className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-mono" />
                    </div>
                  )}
                  {g.questions.map((question, qIdx) => (
                    <div key={`${g.id}-${qIdx}`} className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                      <div className="text-[11px] font-extrabold text-brand-800">Câu {qIdx + 1}</div>
                      <textarea rows={2} aria-label={`Nội dung câu ${qIdx + 1}`} value={question.prompt} onChange={(e) => updateSavedGroup(g.id, (group) => ({ ...group, questions: group.questions.map((q, i) => i === qIdx ? { ...q, prompt: e.target.value } : q) }))} placeholder="Nội dung câu hỏi" className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs" />
                      {question.options && (
                        <textarea rows={Math.min(6, Math.max(2, question.options.length))} aria-label={`Các lựa chọn câu ${qIdx + 1}`} value={question.options.join('\n')} onChange={(e) => updateSavedGroup(g.id, (group) => ({ ...group, questions: group.questions.map((q, i) => i === qIdx ? { ...q, options: e.target.value.split(/\r?\n/).filter((option) => option.trim()) } : q) }))} placeholder="Mỗi lựa chọn một dòng" className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs font-mono" />
                      )}
                      <input aria-label={`Đáp án câu ${qIdx + 1}`} value={question.answer} onChange={(e) => updateSavedGroup(g.id, (group) => ({ ...group, questions: group.questions.map((q, i) => i === qIdx ? { ...q, answer: e.target.value } : q) }))} placeholder="Đáp án đúng" className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-bold" />
                      <textarea rows={2} aria-label={`Giải thích câu ${qIdx + 1}`} value={question.explanation} onChange={(e) => updateSavedGroup(g.id, (group) => ({ ...group, questions: group.questions.map((q, i) => i === qIdx ? { ...q, explanation: e.target.value } : q) }))} placeholder="Giải thích đáp án" className="w-full rounded-lg border border-slate-200 bg-white p-2 text-xs" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Group Builder Box */}
      <div className="rounded-xl bg-brand-50/70 border border-brand-200/80 p-4 space-y-3.5">
        <span className="text-xs font-extrabold text-brand-900 flex items-center gap-1.5">
          <Layers className="w-4 h-4 text-brand-600" />
          Tạo nhóm câu hỏi mới (đầy đủ mọi dạng chuẩn IELTS)
        </span>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Loại câu hỏi</label>
            <select
              value={groupType}
              onChange={(e) => handleTypeChange(e.target.value as any)}
              className="w-full rounded-lg border border-brand-200 bg-white px-2.5 py-2 text-xs font-bold text-brand-900"
            >
              {typeList.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Hướng dẫn đề bài</label>
            <input
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
            />
          </div>
        </div>

        {/* Upload Map / Diagram Image */}
        {isMapDiagram && (
          <div className="rounded-xl bg-white border border-brand-200 p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-bold text-brand-900">
              Ảnh bản đồ / sơ đồ (Map, Diagram Label) {groupImageUrl ? '— Đã tải lên ✓' : ''}
            </div>
            <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold">
              <Upload className="w-3.5 h-3.5" /> {uploadingImg ? 'Đang tải...' : 'Tải ảnh sơ đồ'}
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadDiagram(e.target.files?.[0])} />
            </label>
          </div>
        )}

        {/* Legend Builder */}
        {needsLegend && (
          <div className="rounded-xl bg-white border border-brand-200 p-3 space-y-2">
            <div className="text-[11px] font-extrabold text-brand-800">
              Bước 1: Nhập {groupType === 'Matching Headings' ? 'List of Headings (i, ii, iii...)' : 'Danh sách lựa chọn chung (A, B, C...)'}
            </div>
            <div className="flex gap-2">
              <input
                value={legendText}
                onChange={(e) => setLegendText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addLegendItem();
                  }
                }}
                placeholder="Nhập nội dung từng tiêu đề / lựa chọn..."
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button type="button" onClick={addLegendItem} className="px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold shrink-0">
                + Thêm mục
              </button>
            </div>
            {legendItems.length > 0 && (
              <div className="space-y-1 pt-1">
                {legendItems.map((item) => (
                  <div key={item.key} className="flex items-center justify-between text-xs bg-brand-50/70 px-2.5 py-1 rounded-md">
                    <span><strong className="text-brand-800 mr-1.5">{item.key}.</strong>{item.text}</span>
                    <button type="button" onClick={() => setLegendItems((p) => p.filter((x) => x.key !== item.key))} className="text-rose-500 font-bold">×</button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Question Entry */}
        <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2.5">
          <div className="text-[11px] font-extrabold text-slate-700">
            {needsLegend ? 'Bước 2: Thêm từng câu hỏi và chọn đáp án đúng' : 'Thêm từng câu hỏi vào nhóm'}
          </div>

          <div className="flex gap-2">
            <input
              value={qPrompt}
              onChange={(e) => setQPrompt(e.target.value)}
              placeholder={
                groupType === 'Matching Headings'
                  ? 'VD: Paragraph A'
                  : isMCMany
                  ? 'VD: Which TWO/THREE factors are mentioned?'
                  : groupType === 'Gap Filling'
                  ? 'VD: The moisture is captured, filtered, and ________.'
                  : 'Nội dung câu hỏi...'
              }
              className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
            {(groupType === 'Gap Filling' ||
              groupType === 'Summary Completion (Word Bank)' ||
              groupType === 'Map, Diagram Label' ||
              groupType === 'Short Answer' ||
              groupType === 'Other Types') && (
              <button
                type="button"
                onClick={() => setQPrompt((p) => `${p}${p && !p.endsWith(' ') ? ' ' : ''}________`)}
                className="px-2.5 py-1.5 rounded-lg bg-accent-50 hover:bg-accent-100 border border-accent-200 text-accent-700 text-[11px] font-bold shrink-0"
                title="Chèn vị trí ô trống trực tiếp vào câu"
              >
                + Chèn ô trống (____)
              </button>
            )}
          </div>

          {(isMC1 || isMCMany) && (
            <textarea
              rows={isMCMany ? 5 : 4}
              value={qOptionsRaw}
              onChange={(e) => setQOptionsRaw(e.target.value)}
              className="w-full rounded-lg border border-slate-200 p-2.5 text-xs font-mono"
            />
          )}

          <div className="flex flex-wrap items-center gap-2">
            {isTFNG && (
              <select value={qAnswer} onChange={(e) => setQAnswer(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-brand-900">
                <option value="TRUE">Đáp án: TRUE</option>
                <option value="FALSE">Đáp án: FALSE</option>
                <option value="NOT GIVEN">Đáp án: NOT GIVEN</option>
              </select>
            )}

            {isYNNG && (
              <select value={qAnswer} onChange={(e) => setQAnswer(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-brand-900">
                <option value="YES">Đáp án: YES</option>
                <option value="NO">Đáp án: NO</option>
                <option value="NOT GIVEN">Đáp án: NOT GIVEN</option>
              </select>
            )}

            {needsLegend && (
              <select value={qAnswer} onChange={(e) => setQAnswer(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-brand-900">
                <option value="">-- Chọn đáp án đúng --</option>
                {legendItems.map((l) => (
                  <option key={l.key} value={l.key}>{l.key} — {l.text.slice(0, 35)}</option>
                ))}
              </select>
            )}

            {isMC1 && (
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-bold text-slate-600">Đáp án đúng:</span>
                {mcOptionKeys.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setQAnswer(k)}
                    className={`w-7 h-7 rounded-lg text-xs font-extrabold border ${qAnswer === k ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200'}`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            )}

            {isMCMany && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-accent-700">
                  Chọn các đáp án đúng ({qManyAnswers.length} đã chọn, tối thiểu 2):
                </span>
                {mcOptionKeys.map((k) => {
                  const sel = qManyAnswers.includes(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() =>
                        setQManyAnswers((p) => (sel ? p.filter((x) => x !== k) : [...p, k]))
                      }
                      className={`w-7 h-7 rounded-lg text-xs font-extrabold border ${sel ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200'}`}
                    >
                      {k}
                    </button>
                  );
                })}
              </div>
            )}

            {!isTFNG && !isYNNG && !needsLegend && !isMC1 && !isMCMany && (
              <input
                value={qAnswer}
                onChange={(e) => setQAnswer(e.target.value)}
                placeholder="Đáp án đúng..."
                className="w-48 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold"
              />
            )}

            <input
              value={qExplain}
              onChange={(e) => setQExplain(e.target.value)}
              placeholder="Giải thích (tùy chọn)"
              className="flex-1 min-w-[140px] rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
            />

            <button
              type="button"
              onClick={addQuestionToDraftGroup}
              className="px-3.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm câu
            </button>
          </div>

          {draftQuestions.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t border-slate-100">
              {draftQuestions.length > 1 && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setDraftQuestions((p) => shuffleArray(p))}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-50 hover:bg-brand-100 text-[11px] font-bold text-brand-700"
                  >
                    <Shuffle className="w-3 h-3" /> Xáo trộn thứ tự câu
                  </button>
                </div>
              )}
              {draftQuestions.map((q, i) => (
                <div key={i} className="text-[11px] bg-slate-50 px-2.5 py-1.5 rounded-lg flex justify-between items-center gap-2">
                  <span className="truncate pr-2">
                    <strong>Câu {i + 1}:</strong> {q.prompt} → <strong className="text-emerald-700">{q.answer}</strong>
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button type="button" disabled={i === 0} onClick={() => setDraftQuestions((p) => moveItem(p, i, -1))} className="p-0.5 text-slate-400 hover:text-brand-700 disabled:opacity-30"><ArrowUp className="w-3 h-3" /></button>
                    <button type="button" disabled={i === draftQuestions.length - 1} onClick={() => setDraftQuestions((p) => moveItem(p, i, 1))} className="p-0.5 text-slate-400 hover:text-brand-700 disabled:opacity-30"><ArrowDown className="w-3 h-3" /></button>
                    <button type="button" onClick={() => setDraftQuestions((p) => p.filter((_, idx) => idx !== i))} className="text-rose-500 font-bold px-1">×</button>
                  </div>
                </div>
              ))}
              <button
                type="button"
                onClick={commitGroupToExam}
                className="w-full mt-2 py-2 rounded-lg bg-accent-500 hover:bg-accent-600 text-white text-xs font-extrabold shadow-sm"
              >
                ✓ Lưu nhóm "{groupType}" ({draftQuestions.length} câu) vào đề thi
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
