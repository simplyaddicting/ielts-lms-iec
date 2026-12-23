import { useEffect, useRef, useState } from 'react';

export function requestExamFullscreen() {
  try {
    const el = document.documentElement;
    if (el.requestFullscreen && !document.fullscreenElement) {
      el.requestFullscreen().catch(() => {});
    }
  } catch {
    // ignore browser restriction
  }
}

export function exitExamFullscreen() {
  try {
    if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  } catch {
    // ignore
  }
}

interface UseExamProctoringOptions {
  enabled: boolean; // true only in mock mode while not submitted
  maxLeaves?: number; // default 2 (exceeding 2 -> auto submit on 3rd leave)
  onAutoSubmit: (reason: string) => void;
}

export function useExamProctoring({
  enabled,
  maxLeaves = 2,
  onAutoSubmit
}: UseExamProctoringOptions) {
  const [leaveCount, setLeaveCount] = useState(0);
  const leaveCountRef = useRef(0);
  const [warningOpen, setWarningOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const lastTriggerRef = useRef<number>(0);
  const onAutoSubmitRef = useRef(onAutoSubmit);
  onAutoSubmitRef.current = onAutoSubmit;

  useEffect(() => {
    const onFsChange = () => {
      const inFs = Boolean(document.fullscreenElement);
      setIsFullscreen(inFs);
      if (enabled && !inFs) {
        triggerLeave();
      }
    };

    const onVisibilityChange = () => {
      if (enabled && document.hidden) {
        triggerLeave();
      }
    };

    const triggerLeave = () => {
      const now = Date.now();
      // Debounce 1.2s so switching tab + exiting fullscreen counts as 1 leave, not 2
      if (now - lastTriggerRef.current < 1200) return;
      lastTriggerRef.current = now;

      const next = leaveCountRef.current + 1;
      leaveCountRef.current = next;
      setLeaveCount(next);
      if (next > maxLeaves) {
        setWarningOpen(false);
        onAutoSubmitRef.current(
          `Bài thi đã tự động nộp do bạn rời khỏi màn hình thi thử quá ${maxLeaves} lần (${next} lần).`
        );
      } else {
        setWarningOpen(true);
      }
    };

    document.addEventListener('fullscreenchange', onFsChange);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [enabled, maxLeaves]);

  return {
    leaveCount,
    maxLeaves,
    warningOpen,
    dismissWarning: () => {
      setWarningOpen(false);
      requestExamFullscreen();
    },
    isFullscreen,
    toggleFullscreen: () => {
      if (document.fullscreenElement) exitExamFullscreen();
      else requestExamFullscreen();
    }
  };
}
