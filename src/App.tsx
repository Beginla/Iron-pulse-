import { useState } from 'react';
import {
  Bell,
  Building2,
  CalendarCheck,
  Compass,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Moon,
  QrCode,
  ShoppingBag,
  Sun,
  Trash2,
  User,
  Utensils,
  X,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthModal } from './components/AuthModal';
import { NotificationsDrawer } from './components/NotificationsDrawer';
import { SmartImage } from './components/SmartImage';
import { OwnerOverview } from './components/owner/OwnerOverview';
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
import type { CustomerSection, OwnerSection } from './types';

const OWNER_NAV: { id: OwnerSection; label: string; short: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', short: 'Home', icon: LayoutDashboard },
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

const LANDING_GYM_PHOTOS = [
  { label: 'Performance Arena', url: '/src/assets/images/gym_apex_arena_1798098703085.jpg' },
  { label: 'Strength & Free Weights', url: '/src/assets/images/gym_iron_forge_1798098702582.jpg' },
  { label: 'Cardio & Rowing Floor', url: '/src/assets/images/gym_cardio_zone_1798138412952.jpg' },
  { label: 'Functional & Boxing Zone', url: '/src/assets/images/gym_functional_box_1798138411226.jpg' },
  { label: 'Sunlit Turf Studio', url: '/src/assets/images/gym_pulse_studio_1798098704430.jpg' },
  { label: 'Mobility & Recovery', url: '/src/assets/images/gym_zen_recovery_1798098704032.jpg' },
];

function SignedOutGate() {
  const { theme, toggleTheme, signInWithGoogleAccount, setAuthModalOpen } = useApp();

  return (
    <div className="min-h-screen bg-[#F6F6F4] dark:bg-[#0B0D0F] text-[#111315] dark:text-[#F3F4F6] flex flex-col">
      <header className="sticky top-0 z-30 h-16 px-5 sm:px-8 border-b border-zinc-200/80 dark:border-zinc-800 bg-white/90 dark:bg-[#13161A]/90 backdrop-blur-md flex items-center justify-between gap-4">
        <span className="font-display text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
          IronPulse
        </span>
        <div className="flex items-center gap-2">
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
            onClick={() => setAuthModalOpen(true)}
            className="h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium whitespace-nowrap"
          >
            Email / Phone login
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-10 sm:py-14 space-y-12">
        {/* Hero with Multi-Photo Collage */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-6">
            <div>
              <h1 className="font-display text-3xl sm:text-5xl font-semibold tracking-tight leading-[1.08]" style={{ textWrap: 'balance' }}>
                Run your gym or join your next training batch.
              </h1>
              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 mt-4 leading-relaxed max-w-md">
                Choose your portal to sign in. Gym owners manage listings, payments, diet plans, and display a desk QR code. Members discover gyms, pay online, and scan the QR to mark attendance.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-md">
              <button
                type="button"
                onClick={() => void signInWithGoogleAccount('owner')}
                className="rounded-xl bg-[#E85D04] hover:bg-[#DC2F02] text-white p-4 text-left transition-colors"
              >
                <Building2 className="w-5 h-5 mb-2" />
                <p className="text-sm font-semibold">Gym Owner</p>
                <p className="text-xs text-white/85 mt-0.5">Continue with Google</p>
              </button>
              <button
                type="button"
                onClick={() => void signInWithGoogleAccount('customer')}
                className="rounded-xl bg-white dark:bg-[#13161A] border border-zinc-200 dark:border-zinc-800 hover:border-zinc-400 dark:hover:border-zinc-600 p-4 text-left transition-colors"
              >
                <User className="w-5 h-5 mb-2 text-[#E85D04]" />
                <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">Member / Customer</p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">Continue with Google</p>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-[#E85D04] underline underline-offset-4 self-start"
            >
              Or sign in with email & password / phone OTP
            </button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-2 gap-3">
            <div className="col-span-2 aspect-[16/9] rounded-2xl overflow-hidden bg-zinc-200 dark:bg-zinc-900">
              <SmartImage
                src={LANDING_GYM_PHOTOS[0].url}
                alt={LANDING_GYM_PHOTOS[0].label}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-zinc-200 dark:bg-zinc-900">
              <SmartImage
                src={LANDING_GYM_PHOTOS[1].url}
                alt={LANDING_GYM_PHOTOS[1].label}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[4/3] rounded-2xl overflow-hidden bg-zinc-200 dark:bg-zinc-900">
              <SmartImage
                src={LANDING_GYM_PHOTOS[2].url}
                alt={LANDING_GYM_PHOTOS[2].label}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </section>

        {/* Full Training Spaces Gallery */}
        <section className="pt-8 border-t border-zinc-200/80 dark:border-zinc-800 space-y-5">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              Built for modern clubs & members
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
              Every training space in one platform
            </h2>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            {LANDING_GYM_PHOTOS.map((photo) => (
              <figure
                key={photo.url}
                className="group rounded-2xl overflow-hidden bg-white dark:bg-[#13161A] border border-zinc-200/80 dark:border-zinc-800"
              >
                <div className="aspect-[4/3] overflow-hidden bg-zinc-200 dark:bg-zinc-900">
                  <SmartImage
                    src={photo.url}
                    alt={photo.label}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                  />
                </div>
                <figcaption className="px-3.5 py-2.5 text-xs font-medium text-zinc-800 dark:text-zinc-200">
                  {photo.label}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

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
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  if (!authReady && !profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F6F6F4] dark:bg-[#0B0D0F] text-sm text-zinc-500">
        Loading IronPulse…
      </div>
    );
  }

  if (!profile || !portalRole) {
    return (
      <>
        <SignedOutGate />
        <AuthModal />
        {toasts.length > 0 && (
          <div className="fixed bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm">
            {toasts.map((toast) => (
              <div
                key={toast.id}
                className={`rounded-xl border px-4 py-3 text-xs font-medium shadow-lg flex items-center justify-between gap-3 ${
                  toast.tone === 'error'
                    ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-900 text-red-800 dark:text-red-200'
                    : 'bg-zinc-900 dark:bg-zinc-100 border-zinc-800 dark:border-zinc-200 text-white dark:text-zinc-900'
                }`}
              >
                <span>{toast.text}</span>
                <button type="button" onClick={() => dismissToast(toast.id)} aria-label="Dismiss">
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

  return (
    <div className="min-h-screen bg-[#F6F6F4] dark:bg-[#0B0D0F] text-[#111315] dark:text-[#F3F4F6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-white dark:bg-[#13161A] border-r border-zinc-200/80 dark:border-zinc-800 sticky top-0 h-screen">
        <div className="px-6 h-16 flex items-center border-b border-zinc-100 dark:border-zinc-800/80">
          <span className="font-display text-xl font-bold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
            IronPulse
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {portalRole === 'owner'
            ? OWNER_NAV.map((item) => {
                const Icon = item.icon;
                const active = ownerSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOwnerSection(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-orange-50 dark:bg-orange-950/30 text-[#E85D04]'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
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
                    onClick={() => setCustomerSection(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      active
                        ? 'bg-orange-50 dark:bg-orange-950/30 text-[#E85D04]'
                        : 'text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-900 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </button>
                );
              })}
        </nav>

        <div className="p-4 border-t border-zinc-100 dark:border-zinc-800 space-y-2.5">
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
                    className="w-full h-full object-cover"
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
                    className="w-full h-full object-cover"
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
            className="w-full h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-800 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-900 flex items-center justify-center gap-1.5 transition-colors"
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
        <header className="sticky top-0 z-30 h-14 bg-white/90 dark:bg-[#13161A]/90 backdrop-blur-md border-b border-zinc-200/80 dark:border-zinc-800 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-display text-lg font-bold tracking-tight text-zinc-900 dark:text-zinc-100 whitespace-nowrap shrink-0">
              IronPulse
            </span>
            <span className="hidden lg:inline text-sm font-medium text-zinc-500 dark:text-zinc-400 truncate">
              {portalRole === 'owner' ? 'Gym Owner Portal' : 'Member Portal'}
            </span>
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
                <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-[#E85D04] text-white text-[10px] font-mono font-semibold flex items-center justify-center">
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
                    ? 'border-[#E85D04] ring-2 ring-[#E85D04]/30'
                    : 'border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300'
                }`}
                aria-label="Open profile"
                title="Profile"
              >
                {profile.photoUrl ? (
                  <img
                    src={profile.photoUrl}
                    alt={profile.displayName}
                    className="w-full h-full object-cover"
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
          {portalRole === 'owner' ? (
            <>
              {ownerSection === 'overview' && <OwnerOverview onNavigate={setOwnerSection} />}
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
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#13161A]/95 backdrop-blur-md border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-5 h-16 pb-safe"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive =
            portalRole === 'owner' ? ownerSection === tab.id : customerSection === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                if (portalRole === 'owner') {
                  setOwnerSection(tab.id as OwnerSection);
                } else {
                  setCustomerSection(tab.id as CustomerSection);
                }
              }}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] transition-colors ${
                isActive ? 'text-[#E85D04]' : 'text-zinc-500 dark:text-zinc-400'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="text-[10px] font-medium leading-none">{tab.short}</span>
            </button>
          );
        })}
      </nav>

      <AuthModal />
      <NotificationsDrawer
        open={notifOpen}
        onClose={() => setNotifOpen(false)}
        onOpenMembership={
          portalRole === 'customer' ? () => setCustomerSection('membership') : undefined
        }
      />

      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13161A] border border-zinc-200 dark:border-zinc-800 overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
              <div className="flex items-center gap-2.5 text-red-600 dark:text-red-400">
                <Trash2 className="w-4 h-4" />
                <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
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
                  className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-500/40"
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
        <div className="fixed bottom-20 lg:bottom-5 right-4 z-50 flex flex-col gap-2 max-w-sm">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className={`rounded-xl border px-4 py-3 text-xs font-medium shadow-lg flex items-center justify-between gap-3 ${
                toast.tone === 'error'
                  ? 'bg-red-50 dark:bg-red-950 border-red-200 dark:border-red-900 text-red-800 dark:text-red-200'
                  : 'bg-zinc-900 dark:bg-zinc-100 border-zinc-800 dark:border-zinc-200 text-white dark:text-zinc-900'
              }`}
            >
              <span>{toast.text}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="opacity-70 hover:opacity-100"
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
    <ErrorBoundary>
      <AppProvider>
        <PortalShell />
      </AppProvider>
    </ErrorBoundary>
  );
}
