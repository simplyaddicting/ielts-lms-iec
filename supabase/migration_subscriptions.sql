-- ============================================================================
-- IELTS Cô Hòa (IEC) — Subscriptions, VietQR Orders & Activation Codes
-- Chạy toàn bộ file này trong Supabase SQL Editor (1 lần duy nhất).
-- ============================================================================

-- 1. Cài đặt bảng giá gói học & thông tin ngân hàng VietQR (1 dòng duy nhất id = 'default')
CREATE TABLE IF NOT EXISTS public.subscription_settings (
  id text PRIMARY KEY DEFAULT 'default',
  settings jsonb NOT NULL,
  updated_at timestamptz DEFAULT now(),
  updated_by uuid REFERENCES auth.users(id)
);

-- 2. Gói học hiện tại của từng học viên
CREATE TABLE IF NOT EXISTS public.user_subscriptions (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  plan_id text NOT NULL DEFAULT 'free'
    CHECK (plan_id IN ('free', 'video_study', 'writing_only', 'speaking_only', 'four_skills', 'combo_all')),
  expires_at timestamptz,
  is_lifetime boolean NOT NULL DEFAULT false,
  free_full_test_used boolean NOT NULL DEFAULT false,
  granted_by text,
  updated_at timestamptz DEFAULT now()
);

-- 3. Đơn hàng chuyển khoản VietQR
CREATE TABLE IF NOT EXISTS public.payment_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_email text NOT NULL DEFAULT '',
  user_name text NOT NULL DEFAULT '',
  plan_id text NOT NULL
    CHECK (plan_id IN ('video_study', 'writing_only', 'speaking_only', 'four_skills', 'combo_all')),
  months integer NOT NULL CHECK (months IN (1, 3, 6)),
  amount_vnd integer NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'rejected')),
  note text,
  created_at timestamptz DEFAULT now(),
  paid_at timestamptz
);

-- 4. Mã kích hoạt (Activation Codes / Voucher) trung tâm tạo để gửi học viên
CREATE TABLE IF NOT EXISTS public.activation_codes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  plan_id text NOT NULL
    CHECK (plan_id IN ('video_study', 'writing_only', 'speaking_only', 'four_skills', 'combo_all')),
  months integer NOT NULL DEFAULT 3 CHECK (months IN (1, 3, 6)),
  is_lifetime boolean NOT NULL DEFAULT false,
  max_uses integer NOT NULL DEFAULT 1 CHECK (max_uses >= 1),
  used_count integer NOT NULL DEFAULT 0,
  note text,
  created_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

-- Helper role check (an toàn kể cả khi migration_teacher.sql chưa chạy)
CREATE OR REPLACE FUNCTION public.get_my_role()
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT COALESCE((SELECT role FROM public.profiles WHERE id = auth.uid()), 'student');
$$;

-- Bật RLS
ALTER TABLE public.subscription_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activation_codes ENABLE ROW LEVEL SECURITY;

-- Policies: subscription_settings (ai cũng đọc được bảng giá/QR, chỉ admin sửa)
DROP POLICY IF EXISTS "Anyone can read subscription settings" ON public.subscription_settings;
CREATE POLICY "Anyone can read subscription settings"
  ON public.subscription_settings FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Admin can write subscription settings" ON public.subscription_settings;
CREATE POLICY "Admin can write subscription settings"
  ON public.subscription_settings FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- Policies: user_subscriptions
DROP POLICY IF EXISTS "Users can view own subscription" ON public.user_subscriptions;
CREATE POLICY "Users can view own subscription"
  ON public.user_subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.get_my_role() IN ('admin', 'teacher'));

DROP POLICY IF EXISTS "Users can mark own free trial used" ON public.user_subscriptions;
CREATE POLICY "Users can mark own free trial used"
  ON public.user_subscriptions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND plan_id = 'free');

