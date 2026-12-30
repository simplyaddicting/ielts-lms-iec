import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  PaidPlanId,
  SubscriptionPlanId,
  SubscriptionSettings,
  UserSubscription
} from '../types';
import { useAuth } from './AuthContext';
import {
  DEFAULT_SUBSCRIPTION_SETTINGS,
  createDefaultUserSubscription,
  getEffectivePlanId
} from '../utils/subscriptionConfig';
import {
  fetchSubscriptionSettings,
  fetchUserSubscription,
  markUserFreeFullTestUsed,
  redeemActivationCode,
  saveSubscriptionSettings
} from '../lib/subscriptionService';

interface SubscriptionContextValue {
  settings: SubscriptionSettings;
  subscription: UserSubscription;
  effectivePlanId: SubscriptionPlanId;
  loading: boolean;
  refreshSubscription: () => Promise<void>;
  markFreeTrialUsed: () => Promise<void>;
  redeemCode: (code: string) => Promise<{ ok: boolean; error?: string; planId?: PaidPlanId }>;
  updateSettings: (next: SubscriptionSettings) => Promise<void>;
}

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

export const SubscriptionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user } = useAuth();
  const [settings, setSettings] = useState<SubscriptionSettings>(DEFAULT_SUBSCRIPTION_SETTINGS);
  const [subscription, setSubscription] = useState<UserSubscription>(() =>
    createDefaultUserSubscription(user?.id || 'guest')
  );
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [loadedSettings, loadedSub] = await Promise.all([
        fetchSubscriptionSettings(),
        user?.id ? fetchUserSubscription(user.id) : Promise.resolve(createDefaultUserSubscription('guest'))
      ]);
      setSettings(loadedSettings);
      setSubscription(loadedSub);
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const markFreeTrialUsed = useCallback(async () => {
    if (!user?.id) return;
    const updated = await markUserFreeFullTestUsed(user.id);
    setSubscription(updated);
  }, [user?.id]);

  const redeemCode = useCallback(
    async (code: string) => {
      if (!user?.id) {
        return { ok: false, error: 'Vui lòng đăng nhập tài khoản trước khi nhập mã kích hoạt.' };
      }
      const res = await redeemActivationCode(user.id, code);
      if (res.ok) {
        const refreshed = await fetchUserSubscription(user.id);
        setSubscription(refreshed);
      }
      return res;
    },
    [user?.id]
  );

  const updateSettings = useCallback(
    async (next: SubscriptionSettings) => {
      await saveSubscriptionSettings(next, user?.id);
      setSettings(next);
    },
    [user?.id]
  );

  const effectivePlanId = getEffectivePlanId(subscription, user?.role);

  return (
    <SubscriptionContext.Provider
      value={{
        settings,
        subscription,
        effectivePlanId,
        loading,
        refreshSubscription: loadAll,
        markFreeTrialUsed,
        redeemCode,
        updateSettings
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
};

export const useSubscription = () => {
  const ctx = useContext(SubscriptionContext);
  if (!ctx) throw new Error('useSubscription must be used inside SubscriptionProvider');
  return ctx;
};
