import {
  BankTransferConfig,
  NavSection,
  PaidPlanId,
  PlanDurationMonths,
  PlanPricingConfig,
  SubscriptionPlanId,
  SubscriptionSettings,
  UserRole,
  UserSubscription
} from '../types';

export const VIETQR_BANKS: { code: string; name: string }[] = [
  { code: 'MB', name: 'MB Bank (Quân Đội)' },
  { code: 'VCB', name: 'Vietcombank' },
  { code: 'TCB', name: 'Techcombank' },
  { code: 'ACB', name: 'ACB (Á Châu)' },
  { code: 'BIDV', name: 'BIDV' },
  { code: 'ICB', name: 'VietinBank' },
  { code: 'VPB', name: 'VPBank' },
  { code: 'TPB', name: 'TPBank' },
  { code: 'STB', name: 'Sacombank' },
  { code: 'VIB', name: 'VIB' },
  { code: 'MSB', name: 'MSB' },
  { code: 'SHB', name: 'SHB' }
];

export const DEFAULT_BANK_CONFIG: BankTransferConfig = {
  bankId: 'MB',
  bankName: 'MB Bank (Quân Đội)',
  accountNumber: '0000000000000',
  accountName: 'TRUNG TAM IELTS CO HOA IEC',
  transferPrefix: 'IEC'
};

export const PAID_PLAN_ORDER: PaidPlanId[] = [
  'combo_all',
  'four_skills',
  'video_study',
  'writing_only',
  'speaking_only'
];

export const DEFAULT_PLANS: Record<PaidPlanId, PlanPricingConfig> = {
  combo_all: {
    id: 'combo_all',
    name: 'Gói Combo Toàn diện',
    shortName: 'Combo',
    tagline: 'Học bài giảng video và luyện full 4 kĩ năng chuẩn CBT',
    badge: 'Tiết kiệm nhất',
    highlighted: true,
    allowedDurations: [3, 6],
    prices: {
      3: 999000,
      6: 1699000
    },
    features: [
      'Trọn bộ Reading, Listening, Writing AI, Speaking AI',
      'Không giới hạn đề Full Test 4 kĩ năng chuẩn thi thật',
      'Toàn bộ kho Video hướng dẫn chiến thuật của trung tâm',
      'Đầy đủ mục Ôn tập: Từ vựng, Paraphrase & Nghe chính tả',
      'Phân tích phát âm, trọng âm từng từ & lưu lịch sử tiến độ'
    ]
  },
  four_skills: {
    id: 'four_skills',
    name: 'Gói 4 Kĩ năng',
    shortName: '4 Kĩ năng',
    tagline: 'Luyện đề thực chiến L-R-W-S và chấm AI chuyên sâu',
    allowedDurations: [3, 6],
    prices: {
      3: 799000,
      6: 1399000
    },
    features: [
      'Không giới hạn kho đề Reading & Listening chuẩn CBT',
      'Chấm bài Writing Task 1 & 2 theo 4 tiêu chí IELTS',
      'Phòng thi Speaking xuyên suốt & phân tích phát âm từng từ',
      'Không giới hạn Full Test 4 kĩ năng có nghỉ giữa giờ',
      'Đầy đủ mục Ôn tập: Từ vựng, Paraphrase & Nghe chính tả'
    ]
  },
  video_study: {
    id: 'video_study',
    name: 'Gói Học Video',
    shortName: 'Học Video',
    tagline: 'Nắm vững phương pháp làm bài qua bài giảng & nền tảng ôn tập',
    allowedDurations: [3, 6],
    prices: {
      3: 299000,
      6: 499000
    },
    features: [
      'Mở khóa 100% kho Video hướng dẫn đủ 4 kĩ năng',
      'Đầy đủ mục Ôn tập: Từ vựng Flashcard 3D theo chủ đề',
      'Luyện viết lại câu Paraphrase chuẩn học thuật',
      'Luyện Nghe chính tả (Dictation) cải thiện phản xạ âm'
    ]
  },
  writing_only: {
    id: 'writing_only',
    name: 'Gói Riêng Writing',
    shortName: 'Writing AI',
    tagline: 'Tập trung nâng band Writing Task 1 & Task 2 với chấm chữa chi tiết',
    allowedDurations: [1, 3, 6],
    prices: {
      1: 199000,
      3: 499000,
      6: 899000
    },
    features: [
      'Toàn bộ kho đề Writing Task 1 (Biểu đồ, Map, Process...) & Task 2',
      'Chấm AI 4 tiêu chí (TA/TR, CC, LR, GRA) kèm sửa lỗi từng câu',
      'Kèm mục Ôn tập Từ vựng học thuật',
      'Kèm mục Ôn tập Paraphrase nâng diễn đạt viết'
    ]
  },
  speaking_only: {
    id: 'speaking_only',
    name: 'Gói Riêng Speaking',
    shortName: 'Speaking AI',
    tagline: 'Luyện phản xạ nói xuyên suốt & sửa phát âm, trọng âm từng từ',
    allowedDurations: [1, 3, 6],
    prices: {
      1: 249000,
      3: 599000,
      6: 999000
    },
    features: [
      'Toàn bộ bộ đề Speaking Part 1, Part 2, Part 3 & Full 3 Parts',
      'Chế độ thi thử xuyên suốt tự đọc đề, đếm giờ & ghi âm',
      'Phân tích phát âm, IPA và trọng âm chi tiết từng từ',
      'Kèm mục Ôn tập Từ vựng học thuật theo chủ đề'
    ]
  }
};

