import { useEffect, useState } from 'react';
import { FileText, Mail, ShieldCheck, X } from 'lucide-react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';

export type LegalTab = 'privacy' | 'terms' | 'contact' | null;

export function LegalModal({
  activeTab,
  onChangeTab,
  onClose,
}: {
  activeTab: LegalTab;
  onChangeTab: (tab: Exclude<LegalTab, null>) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!activeTab) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, onClose]);

  if (!activeTab) return null;

  const tabs: { id: Exclude<LegalTab, null>; label: string; icon: typeof ShieldCheck }[] = [
    { id: 'privacy', label: 'Privacy Policy', icon: ShieldCheck },
    { id: 'terms', label: 'Terms & Conditions', icon: FileText },
    { id: 'contact', label: 'Contact Us', icon: Mail },
  ];

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
      role="dialog"
      aria-modal="true"
      aria-label="MAX FITNESS Legal and Contact"
    >
      <div className="w-full max-w-2xl max-h-[88vh] rounded-2xl glass-card border border-[#00A3FF]/25 overflow-hidden flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1C2B45] shrink-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <Badge variant="neon">MAX FITNESS</Badge>
            <h2 className="font-display text-lg font-semibold text-white">
              {activeTab === 'privacy'
                ? 'Privacy Policy'
                : activeTab === 'terms'
                  ? 'Terms & Conditions'
                  : 'Contact Us'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal dialog"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-zinc-400 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-[#1C2B45] flex gap-5 overflow-x-auto no-scrollbar shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onChangeTab(tab.id);
                  setSubmitted(false);
                }}
                className={`pb-3 text-xs font-mono uppercase tracking-wider border-b-2 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                  active
                    ? 'border-[#00A3FF] text-[#00A3FF]'
                    : 'border-transparent text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-4 text-xs sm:text-sm text-zinc-300 leading-relaxed">
          {activeTab === 'privacy' && (
            <>
              <p className="text-[11px] font-mono text-[#00A3FF] uppercase tracking-wider">
                Last Updated: 2026
              </p>
              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-white">1. Information We Collect</h3>
                <p className="text-zinc-400">
                  MAX FITNESS collects only the information needed to operate gym memberships,
                  owner dashboards, QR attendance tracking, nutrition plans, and payment receipts:
                  account details (name, email, optional phone), selected role, gym listings, and
                  membership transaction metadata.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-white">2. Role-Based Security & Isolation</h3>
                <p className="text-zinc-400">
                  Access is isolated by role (Gym Owner, Gym Member) using Firebase
                  Security Rules and Supabase PostgreSQL Row Level Security (RLS). Gym owners can
                  access only their own gym records, and members can access only their own profile,
                  membership pass, and payment history.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-white">3. Payments & Razorpay</h3>
                <p className="text-zinc-400">
                  Online payments are processed securely through Razorpay. MAX FITNESS does not
                  store raw card numbers, CVVs, or UPI PINs on its servers. Only verified order IDs,
                  payment IDs, amounts, and receipts are logged after HMAC-SHA256 verification.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-white">4. Notifications & Account Control</h3>
                <p className="text-zinc-400">
                  Automated in-app and optional email alerts cover purchase confirmation,
                  activation, 5-day and 1-day expiry reminders, expiry, renewal, and payment
                  failures. You can permanently delete your account from the portal sidebar at any
                  time.
                </p>
              </section>
            </>
          )}

          {activeTab === 'terms' && (
            <>
              <p className="text-[11px] font-mono text-[#00A3FF] uppercase tracking-wider">
                Effective: 2026
              </p>
              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-white">1. Intellectual Property Rights</h3>
                <p className="text-zinc-400">
                  © 2026 MAX FITNESS. All Rights Reserved. All content, branding, designs, graphics,
                  logos, 3D visuals, animations, and website materials are protected by applicable
                  intellectual property laws. Unauthorized copying, reproduction, distribution, or
                  commercial use is strictly prohibited.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-white">2. Platform Plans & Billing</h3>
                <p className="text-zinc-400">
                  Both Gym Owner Pro and Member Athlete Pass plans include a 15-day free period,
                  followed by ₹199 per month (30 days). Subscriptions activate strictly after
                  verified Razorpay payment confirmation and automatically expire at the end of the
                  paid billing interval unless renewed.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-white">3. Acceptable Use & Security</h3>
                <p className="text-zinc-400">
                  Users may not attempt to bypass authentication, Row Level Security, QR check-in
                  verification, payment signatures, or rate limits. Unauthorized access attempts
                  are logged in immutable security audit trails and may result in suspension.
                </p>
              </section>
              <section className="space-y-1.5">
                <h3 className="font-display text-sm font-semibold text-white">4. Disclaimer</h3>
                <p className="text-zinc-400">
                  Training, workout, and nutrition plans shared inside partner gyms are for general
                  fitness guidance. Consult a qualified physician before beginning any intensive
                  exercise or nutrition program.
                </p>
              </section>
            </>
          )}

          {activeTab === 'contact' && (
            <div className="space-y-4">
              <p className="text-zinc-400">
                Have questions about gym onboarding, memberships, Razorpay billing, or
                intellectual property permissions? Reach out to the MAX FITNESS team below.
              </p>

              <div className="rounded-xl bg-[#0B1020] border border-[#1C2B45] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-[#00A3FF]">
                    Official Support & Inquiries
                  </p>
                  <p className="text-zinc-200 font-medium mt-0.5">support@maxfitness.in</p>
                </div>
                <span className="font-mono text-[11px] text-zinc-500">India · IST (UTC+5:30)</span>
              </div>

              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  const subject = encodeURIComponent(`MAX FITNESS Inquiry — ${name || 'Website Visitor'}`);
                  const body = encodeURIComponent(`Name: ${name}\nEmail: ${email}\n\n${message}`);
                  window.location.href = `mailto:support@maxfitness.in?subject=${subject}&body=${body}`;
                  setSubmitted(true);
                }}
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Full name</label>
                    <Input
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Your name"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-zinc-300 mb-1">Email address</label>
                    <Input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-300 mb-1">Message</label>
                  <textarea
                    required
                    rows={3}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can we help you?"
                    className="w-full rounded-xl border border-[#1C2B45] bg-[#0B1020] px-3.5 py-2.5 text-sm text-[#F2F7F3] placeholder:text-zinc-500 focus:outline-none focus:border-[#00A3FF]/70 focus:ring-2 focus:ring-[#00A3FF]/25"
                  />
                </div>
                {submitted && (
                  <p className="text-xs font-mono text-[#00A3FF]">
                    Opening your email client to send this message directly to support@maxfitness.in.
                  </p>
                )}
                <div className="flex justify-end gap-2 pt-1">
                  <Button type="button" variant="secondary" size="sm" onClick={onClose}>
                    Close
                  </Button>
                  <Button type="submit" size="sm">
                    <Mail className="w-3.5 h-3.5" />
                    Send Inquiry
                  </Button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-[#1C2B45] bg-[#0B1020]/70 text-[11px] font-mono text-zinc-500 shrink-0 text-center">
          © 2026 MAX FITNESS. All Rights Reserved.
        </div>
      </div>
    </div>
  );
}
