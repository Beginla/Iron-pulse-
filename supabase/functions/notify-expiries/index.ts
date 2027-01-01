// Supabase Edge Function: notify-expiries
// Schedule via Supabase Cron (pg_cron) daily, e.g. `0 3 * * *` (08:30 IST).
// Sends deduplicated in-app + optional email alerts for 5d left, 1d left, and expired memberships.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY') ?? '';
const EMAIL_FROM = Deno.env.get('EMAIL_FROM') ?? 'MAX FITNESS <notifications@maxfitness.app>';
const SCHEDULER_CRON_SECRET = Deno.env.get('SCHEDULER_CRON_SECRET') ?? '';

function safeEqual(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

async function sendEmail(to: string, subject: string, html: string) {
  if (!RESEND_API_KEY || !to) return false;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from: EMAIL_FROM, to, subject, html }),
    signal: AbortSignal.timeout(10000),
  });
  return res.ok;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response(JSON.stringify({ error: 'Method not allowed' }), { status: 405 });
  }

  if (!SCHEDULER_CRON_SECRET) {
    return new Response(
      JSON.stringify({ error: 'SCHEDULER_CRON_SECRET is not configured for this Edge Function' }),
      { status: 503 },
    );
  }

  const headerSecret = req.headers.get('x-scheduler-secret') ?? '';
  const authHeader = req.headers.get('authorization') ?? '';
  const bearerSecret = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  if (!safeEqual(headerSecret, SCHEDULER_CRON_SECRET) && !safeEqual(bearerSecret, SCHEDULER_CRON_SECRET)) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
    return new Response(
      JSON.stringify({ error: 'Supabase credentials missing in Edge Function env' }),
      { status: 503 },
    );
  }

  const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

  // 1. Auto-expire overdue memberships
  await supabase.rpc('expire_overdue_memberships');

  const now = Date.now();
  const { data: memberships, error } = await supabase
    .from('memberships')
    .select('id, user_id, gym_id, plan_code, status, expires_at, profiles(email, full_name)')
    .in('status', ['active', 'expiring', 'expired'])
    .not('expires_at', 'is', null);

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  let created = 0;
  for (const m of memberships ?? []) {
    const expiresMs = new Date(m.expires_at).getTime();
    const daysLeft = Math.ceil((expiresMs - now) / (1000 * 60 * 60 * 24));

    let type: string | null = null;
    let title = '';
    let body = '';

    if (daysLeft <= 0) {
      type = 'membership_expired';
      title = 'Your MAX FITNESS membership has expired';
      body = `Renew your ${m.plan_code === 'owner_monthly' ? 'Gym Owner Pro (₹199/mo)' : 'Athlete Pass (₹199/mo)'} to restore full access.`;
    } else if (daysLeft === 1) {
      type = 'expiry_reminder_1d';
      title = '1 day left on your MAX FITNESS membership';
      body = 'Your plan expires tomorrow. Renew now via Razorpay to avoid interruption.';
    } else if (daysLeft <= 5 && daysLeft > 1) {
      type = 'expiry_reminder_5d';
      title = `${daysLeft} days left on your MAX FITNESS membership`;
      body = 'Renew early via Razorpay to keep your membership streak uninterrupted.';
    }

    if (!type) continue;
    const dedupeKey = `${m.id}:${type}:${m.expires_at.slice(0, 10)}`;

    const { error: insertErr } = await supabase.from('notifications').insert({
      user_id: m.user_id,
      gym_id: m.gym_id,
      membership_id: m.id,
      type,
      title,
      body,
      channels: ['in_app', 'email'],
      dedupe_key: dedupeKey,
    });

    if (!insertErr) {
      created += 1;
      const profile = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
      if (profile?.email) {
        const sent = await sendEmail(
          profile.email,
          title,
          `<p>Hi ${escapeHtml(String(profile.full_name || 'Athlete'))},</p><p>${escapeHtml(body)}</p>`,
        );
        if (sent) {
          await supabase
            .from('notifications')
            .update({ email_sent_at: new Date().toISOString() })
            .eq('dedupe_key', dedupeKey);
        }
      }
    }
  }

  return new Response(JSON.stringify({ ok: true, notificationsCreated: created }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
