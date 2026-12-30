import React from 'react';
import { Lock, QrCode, KeyRound, ClipboardCheck, ArrowRight } from 'lucide-react';
import { PaidPlanId } from '../types';
import { useSubscription } from '../context/SubscriptionContext';
import { formatVnd, getPlanPrice } from '../utils/subscriptionConfig';

interface UpgradeGateProps {
  title: string;
  reason: string;
  recommendedPlans?: PaidPlanId[];
  isFreeTrialAvailable?: boolean;
  onOpenCheckout: (planId?: PaidPlanId, tab?: 'qr' | 'code') => void;
  onGoFreeFullTest?: () => void;
}

export const UpgradeGate: React.FC<UpgradeGateProps> = ({
  title,
  reason,
  recommendedPlans = ['combo_all', 'four_skills'],
  isFreeTrialAvailable,
  onOpenCheckout,
  onGoFreeFullTest
}) => {
  const { settings } = useSubscription();
  const primaryPlanId = recommendedPlans[0] || 'combo_all';

  return (
    <div className="max-w-3xl mx-auto py-8">
      <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] shadow-card p-6 sm:p-8 space-y-6">
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-[#EFE9DF] text-[#5B21B6] flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" strokeWidth={1.5} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-[20px] font-medium text-[#1F1B16]">{title}</h2>
            <p className="text-[14px] text-[#5E554A] leading-relaxed">{reason}</p>
          </div>
        </div>

        {/* Recommended Plans Quick Compare */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {recommendedPlans.slice(0, 2).map((pid) => {
            const plan = settings.plans[pid];
            if (!plan) return null;
            const minDuration = plan.allowedDurations[0];
            const minPrice = getPlanPrice(plan, minDuration);
            return (
              <div
                key={pid}
                className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[14px] font-medium text-[#1F1B16]">{plan.name}</span>
                    {plan.badge && (
                      <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-[#EEF2FF] text-[#3730A3]">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-[12px] text-[#5E554A] mt-1">{plan.tagline}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#1F1B16]/[0.06]">
                  <span className="text-[13px] font-mono font-medium tabular-nums text-[#1F1B16]">
                    Từ {formatVnd(minPrice)} / {minDuration} tháng
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenCheckout(pid, 'qr')}
                    className="text-[12px] font-medium text-[#5B21B6] hover:underline inline-flex items-center gap-1"
                  >
                    Chọn gói <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#1F1B16]/[0.08]">
          <button
            type="button"
            onClick={() => onOpenCheckout(primaryPlanId, 'qr')}
            className="h-10 px-5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[13px] font-medium inline-flex items-center gap-2 transition-colors"
          >
            <QrCode className="w-4 h-4" strokeWidth={1.5} />
            Mua gói qua VietQR
          </button>

          <button
            type="button"
            onClick={() => onOpenCheckout(primaryPlanId, 'code')}
            className="h-10 px-4 rounded-lg bg-[#F7F4EE] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[#1F1B16] text-[13px] font-medium inline-flex items-center gap-2 transition-colors"
          >
            <KeyRound className="w-4 h-4 text-[#5E554A]" strokeWidth={1.5} />
            Nhập mã kích hoạt
          </button>

          {isFreeTrialAvailable && onGoFreeFullTest && (
            <button
              type="button"
              onClick={onGoFreeFullTest}
              className="h-10 px-4 rounded-lg bg-[#FEF2F2] hover:bg-[#FEE2E2] border border-[#DC2626]/20 text-[#991B1B] text-[13px] font-medium inline-flex items-center gap-2 transition-colors sm:ml-auto"
            >
              <ClipboardCheck className="w-4 h-4" strokeWidth={1.5} />
              Làm 1 bài Full Test miễn phí trước
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
