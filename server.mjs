import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import { rateLimit } from 'express-rate-limit';
import { createClient } from '@supabase/supabase-js';
import { z } from 'zod';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DIST_DIR = fs.existsSync(path.resolve(__dirname, 'dist'))
  ? path.resolve(__dirname, 'dist')
  : path.resolve(__dirname, '..', 'dist');
const INDEX_FILE = path.join(DIST_DIR, 'index.html');
const PORT = Number(process.env.PORT) || 8080;

// Server-side secrets (NEVER exposed to frontend)
const SUPABASE_URL = process.env.SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const RAZORPAY_WEBHOOK_SECRET = process.env.RAZORPAY_WEBHOOK_SECRET || '';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const EMAIL_FROM = process.env.EMAIL_FROM || 'MAX FITNESS <notifications@maxfitness.app>';
const SCHEDULER_CRON_SECRET = process.env.SCHEDULER_CRON_SECRET || '';
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY || '';
const RECAPTCHA_SECRET_KEY = process.env.RECAPTCHA_SECRET_KEY || '';
const RECAPTCHA_MIN_SCORE = Math.min(Math.max(Number(process.env.RECAPTCHA_MIN_SCORE) || 0.5, 0), 1);
const PUBLIC_RECAPTCHA_SITE_KEY = process.env.VITE_RECAPTCHA_SITE_KEY || '';
const PUBLIC_GA_MEASUREMENT_ID = process.env.VITE_GA_MEASUREMENT_ID || '';

const supabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY);
const razorpayConfigured = Boolean(RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET);
const emailConfigured = Boolean(RESEND_API_KEY);
const mapsServerConfigured = Boolean(GOOGLE_MAPS_API_KEY);
const recaptchaConfigured = Boolean(RECAPTCHA_SECRET_KEY);

const supabaseAdmin = supabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  : null;

// Authoritative server-side pricing — client can NEVER override amounts.
const PLANS = {
  owner_monthly: {
    code: 'owner_monthly',
    role: 'gym_owner',
    name: 'Gym Owner Pro',
    priceInr: 199,
    amountPaise: 19900,
    trialDays: 15,
    durationDays: 30,
    intervalLabel: '/ month after 15 days',
  },
  member_15d: {
    code: 'member_15d',
    role: 'gym_member',
    name: 'Athlete Pass',
    priceInr: 199,
    amountPaise: 19900,
    trialDays: 15,
    durationDays: 30,
    intervalLabel: '/ month after 15 days',
  },
};

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

// Security headers
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(), geolocation=(self)');
  next();
});

// Rate limiters
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 240,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please try again later.' },
});

const mapsLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many map/places lookups. Please wait a moment and try again.' },
});

const contactLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many inquiries sent from this IP. Please try again later.' },
});

const paymentLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many payment requests. Please wait a few minutes.' },
});

const webhookLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
});

// Timing-safe signature check helper
function safeHexEqual(expected, received) {
  if (typeof expected !== 'string' || typeof received !== 'string') return false;
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(received, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

// Audit log writer (never throws to avoid breaking request lifecycle)
async function writeAuditLog({ actorId = null, actorRole = null, action, resourceType, resourceId = null, ip = null, details = {} }) {
  if (!supabaseAdmin) return;
  try {
    await supabaseAdmin.from('audit_logs').insert({
      actor_id: actorId,
      actor_role: actorRole,
      action,
      resource_type: resourceType,
      resource_id: resourceId,
      ip_address: ip,
      details,
    });
  } catch (err) {
    console.error('[audit_log_error]', err instanceof Error ? err.message : String(err));
  }
}

// Email notification sender via Resend
async function sendEmail(to, subject, html) {
  if (!emailConfigured || !to) return false;
  try {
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
  } catch {
    return false;
  }
}

// Escape HTML special chars before interpolating into email templates
function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Deduplicated notification helper
async function createNotification({ userId, gymId = null, membershipId = null, type, title, body, dedupeKey, email = null }) {
  if (!supabaseAdmin) return false;
  try {
    const { error } = await supabaseAdmin.from('notifications').insert({
      user_id: userId,
      gym_id: gymId,
      membership_id: membershipId,
      type,
      title,
      body,
      channels: ['in_app', 'email'],
      dedupe_key: dedupeKey,
    });
    if (error) return false; // duplicate dedupe_key or constraint
    if (email) {
      const sent = await sendEmail(
        email,
        title,
        `<div style="font-family:sans-serif;background:#050706;color:#f2f7f3;padding:24px;border-radius:12px;">
          <h2 style="color:#A3E635;margin-top:0;">MAX FITNESS</h2>
          <h3>${escapeHtml(title)}</h3>
          <p>${escapeHtml(body)}</p>
        </div>`,
      );
      if (sent) {
        await supabaseAdmin
          .from('notifications')
          .update({ email_sent_at: new Date().toISOString() })
          .eq('dedupe_key', dedupeKey);
      }
    }
    return true;
  } catch {
    return false;
  }
}

// Auth middleware verifying Supabase JWT and resolving authoritative role from profiles table
async function requireAuth(req, res, next) {
  if (!supabaseAdmin) {
    return res.status(503).json({
      error: 'Supabase authentication backend is not configured yet.',
      requiredEnv: ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'],
    });
  }

  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) {
    return res.status(401).json({ error: 'Authentication required. Please sign in.' });
  }

  try {
    const { data, error } = await supabaseAdmin.auth.getUser(token);
    if (error || !data?.user) {
      return res.status(401).json({ error: 'Invalid or expired session token.' });
    }
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('id, email, full_name, role, active_gym_id')
      .eq('id', data.user.id)
      .maybeSingle();

    req.authUser = {
      id: data.user.id,
      email: profile?.email || data.user.email || '',
      fullName: profile?.full_name || '',
      role: profile?.role || 'gym_member',
      activeGymId: profile?.active_gym_id || null,
    };
    return next();
  } catch {
    return res.status(401).json({ error: 'Could not verify authentication session.' });
  }
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.authUser || !allowedRoles.includes(req.authUser.role)) {
      void writeAuditLog({
        actorId: req.authUser?.id || null,
        actorRole: req.authUser?.role || null,
        action: 'unauthorized_access_attempt',
        resourceType: 'endpoint',
        resourceId: req.originalUrl,
        ip: req.ip,
      });
      return res.status(403).json({ error: 'Forbidden: insufficient role permissions.' });
    }
    return next();
  };
}

