import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Dumbbell,
  Flame,
  HeartPulse,
  Layers,
  Lock,
  Mail,
  MapPin,
  Menu,
  Minus,
  Phone,
  Quote,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Target,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AUTHORITATIVE_PLANS, fetchConfigStatus, type ConfigStatus } from '../lib/api';
import { initAnalytics, trackContactSubmit, trackCtaClick } from '../lib/analytics';
import { executeRecaptcha } from '../lib/recaptcha';
import type { SubscriptionPlan } from '../types';
import { LegalModal, type LegalTab } from './LegalModal';
import { SmartImage } from './SmartImage';
import { AnimatedCounter } from './fx/AnimatedCounter';
import { GymLocatorMap } from './landing/GymLocatorMap';

const HERO_BG_URL = '/src/assets/images/hero_lime_gym.jpg';
const CTA_BG_URL = '/src/assets/images/cta_athlete_lime.jpg';

const WHY_CHOOSE_FEATURES = [
  {
    icon: MapPin,
    title: 'Find gyms near you',
    desc: 'Discover verified strength clubs, functional labs, and boutique studios across your city with real photography and batch schedules.',
    metric: 'Location-first discovery',
  },
  {
    icon: Scale,
    title: 'Compare memberships',
    desc: 'Inspect amenities, equipment lists, ratings, and transparent monthly pricing side by side before you commit to a club.',
    metric: 'Zero hidden fees',
  },
  {
    icon: Dumbbell,
    title: 'Premium fitness facilities',
    desc: 'Train on competition-grade racks, calibrated plates, modern cardio decks, turf bays, and recovery suites built for results.',
    metric: 'Verified standards',
  },
  {
    icon: CreditCard,
    title: 'Easy online membership',
    desc: 'Activate your pass in minutes with a 15-day free trial, server-verified Razorpay billing, QR entry, and instant receipts.',
    metric: 'Instant digital pass',
  },
  {
    icon: ShieldCheck,
    title: 'Trusted gym partners',
    desc: 'Every partner club runs on role-isolated security, verified payment tracking, and direct access to real coaching teams.',
    metric: 'Audit-backed network',
  },
];

const EXPERIENCE_SPACES = [
  {
    title: 'Strength training',
    subtitle: 'Heavy racks & progressive overload',
    desc: 'Calibrated Olympic bars, steel power racks, and dedicated lifting platforms engineered for raw strength progression.',
    imageUrl: '/src/assets/images/about_barbell_detail.jpg',
    span: 'lg:col-span-7 lg:row-span-2 min-h-[360px] lg:min-h-[520px]',
  },
  {
    title: 'Cardio',
    subtitle: 'Metabolic conditioning floor',
    desc: 'Curved treadmills, air bikes, and rowing ergometers tuned for endurance blocks and high-output intervals.',
    imageUrl: '/src/assets/images/gym_cardio_zone_1798138412952.jpg',
    span: 'lg:col-span-5 min-h-[250px]',
  },
  {
    title: 'Personal training',
    subtitle: '1-on-1 coaching & accountability',
    desc: 'Dedicated turf bays for form audits, athletic movement work, and structured coaching with your real club trainer.',
    imageUrl: '/src/assets/images/training_turf_bay.jpg',
    span: 'lg:col-span-5 min-h-[250px]',
  },
  {
    title: 'Modern equipment',
    subtitle: 'Biomechanically engineered machines',
    desc: 'Full plate-loaded lines, urethane dumbbells, and specialty bars arranged across spacious, clutter-free lanes.',
    imageUrl: '/src/assets/images/gym_iron_forge_1798098702582.jpg',
    span: 'lg:col-span-6 min-h-[270px]',
  },
  {
    title: 'Professional gym environments',
    subtitle: 'Recovery & focused training ambience',
    desc: 'Architectural dark lighting, dedicated mobility zones, and serene recovery suites designed to elevate every session.',
    imageUrl: '/src/assets/images/gym_zen_recovery_1798098704032.jpg',
    span: 'lg:col-span-6 min-h-[270px]',
  },
];

const COMPARISON_ROWS = [
  { feature: '15-day free trial included', member: true, owner: true },
  { feature: 'Verified price after trial', member: '₹199/mo', owner: '₹199/mo' },
  { feature: 'Gym discovery & membership compare', member: true, owner: true },
  { feature: 'Instant mobile QR check-in', member: true, owner: true },
  { feature: 'Personal macro & nutrition plans', member: true, owner: true },
  { feature: 'Automated 5-day & 1-day renewal alerts', member: true, owner: true },
  { feature: 'Member CRM with photos & due dates', member: false, owner: true },
  { feature: 'Revenue analytics & supplement shop', member: false, owner: true },
];

const NAV_LINKS = [
  { href: '#home', label: 'Home' },
  { href: '#explore-gyms', label: 'Explore Gyms' },
  { href: '#membership', label: 'Membership' },
  { href: '#about', label: 'About' },
  { href: '#contact', label: 'Contact' },
];

