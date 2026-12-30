import { supabase } from './supabase';
import {
  ActivationCode,
  PaidPlanId,
  PaymentOrder,
  PlanDurationMonths,
  SubscriptionPlanId,
  SubscriptionSettings,
  UserSubscription
} from '../types';
import {
  DEFAULT_SUBSCRIPTION_SETTINGS,
  createDefaultUserSubscription
} from '../utils/subscriptionConfig';

const LOCAL_SETTINGS_KEY = 'ielts_iec_subscription_settings_v1';
const LOCAL_SUBS_KEY = 'ielts_iec_user_subscriptions_v1';
const LOCAL_ORDERS_KEY = 'ielts_iec_payment_orders_v1';
const LOCAL_CODES_KEY = 'ielts_iec_activation_codes_v1';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T;
  } catch {
    // ignore
  }
  return fallback;
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore
  }
}

function mergeSettings(raw: Partial<SubscriptionSettings> | null | undefined): SubscriptionSettings {
  if (!raw) return DEFAULT_SUBSCRIPTION_SETTINGS;
  return {
    bank: { ...DEFAULT_SUBSCRIPTION_SETTINGS.bank, ...(raw.bank || {}) },
    plans: {
      combo_all: { ...DEFAULT_SUBSCRIPTION_SETTINGS.plans.combo_all, ...(raw.plans?.combo_all || {}) },
      four_skills: { ...DEFAULT_SUBSCRIPTION_SETTINGS.plans.four_skills, ...(raw.plans?.four_skills || {}) },
      video_study: { ...DEFAULT_SUBSCRIPTION_SETTINGS.plans.video_study, ...(raw.plans?.video_study || {}) },
      writing_only: { ...DEFAULT_SUBSCRIPTION_SETTINGS.plans.writing_only, ...(raw.plans?.writing_only || {}) },
      speaking_only: { ...DEFAULT_SUBSCRIPTION_SETTINGS.plans.speaking_only, ...(raw.plans?.speaking_only || {}) }
    }
  };
}

export function generateOrderCode(prefix = 'IEC'): string {
  const cleanPrefix = (prefix || 'IEC').replace(/[^A-Za-z0-9]/g, '').toUpperCase().slice(0, 6) || 'IEC';
  const num = Math.floor(100000 + Math.random() * 900000);
  return `${cleanPrefix}${num}`;
}

export function generateActivationCodeString(planId: PaidPlanId, months: PlanDurationMonths, isLifetime?: boolean): string {
  const shortMap: Record<PaidPlanId, string> = {
    combo_all: 'COMBO',
    four_skills: '4KN',
    video_study: 'VIDEO',
    writing_only: 'WRIT',
    speaking_only: 'SPEAK'
  };
  const suffix = isLifetime ? 'VIP' : `${months}M`;
  const rand = Math.random().toString(36).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 5).padEnd(5, 'X');
  return `IEC-${shortMap[planId]}${suffix}-${rand}`;
}

// ==================== SETTINGS ====================

export async function fetchSubscriptionSettings(): Promise<SubscriptionSettings> {
  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('subscription_settings')
        .select('settings')
        .eq('id', 'default')
        .maybeSingle();
      if (!error && data?.settings) {
        const merged = mergeSettings(data.settings as Partial<SubscriptionSettings>);
        writeJson(LOCAL_SETTINGS_KEY, merged);
        return merged;
      }
    } catch {
      // fall through to local cache
    }
  }
  return mergeSettings(readJson<Partial<SubscriptionSettings> | null>(LOCAL_SETTINGS_KEY, null));
}

export async function saveSubscriptionSettings(
  settings: SubscriptionSettings,
  adminUserId?: string
): Promise<void> {
  writeJson(LOCAL_SETTINGS_KEY, settings);
  if (supabase) {
    const { error } = await supabase.from('subscription_settings').upsert({
      id: 'default',
      settings,
      updated_at: new Date().toISOString(),
      updated_by: adminUserId || null
    });
    if (error) {
      throw new Error(`Không thể lưu cấu hình gói lên Supabase: ${error.message}`);
    }
  }
}

// ==================== USER SUBSCRIPTION ====================