// ------------------------------------------------------------------
// Webhook MUST use raw body BEFORE express.json() for HMAC verification
// ------------------------------------------------------------------
app.post(
  '/api/payments/webhook',
  webhookLimiter,
  express.raw({ type: 'application/json', limit: '512kb' }),
  async (req, res) => {
    if (!RAZORPAY_WEBHOOK_SECRET || !supabaseAdmin) {
      return res.status(503).json({
        error: 'Razorpay webhook handler is not fully configured.',
        requiredEnv: ['RAZORPAY_WEBHOOK_SECRET', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'],
      });
    }

    const rawBody = req.body instanceof Buffer ? req.body.toString('utf8') : '';
    const receivedSig = req.headers['x-razorpay-signature'];
    const eventId = String(req.headers['x-razorpay-event-id'] || '');

    if (!rawBody || typeof receivedSig !== 'string' || !eventId) {
      return res.status(400).json({ error: 'Missing webhook payload, signature, or event ID.' });
    }

    const expectedSig = crypto
      .createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex');

    if (!safeHexEqual(expectedSig, receivedSig)) {
      await writeAuditLog({
        action: 'razorpay_webhook_invalid_signature',
        resourceType: 'webhook',
        resourceId: eventId,
        ip: req.ip,
      });
      return res.status(400).json({ error: 'Invalid webhook signature.' });
    }

    let payload;
    try {
      payload = JSON.parse(rawBody);
    } catch {
      return res.status(400).json({ error: 'Malformed webhook JSON.' });
    }

    // Duplicate webhook protection via unique event_id
    const { error: dedupeErr } = await supabaseAdmin.from('webhook_events').insert({
      provider: 'razorpay',
      event_id: eventId,
      event_type: payload.event || 'unknown',
      payload,
    });
    if (dedupeErr) {
      return res.status(200).json({ ok: true, duplicate: true });
    }

    try {
      const eventType = payload.event;
      const paymentEntity = payload?.payload?.payment?.entity;

      if (eventType === 'payment.captured' && paymentEntity?.order_id) {
        await activateMembershipFromPayment({
          orderId: paymentEntity.order_id,
          paymentId: paymentEntity.id,
          amountPaise: typeof paymentEntity.amount === 'number' ? paymentEntity.amount : null,
          currency: typeof paymentEntity.currency === 'string' ? paymentEntity.currency : null,
          source: 'webhook',
          ip: req.ip,
        });
      } else if (eventType === 'payment.failed' && paymentEntity?.order_id) {
        const { data: payRow } = await supabaseAdmin
          .from('payments')
          .update({
            status: 'failed',
            razorpay_payment_id: paymentEntity.id || null,
            failure_reason: paymentEntity.error_description || 'Payment failed',
          })
          .eq('razorpay_order_id', paymentEntity.order_id)
          .neq('status', 'verified')
          .select('id, user_id, gym_id, membership_id, profiles(email)')
          .maybeSingle();

        if (payRow) {
          const prof = Array.isArray(payRow.profiles) ? payRow.profiles[0] : payRow.profiles;
          await createNotification({
            userId: payRow.user_id,
            gymId: payRow.gym_id,
            membershipId: payRow.membership_id,
            type: 'payment_failed',
            title: 'Payment failed — action required',
            body: paymentEntity.error_description || 'Your Razorpay transaction could not be completed. Please retry.',
            dedupeKey: `payment_failed:${paymentEntity.order_id}:${paymentEntity.id || 'err'}`,
            email: prof?.email || null,
          });
          await writeAuditLog({
            actorId: payRow.user_id,
            action: 'payment_failed',
            resourceType: 'payment',
            resourceId: payRow.id,
            ip: req.ip,
            details: { orderId: paymentEntity.order_id, reason: paymentEntity.error_description },
          });
        }
      }

      return res.status(200).json({ ok: true });
    } catch (err) {
      await supabaseAdmin
        .from('webhook_events')
        .delete()
        .eq('provider', 'razorpay')
        .eq('event_id', eventId);
      console.error('[webhook_processing_error]', err instanceof Error ? err.message : String(err));
      return res.status(500).json({ error: 'Webhook processing failed; please retry.' });
    }
  },
);

// JSON parser for remaining routes
app.use(express.json({ limit: '256kb' }));
app.use('/api', apiLimiter);

// Shared idempotent activation helper (used by both /verify and webhook)
async function activateMembershipFromPayment({
  orderId,
  paymentId,
  amountPaise = null,
  currency = null,
  source,
  ip,
}) {
  if (!supabaseAdmin) return null;

  const { data: payRow } = await supabaseAdmin
    .from('payments')
    .select('id, user_id, gym_id, membership_id, plan_code, amount_paise, currency, status, profiles(email, full_name)')
    .eq('razorpay_order_id', orderId)
    .maybeSingle();

  if (!payRow) return null;

  if (amountPaise !== null && amountPaise !== payRow.amount_paise) {
    await writeAuditLog({
      actorId: payRow.user_id,
      action: 'payment_amount_mismatch',
      resourceType: 'payment',
      resourceId: payRow.id,
      ip,
      details: { expected: payRow.amount_paise, received: amountPaise, source },
    });
    return null;
  }
  if (currency !== null && currency.toUpperCase() !== String(payRow.currency || 'INR').toUpperCase()) {
    await writeAuditLog({
      actorId: payRow.user_id,
      action: 'payment_currency_mismatch',
      resourceType: 'payment',
      resourceId: payRow.id,
      ip,
      details: { expected: payRow.currency || 'INR', received: currency, source },
    });
    return null;
  }

  const plan = PLANS[payRow.plan_code];
  if (!plan) return null;

  const alreadyVerified = payRow.status === 'verified';
  const now = new Date();

  let flippedToVerified = false;
  if (!alreadyVerified) {
    const { data: flipped } = await supabaseAdmin
      .from('payments')
      .update({
        razorpay_payment_id: paymentId,
        razorpay_signature_verified: true,
        status: 'verified',
        verified_at: now.toISOString(),
      })
      .eq('id', payRow.id)
      .neq('status', 'verified')
      .select('id')
      .maybeSingle();
    flippedToVerified = Boolean(flipped);
  }

  // Compute start & expiry (stacking renewal if currently active)
  const { data: existingMem } = await supabaseAdmin
    .from('memberships')
    .select('id, status, expires_at')
    .eq('id', payRow.membership_id)
    .maybeSingle();

  if (!flippedToVerified) {
    return existingMem;
  }

  const isRenewal = Boolean(existingMem && (existingMem.status === 'active' || existingMem.status === 'expiring' || existingMem.status === 'expired'));
  let baseDate = now;
  if (existingMem?.expires_at && new Date(existingMem.expires_at).getTime() > now.getTime()) {
    baseDate = new Date(existingMem.expires_at);
  }
  const expiresAt = new Date(baseDate.getTime() + plan.durationDays * 24 * 60 * 60 * 1000);

  let updatedMembership = existingMem;
  if (existingMem) {
    const { data: updated } = await supabaseAdmin
      .from('memberships')
      .update({
        status: 'active',
        ...(existingMem.status === 'pending_payment' ? { started_at: now.toISOString() } : {}),
        expires_at: expiresAt.toISOString(),
        last_payment_id: payRow.id,
      })
      .eq('id', existingMem.id)
      .select('*')
      .single();
    updatedMembership = updated;
  }

  const prof = Array.isArray(payRow.profiles) ? payRow.profiles[0] : payRow.profiles;
  await createNotification({
    userId: payRow.user_id,
    gymId: payRow.gym_id,
    membershipId: payRow.membership_id,
    type: isRenewal ? 'membership_renewed' : 'membership_purchased',
    title: isRenewal ? 'Membership renewed successfully' : 'Membership purchase verified',
    body: `Your ${plan.name} (₹${plan.priceInr}) payment is verified and active until ${expiresAt.toISOString().slice(0, 10)}.`,
    dedupeKey: `${payRow.id}:${isRenewal ? 'renewed' : 'purchased'}`,
    email: prof?.email || null,
  });
  await createNotification({
    userId: payRow.user_id,
    gymId: payRow.gym_id,
    membershipId: payRow.membership_id,
    type: 'membership_activated',
    title: 'Access activated — welcome to MAX FITNESS',
    body: `${plan.name} is now live for ${plan.durationDays} days.`,
    dedupeKey: `${payRow.id}:activated`,
    email: null,
  });
  await writeAuditLog({
    actorId: payRow.user_id,
    action: isRenewal ? 'membership_renewed' : 'membership_activated',
    resourceType: 'membership',
    resourceId: payRow.membership_id,
    ip,
    details: { orderId, paymentId, source, amountPaise: payRow.amount_paise },
  });

  return updatedMembership;
}

// ------------------------------------------------------------------
// Public Status & Authoritative Plans
// ------------------------------------------------------------------
app.get('/healthz', (req, res) => {
  res.json({
    status: 'ok',
    supabaseConfigured,
    razorpayConfigured,
    emailConfigured,
    mapsServerConfigured,
    recaptchaConfigured,
  });
});

app.get('/api/config/status', (req, res) => {
  const mode = !razorpayConfigured
    ? 'unconfigured'
    : RAZORPAY_KEY_ID.startsWith('rzp_live_')
      ? 'live'
      : 'test';
  res.json({
    supabaseConfigured,
    razorpayConfigured,
    emailConfigured,
    mapsServerConfigured,
    recaptchaConfigured,
    // Public identifiers only — secret keys are NEVER returned.
    razorpayKeyId: razorpayConfigured ? RAZORPAY_KEY_ID : null,
    recaptchaSiteKey: PUBLIC_RECAPTCHA_SITE_KEY || null,
    gaMeasurementId: PUBLIC_GA_MEASUREMENT_ID || null,
    mode,
  });
});

app.get('/api/plans', (req, res) => {
  res.json({ plans: Object.values(PLANS) });
});

// ------------------------------------------------------------------
// Google Maps Platform Server-Side Proxy (Places API New & Routes API)
// Keeps GOOGLE_MAPS_API_KEY strictly server-side with minimal field masks
// and bounded 5-minute TTL cache to avoid unnecessary API cost.
// ------------------------------------------------------------------
const PLACE_ID_RE = /^[A-Za-z0-9_-]{1,256}$/;
const TRAVEL_MODES = new Set(['DRIVE', 'WALK', 'BICYCLE', 'TRANSIT', 'TWO_WHEELER']);
const MODE_ALIAS = { DRIVING: 'DRIVE', WALKING: 'WALK', BICYCLING: 'BICYCLE' };
const PLACES_FIELD_MASK =
  'places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.regularOpeningHours.openNow,places.regularOpeningHours.weekdayDescriptions,places.googleMapsUri,places.primaryTypeDisplayName';
const PLACE_DETAIL_FIELD_MASK =
  'id,displayName,formattedAddress,location,rating,userRatingCount,regularOpeningHours.openNow,regularOpeningHours.weekdayDescriptions,nationalPhoneNumber,websiteUri,googleMapsUri';
const ROUTE_FIELD_MASK = 'routes.distanceMeters,routes.duration,routes.polyline.encodedPolyline';

const mapsCache = new Map();
const MAPS_CACHE_TTL_MS = 5 * 60 * 1000;
const MAPS_CACHE_MAX = 100;

function getMapsCache(key) {
  const entry = mapsCache.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    mapsCache.delete(key);
    return null;
  }
  return entry.data;
}

