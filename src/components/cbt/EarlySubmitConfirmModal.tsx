import React from 'react';
import { AlertTriangle, ArrowRight } from 'lucide-react';

interface EarlySubmitConfirmModalProps {
  open: boolean;
  skillLabel: string;
  isLastStep: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const EarlySubmitConfirmModal: React.FC<EarlySubmitConfirmModalProps> = ({
  open,
  skillLabel,
  isLastStep,
  onCancel,
  onConfirm
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] bg-[#1F1B16]/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.12] shadow-xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div>
            <h3 className="text-[16px] font-medium text-[#1F1B16]">
              Xác nhận nộp sớm phần thi {skillLabel}?
            </h3>
            <p className="text-[13px] text-[#5E554A] mt-1 leading-relaxed">
              {isLastStep
                ? 'Sau khi nộp bài, hệ thống sẽ kết thúc Full Test, tự động chấm điểm AI cho Writing/Speaking (nếu có) và hiển thị kết quả tổng hợp.'
                : 'Sau khi nộp bài, bạn sẽ chuyển ngay sang 10 phút nghỉ giải lao trước khi vào kĩ năng tiếp theo. Kết quả tổng hợp sẽ hiển thị sau khi hoàn thành toàn bộ bài thi.'}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="h-9 px-4 rounded-lg border border-[#1F1B16]/[0.12] bg-[#F7F4EE] hover:bg-[#EFE9DF] text-[13px] font-medium text-[#5E554A]"
          >
            Làm tiếp
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="h-9 px-4 rounded-lg bg-[#DC2626] hover:bg-[#B91C1C] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
          >
            {isLastStep ? 'Nộp & Xem kết quả' : 'Nộp & Nghỉ 10 phút'}
            <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>
      </div>
    </div>
  );
};
