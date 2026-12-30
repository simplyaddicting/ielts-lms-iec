import React, { useCallback, useEffect, useState } from 'react';
import {
  QrCode,
  KeyRound,
  Users,
  Settings2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Copy,
  Check,
  Trash2,
  Plus,
  Save,
  AlertTriangle
} from 'lucide-react';
import {
  ActivationCode,
  PaidPlanId,
  PaymentOrder,
  PlanDurationMonths,
  StudentProgressRow,
  SubscriptionPlanId,
  SubscriptionSettings,
  UserSubscription
} from '../types';
import { useAuth } from '../context/AuthContext';
import { useSubscription } from '../context/SubscriptionContext';
import {
  PAID_PLAN_ORDER,
  VIETQR_BANKS,
  formatVnd,
  getEffectivePlanId,
  getPlanDisplayName
} from '../utils/subscriptionConfig';
import {
  adminGrantSubscription,
  approvePaymentOrder,
  createActivationCode,
  deleteActivationCode,
  fetchActivationCodes,
  fetchAllPaymentOrders,
  fetchAllUserSubscriptions,
  rejectPaymentOrder
} from '../lib/subscriptionService';
import { fetchTeacherPortalData } from '../lib/teacherService';

type SubAdminTab = 'orders' | 'codes' | 'users' | 'settings';