function setMapsCache(key, data) {
  if (mapsCache.size >= MAPS_CACHE_MAX) {
    const oldestKey = mapsCache.keys().next().value;
    if (oldestKey) mapsCache.delete(oldestKey);
  }
  mapsCache.set(key, { data, expiresAt: Date.now() + MAPS_CACHE_TTL_MS });
}

function toLatLng(c) {
  const latitude = Number(c?.latitude ?? c?.lat);
  const longitude = Number(c?.longitude ?? c?.lng);
  return Number.isFinite(latitude) && Math.abs(latitude) <= 90 && Number.isFinite(longitude) && Math.abs(longitude) <= 180
    ? { latitude, longitude }
    : null;
}

function toWaypoint(w) {
  if (typeof w === 'string' && w.trim() && w.trim().length <= 300) {
    return { address: w.trim() };
  }
  const placeId = typeof w?.placeId === 'string' ? w.placeId.replace(/^places\//, '') : '';
  if (PLACE_ID_RE.test(placeId)) {
    return { placeId };
  }
  const latLng = toLatLng(w);
  return latLng ? { location: { latLng } } : null;
}

async function forwardMaps(res, { url, fieldMask, body, cacheKey = null }) {
  if (!mapsServerConfigured) {
    return res.status(503).json({
      error: 'Google Maps server key is not configured yet on this deployment.',
      requiredEnv: ['GOOGLE_MAPS_API_KEY'],
    });
  }
  if (cacheKey) {
    const cached = getMapsCache(cacheKey);
    if (cached) return res.status(200).json({ ...cached, cached: true });
  }
  try {
    const resp = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: {
        'X-Goog-Api-Key': GOOGLE_MAPS_API_KEY,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(fieldMask ? { 'X-Goog-FieldMask': fieldMask } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(10000),
    });
    const data = await resp.json().catch(() => ({}));
    if (!resp.ok) {
      const msg = data?.error?.message || 'Google Maps API request failed.';
      return res.status(resp.status).json({ error: msg });
    }
    if (cacheKey) setMapsCache(cacheKey, data);
    return res.status(200).json(data);
  } catch {
    return res.status(502).json({ error: 'Unable to reach Google Maps Platform.' });
  }
}

app.post('/api/places/nearby', mapsLimiter, (req, res) => {
  const center = toLatLng(req.body?.center);
  if (!center) {
    return res.status(400).json({ error: 'Valid center coordinates ({ lat, lng }) are required.' });
  }
  const radius = Math.min(Math.max(Number(req.body?.radiusMeters) || 8000, 500), 50000);
  const roundedLat = center.latitude.toFixed(3);
  const roundedLng = center.longitude.toFixed(3);
  const cacheKey = `nearby:${roundedLat},${roundedLng}:${Math.round(radius)}`;
  return forwardMaps(res, {
    url: 'https://places.googleapis.com/v1/places:searchNearby',
    fieldMask: PLACES_FIELD_MASK,
    cacheKey,
    body: {
      includedTypes: ['gym', 'fitness_center'],
      maxResultCount: 12,
      rankPreference: 'POPULARITY',
      locationRestriction: {
        circle: { center, radius },
      },
    },
  });
});

app.post('/api/places/search', mapsLimiter, (req, res) => {
  const rawQuery = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
  if (!rawQuery || rawQuery.length > 160) {
    return res.status(400).json({ error: 'Search query (1–160 characters) is required.' });
  }
  const textQuery = /gym|fitness|studio|crossfit|workout/i.test(rawQuery)
    ? rawQuery
    : `${rawQuery} gym fitness center`;
  const radius = Math.min(Math.max(Number(req.body?.radiusMeters) || 10000, 500), 50000);
  const center = toLatLng(req.body?.center);
  const cacheKey = `search:${textQuery.toLowerCase()}:${center ? `${center.latitude.toFixed(2)},${center.longitude.toFixed(2)}` : 'global'}:${Math.round(radius)}`;
  return forwardMaps(res, {
    url: 'https://places.googleapis.com/v1/places:searchText',
    fieldMask: PLACES_FIELD_MASK,
    cacheKey,
    body: {
      textQuery,
      pageSize: 12,
      regionCode: 'IN',
      ...(center ? { locationBias: { circle: { center, radius } } } : {}),
    },
  });
});

app.get('/api/places/:placeId', mapsLimiter, (req, res) => {
  const placeId = String(req.params.placeId || '').replace(/^places\//, '');
  if (!PLACE_ID_RE.test(placeId)) {
    return res.status(400).json({ error: 'Invalid placeId.' });
  }
  return forwardMaps(res, {
    url: `https://places.googleapis.com/v1/places/${encodeURIComponent(placeId)}`,
    fieldMask: PLACE_DETAIL_FIELD_MASK,
    cacheKey: `detail:${placeId}`,
  });
});

app.post('/api/routes', mapsLimiter, (req, res) => {
  const origin = toWaypoint(req.body?.origin);
  const destination = toWaypoint(req.body?.destination);
  const rawMode =
    req.body?.travelMode === undefined
      ? 'DRIVE'
      : typeof req.body.travelMode === 'string'
        ? req.body.travelMode.toUpperCase()
        : '';
  const travelMode = MODE_ALIAS[rawMode] ?? rawMode;
  if (!origin || !destination || !TRAVEL_MODES.has(travelMode)) {
    return res.status(400).json({ error: 'Valid origin, destination, and travelMode are required.' });
  }
  return forwardMaps(res, {
    url: 'https://routes.googleapis.com/directions/v2:computeRoutes',
    fieldMask: ROUTE_FIELD_MASK,
    body: { origin, destination, travelMode },
  });
});

// ------------------------------------------------------------------
// Public Contact Inquiry Endpoint (Rate-Limited + Google reCAPTCHA Verification)
// ------------------------------------------------------------------
const contactSchema = z.object({
  name: z.string().trim().min(2, 'Full name is required.').max(120),
  email: z.string().trim().email('Valid email address is required.').max(180),
  phone: z.string().trim().max(30).optional().default(''),
  message: z.string().trim().min(5, 'Please include a short message.').max(2000),
  recaptchaToken: z.string().max(4096).optional().default(''),
});

app.post('/api/contact', contactLimiter, async (req, res) => {
  const parsed = contactSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Please check the highlighted contact fields.',
      issues: parsed.error.flatten(),
    });
  }

  let recaptchaVerified = false;
  let recaptchaScore = null;

  if (recaptchaConfigured) {
    const token = parsed.data.recaptchaToken;
    if (!token) {
      return res.status(400).json({
        error: 'Security verification token missing. Please refresh and try again.',
      });
    }
    try {
      const formBody = new URLSearchParams({
        secret: RECAPTCHA_SECRET_KEY,
        response: token,
        ...(req.ip ? { remoteip: req.ip } : {}),
      });
      const verifyRes = await fetch('https://www.google.com/recaptcha/api/siteverify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formBody.toString(),
        signal: AbortSignal.timeout(10000),
      });
      const verifyData = await verifyRes.json().catch(() => ({}));
      recaptchaScore = typeof verifyData.score === 'number' ? verifyData.score : null;
      const actionOk = !verifyData.action || verifyData.action === 'contact_submit';
      const scoreOk = recaptchaScore === null || recaptchaScore >= RECAPTCHA_MIN_SCORE;

      if (!verifyData.success || !actionOk || !scoreOk) {
        await writeAuditLog({
          action: 'contact_recaptcha_blocked',
          resourceType: 'contact',
          ip: req.ip,
          details: {
            score: recaptchaScore,
            action: verifyData.action || null,
            errorCodes: verifyData['error-codes'] || [],
          },
        });
        return res.status(403).json({
          error: 'Automated submission blocked by reCAPTCHA verification.',
        });
      }
      recaptchaVerified = true;
    } catch {
      return res.status(502).json({
        error: 'Could not verify reCAPTCHA challenge right now. Please retry.',
      });
    }
  }

  await writeAuditLog({
    action: 'contact_inquiry_received',
    resourceType: 'contact',
    ip: req.ip,
    details: {
      name: parsed.data.name,
      email: parsed.data.email,
      hasPhone: Boolean(parsed.data.phone),
      recaptchaVerified,
      recaptchaScore,
    },
  });

  if (emailConfigured) {
    await sendEmail(
      process.env.CONTACT_NOTIFY_EMAIL || 'support@maxfitness.in',
      `New MAX FITNESS inquiry from ${parsed.data.name}`,
      `<div style="font-family:sans-serif;background:#08090C;color:#f5f5f5;padding:24px;border-radius:12px;">
        <h2 style="color:#B8FF2C;margin-top:0;">MAX FITNESS — Contact Inquiry</h2>
        <p><strong>Name:</strong> ${escapeHtml(parsed.data.name)}</p>
        <p><strong>Email:</strong> ${escapeHtml(parsed.data.email)}</p>
        ${parsed.data.phone ? `<p><strong>Phone:</strong> ${escapeHtml(parsed.data.phone)}</p>` : ''}
        <p><strong>Message:</strong><br/>${escapeHtml(parsed.data.message)}</p>
        <p style="font-size:12px;color:#999;">reCAPTCHA verified: ${recaptchaVerified ? 'Yes' : 'Not configured'}</p>
      </div>`,
    );
  }

  return res.status(200).json({
    ok: true,
    recaptchaVerified,
    emailSent: emailConfigured,
  });
});

