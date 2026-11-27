import React, { useState } from 'react';
import { Plus, Trash2, CheckCircle2, Layers, ArrowUp, ArrowDown, Shuffle } from 'lucide-react';
import { ReadingQuestionType, ListeningQuestionType } from '../types';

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
  questions: BuiltQuestion[];
}

interface QuestionGroupBuilderProps {
  mode: 'reading' | 'listening';
  groups: BuiltQuestionGroup[];
  onChange: (groups: BuiltQuestionGroup[]) => void;
}

const READING_TYPES: ReadingQuestionType[] = [
  'True / False / Not Given',
  'Gap Filling',
  'Multiple Choice',
  'Multiple Choice (Two Answers)',
  'Matching Headings',
  'Classification'
];

const LISTENING_TYPES: ListeningQuestionType[] = [
  'Note Completion',
  'Form Completion',
  'Multiple Choice',
  'Multiple Choice (Two Answers)',
  'Matching'
];

const DEFAULT_INSTRUCTIONS: Record<string, string> = {
  'True / False / Not Given': 'Do the following statements agree with the information given in the passage? Choose TRUE, FALSE, or NOT GIVEN.',
  'Gap Filling': 'Complete the summary below. Choose ONE WORD ONLY from the passage for each answer.',
  'Note Completion': 'Complete the notes below. Write ONE WORD AND/OR A NUMBER for each answer.',
  'Form Completion': 'Complete the form below. Write ONE WORD AND/OR A NUMBER for each answer.',
  'Multiple Choice': 'Choose the correct letter, A, B, C, or D.',
  'Multiple Choice (Two Answers)': 'Choose TWO letters, A–E.',
  'Matching Headings': 'Choose the correct heading for each paragraph from the list of headings below.',
  Classification: 'Classify the following statements as belonging to the categories below.',
  Matching: 'Match each item with the correct option from the list below.'
};