export async function fetchUserSubscription(userId: string): Promise<UserSubscription> {
  if (!userId) return createDefaultUserSubscription('guest');

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('user_subscriptions')
        .select('*')
        .eq('user_id', userId)
        .maybeSingle();
      if (!error && data) {
        return {
          userId: data.user_id,
          planId: (data.plan_id || 'free') as SubscriptionPlanId,
          expiresAt: data.expires_at,
          isLifetime: Boolean(data.is_lifetime),
          freeFullTestUsed: Boolean(data.free_full_test_used),
          grantedBy: data.granted_by || undefined,
          updatedAt: data.updated_at || undefined
        };
      }
    } catch {
      // fallback to local
    }
  }

  const allLocal = readJson<Record<string, UserSubscription>>(LOCAL_SUBS_KEY, {});
  return allLocal[userId] || createDefaultUserSubscription(userId);
}

export async function markUserFreeFullTestUsed(userId: string): Promise<UserSubscription> {
  const current = await fetchUserSubscription(userId);
  const next: UserSubscription = {
    ...current,
    freeFullTestUsed: true,
    updatedAt: new Date().toISOString()
  };

  const allLocal = readJson<Record<string, UserSubscription>>(LOCAL_SUBS_KEY, {});
  allLocal[userId] = next;
  writeJson(LOCAL_SUBS_KEY, allLocal);

  if (supabase) {
    const { error } = await supabase.from('user_subscriptions').upsert({
      user_id: userId,
      plan_id: next.planId,
      expires_at: next.expiresAt || null,
      is_lifetime: Boolean(next.isLifetime),
      free_full_test_used: true,
      updated_at: next.updatedAt
    });
    if (error) {
      console.warn('Could not persist free_full_test_used to Supabase:', error.message);
    }
  }

  return next;
}

export async function fetchAllUserSubscriptions(): Promise<Record<string, UserSubscription>> {
  if (supabase) {
    try {
      const { data, error } = await supabase.from('user_subscriptions').select('*');
      if (!error && Array.isArray(data)) {
        const map: Record<string, UserSubscription> = {};
        data.forEach((row: any) => {
          map[row.user_id] = {
            userId: row.user_id,
            planId: (row.plan_id || 'free') as SubscriptionPlanId,
            expiresAt: row.expires_at,
            isLifetime: Boolean(row.is_lifetime),
            freeFullTestUsed: Boolean(row.free_full_test_used),
            grantedBy: row.granted_by || undefined,
            updatedAt: row.updated_at || undefined
          };
        });
        return map;
      }
    } catch {
      // fallback
    }
  }
  return readJson<Record<string, UserSubscription>>(LOCAL_SUBS_KEY, {});
}

export async function adminGrantSubscription(params: {
  userId: string;
  planId: SubscriptionPlanId;
  months?: PlanDurationMonths;
  isLifetime?: boolean;
  grantedBy?: string;
}): Promise<UserSubscription> {
  const current = await fetchUserSubscription(params.userId);
  let expiresAt: string | null = null;
  const isLifetime = Boolean(params.isLifetime && params.planId !== 'free');

  if (params.planId !== 'free' && !isLifetime) {
    const addDays = (params.months || 3) * 30;
    const baseMs =
      current.planId === params.planId && current.expiresAt && new Date(current.expiresAt).getTime() > Date.now()
        ? new Date(current.expiresAt).getTime()
        : Date.now();
    expiresAt = new Date(baseMs + addDays * 24 * 60 * 60 * 1000).toISOString();
  }

  const next: UserSubscription = {
    userId: params.userId,
    planId: params.planId,
    expiresAt,
    isLifetime,
    freeFullTestUsed: current.freeFullTestUsed,
    grantedBy: params.grantedBy || 'admin',
    updatedAt: new Date().toISOString()
  };

  const allLocal = readJson<Record<string, UserSubscription>>(LOCAL_SUBS_KEY, {});
  allLocal[params.userId] = next;
  writeJson(LOCAL_SUBS_KEY, allLocal);

  if (supabase) {
    const { error } = await supabase.from('user_subscriptions').upsert({
      user_id: next.userId,
      plan_id: next.planId,
      expires_at: next.expiresAt,
      is_lifetime: next.isLifetime,
      free_full_test_used: next.freeFullTestUsed,
      granted_by: next.grantedBy,
      updated_at: next.updatedAt
    });
    if (error) {
      throw new Error(`Không thể cấp gói trên Supabase: ${error.message}`);
    }
  }

  return next;
}

