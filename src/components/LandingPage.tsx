import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  Building2,
  Check,
  ChevronDown,
  CreditCard,
  Lock,
  Menu,
  QrCode,
  Quote,
  ShieldCheck,
  Star,
  User,
  Utensils,
  X,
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
  { label: 'Performance Arena', tag: 'Strength', url: '/src/assets/images/gym_apex_arena_1798098703085.jpg' },
  { label: 'Strength & Free Weights', tag: 'Hypertrophy', url: '/src/assets/images/gym_iron_forge_1798098702582.jpg' },
  { label: 'Cardio & Rowing Floor', tag: 'Endurance', url: '/src/assets/images/gym_cardio_zone_1798138412952.jpg' },
  { label: 'Functional & Boxing Zone', tag: 'Conditioning', url: '/src/assets/images/gym_functional_box_1798138411226.jpg' },
  { label: 'Sunlit Turf Studio', tag: 'Mobility', url: '/src/assets/images/gym_pulse_studio_1798098704430.jpg' },
  { label: 'Recovery & Zen Suite', tag: 'Recovery', url: '/src/assets/images/gym_zen_recovery_1798098704032.jpg' },
];

const TRAINERS = [
  {
    name: 'Vikram Rao',
    role: 'Head of Strength & Performance',
    experience: '10+ yrs experience · CSCS',
    specialty: 'Barbell Strength & Hypertrophy',
    image: '/src/assets/images/trainer_strength_coach.jpg',
  },
  {
    name: 'Ananya Nair',
    role: 'Athletic Conditioning Director',
    experience: '8+ yrs experience · CrossFit L2',
    specialty: 'Metabolic Conditioning & HIIT',
    image: '/src/assets/images/trainer_conditioning_coach.jpg',
  },
  {
    name: 'Rohan Kapoor',
    role: 'Mobility & Nutrition Lead',
    experience: '9+ yrs experience · Precision Nutrition',
    specialty: 'Recovery Protocols & Macro Coaching',
    image: '/src/assets/images/trainer_mobility_coach.jpg',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'Managing member photos, start dates, due dates, and daily QR check-ins in one dashboard cut our front-desk admin work in half.',
    author: 'Karthik Deshmukh',
    role: 'Club Owner · Bengaluru',
  },
  {
    quote:
      'Having my membership pass, renewal countdown, meal targets, and coach guidance inside one clean dark app feels effortless every morning.',
    author: 'Meera Iyer',
    role: 'Strength Member · Mumbai',
  },
  {
    quote:
      'Automated 5-day and 1-day renewal alerts combined with verified Razorpay billing helped our studio eliminate missed follow-ups.',
    author: 'Siddharth Menon',
    role: 'Founder · Kochi Performance Club',
  },
];