function LandingLogo({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const iconSize = size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const textSize = size === 'sm' ? 'text-[13px]' : 'text-[15px]';

  return (
    <span className="inline-flex items-center gap-2.5 select-none shrink-0">
      <span
        className={`${iconSize} relative rounded-xl bg-[#111318] border border-[#B8FF2C]/40 flex items-center justify-center shadow-[0_0_24px_-8px_rgba(184,255,44,0.55)] shrink-0`}
      >
        <svg viewBox="0 0 40 40" fill="none" className="w-[70%] h-[70%]" aria-hidden="true">
          <path
            d="M20 3L34.72 11.5V28.5L20 37L5.28 28.5V11.5L20 3Z"
            stroke="#B8FF2C"
            strokeWidth="2.1"
            strokeLinejoin="round"
            fill="rgba(184, 255, 44, 0.1)"
          />
          <path
            d="M11.5 25.5V14.5L17.25 20.75L23 14.5V25.5"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M27.5 14.5V25.5M24.5 19.5H30"
            stroke="#B8FF2C"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      </span>
      <span className="leading-none">
        <span className={`font-display font-bold tracking-[0.12em] text-white ${textSize}`}>
          MAX <span className="text-[#B8FF2C]">FITNESS</span>
        </span>
        <span className="block text-[9px] font-medium uppercase tracking-[0.22em] text-[#A1A8B3] mt-1">
          Gym Marketplace
        </span>
      </span>
    </span>
  );
}

const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export function LandingPage({
  onSelectPlan,
}: {
  onSelectPlan: (plan: SubscriptionPlan) => void;
}) {
  const { gyms, reviews, setAuthModalOpen, notify } = useApp();

  const heroSectionRef = useRef<HTMLElement>(null);
  const ctaSectionRef = useRef<HTMLElement>(null);
  const contactSentTimerRef = useRef<number | null>(null);

  const [isScrolled, setIsScrolled] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeSection, setActiveSection] = useState<string>('#home');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab>(null);

  const [testimonialIdx, setTestimonialIdx] = useState(0);
  const [carouselPaused, setCarouselPaused] = useState(false);

  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactErrors, setContactErrors] = useState<{
    name?: string;
    email?: string;
    message?: string;
  }>({});

  // Parallax for hero background
  const { scrollYProgress: heroScroll } = useScroll({
    target: heroSectionRef,
    offset: ['start start', 'end start'],
  });
  const heroBgY = useTransform(heroScroll, [0, 1], ['0%', '18%']);
  const heroBgScale = useTransform(heroScroll, [0, 1], [1.02, 1.1]);
  const heroContentOpacity = useTransform(heroScroll, [0, 0.72], [1, 0.12]);

  // Parallax for closing CTA banner
  const { scrollYProgress: ctaScroll } = useScroll({
    target: ctaSectionRef,
    offset: ['start end', 'end start'],
  });
  const ctaBgY = useTransform(ctaScroll, [0, 1], ['-8%', '10%']);

  useEffect(() => {
    void fetchConfigStatus().then((cfg) => {
      setConfig(cfg);
      initAnalytics(cfg.gaMeasurementId || undefined);
    });
    return () => {
      if (contactSentTimerRef.current) {
        window.clearTimeout(contactSentTimerRef.current);
        contactSentTimerRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const ids = ['home', 'explore-gyms', 'about', 'membership', 'contact'];
    const onScroll = () => {
      const y = window.scrollY;
      setIsScrolled(y > 28);
      const doc = document.documentElement;
      const scrollable = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollProgress(Math.min(1, Math.max(0, y / scrollable)));

      if (y < 140) {
        setActiveSection('#home');
        return;
      }

      const probeY = window.innerHeight * 0.36;
      let current = '#home';
      for (const id of ids) {
        const el = document.getElementById(id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.top <= probeY) {
          current = `#${id}`;
        }
      }
      if (y + window.innerHeight >= doc.scrollHeight - 60) {
        current = '#contact';
      }
      setActiveSection(current);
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
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileMenuOpen]);

  const realReviews = useMemo(() => {
    return reviews
      .filter((r) => r.comment && r.comment.trim().length > 0)
      .slice(0, 12)
      .map((r) => {
        const gymName = gyms.find((g) => g.id === r.gymId)?.name;
        const initials = (r.authorName || 'M')
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((part) => part[0]?.toUpperCase() || '')
          .join('');
        return {
          id: r.id,
          name: r.authorName || 'Verified Member',
          initials: initials || 'M',
          role: gymName ? `${gymName} Member` : 'Verified Member',
          rating: Math.max(1, Math.min(5, Math.round(r.rating || 5))),
          quote: r.comment.trim(),
          dateStr: r.dateStr || '',
        };
      });
  }, [reviews, gyms]);

  // Smooth testimonial carousel auto-advance when real reviews exist
  useEffect(() => {
    if (carouselPaused || realReviews.length <= 1) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setTestimonialIdx((prev) => (prev + 1) % realReviews.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, [carouselPaused, realReviews.length]);

  useEffect(() => {
    if (testimonialIdx >= realReviews.length) {
      setTestimonialIdx(0);
    }
  }, [testimonialIdx, realReviews.length]);

  const featuredGyms = useMemo(() => {
    return gyms
      .filter((g) => g.published)
      .slice(0, 6)
      .map((g) => ({
        id: g.id,
        name: g.name,
        location: [g.area, g.city].filter(Boolean).join(' · ') || 'India',
        price: g.minMonthlyPrice || 199,
        rating: g.rating > 0 ? Number(g.rating.toFixed(1)) : 0,
        reviews: g.reviewCount || 0,
        imageUrl: g.imageUrl || '/src/assets/images/gym_iron_forge_1798098702582.jpg',
        amenities: g.amenities?.slice(0, 4) || ['Strength', 'Cardio', 'QR Access'],
        tag: g.tagline ? g.tagline.slice(0, 26) : 'Partner Club',
        isLive: true,
      }));
  }, [gyms]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrors: { name?: string; email?: string; message?: string } = {};
    if (contactName.trim().length < 2) {
      nextErrors.name = 'Please enter your full name (at least 2 characters).';
    }
    if (!contactEmail.trim()) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail.trim())) {
      nextErrors.email = 'Enter a valid email address (e.g. name@domain.com).';
    }
    if (contactMessage.trim().length < 5) {
      nextErrors.message = 'Please add a short message (at least 5 characters) so our team can help.';
    }
    if (Object.keys(nextErrors).length > 0) {
      setContactErrors(nextErrors);
      trackContactSubmit('validation_error');
      notify('Please fix the highlighted contact fields.', 'error');
      return;
    }

    setContactErrors({});
    setContactSubmitting(true);
    try {
      const recaptchaToken = await executeRecaptcha(
        'contact_submit',
        config?.recaptchaSiteKey || undefined,
      );
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName.trim(),
          email: contactEmail.trim(),
          phone: contactPhone.trim(),
          message: contactMessage.trim(),
          recaptchaToken: recaptchaToken || '',
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        recaptchaVerified?: boolean;
      };
      if (!res.ok) {
        trackContactSubmit('blocked');
        notify(data.error || 'Could not submit inquiry. Please try again.', 'error');
        return;
      }
      setContactSent(true);
      trackContactSubmit('success');
      notify(
        data.recaptchaVerified
          ? 'Inquiry verified & received! Our team will reach out shortly.'
          : 'Inquiry received! Our team will reach out shortly.',
        'success',
      );
      setContactName('');
      setContactEmail('');
      setContactPhone('');
      setContactMessage('');
      if (contactSentTimerRef.current) {
        window.clearTimeout(contactSentTimerRef.current);
      }
      contactSentTimerRef.current = window.setTimeout(() => {
        setContactSent(false);
        contactSentTimerRef.current = null;
      }, 5000);
    } catch {
      notify('Network error while sending inquiry. Please try again.', 'error');
    } finally {
      setContactSubmitting(false);
    }
  };

  const currentTestimonial = realReviews[testimonialIdx] || null;
  const scrollToSection = (href: string) => {
    setMobileMenuOpen(false);
    const id = href.replace('#', '');
    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B8FF2C]/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#060608]';

  return (
    <div className="min-h-screen bg-[#060608] text-white overflow-x-clip selection:bg-[#B8FF2C] selection:text-[#060608]">
      <a
        href="#home"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[70] focus:rounded-lg focus:bg-[#B8FF2C] focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-[#060608] focus:shadow-lg"
      >
        Skip to main content
      </a>

      {/* 3. NAVIGATION BAR — Transparent at top, dark frosted graphite on scroll */}
      <header
        className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'bg-[#08090C]/90 backdrop-blur-2xl border-b border-white/10 shadow-[0_12px_40px_-16px_rgba(0,0,0,0.85)]'
            : 'bg-gradient-to-b from-[#060608]/80 via-[#060608]/35 to-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto h-18 px-5 sm:px-8 flex items-center justify-between gap-4 py-3.5">
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('#home');
            }}
            className={`rounded-lg ${focusRing}`}
            aria-label="MAX FITNESS Home"
          >
            <LandingLogo size="md" />
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-7 text-[13px] font-medium"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeSection === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection(link.href);
                  }}
                  aria-current={isActive ? 'true' : undefined}
                  className={`relative py-1 transition-colors rounded-sm ${focusRing} ${
                    isActive ? 'text-[#B8FF2C]' : 'text-[#D4D8DF] hover:text-white'
                  }`}
                >
                  {link.label}
                  {isActive && (
                    <motion.span
                      layoutId="landing-nav-indicator"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute left-0 right-0 -bottom-1 h-[2px] rounded-full bg-[#B8FF2C]"
                    />
                  )}
                </a>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className={`h-9 px-4 rounded-full text-[13px] font-semibold text-white/90 hover:text-[#B8FF2C] transition-colors cursor-pointer ${focusRing}`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className={`h-10 px-5 rounded-full bg-[#B8FF2C] hover:bg-[#CCFF5C] text-[#060608] text-[13px] font-bold tracking-wide inline-flex items-center gap-1.5 shadow-[0_0_24px_-6px_rgba(184,255,44,0.65)] transition-all cursor-pointer ${focusRing}`}
            >
              Get Started
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className={`lg:hidden h-10 w-10 rounded-xl border border-white/15 bg-[#0E1014]/90 backdrop-blur-md flex items-center justify-center text-white cursor-pointer ${focusRing}`}
            aria-label="Toggle navigation menu"
            aria-expanded={mobileMenuOpen}
            aria-controls="landing-mobile-menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Subtle neon-lime scroll progress hairline */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-0 right-0 h-[2px] overflow-hidden"
        >
          <div
            className="h-full origin-left bg-gradient-to-r from-[#8BE018] via-[#B8FF2C] to-[#DBFF82] transition-transform duration-75"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>

        {/* Responsive mobile drawer */}
        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.div
              id="landing-mobile-menu"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2, ease: EASE_OUT }}
              className="lg:hidden bg-[#0B0C10]/98 backdrop-blur-2xl border-b border-white/10 px-5 py-5 space-y-1 shadow-2xl"
            >
              {NAV_LINKS.map((link) => {
                const isActive = activeSection === link.href;
                return (
                  <a
                    key={link.href}
                    href={link.href}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection(link.href);
                    }}
                    aria-current={isActive ? 'true' : undefined}
                    className={`block rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-[#B8FF2C]/12 text-[#B8FF2C]'
                        : 'text-[#D4D8DF] hover:bg-white/5 hover:text-white'
                    }`}
                  >
                    {link.label}
                  </a>
                );
              })}
              <div className="pt-3 mt-2 border-t border-white/10 grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="h-11 rounded-xl border border-white/15 bg-white/5 text-sm font-semibold text-white hover:border-[#B8FF2C]/50 transition-colors"
                >
                  Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    setAuthModalOpen(true);
                  }}
                  className="h-11 rounded-xl bg-[#B8FF2C] text-[#060608] text-sm font-bold hover:bg-[#CCFF5C] transition-colors"
                >
                  Get Started
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main>
        {/* 2. FULL-SCREEN HERO SECTION */}
        <section
          id="home"
          ref={heroSectionRef}
          className="relative min-h-[100svh] flex items-center overflow-hidden bg-[#060608]"
        >
          {/* Parallax cinematic background */}
          <motion.div
            style={{ y: heroBgY, scale: heroBgScale }}
            className="pointer-events-none absolute inset-0 will-change-transform"
          >
            <SmartImage
              src={HERO_BG_URL}
              alt=""
              className="w-full h-full object-cover object-center opacity-75"
            />
          </motion.div>

          {/* Editorial dark graphite scrims + whisper lime ambient glow */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060608] via-[#060608]/80 to-[#060608]/35" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060608] via-transparent to-[#060608]/55" />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-32 top-1/3 w-[520px] h-[520px] rounded-full bg-[#B8FF2C]/[0.06] blur-[140px]"
          />

          <motion.div
            style={{ opacity: heroContentOpacity }}
            className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 pt-24 pb-28"
          >
            <div className="max-w-3xl space-y-7">
              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: EASE_OUT }}
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-[#B8FF2C]/30 bg-[#0E1014]/70 backdrop-blur-md px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#B8FF2C]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#B8FF2C] animate-pulse" />
                  Next-Generation Gym Marketplace
                </span>
              </motion.div>

              <motion.h1
                initial={{ opacity: 0, y: 26 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.72, delay: 0.08, ease: EASE_OUT }}
                className="font-display font-black uppercase tracking-[-0.035em] leading-[0.96] text-white text-[clamp(2.85rem,7.2vw,6.2rem)]"
              >
                PUSH BEYOND
                <br />
                YOUR{' '}
                <span className="text-[#B8FF2C] drop-shadow-[0_0_36px_rgba(184,255,44,0.28)]">
                  LIMITS.
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.65, delay: 0.18, ease: EASE_OUT }}
                className="text-base sm:text-xl text-[#B8BEC9] max-w-xl leading-relaxed font-normal"
              >
                Discover premium gyms. Find your strength. Transform your lifestyle.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.28, ease: EASE_OUT }}
                className="flex flex-wrap items-center gap-3.5 pt-2"
              >
                <a
                  href="#explore-gyms"
                  onClick={(e) => {
                    e.preventDefault();
                    trackCtaClick('Explore Gyms', 'hero');
                    scrollToSection('#explore-gyms');
                  }}
                  className={`h-13 px-8 rounded-full bg-[#B8FF2C] hover:bg-[#CCFF5C] text-[#060608] text-sm font-extrabold uppercase tracking-[0.08em] inline-flex items-center gap-2 shadow-[0_12px_36px_-10px_rgba(184,255,44,0.65)] transition-all hover:-translate-y-0.5 ${focusRing}`}
                >
                  Explore Gyms
                  <ArrowRight className="w-4 h-4" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    trackCtaClick('Join Now', 'hero');
                    setAuthModalOpen(true);
                  }}
                  className={`h-13 px-8 rounded-full border border-white/25 bg-white/[0.05] hover:bg-white/[0.11] hover:border-[#B8FF2C]/60 backdrop-blur-md text-white text-sm font-bold uppercase tracking-[0.08em] inline-flex items-center gap-2 transition-all cursor-pointer ${focusRing}`}
                >
                  Join Now
                  <ArrowUpRight className="w-4 h-4 text-[#B8FF2C]" />
                </button>
              </motion.div>

              {/* Quiet trust metrics strip */}
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.38, ease: EASE_OUT }}
                className="pt-8 mt-4 border-t border-white/10 flex flex-wrap items-center gap-x-9 gap-y-4 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-xl font-bold text-white tabular-nums">15</span>
                  <span className="text-[#A1A8B3] uppercase tracking-[0.12em] leading-tight">
                    Days Free
                    <br />
                    Trial Included
                  </span>
                </div>
                <div className="h-7 w-px bg-white/12 hidden sm:block" />
                <div className="flex items-center gap-2.5">
                  <span className="font-display text-xl font-bold text-[#B8FF2C] tabular-nums">
                    ₹199
                  </span>
                  <span className="text-[#A1A8B3] uppercase tracking-[0.12em] leading-tight">
                    Per Month
                    <br />
                    After Trial
                  </span>
                </div>
                <div className="h-7 w-px bg-white/12 hidden sm:block" />
                <div className="flex items-center gap-2 text-[#D4D8DF]">
                  <ShieldCheck className="w-4 h-4 text-[#B8FF2C] shrink-0" />
                  <span className="uppercase tracking-[0.12em] text-[#A1A8B3]">
                    Verified Razorpay &amp; QR Access
                  </span>
                </div>
              </motion.div>
            </div>
          </motion.div>

          {/* Animated scroll indicator */}
          <a
            href="#explore-gyms"
            onClick={(e) => {
              e.preventDefault();
              scrollToSection('#explore-gyms');
            }}
            aria-label="Scroll to explore gyms"
            className={`absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.26em] text-[#A1A8B3] hover:text-[#B8FF2C] transition-colors rounded-full p-1 ${focusRing}`}
          >
            <span>Scroll</span>
            <motion.span
              animate={{ y: [0, 6, 0] }}
              transition={{ duration: 1.7, repeat: Infinity, ease: 'easeInOut' }}
              className="flex flex-col items-center"
            >
              <span className="w-px h-6 bg-gradient-to-b from-[#B8FF2C] to-transparent" />
              <ChevronDown className="w-4 h-4 -mt-1.5 text-[#B8FF2C]" />
            </motion.span>
          </a>
        </section>

        {/* 4. FEATURED GYMS */}
        <section
          id="explore-gyms"
          className="relative py-24 sm:py-32 bg-[#090A0D] border-t border-white/[0.07]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 top-10 w-[440px] h-[440px] rounded-full bg-[#B8FF2C]/[0.04] blur-[150px]"
          />

          <div className="relative max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
              className="flex flex-col md:flex-row md:items-end justify-between gap-6"
            >
              <div className="space-y-3 max-w-2xl">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#B8FF2C]">
                  Featured Gyms
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] text-white uppercase leading-[1.03]">
                  Spaces engineered for real progress.
                </h2>
                <p className="text-sm sm:text-base text-[#A1A8B3] leading-relaxed">
                  Explore partner arenas equipped with calibrated barbells, modern cardio decks,
                  turf lanes, and instant mobile QR entry.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className={`self-start md:self-auto inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#B8FF2C] hover:text-[#CCFF5C] transition-colors cursor-pointer ${focusRing}`}
              >
                Browse All Clubs
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>

            {featuredGyms.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-[#101217]/80 p-8 sm:p-10 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#B8FF2C]/12 border border-[#B8FF2C]/30 flex items-center justify-center text-[#B8FF2C] mx-auto">
                  <Dumbbell className="w-6 h-6" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h3 className="font-display text-xl font-bold text-white">
                    No partner gyms published yet
                  </h3>
                  <p className="text-xs sm:text-sm text-[#A1A8B3] leading-relaxed">
                    Gym owners can sign in to list their club with real photos and pricing — or
                    search live nearby gyms on the interactive Google Map below.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    trackCtaClick('List Your Gym', 'featured_gyms_empty');
                    setAuthModalOpen(true);
                  }}
                  className={`h-10 px-6 rounded-full bg-[#B8FF2C] hover:bg-[#CCFF5C] text-[#060608] text-xs font-extrabold uppercase tracking-[0.08em] inline-flex items-center gap-2 transition-colors cursor-pointer ${focusRing}`}
                >
                  List Your Gym
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <div className={`grid grid-cols-1 md:grid-cols-2 ${featuredGyms.length >= 3 ? 'lg:grid-cols-3' : ''} gap-6`}>
                {featuredGyms.map((gym, index) => (
                  <motion.article
                    key={gym.id}
                    initial={{ opacity: 0, y: 28 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.18 }}
                    transition={{ duration: 0.55, delay: index * 0.08, ease: EASE_OUT }}
                    className="group relative flex flex-col rounded-2xl overflow-hidden bg-[#101217]/90 border border-white/10 hover:border-[#B8FF2C]/45 transition-all duration-300 hover:-translate-y-1.5 shadow-[0_18px_50px_-24px_rgba(0,0,0,0.9)]"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-[#14171D]">
                      <SmartImage
                        src={gym.imageUrl}
                        alt={gym.name}
                        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                        title={gym.name}
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-[#101217] via-transparent to-black/30" />

                      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                        <span className="rounded-full bg-[#060608]/80 backdrop-blur-md border border-white/15 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#B8FF2C]">
                          {gym.tag}
                        </span>
                        {gym.rating > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#060608]/80 backdrop-blur-md border border-white/15 px-2.5 py-1 text-xs font-semibold text-white">
                            <Star className="w-3.5 h-3.5 fill-[#B8FF2C] text-[#B8FF2C]" />
                            {gym.rating}
                            {gym.reviews > 0 && (
                              <span className="text-[#A1A8B3] font-normal">({gym.reviews})</span>
                            )}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex-1 flex flex-col p-6 space-y-4">
                      <div className="space-y-1.5">
                        <h3 className="font-display text-xl font-bold text-white tracking-[-0.01em] group-hover:text-[#B8FF2C] transition-colors">
                          {gym.name}
                        </h3>
                        <p className="inline-flex items-center gap-1.5 text-xs text-[#A1A8B3]">
                          <MapPin className="w-3.5 h-3.5 text-[#B8FF2C] shrink-0" />
                          {gym.location}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {gym.amenities.slice(0, 4).map((amenity) => (
                          <span
                            key={amenity}
                            className="rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-medium text-[#D4D8DF]"
                          >
                            {amenity}
                          </span>
                        ))}
                      </div>

                      <div className="mt-auto pt-4 border-t border-white/10 flex items-center justify-between gap-3">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.14em] text-[#A1A8B3]">
                            Starting from
                          </p>
                          <p className="font-display text-2xl font-bold text-white tabular-nums leading-tight">
                            ₹{gym.price.toLocaleString('en-IN')}
                            <span className="text-xs font-normal text-[#A1A8B3]">/mo</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            trackCtaClick(`Explore Gym: ${gym.name}`, 'featured_gyms');
                            setAuthModalOpen(true);
                          }}
                          className={`h-10 px-4 rounded-full bg-white/[0.07] hover:bg-[#B8FF2C] text-white hover:text-[#060608] border border-white/15 hover:border-[#B8FF2C] text-xs font-bold uppercase tracking-[0.08em] inline-flex items-center gap-1.5 transition-all cursor-pointer ${focusRing}`}
                        >
                          Explore Gym
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </motion.article>
                ))}
              </div>
            )}

            {/* Interactive Google Maps & Places API (New) Discovery */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.12 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
              className="pt-8 space-y-6 border-t border-white/[0.08]"
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div className="space-y-2 max-w-2xl">
                  <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#B8FF2C]">
                    Interactive Map &amp; Nearby Discovery
                  </p>
                  <h3 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-[-0.025em] text-white">
                    Find gyms around your location.
                  </h3>
                  <p className="text-xs sm:text-sm text-[#A1A8B3]">
                    Search any neighborhood or tap Near Me to inspect live Google Maps markers,
                    opening hours, ratings, and driving directions.
                  </p>
                </div>
              </div>

              <GymLocatorMap mapsServerConfigured={config?.mapsServerConfigured} />
            </motion.div>
          </div>
        </section>

        {/* 5. WHY CHOOSE US */}
        <section
          id="about"
          className="relative py-24 sm:py-32 bg-[#060608] border-t border-white/[0.07]"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-14">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-end">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.6, ease: EASE_OUT }}
                className="lg:col-span-7 space-y-3"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#B8FF2C]">
                  Why Choose Us
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-[-0.03em] text-white leading-[1.03]">
                  One platform. Every serious gym.
                </h2>
              </motion.div>
              <motion.p
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.6, delay: 0.08, ease: EASE_OUT }}
                className="lg:col-span-5 text-sm sm:text-base text-[#A1A8B3] leading-relaxed"
              >
                MAX FITNESS removes friction between athletes and top-tier training environments—
                combining transparent discovery, verified online billing, and everyday club tools.
              </motion.p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {WHY_CHOOSE_FEATURES.map((item, idx) => {
                const Icon = item.icon;
                const featuredCard = idx === 0;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.55, delay: idx * 0.06, ease: EASE_OUT }}
                    className={`rounded-2xl p-7 border transition-all duration-300 group flex flex-col gap-5 ${
                      featuredCard
                        ? 'md:col-span-2 lg:col-span-2 bg-gradient-to-br from-[#13171F] via-[#0E1014] to-[#0B0D10] border-[#B8FF2C]/30 hover:border-[#B8FF2C]/60'
                        : 'bg-[#0E1014]/90 border-white/10 hover:border-[#B8FF2C]/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="w-12 h-12 rounded-xl bg-[#B8FF2C]/12 border border-[#B8FF2C]/30 flex items-center justify-center text-[#B8FF2C] group-hover:bg-[#B8FF2C] group-hover:text-[#060608] transition-colors">
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#A1A8B3] rounded-full border border-white/10 bg-white/[0.03] px-3 py-1">
                        {item.metric}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <h3 className="font-display text-xl sm:text-2xl font-bold text-white tracking-[-0.015em]">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#A1A8B3] leading-relaxed max-w-xl">
                        {item.desc}
                      </p>
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Animated key counters bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
              className="rounded-2xl border border-white/10 bg-[#0D0F14]/90 backdrop-blur-xl p-6 sm:p-8 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8"
            >
              {[
                { label: 'Free trial for both roles', value: 15, prefix: '', suffix: ' Days', icon: Award },
                { label: 'Monthly rate after trial', value: 199, prefix: '₹', suffix: '/mo', icon: Target },
                { label: 'Dedicated portals (Owner & Member)', value: 2, prefix: '', suffix: '', icon: Layers },
                { label: 'Payment encryption', value: 256, prefix: '', suffix: '-bit', icon: Lock },
              ].map((stat) => {
                const Icon = stat.icon;
                return (
                  <div key={stat.label} className="space-y-2">
                    <Icon className="w-4 h-4 text-[#B8FF2C]" />
                    <p className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-[-0.02em]">
                      <AnimatedCounter
                        value={stat.value}
                        prefix={stat.prefix}
                        suffix={stat.suffix}
                      />
                    </p>
                    <p className="text-xs text-[#A1A8B3]">{stat.label}</p>
                  </div>
                );
              })}
            </motion.div>
          </div>
        </section>

        {/* 6. FITNESS EXPERIENCE — Asymmetric cinematic gallery */}
        <section
          id="experience"
          className="relative py-24 sm:py-32 bg-[#0A0B0F] border-t border-white/[0.07]"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
              className="space-y-3 max-w-2xl"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#B8FF2C]">
                Fitness Experience
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-[-0.03em] text-white leading-[1.03]">
                Train in an atmosphere built for discipline.
              </h2>
              <p className="text-sm sm:text-base text-[#A1A8B3] leading-relaxed">
                From calibrated barbell platforms to recovery zones, every corner of our partner
                gyms is curated for focus, safety, and measurable progress.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {EXPERIENCE_SPACES.map((space, index) => (
                <motion.div
                  key={space.title}
                  initial={{ opacity: 0, y: 24 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.16 }}
                  transition={{ duration: 0.6, delay: index * 0.06, ease: EASE_OUT }}
                  className={`group relative rounded-2xl overflow-hidden border border-white/10 hover:border-[#B8FF2C]/45 bg-[#101217] transition-colors ${space.span}`}
                >
                  <SmartImage
                    src={space.imageUrl}
                    alt={space.title}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#060608]/95 via-[#060608]/35 to-transparent" />
                  <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7 space-y-2">
                    <span className="inline-block text-[10px] font-bold uppercase tracking-[0.2em] text-[#B8FF2C]">
                      {space.subtitle}
                    </span>
                    <h3 className="font-display text-2xl sm:text-3xl font-bold text-white capitalize tracking-[-0.02em]">
                      {space.title}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#D4D8DF]/85 max-w-md leading-relaxed">
                      {space.desc}
                    </p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* 7. MEMBERSHIP SECTION */}
        <section
          id="membership"
          className="relative py-24 sm:py-32 bg-[#060608] border-t border-white/[0.07]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 -translate-x-1/2 top-24 w-[680px] h-[360px] rounded-full bg-[#B8FF2C]/[0.05] blur-[160px]"
          />

          <div className="relative max-w-6xl mx-auto px-5 sm:px-8 space-y-14">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
              className="text-center max-w-2xl mx-auto space-y-3"
            >
              <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#B8FF2C]">
                Membership Plans
              </p>
              <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-[-0.03em] text-white leading-[1.03]">
                Simple, transparent pricing.
              </h2>
              <p className="text-sm sm:text-base text-[#A1A8B3]">
                Start with a 15-day free trial on either role. Continue at ₹199/month only after
                your trial ends—backed by server-verified Razorpay checkout.
              </p>
            </motion.div>

            {/* Plan cards — wired directly to existing onSelectPlan */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
              {AUTHORITATIVE_PLANS.map((plan, idx) => {
                const isRecommended = plan.role === 'gym_member';
                return (
                  <motion.div
                    key={plan.code}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.55, delay: idx * 0.08, ease: EASE_OUT }}
                    className={`relative rounded-3xl p-7 sm:p-9 flex flex-col border transition-all duration-300 ${
                      isRecommended
                        ? 'bg-gradient-to-b from-[#151A13] via-[#101311] to-[#0B0D0E] border-[#B8FF2C]/60 shadow-[0_24px_70px_-24px_rgba(184,255,44,0.3)]'
                        : 'bg-[#0E1014]/95 border-white/12 hover:border-white/25'
                    }`}
                  >
                    {isRecommended && (
                      <div className="absolute -top-3.5 left-8">
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#B8FF2C] px-3.5 py-1 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#060608] shadow-md">
                          <Sparkles className="w-3 h-3" />
                          Recommended
                        </span>
                      </div>
                    )}

                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#B8FF2C]">
                          {plan.badge}
                        </span>
                        <span className="text-[11px] font-medium text-[#A1A8B3] rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5">
                          {plan.trialDays} days free
                        </span>
                      </div>

                      <div>
                        <h3 className="font-display text-2xl sm:text-3xl font-bold text-white">
                          {plan.name}
                        </h3>
                        <p className="text-sm text-[#A1A8B3] mt-2 leading-relaxed">
                          {plan.description}
                        </p>
                      </div>

                      <div className="flex items-baseline gap-2 pt-2">
                        <span className="font-display text-5xl font-black text-white tabular-nums tracking-[-0.03em]">
                          ₹{plan.priceInr}
                        </span>
                        <span className="text-sm font-medium text-[#A1A8B3]">
                          {plan.intervalLabel}
                        </span>
                      </div>
                    </div>

                    <ul className="my-8 space-y-3 flex-1">
                      {plan.features.map((feat) => (
                        <li key={feat} className="flex items-start gap-3 text-sm text-[#D4D8DF]">
                          <span className="mt-0.5 w-5 h-5 rounded-full bg-[#B8FF2C]/15 border border-[#B8FF2C]/35 flex items-center justify-center shrink-0">
                            <Check className="w-3 h-3 text-[#B8FF2C]" />
                          </span>
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <button
                      type="button"
                      onClick={() => {
                        trackCtaClick(`Join Plan: ${plan.name}`, 'membership_pricing');
                        onSelectPlan(plan);
                      }}
                      className={`w-full h-12 rounded-full text-sm font-extrabold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${focusRing} ${
                        isRecommended
                          ? 'bg-[#B8FF2C] hover:bg-[#CCFF5C] text-[#060608] shadow-[0_12px_32px_-12px_rgba(184,255,44,0.65)]'
                          : 'bg-white/[0.08] hover:bg-white/[0.15] text-white border border-white/15'
                      }`}
                    >
                      Join Now
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <p className="mt-3 text-center text-[11px] text-[#A1A8B3]/80">
                      Secured by Razorpay · {config?.razorpayConfigured ? `${config.mode.toUpperCase()} mode active` : 'Server-verified billing'}
                    </p>
                  </motion.div>
                );
              })}
            </div>

            {/* Clean feature comparison table */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="rounded-2xl border border-white/10 bg-[#0D0F14]/90 overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between gap-4">
                <h3 className="font-display text-base font-bold text-white uppercase tracking-[0.06em]">
                  Feature Comparison
                </h3>
                <span className="text-[11px] text-[#A1A8B3]">
                  Both plans include 15 days free
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/[0.02] text-[11px] uppercase tracking-[0.14em] text-[#A1A8B3]">
                      <th className="py-3.5 px-6 font-semibold">Included Capability</th>
                      <th className="py-3.5 px-6 font-semibold text-center text-[#B8FF2C]">
                        Athlete Pass
                      </th>
                      <th className="py-3.5 px-6 font-semibold text-center text-white">
                        Gym Owner Pro
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.06]">
                    {COMPARISON_ROWS.map((row) => (
                      <tr key={row.feature} className="hover:bg-white/[0.02] transition-colors">
                        <td className="py-3.5 px-6 text-[#D4D8DF]">{row.feature}</td>
                        <td className="py-3.5 px-6 text-center">
                          {typeof row.member === 'string' ? (
                            <span className="font-mono text-xs font-bold text-[#B8FF2C]">
                              {row.member}
                            </span>
                          ) : row.member ? (
                            <Check className="w-4 h-4 text-[#B8FF2C] mx-auto" />
                          ) : (
                            <Minus className="w-4 h-4 text-[#525866] mx-auto" />
                          )}
                        </td>
                        <td className="py-3.5 px-6 text-center">
                          {typeof row.owner === 'string' ? (
                            <span className="font-mono text-xs font-bold text-white">
                              {row.owner}
                            </span>
                          ) : row.owner ? (
                            <Check className="w-4 h-4 text-[#B8FF2C] mx-auto" />
                          ) : (
                            <Minus className="w-4 h-4 text-[#525866] mx-auto" />
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </motion.div>
          </div>
        </section>

        {/* 8. MEMBER REVIEWS (REAL FEEDBACK ONLY) */}
        <section
          id="testimonials"
          className="relative py-24 sm:py-32 bg-[#090A0D] border-t border-white/[0.07]"
          onMouseEnter={() => setCarouselPaused(true)}
          onMouseLeave={() => setCarouselPaused(false)}
          onFocus={() => setCarouselPaused(true)}
          onBlur={() => setCarouselPaused(false)}
        >
          <div className="max-w-5xl mx-auto px-5 sm:px-8 space-y-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.6, ease: EASE_OUT }}
              className="flex flex-col sm:flex-row sm:items-end justify-between gap-6"
            >
              <div className="space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#B8FF2C]">
                  Member Feedback
                </p>
                <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase tracking-[-0.03em] text-white leading-[1.03]">
                  Verified member reviews.
                </h2>
              </div>

              {realReviews.length > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setTestimonialIdx(
                        (prev) => (prev - 1 + realReviews.length) % realReviews.length,
                      )
                    }
                    aria-label="Previous review"
                    className={`h-11 w-11 rounded-full border border-white/15 bg-[#101217] hover:border-[#B8FF2C] hover:text-[#B8FF2C] flex items-center justify-center transition-colors cursor-pointer ${focusRing}`}
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setTestimonialIdx((prev) => (prev + 1) % realReviews.length)}
                    aria-label="Next review"
                    className={`h-11 w-11 rounded-full border border-white/15 bg-[#101217] hover:border-[#B8FF2C] hover:text-[#B8FF2C] flex items-center justify-center transition-colors cursor-pointer ${focusRing}`}
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              )}
            </motion.div>

            {currentTestimonial ? (
              <>
                <div className="relative rounded-3xl border border-white/10 bg-[#101217]/80 backdrop-blur-xl p-7 sm:p-12 overflow-hidden min-h-[260px] flex flex-col justify-between">
                  <Quote
                    aria-hidden="true"
                    className="w-16 h-16 text-[#B8FF2C]/12 absolute top-6 right-8 pointer-events-none"
                  />

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={currentTestimonial.id}
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.35, ease: EASE_OUT }}
                      className="space-y-8 relative z-10"
                    >
                      <div className="flex items-center gap-1">
                        {Array.from({ length: currentTestimonial.rating }).map((_, i) => (
                          <Star key={i} className="w-4 h-4 fill-[#B8FF2C] text-[#B8FF2C]" />
                        ))}
                      </div>

                      <p className="font-display text-xl sm:text-2xl md:text-[26px] font-medium text-white leading-[1.42] max-w-3xl">
                        &ldquo;{currentTestimonial.quote}&rdquo;
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-white/10">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 rounded-full border-2 border-[#B8FF2C]/45 bg-[#161920] flex items-center justify-center font-display text-sm font-bold text-[#B8FF2C] shrink-0">
                            {currentTestimonial.initials}
                          </div>
                          <div>
                            <p className="font-display text-base font-bold text-white">
                              {currentTestimonial.name}
                            </p>
                            <p className="text-xs text-[#A1A8B3]">{currentTestimonial.role}</p>
                          </div>
                        </div>

                        {currentTestimonial.dateStr && (
                          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#B8FF2C]/25 bg-[#B8FF2C]/10 px-3 py-1 text-[11px] font-semibold text-[#B8FF2C]">
                            <Flame className="w-3.5 h-3.5" />
                            {currentTestimonial.dateStr}
                          </span>
                        )}
                      </div>
                    </motion.div>
                  </AnimatePresence>
                </div>

                {realReviews.length > 1 && (
                  <div className="flex items-center justify-center gap-2.5">
                    {realReviews.map((item, idx) => {
                      const active = idx === testimonialIdx;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setTestimonialIdx(idx)}
                          aria-label={`View review by ${item.name}`}
                          aria-current={active ? 'true' : undefined}
                          className={`h-2 rounded-full transition-all cursor-pointer ${focusRing} ${
                            active ? 'w-8 bg-[#B8FF2C]' : 'w-2 bg-white/25 hover:bg-white/45'
                          }`}
                        />
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-3xl border border-white/10 bg-[#101217]/80 p-10 sm:p-12 text-center space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#B8FF2C]/12 border border-[#B8FF2C]/30 flex items-center justify-center text-[#B8FF2C] mx-auto">
                  <Quote className="w-5 h-5" />
                </div>
                <div className="space-y-1.5 max-w-md mx-auto">
                  <h3 className="font-display text-xl font-bold text-white">
                    No member feedback yet
                  </h3>
                  <p className="text-xs sm:text-sm text-[#A1A8B3] leading-relaxed">
                    We only publish authentic reviews from enrolled members. Sign in to join a
                    partner gym and share your experience.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    trackCtaClick('Join to Review', 'reviews_empty');
                    setAuthModalOpen(true);
                  }}
                  className={`h-10 px-6 rounded-full border border-white/15 bg-white/[0.06] hover:border-[#B8FF2C]/60 hover:text-[#B8FF2C] text-white text-xs font-bold uppercase tracking-[0.08em] inline-flex items-center gap-2 transition-colors cursor-pointer ${focusRing}`}
                >
                  Join a Gym
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </section>

        {/* 9. FINAL CTA SECTION */}
        <section
          ref={ctaSectionRef}
          className="relative min-h-[540px] flex items-center overflow-hidden border-t border-white/[0.07] bg-[#060608]"
        >
          <motion.div
            style={{ y: ctaBgY }}
            className="pointer-events-none absolute -inset-y-12 inset-x-0 will-change-transform"
          >
            <SmartImage
              src={CTA_BG_URL}
              alt=""
              className="w-full h-full object-cover object-right opacity-70"
            />
          </motion.div>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#060608] via-[#060608]/82 to-[#060608]/35" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060608] via-transparent to-[#060608]/60" />

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.65, ease: EASE_OUT }}
            className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 py-24"
          >
            <div className="max-w-2xl space-y-6">
              <span className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.24em] text-[#B8FF2C]">
                <HeartPulse className="w-4 h-4" />
                Start Today
              </span>
              <h2 className="font-display font-black uppercase tracking-[-0.035em] leading-[0.98] text-white text-[clamp(2.2rem,5.2vw,4.4rem)]">
                YOUR FITNESS JOURNEY
                <br />
                <span className="text-[#B8FF2C]">STARTS HERE.</span>
              </h2>
              <p className="text-base sm:text-lg text-[#B8BEC9] max-w-lg leading-relaxed">
                Find your perfect gym and take the first step towards a stronger future.
              </p>
              <div className="pt-2">
                <a
                  href="#explore-gyms"
                  onClick={(e) => {
                    e.preventDefault();
                    scrollToSection('#explore-gyms');
                  }}
                  className={`h-13 px-9 rounded-full bg-[#B8FF2C] hover:bg-[#CCFF5C] text-[#060608] text-sm font-extrabold uppercase tracking-[0.1em] inline-flex items-center gap-2.5 shadow-[0_14px_40px_-10px_rgba(184,255,44,0.7)] transition-all hover:-translate-y-0.5 ${focusRing}`}
                >
                  EXPLORE GYMS
                  <ArrowRight className="w-4 h-4" />
                </a>
              </div>
            </div>
          </motion.div>
        </section>

        {/* CONTACT SECTION */}
        <section
          id="contact"
          className="relative py-24 bg-[#090A0D] border-t border-white/[0.07]"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, ease: EASE_OUT }}
              className="lg:col-span-5 space-y-6"
            >
              <div className="space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-[0.24em] text-[#B8FF2C]">
                  Contact Us
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-[-0.025em] text-white">
                  Questions or club partnerships?
                </h2>
                <p className="text-sm text-[#A1A8B3] leading-relaxed">
                  Reach out for gym onboarding, multi-branch setup, Razorpay verification, or
                  membership support.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  { icon: Mail, label: 'Support Email', value: 'support@maxfitness.in' },
                  { icon: Phone, label: 'Onboarding Desk', value: 'Via in-app callback request' },
                  { icon: MapPin, label: 'Coverage', value: 'Pan-India · Cloud Platform' },
                  { icon: Clock, label: 'Hours', value: 'Mon–Sat · 9:00 AM – 8:00 PM IST' },
                ].map((info) => {
                  const Icon = info.icon;
                  return (
                    <div
                      key={info.label}
                      className="flex items-center gap-3.5 rounded-xl border border-white/10 bg-[#101217]/80 px-4 py-3.5"
                    >
                      <div className="w-9 h-9 rounded-lg bg-[#B8FF2C]/12 border border-[#B8FF2C]/25 flex items-center justify-center text-[#B8FF2C] shrink-0">
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] uppercase tracking-[0.14em] text-[#A1A8B3]">
                          {info.label}
                        </p>
                        <p className="text-sm font-medium text-white truncate">{info.value}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: 0.08, ease: EASE_OUT }}
              className="lg:col-span-7 rounded-2xl border border-white/10 bg-[#101217]/85 backdrop-blur-xl p-6 sm:p-8"
            >
              <form onSubmit={handleContactSubmit} className="space-y-4" noValidate>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label htmlFor="landing-contact-name" className="text-xs font-medium text-[#A1A8B3]">
                      Full Name <span className="text-[#B8FF2C]">*</span>
                    </label>
                    <input
                      id="landing-contact-name"
                      type="text"
                      value={contactName}
                      onChange={(e) => {
                        setContactName(e.target.value);
                        if (contactErrors.name) {
                          setContactErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      placeholder="Your name"
                      aria-invalid={Boolean(contactErrors.name)}
                      aria-describedby={contactErrors.name ? 'landing-contact-name-err' : undefined}
                      className={`w-full h-11 rounded-xl border bg-[#08090C] px-3.5 text-sm text-white placeholder:text-[#666C79] transition-colors focus:outline-none focus:ring-2 ${
                        contactErrors.name
                          ? 'border-red-500/70 focus:ring-red-500/25'
                          : 'border-white/12 focus:border-[#B8FF2C] focus:ring-[#B8FF2C]/25'
                      }`}
                    />
                    {contactErrors.name && (
                      <p id="landing-contact-name-err" className="text-[11px] text-red-400">
                        {contactErrors.name}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="landing-contact-email" className="text-xs font-medium text-[#A1A8B3]">
                      Email Address <span className="text-[#B8FF2C]">*</span>
                    </label>
                    <input
                      id="landing-contact-email"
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
                      aria-describedby={contactErrors.email ? 'landing-contact-email-err' : undefined}
                      className={`w-full h-11 rounded-xl border bg-[#08090C] px-3.5 text-sm text-white placeholder:text-[#666C79] transition-colors focus:outline-none focus:ring-2 ${
                        contactErrors.email
                          ? 'border-red-500/70 focus:ring-red-500/25'
                          : 'border-white/12 focus:border-[#B8FF2C] focus:ring-[#B8FF2C]/25'
                      }`}
                    />
                    {contactErrors.email && (
                      <p id="landing-contact-email-err" className="text-[11px] text-red-400">
                        {contactErrors.email}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="landing-contact-phone" className="text-xs font-medium text-[#A1A8B3]">
                    Mobile Number (optional)
                  </label>
                  <input
                    id="landing-contact-phone"
                    type="tel"
                    value={contactPhone}
                    onChange={(e) => setContactPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full h-11 rounded-xl border border-white/12 bg-[#08090C] px-3.5 text-sm text-white placeholder:text-[#666C79] transition-colors focus:outline-none focus:border-[#B8FF2C] focus:ring-2 focus:ring-[#B8FF2C]/25"
                  />
                </div>

                <div className="space-y-1.5">
                  <label htmlFor="landing-contact-message" className="text-xs font-medium text-[#A1A8B3]">
                    Message <span className="text-[#B8FF2C]">*</span>
                  </label>
                  <textarea
                    id="landing-contact-message"
                    rows={4}
                    value={contactMessage}
                    onChange={(e) => {
                      setContactMessage(e.target.value);
                      if (contactErrors.message) {
                        setContactErrors((prev) => ({ ...prev, message: undefined }));
                      }
                    }}
                    placeholder="Tell us about your gym or membership goals..."
                    aria-invalid={Boolean(contactErrors.message)}
                    aria-describedby={contactErrors.message ? 'landing-contact-msg-err' : undefined}
                    className={`w-full rounded-xl border bg-[#08090C] px-3.5 py-2.5 text-sm text-white placeholder:text-[#666C79] transition-colors focus:outline-none focus:ring-2 resize-none ${
                      contactErrors.message
                        ? 'border-red-500/70 focus:ring-red-500/25'
                        : 'border-white/12 focus:border-[#B8FF2C] focus:ring-[#B8FF2C]/25'
                    }`}
                  />
                  {contactErrors.message && (
                    <p id="landing-contact-msg-err" className="text-[11px] text-red-400">
                      {contactErrors.message}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="submit"
                      disabled={contactSubmitting}
                      className={`h-11 px-7 rounded-full bg-[#B8FF2C] hover:bg-[#CCFF5C] disabled:opacity-60 text-[#060608] text-xs font-extrabold uppercase tracking-[0.1em] inline-flex items-center gap-2 transition-all cursor-pointer ${focusRing}`}
                    >
                      <Send className="w-3.5 h-3.5" />
                      {contactSubmitting ? 'Verifying…' : 'Send Inquiry'}
                    </button>
                    {contactSent && (
                      <span className="text-xs font-semibold text-[#B8FF2C] inline-flex items-center gap-1.5">
                        <Check className="w-4 h-4" />
                        Inquiry recorded
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-[#A1A8B3]/70 leading-relaxed">
                    Protected by Google reCAPTCHA v3
                    {config?.recaptchaConfigured ? ' (active server verification)' : ' (activates when reCAPTCHA keys are configured)'}
                    {' '}·{' '}
                    <a
                      href="https://policies.google.com/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-white"
                    >
                      Privacy
                    </a>{' '}
                    &amp;{' '}
                    <a
                      href="https://policies.google.com/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline hover:text-white"
                    >
                      Terms
                    </a>
                    .
                  </p>
                </div>
              </form>
            </motion.div>
          </div>
        </section>
      </main>

      {/* 10. FOOTER */}
      <footer className="bg-[#060608] border-t border-white/10 pt-16 pb-10 px-5 sm:px-8">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-4">
              <LandingLogo size="sm" />
              <p className="text-xs text-[#A1A8B3] leading-relaxed max-w-xs">
                Discover verified gyms, compare transparent memberships, and manage every check-in,
                payment, and coaching plan in one modern platform.
              </p>
              <div className="flex items-center gap-2.5 pt-1">
                {[
                  {
                    label: 'Instagram',
                    href: '#contact',
                    path: 'M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5.2A3.8 3.8 0 1 0 15.8 12 3.8 3.8 0 0 0 12 8.2zm4.8-.9a.9.9 0 1 0-.9-.9.9.9 0 0 0 .9.9z',
                  },
                  {
                    label: 'YouTube',
                    href: '#contact',
                    path: 'M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8A26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3L10 15z',
                  },
                  {
                    label: 'X',
                    href: '#contact',
                    path: 'M18.244 3h2.98l-6.51 7.44L22.37 21h-5.99l-4.69-6.13L6.32 21H3.34l6.96-7.95L2.96 3h6.14l4.24 5.6L18.244 3zm-1.05 16.2h1.65L8.2 4.7H6.43l10.764 14.5z',
                  },
                  {
                    label: 'LinkedIn',
                    href: '#contact',
                    path: 'M6.94 8.5H3.56V19h3.38V8.5zM5.25 3.5A1.96 1.96 0 1 0 5.25 7.4a1.96 1.96 0 0 0 0-3.9zM20.44 12.9c0-3.13-1.67-4.59-3.9-4.59a3.37 3.37 0 0 0-3.05 1.68V8.5H10.1V19h3.38v-5.6c0-1.48.28-2.9 2.11-2.9 1.8 0 1.83 1.69 1.83 3V19h3.02v-6.1z',
                  },
                ].map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('#contact');
                    }}
                    aria-label={social.label}
                    className={`h-9 w-9 rounded-lg border border-white/12 bg-white/[0.03] hover:border-[#B8FF2C]/50 hover:text-[#B8FF2C] text-[#A1A8B3] flex items-center justify-center transition-colors ${focusRing}`}
                  >
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                      <path d={social.path} />
                    </svg>
                  </a>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white">
                Quick Links
              </p>
              <ul className="space-y-2 text-xs text-[#A1A8B3]">
                {NAV_LINKS.map((link) => (
                  <li key={link.href}>
                    <a
                      href={link.href}
                      onClick={(e) => {
                        e.preventDefault();
                        scrollToSection(link.href);
                      }}
                      className="hover:text-[#B8FF2C] transition-colors"
                    >
                      {link.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white">
                About Us
              </p>
              <ul className="space-y-2 text-xs text-[#A1A8B3]">
                <li>
                  <a
                    href="#about"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('#about');
                    }}
                    className="hover:text-[#B8FF2C] transition-colors"
                  >
                    Why Choose Us
                  </a>
                </li>
                <li>
                  <a
                    href="#experience"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('#experience');
                    }}
                    className="hover:text-[#B8FF2C] transition-colors"
                  >
                    Fitness Experience
                  </a>
                </li>
                <li>
                  <a
                    href="#testimonials"
                    onClick={(e) => {
                      e.preventDefault();
                      scrollToSection('#testimonials');
                    }}
                    className="hover:text-[#B8FF2C] transition-colors"
                  >
                    Member Stories
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalTab('privacy')}
                    className="hover:text-[#B8FF2C] transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setLegalTab('terms')}
                    className="hover:text-[#B8FF2C] transition-colors cursor-pointer"
                  >
                    Terms &amp; Conditions
                  </button>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white">
                Contact
              </p>
              <ul className="space-y-2.5 text-xs text-[#A1A8B3]">
                <li className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#B8FF2C] shrink-0" />
                  <span>support@maxfitness.in</span>
                </li>
                <li className="flex items-center gap-2">
                  <Users className="w-3.5 h-3.5 text-[#B8FF2C] shrink-0" />
                  <span>Member &amp; Partner Support</span>
                </li>
                <li className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-[#B8FF2C] shrink-0" />
                  <span>Pan-India · Cloud Platform</span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-[#B8FF2C] shrink-0" />
                  <span>Mon–Sat · 9:00 AM – 8:00 PM IST</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-white/10 pt-6 text-center space-y-2.5">
            <p className="text-xs font-semibold text-white">
              © 2026 MAX FITNESS. All Rights Reserved.
            </p>
            <p className="text-[11px] text-[#A1A8B3]/75 max-w-3xl mx-auto leading-relaxed">
              All content, branding, designs, graphics, logos and website materials are protected by
              applicable intellectual property laws. Unauthorized copying, reproduction, distribution
              or commercial use is prohibited.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-[#A1A8B3] pt-1">
              <button
                type="button"
                onClick={() => setLegalTab('privacy')}
                className="hover:text-[#B8FF2C] transition-colors cursor-pointer"
              >
                Privacy Policy
              </button>
              <span className="text-white/20">|</span>
              <button
                type="button"
                onClick={() => setLegalTab('terms')}
                className="hover:text-[#B8FF2C] transition-colors cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
              <span className="text-white/20">|</span>
              <button
                type="button"
                onClick={() => setLegalTab('contact')}
                className="hover:text-[#B8FF2C] transition-colors cursor-pointer"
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
