import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  CreditCard,
  Download,
  MapPin,
  Phone,
  Search,
  SlidersHorizontal,
  Smartphone,
  Star,
  User,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ALL_AMENITIES } from '../../data/seedData';
import type { Gym, PaymentMethod, PaymentRecord } from '../../types';
import { downloadReceiptText, formatCurrency } from '../../utils/format';
import { SmartImage } from '../SmartImage';

export function GymDiscovery({ onEnrolled }: { onEnrolled: () => void }) {
  const { gyms, reviews, addReview, enrollMembership, profile } = useApp();

  const [queryText, setQueryText] = useState('');
  const [areaFilter, setAreaFilter] = useState('all');
  const [slotPeriod, setSlotPeriod] = useState<'all' | 'Morning' | 'Evening'>('all');
  const [maxPrice, setMaxPrice] = useState(10000);
  const [minRating, setMinRating] = useState(0);
  const [selectedAmenity, setSelectedAmenity] = useState('all');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [selectedGym, setSelectedGym] = useState<Gym | null>(null);
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [selectedSlotId, setSelectedSlotId] = useState('');
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiId, setUpiId] = useState('');
  const [isPaying, setIsPaying] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');
  const [receipt, setReceipt] = useState<PaymentRecord | null>(null);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [activePhotoUrl, setActivePhotoUrl] = useState('');

  useEffect(() => {
    if (!selectedGym) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPaying) {
        setSelectedGym(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedGym, isPaying]);

  const areas = useMemo(
    () => Array.from(new Set(gyms.map((g) => g.area))).sort(),
    [gyms],
  );

  const filteredGyms = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    return gyms.filter((gym) => {
      if (!gym.published) return false;
      const matchesQuery =
        !q ||
        gym.name.toLowerCase().includes(q) ||
        gym.area.toLowerCase().includes(q) ||
        gym.city.toLowerCase().includes(q) ||
        gym.amenities.some((a) => a.toLowerCase().includes(q));
      const matchesArea = areaFilter === 'all' || gym.area === areaFilter;
      const matchesPrice = gym.minMonthlyPrice <= maxPrice;
      const matchesRating = gym.rating >= minRating;
      const matchesAmenity = selectedAmenity === 'all' || gym.amenities.includes(selectedAmenity);
      const matchesSlot =
        slotPeriod === 'all' || gym.slots.some((s) => s.period === slotPeriod && s.enrolled < s.capacity);
      return matchesQuery && matchesArea && matchesPrice && matchesRating && matchesAmenity && matchesSlot;
    });
  }, [gyms, queryText, areaFilter, maxPrice, minRating, selectedAmenity, slotPeriod]);

  const openGymDetail = (gym: Gym) => {
    const firstOpenSlot = gym.slots.find((s) => s.enrolled < s.capacity) || gym.slots[0];
    setSelectedGym(gym);
    setActivePhotoUrl(gym.imageUrl);
    setSelectedPlanId(gym.plans.find((p) => p.popular)?.id || gym.plans[0]?.id || '');
    setSelectedSlotId(firstOpenSlot?.id || '');
    setCheckoutError('');
    setReceipt(null);
    setCheckoutOpen(false);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGym || !profile) return;
    setCheckoutError('');
    setIsPaying(true);
    try {
      const result = await enrollMembership({
        gym: selectedGym,
        planId: selectedPlanId,
        slotId: selectedSlotId,
        method: paymentMethod,
        customerName: profile.displayName,
        customerPhone: profile.phone,
      });
      setReceipt(result);
    } catch (err) {
      setCheckoutError(err instanceof Error ? err.message : 'Unable to complete enrollment right now.');
    } finally {
      setIsPaying(false);
    }
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGym || !reviewComment.trim()) return;
    await addReview(selectedGym.id, reviewRating, reviewComment);
    setReviewComment('');
  };

  const featuredGym = gyms.find((g) => g.published);
  const activeGymReviews = selectedGym
    ? reviews.filter((r) => r.gymId === selectedGym.id)
    : [];

  const chosenPlan = selectedGym?.plans.find((p) => p.id === selectedPlanId) || selectedGym?.plans[0];
  const chosenSlot = selectedGym?.slots.find((s) => s.id === selectedSlotId) || selectedGym?.slots[0];

  return (
    <div className="space-y-6">
      {/* Compact Editorial Hero */}
      <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch overflow-hidden">
        <div className="lg:col-span-7 flex flex-col justify-between space-y-5">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
              MAX FITNESS Marketplace · {gyms.length} {gyms.length === 1 ? 'listed gym' : 'listed gyms'}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-2 leading-[1.1] max-w-xl" style={{ textWrap: 'balance' }}>
              Find your training room and lock in your daily slot.
            </h1>
            <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 mt-3 max-w-lg leading-relaxed">
              Browse Morning and Evening batches, compare plans, enroll online, and check in with the front desk QR code.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Search by gym name, area, or equipment..."
                className="w-full h-11 pl-10 pr-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
            <button
              type="button"
              onClick={() => setFiltersOpen((o) => !o)}
              className={`h-11 px-4 rounded-lg border text-sm font-medium inline-flex items-center justify-center gap-2 whitespace-nowrap transition-colors ${
                filtersOpen
                  ? 'border-zinc-900 dark:border-zinc-100 bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                  : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#10182A] text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              Filters
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative rounded-xl overflow-hidden min-h-[200px] lg:min-h-[240px] bg-zinc-200 dark:bg-zinc-800">
          <SmartImage
            src={featuredGym?.imageUrl || '/src/assets/images/gym_iron_forge_1798098702582.jpg'}
            alt={featuredGym?.name || 'Training club interior'}
            className="w-full h-full object-cover"
          />
          {featuredGym && (
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex flex-col justify-end p-5">
              <p className="text-xs text-zinc-200">{featuredGym.area} · {featuredGym.city}</p>
              <p className="font-display text-lg font-semibold text-white">{featuredGym.name}</p>
              <p className="text-xs text-zinc-200 tabular-nums mt-0.5">
                From {formatCurrency(featuredGym.minMonthlyPrice)}/mo
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Morning & Evening Slot Filter Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 overflow-x-auto no-scrollbar">
          {(['all', 'Morning', 'Evening'] as const).map((period) => (
            <button
              key={period}
              type="button"
              onClick={() => setSlotPeriod(period)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
                slotPeriod === period
                  ? 'bg-white dark:bg-[#10182A] text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              {period === 'all' ? 'Any slot' : period}
            </button>
          ))}
        </div>

        <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
          Showing {filteredGyms.length} of {gyms.length} gyms
        </p>
      </div>

      {filtersOpen && (
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">Location</label>
            <select
              value={areaFilter}
              onChange={(e) => setAreaFilter(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
            >
              <option value="all">All areas</option>
              {areas.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">Amenity</label>
            <select
              value={selectedAmenity}
              onChange={(e) => setSelectedAmenity(e.target.value)}
              className="w-full h-9 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
            >
              <option value="all">Any amenity</option>
              {ALL_AMENITIES.map((a) => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Max monthly: <span className="font-mono tabular-nums">{formatCurrency(maxPrice)}</span>
            </label>
            <input
              type="range"
              min={1000}
              max={15000}
              step={500}
              value={maxPrice}
              onChange={(e) => setMaxPrice(Number(e.target.value))}
              className="w-full accent-[#0066FF] mt-2"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">Minimum rating</label>
            <select
              value={minRating}
              onChange={(e) => setMinRating(Number(e.target.value))}
              className="w-full h-9 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
            >
              <option value={0}>Any rating</option>
              <option value={4}>4.0 and up</option>
              <option value={4.5}>4.5 and up</option>
            </select>
          </div>
        </div>
      )}

      {/* Gym Marketplace Grid */}
      {filteredGyms.length === 0 ? (
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-12 text-center">
          <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
            {gyms.length === 0 ? 'No gyms listed yet' : 'No gyms match your filters'}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1.5 mb-4">
            {gyms.length === 0
              ? 'Gym owners can sign in and publish their studio to appear in this marketplace.'
              : 'Try broadening your search, area, or slot filters.'}
          </p>
          {gyms.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setQueryText('');
                setAreaFilter('all');
                setSlotPeriod('all');
                setMaxPrice(10000);
                setMinRating(0);
                setSelectedAmenity('all');
              }}
              className="h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredGyms.map((gym) => (
            <button
              key={gym.id}
              type="button"
              onClick={() => openGymDetail(gym)}
              className="group text-left rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] overflow-hidden hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors flex flex-col"
            >
              <div className="aspect-[16/9] bg-zinc-200 dark:bg-zinc-800 overflow-hidden relative">
                <SmartImage
                  src={gym.imageUrl}
                  alt={gym.name}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">
                      {gym.area} · {gym.city}
                    </p>
                    {gym.reviewCount > 0 && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-zinc-900 dark:text-zinc-100 tabular-nums shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {gym.rating.toFixed(1)}
                        <span className="text-zinc-400 font-normal">({gym.reviewCount})</span>
                      </span>
                    )}
                  </div>
                  <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                    {gym.name}
                  </h2>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 line-clamp-1">
                    {gym.tagline || gym.address}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-3 line-clamp-1">
                    {gym.amenities.slice(0, 4).join(' · ')}
                  </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-zinc-100 dark:border-[#1C2B45] flex items-center justify-between gap-3">
                  <div>
                    <span className="font-mono text-base font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                      {formatCurrency(gym.minMonthlyPrice)}
                    </span>
                    <span className="text-xs text-zinc-500 dark:text-zinc-400"> / month</span>
                  </div>
                  <span className="text-xs font-medium text-[#0066FF] dark:text-[#00A3FF]">
                    {gym.slots.length} daily slots →
                  </span>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Gym Detail & Checkout Modal */}
      {selectedGym && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedGym.name}
          onClick={(e) => {
            if (e.target === e.currentTarget && !isPaying) setSelectedGym(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-3 sm:p-5"
        >
          <div className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45]">
            <div className="relative aspect-[16/8] sm:aspect-[16/7] bg-zinc-200 dark:bg-zinc-900">
              <SmartImage src={activePhotoUrl || selectedGym.imageUrl} alt={selectedGym.name} />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <button
                type="button"
                onClick={() => setSelectedGym(null)}
                className="absolute top-3 right-3 h-10 w-10 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors"
                aria-label="Close gym profile"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="absolute bottom-4 left-5 right-5 text-white">
                <p className="text-xs text-zinc-200 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  {selectedGym.address}, {selectedGym.area}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold mt-1">
                  {selectedGym.name}
                </h2>
              </div>
            </div>

            {selectedGym.galleryImages && selectedGym.galleryImages.length > 0 && (
              <div className="px-5 pt-4 flex items-center gap-2 overflow-x-auto no-scrollbar">
                {[selectedGym.imageUrl, ...selectedGym.galleryImages].map((photoUrl, idx) => {
                  const active = (activePhotoUrl || selectedGym.imageUrl) === photoUrl;
                  return (
                    <button
                      key={`${photoUrl.slice(0, 40)}-${idx}`}
                      type="button"
                      onClick={() => setActivePhotoUrl(photoUrl)}
                      className={`h-14 w-22 rounded-lg overflow-hidden border-2 shrink-0 transition-colors ${
                        active ? 'border-[#00A3FF]' : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <SmartImage src={photoUrl} alt={`${selectedGym.name} photo ${idx + 1}`} />
                    </button>
                  );
                })}
              </div>
            )}

            <div className="p-5 sm:p-6 space-y-6">
              {receipt ? (
                <div className="rounded-xl border border-emerald-200 dark:border-emerald-900 bg-blue-50/60 dark:bg-emerald-950/20 p-6 text-center space-y-3">
                  <div className={`w-12 h-12 rounded-full text-white flex items-center justify-center mx-auto ${receipt.status === 'pending' ? 'bg-amber-500' : 'bg-emerald-600'}`}>
                    {receipt.status === 'pending' ? <Clock className="w-6 h-6" /> : <Check className="w-6 h-6" />}
                  </div>
                  <h3 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                    {receipt.status === 'pending'
                      ? 'Enrollment submitted (pending confirmation)'
                      : 'Membership active'}
                  </h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400">
                    Receipt <span className="font-mono font-medium text-zinc-900 dark:text-zinc-100">{receipt.receiptNumber}</span> ·{' '}
                    {receipt.status === 'pending'
                      ? 'Owner will verify payment and activate access'
                      : `Valid until ${receipt.validUntil}`}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {receipt.planName} · {formatCurrency(receipt.amount)} {receipt.status === 'pending' ? 'via' : 'paid via'} {receipt.method.toUpperCase()}
                  </p>
                  <div className="flex items-center justify-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() =>
                        downloadReceiptText({
                          receiptNumber: receipt.receiptNumber,
                          gymName: selectedGym.name,
                          memberName: receipt.memberName,
                          planName: receipt.planName,
                          billingCycle: receipt.billingCycle,
                          amount: receipt.amount,
                          method: receipt.method,
                          paidDate: receipt.paidDate,
                          validUntil: receipt.validUntil,
                          status: receipt.status,
                        })
                      }
                      className="h-10 px-4 rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-[#10182A] text-sm font-medium text-zinc-800 dark:text-zinc-200 inline-flex items-center gap-2"
                    >
                      <Download className="w-4 h-4" />
                      Download receipt
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGym(null);
                        onEnrolled();
                      }}
                      className="h-10 px-5 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm"
                    >
                      View my membership
                    </button>
                  </div>
                </div>
              ) : checkoutOpen ? (
                <form onSubmit={(e) => void handleCheckout(e)} className="space-y-5">
                  <div className="flex items-center justify-between border-b border-zinc-100 dark:border-[#1C2B45] pb-3">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                        Complete membership checkout
                      </h3>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        {chosenPlan?.name} · {chosenSlot?.label} ({chosenSlot?.startTime}–{chosenSlot?.endTime})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setCheckoutOpen(false)}
                      className="text-xs font-medium text-zinc-500 hover:underline"
                    >
                      Back to details
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: 'upi' as PaymentMethod, label: 'UPI', icon: Smartphone },
                      { id: 'card' as PaymentMethod, label: 'Card', icon: CreditCard },
                      { id: 'razorpay' as PaymentMethod, label: 'Razorpay', icon: CreditCard },
                      { id: 'stripe' as PaymentMethod, label: 'Stripe', icon: CreditCard },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setPaymentMethod(opt.id)}
                          className={`p-3 rounded-xl border text-left transition-colors ${
                            paymentMethod === opt.id
                              ? 'border-[#00A3FF] bg-blue-50/60 dark:bg-[#0066FF]/10 text-zinc-900 dark:text-zinc-100'
                              : 'border-zinc-200 dark:border-[#1C2B45] text-zinc-600 dark:text-zinc-400'
                          }`}
                        >
                          <Icon className="w-4 h-4 mb-1.5" />
                          <p className="text-xs font-medium">{opt.label}</p>
                        </button>
                      );
                    })}
                  </div>

                  {paymentMethod === 'upi' && (
                    <div>
                      <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                        UPI ID
                      </label>
                      <input
                        type="text"
                        value={upiId}
                        onChange={(e) => setUpiId(e.target.value)}
                        placeholder="name@upi"
                        className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                  )}

                  {checkoutError && (
                    <div role="alert" className="rounded-lg border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-600 dark:text-red-300">
                      {checkoutError}
                    </div>
                  )}

                  <div className="pt-3 border-t border-zinc-100 dark:border-[#1C2B45] flex items-center justify-between gap-4">
                    <div>
                      <p className="text-xs text-zinc-500">Total payable</p>
                      <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                        {formatCurrency(chosenPlan?.price || 0)}
                      </p>
                    </div>
                    <button
                      type="submit"
                      disabled={isPaying}
                      className="h-11 px-6 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm transition-colors disabled:opacity-60"
                    >
                      {isPaying ? 'Processing…' : 'Pay & confirm slot'}
                    </button>
                  </div>
                </form>
              ) : (
                <>
                  {selectedGym.description && (
                    <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                      {selectedGym.description}
                    </p>
                  )}

                  <div className="flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-400 pb-4 border-b border-zinc-100 dark:border-[#1C2B45]">
                    {selectedGym.amenities.map((a) => (
                      <span key={a} className="inline-flex items-center gap-1">
                        <Check className="w-3.5 h-3.5 text-[#0066FF] dark:text-[#00A3FF]" />
                        {a}
                      </span>
                    ))}
                  </div>

                  {(selectedGym.trainerName || selectedGym.trainerPhotoUrl || selectedGym.trainerPhone) && (
                    <div className="flex items-start gap-3.5 pb-4 border-b border-zinc-100 dark:border-[#1C2B45]">
                      {selectedGym.trainerPhotoUrl ? (
                        <img
                          src={selectedGym.trainerPhotoUrl}
                          alt={selectedGym.trainerName || 'Gym trainer'}
                          className="w-14 h-14 rounded-full object-cover object-top border border-zinc-200 dark:border-white/15 shrink-0"
                        />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-zinc-100 dark:bg-zinc-800 flex items-center justify-center text-zinc-600 dark:text-zinc-300 shrink-0">
                          <User className="w-6 h-6" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-[#0066FF] dark:text-[#00A3FF]">
                          Head Trainer
                        </p>
                        <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                          {selectedGym.trainerName || 'Club Trainer'}
                          {selectedGym.trainerExperience && (
                            <span className="ml-2 text-xs font-normal text-zinc-500">
                              {selectedGym.trainerExperience}
                            </span>
                          )}
                        </p>
                        {selectedGym.trainerBio && (
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-0.5 leading-relaxed">
                            {selectedGym.trainerBio}
                          </p>
                        )}
                        {selectedGym.trainerPhone && (
                          <a
                            href={`tel:${selectedGym.trainerPhone.replace(/[^\d+]/g, '')}`}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0066FF] dark:text-[#00A3FF] hover:underline mt-1.5"
                          >
                            <Phone className="w-3.5 h-3.5" />
                            <span className="font-mono tabular-nums">{selectedGym.trainerPhone}</span>
                          </a>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                      1. Select membership plan
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      {selectedGym.plans.map((plan) => {
                        const active = selectedPlanId === plan.id;
                        return (
                          <button
                            key={plan.id}
                            type="button"
                            onClick={() => setSelectedPlanId(plan.id)}
                            className={`text-left rounded-xl border p-4 transition-colors ${
                              active
                                ? 'border-[#00A3FF] bg-blue-50/40 dark:bg-[#0066FF]/10'
                                : 'border-zinc-200 dark:border-[#1C2B45] hover:border-zinc-300 dark:hover:border-zinc-700'
                            }`}
                          >
                            <p className="text-xs text-zinc-500 capitalize">{plan.billingCycle}</p>
                            <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
                              {plan.name}
                            </p>
                            <p className="font-mono text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-2 tabular-nums">
                              {formatCurrency(plan.price)}
                            </p>
                            <ul className="mt-2.5 space-y-1 text-[11px] text-zinc-600 dark:text-zinc-400">
                              {plan.features.slice(0, 3).map((f) => (
                                <li key={f}>· {f}</li>
                              ))}
                            </ul>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
                      2. Choose Morning or Evening slot
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {selectedGym.slots.map((slot) => {
                        const active = selectedSlotId === slot.id;
                        const spotsLeft = Math.max(0, slot.capacity - slot.enrolled);
                        return (
                          <button
                            key={slot.id}
                            type="button"
                            disabled={spotsLeft === 0}
                            onClick={() => setSelectedSlotId(slot.id)}
                            className={`text-left rounded-lg border px-3.5 py-2.5 flex items-center justify-between gap-2 transition-colors disabled:opacity-45 ${
                              active
                                ? 'border-[#00A3FF] bg-blue-50/40 dark:bg-[#0066FF]/10'
                                : 'border-zinc-200 dark:border-[#1C2B45]'
                            }`}
                          >
                            <div>
                              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                                {slot.label}
                              </p>
                              <p className="text-xs text-zinc-500 font-mono tabular-nums flex items-center gap-1 mt-0.5">
                                <Clock className="w-3 h-3" />
                                {slot.period} · {slot.startTime}–{slot.endTime}
                              </p>
                            </div>
                            <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                              {spotsLeft} left
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
                    <div className="text-sm text-zinc-600 dark:text-zinc-400">
                      Total: <span className="font-mono font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">{formatCurrency(chosenPlan?.price || 0)}</span>
                    </div>
                    <button
                      type="button"
                      disabled={!chosenPlan || !chosenSlot || chosenSlot.capacity - chosenSlot.enrolled <= 0}
                      onClick={() => {
                        setCheckoutError('');
                        setCheckoutOpen(true);
                      }}
                      className="h-11 px-6 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {chosenSlot && chosenSlot.capacity - chosenSlot.enrolled <= 0
                        ? 'Selected slot is full'
                        : 'Proceed to payment'}
                    </button>
                  </div>

                  <div className="pt-5 border-t border-zinc-100 dark:border-[#1C2B45] space-y-4">
                    <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                      Member reviews ({activeGymReviews.length})
                    </h3>
                    {activeGymReviews.length > 0 && (
                      <div className="space-y-3">
                        {activeGymReviews.map((rev) => (
                          <div key={rev.id} className="pb-3 border-b border-zinc-100 dark:border-[#1C2B45]/60 last:border-0">
                            <div className="flex items-center justify-between gap-2">
                              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                                {rev.authorName} · <span className="text-zinc-400 font-normal">{rev.dateStr}</span>
                              </p>
                              <span className="text-xs font-mono text-amber-600 dark:text-amber-400 tabular-nums">
                                {rev.rating}.0 / 5
                              </span>
                            </div>
                            <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                              {rev.comment}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={(e) => void handleAddReview(e)} className="flex flex-col sm:flex-row gap-2">
                      <select
                        value={reviewRating}
                        onChange={(e) => setReviewRating(Number(e.target.value))}
                        className="h-9 px-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-xs text-zinc-900 dark:text-zinc-100"
                      >
                        <option value={5}>5 stars</option>
                        <option value={4}>4 stars</option>
                        <option value={3}>3 stars</option>
                        <option value={2}>2 stars</option>
                        <option value={1}>1 star</option>
                      </select>
                      <input
                        type="text"
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                        placeholder="Share a review..."
                        className="flex-1 h-9 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-xs text-zinc-900 dark:text-zinc-100"
                      />
                      <button
                        type="submit"
                        className="h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium"
                      >
                        Post review
                      </button>
                    </form>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
