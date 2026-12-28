import React from 'react';
import { Loader2, CheckCircle2, X, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface BackgroundGradingToastProps {
  onGoDashboard: () => void;
}

export const BackgroundGradingToast: React.FC<BackgroundGradingToastProps> = ({
  onGoDashboard
}) => {
  const { gradingJobs, dismissGradingJob } = useApp();

  if (gradingJobs.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)]">
      {gradingJobs.map((job) => {
        const processed = job.completed + job.failed;
        const pct = job.total > 0 ? Math.round((processed / job.total) * 100) : 0;
        const isRunning = job.status === 'running';
        const skillLabel = job.skill === 'writing' ? 'Writing' : 'Speaking';
        const unitLabel = job.skill === 'writing' ? 'bài' : 'câu';
        return (
          <div
            key={job.id}
            className="rounded-xl bg-[#FDFBF7] border border-[#1F1B16]/[0.12] shadow-floating p-3.5 space-y-2.5 text-[#1F1B16]"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="flex items-start gap-2.5 min-w-0">
                {isRunning ? (
                  <Loader2 className="w-4 h-4 text-[#5B21B6] animate-spin shrink-0 mt-0.5" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" strokeWidth={1.75} />
                )}
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-[#1F1B16] leading-snug">
                    {isRunning
                      ? `Đang chấm ${skillLabel} nền (${processed}/${job.total} ${unitLabel})`
                      : `Đã chấm xong ${skillLabel} (${job.completed}/${job.total} ${unitLabel})`}
                  </div>
                  <div className="text-[12px] text-[#5E554A] truncate mt-0.5">
                    {job.examTitle}
                  </div>
                </div>
              </div>
              {!isRunning && (
                <button
                  type="button"
                  onClick={() => dismissGradingJob(job.id)}
                  className="p-1 rounded-md text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#1F1B16]"
                  aria-label="Đóng thông báo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="h-1.5 rounded-full bg-[#EFE9DF] overflow-hidden">
              <div
                className={`h-full rounded-full transition-[width] duration-300 ${
                  isRunning ? 'bg-[#5B21B6]' : 'bg-[#15803D]'
                }`}
                style={{ width: `${Math.max(6, pct)}%` }}
              />
            </div>

            {isRunning ? (
              <p className="text-[11px] text-[#7B7266]">
                Hệ thống vẫn tiếp tục chấm song song ngay cả khi bạn thoát ra làm bài khác. Không đóng tab trình duyệt.
              </p>
            ) : (
              <div className="flex items-center justify-between gap-2 pt-0.5">
                <span className="text-[11px] text-[#7B7266]">
                  {job.failed > 0
                    ? `${job.failed} câu lỗi kết nối · Điểm đã lưu`
                    : 'Toàn bộ điểm đã lưu vào lịch sử'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    dismissGradingJob(job.id);
                    onGoDashboard();
                  }}
                  className="text-[12px] font-medium text-[#5B21B6] hover:underline inline-flex items-center gap-1 shrink-0"
                >
                  Xem kết quả <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