// ------------------------------------------------------------------
// Razorpay Order Creation & Verification (Server-Side ONLY)
// ------------------------------------------------------------------
const createOrderSchema = z.object({
  planCode: z.enum(['owner_monthly', 'member_15d']),
  gymId: z.string().uuid().nullish(),
});

app.post('/api/payments/create-order', paymentLimiter, requireAuth, async (req, res) => {
  const parsed = createOrderSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid plan selection.', issues: parsed.error.flatten() });
  }

  if (!razorpayConfigured || !supabaseAdmin) {
    const missing = [];
    if (!RAZORPAY_KEY_ID) missing.push('RAZORPAY_KEY_ID');
    if (!RAZORPAY_KEY_SECRET) missing.push('RAZORPAY_KEY_SECRET');
    if (!SUPABASE_URL) missing.push('SUPABASE_URL');
    if (!SUPABASE_SERVICE_ROLE_KEY) missing.push('SUPABASE_SERVICE_ROLE_KEY');
    return res.status(503).json({
      error: 'Razorpay test/live credentials or Supabase server credentials are not configured.',
      requiredEnv: missing,
    });
  }

  const plan = PLANS[parsed.data.planCode];
  let resolvedOwnerId = null;
  if (parsed.data.gymId) {
    const { data: gymRow, error: gymErr } = await supabaseAdmin
      .from('gyms')
      .select('id, owner_id')
      .eq('id', parsed.data.gymId)
      .maybeSingle();
    if (gymErr) {
      return res.status(500).json({ error: 'Could not verify selected gym.' });
    }
    if (!gymRow) {
      return res.status(404).json({ error: 'Selected gym was not found.' });
    }
    resolvedOwnerId = gymRow.owner_id || null;
  }

  const receipt = `MF-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  try {
    const authHeader = Buffer.from(`${RAZORPAY_KEY_ID}:${RAZORPAY_KEY_SECRET}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: plan.amountPaise,
        currency: 'INR',
        receipt,
        notes: {
          plan_code: plan.code,
          user_id: req.authUser.id,
          gym_id: parsed.data.gymId || '',
        },
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!rzpRes.ok) {
      const errText = await rzpRes.text();
      console.error('[razorpay_order_failed]', errText);
      return res.status(502).json({ error: 'Could not initialize order with Razorpay.' });
    }

    const order = await rzpRes.json();

    // Create pending membership row (NOT active until signature verified!)
    const { data: membership, error: memErr } = await supabaseAdmin
      .from('memberships')
      .insert({
        user_id: req.authUser.id,
        gym_id: parsed.data.gymId || null,
        owner_id: resolvedOwnerId,
        plan_code: plan.code,
        amount_paise: plan.amountPaise,
        currency: 'INR',
        status: 'pending_payment',
      })
      .select('id')
      .single();

    if (memErr) {
      return res.status(500).json({ error: 'Could not create membership record.' });
    }

    const { error: payErr } = await supabaseAdmin.from('payments').insert({
      user_id: req.authUser.id,
      gym_id: parsed.data.gymId || null,
      membership_id: membership.id,
      plan_code: plan.code,
      amount_paise: plan.amountPaise,
      currency: 'INR',
      razorpay_order_id: order.id,
      status: 'created',
      receipt,
    });

    if (payErr) {
      await supabaseAdmin.from('memberships').delete().eq('id', membership.id);
      return res.status(500).json({ error: 'Could not record payment order.' });
    }

    await writeAuditLog({
      actorId: req.authUser.id,
      actorRole: req.authUser.role,
      action: 'razorpay_order_created',
      resourceType: 'payment',
      resourceId: order.id,
      ip: req.ip,
      details: { planCode: plan.code, amountPaise: plan.amountPaise },
    });

    return res.status(201).json({
      orderId: order.id,
      amountPaise: order.amount,
      currency: order.currency,
      keyId: RAZORPAY_KEY_ID,
      plan,
      receipt,
    });
  } catch (err) {
    console.error('[create_order_exception]', err instanceof Error ? err.message : String(err));
    return res.status(500).json({ error: 'Unexpected error creating Razorpay order.' });
  }
});