DROP POLICY IF EXISTS "Users can update own free trial flag" ON public.user_subscriptions;
CREATE POLICY "Users can update own free trial flag"
  ON public.user_subscriptions FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND (
      public.get_my_role() = 'admin'
      OR plan_id = (SELECT us.plan_id FROM public.user_subscriptions us WHERE us.user_id = auth.uid())
    )
  );

DROP POLICY IF EXISTS "Admin can manage all subscriptions" ON public.user_subscriptions;
CREATE POLICY "Admin can manage all subscriptions"
  ON public.user_subscriptions FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- Policies: payment_orders
DROP POLICY IF EXISTS "Users can read own orders" ON public.payment_orders;
CREATE POLICY "Users can read own orders"
  ON public.payment_orders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id OR public.get_my_role() = 'admin');

DROP POLICY IF EXISTS "Users can create own pending orders" ON public.payment_orders;
CREATE POLICY "Users can create own pending orders"
  ON public.payment_orders FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

DROP POLICY IF EXISTS "Admin can update orders" ON public.payment_orders;
CREATE POLICY "Admin can update orders"
  ON public.payment_orders FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- Policies: activation_codes (chỉ admin xem/tạo/xóa; học viên nhập mã qua RPC bên dưới)
DROP POLICY IF EXISTS "Admin can manage activation codes" ON public.activation_codes;
CREATE POLICY "Admin can manage activation codes"
  ON public.activation_codes FOR ALL
  TO authenticated
  USING (public.get_my_role() = 'admin')
  WITH CHECK (public.get_my_role() = 'admin');

-- 5. RPC an toàn cho học viên tự nhập mã kích hoạt (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.redeem_activation_code(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_clean text := upper(trim(coalesce(p_code, '')));
  v_rec public.activation_codes%ROWTYPE;
  v_existing public.user_subscriptions%ROWTYPE;
  v_base_time timestamptz;
  v_new_expiry timestamptz;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Vui lòng đăng nhập trước khi nhập mã kích hoạt.');
  END IF;

  SELECT * INTO v_rec
  FROM public.activation_codes
  WHERE upper(code) = v_clean
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Mã kích hoạt không tồn tại. Vui lòng kiểm tra lại.');
  END IF;

  IF v_rec.used_count >= v_rec.max_uses THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Mã kích hoạt này đã hết lượt sử dụng.');
  END IF;

  SELECT * INTO v_existing FROM public.user_subscriptions WHERE user_id = v_uid;

  IF v_rec.is_lifetime THEN
    v_new_expiry := NULL;
  ELSE
    IF v_existing.plan_id = v_rec.plan_id AND v_existing.expires_at IS NOT NULL AND v_existing.expires_at > now() THEN
      v_base_time := v_existing.expires_at;
    ELSE
      v_base_time := now();
    END IF;
    v_new_expiry := v_base_time + make_interval(days => v_rec.months * 30);
  END IF;

  INSERT INTO public.user_subscriptions (user_id, plan_id, expires_at, is_lifetime, free_full_test_used, granted_by, updated_at)
  VALUES (
    v_uid,
    v_rec.plan_id,
    v_new_expiry,
    v_rec.is_lifetime,
    COALESCE(v_existing.free_full_test_used, false),
    'code:' || v_rec.code,
    now()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    plan_id = EXCLUDED.plan_id,
    expires_at = EXCLUDED.expires_at,
    is_lifetime = EXCLUDED.is_lifetime,
    granted_by = EXCLUDED.granted_by,
    updated_at = now();

  UPDATE public.activation_codes
  SET used_count = used_count + 1
  WHERE id = v_rec.id;

  RETURN jsonb_build_object(
    'ok', true,
    'planId', v_rec.plan_id,
    'expiresAt', v_new_expiry,
    'isLifetime', v_rec.is_lifetime
  );
END;
$$;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.subscription_settings TO anon, authenticated;
GRANT ALL ON public.subscription_settings, public.user_subscriptions, public.payment_orders, public.activation_codes TO authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_activation_code(text) TO authenticated;

NOTIFY pgrst, 'reload schema';
