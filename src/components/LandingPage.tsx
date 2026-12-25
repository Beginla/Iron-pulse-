import { useEffect, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  BellRing,
  Building2,
  Check,
  CreditCard,
  Flame,
  Lock,
  Menu,
  QrCode,
  ShieldCheck,
  Sparkles,
  User,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useGsapReveal } from '../hooks/useGsapReveal';
import { AUTHORITATIVE_PLANS, fetchConfigStatus, type ConfigStatus } from '../lib/api';
import type { SubscriptionPlan } from '../types';
import { BrandLogo } from './BrandLogo';
import { LegalModal, type LegalTab } from './LegalModal';
import { SmartImage } from './SmartImage';
import { AnimatedCounter } from './fx/AnimatedCounter';
import { HeroScene3D } from './fx/HeroScene3D';
import { Badge } from './ui/badge';
import { Button } from './ui/button';

const TRAINING_SPACES = [
  { label: 'Performance Arena', tag: 'STRENGTH', url: '/src/assets/images/gym_apex_arena_1798098703085.jpg' },
  { label: 'Strength & Free Weights', tag: 'HYPERTROPHY', url: '/src/assets/images/gym_iron_forge_1798098702582.jpg' },
  { label: 'Cardio & Rowing Floor', tag: 'ENDURANCE', url: '/src/assets/images/gym_cardio_zone_1798138412952.jpg' },
  { label: 'Functional & Boxing Zone', tag: 'ATHLETIC', url: '/src/assets/images/gym_functional_box_1798138411226.jpg' },
  { label: 'Sunlit Turf Studio', tag: 'MOBILITY', url: '/src/assets/images/gym_pulse_studio_1798098704430.jpg' },
  { label: 'Recovery & Zen Suite', tag: 'RECOVERY', url: '/src/assets/images/gym_zen_recovery_1798098704032.jpg' },
];

const TELEMETRY_ITEMS = [
  'BIO-VOLT PERFORMANCE OS',
  'INTERACTIVE 3D WEBGL',
  'SUPABASE ROW LEVEL SECURITY',
  'RAZORPAY 256-BIT HMAC',
  'LIVE DESK QR CHECK-IN',
  'ZERO-TRUST 3-ROLE RBAC',
  'AUTOMATED EXPIRY ALERTS',
  'NUTRITION & MACRO ENGINE',
];

