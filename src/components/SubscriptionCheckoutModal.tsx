import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  QrCode,
  KeyRound,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Building2,
  ArrowRight
} from 'lucide-react';
import { PaidPlanId, PlanDurationMonths } from '../types';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import {
  PAID_PLAN_ORDER,
  buildVietQrUrl,
  formatVnd,
  getPlanDisplayName,
  getPlanPrice
} from '../utils/subscriptionConfig';
import { createPaymentOrder, generateOrderCode } from '../lib/subscriptionService';

interface SubscriptionCheckoutModalProps {
  open: boolean;
  initialTab?: 'qr' | 'code';
  initialPlanId?: PaidPlanId;
  initialMonths?: PlanDurationMonths;
  onClose: () => void;
  onRequireAuth?: () => void;
  onActivated?: () => void;
}

export const SubscriptionCheckoutModal: React.FC<SubscriptionCheckoutModalProps> = ({
  open,
  initialTab = 'qr',
  initialPlanId = 'combo_all',
  initialMonths,
  onClose,
  onRequireAuth,
  onActivated
}) => {
  const { user } = useAuth();
  const { settings, redeemCode, refreshSubscription } = useSubscription();

  const [tab, setTab] = useState<'qr' | 'code'>(initialTab);
  const [planId, setPlanId] = useState<PaidPlanId>(initialPlanId);
  const [months, setMonths] = useState<PlanDurationMonths>(
    initialMonths || settings.plans[initialPlanId]?.allowedDurations[0] || 3
  );
  const [orderCode, setOrderCode] = useState<string>(() =>
    generateOrderCode(settings.bank.transferPrefix)
  );
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const [orderError, setOrderError] = useState('');

  // Activation code tab
  const [codeInput, setCodeInput] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [codeSuccess, setCodeSuccess] = useState('');
  const [codeError, setCodeError] = useState('');

  useEffect(() => {
    if (!open) return;
    setTab(initialTab);
    setPlanId(initialPlanId);
    const allowed = settings.plans[initialPlanId]?.allowedDurations || [3, 6];
    setMonths(initialMonths && allowed.includes(initialMonths) ? initialMonths : allowed[0]);
    setOrderCode(generateOrderCode(settings.bank.transferPrefix));
    setOrderSubmitted(false);
    setOrderError('');
    setCodeError('');
    setCodeSuccess('');
  }, [open, initialTab, initialPlanId, initialMonths, settings]);

  const currentPlan = settings.plans[planId];
  const amountVnd = useMemo(
    () => (currentPlan ? getPlanPrice(currentPlan, months) : 0),
    [currentPlan, months]
  );
  const qrUrl = useMemo(
    () => buildVietQrUrl(settings.bank, amountVnd, orderCode),
    [settings.bank, amountVnd, orderCode]
  );

  if (!open) return null;

  const handleSelectPlan = (nextId: PaidPlanId) => {
    setPlanId(nextId);
    const allowed = settings.plans[nextId]?.allowedDurations || [3, 6];
    if (!allowed.includes(months)) {
      setMonths(allowed[0]);
    }
    setOrderSubmitted(false);
    setOrderError('');
  };

  const handleCopy = (label: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedField(label);
    window.setTimeout(() => setCopiedField(null), 1800);
  };

  const handleConfirmTransferred = async () => {
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setSubmittingOrder(true);
    setOrderError('');
    try {
      await createPaymentOrder({
        orderCode,
        userId: user.id,
        userEmail: user.email,
        userName: user.fullName,
        planId,
        months,
        amountVnd
      });
      setOrderSubmitted(true);
    } catch (err: any) {
      setOrderError(err?.message || 'Không thể ghi nhận đơn hàng lúc này. Vui lòng thử lại.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onRequireAuth?.();
      return;
    }
    setRedeeming(true);
    setCodeError('');
    setCodeSuccess('');
    try {
      const res = await redeemCode(codeInput);
      if (!res.ok) {
        setCodeError(res.error || 'Mã kích hoạt không hợp lệ.');
      } else {
        setCodeSuccess(
          `Kích hoạt thành công ${getPlanDisplayName(res.planId || 'combo_all', settings)}. Tài khoản của bạn đã được mở khóa.`
        );
        setCodeInput('');
        await refreshSubscription();
        onActivated?.();
      }
    } finally {
      setRedeeming(false);
    }
  };

  const isBankConfigured =
    settings.bank.accountNumber &&
    settings.bank.accountNumber.replace(/0/g, '').length > 0;

  return createPortal(
    <div className="animate-landing-backdrop fixed inset-0 z-[95] bg-[#1F1B16]/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="animate-landing-modal w-full max-w-2xl rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.1] shadow-floating overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-[#F7F4EE] border-b border-[#1F1B16]/[0.08] flex items-center justify-between gap-3">
          <div>
            <h3 className="text-[16px] font-medium text-[#1F1B16]">
              Nâng cấp gói học IELTS Cô Hòa
            </h3>
            <p className="text-[12px] text-[#5E554A] mt-0.5">
              Chuyển khoản trực tiếp qua VietQR hoặc nhập mã kích hoạt từ trung tâm
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#7B7266] hover:bg-[#EFE9DF] hover:text-[#1F1B16]"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 bg-[#EFE9DF] p-1 rounded-xl border border-[#1F1B16]/[0.06]">
            <button
              type="button"
              onClick={() => setTab('qr')}
              className={`h-9 rounded-lg text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-colors ${
                tab === 'qr'
                  ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                  : 'text-[#5E554A] hover:text-[#1F1B16]'
              }`}
            >
              <QrCode className="w-4 h-4" strokeWidth={1.5} />
              Thanh toán VietQR
            </button>
            <button
              type="button"
              onClick={() => setTab('code')}
              className={`h-9 rounded-lg text-[13px] font-medium inline-flex items-center justify-center gap-2 transition-colors ${
                tab === 'code'
                  ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card'
                  : 'text-[#5E554A] hover:text-[#1F1B16]'
              }`}
            >
              <KeyRound className="w-4 h-4" strokeWidth={1.5} />
              Nhập mã kích hoạt
            </button>
          </div>
        </div>

        {/* Content */}
        <div key={tab} className="animate-landing-price p-6 overflow-y-auto space-y-5">
          {tab === 'qr' ? (
            <>
              {/* Plan + Duration Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <div className="sm:col-span-7">
                  <label className="block text-[12px] font-medium text-[#5E554A] mb-1.5">
                    Chọn gói học
                  </label>
                  <select
                    value={planId}
                    onChange={(e) => handleSelectPlan(e.target.value as PaidPlanId)}
                    className="w-full h-10 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-3 text-[13px] font-medium text-[#1F1B16] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                  >
                    {PAID_PLAN_ORDER.map((id) => (
                      <option key={id} value={id}>
                        {settings.plans[id].name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-5">
                  <label className="block text-[12px] font-medium text-[#5E554A] mb-1.5">
                    Thời hạn gói
                  </label>
                  <div className="flex gap-1.5">
                    {currentPlan.allowedDurations.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => {
                          setMonths(m);
                          setOrderSubmitted(false);
                        }}
                        className={`flex-1 h-10 rounded-lg border text-[13px] font-medium transition-colors ${
                          months === m
                            ? 'bg-[#5B21B6] text-white border-[#5B21B6]'
                            : 'bg-[#F7F4EE] text-[#5E554A] border-[#1F1B16]/[0.12] hover:bg-[#EFE9DF]'
                        }`}
                      >
                        {m} tháng
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* QR & Bank Transfer Box */}
              <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 sm:p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                <div className="md:col-span-5 flex flex-col items-center">
                  <div className="w-48 h-48 sm:w-52 sm:h-52 rounded-xl bg-white border border-[#1F1B16]/[0.08] p-2 flex items-center justify-center overflow-hidden">
                    {isBankConfigured ? (
                      <img
                        src={qrUrl}
                        alt={`VietQR ${orderCode}`}
                        className="w-full h-full object-contain"
                      />
                    ) : (
                      <div className="text-center p-3 space-y-2">
                        <Building2 className="w-8 h-8 text-[#7B7266] mx-auto" strokeWidth={1.5} />
                        <p className="text-[11px] text-[#5E554A] leading-relaxed">
                          Admin chưa cấu hình số tài khoản ngân hàng trong Quản trị CMS → Gói học & Thanh toán.
                        </p>
                      </div>
                    )}
                  </div>
                  <span className="mt-2 text-[11px] text-[#7B7266]">
                    Mở app ngân hàng bất kỳ để quét VietQR
                  </span>
                </div>

                <div className="md:col-span-7 space-y-2.5 text-[13px]">
                  <div className="flex items-center justify-between pb-2 border-b border-[#1F1B16]/[0.08]">
                    <span className="text-[#5E554A]">Số tiền thanh toán</span>
                    <span className="text-[20px] font-mono font-semibold tabular-nums text-[#5B21B6]">
                      {formatVnd(amountVnd)}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#7B7266] text-[12px]">Ngân hàng</span>
                    <span className="font-medium text-[#1F1B16] text-right">
                      {settings.bank.bankName}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#7B7266] text-[12px]">Số tài khoản</span>
                    <button
                      type="button"
                      onClick={() => handleCopy('acc', settings.bank.accountNumber)}
                      className="inline-flex items-center gap-1.5 font-mono font-medium text-[#1F1B16] hover:text-[#5B21B6]"
                    >
                      <span>{settings.bank.accountNumber}</span>
                      {copiedField === 'acc' ? (
                        <Check className="w-3.5 h-3.5 text-[#15803D]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#7B7266]" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#7B7266] text-[12px]">Chủ tài khoản</span>
                    <span className="font-medium text-[#1F1B16] text-right">
                      {settings.bank.accountName}
                    </span>
                  </div>

                  <div className="rounded-lg bg-[#FDFBF7] border border-[#5B21B6]/20 px-3 py-2 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] text-[#7B7266]">Nội dung chuyển khoản bắt buộc</div>
                      <div className="font-mono font-semibold text-[14px] text-[#5B21B6]">
                        {orderCode}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy('code', orderCode)}
                      className="h-8 px-2.5 rounded-md bg-[#EFE9DF] hover:bg-[#E5DDD0] text-[12px] font-medium text-[#1F1B16] inline-flex items-center gap-1"
                    >
                      {copiedField === 'code' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#15803D]" /> Đã chép
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" /> Chép mã
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {orderError && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#DC2626]/20 px-4 py-3 text-[12px] text-[#991B1B] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{orderError}</span>
                </div>
              )}

              {orderSubmitted ? (
                <div className="rounded-xl bg-[#F0FDF4] border border-[#16A34A]/25 p-4 space-y-2 text-[#166534]">
                  <div className="flex items-center gap-2 text-[14px] font-medium">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    Đã ghi nhận đơn thanh toán {orderCode}
                  </div>
                  <p className="text-[12px] leading-relaxed">
                    Hệ thống sẽ tự động kích hoạt ngay khi giao dịch được xác nhận, hoặc Quản trị viên trung tâm sẽ duyệt đơn cho bạn trong ít phút. Nếu trung tâm gửi mã kích hoạt qua Zalo/Email, bạn có thể nhập ở tab <strong>Nhập mã kích hoạt</strong>.
                  </p>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <span className="text-[12px] text-[#7B7266]">
                    {user
                      ? `Tài khoản nhận gói: ${user.email}`
                      : 'Cần đăng nhập tài khoản trước khi xác nhận thanh toán'}
                  </span>
                  <button
                    type="button"
                    disabled={submittingOrder}
                    onClick={() => void handleConfirmTransferred()}
                    className="h-10 px-5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[13px] font-medium inline-flex items-center gap-2 disabled:opacity-50 transition-colors"
                  >
                    {submittingOrder ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" /> Đang gửi xác nhận...
                      </>
                    ) : user ? (
                      <>
                        Tôi đã chuyển khoản <ArrowRight className="w-4 h-4" />
                      </>
                    ) : (
                      'Đăng nhập để thanh toán'
                    )}
                  </button>
                </div>
              )}
            </>
          ) : (
            <form onSubmit={handleRedeem} className="space-y-4">
              <div className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 space-y-2">
                <div className="text-[13px] font-medium text-[#1F1B16]">
                  Nhập mã kích hoạt từ trung tâm IELTS Cô Hòa
                </div>
                <p className="text-[12px] text-[#5E554A] leading-relaxed">
                  Nếu bạn đã chuyển khoản trực tiếp cho trung tâm, là học viên nội bộ hoặc nhận mã dùng thử, hãy nhập mã kích hoạt (VD: <span className="font-mono">IEC-COMBO3M-8A4F2</span>) để mở khóa gói ngay lập tức.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="text"
                  value={codeInput}
                  onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                  placeholder="Nhập mã kích hoạt (VD: IEC-COMBO3M-XXXXX)"
                  className="flex-1 h-11 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.14] px-3.5 font-mono text-[14px] text-[#1F1B16] placeholder:font-sans placeholder:text-[#7B7266] focus:outline-none focus:ring-2 focus:ring-[#5B21B6]"
                />
                <button
                  type="submit"
                  disabled={redeeming || !codeInput.trim()}
                  className="h-11 px-5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[13px] font-medium inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors shrink-0"
                >
                  {redeeming ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Đang kiểm tra...
                    </>
                  ) : (
                    'Kích hoạt ngay'
                  )}
                </button>
              </div>

              {codeError && (
                <div className="rounded-xl bg-[#FEF2F2] border border-[#DC2626]/20 px-4 py-3 text-[12px] text-[#991B1B] flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{codeError}</span>
                </div>
              )}

              {codeSuccess && (
                <div className="rounded-xl bg-[#F0FDF4] border border-[#16A34A]/25 px-4 py-3 text-[13px] text-[#166534] flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{codeSuccess}</span>
                </div>
              )}
            </form>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};
