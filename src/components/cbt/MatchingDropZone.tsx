import React, { useState } from 'react';
import { GripVertical, X } from 'lucide-react';

export interface LegendOption {
  key: string;
  text: string;
}

export function isDragDropGroupType(type: string, hasLegend: boolean): boolean {
  if (!hasLegend) return false;
  return (
    type === 'Matching Headings' ||
    type === 'Matching' ||
    type === 'Matching Information' ||
    type === 'Matching Features' ||
    type === 'Matching Sentence Endings' ||
    type === 'Classification' ||
    type === 'Summary Completion (Word Bank)' ||
    type === 'Gap Filling' ||
    type === 'Map, Diagram Label'
  );
}

interface DraggableLegendBankProps {
  title?: string;
  legend: LegendOption[];
  usedKeys: Set<string>;
  selectedKey: string | null;
  submitted: boolean;
  onSelectKey: (key: string | null) => void;
  onDragStartKey: (key: string) => void;
}

export const DraggableLegendBank: React.FC<DraggableLegendBankProps> = ({
  title,
  legend,
  usedKeys,
  selectedKey,
  submitted,
  onSelectKey,
  onDragStartKey
}) => {
  return (
    <div className="sticky top-0 z-20 rounded-xl bg-brand-50/95 backdrop-blur-sm border border-brand-200 shadow-sm p-3.5 space-y-2 max-h-[38vh] overflow-y-auto">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-brand-700">
          {title || 'Kéo thả thẻ đáp án vào câu bên dưới (hoặc bấm chọn thẻ rồi bấm vào ô trống)'}
        </span>
        {selectedKey && !submitted && (
          <span className="text-[11px] font-bold text-brand-800 bg-white px-2 py-0.5 rounded border border-brand-200">
            Đang chọn: {selectedKey}
          </span>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        {legend.map((item) => {
          const isUsed = usedKeys.has(item.key);
          const isSelected = selectedKey === item.key;
          return (
            <div
              key={item.key}
              draggable={!submitted}
              onDragStart={(e) => {
                if (submitted) return;
                e.dataTransfer.setData('text/plain', item.key);
                e.dataTransfer.effectAllowed = 'copyMove';
                onDragStartKey(item.key);
              }}
              onClick={() => {
                if (submitted) return;
                onSelectKey(isSelected ? null : item.key);
              }}
              className={`group inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs select-none transition-[transform,box-shadow,background-color,border-color,opacity] duration-150 ${
                submitted
                  ? 'bg-white border-slate-200 text-slate-600 cursor-default'
                  : isSelected
                    ? 'bg-brand-600 text-white border-brand-600 shadow-sm scale-[1.02] cursor-pointer'
                    : isUsed
                      ? 'bg-white/70 border-slate-200 text-slate-500 hover:border-brand-300 cursor-grab active:cursor-grabbing'
                      : 'bg-white border-brand-200 text-slate-800 hover:border-brand-400 hover:shadow-sm cursor-grab active:cursor-grabbing'
              }`}
            >
              {!submitted && (
                <GripVertical
                  className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-white/80' : 'text-slate-400'}`}
                />
              )}
              <span
                className={`min-w-[22px] h-5 px-1 rounded font-bold text-[11px] flex items-center justify-center shrink-0 ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-brand-700 text-white'
                }`}
              >
                {item.key}
              </span>
              <span className="font-medium leading-snug">{item.text}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface QuestionDropSlotProps {
  value: string;
  legend: LegendOption[];
  placeholder?: string;
  submitted: boolean;
  selectedKey: string | null;
  onChange: (nextVal: string) => void;
  onClearSelectedKey: () => void;
}

export const QuestionDropSlot: React.FC<QuestionDropSlotProps> = ({
  value,
  legend,
  placeholder = 'Kéo thả đáp án vào đây',
  submitted,
  selectedKey,
  onChange,
  onClearSelectedKey
}) => {
  const [isOver, setIsOver] = useState(false);
  const matched = legend.find((l) => l.key === value);

  return (
    <div
      onDragOver={(e) => {
        if (submitted) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        if (!isOver) setIsOver(true);
      }}
      onDragLeave={() => setIsOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsOver(false);
        if (submitted) return;
        const droppedKey = e.dataTransfer.getData('text/plain').trim();
        if (droppedKey && legend.some((l) => l.key === droppedKey)) {
          onChange(droppedKey);
          onClearSelectedKey();
        }
      }}
      onClick={() => {
        if (submitted) return;
        if (selectedKey) {
          onChange(selectedKey);
          onClearSelectedKey();
        }
      }}
      className={`min-h-[40px] rounded-xl border-2 px-3 py-1.5 flex items-center justify-between gap-2 transition-colors duration-150 ${
        submitted
          ? 'border-slate-200 bg-slate-50'
          : isOver
            ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200'
            : selectedKey
              ? 'border-dashed border-brand-400 bg-brand-50/40 cursor-pointer hover:bg-brand-50'
              : value
                ? 'border-solid border-brand-300 bg-brand-50/60'
                : 'border-dashed border-slate-300 bg-slate-50/70'
      }`}
    >
      {value ? (
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="min-w-[24px] h-6 px-1.5 rounded-md bg-brand-700 text-white text-xs font-bold flex items-center justify-center shrink-0">
            {value}
          </span>
          {matched && (
            <span className="text-xs font-semibold text-brand-950 truncate">{matched.text}</span>
          )}
        </div>
      ) : (
        <span className="text-xs text-slate-400 font-medium">
          {selectedKey ? `Bấm để thả "${selectedKey}" vào đây` : placeholder}
        </span>
      )}

      {!submitted && (
        <div className="flex items-center gap-1 shrink-0">
          {value && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onChange('');
              }}
              className="p-1 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
              title="Xóa đáp án"
              aria-label="Xóa đáp án"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