const verifySchema = z.object({
  razorpay_order_id: z.string().min(6),
  razorpay_payment_id: z.string().min(6),
  razorpay_signature: z.string().min(32),
  planCode: z.enum(['owner_monthly', 'member_15d']),
});

app.post('/api/payments/verify', paymentLimiter, requireAuth, async (req, res) => {
  const parsed = verifySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid payment verification payload.' });
  }
  if (!razorpayConfigured || !supabaseAdmin) {
    return res.status(503).json({ error: 'Payment verification backend is not configured.' });
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
  const expectedSig = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (!safeHexEqual(expectedSig, razorpay_signature)) {
    await writeAuditLog({
      actorId: req.authUser.id,
      actorRole: req.authUser.role,
      action: 'payment_signature_mismatch',
      resourceType: 'payment',
      resourceId: razorpay_order_id,
      ip: req.ip,
    });
    return res.status(400).json({ error: 'Payment signature verification failed.' });
  }

  // Ensure the order belongs to the authenticated user (prevents hijacking)
  const { data: orderRow } = await supabaseAdmin
    .from('payments')
    .select('user_id')
    .eq('razorpay_order_id', razorpay_order_id)
    .maybeSingle();

  if (!orderRow || orderRow.user_id !== req.authUser.id) {
    return res.status(403).json({ error: 'Order does not belong to the signed-in user.' });
  }

  const membership = await activateMembershipFromPayment({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    source: 'checkout_verify',
    ip: req.ip,
  });

  return res.json({ ok: true, membership });
});