const CAPABILITY_ITEMS = [
  'Instant QR Check-In',
  'Razorpay Verified Billing',
  'Member Photo & Due-Date CRM',
  'Automated Renewal Reminders',
  'Role-Based Data Security',
  'Morning & Evening Batches',
  'Custom Nutrition & Macro Plans',
  'Audit-Logged Admin Console',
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
    { href: '#platform', label: 'Platform' },
    { href: '#spaces', label: 'Facilities' },
    { href: '#trainers', label: 'Coaches' },
    { href: '#pricing', label: 'Pricing' },
  ];

  return (
    <div ref={rootRef} className="min-h-screen bg-[#070908] text-zinc-100 overflow-x-clip">
      {/* Executive Glass Navigation */}
      <header className="sticky top-0 z-40 h-16 border-b border-white/[0.07] bg-[#070908]/80 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
          <a href="#top" className="shrink-0">
            <BrandLogo size="md" showSubtitle />
          </a>

          <nav className="hidden md:flex items-center gap-8 text-[13px] font-medium text-zinc-400">
            {navLinks.map((link) => (
              <a key={link.href} href={link.href} className="hover:text-white transition-colors">
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Admin
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <Button variant="ghost" size="sm" onClick={() => setAuthModalOpen(true)}>
              Sign in
            </Button>
            <Button size="sm" onClick={() => setAuthModalOpen(true)}>
              Get started
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden h-10 w-10 rounded-lg border border-white/12 bg-[#0E1110] flex items-center justify-center text-zinc-200 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="md:hidden absolute top-16 inset-x-0 bg-[#0A0D0C]/98 backdrop-blur-2xl border-b border-white/10 p-5 space-y-2.5"
          >
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2 text-sm font-medium text-zinc-200 hover:text-white"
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
              className="block py-2 text-sm font-medium text-zinc-200 hover:text-white"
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
              Sign in / Register
            </Button>
          </motion.div>
        )}
      </header>

      <main id="top" className="relative">
        {/* FULL-SCREEN CINEMATIC HERO — Photography Backdrop + Bold Typography + Studio 3D */}
        <section className="relative min-h-[calc(100svh-4rem)] flex items-center overflow-hidden">
          {/* Cinematic dark gym photography background */}
          <div className="pointer-events-none absolute inset-0">
            <img
              src={TRAINING_SPACES[0].url}
              alt=""
              aria-hidden="true"
              className="w-full h-full object-cover opacity-[0.18] scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#070908] via-[#070908]/92 to-[#070908]/75" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#070908]/60 via-transparent to-[#070908]" />
            <div className="absolute inset-0 bg-radial-neon opacity-80" />
          </div>

          <div className="relative max-w-7xl mx-auto w-full px-5 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-6 space-y-7">
              <div data-gsap="hero">
                <Badge variant="neon">
                  Premium Fitness Technology Platform
                </Badge>
              </div>

              <div data-gsap="hero" className="space-y-5">
                <h1
                  className="font-display text-4xl sm:text-5xl lg:text-[64px] font-semibold tracking-[-0.035em] leading-[1.03] text-white"
                  style={{ textWrap: 'balance' }}
                >
                  Elevate every rep.{' '}
                  <span className="text-[#A3E635]">Command every club.</span>
                </h1>
                <p className="text-base sm:text-[17px] text-zinc-300/85 leading-relaxed max-w-xl">
                  Built for elite gym owners and committed athletes. Track member profiles, photos,
                  due dates, live QR attendance, coaching plans, and verified Razorpay memberships
                  inside one calm, luxury dark platform.
                </p>
              </div>

              <div data-gsap="hero" className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-xl">
                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  type="button"
                  onClick={() => void signInWithGoogleAccount('owner')}
                  className="group rounded-xl bg-[#A3E635] hover:bg-[#BEF264] text-[#070908] p-4 text-left transition-colors shadow-lg shadow-[#A3E635]/10 cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-2">
                    <Building2 className="w-4 h-4" />
                    <ArrowUpRight className="w-4 h-4 opacity-70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                  <p className="text-sm font-semibold">Gym Owner Portal</p>
                  <p className="text-xs opacity-75 mt-0.5">15 days free, then ₹199/mo</p>
                </motion.button>

                <motion.button
                  whileHover={{ y: -2 }}
                  whileTap={{ scale: 0.99 }}
                  type="button"
                  onClick={() => void signInWithGoogleAccount('customer')}
                  className="group rounded-xl glass-card p-4 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-2">
                    <User className="w-4 h-4 text-[#A3E635]" />
                    <ArrowUpRight className="w-4 h-4 text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                  </div>
                  <p className="text-sm font-semibold text-white">Member Portal</p>
                  <p className="text-xs text-zinc-400 mt-0.5">15 days free, then ₹199/mo</p>
                </motion.button>
              </div>

              <div data-gsap="hero" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] text-zinc-400 pt-1">
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="text-zinc-200 underline decoration-white/25 underline-offset-4 hover:text-white hover:decoration-[#A3E635] transition-colors cursor-pointer"
                >
                  Continue with email
                </button>
                <a href="#pricing" className="hover:text-white transition-colors inline-flex items-center gap-1">
                  Explore membership plans
                  <ArrowRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>

            <div data-gsap="hero" className="lg:col-span-6">
              <HeroScene3D fallbackImageUrl={TRAINING_SPACES[0].url} />
            </div>
          </div>

          <a
            href="#platform"
            aria-label="Scroll to platform"
            className="hidden lg:flex absolute bottom-6 left-1/2 -translate-x-1/2 h-9 w-9 rounded-full border border-white/15 bg-[#0E1110]/70 backdrop-blur-md items-center justify-center text-zinc-400 hover:text-white hover:border-[#A3E635]/50 transition-colors animate-bounce"
          >
            <ChevronDown className="w-4 h-4" />
          </a>
        </section>

        {/* Subtle Capability Marquee */}
        <div className="border-y border-white/[0.06] bg-[#0B0E0D]/80 py-3.5 overflow-hidden select-none">
          <div className="brand-marquee-track items-center gap-10 pr-10">
            {[...CAPABILITY_ITEMS, ...CAPABILITY_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-3 text-xs font-medium tracking-wide text-zinc-400 whitespace-nowrap"
              >
                <span className="h-1 w-1 rounded-full bg-[#A3E635]/70" />
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* Modern Gym Statistics */}
        <section className="border-b border-white/[0.06]">
          <div
            data-gsap="stagger-group"
            className="max-w-7xl mx-auto px-5 sm:px-8 py-12 grid grid-cols-2 lg:grid-cols-4 gap-8"
          >
            {[
              { label: 'Free trial for both roles', val: 15, prefix: '', suffix: ' Days' },
              { label: 'Owner & Member after trial', val: 199, prefix: '₹', suffix: '/mo' },
              { label: 'Role-isolated portals', val: 3, prefix: '', suffix: '' },
              { label: 'Payment encryption standard', val: 256, prefix: '', suffix: '-bit' },
            ].map((stat) => (
              <div key={stat.label} data-gsap="stagger-item" className="space-y-1.5">
                <p className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight">
                  <AnimatedCounter value={stat.val} prefix={stat.prefix} suffix={stat.suffix} />
                </p>
                <p className="text-xs sm:text-[13px] text-zinc-400">{stat.label}</p>
              </div>
            ))}
          </div>
        </section>

        {/* PLATFORM — Executive Bento Showcase */}
        <section id="platform" className="max-w-7xl mx-auto px-5 sm:px-8 py-24 space-y-14">
          <div data-gsap="reveal" className="max-w-2xl space-y-4">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A3E635]">
              Platform
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white leading-tight">
              Every detail engineered for clarity, speed, and retention.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400 leading-relaxed">
              Three purpose-built workspaces unify member tracking, attendance analytics, nutrition
              coaching, and secure billing under one consistent system.
            </p>
          </div>

          <div data-gsap="stagger-group" className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div
              data-gsap="stagger-item"
              className="md:col-span-7 glass-card rounded-2xl p-7 flex flex-col justify-between gap-7"
            >
              <div className="space-y-2.5 max-w-lg">
                <div className="w-9 h-9 rounded-lg bg-[#A3E635]/10 border border-[#A3E635]/20 flex items-center justify-center text-[#A3E635]">
                  <BarChart3 className="w-4.5 h-4.5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Revenue analytics &amp; member due-date tracking
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Monitor collected fees, pending renewals, member photos, ages, mobile numbers,
                  start dates, and due dates — with automated 5-day and 1-day alerts.
                </p>
              </div>
              <div className="rounded-xl bg-[#090C0B] border border-white/[0.06] p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-zinc-400 font-medium">Monthly Collection Trend</span>
                  <span className="text-[#A3E635] font-mono">Razorpay Verified</span>
                </div>
                <div className="grid grid-cols-6 items-end gap-2.5 h-20 pt-2">
                  {[38, 52, 46, 68, 79, 94].map((h, i) => (
                    <div
                      key={i}
                      className={`rounded-t-md transition-all ${
                        i === 5 ? 'bg-[#A3E635]' : 'bg-white/12 hover:bg-white/20'
                      }`}
                      style={{ height: `${h}%` }}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div
              data-gsap="stagger-item"
              className="md:col-span-5 glass-card rounded-2xl p-7 flex flex-col justify-between gap-7"
            >
              <div className="space-y-2.5">
                <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-zinc-200">
                  <Utensils className="w-4.5 h-4.5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Nutrition &amp; coaching blueprints
                </h3>
                <p className="text-sm text-zinc-400 leading-relaxed">
                  Assign personalized macro targets, hydration goals, and meal schedules directly to
                  members or plan tiers.
                </p>
              </div>
              <div className="space-y-3 rounded-xl bg-[#090C0B] border border-white/[0.06] p-4">
                {[
                  { label: 'Protein Target', pct: '82%' },
                  { label: 'Hydration Goal', pct: '74%' },
                  { label: 'Plan Adherence', pct: '91%' },
                ].map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-zinc-400">{row.label}</span>
                      <span className="font-mono text-zinc-200">{row.pct}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
                      <div className="h-full rounded-full bg-[#A3E635]" style={{ width: row.pct }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {[
              {
                title: 'Super Admin',
                icon: ShieldCheck,
                desc: 'Platform-wide analytics, security audit trails, webhook monitoring, and scheduled notification controls.',
                bullets: ['Role-enforced APIs', 'Append-only audit log', 'Integration health view'],
              },
              {
                title: 'Gym Owner',
                icon: Building2,
                desc: 'Manage member directory with photos, age, mobile, start & due dates, QR check-ins, and revenue charts.',
                bullets: ['Own-gym data isolation', 'CSV member export', 'Instant fee reminders'],
              },
              {
                title: 'Gym Member',
                icon: QrCode,
                desc: 'Discover verified gyms, start with 15 days free, scan QR for fast entry, and track streaks & nutrition.',
                bullets: ['Digital pass & countdown', 'Coach info & workouts', 'One-click renewal'],
              },
            ].map((role) => {
              const Icon = role.icon;
              return (
                <div
                  key={role.title}
                  data-gsap="stagger-item"
                  className="md:col-span-4 glass-card rounded-2xl p-6 flex flex-col justify-between gap-6 transition-transform duration-300 hover:-translate-y-0.5"
                >
                  <div className="space-y-3">
                    <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-[#A3E635]">
                      <Icon className="w-4.5 h-4.5" />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white">{role.title}</h3>
                    <p className="text-sm text-zinc-400 leading-relaxed">{role.desc}</p>
                  </div>
                  <ul className="space-y-2 border-t border-white/[0.06] pt-4">
                    {role.bullets.map((b) => (
                      <li key={b} className="text-xs text-zinc-300 flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-[#A3E635] shrink-0" />
                        {b}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* FACILITIES SHOWCASE */}
        <section id="spaces" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-10">
          <div data-gsap="reveal" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A3E635]">
                Facilities
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white">
                Six disciplines. One architectural standard.
              </h2>
            </div>
            <p className="text-sm text-zinc-400">Strength, conditioning, turf &amp; recovery</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {TRAINING_SPACES.map((space) => (
              <figure
                key={space.url}
                data-gsap="reveal"
                className="group relative rounded-2xl overflow-hidden border border-white/[0.08] bg-[#0E1110] aspect-[4/3]"
              >
                <div data-gsap="parallax" className="w-full h-full">
                  <SmartImage
                    src={space.url}
                    alt={space.label}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                  />
                </div>
                <div className="absolute inset-0 bg-gradient-to-t from-[#070908]/92 via-[#070908]/18 to-transparent" />
                <figcaption className="absolute bottom-4 left-4 right-4">
                  <p className="text-[11px] font-medium text-[#A3E635]">{space.tag}</p>
                  <p className="font-display text-base font-semibold text-white mt-0.5">
                    {space.label}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* TRAINER PROFILES — Editorial Luxury Coaching Roster */}
        <section id="trainers" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-12">
          <div data-gsap="reveal" className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="space-y-3 max-w-xl">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A3E635]">
                Coaching Team
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white">
                Guided by certified performance specialists.
              </h2>
            </div>
            <p className="text-sm text-zinc-400">Strength · Conditioning · Mobility</p>
          </div>

          <div data-gsap="stagger-group" className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {TRAINERS.map((trainer) => (
              <motion.article
                key={trainer.name}
                data-gsap="stagger-item"
                whileHover={{ y: -4 }}
                transition={{ duration: 0.25 }}
                className="group rounded-2xl overflow-hidden glass-card flex flex-col"
              >
                <div className="relative aspect-[3/4] overflow-hidden bg-[#0E1110]">
                  <img
                    src={trainer.image}
                    alt={`${trainer.name} — ${trainer.role}`}
                    className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-[1.03]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#070908]/90 via-transparent to-transparent" />
                  <div className="absolute bottom-4 left-4 right-4">
                    <p className="text-[11px] font-medium text-[#A3E635]">{trainer.specialty}</p>
                    <h3 className="font-display text-xl font-semibold text-white mt-0.5">
                      {trainer.name}
                    </h3>
                  </div>
                </div>
                <div className="p-5 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-zinc-200">{trainer.role}</p>
                    <p className="text-xs text-zinc-500 mt-0.5">{trainer.experience}</p>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </section>

        {/* PRICING — Clean Executive Plans (Preserving Existing Logic) */}
        <section id="pricing" className="max-w-7xl mx-auto px-5 sm:px-8 py-24 space-y-12">
          <div data-gsap="reveal" className="text-center max-w-2xl mx-auto space-y-3.5">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A3E635]">
              Membership Pricing
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white">
              Start free for 15 days. Scale transparently.
            </h2>
            <p className="text-sm sm:text-base text-zinc-400">
              All amounts are validated server-side and activated strictly after verified Razorpay
              payment confirmation.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#0E1110] px-3 py-1 text-[11px] text-zinc-400">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  config?.razorpayConfigured ? 'bg-[#A3E635]' : 'bg-amber-400'
                }`}
              />
              Razorpay Gateway:{' '}
              <span className="text-zinc-200 font-medium">
                {config?.mode === 'live'
                  ? 'Live'
                  : config?.mode === 'test'
                    ? 'Test mode'
                    : 'Awaiting credentials'}
              </span>
            </div>
          </div>

          <div
            data-gsap="stagger-group"
            className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto"
          >
            {AUTHORITATIVE_PLANS.map((plan) => {
              const isOwner = plan.code === 'owner_monthly';
              return (
                <motion.div
                  key={plan.code}
                  data-gsap="stagger-item"
                  whileHover={{ y: -3 }}
                  transition={{ duration: 0.22 }}
                  className={`rounded-2xl p-8 flex flex-col justify-between gap-8 transition-colors ${
                    isOwner
                      ? 'bg-[#101513] border border-[#A3E635]/40 shadow-[0_20px_60px_-24px_rgba(163,230,53,0.22)]'
                      : 'glass-card'
                  }`}
                >
                  <div className="space-y-6">
                    <div className="flex items-center justify-between gap-3">
                      <Badge variant={isOwner ? 'neon' : 'subtle'}>
                        {isOwner ? 'Gym Owners' : 'Members'}
                      </Badge>
                      <span className="text-xs font-mono text-[#A3E635]">
                        {plan.trialDays} days free
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-white">{plan.name}</h3>
                      <p className="text-sm text-zinc-400 mt-1.5 leading-relaxed">
                        {plan.description}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="font-display text-5xl font-semibold tracking-tight text-white tabular-nums">
                        ₹{plan.priceInr}
                      </span>
                      <span className="text-sm text-zinc-400">{plan.intervalLabel}</span>
                    </div>
                    <ul className="space-y-3 border-t border-white/[0.08] pt-6">
                      {plan.features.map((feat) => (
                        <li key={feat} className="text-sm text-zinc-300 flex items-center gap-2.5">
                          <Check className="w-4 h-4 text-[#A3E635] shrink-0" />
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
                    <CreditCard className="w-4 h-4 shrink-0" />
                    <span>Start {plan.trialDays}-day free trial</span>
                  </Button>
                </motion.div>
              );
            })}
          </div>
        </section>

        {/* TESTIMONIALS — Restrained Community Voices */}
        <section id="stories" className="max-w-7xl mx-auto px-5 sm:px-8 py-20 space-y-12">
          <div data-gsap="reveal" className="text-center max-w-2xl mx-auto space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#A3E635]">
              Community Voices
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white">
              Built for owners who care about craft.
            </h2>
          </div>

          <div data-gsap="stagger-group" className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {TESTIMONIALS.map((item) => (
              <figure
                key={item.author}
                data-gsap="stagger-item"
                className="glass-card rounded-2xl p-7 flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Quote className="w-5 h-5 text-[#A3E635]/70" />
                    <div className="flex gap-0.5 text-[#A3E635]" aria-label="5 out of 5 stars">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Star key={i} className="w-3.5 h-3.5 fill-current" />
                      ))}
                    </div>
                  </div>
                  <blockquote className="text-sm text-zinc-300 leading-relaxed">
                    “{item.quote}”
                  </blockquote>
                </div>
                <figcaption className="border-t border-white/[0.07] pt-4">
                  <p className="text-sm font-semibold text-white">{item.author}</p>
                  <p className="text-xs text-zinc-500 mt-0.5">{item.role}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* SECURITY & RELIABILITY */}
        <section id="security" className="max-w-7xl mx-auto px-5 sm:px-8 pb-24">
          <div
            data-gsap="reveal"
            className="glass-card rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10"
          >
            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-[#A3E635]">
                <Lock className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                Strict data isolation
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Row Level Security keeps every gym owner, member, and admin strictly scoped to their
                authorized records with rate limiting and immutable audit logs.
              </p>
            </div>

            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-[#A3E635]">
                <CreditCard className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                Verified payment integrity
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Server-side signature verification and duplicate-webhook protection guarantee that
                memberships activate only after confirmed transactions.
              </p>
            </div>

            <div className="space-y-3">
              <div className="w-9 h-9 rounded-lg bg-white/[0.05] border border-white/10 flex items-center justify-center text-[#A3E635]">
                <Bell className="w-4.5 h-4.5" />
              </div>
              <h3 className="font-display text-lg font-semibold text-white">
                Automated lifecycle alerts
              </h3>
              <p className="text-sm text-zinc-400 leading-relaxed">
                Deduplicated in-app and email notifications cover purchases, activations, 5-day and
                1-day reminders, expiries, renewals, and failed payments.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Executive Footer with Exact Legal Notice */}
      <footer className="border-t border-white/[0.08] bg-[#070908] py-12 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <BrandLogo size="sm" showSubtitle />
            <div className="flex flex-wrap items-center justify-center gap-6 text-[13px] font-medium text-zinc-400">
              <a href="#platform" className="hover:text-white transition-colors">Platform</a>
              <a href="#spaces" className="hover:text-white transition-colors">Facilities</a>
              <a href="#trainers" className="hover:text-white transition-colors">Coaches</a>
              <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
              <button
                type="button"
                onClick={onOpenAdmin}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>

          <div className="border-t border-white/[0.06] pt-6 space-y-2.5 text-center">
            <p className="text-xs sm:text-[13px] font-medium text-zinc-200">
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
                className="hover:text-white transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
              <span className="text-zinc-700">|</span>
              <button
                type="button"
                onClick={() => setLegalTab('terms')}
                className="hover:text-white transition-colors cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
              <span className="text-zinc-700">|</span>
              <button
                type="button"
                onClick={() => setLegalTab('contact')}
                className="hover:text-white transition-colors cursor-pointer"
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
