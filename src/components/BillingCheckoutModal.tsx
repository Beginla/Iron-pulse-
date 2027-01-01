import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, CreditCard, Lock, ShieldCheck, X } from 'lucide-react';
import {
  createRazorpayOrder,
  fetchConfigStatus,
  verifyRazorpayPayment,
  type ConfigStatus,
} from '../lib/api';
import type { SubscriptionPlan } from '../types';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: { error?: { description?: string } }) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]',
    );
    if (existing) {
      if (existing.dataset.loaded === 'true' && window.Razorpay) {
        resolve(true);
        return;
      }
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => {
        existing.remove();
        resolve(false);
      }, { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve(Boolean(window.Razorpay));
    };
    script.onerror = () => {
      script.remove();
      resolve(false);
    };
    document.body.appendChild(script);
  });
}

export function BillingCheckoutModal({
  plan,
  onClose,
  onSuccess,
  userEmail,
  userName,
}: {
  plan: SubscriptionPlan | null;
  onClose: () => void;
  onSuccess?: () => void;
  userEmail?: string;
  userName?: string;
}) {
  const [status, setStatus] = useState<ConfigStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [missingEnv, setMissingEnv] = useState<string[]>([]);
  const [verifiedMessage, setVerifiedMessage] = useState('');

  useEffect(() => {
    if (!plan) return;
    let cancelled = false;
    setError('');
    setMissingEnv([]);
    setVerifiedMessage('');
    setStatus(null);
    void fetchConfigStatus().then((res) => {
      if (!cancelled) setStatus(res);
    });
    return () => {
      cancelled = true;
    };
  }, [plan]);

  useEffect(() => {
    if (!plan) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !loading) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [plan, loading, onClose]);

  if (!plan) return null;

  const handlePayWithRazorpay = async () => {
    setError('');
    setMissingEnv([]);
    setLoading(true);
    let openedCheckout = false;
    try {
      const orderRes = await createRazorpayOrder(plan.code);
      if (!orderRes.ok) {
        setError(orderRes.error);
        if (orderRes.requiredEnv) setMissingEnv(orderRes.requiredEnv);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setError('Could not load Razorpay Checkout SDK. Check network connection.');
        return;
      }

      const order = orderRes.data;
      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amountPaise,
        currency: order.currency,
        name: 'MAX FITNESS',
        description: `${plan.name} (${plan.durationDays} days)`,
        order_id: order.orderId,
        prefill: {
          name: userName || '',
          email: userEmail || '',
        },
        theme: { color: '#00A3FF' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          setLoading(true);
          try {
            const verifyRes = await verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              planCode: plan.code,
            });
            if (!verifyRes.ok) {
              setError(verifyRes.error);
              return;
            }
            setVerifiedMessage(
              `Payment verified! Your ${plan.name} is now active for ${plan.durationDays} days.`,
            );
            onSuccess?.();
          } catch {
            setError('Could not verify payment right now. Please refresh to check status.');
          } finally {
            setLoading(false);
          }
        },
        modal: {
          ondismiss: () => setLoading(false),
        },
      });

      rzp.on('payment.failed', (failure) => {
        setError(failure?.error?.description || 'Payment failed. No charges were activated.');
        setLoading(false);
      });

      rzp.open();
      openedCheckout = true;
    } catch {
      setError('Unexpected error starting checkout. Please try again.');
    } finally {
      if (!openedCheckout) {
        setLoading(false);
      }
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${plan.name} checkout`}
      onClick={(e) => {
        if (e.target === e.currentTarget && !loading) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
    >
      <div className="w-full max-w-md rounded-2xl glass-card border border-[#00A3FF]/25 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1C2B45]">
          <div>
            <Badge variant={status?.mode === 'live' ? 'neon' : status ? 'warning' : 'subtle'}>
              {!status
                ? 'Checking Status…'
                : status.mode === 'live'
                  ? 'Razorpay Live'
                  : status.mode === 'test'
                    ? 'Razorpay Test Mode'
                    : 'Credentials Required'}
            </Badge>
            <h2 className="font-display text-lg font-semibold text-white mt-2">
              {plan.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="rounded-xl bg-[#0B1020] border border-[#1C2B45] p-4 flex items-baseline justify-between">
            <div>
              <p className="text-xs text-zinc-400">Verified server-side pricing</p>
              <p className="text-xs text-[#00A3FF] mt-0.5 font-mono">
                {plan.trialDays} days free, then ₹{plan.priceInr}/mo ({plan.durationDays} days)
              </p>
            </div>
            <div className="text-right">
              <p className="font-display text-3xl font-bold text-white tabular-nums">
                ₹{plan.priceInr}
              </p>
              <p className="text-[11px] text-zinc-400">{plan.intervalLabel}</p>
            </div>
          </div>

          <div className="space-y-2 text-xs text-zinc-300">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#00A3FF] shrink-0" />
              <span>HMAC-SHA256 server signature & webhook verification</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-[#00A3FF] shrink-0" />
              <span>Activated only after verified Razorpay payment</span>
            </div>
          </div>

          {verifiedMessage && (
            <div className="rounded-xl border border-[#00A3FF]/40 bg-[#0066FF]/10 p-3.5 text-xs text-[#7CC4FF] flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{verifiedMessage}</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-xs text-amber-200 space-y-2">
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                <span>{error}</span>
              </div>
              {missingEnv.length > 0 && (
                <div className="pt-1 font-mono text-[11px] text-amber-300/90">
                  Required env vars: {missingEnv.join(', ')}
                </div>
              )}
            </div>
          )}

          {!status?.razorpayConfigured && !error && (
            <div className="rounded-xl border border-[#1C2B45] bg-white/5 p-3.5 text-[11px] text-zinc-300 leading-relaxed">
              Razorpay test keys are not configured on this server yet. No fake payment success will be simulated. Configure{' '}
              <code className="font-mono text-[#00A3FF]">RAZORPAY_KEY_ID</code>,{' '}
              <code className="font-mono text-[#00A3FF]">RAZORPAY_KEY_SECRET</code>, and{' '}
              <code className="font-mono text-[#00A3FF]">RAZORPAY_WEBHOOK_SECRET</code> plus Supabase credentials to enable live checkout.
            </div>
          )}

          <div className="flex gap-2.5">
            <Button variant="secondary" onClick={onClose} className="flex-1">
              Close
            </Button>
            <Button
              onClick={() => void handlePayWithRazorpay()}
              disabled={loading || Boolean(verifiedMessage)}
              className="flex-1"
            >
              <CreditCard className="w-4 h-4" />
              {loading ? 'Verifying…' : `Pay ₹${plan.priceInr}`}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