app.get('/api/payments/history', requireAuth, async (req, res) => {
  let query = supabaseAdmin
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(100);

  if (req.authUser.role === 'gym_member') {
    query = query.eq('user_id', req.authUser.id);
  } else if (req.authUser.role === 'gym_owner') {
    const { data: ownGyms } = await supabaseAdmin
      .from('gyms')
      .select('id')
      .eq('owner_id', req.authUser.id);
    const gymIds = (ownGyms || []).map((g) => g.id);
    if (gymIds.length > 0) {
      query = query.or(`user_id.eq.${req.authUser.id},gym_id.in.(${gymIds.join(',')})`);
    } else {
      query = query.eq('user_id', req.authUser.id);
    }
  }

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  return res.json({ payments: data || [] });
});

// ------------------------------------------------------------------
// Notification Scheduler (Super Admin OR Cron Secret)
// ------------------------------------------------------------------
app.post('/api/notifications/run-scheduler', async (req, res) => {
  const cronHeader = String(req.headers['x-scheduler-secret'] || '');
  const isCronAuthorized = Boolean(
    SCHEDULER_CRON_SECRET && cronHeader && safeHexEqual(SCHEDULER_CRON_SECRET, cronHeader),
  );

  if (!isCronAuthorized) {
    return requireAuth(req, res, () => {
      if (req.authUser.role !== 'super_admin') {
        return res.status(403).json({ error: 'Only Super Admin or scheduled cron can trigger notifications.' });
      }
      void executeScheduler(req, res);
    });
  }

  return executeScheduler(req, res);
});