export const DEFAULT_SUBSCRIPTION_SETTINGS: SubscriptionSettings = {
  bank: DEFAULT_BANK_CONFIG,
  plans: DEFAULT_PLANS
};

export function createDefaultUserSubscription(userId: string): UserSubscription {
  return {
    userId,
    planId: 'free',
    expiresAt: null,
    isLifetime: false,
    freeFullTestUsed: false
  };
}

export function getEffectivePlanId(
  subscription: UserSubscription | null | undefined,
  role?: UserRole
): SubscriptionPlanId {
  if (role === 'admin' || role === 'teacher') return 'combo_all';
  if (!subscription || subscription.planId === 'free') return 'free';
  if (subscription.isLifetime) return subscription.planId;
  if (!subscription.expiresAt) return subscription.planId;
  const exp = new Date(subscription.expiresAt).getTime();
  if (Number.isNaN(exp) || exp < Date.now()) return 'free';
  return subscription.planId;
}

export function isPlanActive(
  subscription: UserSubscription | null | undefined,
  role?: UserRole
): boolean {
  return getEffectivePlanId(subscription, role) !== 'free';
}

export function getPlanDisplayName(
  planId: SubscriptionPlanId,
  settings: SubscriptionSettings = DEFAULT_SUBSCRIPTION_SETTINGS
): string {
  if (planId === 'free') return 'Dùng thử miễn phí';
  return settings.plans[planId]?.name || DEFAULT_PLANS[planId]?.name || planId;
}

export function formatVnd(amount: number): string {
  return `${Math.round(amount).toLocaleString('vi-VN')}đ`;
}

export function buildVietQrUrl(
  bank: BankTransferConfig,
  amountVnd: number,
  orderCode: string
): string {
  const bankId = encodeURIComponent((bank.bankId || 'MB').trim());
  const acc = encodeURIComponent((bank.accountNumber || '').replace(/\s+/g, ''));
  const params = new URLSearchParams({
    amount: String(Math.max(0, Math.round(amountVnd))),
    addInfo: orderCode,
    accountName: (bank.accountName || '').trim()
  });
  return `https://img.vietqr.io/image/${bankId}-${acc}-compact2.png?${params.toString()}`;
}

export interface FeatureAccessResult {
  allowed: boolean;
  reason?: string;
  recommendedPlans?: PaidPlanId[];
  isFreeTrialAvailable?: boolean;
}

/**
 * Exact feature gating matrix:
 * - Free Trial: 1 Free Full Test + 1 Free Preview Video (index 0) + Dashboard
 * - video_study: All Videos + Vocabulary + Paraphrase + Dictation
 * - writing_only: Writing + Vocabulary + Paraphrase (+ 1st preview video)
 * - speaking_only: Speaking + Vocabulary (+ 1st preview video)
 * - four_skills: Reading + Listening + Writing + Speaking + Full Test + Vocabulary + Paraphrase + Dictation (+ 1st preview video)
 * - combo_all: Everything
 */
