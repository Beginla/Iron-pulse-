import { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Bell,
  Building2,
  Check,
  ChevronDown,
  Clock,
  CreditCard,
  Dumbbell,
  Flame,
  HeartPulse,
  Lock,
  Mail,
  MapPin,
  Menu,
  Phone,
  QrCode,
  Quote,
  Send,
  ShieldCheck,
  Star,
  Target,
  Trophy,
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
import { Input } from './ui/input';

const HERO_ARENA_URL = '/src/assets/images/hero_arena_blue.jpg';
const ABOUT_BARBELL_URL = '/src/assets/images/about_barbell_detail.jpg';
const TRAINING_TURF_URL = '/src/assets/images/training_turf_bay.jpg';

const TRAINING_SPACES = [
  {
    label: 'Performance Arena',
    tag: 'Strength',
    desc: 'Competition racks, calibrated plates, and spacious lifting lanes built for progressive overload.',
    url: HERO_ARENA_URL,
  },
  {
    label: 'Strength & Free Weights',
    tag: 'Hypertrophy',
    desc: 'Complete dumbbell range, specialty bars, and biomechanical plate-loaded machines.',
    url: ABOUT_BARBELL_URL,
  },
  {
    label: 'Cardio & Rowing Floor',
    tag: 'Endurance',
    desc: 'Curved treadmills, ergometers, and zone-based conditioning decks for metabolic capacity.',
    url: '/src/assets/images/gym_cardio_zone_1798138412952.jpg',
  },
  {
    label: 'Functional & Turf Bay',
    tag: 'Conditioning',
    desc: 'Black indoor sprint turf, kettlebell racks, pull-up rigs, and sled conditioning lanes.',
    url: TRAINING_TURF_URL,
  },
  {
    label: 'Sunlit Turf Studio',
    tag: 'Mobility',
    desc: 'Open turf floor dedicated to athletic warm-ups, core work, and guided movement sessions.',
    url: '/src/assets/images/gym_pulse_studio_1798098704430.jpg',
  },
  {
    label: 'Recovery & Zen Suite',
    tag: 'Recovery',
    desc: 'Quiet decompression space engineered to restore range of motion and sustain consistency.',
    url: '/src/assets/images/gym_zen_recovery_1798098704032.jpg',
  },
];

const PERSONAL_TRAINING_SERVICES = [
  {
    title: '1-on-1 Strength Coaching',
    icon: Dumbbell,
    desc: 'Structured barbell & hypertrophy programming tailored to your lifting mechanics and weekly schedule.',
    points: ['Form & technique audits', 'Progressive overload tracking', 'Weekly check-ins'],
  },
  {
    title: 'Body Recomposition & Macros',
    icon: Utensils,
    desc: 'Data-backed nutrition blueprints with daily calorie, protein, and hydration targets inside the member app.',
    points: ['Custom meal structures', 'Protein & macro targets', 'Adherence monitoring'],
  },
  {
    title: 'Athletic Conditioning',
    icon: Flame,
    desc: 'Energy-system development combining interval work, sled conditioning, and measurable stamina goals.',
    points: ['Heart-rate zone blocks', 'Speed & agility drills', 'Performance benchmarks'],
  },
  {
    title: 'Mobility & Recovery',
    icon: HeartPulse,
    desc: 'Joint health, posture restoration, and active recovery sessions to keep you training pain-free.',
    points: ['Movement screening', 'Mobility flows', 'Recovery load pacing'],
  },
];

const COACHING_DISCIPLINES = [
  {
    role: 'Head Strength Coach',
    specialty: 'Powerbuilding & Hypertrophy',
    experience: 'Verified Gym Upload',
    desc: 'Partner gyms upload their real head coach photo, experience, and direct mobile number so enrolled members stay connected.',
    icon: Dumbbell,
  },
  {
    role: 'Conditioning Specialist',
    specialty: 'Endurance & HIIT Programming',
    experience: 'Direct Call Support',
    desc: 'Structured morning and evening batch leadership with instant QR attendance tracking and progress check-ins.',
    icon: Activity,
  },
  {
    role: 'Nutrition & Recovery Lead',
    specialty: 'Macros & Mobility Plans',
    experience: 'In-App Blueprints',
    desc: 'Assign individualized diet plans and hydration goals directly to member passes for measurable transformation.',
    icon: Target,
  },
];

const ACHIEVEMENTS = [
  { label: 'Free trial for both roles', val: 15, prefix: '', suffix: ' Days', icon: Award },
  { label: 'Owner & Member after trial', val: 199, prefix: '₹', suffix: '/mo', icon: Trophy },
  { label: 'Role-isolated portals', val: 3, prefix: '', suffix: '', icon: ShieldCheck },
  { label: 'Payment encryption standard', val: 256, prefix: '', suffix: '-bit', icon: Lock },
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
      'Having my membership pass, renewal countdown, meal targets, and coach phone number in one place makes every morning session effortless.',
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
  const { gyms, signInWithGoogleAccount, setAuthModalOpen, notify } = useApp();
  const rootRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [heroView, setHeroView] = useState<'photo' | '3d'>('photo');
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab>(null);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);
  const [contactErrors, setContactErrors] = useState<{
    name?: string;
    email?: string;
    message?: string;
  }>({});
  const [activeSection, setActiveSection] = useState<string>('');
  const [scrollProgress, setScrollProgress] = useState(0);

  useGsapReveal(rootRef);

  useEffect(() => {
    void fetchConfigStatus().then(setConfig);
  }, []);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / scrollable)));
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    const sectionIds = ['about', 'facilities', 'training', 'trainers', 'pricing', 'contact'];
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));
    if (sections.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]?.target?.id) {
          setActiveSection(`#${visible[0].target.id}`);
        }
      },
      { rootMargin: '-28% 0px -58% 0px', threshold: [0.1, 0.25, 0.5] },
    );

    sections.forEach((sec) => observer.observe(sec));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const realTrainers = useMemo(() => {
    return gyms
      .filter((g) => g.published && (g.trainerName?.trim() || g.trainerPhotoUrl?.trim()))
      .slice(0, 6)
      .map((g) => ({
        gymId: g.id,
        gymName: g.name,
        city: g.city,
        name: g.trainerName?.trim() || `${g.name} Head Coach`,
        photoUrl: g.trainerPhotoUrl || '',
        phone: g.trainerPhone || '',
        experience: g.trainerExperience || 'Certified Coach',
        bio: g.trainerBio || 'Dedicated coaching, batch supervision, and personalized progress tracking.',
      }));
  }, [gyms]);

  const navLinks = [
    { href: '#about', label: 'About' },
    { href: '#facilities', label: 'Facilities' },
    { href: '#training', label: 'Training' },
    { href: '#trainers', label: 'Trainers' },
    { href: '#pricing', label: 'Pricing' },
    { href: '#contact', label: 'Contact' },
  ];

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; email?: string; message?: string } = {};
    if (!contactName.trim()) {
      nextErrors.name = 'Please enter your full name.';
    }
    if (!contactEmail.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      nextErrors.email = 'Enter a valid email address (e.g. name@domain.com).';
    }
    if (!contactMessage.trim()) {
      nextErrors.message = 'Please add a short message so our team can help.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setContactErrors(nextErrors);
      notify('Please fix the highlighted contact fields.', 'error');
      return;
    }
    setContactErrors({});
    setContactSent(true);
    notify('Inquiry received! Our team will reach out shortly.', 'success');
    setContactName('');
    setContactEmail('');
    setContactPhone('');
    setContactMessage('');
    window.setTimeout(() => setContactSent(false), 5000);
  };

  return (
    <div ref={rootRef} className="min-h-screen bg-[#05070D] text-white overflow-x-clip">
      <a
        href="#top"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-[#0066FF] focus:px-4 focus:py-2 focus:text-xs focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* Sticky Glass Navigation */}
      <header className="sticky top-0 z-40 h-16 border-b border-[#1C2B45]/90 bg-[#05070D]/85 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto h-full px-5 sm:px-8 flex items-center justify-between gap-4">
          <a href="#top" className="shrink-0">
            <BrandLogo size="md" showSubtitle />
          </a>

          <nav aria-label="Main navigation" className="hidden lg:flex items-center gap-7 text-[13px] font-medium text-[#A7B2C5]">
            {navLinks.map((link) => {
              const isActive = activeSection === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={isActive ? 'true' : undefined}
                  className={`relative py-1 transition-colors ${
                    isActive ? 'text-white' : 'hover:text-[#00A3FF]'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute left-0 right-0 -bottom-[20px] h-[2px] rounded-full bg-gradient-to-r from-[#0066FF] to-[#00A3FF]"
                    />
                  )}
                </a>
              );
            })}
            <button
              type="button"
              onClick={onOpenAdmin}
              className="py-1 hover:text-[#00A3FF] transition-colors cursor-pointer"
            >
              Admin
            </button>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <Button variant="ghost" size="sm" onClick={() => setAuthModalOpen(true)}>
              Sign in
            </Button>
            <Button size="sm" onClick={() => setAuthModalOpen(true)}>
              Join Now
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden h-10 w-10 rounded-lg border border-[#1C2B45] bg-[#0B1020] flex items-center justify-center text-white cursor-pointer"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Scroll Progress Hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden"
        >
          <div
            className="h-full origin-left bg-gradient-to-r from-[#0066FF] via-[#168BFF] to-[#00A3FF] transition-transform duration-75"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <motion.div
            id="mobile-nav-drawer"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18 }}
            className="md:hidden absolute top-16 inset-x-0 bg-[#0B1020]/98 backdrop-blur-2xl border-b border-[#1C2B45] p-5 space-y-1.5 shadow-2xl"
          >
            {navLinks.map((link) => {
              const isActive = activeSection === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  aria-current={isActive ? 'true' : undefined}
                  className={`block py-2 px-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#0066FF]/15 text-[#00A3FF]'
                      : 'text-[#A7B2C5] hover:text-white hover:bg-white/5'
                  }`}
                >
                  {link.label}
                </a>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="block w-full text-left py-2 px-2 rounded-lg text-sm font-medium text-[#A7B2C5] hover:text-white hover:bg-white/5"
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
              Join Now / Sign in
            </Button>
          </motion.div>
        )}
      </header>

      <main id="top" className="relative">
        {/* 1. PREMIUM ANIMATED HERO SECTION */}
        <section className="relative min-h-[calc(100svh-4rem)] flex items-center overflow-hidden">
          {/* Full-bleed photorealistic architectural gym background */}
          <div className="pointer-events-none absolute inset-0">
            <SmartImage
              src={HERO_ARENA_URL}
              alt=""
              className="w-full h-full object-cover opacity-[0.42] scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-[#05070D] via-[#05070D]/86 to-[#05070D]/52" />
            <div className="absolute inset-0 bg-gradient-to-b from-[#05070D]/60 via-transparent to-[#05070D]" />
          </div>

          <div className="relative max-w-7xl mx-auto w-full px-5 sm:px-8 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 space-y-6">
              <div data-gsap="hero">
                <Badge variant="neon">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#00A3FF]" />
                  India&apos;s Connected Gym Platform
                </Badge>
              </div>

              <div data-gsap="hero" className="space-y-4">
                <h1
                  className="font-display text-4xl sm:text-5xl lg:text-[60px] font-semibold tracking-[-0.03em] leading-[1.05] text-white"
                  style={{ textWrap: 'balance' }}
                >
                  Built for serious training.{' '}
                  <span className="text-[#00A3FF]">Made simple to run.</span>
                </h1>
                <p className="text-base sm:text-[17px] text-[#A7B2C5] leading-relaxed max-w-xl">
                  Train across partner clubs with a digital pass, direct coach access, and daily
                  nutrition targets—or manage your gym with member photos, due-date tracking, QR
                  check-ins, and Razorpay billing.
                </p>
              </div>

              {/* Clean primary CTA hierarchy */}
              <div data-gsap="hero" className="flex flex-wrap items-center gap-3 pt-1">
                <Button size="lg" onClick={() => setAuthModalOpen(true)} className="px-7">
                  Join Now
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <a
                  href="#pricing"
                  className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-lg text-sm font-semibold border border-[#1C2B45] bg-[#10182A]/85 backdrop-blur-md text-white hover:border-[#00A3FF]/55 hover:bg-[#142038] transition-all"
                >
                  Explore Membership
                </a>
              </div>

              {/* Subtle quick Google portal entry row */}
              <div data-gsap="hero" className="pt-2 border-t border-white/10 max-w-md space-y-2.5">
                <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-[#A7B2C5]/80">
                  Instant Google Sign-In · 15 days free, then ₹199/mo
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => void signInWithGoogleAccount('owner')}
                    className="group inline-flex items-center gap-2 rounded-lg border border-[#1C2B45] bg-[#10182A]/85 hover:border-[#00A3FF]/60 hover:bg-[#142038] px-3.5 py-2 text-xs font-semibold text-white transition-all cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5 text-[#00A3FF]" />
                    Gym Owner Portal
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#A7B2C5] group-hover:text-white transition-colors" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void signInWithGoogleAccount('customer')}
                    className="group inline-flex items-center gap-2 rounded-lg border border-[#1C2B45] bg-[#10182A]/85 hover:border-[#00A3FF]/60 hover:bg-[#142038] px-3.5 py-2 text-xs font-semibold text-white transition-all cursor-pointer"
                  >
                    <User className="w-3.5 h-3.5 text-[#00A3FF]" />
                    Member Portal
                    <ArrowUpRight className="w-3.5 h-3.5 text-[#A7B2C5] group-hover:text-white transition-colors" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Showcase: Photorealistic Gym View (Default) + Interactive PBR 3D Equipment Toggle */}
            <div data-gsap="hero" className="lg:col-span-6">
              <div className="relative rounded-2xl overflow-hidden border border-[#1C2B45] bg-[#0B1020] h-[360px] sm:h-[430px] lg:h-[490px] shadow-[0_30px_80px_-34px_rgba(0,0,0,0.9)]">
                {/* Clean Photo / 3D toggle pill */}
                <div className="absolute top-4 right-4 z-20 inline-flex items-center rounded-lg border border-[#1C2B45] bg-[#05070D]/80 backdrop-blur-md p-0.5 text-[11px] font-medium">
                  <button
                    type="button"
                    onClick={() => setHeroView('photo')}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      heroView === 'photo'
                        ? 'bg-[#0066FF] text-white'
                        : 'text-[#A7B2C5] hover:text-white'
                    }`}
                  >
                    Studio Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroView('3d')}
                    className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer ${
                      heroView === '3d'
                        ? 'bg-[#0066FF] text-white'
                        : 'text-[#A7B2C5] hover:text-white'
                    }`}
                  >
                    3D Equipment
                  </button>
                </div>

                {heroView === 'photo' ? (
                  <div className="relative w-full h-full">
                    <SmartImage
                      src={ABOUT_BARBELL_URL}
                      alt="Calibrated barbell and matte bumper plates inside MAX FITNESS strength floor"
                      className="w-full h-full object-cover transition-transform duration-700 hover:scale-[1.03]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#05070D]/92 via-[#05070D]/15 to-transparent" />
                    <div className="absolute bottom-4 left-4 right-4 glass-panel rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-[11px] font-mono uppercase tracking-wider text-[#00A3FF]">
                          Flagship Floor · Calibrated Steel
                        </p>
                        <p className="text-sm font-semibold text-white mt-0.5">
                          Morning &amp; Evening Batches · Instant QR Check-In
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-[#00A3FF]/30 bg-[#0066FF]/15 px-2.5 py-1 text-[11px] font-medium text-[#7CC4FF]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#00A3FF]" />
                        Open Daily
                      </span>
                    </div>
                  </div>
                ) : (
                  <HeroScene3D fallbackImageUrl={ABOUT_BARBELL_URL} />
                )}
              </div>
            </div>
          </div>

          <a
            href="#achievements"
            aria-label="Scroll to achievements"
            className="hidden lg:flex absolute bottom-6 left-1/2 -translate-x-1/2 h-8 w-8 rounded-full border border-[#1C2B45] bg-[#0B1020]/70 backdrop-blur-md items-center justify-center text-[#A7B2C5] hover:text-white hover:border-[#00A3FF]/60 transition-colors"
          >
            <ChevronDown className="w-4 h-4" />
          </a>
        </section>

        {/* Subtle Capability Marquee */}
        <div className="border-y border-[#1C2B45]/80 bg-[#0B1020]/90 py-3.5 overflow-hidden select-none">
          <div className="brand-marquee-track items-center gap-10 pr-10">
            {[...CAPABILITY_ITEMS, ...CAPABILITY_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="inline-flex items-center gap-3 text-xs font-medium tracking-wide text-[#A7B2C5] whitespace-nowrap"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#00A3FF]" />
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* 2. FITNESS ACHIEVEMENTS & STATS */}
        <section id="achievements" className="bg-[#0B1020]/50 border-b border-[#1C2B45]/70">
          <div
            data-gsap="stagger-group"
            className="max-w-7xl mx-auto px-5 sm:px-8 py-14 grid grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {ACHIEVEMENTS.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  key={stat.label}
                  data-gsap="stagger-item"
                  className="glass-card rounded-2xl p-5 sm:p-6 space-y-3"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#0066FF]/15 border border-[#00A3FF]/25 flex items-center justify-center text-[#00A3FF]">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <p className="font-display text-3xl sm:text-4xl font-semibold text-white tracking-tight tabular-nums">
                    <AnimatedCounter value={stat.val} prefix={stat.prefix} suffix={stat.suffix} />
                  </p>
                  <p className="text-xs sm:text-[13px] text-[#A7B2C5]">{stat.label}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. ABOUT THE GYM & PLATFORM */}
        <section id="about" className="max-w-7xl mx-auto px-5 sm:px-8 py-24 space-y-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div data-gsap="reveal" className="lg:col-span-6 relative">
              <div className="relative rounded-2xl overflow-hidden border border-[#1C2B45] bg-[#10182A] aspect-[4/3] shadow-[0_24px_60px_-30px_rgba(0,102,255,0.35)]">
                <SmartImage
                  src={TRAINING_TURF_URL}
                  alt="MAX FITNESS indoor sprint turf, kettlebell racks, and pull-up rig"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#05070D]/85 via-transparent to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 glass-panel rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-mono uppercase tracking-wider text-[#00A3FF]">
                      Performance Standard
                    </p>
                    <p className="font-display text-base font-semibold text-white mt-0.5">
                      Built for consistency, strength &amp; longevity
                    </p>
                  </div>
                  <div className="w-10 h-10 rounded-lg bg-[#0066FF]/20 border border-[#00A3FF]/30 flex items-center justify-center text-[#00A3FF] shrink-0">
                    <Trophy className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </div>

            <div data-gsap="reveal" className="lg:col-span-6 space-y-6">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00A3FF]">
                About MAX FITNESS
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white leading-tight">
                Where architectural training spaces meet precision technology.
              </h2>
              <p className="text-sm sm:text-base text-[#A7B2C5] leading-relaxed">
                MAX FITNESS brings elite strength conditioning together with a unified digital
                operating system. Members get effortless access passes, trainer contact details,
                workout streaks, and nutrition blueprints—while gym owners manage photos, plans,
                due dates, and Razorpay billing with zero spreadsheets.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-1">
                {[
                  { title: 'Verified Security', desc: 'Row-level data isolation & encrypted billing' },
                  { title: 'Real-Time QR Entry', desc: 'Rotating desk codes with instant check-in logs' },
                  { title: 'Member CRM & Photos', desc: 'Track age, mobile, start date & due date' },
                  { title: 'Coach Accountability', desc: 'Direct trainer profiles & macro planning' },
                ].map((item) => (
                  <div
                    key={item.title}
                    className="rounded-xl border border-[#1C2B45] bg-[#10182A]/75 p-4"
                  >
                    <p className="text-sm font-semibold text-white flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#00A3FF] shrink-0" />
                      {item.title}
                    </p>
                    <p className="text-xs text-[#A7B2C5] mt-1">{item.desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Platform Bento Overview */}
          <div data-gsap="stagger-group" className="grid grid-cols-1 md:grid-cols-12 gap-5">
            <div
              data-gsap="stagger-item"
              className="md:col-span-7 glass-card rounded-2xl p-7 flex flex-col justify-between gap-7"
            >
              <div className="space-y-2.5 max-w-lg">
                <div className="w-9 h-9 rounded-lg bg-[#0066FF]/15 border border-[#00A3FF]/25 flex items-center justify-center text-[#00A3FF]">
                  <BarChart3 className="w-4.5 h-4.5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Revenue analytics &amp; member due-date tracking
                </h3>
                <p className="text-sm text-[#A7B2C5] leading-relaxed">
                  Monitor collected fees, pending renewals, member photos, ages, mobile numbers,
                  start dates, and due dates — with automated 5-day and 1-day alerts.
                </p>
              </div>
              <div className="rounded-xl bg-[#05070D]/90 border border-[#1C2B45] p-5 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#A7B2C5] font-medium">Monthly Collection Trend</span>
                  <span className="text-[#00A3FF] font-mono">Razorpay Verified</span>
                </div>
                <div className="grid grid-cols-6 items-end gap-2.5 h-20 pt-2">
                  {[38, 52, 46, 68, 79, 94].map((h, i) => (
                    <div
                      key={i}
                      className={`rounded-t-md transition-all ${
                        i === 5
                          ? 'bg-gradient-to-t from-[#0066FF] to-[#00A3FF] shadow-[0_0_16px_rgba(0,163,255,0.4)]'
                          : 'bg-[#1C2B45] hover:bg-[#168BFF]/55'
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
                <div className="w-9 h-9 rounded-lg bg-[#0066FF]/15 border border-[#00A3FF]/25 flex items-center justify-center text-[#00A3FF]">
                  <Utensils className="w-4.5 h-4.5" />
                </div>
                <h3 className="font-display text-xl font-semibold text-white">
                  Nutrition &amp; coaching blueprints
                </h3>
                <p className="text-sm text-[#A7B2C5] leading-relaxed">
                  Assign personalized macro targets, hydration goals, and meal schedules directly to
                  members or plan tiers.
                </p>
              </div>
              <div className="space-y-3 rounded-xl bg-[#05070D]/90 border border-[#1C2B45] p-4">
                {[
                  { label: 'Protein Target', pct: '82%' },
                  { label: 'Hydration Goal', pct: '74%' },
                  { label: 'Plan Adherence', pct: '91%' },
                ].map((row) => (
                  <div key={row.label} className="space-y-1.5">
                    <div className="flex justify-between text-xs">
                      <span className="text-[#A7B2C5]">{row.label}</span>
                      <span className="font-mono text-white">{row.pct}</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#1C2B45] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0066FF] to-[#00A3FF]"
                        style={{ width: row.pct }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 4. GYM FACILITIES SHOWCASE */}
        <section id="facilities" className="bg-[#0B1020]/45 border-y border-[#1C2B45]/70 py-24">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
            <div
              data-gsap="reveal"
              className="flex flex-col sm:flex-row sm:items-end justify-between gap-4"
            >
              <div className="space-y-3 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00A3FF]">
                  Gym Facilities
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white">
                  Six disciplines. One architectural standard.
                </h2>
              </div>
              <p className="text-sm text-[#A7B2C5]">Strength, conditioning, turf &amp; recovery</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {TRAINING_SPACES.map((space) => (
                <figure
                  key={space.url}
                  data-gsap="reveal"
                  className="group relative rounded-2xl overflow-hidden border border-[#1C2B45] hover:border-[#00A3FF]/50 bg-[#10182A] aspect-[4/3] transition-colors"
                >
                  <div data-gsap="parallax" className="w-full h-full">
                    <SmartImage
                      src={space.url}
                      alt={space.label}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                    />
                  </div>
                  <div className="absolute inset-0 bg-gradient-to-t from-[#05070D]/95 via-[#05070D]/30 to-transparent" />
                  <figcaption className="absolute bottom-4 left-4 right-4 space-y-1">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#00A3FF]">
                      {space.tag}
                    </p>
                    <p className="font-display text-base font-semibold text-white">{space.label}</p>
                    <p className="text-xs text-[#A7B2C5] line-clamp-2">{space.desc}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* 5. PERSONAL TRAINING SERVICES */}
        <section id="training" className="max-w-7xl mx-auto px-5 sm:px-8 py-24 space-y-12">
          <div data-gsap="reveal" className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00A3FF]">
              Personal Training
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white">
              Precision coaching built around your goals.
            </h2>
            <p className="text-sm sm:text-base text-[#A7B2C5] leading-relaxed">
              Structured strength, conditioning, nutrition, and recovery programs designed for
              steady, sustainable results.
            </p>
          </div>

          <div
            data-gsap="stagger-group"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
          >
            {PERSONAL_TRAINING_SERVICES.map((service) => {
              const Icon = service.icon;
              return (
                <div
                  key={service.title}
                  data-gsap="stagger-item"
                  className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-6 hover:-translate-y-1"
                >
                  <div className="space-y-3.5">
                    <div className="w-10 h-10 rounded-xl bg-[#0066FF]/15 border border-[#00A3FF]/30 flex items-center justify-center text-[#00A3FF]">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {service.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#A7B2C5] leading-relaxed">
                      {service.desc}
                    </p>
                  </div>
                  <ul className="space-y-2 border-t border-[#1C2B45] pt-4">
                    {service.points.map((pt) => (
                      <li key={pt} className="text-xs text-white/90 flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-[#00A3FF] shrink-0" />
                        {pt}
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        </section>

        {/* 6. PROFESSIONAL TRAINER PROFILES (Real Uploaded Trainers — No Fake Stock Headshots) */}
        <section id="trainers" className="bg-[#0B1020]/50 border-y border-[#1C2B45]/70 py-24">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
            <div
              data-gsap="reveal"
              className="flex flex-col md:flex-row md:items-end justify-between gap-4"
            >
              <div className="space-y-3 max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00A3FF]">
                  Trainer Profiles
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white">
                  {realTrainers.length > 0
                    ? 'Meet the verified coaches leading our clubs.'
                    : 'Real coaches, uploaded directly by gym owners.'}
                </h2>
                <p className="text-sm text-[#A7B2C5]">
                  {realTrainers.length > 0
                    ? 'Direct coach profiles published by gym owners inside MAX FITNESS.'
                    : 'No stock photos—every club publishes its real trainer portrait, credentials, and click-to-call mobile number for members.'}
                </p>
              </div>
              <Button variant="secondary" size="sm" onClick={() => setAuthModalOpen(true)}>
                <Building2 className="w-4 h-4 text-[#00A3FF]" />
                {realTrainers.length > 0 ? 'Add Your Gym Coach' : 'Upload Trainer Profile'}
              </Button>
            </div>

            {realTrainers.length > 0 ? (
              <div data-gsap="stagger-group" className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {realTrainers.map((trainer) => (
                  <div
                    key={trainer.gymId}
                    data-gsap="stagger-item"
                    className="glass-card rounded-2xl overflow-hidden flex flex-col"
                  >
                    <div className="relative h-64 bg-[#0B1020] flex items-center justify-center border-b border-[#1C2B45]">
                      {trainer.photoUrl ? (
                        <img
                          src={trainer.photoUrl}
                          alt={trainer.name}
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-2xl bg-[#0066FF]/20 border border-[#00A3FF]/35 flex items-center justify-center text-[#00A3FF]">
                          <User className="w-9 h-9" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#05070D]/80 via-transparent to-transparent" />
                      <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-2">
                        <Badge variant="neon">{trainer.experience}</Badge>
                        <span className="text-[11px] font-medium text-white/90 truncate">
                          {trainer.gymName}
                        </span>
                      </div>
                    </div>
                    <div className="p-6 flex-1 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <h3 className="font-display text-lg font-semibold text-white">
                          {trainer.name}
                        </h3>
                        <p className="text-xs text-[#00A3FF] font-medium">{trainer.city}</p>
                        <p className="text-sm text-[#A7B2C5] leading-relaxed line-clamp-3">
                          {trainer.bio}
                        </p>
                      </div>
                      {trainer.phone ? (
                        <a
                          href={`tel:${trainer.phone.replace(/[^\d+]/g, '')}`}
                          className="inline-flex items-center justify-center gap-2 h-10 rounded-lg border border-[#1C2B45] bg-[#0B1020] text-xs font-semibold text-white hover:border-[#00A3FF]/60 hover:text-[#00A3FF] transition-colors"
                        >
                          <Phone className="w-3.5 h-3.5" />
                          <span className="font-mono tabular-nums">{trainer.phone}</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setAuthModalOpen(true)}
                          className="inline-flex items-center justify-center gap-2 h-10 rounded-lg border border-[#1C2B45] bg-[#0B1020] text-xs font-medium text-[#A7B2C5] hover:border-[#00A3FF]/50 hover:text-white transition-colors cursor-pointer"
                        >
                          Sign in to view coach contact
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div data-gsap="stagger-group" className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {COACHING_DISCIPLINES.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.role}
                      data-gsap="stagger-item"
                      className="glass-card rounded-2xl p-7 flex flex-col justify-between gap-6"
                    >
                      <div className="space-y-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#0066FF]/25 to-[#00A3FF]/10 border border-[#00A3FF]/35 flex items-center justify-center text-[#00A3FF]">
                            <Icon className="w-6 h-6" />
                          </div>
                          <Badge variant="subtle">{item.experience}</Badge>
                        </div>
                        <div>
                          <h3 className="font-display text-lg font-semibold text-white">
                            {item.role}
                          </h3>
                          <p className="text-xs font-medium text-[#00A3FF] mt-0.5">
                            {item.specialty}
                          </p>
                        </div>
                        <p className="text-sm text-[#A7B2C5] leading-relaxed">{item.desc}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void signInWithGoogleAccount('owner')}
                        className="inline-flex items-center justify-between text-xs font-semibold text-white border-t border-[#1C2B45] pt-4 hover:text-[#00A3FF] transition-colors cursor-pointer"
                      >
                        <span>Publish your real trainer profile</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* 7. MEMBERSHIP PRICING */}
        <section id="pricing" className="max-w-7xl mx-auto px-5 sm:px-8 py-24 space-y-12">
          <div data-gsap="reveal" className="text-center max-w-2xl mx-auto space-y-3.5">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00A3FF]">
              Membership Pricing
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white">
              Start free for 15 days. Scale transparently.
            </h2>
            <p className="text-sm sm:text-base text-[#A7B2C5]">
              All amounts are validated server-side and activated strictly after verified Razorpay
              payment confirmation.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#1C2B45] bg-[#10182A] px-3.5 py-1.5 text-[11px] text-[#A7B2C5]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  config?.razorpayConfigured
                    ? 'bg-[#00A3FF] shadow-[0_0_8px_#00A3FF]'
                    : 'bg-[#168BFF]'
                }`}
              />
              Secured by Razorpay ·{' '}
              <span className="text-white font-medium">
                {config?.mode === 'live'
                  ? 'Live Checkout'
                  : config?.mode === 'test'
                    ? 'Test Mode Active'
                    : 'Server-Verified Billing'}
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
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.22 }}
                  className={`rounded-2xl p-8 flex flex-col justify-between gap-8 transition-all ${
                    isOwner
                      ? 'bg-gradient-to-b from-[#13203A] to-[#0B1020] border border-[#00A3FF]/55 shadow-[0_24px_65px_-22px_rgba(0,102,255,0.42)]'
                      : 'glass-card'
                  }`}
                >
                  <div className="space-y-6">
                    <div className="flex items-center justify-between gap-3">
                      <Badge variant={isOwner ? 'neon' : 'subtle'}>
                        {isOwner ? 'Gym Owners' : 'Members'}
                      </Badge>
                      <span className="text-xs font-mono text-[#00A3FF]">
                        {plan.trialDays} days free
                      </span>
                    </div>
                    <div>
                      <h3 className="font-display text-2xl font-semibold text-white">{plan.name}</h3>
                      <p className="text-sm text-[#A7B2C5] mt-1.5 leading-relaxed">
                        {plan.description}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span className="font-display text-5xl font-semibold tracking-tight text-white tabular-nums">
                        ₹{plan.priceInr}
                      </span>
                      <span className="text-sm text-[#A7B2C5]">{plan.intervalLabel}</span>
                    </div>
                    <ul className="space-y-3 border-t border-[#1C2B45] pt-6">
                      {plan.features.map((feat) => (
                        <li key={feat} className="text-sm text-white/90 flex items-center gap-2.5">
                          <Check className="w-4 h-4 text-[#00A3FF] shrink-0" />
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

        {/* 8. TESTIMONIALS */}
        <section id="testimonials" className="bg-[#0B1020]/45 border-y border-[#1C2B45]/70 py-24">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
            <div data-gsap="reveal" className="text-center max-w-2xl mx-auto space-y-3">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00A3FF]">
                Testimonials
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white">
                Trusted by clubs and athletes who demand craft.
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
                      <Quote className="w-5 h-5 text-[#00A3FF]/80" />
                      <div className="flex gap-0.5 text-[#00A3FF]" aria-label="5 out of 5 stars">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star key={i} className="w-3.5 h-3.5 fill-current" />
                        ))}
                      </div>
                    </div>
                    <blockquote className="text-sm text-white/90 leading-relaxed">
                      “{item.quote}”
                    </blockquote>
                  </div>
                  <figcaption className="border-t border-[#1C2B45] pt-4">
                    <p className="text-sm font-semibold text-white">{item.author}</p>
                    <p className="text-xs text-[#A7B2C5] mt-0.5">{item.role}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* SECURITY & RELIABILITY STRIP */}
        <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-24">
          <div
            data-gsap="reveal"
            className="glass-card rounded-2xl p-8 sm:p-10 grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-10"
          >
            {[
              {
                icon: Lock,
                title: 'Strict data isolation',
                desc: 'Row Level Security keeps every gym owner, member, and admin strictly scoped to authorized records with rate limiting and audit logs.',
              },
              {
                icon: QrCode,
                title: 'Verified payment & QR integrity',
                desc: 'Server-side signature verification, duplicate-webhook protection, and owner-only QR check-in secrets safeguard every club.',
              },
              {
                icon: Bell,
                title: 'Automated lifecycle alerts',
                desc: 'Deduplicated in-app and email notifications cover purchases, activations, 5-day and 1-day reminders, expiries, and renewals.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="space-y-3">
                  <div className="w-9 h-9 rounded-lg bg-[#0066FF]/15 border border-[#00A3FF]/25 flex items-center justify-center text-[#00A3FF]">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-white">{item.title}</h3>
                  <p className="text-sm text-[#A7B2C5] leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        {/* 9. CONTACT SECTION */}
        <section id="contact" className="max-w-7xl mx-auto px-5 sm:px-8 py-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div data-gsap="reveal" className="lg:col-span-5 space-y-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#00A3FF]">
                  Contact Us
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-semibold tracking-[-0.025em] text-white">
                  Ready to launch or upgrade your gym?
                </h2>
                <p className="text-sm sm:text-base text-[#A7B2C5] leading-relaxed">
                  Reach out for onboarding support, enterprise multi-branch setup, Razorpay
                  activation, or membership assistance.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  { icon: Mail, label: 'Support Email', value: 'support@maxfitness.in' },
                  { icon: Phone, label: 'Club Onboarding Desk', value: 'Available via in-app callback' },
                  { icon: MapPin, label: 'Service Region', value: 'Pan-India · Cloud Platform' },
                  { icon: Clock, label: 'Response Window', value: 'Mon–Sat · 9:00 AM – 8:00 PM IST' },
                ].map((info) => {
                  const Icon = info.icon;
                  return (
                    <div
                      key={info.label}
                      className="flex items-center gap-3.5 rounded-xl border border-[#1C2B45] bg-[#10182A]/75 px-4 py-3.5"
                    >
                      <div className="w-9 h-9 rounded-lg bg-[#0066FF]/15 border border-[#00A3FF]/25 flex items-center justify-center text-[#00A3FF] shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] uppercase tracking-wider text-[#A7B2C5]">
                          {info.label}
                        </p>
                        <p className="text-sm font-medium text-white truncate">{info.value}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div data-gsap="reveal" className="lg:col-span-7 glass-card rounded-2xl p-6 sm:p-8">
              <form onSubmit={handleContactSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="contact-name" className="text-xs font-medium text-[#A7B2C5]">
                      Full Name <span className="text-[#00A3FF]">*</span>
                    </label>
                    <Input
                      id="contact-name"
                      value={contactName}
                      onChange={(e) => {
                        setContactName(e.target.value);
                        if (contactErrors.name) {
                          setContactErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      placeholder="Your name"
                      aria-invalid={Boolean(contactErrors.name)}
                      aria-describedby={contactErrors.name ? 'contact-name-error' : undefined}
                      className={contactErrors.name ? 'border-red-500/70 focus-visible:border-red-400 focus-visible:ring-red-500/25' : ''}
                    />
                    {contactErrors.name && (
                      <p id="contact-name-error" className="text-[11px] text-red-400">
                        {contactErrors.name}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5">
                    <label htmlFor="contact-email" className="text-xs font-medium text-[#A7B2C5]">
                      Email Address <span className="text-[#00A3FF]">*</span>
                    </label>
                    <Input
                      id="contact-email"
                      type="email"
                      value={contactEmail}
                      onChange={(e) => {
                        setContactEmail(e.target.value);
                        if (contactErrors.email) {
                          setContactErrors((prev) => ({ ...prev, email: undefined }));
                        }
                      }}
                      placeholder="you@example.com"
                      aria-invalid={Boolean(contactErrors.email)}
                      aria-describedby={contactErrors.email ? 'contact-email-error' : undefined}
                      className={contactErrors.email ? 'border-red-500/70 focus-visible:border-red-400 focus-visible:ring-red-500/25' : ''}
                    />
                    {contactErrors.email && (
                      <p id="contact-email-error" className="text-[11px] text-red-400">
                        {contactErrors.email}
                      </p>
                    )}
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contact-phone" className="text-xs font-medium text-[#A7B2C5]">
                    Mobile Number (optional)
                  </label>
                  <Input
                    id="contact-phone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="contact-message" className="text-xs font-medium text-[#A7B2C5]">
                    Message <span className="text-[#00A3FF]">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={contactMessage}
                    onChange={(e) => {
                      setContactMessage(e.target.value);
                      if (contactErrors.message) {
                        setContactErrors((prev) => ({ ...prev, message: undefined }));
                      }
                    }}
                    placeholder="Tell us about your gym or membership inquiry..."
                    aria-invalid={Boolean(contactErrors.message)}
                    aria-describedby={contactErrors.message ? 'contact-message-error' : undefined}
                    className={`flex w-full rounded-lg border bg-[#0B1020] px-3.5 py-2.5 text-sm text-white placeholder:text-[#A7B2C5]/60 transition-colors focus-visible:outline-none focus-visible:ring-2 resize-none ${
                      contactErrors.message
                        ? 'border-red-500/70 focus-visible:border-red-400 focus-visible:ring-red-500/25'
                        : 'border-[#1C2B45] focus-visible:border-[#00A3FF] focus-visible:ring-[#0066FF]/30'
                    }`}
                  />
                  {contactErrors.message && (
                    <p id="contact-message-error" className="text-[11px] text-red-400">
                      {contactErrors.message}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Button type="submit" size="lg">
                    <Send className="w-4 h-4" />
                    Send Inquiry
                  </Button>
                  {contactSent && (
                    <span className="text-xs font-medium text-[#00A3FF] inline-flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5" />
                      Message recorded
                    </span>
                  )}
                </div>
              </form>
            </div>
          </div>
        </section>
      </main>

      {/* Footer with Exact Required Copyright Notice */}
      <footer className="border-t border-[#1C2B45] bg-[#05070D] py-12 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <BrandLogo size="sm" showSubtitle />
            <div className="flex flex-wrap items-center justify-center gap-6 text-[13px] font-medium text-[#A7B2C5]">
              {navLinks.map((link) => (
                <a key={link.href} href={link.href} className="hover:text-[#00A3FF] transition-colors">
                  {link.label}
                </a>
              ))}
              <button
                type="button"
                onClick={onOpenAdmin}
                className="hover:text-[#00A3FF] transition-colors cursor-pointer"
              >
                Admin
              </button>
            </div>
          </div>

          <div className="border-t border-[#1C2B45]/70 pt-6 space-y-2.5 text-center">
            <p className="text-xs sm:text-[13px] font-medium text-white">
              © 2026 MAX FITNESS. All Rights Reserved.
            </p>
            <p className="text-[11px] sm:text-xs text-[#A7B2C5]/80 max-w-3xl mx-auto leading-relaxed">
              All content, branding, designs, graphics, logos and website materials are protected by
              applicable intellectual property laws. Unauthorized copying, reproduction, distribution
              or commercial use is prohibited.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[#A7B2C5] pt-1">
              <button
                type="button"
                onClick={() => setLegalTab('privacy')}
                className="hover:text-[#00A3FF] transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
              <span className="text-[#1C2B45]">|</span>
              <button
                type="button"
                onClick={() => setLegalTab('terms')}
                className="hover:text-[#00A3FF] transition-colors cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
              <span className="text-[#1C2B45]">|</span>
              <button
                type="button"
                onClick={() => setLegalTab('contact')}
                className="hover:text-[#00A3FF] transition-colors cursor-pointer"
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