async function executeScheduler(req, res) {
  if (!supabaseAdmin) {
    return res.status(503).json({
      error: 'Supabase service credentials are required to run notification scheduler.',
      requiredEnv: ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY'],
    });
  }

  const { data: expiredCount } = await supabaseAdmin.rpc('expire_overdue_memberships');
  const { data: memberships, error } = await supabaseAdmin
    .from('memberships')
    .select('id, user_id, gym_id, plan_code, status, expires_at, profiles(email, full_name)')
    .in('status', ['active', 'expiring', 'expired'])
    .not('expires_at', 'is', null);

  if (error) return res.status(500).json({ error: error.message });

  const now = Date.now();
  let notificationsCreated = 0;

  for (const m of memberships || []) {
    const daysLeft = Math.ceil((new Date(m.expires_at).getTime() - now) / (1000 * 60 * 60 * 24));
    let type = null;
    let title = '';
    let body = '';

    if (daysLeft <= 0) {
      type = 'membership_expired';
      title = 'Membership expired';
      body = 'Your MAX FITNESS membership has expired. Renew via Razorpay to restore access.';
    } else if (daysLeft === 1) {
      type = 'expiry_reminder_1d';
      title = '1 day left before expiry';
      body = 'Your membership expires tomorrow. Renew now to avoid interruption.';
    } else if (daysLeft <= 5) {
      type = 'expiry_reminder_5d';
      title = `${daysLeft} days left before expiry`;
      body = 'Your membership is expiring soon. Renew early via Razorpay.';
    }

    if (!type) continue;
    const prof = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    const created = await createNotification({
      userId: m.user_id,
      gymId: m.gym_id,
      membershipId: m.id,
      type,
      title,
      body,
      dedupeKey: `${m.id}:${type}:${String(m.expires_at).slice(0, 10)}`,
      email: prof?.email || null,
    });
    if (created) notificationsCreated += 1;
  }

  await writeAuditLog({
    actorId: req.authUser?.id || null,
    actorRole: req.authUser?.role || null,
    action: 'notification_scheduler_run',
    resourceType: 'scheduler',
    ip: req.ip,
    details: { expiredUpdated: expiredCount || 0, notificationsCreated },
  });

  return res.json({
    ok: true,
    expiredUpdated: expiredCount || 0,
    notificationsCreated,
  });
}