const ROMAN_KEYS = ['i', 'ii', 'iii', 'iv', 'v', 'vi', 'vii', 'viii', 'ix', 'x'];
const ALPHA_KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export const QuestionGroupBuilder: React.FC<QuestionGroupBuilderProps> = ({
  mode,
  groups,
  onChange
}) => {
  const typeList = mode === 'reading' ? READING_TYPES : LISTENING_TYPES;

  // Draft current group
  const [groupType, setGroupType] = useState<ReadingQuestionType | ListeningQuestionType>(typeList[0]);
  const [instruction, setInstruction] = useState(DEFAULT_INSTRUCTIONS[typeList[0]]);

  // Legend items (for Matching Headings / Classification / Matching)
  const [legendText, setLegendText] = useState('');
  const [legendItems, setLegendItems] = useState<{ key: string; text: string }[]>([]);

  // Draft question inside current group
  const [qPrompt, setQPrompt] = useState('');
  const [qAnswer, setQAnswer] = useState('TRUE');
  const [qTwoAnswers, setQTwoAnswers] = useState<string[]>([]);
  const [qOptionsRaw, setQOptionsRaw] = useState(
    'A. Option 1\nB. Option 2\nC. Option 3\nD. Option 4\nE. Option 5'
  );
  const [qExplain, setQExplain] = useState('');
  const [draftQuestions, setDraftQuestions] = useState<BuiltQuestion[]>([]);

  const needsLegend =
    groupType === 'Matching Headings' ||
    groupType === 'Classification' ||
    groupType === 'Matching';

  const isMC1 = groupType === 'Multiple Choice';
  const isMC2 = groupType === 'Multiple Choice (Two Answers)';
  const isTFNG = groupType === 'True / False / Not Given';

  const handleTypeChange = (nextType: ReadingQuestionType | ListeningQuestionType) => {
    setGroupType(nextType);
    setInstruction(DEFAULT_INSTRUCTIONS[nextType] || '');
    setLegendItems([]);
    setDraftQuestions([]);
    setQPrompt('');
    setQTwoAnswers([]);
    setQExplain('');
    if (nextType === 'True / False / Not Given') setQAnswer('TRUE');
    else if (nextType === 'Multiple Choice') setQAnswer('A');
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

    if (isMC2) {
      if (parsedMcOptions.length < 3 || qTwoAnswers.length !== 2) return;
      const formattedOpts = parsedMcOptions.map((line, i) =>
        /^[A-H][.)\s]/i.test(line) ? line : `${ALPHA_KEYS[i]}. ${line}`
      );
      setDraftQuestions((p) => [
        ...p,
        {
          prompt: qPrompt.trim(),
          options: formattedOpts,
          maxSelect: 2,
          answer: [...qTwoAnswers].sort().join(','),
          explanation: qExplain.trim()
        }
      ]);
      setQPrompt('');
      setQTwoAnswers([]);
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

    // TFNG or Gap/Note/Form completion
    if (!qAnswer.trim()) return;
    setDraftQuestions((p) => [
      ...p,
      {
        prompt: qPrompt.trim(),
        options: isTFNG ? ['TRUE', 'FALSE', 'NOT GIVEN'] : undefined,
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
      questions: draftQuestions
    };
    onChange([...groups, newGroup]);
    setDraftQuestions([]);
    setLegendItems([]);
    setQPrompt('');
    setQTwoAnswers([]);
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
                title="Xáo trộn thứ tự các nhóm"
              >
                <Shuffle className="w-3 h-3" /> Đảo nhóm
              </button>
            )}
          </div>
          {groups.map((g, idx) => (
            <div
              key={g.id}
              className="bg-white rounded-lg border border-emerald-200/80 px-3 py-2 flex items-center justify-between text-xs gap-2"
            >
              <div className="min-w-0 truncate">
                <span className="font-extrabold text-brand-800">Nhóm {idx + 1}:</span>{' '}
                <span className="font-bold text-accent-600">{g.type}</span>{' '}
                <span className="text-slate-500">
                  ({g.questions.length} câu{g.legend ? ` · ${g.legend.length} mục bảng chọn` : ''})
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => onChange(moveItem(groups, idx, -1))}
                  className="p-1 rounded text-slate-400 hover:text-brand-700 disabled:opacity-30"
                  title="Chuyển lên"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === groups.length - 1}
                  onClick={() => onChange(moveItem(groups, idx, 1))}
                  className="p-1 rounded text-slate-400 hover:text-brand-700 disabled:opacity-30"
                  title="Chuyển xuống"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(groups.filter((x) => x.id !== g.id))}
                  className="text-slate-400 hover:text-rose-600 p-1"
                  title="Xóa nhóm"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Group Builder Box */}
      <div className="rounded-xl bg-brand-50/70 border border-brand-200/80 p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-extrabold text-brand-900 flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-brand-600" />
            Tạo nhóm câu hỏi mới (hỗ trợ Matching Headings & Chọn 2 đáp án)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Dạng câu hỏi của nhóm</label>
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
            <label className="block text-[11px] font-bold text-slate-600 mb-1">Hướng dẫn đề bài (Instruction)</label>
            <input
              value={instruction}
              onChange={(e) => setInstruction(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs"
            />
          </div>
        </div>

        {/* Step A: Legend Builder for Matching Headings / Classification / Matching */}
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
                placeholder={
                  groupType === 'Matching Headings'
                    ? 'VD: The economic impact of vertical farming...'
                    : 'VD: Dr. Elena Alvarez / Early adolescence...'
                }
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs"
              />
              <button
                type="button"
                onClick={addLegendItem}
                className="px-3 py-1.5 rounded-lg bg-brand-600 text-white text-xs font-bold shrink-0"
              >
                + Thêm mục
              </button>
            </div>
            {legendItems.length > 0 && (
              <div className="space-y-1 pt-1">
                {legendItems.map((item) => (
                  <div key={item.key} className="flex items-center justify-between text-xs bg-brand-50/70 px-2.5 py-1 rounded-md">
                    <span>
                      <strong className="text-brand-800 mr-1.5">{item.key}.</strong>
                      {item.text}
                    </span>
                    <button
                      type="button"
                      onClick={() => setLegendItems((p) => p.filter((x) => x.key !== item.key))}
                      className="text-rose-500 font-bold"
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Step B: Question Entry */}
        <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-2.5">
          <div className="text-[11px] font-extrabold text-slate-700">
            {needsLegend ? 'Bước 2: Thêm từng câu hỏi / đoạn văn và chọn đáp án đúng' : 'Thêm từng câu hỏi vào nhóm'}
          </div>

          <input
            value={qPrompt}
            onChange={(e) => setQPrompt(e.target.value)}
            placeholder={
              groupType === 'Matching Headings'
                ? 'VD: Paragraph A (hoặc Section 1)'
                : isMC2
                ? 'VD: Which TWO benefits of remote work are mentioned by the author?'
                : 'Nội dung câu hỏi...'
            }
            className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
          />

          {/* Options input for Multiple Choice (1 or 2 answers) */}
          {(isMC1 || isMC2) && (
            <div className="space-y-2">
              <label className="block text-[11px] font-semibold text-slate-500">
                Các phương án (mỗi dòng 1 phương án A, B, C, D, E):
              </label>
              <textarea
                rows={isMC2 ? 5 : 4}
                value={qOptionsRaw}
                onChange={(e) => setQOptionsRaw(e.target.value)}
                className="w-full rounded-lg border border-slate-200 p-2.5 text-xs font-mono"
              />
            </div>
          )}

          {/* Answer Selector depending on type */}
          <div className="flex flex-wrap items-center gap-2">
            {isTFNG && (
              <select
                value={qAnswer}
                onChange={(e) => setQAnswer(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-brand-900"
              >
                <option value="TRUE">Đáp án: TRUE</option>
                <option value="FALSE">Đáp án: FALSE</option>
                <option value="NOT GIVEN">Đáp án: NOT GIVEN</option>
              </select>
            )}

            {needsLegend && (
              <select
                value={qAnswer}
                onChange={(e) => setQAnswer(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-brand-900"
              >
                <option value="">-- Chọn đáp án đúng --</option>
                {legendItems.map((l) => (
                  <option key={l.key} value={l.key}>
                    {l.key} — {l.text.slice(0, 35)}
                  </option>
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
                    className={`w-7 h-7 rounded-lg text-xs font-extrabold border ${
                      qAnswer === k
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    {k}
                  </button>
                ))}
              </div>
            )}

            {isMC2 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-accent-700">
                  Bấm chọn đúng 2 đáp án ({qTwoAnswers.length}/2):
                </span>
                {mcOptionKeys.map((k) => {
                  const sel = qTwoAnswers.includes(k);
                  return (
                    <button
                      key={k}
                      type="button"
                      onClick={() => {
                        if (sel) setQTwoAnswers((p) => p.filter((x) => x !== k));
                        else if (qTwoAnswers.length < 2) setQTwoAnswers((p) => [...p, k]);
                      }}
                      className={`w-7 h-7 rounded-lg text-xs font-extrabold border ${
                        sel
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-white text-slate-600 border-slate-200'
                      }`}
                    >
                      {k}
                    </button>
                  );
                })}
              </div>
            )}

            {!isTFNG && !needsLegend && !isMC1 && !isMC2 && (
              <input
                value={qAnswer}
                onChange={(e) => setQAnswer(e.target.value)}
                placeholder="Đáp án điền từ (VD: warehouses)"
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

          {/* Draft questions list */}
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
                    <strong>Câu {i + 1}:</strong> {q.prompt} →{' '}
                    <strong className="text-emerald-700">{q.answer}</strong>
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={i === 0}
                      onClick={() => setDraftQuestions((p) => moveItem(p, i, -1))}
                      className="p-0.5 text-slate-400 hover:text-brand-700 disabled:opacity-30"
                      title="Đưa lên"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      disabled={i === draftQuestions.length - 1}
                      onClick={() => setDraftQuestions((p) => moveItem(p, i, 1))}
                      className="p-0.5 text-slate-400 hover:text-brand-700 disabled:opacity-30"
                      title="Đưa xuống"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDraftQuestions((p) => p.filter((_, idx) => idx !== i))}
                      className="text-rose-500 font-bold px-1"
                    >
                      ×
                    </button>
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