export function checkSectionAccess(
  section: NavSection,
  subscription: UserSubscription | null | undefined,
  role?: UserRole
): FeatureAccessResult {
  if (role === 'admin' || role === 'teacher') return { allowed: true };
  if (section === 'dashboard' || section === 'admin' || section === 'teacher') {
    return { allowed: true };
  }

  const plan = getEffectivePlanId(subscription, role);
  const freeFullTestAvailable = !subscription?.freeFullTestUsed;

  if (plan === 'combo_all') return { allowed: true };

  // Videos page itself is always open so student can watch the 1st free preview video;
  // individual video lock is enforced by checkVideoAccess()
  if (section === 'videos') {
    return { allowed: true };
  }

  // Full Test page is open if user has 4 skills OR still has their 1 free trial Full Test
  if (section === 'fulltest') {
    if (plan === 'four_skills') return { allowed: true };
    if (freeFullTestAvailable) {
      return { allowed: true, isFreeTrialAvailable: true };
    }
    return {
      allowed: false,
      reason: 'Bạn đã hoàn thành 1 bài Full Test miễn phí. Hãy nâng cấp Gói 4 Kĩ năng hoặc Combo để làm không giới hạn.',
      recommendedPlans: ['four_skills', 'combo_all']
    };
  }

  if (section === 'reading' || section === 'listening') {
    if (plan === 'four_skills') return { allowed: true };
    return {
      allowed: false,
      reason:
        section === 'reading'
          ? 'Kho đề Reading chuẩn CBT dành cho Gói 4 Kĩ năng và Gói Combo.'
          : 'Kho đề Listening chuẩn CBT dành cho Gói 4 Kĩ năng và Gói Combo.',
      recommendedPlans: ['four_skills', 'combo_all'],
      isFreeTrialAvailable: freeFullTestAvailable
    };
  }

  if (section === 'writing') {
    if (plan === 'four_skills' || plan === 'writing_only') return { allowed: true };
    return {
      allowed: false,
      reason: 'Kho đề Writing & chấm AI dành cho Gói Riêng Writing, Gói 4 Kĩ năng hoặc Combo.',
      recommendedPlans: ['writing_only', 'four_skills', 'combo_all'],
      isFreeTrialAvailable: freeFullTestAvailable
    };
  }

  if (section === 'speaking') {
    if (plan === 'four_skills' || plan === 'speaking_only') return { allowed: true };
    return {
      allowed: false,
      reason: 'Phòng thi Speaking xuyên suốt & phân tích phát âm dành cho Gói Riêng Speaking, Gói 4 Kĩ năng hoặc Combo.',
      recommendedPlans: ['speaking_only', 'four_skills', 'combo_all'],
      isFreeTrialAvailable: freeFullTestAvailable
    };
  }

  if (section === 'vocabulary' || section === 'review') {
    if (
      plan === 'video_study' ||
      plan === 'writing_only' ||
      plan === 'speaking_only' ||
      plan === 'four_skills'
    ) {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: 'Ôn tập Từ vựng học thuật được mở khóa ở tất cả các gói học trả phí.',
      recommendedPlans: ['video_study', 'four_skills', 'combo_all'],
      isFreeTrialAvailable: freeFullTestAvailable
    };
  }

  if (section === 'paraphrase') {
    if (plan === 'video_study' || plan === 'writing_only' || plan === 'four_skills') {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: 'Ôn tập Paraphrase dành cho Gói Học Video, Gói Riêng Writing, Gói 4 Kĩ năng và Combo.',
      recommendedPlans: ['writing_only', 'video_study', 'four_skills', 'combo_all'],
      isFreeTrialAvailable: freeFullTestAvailable
    };
  }

  if (section === 'dictation') {
    if (plan === 'video_study' || plan === 'four_skills') {
      return { allowed: true };
    }
    return {
      allowed: false,
      reason: 'Ôn tập Nghe chính tả (Dictation) dành cho Gói Học Video, Gói 4 Kĩ năng và Combo.',
      recommendedPlans: ['video_study', 'four_skills', 'combo_all'],
      isFreeTrialAvailable: freeFullTestAvailable
    };
  }

  return { allowed: false, recommendedPlans: ['combo_all'] };
}

export function canWatchVideoLesson(
  videoIndexInAllLessons: number,
  subscription: UserSubscription | null | undefined,
  role?: UserRole
): boolean {
  if (role === 'admin' || role === 'teacher') return true;
  const plan = getEffectivePlanId(subscription, role);
  if (plan === 'combo_all' || plan === 'video_study') return true;
  // Every user (including Free Trial & non-video plans) gets 1 free preview video
  return videoIndexInAllLessons === 0;
}

export function getPlanPrice(
  plan: PlanPricingConfig,
  months: PlanDurationMonths
): number {
  const exact = plan.prices[months];
  if (typeof exact === 'number' && exact > 0) return exact;
  const fallbackDuration = plan.allowedDurations[0];
  return plan.prices[fallbackDuration] || 0;
}