// ==================== PAYMENT ORDERS ====================

export async function createPaymentOrder(params: {
  orderCode: string;
  userId: string;
  userEmail: string;
  userName: string;
  planId: PaidPlanId;
  months: PlanDurationMonths;
  amountVnd: number;
  note?: string;
}): Promise<PaymentOrder> {
  const order: PaymentOrder = {
    id: `ord-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    orderCode: params.orderCode,
    userId: params.userId,
    userEmail: params.userEmail,
    userName: params.userName,
    planId: params.planId,
    months: params.months,
    amountVnd: params.amountVnd,
    status: 'pending',
    note: params.note,
    createdAt: new Date().toISOString(),
    paidAt: null
  };

  if (supabase) {
    const { data, error } = await supabase
      .from('payment_orders')
      .insert({
        order_code: order.orderCode,
        user_id: order.userId,
        user_email: order.userEmail,
        user_name: order.userName,
        plan_id: order.planId,
        months: order.months,
        amount_vnd: order.amountVnd,
        status: 'pending',
        note: order.note || null
      })
      .select('*')
      .single();
    if (error) {
      throw new Error(`Không thể tạo đơn hàng trên Supabase: ${error.message}`);
    }
    return {
      id: data.id,
      orderCode: data.order_code,
      userId: data.user_id,
      userEmail: data.user_email,
      userName: data.user_name,
      planId: data.plan_id,
      months: data.months,
      amountVnd: data.amount_vnd,
      status: data.status,
      note: data.note || undefined,
      createdAt: data.created_at,
      paidAt: data.paid_at
    };
  }

  const list = readJson<PaymentOrder[]>(LOCAL_ORDERS_KEY, []);
  writeJson(LOCAL_ORDERS_KEY, [order, ...list]);
  return order;
}

export async function fetchAllPaymentOrders(): Promise<PaymentOrder[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('payment_orders')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      return data.map((row: any) => ({
        id: row.id,
        orderCode: row.order_code,
        userId: row.user_id,
        userEmail: row.user_email || '',
        userName: row.user_name || '',
        planId: row.plan_id as PaidPlanId,
        months: row.months as PlanDurationMonths,
        amountVnd: Number(row.amount_vnd) || 0,
        status: row.status,
        note: row.note || undefined,
        createdAt: row.created_at,
        paidAt: row.paid_at
      }));
    }
  }
  return readJson<PaymentOrder[]>(LOCAL_ORDERS_KEY, []);
}

export async function approvePaymentOrder(order: PaymentOrder, adminLabel = 'admin'): Promise<void> {
  await adminGrantSubscription({
    userId: order.userId,
    planId: order.planId,
    months: order.months,
    isLifetime: false,
    grantedBy: `order:${order.orderCode}:${adminLabel}`
  });

  const paidAt = new Date().toISOString();
  if (supabase) {
    const { error } = await supabase
      .from('payment_orders')
      .update({ status: 'paid', paid_at: paidAt })
      .eq('id', order.id);
    if (error) throw new Error(`Không thể cập nhật đơn hàng: ${error.message}`);
    return;
  }

  const list = readJson<PaymentOrder[]>(LOCAL_ORDERS_KEY, []);
  writeJson(
    LOCAL_ORDERS_KEY,
    list.map((o) => (o.id === order.id ? { ...o, status: 'paid', paidAt } : o))
  );
}

export async function rejectPaymentOrder(orderId: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase
      .from('payment_orders')
      .update({ status: 'rejected' })
      .eq('id', orderId);
    if (error) throw new Error(`Không thể cập nhật đơn hàng: ${error.message}`);
    return;
  }
  const list = readJson<PaymentOrder[]>(LOCAL_ORDERS_KEY, []);
  writeJson(
    LOCAL_ORDERS_KEY,
    list.map((o) => (o.id === orderId ? { ...o, status: 'rejected' } : o))
  );
}

// ==================== ACTIVATION CODES ====================

export async function fetchActivationCodes(): Promise<ActivationCode[]> {
  if (supabase) {
    const { data, error } = await supabase
      .from('activation_codes')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      return data.map((row: any) => ({
        id: row.id,
        code: row.code,
        planId: row.plan_id as PaidPlanId,
        months: row.months as PlanDurationMonths,
        isLifetime: Boolean(row.is_lifetime),
        maxUses: Number(row.max_uses) || 1,
        usedCount: Number(row.used_count) || 0,
        note: row.note || undefined,
        createdAt: row.created_at
      }));
    }
  }
  return readJson<ActivationCode[]>(LOCAL_CODES_KEY, []);
}

export async function createActivationCode(params: {
  code?: string;
  planId: PaidPlanId;
  months: PlanDurationMonths;
  isLifetime?: boolean;
  maxUses?: number;
  note?: string;
  createdBy?: string;
}): Promise<ActivationCode> {
  const finalCode = (
    params.code?.trim() ||
    generateActivationCodeString(params.planId, params.months, params.isLifetime)
  ).toUpperCase();

  const item: ActivationCode = {
    id: `code-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    code: finalCode,
    planId: params.planId,
    months: params.months,
    isLifetime: Boolean(params.isLifetime),
    maxUses: Math.max(1, params.maxUses || 1),
    usedCount: 0,
    note: params.note?.trim() || undefined,
    createdAt: new Date().toISOString()
  };

  if (supabase) {
    const { data, error } = await supabase
      .from('activation_codes')
      .insert({
        code: item.code,
        plan_id: item.planId,
        months: item.months,
        is_lifetime: item.isLifetime,
        max_uses: item.maxUses,
        note: item.note || null,
        created_by: params.createdBy || null
      })
      .select('*')
      .single();
    if (error) {
      throw new Error(`Không thể tạo mã kích hoạt: ${error.message}`);
    }
    return {
      id: data.id,
      code: data.code,
      planId: data.plan_id,
      months: data.months,
      isLifetime: Boolean(data.is_lifetime),
      maxUses: Number(data.max_uses),
      usedCount: Number(data.used_count),
      note: data.note || undefined,
      createdAt: data.created_at
    };
  }

  const list = readJson<ActivationCode[]>(LOCAL_CODES_KEY, []);
  writeJson(LOCAL_CODES_KEY, [item, ...list]);
  return item;
}

