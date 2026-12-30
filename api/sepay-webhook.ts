import { createClient } from '@supabase/supabase-js';

interface VercelReq {
  method?: string;
  headers?: Record<string, string | string[] | undefined>;
  body?: any;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (data: any) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

/**
 * SePay VietQR Auto-Activation Webhook
 * Configure on SePay dashboard:
 *   Webhook URL: https://ielts-iec.vercel.app/api/sepay-webhook
 *   Auth type: API Key (Header: Authorization: Apikey <SEPAY_WEBHOOK_SECRET>)
 *
 * Required Vercel Environment Variables:
 *   SEPAY_WEBHOOK_SECRET
 *   VITE_SUPABASE_URL (or SUPABASE_URL)
 *   SUPABASE_SERVICE_ROLE_KEY
 */
export default async function handler(req: VercelReq, res: VercelRes) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Allow', 'POST, OPTIONS');
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const webhookSecret = process.env.SEPAY_WEBHOOK_SECRET;
  const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceKey) {
    return res.status(503).json({
      error: 'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY on Vercel.'
    });
  }

  if (webhookSecret) {
    const authHeader = String(req.headers?.authorization || req.headers?.Authorization || '');
    const expectedA = `Apikey ${webhookSecret}`;
    const expectedB = `Bearer ${webhookSecret}`;
    if (authHeader !== expectedA && authHeader !== expectedB) {
      return res.status(401).json({ error: 'Unauthorized webhook request' });
    }
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};

    // Only process incoming money transfers
    if (body.transferType && body.transferType !== 'in') {
      return res.status(200).json({ ok: true, ignored: 'not incoming transfer' });
    }

    const transferAmount = Number(body.transferAmount || 0);
    const contentText = `${body.content || ''} ${body.description || ''} ${body.code || ''}`.toUpperCase();

    // Extract order code like IEC123456
    const match = contentText.match(/\b([A-Z]{2,6}\d{5,8})\b/);
    if (!match) {
      return res.status(200).json({ ok: true, ignored: 'no order code found' });
    }
    const orderCode = match[1];

    const adminClient = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false }
    });

    const { data: order, error: orderErr } = await adminClient
      .from('payment_orders')
      .select('*')
      .eq('order_code', orderCode)
      .maybeSingle();

    if (orderErr || !order) {
      return res.status(200).json({ ok: true, ignored: `order ${orderCode} not found` });
    }

    if (order.status === 'paid') {
      return res.status(200).json({ ok: true, alreadyPaid: true });
    }

    if (transferAmount < Number(order.amount_vnd || 0)) {
      return res.status(200).json({
        ok: false,
        ignored: `amount mismatch: got ${transferAmount}, expected ${order.amount_vnd}`
      });
    }

    // Fetch existing subscription so renewing extends expiry cleanly
    const { data: existingSub } = await adminClient
      .from('user_subscriptions')
      .select('*')
      .eq('user_id', order.user_id)
      .maybeSingle();

    const addDays = Number(order.months || 3) * 30;
    const baseMs =
      existingSub?.plan_id === order.plan_id &&
      existingSub?.expires_at &&
      new Date(existingSub.expires_at).getTime() > Date.now()
        ? new Date(existingSub.expires_at).getTime()
        : Date.now();
    const newExpiresAt = new Date(baseMs + addDays * 24 * 60 * 60 * 1000).toISOString();

    await adminClient.from('user_subscriptions').upsert({
      user_id: order.user_id,
      plan_id: order.plan_id,
      expires_at: newExpiresAt,
      is_lifetime: false,
      free_full_test_used: Boolean(existingSub?.free_full_test_used),
      granted_by: `sepay:${orderCode}`,
      updated_at: new Date().toISOString()
    });

    await adminClient
      .from('payment_orders')
      .update({ status: 'paid', paid_at: new Date().toISOString() })
      .eq('id', order.id);

    return res.status(200).json({ ok: true, activated: orderCode, planId: order.plan_id });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Internal webhook error' });
  }
}
