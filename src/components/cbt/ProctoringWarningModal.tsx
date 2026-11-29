import React from 'react';
import { AlertTriangle, Maximize2 } from 'lucide-react';

interface ProctoringWarningModalProps {
  open: boolean;
  leaveCount: number;
  maxLeaves: number;
  onReturn: () => void;
}

export const ProctoringWarningModal: React.FC<ProctoringWarningModalProps> = ({
  open,
  leaveCount,
  maxLeaves,
  onReturn
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-brand-950/75 backdrop-blur-sm">
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border-2 border-rose-300 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div>
          <span className="inline-block px-3 py-1 rounded-full bg-rose-100 text-rose-700 text-xs font-extrabold mb-2">
            Cảnh báo vi phạm ({leaveCount}/{maxLeaves})
          </span>
          <h3 className="text-lg font-extrabold text-brand-950">
            Bạn vừa rời khỏi màn hình thi thử!
          </h3>
          <p className="text-xs text-slate-600 mt-2 leading-relaxed">
            Trong chế độ <strong>Thi thử chuẩn CBT</strong>, hệ thống theo dõi việc chuyển tab hoặc thoát toàn màn hình. Nếu rời màn hình{' '}
            <strong className="text-rose-600">quá {maxLeaves} lần</strong>, bài thi sẽ{' '}
            <strong>tự động nộp ngay lập tức</strong>.
          </p>
        </div>
        <button
          onClick={onReturn}
          className="w-full py-2.5 rounded-xl bg-gradient-to-r from-brand-600 to-accent-500 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-glow-purple"
        >
          <Maximize2 className="w-4 h-4" /> Quay lại toàn màn hình & Tiếp tục thi
        </button>
      </div>
    </div>
  );
};
