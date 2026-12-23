import React, { useEffect, useState } from 'react';
import { Highlighter, Eraser } from 'lucide-react';

interface SelectionHighlighterProps {
  containerRef: React.RefObject<HTMLElement>;
  enabled?: boolean;
  resetKey?: string | number;
}

const COLORS = [
  { id: 'yellow', bg: '#FEF08A', label: 'Vàng' },
  { id: 'green', bg: '#BBF7D0', label: 'Xanh lá' },
  { id: 'pink', bg: '#FBCFE8', label: 'Hồng' }
];

export function clearAllHighlights(container: HTMLElement | null) {
  if (!container) return;
  const marks = container.querySelectorAll('mark[data-cbt-hl="true"]');
  marks.forEach((mark) => {
    const parent = mark.parentNode;
    if (!parent) return;
    while (mark.firstChild) {
      parent.insertBefore(mark.firstChild, mark);
    }
    parent.removeChild(mark);
    parent.normalize();
  });
}

export const SelectionHighlighter: React.FC<SelectionHighlighterProps> = ({
  containerRef,
  enabled = true,
  resetKey
}) => {
  const [toolbarPos, setToolbarPos] = useState<{ x: number; y: number } | null>(null);
  const [savedRange, setSavedRange] = useState<Range | null>(null);

  useEffect(() => {
    setToolbarPos(null);
    setSavedRange(null);
    window.getSelection()?.removeAllRanges();
  }, [resetKey]);

  useEffect(() => {
    if (!enabled) {
      setToolbarPos(null);
      setSavedRange(null);
      return;
    }

    const handleMouseUp = () => {
      const sel = window.getSelection();
      const container = containerRef.current;
      if (!sel || sel.isCollapsed || !container) {
        setToolbarPos(null);
        setSavedRange(null);
        return;
      }

      const range = sel.getRangeAt(0);
      if (
        !container.contains(range.commonAncestorContainer) ||
        sel.toString().trim().length === 0
      ) {
        setToolbarPos(null);
        setSavedRange(null);
        return;
      }

      // Avoid showing toolbar when selecting inside input/textarea/select
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') {
        setToolbarPos(null);
        return;
      }

      const rect = range.getBoundingClientRect();
      setSavedRange(range.cloneRange());
      setToolbarPos({
        x: Math.min(window.innerWidth - 110, Math.max(110, rect.left + rect.width / 2)),
        y: Math.max(56, rect.top - 10)
      });
    };

    const handleClickMark = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'MARK' && target.getAttribute('data-cbt-hl') === 'true') {
        const parent = target.parentNode;
        if (parent) {
          while (target.firstChild) {
            parent.insertBefore(target.firstChild, target);
          }
          parent.removeChild(target);
          parent.normalize();
        }
      }
    };

    document.addEventListener('mouseup', handleMouseUp);
    document.addEventListener('click', handleClickMark);
    return () => {
      document.removeEventListener('mouseup', handleMouseUp);
      document.removeEventListener('click', handleClickMark);
    };
  }, [containerRef, enabled]);

  const applyHighlight = (bgColor: string) => {
    if (!savedRange) return;
    try {
      const mark = document.createElement('mark');
      mark.setAttribute('data-cbt-hl', 'true');
      mark.title = 'Nhấn vào để xóa highlight';
      mark.style.backgroundColor = bgColor;
      mark.style.color = '#1E1B4B';
      mark.style.borderRadius = '3px';
      mark.style.padding = '0 2px';
      mark.style.cursor = 'pointer';

      try {
        savedRange.surroundContents(mark);
      } catch {
        // Fallback when selection spans multiple DOM nodes
        const fragment = savedRange.extractContents();
        mark.appendChild(fragment);
        savedRange.insertNode(mark);
      }
    } catch {
      // ignore invalid DOM range
    } finally {
      window.getSelection()?.removeAllRanges();
      setToolbarPos(null);
      setSavedRange(null);
    }
  };

  if (!toolbarPos) return null;

  return (
    <div
      onMouseDown={(e) => e.preventDefault()}
      style={{
        position: 'fixed',
        left: `${toolbarPos.x}px`,
        top: `${toolbarPos.y}px`,
        transform: 'translate(-50%, -100%)'
      }}
      className="z-[70] flex items-center gap-1.5 bg-brand-950 text-white px-2.5 py-1.5 rounded-full shadow-2xl border border-brand-700 animate-in fade-in zoom-in-95 duration-100"
    >
      <Highlighter className="w-3.5 h-3.5 text-amber-300 mr-0.5" />
      {COLORS.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => applyHighlight(c.bg)}
          title={`Highlight màu ${c.label}`}
          className="w-5 h-5 rounded-full border border-white/40 hover:scale-110 transition-transform"
          style={{ backgroundColor: c.bg }}
        />
      ))}
      <div className="w-px h-4 bg-white/20 mx-0.5" />
      <button
        type="button"
        onClick={() => {
          window.getSelection()?.removeAllRanges();
          setToolbarPos(null);
        }}
        title="Đóng"
        className="p-0.5 text-brand-200 hover:text-white"
      >
        <Eraser className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
