import React, { useEffect, useRef, useState } from 'react';
import { Clock, X } from 'lucide-react';

interface TimeWarningBannerProps {
  secondsLeft: number;
  durationMinutes: number;
  submitted: boolean;
  skillLabel: string;
}

function playGentleChime(urgent: boolean) {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = urgent ? [660, 880, 660] : [523.25, 659.25];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.16);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.16 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.16);
      osc.stop(ctx.currentTime + idx * 0.16 + 0.26);
    });
  } catch {
    // ignore audio autoplay restrictions
  }
}

export const TimeWarningBanner: React.FC<TimeWarningBannerProps> = ({
  secondsLeft,
  durationMinutes,
  submitted,
  skillLabel
}) => {
  const [activeWarning, setActiveWarning] = useState<15 | 5 | null>(null);
  const fired15Ref = useRef(false);
  const fired5Ref = useRef(false);
  const prevSubmittedRef = useRef(submitted);

  // Reset triggers when exam restarts (including exams <= 15 minutes)
  useEffect(() => {
    const restarted = prevSubmittedRef.current && !submitted;
    prevSubmittedRef.current = submitted;
    if (restarted || (!submitted && secondsLeft > 900)) {
      fired15Ref.current = false;
      fired5Ref.current = false;
      setActiveWarning(null);
    }
  }, [submitted, secondsLeft]);

  useEffect(() => {
    if (submitted || durationMinutes <= 0 || secondsLeft <= 0) {
      if (submitted) setActiveWarning(null);
      return;
    }
    if (durationMinutes > 5 && secondsLeft <= 300 && !fired5Ref.current) {
      fired5Ref.current = true;
      fired15Ref.current = true;
      setActiveWarning(5);
      playGentleChime(true);
      return;
    }
    if (durationMinutes > 15 && secondsLeft <= 900 && secondsLeft > 300 && !fired15Ref.current) {
      fired15Ref.current = true;
      setActiveWarning(15);
      playGentleChime(false);
    }
  }, [secondsLeft, durationMinutes, submitted]);

  if (!activeWarning || submitted) return null;

  const isUrgent = activeWarning === 5;
  return (
    <div
      className={`px-5 py-2.5 flex items-center justify-between gap-3 text-xs font-medium shrink-0 border-b ${
        isUrgent
          ? 'bg-[#FEF2F2] text-[#991B1B] border-[#DC2626]/25'
          : 'bg-[#FFFBEB] text-[#92400E] border-[#B45309]/25'
      }`}
    >
      <div className="flex items-center gap-2">
        <Clock className={`w-4 h-4 shrink-0 ${isUrgent ? 'text-[#DC2626]' : 'text-[#B45309]'}`} strokeWidth={1.75} />
        <span>
          {isUrgent
            ? `Cảnh báo ${skillLabel}: Chỉ còn dưới 5 phút làm bài. Hãy hoàn tất câu trả lời và kiểm tra lại trước khi hết giờ.`
            : `Lưu ý thời gian ${skillLabel}: Còn 15 phút làm bài. Hãy cân đối thời gian cho các phần còn lại.`}
        </span>
      </div>
      <button
        type="button"
        onClick={() => setActiveWarning(null)}
        className="p-1 rounded hover:bg-black/5 shrink-0"
        aria-label="Đóng cảnh báo thời gian"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};