export function LandingPage({
  onSelectPlan,
  onOpenAdmin,
}: {
  onSelectPlan: (plan: SubscriptionPlan) => void;
  onOpenAdmin: () => void;
}) {
  const { signInWithGoogleAccount, setAuthModalOpen } = useApp();
  const rootRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab>(null);

  useGsapReveal(rootRef);

  useEffect(() => {
    void fetchConfigStatus().then(setConfig);
  }, []);

  const navLinks = [
    { href: '#features', label: 'Platform' },
    { href: '#spaces', label: 'Spaces' },
    { href: '#pricing', label: 'Pricing' },
    { href: '#security', label: 'Security' },
  ];

  return (
    <div
      ref={rootRef}
      className="min-h-screen bg-[#040705] text-[#F2F7F3] overflow-x-clip bg-radial-neon"
    >
      {/* Sticky Futuristic Glass Navigation */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/10 bg-[#040705]/80 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
          <a href="#top" className="group shrink-0">
            <BrandLogo size="md" showSubtitle />
          </a>

          <nav className="hidden md:flex items-center gap-7 text-xs font-mono uppercase tracking-[0.14em] text-zinc-300">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="hover:text-[#39FF14] transition-colors"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-[#00F0FF] transition-colors uppercase cursor-pointer"
            >
              Admin
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <Button variant="ghost" size="sm" onClick={() => setAuthModalOpen(true)}>
              Sign In
            </Button>
            <Button size="sm" onClick={() => setAuthModalOpen(true)}>
              Launch OS
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden h-10 w-10 rounded-xl border border-[#39FF14]/30 bg-[#0A110E] flex items-center justify-center text-[#39FF14]"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Responsive Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden absolute top-16 inset-x-0 bg-[#060B08]/98 backdrop-blur-2xl border-b border-[#39FF14]/20 p-5 space-y-3">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-xs font-mono uppercase tracking-[0.16em] text-zinc-200 hover:text-[#39FF14]"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="block py-2 text-xs font-mono uppercase tracking-[0.16em] text-[#00F0FF]"
            >
              Super Admin
            </button>
            <Button
              className="w-full mt-2"
              onClick={() => {
                setMobileMenuOpen(false);
                setAuthModalOpen(true);
              }}
            >
              Sign In / Register
            </Button>
          </div>
        )}
      </header>

      <main id="top" className="relative">
        {/* HERO — Cinematic Futuristic Showcase */}
        <section className="relative max-w-7xl mx-auto px-5 sm:px-8 pt-10 pb-14 lg:pt-16 lg:pb-20 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div data-gsap="hero" className="flex flex-wrap items-center gap-2.5">
              <Badge variant="neon">
                <Sparkles className="w-3.5 h-3.5" />
                Next-Gen Fitness Brand OS
              </Badge>
              <span className="text-[11px] font-mono text-[#00F0FF]/90 tracking-wider">
                // ZERO-TRUST SAAS
              </span>
            </div>

            <h1
              data-gsap="hero"
              className="font-display text-4xl sm:text-5xl lg:text-[62px] font-bold tracking-tight leading-[1.02] text-white"
              style={{ textWrap: 'balance' }}
            >
              Engineered for{' '}
              <span className="gradient-text-volt neon-text-glow">peak output.</span>{' '}
              Built to scale gyms.
            </h1>

            <p
              data-gsap="hero"
              className="text-sm sm:text-base text-zinc-400 leading-relaxed max-w-xl"
            >
              The futuristic operating system for ambitious gym brands and athletes. Combine
              interactive 3D presence, biometric-speed QR check-ins, Supabase Row Level Security,
              and verified Razorpay ₹199 billing in one cyber-obsidian interface.
            </p>

            <div data-gsap="hero" className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-md pt-1">
              <button
                type="button"
                onClick={() => void signInWithGoogleAccount('owner')}
                className="group rounded-2xl bg-[#39FF14] hover:bg-[#B4FF00] text-[#040705] p-4 text-left transition-all shadow-[0_0_28px_rgba(57,255,20,0.28)] hover:shadow-[0_0_40px_rgba(180,255,0,0.42)] cursor-pointer"
              >
                <div className="flex items-center justify-between mb-2">
                  <Building2 className="w-5 h-5" />
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="font-display text-sm font-bold tracking-wide">Gym Owner Portal</p>
                <p className="font-mono text-[11px] opacity-80 mt-0.5">₹199/mo · Google Auth</p>
              </button>

              <button
                type="button"
                onClick={() => void signInWithGoogleAccount('customer')}
                className="group hud-card rounded-2xl glass-card p-4 text-left transition-all cursor-pointer"
              >
                <div className="flex items-center justify-between mb-2">
                  <User className="w-5 h-5 text-[#00F0FF]" />
                  <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:text-[#39FF14] group-hover:translate-x-0.5 transition-all" />
                </div>
                <p className="font-display text-sm font-bold text-white tracking-wide">Member Portal</p>
                <p className="font-mono text-[11px] text-zinc-400 mt-0.5">₹199/15d · Google Auth</p>
              </button>
            </div>

            <div data-gsap="hero" className="flex flex-wrap items-center gap-4 pt-1 text-xs font-mono text-zinc-400">
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className="underline underline-offset-4 hover:text-[#39FF14] transition-colors cursor-pointer"
              >
                Email / Supabase login
              </button>
              <span className="text-[#39FF14]/40">◆</span>
              <a href="#pricing" className="hover:text-[#00F0FF] transition-colors">
                Explore ₹199 plans
              </a>
            </div>
          </div>

          <div data-gsap="hero" className="lg:col-span-6">
            <HeroScene3D fallbackImageUrl={TRAINING_SPACES[0].url} />
          </div>
        </section>

        {/* FUTURISTIC TELEMETRY MARQUEE */}
        <div className="border-y border-[#39FF14]/15 bg-[#060C09]/90 py-3.5 overflow-hidden select-none">
          <div className="brand-marquee-track items-center gap-10 pr-10">
            {[...TELEMETRY_ITEMS, ...TELEMETRY_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-3 font-mono text-[11px] tracking-[0.2em] text-zinc-300 whitespace-nowrap"
              >
                <span className={`h-1.5 w-1.5 rounded-full ${idx % 2 === 0 ? 'bg-[#39FF14]' : 'bg-[#00F0FF]'}`} />
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* ANIMATED COUNTERS */}
        <section className="border-b border-white/8 bg-[#050907]/70 backdrop-blur-md">
          <div
            data-gsap="stagger-group"
            className="max-w-7xl mx-auto px-5 sm:px-8 py-10 grid grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {[
              { label: 'Gym Owner SaaS', val: 199, prefix: '₹', suffix: '/mo', accent: 'text-[#39FF14]' },
              { label: 'Member Pass', val: 199, prefix: '₹', suffix: '/15d', accent: 'text-[#B4FF00]' },
              { label: 'Isolated RBAC Roles', val: 3, prefix: '', suffix: ' Roles', accent: 'text-[#00F0FF]' },
              { label: 'HMAC Signature Auth', val: 256, prefix: '', suffix: '-bit', accent: 'text-[#39FF14]' },
            ].map((stat) => (
              <div key={stat.label} data-gsap="stagger-item" className="space-y-1">
                <p className={`font-display text-3xl sm:text-4xl font-bold ${stat.accent}`}>
                  <AnimatedCounter value={stat.val} prefix={stat.prefix} suffix={stat.suffix} />
                </p>
                <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-400">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* FUTURISTIC BENTO EXPERIENCE SHOWCASE */}
        <section id="features" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-12">
          <div data-gsap="reveal" className="max-w-2xl space-y-3">
            <Badge variant="neon">Performance OS Modules</Badge>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              One futuristic command deck.{' '}
              <span className="gradient-text-volt">Three isolated portals.</span>
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Every module — from live QR entry and macro coaching to Razorpay ledgers — is
              engineered for speed and isolated by PostgreSQL Row Level Security.
            </p>
          </div>

          <div data-gsap="stagger-group" className="grid grid-cols-1 md:grid-cols-12 gap-5">
            {/* Big Bento Card: Attendance QR Telemetry */}
            <div
              data-gsap="stagger-item"
              className="md:col-span-7 hud-card glass-card rounded-3xl p-7 flex flex-col justify-between gap-6 overflow-hidden"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-2 max-w-md">
                  <Badge variant="subtle">
                    <QrCode className="w-3.5 h-3.5 text-[#39FF14]" />
                    Desk QR Engine
                  </Badge>
                  <h3 className="font-display text-2xl font-bold text-white">
                    Sub-second check-in & live floor capacity
                  </h3>
                  <p className="text-sm text-zinc-400 leading-relaxed">
                    Rotate dynamic gym QR payloads anytime. Members scan directly from their pass
                    for verified morning and evening batch attendance.
                  </p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2">
                {[
                  { label: 'CHECK-IN', value: 'QR LIVE', tone: 'text-[#39FF14]', icon: QrCode },
                  { label: 'BATCHES', value: 'AM / PM', tone: 'text-[#00F0FF]', icon: Activity },
                  { label: 'STREAKS', value: 'AUTO', tone: 'text-[#B4FF00]', icon: Flame },
                ].map((chip) => {
                  const Icon = chip.icon;
                  return (
                    <div
                      key={chip.label}
                      className="rounded-2xl bg-[#050A07] border border-white/10 p-3.5 space-y-1.5"
                    >
                      <Icon className={`w-4 h-4 ${chip.tone}`} />
                      <p className="text-[10px] font-mono text-zinc-500 tracking-wider">{chip.label}</p>
                      <p className="font-mono text-xs font-bold text-white">{chip.value}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Bento Card: Macro & Nutrition Engine */}
            <div
              data-gsap="stagger-item"
              className="md:col-span-5 glass-card rounded-3xl p-7 flex flex-col justify-between gap-6"
            >
              <div className="space-y-2">
                <Badge variant="subtle">
                  <Utensils className="w-3.5 h-3.5 text-[#00F0FF]" />
                  Nutrition OS
                </Badge>
                <h3 className="font-display text-2xl font-bold text-white">
                  Precision macro & meal plans
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Assign tailored calorie, protein, carb, fat, and hydration blueprints to individual
                  athletes or membership tiers.
                </p>
              </div>
              <div className="space-y-2.5">
                {[
                  { label: 'Protein Target', pct: '82%', color: 'bg-[#39FF14]' },
                  { label: 'Hydration Goal', pct: '74%', color: 'bg-[#00F0FF]' },
                  { label: 'Macro Balance', pct: '91%', color: 'bg-[#B4FF00]' },
                ].map((bar) => (
                  <div key={bar.label} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-mono text-zinc-400">
                      <span>{bar.label}</span>
                      <span className="text-white">{bar.pct}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                      <div className={`h-full rounded-full ${bar.color}`} style={{ width: bar.pct }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* 3-Role Cards */}
            {[
              {
                title: 'Super Admin',
                icon: ShieldCheck,
                accent: 'text-[#00F0FF]',
                desc: 'Platform command center with audit trails, payment ledger, scheduler trigger, and integration health.',
                bullets: ['Append-only audit logs', 'Role-enforced APIs', 'Webhook monitoring'],
              },
              {
                title: 'Gym Owner',
                icon: Building2,
                accent: 'text-[#39FF14]',
                desc: 'Manage clubs, rotate desk QR codes, monitor pending renewals, assign diet plans, and sell supplements.',
                bullets: ['Own-gym RLS isolation', 'Neon revenue telemetry', 'UPI + Razorpay ready'],
              },
              {
                title: 'Gym Member',
                icon: User,
                accent: 'text-[#B4FF00]',
                desc: 'Discover clubs, unlock 15-day passes, scan QR to log workouts, and receive automated expiry alerts.',
                bullets: ['Private pass & receipts', '5-day / 1-day alerts', 'One-tap renewal'],
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  data-gsap="stagger-item"
                  className="md:col-span-4 glass-card rounded-2xl p-6 flex flex-col justify-between gap-5 transition-transform duration-300 hover:-translate-y-1"
                >
                  <div className="space-y-3">
                    <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/12 flex items-center justify-center">
                      <Icon className={`w-5 h-5 ${item.accent}`} />
                    </div>
                    <h3 className="font-display text-xl font-semibold text-white">{item.title}</h3>
                    <p className="text-sm text-zinc-400 leading-relaxed">{item.desc}</p>
                  </div>
                  <ul className="space-y-2 border-t border-white/8 pt-4">
                    {item.bullets.map((b) => (
                      <li key={b} className="text-xs text-zinc-300 flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-[#39FF14] shrink-0" />
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* PARALLAX TRAINING SPACES */}
        <section id="spaces" className="max-w-7xl mx-auto px-5 sm:px-8 py-16 space-y-10">
          <div data-gsap="reveal" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div>
              <Badge variant="subtle">Curated Arenas</Badge>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white mt-3">
                Built for elite training floors.
              </h2>
            </div>
            <p className="text-[11px] font-mono text-[#00F0FF]/80 uppercase tracking-[0.2em]">
              Parallax Showcase // 06 Zones
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TRAINING_SPACES.map((space, idx) => (
              <figure
                key={space.url}
                data-gsap="reveal"
                className="group relative rounded-2xl overflow-hidden border border-white/10 hover:border-[#39FF14]/40 bg-[#0A110E] aspect-[4/3] transition-colors"
              >
                <div data-gsap="parallax" className="w-full h-full">
                  <SmartImage
                    src={space.url}
                    alt={space.label}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#040705]/92 via-[#040705]/20 to-transparent" />
                <div className="absolute top-3 right-3 glass-panel rounded-lg px-2 py-1 font-mono text-[10px] text-zinc-300">
                  0{idx + 1}
                </div>
                <figcaption className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-mono tracking-[0.22em] text-[#39FF14]">
                      {space.tag}
                    </p>
                    <p className="font-display text-base font-semibold text-white">{space.label}</p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* PRICING — HUD-Framed Razorpay Cards */}
        <section id="pricing" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-12">
          <div data-gsap="reveal" className="text-center max-w-2xl mx-auto space-y-3">
            <Badge variant="neon">
              <Zap className="w-3.5 h-3.5" />
              Verified Razorpay Subscriptions
            </Badge>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Precision pricing. <span className="gradient-text-volt">Zero surprises.</span>
            </h2>
            <p className="text-sm sm:text-base text-zinc-400">
              Pricing is enforced server-side. Memberships activate strictly after HMAC-SHA256
              payment verification.
            </p>
            <p className="text-xs font-mono text-zinc-400">
              Gateway:{' '}
              <span className={config?.razorpayConfigured ? 'text-[#39FF14]' : 'text-amber-400'}>
                {config?.mode === 'live'
                  ? 'LIVE'
                  : config?.mode === 'test'
                    ? 'TEST MODE'
                    : 'AWAITING API KEYS'}
              </span>
            </p>
          </div>

          <div
            data-gsap="stagger-group"
            className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto"
          >
            {AUTHORITATIVE_PLANS.map((plan) => {
              const isOwner = plan.code === 'owner_monthly';
              return (
                <div
                  key={plan.code}
                  data-gsap="stagger-item"
                  className={`hud-card rounded-3xl p-7 sm:p-8 flex flex-col justify-between gap-7 transition-all duration-300 hover:-translate-y-1 ${
                    isOwner
                      ? 'glass-card border-[#39FF14]/45 shadow-[0_0_54px_rgba(57,255,20,0.14)]'
                      : 'glass-card'
                  }`}
                >
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-3">
                      <Badge variant={isOwner ? 'neon' : 'subtle'}>{plan.badge}</Badge>
                      <span className="font-mono text-[11px] text-[#00F0FF]">
                        {plan.durationDays}D ACCESS
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-2xl font-bold text-white">{plan.name}</h3>
                      <p className="text-xs sm:text-sm text-zinc-400 mt-1.5 leading-relaxed">
                        {plan.description}
                      </p>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-display text-5xl font-bold text-white tabular-nums">
                        ₹{plan.priceInr}
                      </span>
                      <span className="text-sm font-mono text-zinc-400">{plan.intervalLabel}</span>
                    </div>
                    <ul className="space-y-2.5 border-t border-white/10 pt-5">
                      {plan.features.map((feat) => (
                        <li key={feat} className="text-xs sm:text-sm text-zinc-300 flex items-center gap-2.5">
                          <Check className="w-4 h-4 text-[#39FF14] shrink-0" />
                          {feat}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Button
                    variant={isOwner ? 'default' : 'secondary'}
                    size="lg"
                    className="w-full"
                    onClick={() => onSelectPlan(plan)}
                  >
                    <CreditCard className="w-4 h-4" />
                    Subscribe — ₹{plan.priceInr}
                  </Button>
                </div>
              );
            })}
          </div>
        </section>

        {/* SECURITY & AUTOMATED ALERTS */}
        <section id="security" className="max-w-7xl mx-auto px-5 sm:px-8 pb-24">
          <div
            data-gsap="reveal"
            className="hud-card glass-card rounded-3xl p-7 sm:p-10 grid grid-cols-1 lg:grid-cols-3 gap-8"
          >
            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#39FF14]/12 border border-[#39FF14]/35 flex items-center justify-center text-[#39FF14]">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="font-display text-xl font-semibold text-white">
                Zero-Trust RLS Architecture
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Supabase Row Level Security isolates every gym and athlete record. Secret keys stay
                strictly server-side alongside rate limiting and append-only audit logs.
              </p>
            </div>

            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#00F0FF]/12 border border-[#00F0FF]/35 flex items-center justify-center text-[#00F0FF]">
                <CreditCard className="w-5 h-5" />
              </div>
              <h3 className="font-display text-xl font-semibold text-white">
                Idempotent Webhooks
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Raw-body HMAC-SHA256 verification and unique <code className="font-mono text-[#00F0FF]">event_id</code>{' '}
                locks eliminate duplicate processing, replay attacks, and unpaid activations.
              </p>
            </div>

            <div className="space-y-3">
              <div className="w-10 h-10 rounded-xl bg-[#B4FF00]/12 border border-[#B4FF00]/35 flex items-center justify-center text-[#B4FF00]">
                <BellRing className="w-5 h-5" />
              </div>
              <h3 className="font-display text-xl font-semibold text-white">
                Automated Expiry Engine
              </h3>
              <p className="text-xs sm:text-sm text-zinc-400 leading-relaxed">
                Scheduled Edge Functions dispatch deduplicated in-app & email alerts for purchase,
                activation, 5 days left, 1 day left, expiry, renewal, and payment failure.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#040705] py-12 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <BrandLogo size="sm" showSubtitle />
            <div className="flex items-center gap-5 font-mono uppercase tracking-wider text-[11px] text-zinc-400">
              <a href="#pricing" className="hover:text-[#39FF14] transition-colors">Pricing</a>
              <a href="#security" className="hover:text-[#00F0FF] transition-colors">Security</a>
              <button type="button" onClick={onOpenAdmin} className="hover:text-[#39FF14] transition-colors cursor-pointer">
                Admin
              </button>
            </div>
          </div>

          <div className="border-t border-white/8 pt-6 space-y-3 text-center">
            <p className="font-display text-xs sm:text-sm font-semibold text-zinc-200 tracking-wide">
              © 2026 MAX FITNESS. All Rights Reserved.
            </p>
            <p className="text-[11px] sm:text-xs text-zinc-500 max-w-3xl mx-auto leading-relaxed">
              All content, branding, designs, graphics, logos and website materials are protected by
              applicable intellectual property laws. Unauthorized copying, reproduction, distribution
              or commercial use is prohibited.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-zinc-400 pt-1">
              <button
                type="button"
                onClick={() => setLegalTab('privacy')}
                className="hover:text-[#39FF14] transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
              <span className="text-zinc-700">|</span>
              <button
                type="button"
                onClick={() => setLegalTab('terms')}
                className="hover:text-[#39FF14] transition-colors cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
              <span className="text-zinc-700">|</span>
              <button
                type="button"
                onClick={() => setLegalTab('contact')}
                className="hover:text-[#00F0FF] transition-colors cursor-pointer"
              >
                Contact Us
              </button>
            </div>
          </div>
        </div>
      </footer>

      <LegalModal
        activeTab={legalTab}
        onChangeTab={(tab) => setLegalTab(tab)}
        onClose={() => setLegalTab(null)}
      />
    </div>
  );
}