// ------------------------------------------------------------------
// Protected Super Admin Overview & Audit Logs
// ------------------------------------------------------------------
app.get('/api/admin/overview', requireAuth, requireRole('super_admin'), async (req, res) => {
  try {
    const [
      { count: totalUsers },
      { count: totalGyms },
      { count: activeMemberships },
      { count: expiredMemberships },
      { count: totalPayments },
      { data: verifiedAmounts },
      { data: paymentsData },
      { data: auditLogs },
    ] = await Promise.all([
      supabaseAdmin.from('profiles').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('gyms').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('memberships').select('*', { count: 'exact', head: true }).eq('status', 'active'),
      supabaseAdmin.from('memberships').select('*', { count: 'exact', head: true }).eq('status', 'expired'),
      supabaseAdmin.from('payments').select('*', { count: 'exact', head: true }),
      supabaseAdmin.from('payments').select('amount_paise').eq('status', 'verified'),
      supabaseAdmin.from('payments').select('id, plan_code, amount_paise, status, razorpay_order_id, created_at').order('created_at', { ascending: false }).limit(50),
      supabaseAdmin.from('audit_logs').select('id, action, resource_type, actor_role, details, created_at').order('created_at', { ascending: false }).limit(50),
    ]);

    const verifiedRevenueInr = (verifiedAmounts || []).reduce(
      (sum, p) => sum + Number(p.amount_paise || 0) / 100,
      0,
    );

    return res.json({
      stats: {
        totalUsers: totalUsers || 0,
        totalGyms: totalGyms || 0,
        activeMemberships: activeMemberships || 0,
        expiredMemberships: expiredMemberships || 0,
        verifiedRevenueInr,
        totalPayments: totalPayments || 0,
      },
      recentPayments: paymentsData || [],
      auditLogs: auditLogs || [],
    });
  } catch (err) {
    return res.status(500).json({ error: err instanceof Error ? err.message : 'Admin query failed.' });
  }
});

// ------------------------------------------------------------------
// Static Frontend Serving (SPA fallback)
// ------------------------------------------------------------------
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
};

function sendStaticFile(req, res, filePath, cacheControl) {
  const ext = path.extname(filePath).toLowerCase();
  res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
  res.setHeader('Cache-Control', cacheControl);
  if (req.method === 'HEAD') {
    return res.end();
  }
  const stream = fs.createReadStream(filePath);
  stream.on('error', () => {
    if (!res.headersSent) {
      res.status(404).end();
    } else {
      res.end();
    }
  });
  stream.pipe(res);
}

app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'API endpoint not found.' });
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return res.status(405).send('Method Not Allowed');
  }

  let pathname = '/';
  try {
    pathname = decodeURIComponent(req.path || '/');
  } catch {
    return res.status(400).send('Bad Request');
  }

  const normalized = path.normalize(pathname).replace(/^(\.\.(\/|\\|$))+/, '');
  const candidate = path.resolve(DIST_DIR, '.' + path.sep + normalized);

  if (candidate.startsWith(DIST_DIR + path.sep) && fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
    const isHashed = pathname.startsWith('/assets/');
    return sendStaticFile(
      req,
      res,
      candidate,
      isHashed ? 'public, max-age=31536000, immutable' : 'public, max-age=3600',
    );
  }

  const ext = path.extname(pathname).toLowerCase();
  const isAssetPath =
    pathname.startsWith('/assets/') ||
    pathname.startsWith('/src/assets/') ||
    (ext && ext !== '.html' && Object.prototype.hasOwnProperty.call(MIME_TYPES, ext));
  if (isAssetPath) {
    return res.status(404).type('text/plain').send('Asset not found.');
  }

  if (fs.existsSync(INDEX_FILE)) {
    return sendStaticFile(req, res, INDEX_FILE, 'no-cache');
  }
  return res.status(404).send('Build output not found. Run npm run build.');
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(
    `MAX FITNESS server listening on http://0.0.0.0:${PORT} (supabase=${supabaseConfigured}, razorpay=${razorpayConfigured}, email=${emailConfigured}, maps=${mapsServerConfigured}, recaptcha=${recaptchaConfigured})`,
  );
});
