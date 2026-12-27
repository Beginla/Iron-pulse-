import { useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import {
  AlertCircle,
  Bell,
  Building2,
  CalendarCheck,
  Check,
  Compass,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Moon,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Sun,
  Trash2,
  User,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { BrandLogo } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthModal } from './components/AuthModal';
import { BillingCheckoutModal } from './components/BillingCheckoutModal';
import { LandingPage } from './components/LandingPage';
import { LegalModal, type LegalTab } from './components/LegalModal';
import { LoadingScreen } from './components/fx/LoadingScreen';
import { SuperAdminDashboard } from './components/admin/SuperAdminDashboard';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { OwnerOverview } from './components/owner/OwnerOverview';
import { OwnerMembers } from './components/owner/OwnerMembers';
import { GymOnboarding } from './components/owner/GymOnboarding';
import { OwnerPayments } from './components/owner/OwnerPayments';
import { OwnerAttendance } from './components/owner/OwnerAttendance';
import { OwnerNutrition } from './components/owner/OwnerNutrition';
import { OwnerProducts } from './components/owner/OwnerProducts';
import { GymDiscovery } from './components/customer/GymDiscovery';
import { CustomerMembership } from './components/customer/CustomerMembership';
import { CustomerAttendance } from './components/customer/CustomerAttendance';
import { CustomerNutrition } from './components/customer/CustomerNutrition';
import { CustomerProducts } from './components/customer/CustomerProducts';
import { CustomerProfile } from './components/customer/CustomerProfile';
import { AUTHORITATIVE_PLANS } from './lib/api';
import type { CustomerSection, OwnerSection, SubscriptionPlan } from './types';

const OWNER_NAV: { id: OwnerSection; label: string; short: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', short: 'Home', icon: LayoutDashboard },
  { id: 'members', label: 'Members', short: 'Members', icon: Users },
  { id: 'attendance', label: 'Desk QR & Check-In', short: 'QR', icon: QrCode },
  { id: 'payments', label: 'Payments', short: 'Revenue', icon: CreditCard },
  { id: 'onboarding', label: 'Gym Profile', short: 'Gym', icon: Building2 },
  { id: 'nutrition', label: 'Nutrition', short: 'Diet', icon: Utensils },
  { id: 'products', label: 'Products', short: 'Shop', icon: ShoppingBag },
];

const CUSTOMER_NAV: { id: CustomerSection; label: string; short: string; icon: typeof Compass }[] = [
  { id: 'discover', label: 'Discover Gyms', short: 'Discover', icon: Compass },
  { id: 'membership', label: 'Membership', short: 'Pass', icon: CreditCard },
  { id: 'attendance', label: 'Attendance & Scan', short: 'Scan QR', icon: CalendarCheck },
  { id: 'nutrition', label: 'Nutrition', short: 'Diet', icon: Utensils },
  { id: 'products', label: 'Products', short: 'Shop', icon: ShoppingBag },
  { id: 'profile', label: 'Profile', short: 'Profile', icon: User },
];

function PortalShell() {
  const {
    theme,
    toggleTheme,
    portalRole,
    profile,
    firebaseUser,
    logOut,
    deleteAccount,
    notifications,
    toasts,
    dismissToast,
    authReady,
  } = useApp();

  const [ownerSection, setOwnerSection] = useState<OwnerSection>('overview');
  const [customerSection, setCustomerSection] = useState<CustomerSection>('discover');
  const [notifOpen, setNotifOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);
  const [legalTab, setLegalTab] = useState<LegalTab>(null);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [ownerSection, customerSection, portalRole]);

  useEffect(() => {
    if (!deleteModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deleting) {
        setDeleteModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteModalOpen, deleting]);

  if (!authReady && !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#05070D] text-sm font-mono text-[#00A3FF]">
        Initializing MAX FITNESS…
      </div>
    );
  }

  if (!profile || !portalRole) {
    return (
      <>
        <LoadingScreen />
        <LandingPage
          onSelectPlan={(plan) => setSelectedPlan(plan)}
          onOpenAdmin={() => setAdminOpen(true)}
        />
        <AuthModal />
        <BillingCheckoutModal
          plan={selectedPlan}
          onClose={() => setSelectedPlan(null)}
        />
        <SuperAdminDashboard open={adminOpen} onClose={() => setAdminOpen(false)} />
        {toasts.length > 0 && (
          <div
            aria-live="polite"
            className="fixed bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm"
          >
            {toasts.map((toast) => (
              <div
                key={toast.id}
                role="status"
                className={`rounded-xl border px-4 py-3 text-xs font-medium shadow-xl backdrop-blur-md flex items-center gap-2.5 ${
                  toast.tone === 'error'
                    ? 'bg-red-950/95 border-red-500/45 text-red-100'
                    : 'bg-[#10182A]/95 border-[#00A3FF]/40 text-white'
                }`}
              >
                {toast.tone === 'error' ? (
                  <AlertCircle className="w-4 h-4 text-red-300 shrink-0" />
                ) : (
                  <Check className="w-4 h-4 text-[#00A3FF] shrink-0" />
                )}
                <span className="flex-1 leading-snug">{toast.text}</span>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  className="opacity-70 hover:opacity-100 transition-opacity shrink-0"
                  aria-label="Dismiss notification"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </>
    );
  }

  const unreadCount = notifications.filter((n) => n.userId === profile.uid && !n.read).length;
  const mobileTabs = portalRole === 'owner' ? OWNER_NAV.slice(0, 5) : CUSTOMER_NAV.slice(0, 5);
  const currentPlan =
    portalRole === 'owner' ? AUTHORITATIVE_PLANS[0] : AUTHORITATIVE_PLANS[1];
  const activeNavLabel =
    portalRole === 'owner'
      ? OWNER_NAV.find((item) => item.id === ownerSection)?.label || 'Overview'
      : CUSTOMER_NAV.find((item) => item.id === customerSection)?.label || 'Discover Gyms';

  return (
    <div className="min-h-screen bg-[#F6F6F4] dark:bg-[#05070D] text-[#111315] dark:text-[#F2F7F3] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white dark:bg-[#10182A] border-r border-zinc-200/80 dark:border-[#1C2B45] sticky top-0 h-screen">
        <div className="px-5 h-16 flex items-center border-b border-zinc-100 dark:border-[#1C2B45]">
          <BrandLogo size="sm" showSubtitle />
        </div>

        <nav aria-label="Primary navigation" className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          <p className="px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-[#A7B2C5]/65">
            Workspace
          </p>
          {portalRole === 'owner'
            ? OWNER_NAV.map((item) => {
                const Icon = item.icon;
                const active = ownerSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setOwnerSection(item.id)}
                    className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-50 dark:bg-[#0066FF]/15 text-[#0066FF] dark:text-[#00A3FF]'
                        : 'text-zinc-600 dark:text-[#A7B2C5] hover:bg-zinc-50 dark:hover:bg-white/5 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#0066FF] dark:bg-[#00A3FF]"
                      />
                    )}
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })
            : CUSTOMER_NAV.map((item) => {
                const Icon = item.icon;
                const active = customerSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setCustomerSection(item.id)}
                    className={`relative w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-blue-50 dark:bg-[#0066FF]/15 text-[#0066FF] dark:text-[#00A3FF]'
                        : 'text-zinc-600 dark:text-[#A7B2C5] hover:bg-zinc-50 dark:hover:bg-white/5 hover:text-zinc-900 dark:hover:text-white'
                    }`}
                  >
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-[#0066FF] dark:bg-[#00A3FF]"
                      />
                    )}
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}

          <div className="pt-4 mt-4 border-t border-zinc-100 dark:border-[#1C2B45] space-y-1">
            <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-zinc-400 dark:text-[#A7B2C5]/65">
              Account
            </p>
            <button
              type="button"
              onClick={() => setSelectedPlan(currentPlan)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-[#0066FF] dark:text-[#00A3FF] bg-blue-50/80 dark:bg-[#0066FF]/10 hover:bg-blue-100/80 dark:hover:bg-[#0066FF]/18 border border-blue-200/60 dark:border-[#00A3FF]/20 transition-colors whitespace-nowrap"
            >
              <CreditCard className="w-4 h-4 shrink-0" />
              Plan · ₹199
            </button>
            <button
              type="button"
              onClick={() => setAdminOpen(true)}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-zinc-600 dark:text-[#A7B2C5] hover:bg-zinc-50 dark:hover:bg-white/5 hover:text-zinc-900 dark:hover:text-white transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              Super Admin
            </button>
          </div>
        </nav>

        <div className="p-4 border-t border-zinc-100 dark:border-[#1C2B45] space-y-2.5">
          {portalRole === 'customer' ? (
            <button
              type="button"
              onClick={() => setCustomerSection('profile')}
              className="w-full flex items-center gap-2.5 min-w-0 p-1.5 -m-1.5 rounded-lg hover:bg-zinc-50 dark:hover:bg-zinc-900 text-left transition-colors"
            >
              <div className="w-8 h-8 rounded-full overflow-hidden bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
                {profile.photoUrl ? (
                  <img
                    src={profile.photoUrl}
                    alt={profile.displayName}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                  {profile.displayName}
                </p>
                <p className="text-[11px] text-zinc-500 truncate">
                  Member · {firebaseUser ? 'Cloud' : 'Local'}
                </p>
              </div>
            </button>
          ) : (
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full overflow-hidden bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
                {profile.photoUrl ? (
                  <img
                    src={profile.photoUrl}
                    alt={profile.displayName}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                  {profile.displayName}
                </p>
                <p className="text-[11px] text-zinc-500 truncate">
                  Gym Owner · {firebaseUser ? 'Cloud' : 'Local'}
                </p>
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => void logOut()}
            className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900 flex items-center justify-center gap-1.5 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmText('');
              setDeleteError('');
              setDeleteModalOpen(true);
            }}
            className="w-full h-8 px-3 rounded-lg text-[11px] font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 flex items-center justify-center gap-1.5 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete account
          </button>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#10182A]/90 backdrop-blur-md border-b border-zinc-200/80 dark:border-[#1C2B45] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
            <div className="hidden lg:flex items-center gap-2 min-w-0 text-sm">
              <span className="text-zinc-500 dark:text-[#A7B2C5] whitespace-nowrap">
                {portalRole === 'owner' ? 'Gym Owner Portal' : 'Member Portal'}
              </span>
              <span className="text-zinc-300 dark:text-[#1C2B45]">/</span>
              <span className="font-semibold text-zinc-900 dark:text-white truncate">
                {activeNavLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="h-9 w-9 rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              className="relative h-9 w-9 rounded-lg flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label="Open notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#0066FF] text-white text-[10px] font-mono font-semibold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </button>

            {portalRole === 'customer' && (
              <button
                type="button"
                onClick={() => setCustomerSection('profile')}
                className={`lg:hidden h-9 w-9 rounded-full overflow-hidden border flex items-center justify-center shrink-0 transition-colors ${
                  customerSection === 'profile'
                    ? 'border-[#00A3FF] ring-2 ring-[#00A3FF]/35'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                }`}
                aria-label="Open profile"
                title="Profile"
              >
                {profile.photoUrl ? (
                  <img
                    src={profile.photoUrl}
                    alt={profile.displayName}
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => void logOut()}
              className="lg:hidden h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
            <button
              type="button"
              onClick={() => {
                setDeleteConfirmText('');
                setDeleteError('');
                setDeleteModalOpen(true);
              }}
              className="lg:hidden h-9 w-9 rounded-lg border border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center justify-center shrink-0"
              aria-label="Delete account"
              title="Delete account"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
          <AnimatePresence mode="wait">
            <motion.div
              key={portalRole === 'owner' ? `owner-${ownerSection}` : `cust-${customerSection}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              {portalRole === 'owner' ? (
                <>
                  {ownerSection === 'overview' && <OwnerOverview onNavigate={setOwnerSection} />}
                  {ownerSection === 'members' && <OwnerMembers onNavigate={setOwnerSection} />}
                  {ownerSection === 'onboarding' && (
                    <GymOnboarding onDone={() => setOwnerSection('overview')} />
                  )}
                  {ownerSection === 'payments' && <OwnerPayments />}
                  {ownerSection === 'attendance' && <OwnerAttendance />}
                  {ownerSection === 'nutrition' && <OwnerNutrition />}
                  {ownerSection === 'products' && <OwnerProducts />}
                </>
              ) : (
                <>
                  {customerSection === 'discover' && (
                    <GymDiscovery onEnrolled={() => setCustomerSection('membership')} />
                  )}
                  {customerSection === 'membership' && (
                    <CustomerMembership onBrowseGyms={() => setCustomerSection('discover')} />
                  )}
                  {customerSection === 'attendance' && <CustomerAttendance />}
                  {customerSection === 'nutrition' && <CustomerNutrition />}
                  {customerSection === 'products' && <CustomerProducts />}
                  {customerSection === 'profile' && (
                    <CustomerProfile
                      onRequestDeleteAccount={() => {
                        setDeleteConfirmText('');
                        setDeleteError('');
                        setDeleteModalOpen(true);
                      }}
                    />
                  )}
                </>
              )}
            </motion.div>
          </AnimatePresence>

          {portalRole === 'owner' && (
            <div className="lg:hidden mt-6 flex justify-center">
              <button
                type="button"
                onClick={() => setOwnerSection(ownerSection === 'products' ? 'overview' : 'products')}
                className="text-xs font-medium text-zinc-500 dark:text-zinc-400 underline underline-offset-4"
              >
                {ownerSection === 'products' ? 'Back to Overview' : 'Manage gym products & supplements'}
              </button>
            </div>
          )}
        </main>

        <footer className="border-t border-zinc-200/80 dark:border-[#1C2B45] px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-5 text-center space-y-1.5">
          <p className="text-[11px] font-semibold text-zinc-700 dark:text-zinc-300">
            © 2026 MAX FITNESS. All Rights Reserved.
          </p>
          <p className="text-[10px] text-zinc-500 dark:text-zinc-500 max-w-2xl mx-auto leading-relaxed">
            All content, branding, designs, graphics, logos and website materials are protected by
            applicable intellectual property laws. Unauthorized copying, reproduction, distribution
            or commercial use is prohibited.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 text-[11px] text-zinc-500 dark:text-zinc-400">
            <button
              type="button"
              onClick={() => setLegalTab('privacy')}
              className="hover:text-[#0066FF] dark:hover:text-[#00A3FF] transition-colors cursor-pointer"
            >
              Privacy Policy
            </button>
            <span className="text-zinc-300 dark:text-zinc-700">|</span>
            <button
              type="button"
              onClick={() => setLegalTab('terms')}
              className="hover:text-[#0066FF] dark:hover:text-[#00A3FF] transition-colors cursor-pointer"
            >
              Terms &amp; Conditions
            </button>
            <span className="text-zinc-300 dark:text-zinc-700">|</span>
            <button
              type="button"
              onClick={() => setLegalTab('contact')}
              className="hover:text-[#0066FF] dark:hover:text-[#00A3FF] transition-colors cursor-pointer"
            >
              Contact Us
            </button>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#0B1020]/95 backdrop-blur-md border-t border-zinc-200 dark:border-[#1C2B45] grid grid-cols-5 h-16 pb-safe"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            portalRole === 'owner' ? ownerSection === tab.id : customerSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                if (portalRole === 'owner') {
                  setOwnerSection(tab.id as OwnerSection);
                } else {
                  setCustomerSection(tab.id as CustomerSection);
                }
              }}
              className={`relative flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                isActive ? 'text-[#0066FF] dark:text-[#00A3FF]' : 'text-zinc-500 dark:text-[#A7B2C5]'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-[2px] rounded-b-full bg-[#0066FF] dark:bg-[#00A3FF]"
                />
              )}
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">{tab.short}</span>
            </button>
          );
        })}
      </nav>

      <AuthModal />
      <BillingCheckoutModal
        plan={selectedPlan}
        onClose={() => setSelectedPlan(null)}
        userEmail={profile.email}
        userName={profile.displayName}
      />
      <SuperAdminDashboard open={adminOpen} onClose={() => setAdminOpen(false)} />
      <LegalModal
        activeTab={legalTab}
        onChangeTab={(tab) => setLegalTab(tab)}
        onClose={() => setLegalTab(null)}
      />
      <NotificationsDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        onOpenMembership={
          portalRole === 'customer' ? () => setCustomerSection('membership') : undefined
        }
      />

      {deleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-[#1C2B45]">
              <div className="flex items-center gap-2.5 text-red-600 dark:text-red-400">
                <Trash2 className="w-4 h-4" />
                <h3
                  id="delete-account-title"
                  className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100"
                >
                  Delete {portalRole === 'owner' ? 'owner' : 'member'} account
                </h3>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteModalOpen(false)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                aria-label="Close delete account dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (deleteConfirmText.trim().toUpperCase() !== 'DELETE') {
                  setDeleteError('Type DELETE to confirm permanent account removal.');
                  return;
                }
                setDeleteError('');
                setDeleting(true);
                try {
                  const res = await deleteAccount();
                  if (!res.ok) {
                    setDeleteError(res.error || 'Could not delete account.');
                  } else {
                    setDeleteModalOpen(false);
                  }
                } finally {
                  setDeleting(false);
                }
              }}
              className="p-5 space-y-4"
            >
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {portalRole === 'owner'
                  ? 'This permanently removes your owner account, profile, listed gym(s), products, nutrition plans, and notifications. This action cannot be undone.'
                  : 'This permanently removes your member account, profile, active gym membership record, reviews, and notifications. This action cannot be undone.'}
              </p>

              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                  Type <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">DELETE</span> to confirm
                </label>
                <input
                  type="text"
                  value={deleteConfirmText}
                  onChange={(e) => setDeleteConfirmText(e.target.value)}
                  placeholder="DELETE"
                  autoComplete="off"
                  className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500/40"
                />
              </div>

              {deleteError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{deleteError}</p>
              )}

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setDeleteModalOpen(false)}
                  className="h-9 px-4 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={deleting || deleteConfirmText.trim().toUpperCase() !== 'DELETE'}
                  className="h-9 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  {deleting ? 'Deleting…' : 'Delete permanently'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role="status"
              className={`rounded-xl border px-4 py-3 text-xs font-medium shadow-xl backdrop-blur-md flex items-center gap-2.5 ${
                toast.tone === 'error'
                  ? 'bg-red-950/95 border-red-500/45 text-red-100'
                  : 'bg-[#10182A]/95 border-[#00A3FF]/40 text-white'
              }`}
            >
              {toast.tone === 'error' ? (
                <AlertCircle className="w-4 h-4 text-red-300 shrink-0" />
              ) : (
                <Check className="w-4 h-4 text-[#00A3FF] shrink-0" />
              )}
              <span className="flex-1 leading-snug">{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="opacity-70 hover:opacity-100 transition-opacity shrink-0"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <AppProvider>
          <PortalShell />
        </AppProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}