export async function deleteActivationCode(id: string): Promise<void> {
  if (supabase) {
    const { error } = await supabase.from('activation_codes').delete().eq('id', id);
    if (error) throw new Error(`Không thể xóa mã kích hoạt: ${error.message}`);
    return;
  }
  const list = readJson<ActivationCode[]>(LOCAL_CODES_KEY, []);
  writeJson(
    LOCAL_CODES_KEY,
    list.filter((c) => c.id !== id)
  );
}

export async function redeemActivationCode(
  userId: string,
  rawCode: string
): Promise<{ ok: boolean; error?: string; planId?: PaidPlanId }> {
  const cleanCode = rawCode.trim().toUpperCase();
  if (!cleanCode) return { ok: false, error: 'Vui lòng nhập mã kích hoạt.' };

  if (supabase) {
    const { data, error } = await supabase.rpc('redeem_activation_code', { p_code: cleanCode });
    if (error) {
      return {
        ok: false,
        error: `Lỗi kích hoạt mã: ${error.message}. Hãy đảm bảo đã chạy file supabase/migration_subscriptions.sql.`
      };
    }
    const result = data as { ok?: boolean; error?: string; planId?: PaidPlanId } | null;
    if (!result?.ok) {
      return { ok: false, error: result?.error || 'Mã kích hoạt không hợp lệ.' };
    }
    return { ok: true, planId: result.planId };
  }

  // Local Mode redemption
  const list = readJson<ActivationCode[]>(LOCAL_CODES_KEY, []);
  const target = list.find((c) => c.code.toUpperCase() === cleanCode);
  if (!target) return { ok: false, error: 'Mã kích hoạt không tồn tại.' };
  if (target.usedCount >= target.maxUses) {
    return { ok: false, error: 'Mã kích hoạt này đã hết lượt sử dụng.' };
  }

  await adminGrantSubscription({
    userId,
    planId: target.planId,
    months: target.months,
    isLifetime: target.isLifetime,
    grantedBy: `code:${target.code}`
  });

  writeJson(
    LOCAL_CODES_KEY,
    list.map((c) => (c.id === target.id ? { ...c, usedCount: c.usedCount + 1 } : c))
  );
  return { ok: true, planId: target.planId };
}