export const SubscriptionAdminPanel: React.FC = () => {
  const { user } = useAuth();
  const { settings, updateSettings, refreshSubscription } = useSubscription();

  const [tab, setTab] = useState<SubAdminTab>('orders');
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  const [orders, setOrders] = useState<PaymentOrder[]>([]);
  const [codes, setCodes] = useState<ActivationCode[]>([]);
  const [accounts, setAccounts] = useState<StudentProgressRow[]>([]);
  const [subMap, setSubMap] = useState<Record<string, UserSubscription>>({});

  // Code creator form
  const [newCodePlan, setNewCodePlan] = useState<PaidPlanId>('combo_all');
  const [newCodeMonths, setNewCodeMonths] = useState<PlanDurationMonths>(3);
  const [newCodeLifetime, setNewCodeLifetime] = useState(false);
  const [newCodeMaxUses, setNewCodeMaxUses] = useState(1);
  const [newCodeCustom, setNewCodeCustom] = useState('');
  const [newCodeNote, setNewCodeNote] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // User grant state
  const [userSearch, setUserSearch] = useState('');
  const [grantPlanByUser, setGrantPlanByUser] = useState<Record<string, SubscriptionPlanId>>({});
  const [grantMonthsByUser, setGrantMonthsByUser] = useState<Record<string, PlanDurationMonths | 'lifetime'>>({});

  // Settings form
  const [draftSettings, setDraftSettings] = useState<SubscriptionSettings>(settings);
  const [savingSettings, setSavingSettings] = useState(false);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(''), 3200);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ordList, codeList, portalData, allSubs] = await Promise.all([
        fetchAllPaymentOrders(),
        fetchActivationCodes(),
        fetchTeacherPortalData(),
        fetchAllUserSubscriptions()
      ]);
      setOrders(ordList);
      setCodes(codeList);
      setAccounts(portalData.accounts);
      setSubMap(allSubs);
    } catch (err: any) {
      setError(err?.message || 'Không thể tải dữ liệu gói học.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleApproveOrder = async (order: PaymentOrder) => {
    setError('');
    try {
      await approvePaymentOrder(order, user?.email || 'admin');
      showToast(`Đã duyệt đơn ${order.orderCode} và mở gói cho ${order.userName || order.userEmail}.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Lỗi duyệt đơn hàng.');
    }
  };

  const handleRejectOrder = async (order: PaymentOrder) => {
    if (!window.confirm(`Từ chối đơn hàng ${order.orderCode}?`)) return;
    try {
      await rejectPaymentOrder(order.id);
      showToast(`Đã từ chối đơn ${order.orderCode}.`);
      await loadAll();
    } catch (err: any) {
      setError(err?.message || 'Lỗi cập nhật đơn hàng.');
    }
  };

  const handleCreateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const created = await createActivationCode({
        code: newCodeCustom || undefined,
        planId: newCodePlan,
        months: newCodeMonths,
        isLifetime: newCodeLifetime,
        maxUses: newCodeMaxUses,
        note: newCodeNote,
        createdBy: user?.id
      });
      setCodes((prev) => [created, ...prev]);
      setNewCodeCustom('');
      setNewCodeNote('');
      showToast(`Đã tạo mã kích hoạt: ${created.code}`);
    } catch (err: any) {
      setError(err?.message || 'Không thể tạo mã kích hoạt.');
    }
  };

  const handleDeleteCode = async (item: ActivationCode) => {
    if (!window.confirm(`Xóa mã kích hoạt ${item.code}?`)) return;
    try {
      await deleteActivationCode(item.id);
      setCodes((prev) => prev.filter((c) => c.id !== item.id));
      showToast(`Đã xóa mã ${item.code}.`);
    } catch (err: any) {
      setError(err?.message || 'Không thể xóa mã.');
    }
  };

  const handleGrantUser = async (acc: StudentProgressRow) => {
    const planId = grantPlanByUser[acc.id] || 'combo_all';
    const dur = grantMonthsByUser[acc.id] || 'lifetime';
    setError('');
    try {
      const updated = await adminGrantSubscription({
        userId: acc.id,
        planId,
        months: dur === 'lifetime' ? 6 : dur,
        isLifetime: dur === 'lifetime',
        grantedBy: `admin:${user?.email || 'manual'}`
      });
      setSubMap((prev) => ({ ...prev, [acc.id]: updated }));
      if (acc.id === user?.id) await refreshSubscription();
      showToast(`Đã cập nhật gói "${getPlanDisplayName(planId, settings)}" cho ${acc.fullName}.`);
    } catch (err: any) {
      setError(err?.message || 'Không thể cấp gói cho tài khoản này.');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setError('');
    try {
      await updateSettings(draftSettings);
      showToast('Đã lưu cấu hình ngân hàng VietQR và bảng giá gói học.');
    } catch (err: any) {
      setError(err?.message || 'Không thể lưu cấu hình.');
    } finally {
      setSavingSettings(false);
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1600);
  };

  const pendingCount = orders.filter((o) => o.status === 'pending').length;

  const filteredAccounts = accounts.filter((a) => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return true;
    return a.fullName.toLowerCase().includes(q) || a.email.toLowerCase().includes(q);
  });

  return (
    <div className="space-y-5">
      {/* Sub-tabs + Refresh */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 bg-[#EFE9DF] p-1 rounded-xl border border-[#1F1B16]/[0.06]">
          <button
            type="button"
            onClick={() => setTab('orders')}
            className={`px-3.5 py-2 rounded-lg text-[13px] font-medium inline-flex items-center gap-2 transition-colors ${
              tab === 'orders' ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card' : 'text-[#5E554A] hover:text-[#1F1B16]'
            }`}
          >
            <QrCode className="w-4 h-4" strokeWidth={1.5} />
            Đơn VietQR
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-[#DC2626] text-white text-[11px] font-mono">
                {pendingCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setTab('codes')}
            className={`px-3.5 py-2 rounded-lg text-[13px] font-medium inline-flex items-center gap-2 transition-colors ${
              tab === 'codes' ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card' : 'text-[#5E554A] hover:text-[#1F1B16]'
            }`}
          >
            <KeyRound className="w-4 h-4" strokeWidth={1.5} />
            Mã kích hoạt ({codes.length})
          </button>

          <button
            type="button"
            onClick={() => setTab('users')}
            className={`px-3.5 py-2 rounded-lg text-[13px] font-medium inline-flex items-center gap-2 transition-colors ${
              tab === 'users' ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card' : 'text-[#5E554A] hover:text-[#1F1B16]'
            }`}
          >
            <Users className="w-4 h-4" strokeWidth={1.5} />
            Cấp gói tài khoản ({accounts.length})
          </button>

          <button
            type="button"
            onClick={() => setTab('settings')}
            className={`px-3.5 py-2 rounded-lg text-[13px] font-medium inline-flex items-center gap-2 transition-colors ${
              tab === 'settings' ? 'bg-[#FDFBF7] text-[#1F1B16] shadow-card' : 'text-[#5E554A] hover:text-[#1F1B16]'
            }`}
          >
            <Settings2 className="w-4 h-4" strokeWidth={1.5} />
            Ngân hàng & Bảng giá
          </button>
        </div>

        <button
          type="button"
          onClick={() => void loadAll()}
          disabled={loading}
          className="h-9 px-3 rounded-lg bg-[#FDFBF7] hover:bg-[#EFE9DF] border border-[#1F1B16]/[0.12] text-[12px] font-medium text-[#1F1B16] inline-flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {toast && (
        <div className="rounded-xl bg-[#F0FDF4] border border-[#16A34A]/25 px-4 py-2.5 text-[13px] text-[#166534] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {error && (
        <div className="rounded-xl bg-[#FEF2F2] border border-[#DC2626]/25 px-4 py-2.5 text-[13px] text-[#991B1B] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* TAB 1: ORDERS */}
      {tab === 'orders' && (
        <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] shadow-card overflow-hidden">
          <div className="px-5 py-4 border-b border-[#1F1B16]/[0.08] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-medium text-[#1F1B16]">
                Danh sách đơn chuyển khoản VietQR
              </h3>
              <p className="text-[12px] text-[#5E554A] mt-0.5">
                Đối chiếu mã nội dung trên app ngân hàng rồi bấm Duyệt để mở khóa gói ngay. Hỗ trợ tự động qua Webhook SePay (<span className="font-mono">/api/sepay-webhook</span>).
              </p>
            </div>
          </div>

          {orders.length === 0 ? (
            <div className="p-10 text-center text-[13px] text-[#7B7266]">
              Chưa có đơn hàng VietQR nào.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="bg-[#F7F4EE] text-[12px] text-[#5E554A] border-b border-[#1F1B16]/[0.08]">
                  <tr>
                    <th className="py-3 px-4 font-medium">Mã đơn</th>
                    <th className="py-3 px-4 font-medium">Học viên</th>
                    <th className="py-3 px-4 font-medium">Gói đăng ký</th>
                    <th className="py-3 px-4 font-medium">Số tiền</th>
                    <th className="py-3 px-4 font-medium">Trạng thái</th>
                    <th className="py-3 px-4 font-medium text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1F1B16]/[0.06]">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#F7F4EE]/60">
                      <td className="py-3 px-4 font-mono font-semibold text-[#5B21B6]">
                        {ord.orderCode}
                        <div className="text-[11px] font-normal text-[#7B7266]">
                          {new Date(ord.createdAt).toLocaleString('vi-VN')}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#1F1B16]">{ord.userName || 'Học viên'}</div>
                        <div className="text-[12px] text-[#7B7266]">{ord.userEmail}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#1F1B16]">
                          {getPlanDisplayName(ord.planId, settings)}
                        </div>
                        <div className="text-[12px] text-[#7B7266]">{ord.months} tháng</div>
                      </td>
                      <td className="py-3 px-4 font-mono font-medium tabular-nums">
                        {formatVnd(ord.amountVnd)}
                      </td>
                      <td className="py-3 px-4">
                        {ord.status === 'paid' ? (
                          <span className="px-2 py-0.5 rounded bg-[#F0FDF4] text-[#166534] text-[12px] font-medium">
                            Đã kích hoạt
                          </span>
                        ) : ord.status === 'rejected' ? (
                          <span className="px-2 py-0.5 rounded bg-[#FEF2F2] text-[#991B1B] text-[12px] font-medium">
                            Đã từ chối
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded bg-[#FFFBEB] text-[#92400E] text-[12px] font-medium">
                            Chờ duyệt
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        {ord.status === 'pending' ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleApproveOrder(ord)}
                              className="h-8 px-3 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-[12px] font-medium inline-flex items-center gap-1"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Duyệt
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRejectOrder(ord)}
                              className="h-8 px-2.5 rounded-lg border border-[#DC2626]/25 text-[#991B1B] hover:bg-[#FEF2F2] text-[12px] font-medium inline-flex items-center gap-1"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Hủy
                            </button>
                          </div>
                        ) : (
                          <span className="text-[12px] text-[#7B7266]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: ACTIVATION CODES */}
      {tab === 'codes' && (
        <div className="space-y-5">
          <form
            onSubmit={handleCreateCode}
            className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 shadow-card space-y-4"
          >
            <h3 className="text-[15px] font-medium text-[#1F1B16]">
              Tạo mã kích hoạt (gửi Zalo/Email cho học viên hoặc Marketing)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[12px] text-[#5E554A] mb-1">Gói học</label>
                <select
                  value={newCodePlan}
                  onChange={(e) => {
                    const pid = e.target.value as PaidPlanId;
                    setNewCodePlan(pid);
                    const allowed = settings.plans[pid].allowedDurations;
                    if (!allowed.includes(newCodeMonths)) setNewCodeMonths(allowed[0]);
                  }}
                  className="w-full h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2.5 text-[13px]"
                >
                  {PAID_PLAN_ORDER.map((id) => (
                    <option key={id} value={id}>
                      {settings.plans[id].name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] text-[#5E554A] mb-1">Thời hạn</label>
                <select
                  value={newCodeLifetime ? 'lifetime' : String(newCodeMonths)}
                  onChange={(e) => {
                    if (e.target.value === 'lifetime') {
                      setNewCodeLifetime(true);
                    } else {
                      setNewCodeLifetime(false);
                      setNewCodeMonths(Number(e.target.value) as PlanDurationMonths);
                    }
                  }}
                  className="w-full h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2.5 text-[13px]"
                >
                  {settings.plans[newCodePlan].allowedDurations.map((m) => (
                    <option key={m} value={m}>
                      {m} tháng
                    </option>
                  ))}
                  <option value="lifetime">Không giới hạn (Nội bộ / VIP)</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] text-[#5E554A] mb-1">Số lượt dùng tối đa</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={newCodeMaxUses}
                  onChange={(e) => setNewCodeMaxUses(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2.5 text-[13px] font-mono"
                />
              </div>

              <div>
                <label className="block text-[12px] text-[#5E554A] mb-1">Mã tùy chọn (để trống = tự sinh)</label>
                <input
                  type="text"
                  value={newCodeCustom}
                  onChange={(e) => setNewCodeCustom(e.target.value.toUpperCase())}
                  placeholder="VD: IEC-VIP2026"
                  className="w-full h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2.5 text-[13px] font-mono"
                />
              </div>

              <div>
                <label className="block text-[12px] text-[#5E554A] mb-1">Ghi chú (tùy chọn)</label>
                <input
                  type="text"
                  value={newCodeNote}
                  onChange={(e) => setNewCodeNote(e.target.value)}
                  placeholder="VD: Lớp Pre-IELTS 3"
                  className="w-full h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2.5 text-[13px]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[13px] font-medium inline-flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Tạo mã kích hoạt
            </button>
          </form>

          <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] shadow-card overflow-hidden">
            {codes.length === 0 ? (
              <div className="p-8 text-center text-[13px] text-[#7B7266]">
                Chưa có mã kích hoạt nào.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="bg-[#F7F4EE] text-[12px] text-[#5E554A] border-b border-[#1F1B16]/[0.08]">
                    <tr>
                      <th className="py-3 px-4 font-medium">Mã kích hoạt</th>
                      <th className="py-3 px-4 font-medium">Gói & Thời hạn</th>
                      <th className="py-3 px-4 font-medium">Lượt dùng</th>
                      <th className="py-3 px-4 font-medium">Ghi chú</th>
                      <th className="py-3 px-4 font-medium text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1F1B16]/[0.06]">
                    {codes.map((c) => (
                      <tr key={c.id} className="hover:bg-[#F7F4EE]/60">
                        <td className="py-3 px-4 font-mono font-semibold text-[#5B21B6]">
                          <button
                            type="button"
                            onClick={() => copyCode(c.code)}
                            className="inline-flex items-center gap-1.5 hover:underline"
                          >
                            <span>{c.code}</span>
                            {copiedCode === c.code ? (
                              <Check className="w-3.5 h-3.5 text-[#15803D]" />
                            ) : (
                              <Copy className="w-3.5 h-3.5 text-[#7B7266]" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-4">
                          {getPlanDisplayName(c.planId, settings)} ·{' '}
                          <span className="font-mono text-[#5E554A]">
                            {c.isLifetime ? 'Vĩnh viễn' : `${c.months} tháng`}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-mono tabular-nums">
                          {c.usedCount}/{c.maxUses}
                        </td>
                        <td className="py-3 px-4 text-[#5E554A]">{c.note || '—'}</td>
                        <td className="py-3 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDeleteCode(c)}
                            className="p-1.5 rounded-lg text-[#7B7266] hover:text-[#DC2626] hover:bg-[#FEF2F2]"
                            title="Xóa mã"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: DIRECT USER GRANT (Center Students & Marketing Accounts) */}
      {tab === 'users' && (
        <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] shadow-card overflow-hidden">
          <div className="p-5 border-b border-[#1F1B16]/[0.08] flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-[15px] font-medium text-[#1F1B16]">
                Cấp quyền gói trực tiếp cho học viên trung tâm / tài khoản Marketing
              </h3>
              <p className="text-[12px] text-[#5E554A] mt-0.5">
                Mở miễn phí toàn bộ quyền làm bài cho học viên nội bộ hoặc cấp gói dùng thử mà không cần chuyển khoản.
              </p>
            </div>
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Tìm theo tên hoặc email..."
              className="h-9 w-full sm:w-64 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-3 text-[13px]"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="bg-[#F7F4EE] text-[12px] text-[#5E554A] border-b border-[#1F1B16]/[0.08]">
                <tr>
                  <th className="py-3 px-4 font-medium">Tài khoản</th>
                  <th className="py-3 px-4 font-medium">Gói hiện tại</th>
                  <th className="py-3 px-4 font-medium">Chọn gói cấp</th>
                  <th className="py-3 px-4 font-medium">Thời hạn</th>
                  <th className="py-3 px-4 font-medium text-right">Cập nhật</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1F1B16]/[0.06]">
                {filteredAccounts.map((acc) => {
                  const sub = subMap[acc.id];
                  const effPlan = getEffectivePlanId(sub, acc.role);
                  const chosenPlan = grantPlanByUser[acc.id] || (effPlan === 'free' ? 'combo_all' : effPlan);
                  const chosenDur = grantMonthsByUser[acc.id] || 'lifetime';

                  return (
                    <tr key={acc.id} className="hover:bg-[#F7F4EE]/60">
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#1F1B16]">{acc.fullName}</div>
                        <div className="text-[12px] text-[#7B7266]">{acc.email}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-[#1F1B16]">
                          {acc.role !== 'student'
                            ? `Toàn quyền (${acc.role})`
                            : getPlanDisplayName(effPlan, settings)}
                        </div>
                        {acc.role === 'student' && (
                          <div className="text-[11px] font-mono text-[#7B7266]">
                            {sub?.isLifetime
                              ? 'Không giới hạn'
                              : sub?.expiresAt
                                ? `Hết hạn: ${sub.expiresAt.slice(0, 10)}`
                                : sub?.freeFullTestUsed
                                  ? 'Đã dùng 1 Full Test miễn phí'
                                  : 'Còn 1 Full Test miễn phí'}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          disabled={acc.role !== 'student'}
                          value={chosenPlan}
                          onChange={(e) =>
                            setGrantPlanByUser((p) => ({
                              ...p,
                              [acc.id]: e.target.value as SubscriptionPlanId
                            }))
                          }
                          className="h-8 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2 text-[12px] disabled:opacity-40"
                        >
                          <option value="free">Dùng thử miễn phí (Thu hồi gói)</option>
                          {PAID_PLAN_ORDER.map((id) => (
                            <option key={id} value={id}>
                              {settings.plans[id].name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          disabled={acc.role !== 'student' || chosenPlan === 'free'}
                          value={String(chosenDur)}
                          onChange={(e) =>
                            setGrantMonthsByUser((p) => ({
                              ...p,
                              [acc.id]:
                                e.target.value === 'lifetime'
                                  ? 'lifetime'
                                  : (Number(e.target.value) as PlanDurationMonths)
                            }))
                          }
                          className="h-8 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2 text-[12px] disabled:opacity-40"
                        >
                          <option value="lifetime">Không giới hạn (Nội bộ)</option>
                          <option value="1">1 tháng</option>
                          <option value="3">3 tháng</option>
                          <option value="6">6 tháng</option>
                        </select>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          disabled={acc.role !== 'student'}
                          onClick={() => void handleGrantUser(acc)}
                          className="h-8 px-3 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[12px] font-medium disabled:opacity-35"
                        >
                          Cấp gói
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: BANK & PRICING SETTINGS */}
      {tab === 'settings' && (
        <form onSubmit={handleSaveSettings} className="space-y-5">
          {/* Bank Transfer Config */}
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 shadow-card space-y-4">
            <h3 className="text-[15px] font-medium text-[#1F1B16]">
              Thông tin Tài khoản Ngân hàng nhận thanh toán (VietQR)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="block text-[12px] text-[#5E554A] mb-1">Ngân hàng</label>
                <select
                  value={draftSettings.bank.bankId}
                  onChange={(e) => {
                    const b = VIETQR_BANKS.find((x) => x.code === e.target.value);
                    setDraftSettings((prev) => ({
                      ...prev,
                      bank: {
                        ...prev.bank,
                        bankId: e.target.value,
                        bankName: b?.name || e.target.value
                      }
                    }));
                  }}
                  className="w-full h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2.5 text-[13px]"
                >
                  {VIETQR_BANKS.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.code} — {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] text-[#5E554A] mb-1">Số tài khoản</label>
                <input
                  type="text"
                  value={draftSettings.bank.accountNumber}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      bank: { ...prev.bank, accountNumber: e.target.value.trim() }
                    }))
                  }
                  placeholder="VD: 0123456789"
                  className="w-full h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2.5 text-[13px] font-mono"
                />
              </div>

              <div>
                <label className="block text-[12px] text-[#5E554A] mb-1">Tên chủ tài khoản</label>
                <input
                  type="text"
                  value={draftSettings.bank.accountName}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      bank: { ...prev.bank, accountName: e.target.value.toUpperCase() }
                    }))
                  }
                  placeholder="VD: CONG TY TNHH IELTS IEC"
                  className="w-full h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2.5 text-[13px]"
                />
              </div>

              <div>
                <label className="block text-[12px] text-[#5E554A] mb-1">Tiền tố nội dung CK</label>
                <input
                  type="text"
                  value={draftSettings.bank.transferPrefix}
                  onChange={(e) =>
                    setDraftSettings((prev) => ({
                      ...prev,
                      bank: { ...prev.bank, transferPrefix: e.target.value.toUpperCase().slice(0, 6) }
                    }))
                  }
                  placeholder="IEC"
                  className="w-full h-9 rounded-lg bg-[#F7F4EE] border border-[#1F1B16]/[0.12] px-2.5 text-[13px] font-mono"
                />
              </div>
            </div>
          </div>

          {/* 5 Plans Pricing Config */}
          <div className="rounded-2xl bg-[#FDFBF7] border border-[#1F1B16]/[0.08] p-5 shadow-card space-y-4">
            <h3 className="text-[15px] font-medium text-[#1F1B16]">
              Cấu hình giá bán 5 gói Subscription (VNĐ)
            </h3>
            <div className="space-y-3">
              {PAID_PLAN_ORDER.map((pid) => {
                const plan = draftSettings.plans[pid];
                return (
                  <div
                    key={pid}
                    className="rounded-xl bg-[#F7F4EE] border border-[#1F1B16]/[0.08] p-4 grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                  >
                    <div className="md:col-span-5">
                      <div className="text-[14px] font-medium text-[#1F1B16]">{plan.name}</div>
                      <div className="text-[12px] text-[#7B7266]">{plan.tagline}</div>
                    </div>
                    <div className="md:col-span-7 grid grid-cols-3 gap-2.5">
                      {([1, 3, 6] as PlanDurationMonths[]).map((m) => {
                        const enabled = plan.allowedDurations.includes(m);
                        return (
                          <div key={m}>
                            <label className="block text-[11px] text-[#5E554A] mb-1">
                              Gói {m} tháng {!enabled && '(Không áp dụng)'}
                            </label>
                            <input
                              type="number"
                              disabled={!enabled}
                              step={1000}
                              value={enabled ? plan.prices[m] || 0 : ''}
                              onChange={(e) => {
                                const val = Math.max(0, Number(e.target.value) || 0);
                                setDraftSettings((prev) => ({
                                  ...prev,
                                  plans: {
                                    ...prev.plans,
                                    [pid]: {
                                      ...prev.plans[pid],
                                      prices: { ...prev.plans[pid].prices, [m]: val }
                                    }
                                  }
                                }));
                              }}
                              className="w-full h-9 rounded-lg bg-[#FDFBF7] border border-[#1F1B16]/[0.12] px-2.5 text-[13px] font-mono disabled:opacity-35"
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="h-10 px-5 rounded-lg bg-[#5B21B6] hover:bg-[#4C1D95] text-white text-[13px] font-medium inline-flex items-center gap-2 disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                {savingSettings ? 'Đang lưu...' : 'Lưu cấu hình Ngân hàng & Bảng giá'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};
