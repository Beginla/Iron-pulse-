import type { PlanCode, SubscriptionPlan } from '../types';
import { supabase } from './supabase';

export interface ConfigStatus {
  supabaseConfigured: boolean;
  razorpayConfigured: boolean;
  emailConfigured: boolean;
  mapsServerConfigured?: boolean;
  recaptchaConfigured?: boolean;
  razorpayKeyId: string | null;
  recaptchaSiteKey?: string | null;
  gaMeasurementId?: string | null;
  mode: 'test' | 'live' | 'unconfigured';
}

export interface CreateOrderResponse {
  orderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
  plan: SubscriptionPlan;
  receipt: string;
}

export interface ApiErrorPayload {
  error: string;
  requiredEnv?: string[];
}

export const AUTHORITATIVE_PLANS: SubscriptionPlan[] = [
  {
    code: 'owner_monthly',
    role: 'gym_owner',
    name: 'Gym Owner Pro',
    priceInr: 199,
    amountPaise: 19900,
    trialDays: 15,
    durationDays: 30,
    intervalLabel: '/ month after 15 days',
    badge: 'FOR GYM OWNERS',
    description: 'Start with 15 days free. Manage QR check-ins, revenue analytics, nutrition plans, and Razorpay billing at ₹199/month thereafter.',
    features: [
      '15-Day Free Trial Included',
      'Full Gym Owner Dashboard & CRM',
      'Live Desk QR Check-In & Attendance',
      'Member Billing & Automated Reminders',
      'Supabase RLS Data Isolation (Own Gym Only)',
      'Nutrition Plans & Supplement Storefront',
    ],
  },
  {
    code: 'member_15d',
    role: 'gym_member',
    name: 'Athlete Pass',
    priceInr: 199,
    amountPaise: 19900,
    trialDays: 15,
    durationDays: 30,
    intervalLabel: '/ month after 15 days',
    badge: 'FOR GYM MEMBERS',
    description: 'Start with 15 days free. Enjoy instant QR entry, diet guidance, and automated renewal alerts at ₹199/month thereafter.',
    features: [
      '15-Day Free Trial Included',
      'Verified Monthly Gym Membership Pass',
      'Instant Mobile QR Attendance Scanner',
      'Personal Macro & Meal Plan Access',
      '5-Day, 1-Day & Expiry Alerts (In-App + Email)',
      'Private Payment History & One-Tap Renewal',
    ],
  },
];

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (supabase) {
    const { data } = await supabase.auth.getSession();
    if (data.session?.access_token) {
      headers.Authorization = `Bearer ${data.session.access_token}`;
    }
  }
  return headers;
}

export async function fetchConfigStatus(): Promise<ConfigStatus> {
  try {
    const res = await fetch('/api/config/status');
    if (!res.ok) throw new Error('status unavailable');
    return (await res.json()) as ConfigStatus;
  } catch {
    return {
      supabaseConfigured: false,
      razorpayConfigured: false,
      emailConfigured: false,
      razorpayKeyId: null,
      mode: 'unconfigured',
    };
  }
}

export async function createRazorpayOrder(
  planCode: PlanCode,
  gymId?: string,
): Promise<{ ok: true; data: CreateOrderResponse } | { ok: false; error: string; requiredEnv?: string[] }> {
  try {
    const res = await fetch('/api/payments/create-order', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify({ planCode, gymId }),
    });
    const body = (await res.json().catch(() => ({}))) as CreateOrderResponse & ApiErrorPayload;
    if (!res.ok) {
      return {
        ok: false,
        error: body.error || 'Could not create payment order.',
        requiredEnv: body.requiredEnv,
      };
    }
    return { ok: true, data: body };
  } catch {
    return { ok: false, error: 'Network error while creating payment order. Please try again.' };
  }
}

export async function verifyRazorpayPayment(payload: {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
  planCode: PlanCode;
}): Promise<{ ok: true; membership: Record<string, unknown> } | { ok: false; error: string }> {
  try {
    const res = await fetch('/api/payments/verify', {
      method: 'POST',
      headers: await getAuthHeaders(),
      body: JSON.stringify(payload),
    });
    const body = (await res.json().catch(() => ({}))) as {
      membership?: Record<string, unknown>;
      error?: string;
    };
    if (!res.ok) {
      return { ok: false, error: body.error || 'Payment verification failed.' };
    }
    return { ok: true, membership: body.membership || {} };
  } catch {
    return { ok: false, error: 'Network error while verifying payment. Please refresh your pass status.' };
  }
}

export async function fetchAdminOverview(): Promise<
  | {
      ok: true;
      stats: {
        totalUsers: number;
        totalGyms: number;
        activeMemberships: number;
        expiredMemberships: number;
        verifiedRevenueInr: number;
        totalPayments: number;
      };
      auditLogs: {
        id: string;
        action: string;
        resource_type: string;
        actor_role: string | null;
        created_at: string;
        details?: Record<string, unknown>;
      }[];
      recentPayments: {
        id: string;
        plan_code: string;
        amount_paise: number;
        status: string;
        razorpay_order_id: string;
        created_at: string;
      }[];
    }
  | { ok: false; error: string; status: number }
> {
  try {
    const res = await fetch('/api/admin/overview', {
      headers: await getAuthHeaders(),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: body.error || 'Access denied.', status: res.status };
    }
    return { ok: true, ...body };
  } catch {
    return { ok: false, error: 'Network error contacting admin API.', status: 0 };
  }
}

export async function runNotificationScheduler(): Promise<
  { ok: true; notificationsCreated: number; expiredUpdated: number } | { ok: false; error: string }
> {
  try {
    const res = await fetch('/api/notifications/run-scheduler', {
      method: 'POST',
      headers: await getAuthHeaders(),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      return { ok: false, error: body.error || 'Could not run notification scheduler.' };
    }
    return { ok: true, ...body };
  } catch {
    return { ok: false, error: 'Network error triggering notification scheduler.' };
  }
}
