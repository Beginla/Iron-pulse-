import { useRef, useState } from 'react';
import { Camera, Check, ChevronLeft, ChevronRight, ImagePlus, Link2, Phone, Plus, Trash2, Upload, User, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { ALL_AMENITIES } from '../../data/seedData';
import type { BillingCycle, Gym, MembershipPlan, SlotPeriod, TimeSlot } from '../../types';
import { compressImageFile, generateCheckInCode, generateId, safeExternalUrl } from '../../utils/format';
import { SmartImage } from '../SmartImage';

const PRESET_PHOTOS = [
  { label: 'Iron Strength Hall', url: '/src/assets/images/gym_iron_forge_1798098702582.jpg' },
  { label: 'Sunlit Turf Studio', url: '/src/assets/images/gym_pulse_studio_1798098704430.jpg' },
  { label: 'Performance Arena', url: '/src/assets/images/gym_apex_arena_1798098703085.jpg' },
  { label: 'Mobility Sanctuary', url: '/src/assets/images/gym_zen_recovery_1798098704032.jpg' },
  { label: 'Cardio & Rowing Floor', url: '/src/assets/images/gym_cardio_zone_1798138412952.jpg' },
  { label: 'Functional & Boxing', url: '/src/assets/images/gym_functional_box_1798138411226.jpg' },
];

const STEPS = [
  { id: 1, title: 'Gym Basics' },
  { id: 2, title: 'Photos & Facilities' },
  { id: 3, title: 'Time Slots' },
  { id: 4, title: 'Plans & Trainer' },
];

function createBlankDraft(): Gym {
  return {
    id: 'draft-gym',
    ownerId: '',
    name: '',
    tagline: '',
    description: '',
    address: '',
    city: '',
    area: '',
    phone: '',
    imageUrl: PRESET_PHOTOS[0].url,
    galleryImages: [],
    rating: 0,
    reviewCount: 0,
    minMonthlyPrice: 2500,
    amenities: ['Power Racks', 'Locker Rooms', 'Showers'],
    slots: [
      { id: generateId('slot'), label: 'Morning Batch', period: 'Morning', startTime: '06:00', endTime: '07:30', capacity: 20, enrolled: 0 },
      { id: generateId('slot'), label: 'Evening Batch', period: 'Evening', startTime: '18:00', endTime: '19:30', capacity: 25, enrolled: 0 },
    ],
    plans: [
      { id: generateId('plan'), name: 'Monthly Standard', billingCycle: 'monthly', price: 2500, durationDays: 30, features: ['Daily batch access', 'Full floor equipment'] },
      { id: generateId('plan'), name: 'Quarterly Pro', billingCycle: 'quarterly', price: 6800, durationDays: 90, features: ['Nutrition guide', 'Flexible slot change'], popular: true },
      { id: generateId('plan'), name: 'Yearly Elite', billingCycle: 'yearly', price: 24000, durationDays: 365, features: ['Priority slots', 'Coach check-ins'] },
    ],
    trainerName: '',
    trainerPhone: '',
    trainerPhotoUrl: '',
    trainerBio: '',
    trainerExperience: '',
    checkInCode: generateCheckInCode(),
    published: true,
  };
}

export function GymOnboarding({ onDone }: { onDone: () => void }) {
  const { activeOwnerGym, gyms, setActiveOwnerGymId, saveGymProfile } = useApp();
  const [mode, setMode] = useState<'edit' | 'new'>(() => (activeOwnerGym ? 'edit' : 'new'));
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<Gym>(() => activeOwnerGym || createBlankDraft());
  const [validationError, setValidationError] = useState('');
  const [photoUrlInput, setPhotoUrlInput] = useState('');
  const [photoError, setPhotoError] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [uploadingTrainerPhoto, setUploadingTrainerPhoto] = useState(false);
  const [trainerPhotoError, setTrainerPhotoError] = useState('');
  const [customAmenity, setCustomAmenity] = useState('');
  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const trainerPhotoInputRef = useRef<HTMLInputElement>(null);

  const switchMode = (nextMode: 'edit' | 'new') => {
    setMode(nextMode);
    setStep(1);
    setValidationError('');
    setPhotoError('');
    setTrainerPhotoError('');
    setPhotoUrlInput('');
    setCustomAmenity('');
    setDraft(nextMode === 'new' ? createBlankDraft() : activeOwnerGym || createBlankDraft());
  };

  const toggleAmenity = (amenity: string) => {
    setDraft((prev) => {
      if (prev.amenities.includes(amenity)) {
        return { ...prev, amenities: prev.amenities.filter((a) => a !== amenity) };
      }
      if (prev.amenities.length >= 20) return prev;
      return { ...prev, amenities: [...prev.amenities, amenity] };
    });
  };

  const addCustomAmenity = () => {
    const trimmed = customAmenity.trim();
    if (!trimmed) return;
    if (trimmed.length > 60) {
      setPhotoError('Facility name must be 60 characters or fewer.');
      return;
    }
    if (draft.amenities.length >= 20) {
      setPhotoError('You can add up to 20 facilities and equipment items.');
      return;
    }
    if (!draft.amenities.some((a) => a.toLowerCase() === trimmed.toLowerCase())) {
      setDraft((prev) => ({ ...prev, amenities: [...prev.amenities, trimmed] }));
    }
    setCustomAmenity('');
    setPhotoError('');
  };

  const handleCoverFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoError('');
    setUploadingCover(true);
    try {
      const compressed = await compressImageFile(file, 100000);
      setDraft((prev) => ({ ...prev, imageUrl: compressed }));
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploadingCover(false);
    }
  };

  const handleGalleryFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    const existing = draft.galleryImages || [];
    const remaining = 5 - existing.length;
    if (remaining <= 0) {
      setPhotoError('You can add up to 5 gallery photos in addition to the cover image.');
      return;
    }
    setPhotoError('');
    setUploadingGallery(true);
    try {
      const added: string[] = [];
      for (const file of files.slice(0, remaining)) {
        const compressed = await compressImageFile(file, 90000);
        added.push(compressed);
      }
      setDraft((prev) => ({
        ...prev,
        galleryImages: [...(prev.galleryImages || []), ...added].slice(0, 5),
      }));
      if (files.length > remaining) {
        setPhotoError(`Added ${remaining} photo(s). Gallery limit is 5 extra photos.`);
      }
    } catch (err) {
      setPhotoError(err instanceof Error ? err.message : 'Failed to upload gallery photo.');
    } finally {
      setUploadingGallery(false);
    }
  };

  const handleTrainerPhotoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setTrainerPhotoError('');
    setUploadingTrainerPhoto(true);
    try {
      const compressed = await compressImageFile(file, 100000);
      setDraft((prev) => ({ ...prev, trainerPhotoUrl: compressed }));
    } catch (err) {
      setTrainerPhotoError(err instanceof Error ? err.message : 'Failed to upload trainer photo.');
    } finally {
      setUploadingTrainerPhoto(false);
    }
  };

  const handleApplyPhotoUrl = (target: 'cover' | 'gallery') => {
    const valid = safeExternalUrl(photoUrlInput);
    if (!valid) {
      setPhotoError('Enter a valid image URL starting with https://.');
      return;
    }
    setPhotoError('');
    if (target === 'cover') {
      setDraft((prev) => ({ ...prev, imageUrl: valid }));
    } else {
      const existing = draft.galleryImages || [];
      if (existing.length >= 5) {
        setPhotoError('You can add up to 5 gallery photos in addition to the cover image.');
        return;
      }
      if (!existing.includes(valid)) {
        setDraft((prev) => ({ ...prev, galleryImages: [...existing, valid] }));
      }
    }
    setPhotoUrlInput('');
  };

  const promoteGalleryToCover = (url: string) => {
    setDraft((prev) => {
      const oldCover = prev.imageUrl;
      const rest = (prev.galleryImages || []).filter((img) => img !== url);
      const nextGallery = oldCover && oldCover !== url ? [oldCover, ...rest].slice(0, 5) : rest;
      return { ...prev, imageUrl: url, galleryImages: nextGallery };
    });
  };

  const removeGalleryPhoto = (url: string) => {
    setDraft((prev) => ({
      ...prev,
      galleryImages: (prev.galleryImages || []).filter((img) => img !== url),
    }));
  };

  const addSlot = () => {
    if (draft.slots.length >= 12) return;
    const slot: TimeSlot = {
      id: generateId('slot'),
      label: 'Evening Batch',
      period: 'Evening',
      startTime: '19:30',
      endTime: '21:00',
      capacity: 20,
      enrolled: 0,
    };
    setDraft((prev) => ({ ...prev, slots: [...prev.slots, slot] }));
  };

  const updateSlot = (id: string, patch: Partial<TimeSlot>) => {
    setDraft((prev) => ({
      ...prev,
      slots: prev.slots.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
  };

  const removeSlot = (id: string) => {
    if (draft.slots.length <= 1) return;
    setDraft((prev) => ({ ...prev, slots: prev.slots.filter((s) => s.id !== id) }));
  };

  const updatePlan = (id: string, patch: Partial<MembershipPlan>) => {
    setDraft((prev) => ({
      ...prev,
      plans: prev.plans.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const addPlan = () => {
    if (draft.plans.length >= 6) return;
    const plan: MembershipPlan = {
      id: generateId('plan'),
      name: 'New Plan',
      billingCycle: 'monthly',
      price: 3000,
      durationDays: 30,
      features: ['Full equipment access'],
    };
    setDraft((prev) => ({ ...prev, plans: [...prev.plans, plan] }));
  };

  const removePlan = (id: string) => {
    if (draft.plans.length <= 1) return;
    setDraft((prev) => ({ ...prev, plans: prev.plans.filter((p) => p.id !== id) }));
  };

  const handleSave = async () => {
    if (draft.name.trim().length < 2 || draft.address.trim().length < 2 || !draft.area.trim() || !draft.city.trim()) {
      setValidationError('Please enter gym name (2+ chars), street address (2+ chars), area, and city.');
      setStep(1);
      return;
    }
    const invalidSlot = draft.slots.find(
      (s) => !s.label.trim() || !s.startTime || !s.endTime || !Number.isFinite(Number(s.capacity)) || Number(s.capacity) < 1 || Number(s.capacity) > 1000,
    );
    if (invalidSlot || draft.slots.length === 0) {
      setValidationError('Every time slot needs a label, start/end time, and capacity between 1 and 1,000.');
      setStep(3);
      return;
    }
    const invalidPlan = draft.plans.find(
      (p) => !p.name.trim() || !Number.isFinite(Number(p.price)) || Number(p.price) < 0 || Number(p.price) > 500000 || !Number.isFinite(Number(p.durationDays)) || Number(p.durationDays) < 1 || Number(p.durationDays) > 3650,
    );
    if (invalidPlan || draft.plans.length === 0) {
      setValidationError('Every membership plan needs a name, valid price (₹0–₹5,00,000), and duration (1–3,650 days).');
      setStep(4);
      return;
    }
    setValidationError('');
    setSaving(true);
    try {
      await saveGymProfile(draft, mode === 'new' || !activeOwnerGym);
      onDone();
    } catch (err) {
      setValidationError(err instanceof Error ? err.message : 'Could not save gym profile. Please check your inputs and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Gym Enrollment & Profile
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            {mode === 'new' || !activeOwnerGym ? 'List a new gym' : 'Manage gym profile'}
          </h1>
        </div>
        {activeOwnerGym && (
          <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-200/70 dark:bg-zinc-900 self-start">
            <button
              type="button"
              onClick={() => switchMode('edit')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'edit'
                  ? 'bg-white dark:bg-[#10182A] text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              Edit existing
            </button>
            <button
              type="button"
              onClick={() => switchMode('new')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'new'
                  ? 'bg-white dark:bg-[#10182A] text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400'
              }`}
            >
              + List new gym
            </button>
          </div>
        )}
      </div>

      {mode === 'edit' && gyms.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {gyms.map((g) => (
            <button
              key={g.id}
              type="button"
              onClick={() => {
                setActiveOwnerGymId(g.id);
                setDraft(g);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors ${
                draft.id === g.id
                  ? 'border-[#00A3FF] bg-blue-50/80 dark:bg-[#0066FF]/12 text-zinc-900 dark:text-zinc-100'
                  : 'border-zinc-200 dark:border-[#1C2B45] bg-white dark:bg-[#10182A] text-zinc-600 dark:text-zinc-400'
              }`}
            >
              {g.name}
            </button>
          ))}
        </div>
      )}

      {/* Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {STEPS.map((s) => (
          <button
            key={s.id}
            type="button"
            onClick={() => setStep(s.id)}
            className={`text-left px-3.5 py-2.5 rounded-lg border transition-colors ${
              step === s.id
                ? 'border-[#00A3FF] bg-white dark:bg-[#10182A] text-zinc-900 dark:text-zinc-100'
                : step > s.id
                  ? 'border-zinc-200 dark:border-[#1C2B45] bg-white dark:bg-[#10182A] text-zinc-700 dark:text-zinc-300'
                  : 'border-transparent bg-zinc-100 dark:bg-zinc-900 text-zinc-500 dark:text-zinc-400'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`w-5 h-5 rounded-full text-[11px] font-mono flex items-center justify-center shrink-0 ${
                  step === s.id
                    ? 'bg-[#0066FF] text-white font-semibold'
                    : step > s.id
                      ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900'
                      : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {step > s.id ? <Check className="w-3 h-3" /> : s.id}
              </span>
              <span className="text-xs font-medium truncate">{s.title}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Form Panel */}
      <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5 sm:p-6">
        {validationError && (
          <p className="mb-4 text-xs text-red-600 dark:text-red-400 font-medium">{validationError}</p>
        )}

        {step === 1 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Gym name *
              </label>
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Enter your gym name"
                className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Short tagline
              </label>
              <input
                type="text"
                value={draft.tagline}
                onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
                placeholder="Strength, conditioning & recovery"
                className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Street address *
              </label>
              <input
                type="text"
                value={draft.address}
                onChange={(e) => setDraft({ ...draft, address: e.target.value })}
                placeholder="Full street address"
                className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Neighborhood / Area *
              </label>
              <input
                type="text"
                value={draft.area}
                onChange={(e) => setDraft({ ...draft, area: e.target.value })}
                placeholder="Neighborhood or area"
                className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                City *
              </label>
              <input
                type="text"
                value={draft.city}
                onChange={(e) => setDraft({ ...draft, city: e.target.value })}
                placeholder="City"
                className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Contact phone
              </label>
              <input
                type="tel"
                value={draft.phone}
                onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
                placeholder="+91 ..."
                className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Gym description
              </label>
              <textarea
                rows={3}
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                placeholder="Describe equipment, atmosphere, and coaching style..."
                className="w-full p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-7">
            {/* Cover Photo Upload & Preview */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Cover photo
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Upload your own gym photo, paste an image URL, or pick a style below.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    ref={coverInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(e) => void handleCoverFile(e)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    disabled={uploadingCover}
                    onClick={() => coverInputRef.current?.click()}
                    className="h-9 px-3.5 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingCover ? 'Uploading…' : 'Upload cover'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                <div className="md:col-span-5 relative rounded-xl overflow-hidden aspect-[16/10] bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45]">
                  <SmartImage src={draft.imageUrl} alt={draft.name || 'Gym cover preview'} />
                </div>

                <div className="md:col-span-7 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                      Add photo by image URL
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <div className="relative flex-1">
                        <Link2 className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="url"
                          value={photoUrlInput}
                          onChange={(e) => setPhotoUrlInput(e.target.value)}
                          placeholder="https://example.com/gym-photo.jpg"
                          className="w-full h-9 pl-9 pr-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleApplyPhotoUrl('cover')}
                          className="h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#10182A] text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 whitespace-nowrap"
                        >
                          Set as cover
                        </button>
                        <button
                          type="button"
                          onClick={() => handleApplyPhotoUrl('gallery')}
                          className="h-9 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium whitespace-nowrap"
                        >
                          + Gallery
                        </button>
                      </div>
                    </div>
                  </div>

                  {photoError && (
                    <p className="text-xs text-red-600 dark:text-red-400 font-medium">{photoError}</p>
                  )}

                  <div>
                    <p className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                      Or choose a preset photo
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {PRESET_PHOTOS.map((photo) => {
                        const selected = draft.imageUrl === photo.url;
                        return (
                          <button
                            key={photo.url}
                            type="button"
                            onClick={() => {
                              setPhotoError('');
                              setDraft({ ...draft, imageUrl: photo.url });
                            }}
                            className={`rounded-lg overflow-hidden border-2 text-left transition-colors ${
                              selected
                                ? 'border-[#00A3FF]'
                                : 'border-transparent hover:border-zinc-300 dark:hover:border-zinc-700'
                            }`}
                          >
                            <div className="aspect-[16/10] bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                              <SmartImage src={photo.url} alt={photo.label} />
                            </div>
                            <p className="px-1.5 py-1 text-[10px] font-medium text-zinc-700 dark:text-zinc-300 bg-zinc-50 dark:bg-zinc-900 truncate">
                              {photo.label}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Additional Gym Gallery Photos */}
            <div className="pt-5 border-t border-zinc-100 dark:border-[#1C2B45] space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    Gallery photos ({(draft.galleryImages || []).length}/5)
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                    Add extra photos of equipment, locker rooms, or training zones.
                  </p>
                </div>
                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  multiple
                  onChange={(e) => void handleGalleryFiles(e)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploadingGallery || (draft.galleryImages || []).length >= 5}
                  onClick={() => galleryInputRef.current?.click()}
                  className="h-9 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#10182A] text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 disabled:opacity-45 whitespace-nowrap"
                >
                  <ImagePlus className="w-3.5 h-3.5" />
                  {uploadingGallery ? 'Adding…' : 'Add photos'}
                </button>
              </div>

              {(draft.galleryImages || []).length === 0 ? (
                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  className="w-full rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-zinc-50/70 dark:bg-zinc-900/40 py-7 px-4 flex flex-col items-center justify-center gap-1.5 text-center hover:border-[#00A3FF]/70 transition-colors"
                >
                  <ImagePlus className="w-5 h-5 text-zinc-400" />
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    Click to upload extra gym photos
                  </p>
                  <p className="text-[11px] text-zinc-500">JPG, PNG, or WebP · automatically resized for fast loading</p>
                </button>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                  {(draft.galleryImages || []).map((imgUrl, idx) => (
                    <div
                      key={`${imgUrl.slice(0, 48)}-${idx}`}
                      className="rounded-xl overflow-hidden border border-zinc-200 dark:border-[#1C2B45] bg-zinc-50 dark:bg-zinc-900 flex flex-col"
                    >
                      <div className="relative aspect-[4/3] bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                        <SmartImage src={imgUrl} alt={`Gym photo ${idx + 1}`} />
                        <button
                          type="button"
                          onClick={() => removeGalleryPhoto(imgUrl)}
                          aria-label="Remove photo"
                          className="absolute top-1.5 right-1.5 h-6 w-6 rounded-full bg-black/65 text-white flex items-center justify-center hover:bg-black/85"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => promoteGalleryToCover(imgUrl)}
                        className="py-1.5 px-2 text-[11px] font-medium text-zinc-700 dark:text-zinc-300 hover:text-[#0066FF] dark:hover:text-[#00A3FF] text-center transition-colors"
                      >
                        Set as cover
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Facilities & Equipment */}
            <div className="pt-5 border-t border-zinc-100 dark:border-[#1C2B45] space-y-3">
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                Facilities & equipment ({draft.amenities.length}/20 selected)
              </p>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...ALL_AMENITIES, ...draft.amenities])).map((item) => {
                  const active = draft.amenities.includes(item);
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={() => toggleAmenity(item)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-zinc-900 dark:border-zinc-100'
                          : 'bg-zinc-50 dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#1C2B45] hover:border-zinc-400'
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-col sm:flex-row gap-2 pt-1 max-w-md">
                <input
                  type="text"
                  value={customAmenity}
                  onChange={(e) => setCustomAmenity(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomAmenity();
                    }
                  }}
                  placeholder="Add custom facility (e.g. Steam Room)"
                  className="flex-1 h-9 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
                />
                <button
                  type="button"
                  onClick={addCustomAmenity}
                  className="h-9 px-3.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium inline-flex items-center justify-center gap-1 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Daily batch time slots
                </p>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Configure Morning and Evening capacity limits
                </p>
              </div>
              <button
                type="button"
                onClick={addSlot}
                className="h-9 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                Add slot
              </button>
            </div>

            <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {draft.slots.map((slot) => (
                <div key={slot.id} className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-4">
                    <label className="block text-[11px] text-zinc-500 mb-1">Batch name</label>
                    <input
                      type="text"
                      value={slot.label}
                      onChange={(e) => updateSlot(slot.id, { label: e.target.value })}
                      className="w-full h-9 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-zinc-500 mb-1">Period</label>
                    <select
                      value={slot.period}
                      onChange={(e) => updateSlot(slot.id, { period: e.target.value as SlotPeriod })}
                      className="w-full h-9 px-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                    >
                      <option value="Morning">Morning</option>
                      <option value="Evening">Evening</option>
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-zinc-500 mb-1">Start</label>
                    <input
                      type="time"
                      value={slot.startTime}
                      onChange={(e) => updateSlot(slot.id, { startTime: e.target.value })}
                      className="w-full h-9 px-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-zinc-500 mb-1">End</label>
                    <input
                      type="time"
                      value={slot.endTime}
                      onChange={(e) => updateSlot(slot.id, { endTime: e.target.value })}
                      className="w-full h-9 px-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div className="sm:col-span-1">
                    <label className="block text-[11px] text-zinc-500 mb-1">Cap</label>
                    <input
                      type="number"
                      min={1}
                      max={200}
                      value={slot.capacity}
                      onChange={(e) => updateSlot(slot.id, { capacity: Math.max(1, Number(e.target.value)) })}
                      className="w-full h-9 px-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                    />
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => removeSlot(slot.id)}
                      className="h-9 w-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                      aria-label="Remove slot"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                  Membership plans
                </p>
                <button
                  type="button"
                  onClick={addPlan}
                  className="h-9 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add plan
                </button>
              </div>
              <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {draft.plans.map((plan) => (
                  <div key={plan.id} className="py-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] text-zinc-500 mb-1">Plan name</label>
                      <input
                        type="text"
                        value={plan.name}
                        onChange={(e) => updatePlan(plan.id, { name: e.target.value })}
                        className="w-full h-9 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                    <div className="sm:col-span-3">
                      <label className="block text-[11px] text-zinc-500 mb-1">Billing cycle</label>
                      <select
                        value={plan.billingCycle}
                        onChange={(e) => {
                          const billingCycle = e.target.value as BillingCycle;
                          const durationDays = billingCycle === 'monthly' ? 30 : billingCycle === 'quarterly' ? 90 : 365;
                          updatePlan(plan.id, { billingCycle, durationDays });
                        }}
                        className="w-full h-9 px-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                      >
                        <option value="monthly">Monthly</option>
                        <option value="quarterly">Quarterly</option>
                        <option value="yearly">Yearly</option>
                      </select>
                    </div>
                    <div className="sm:col-span-4">
                      <label className="block text-[11px] text-zinc-500 mb-1">Price (INR)</label>
                      <input
                        type="number"
                        min={0}
                        value={plan.price}
                        onChange={(e) => updatePlan(plan.id, { price: Math.max(0, Number(e.target.value)) })}
                        className="w-full h-9 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                      />
                    </div>
                    <div className="sm:col-span-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => removePlan(plan.id)}
                        className="h-9 w-9 flex items-center justify-center rounded-lg text-zinc-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                        aria-label="Remove plan"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-5 border-t border-zinc-100 dark:border-[#1C2B45] space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                  Head trainer details
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Upload your gym trainer&apos;s real photo and mobile number so members can recognize and reach them directly.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-zinc-200 dark:border-[#1C2B45]">
                <div className="relative w-20 h-20 rounded-full overflow-hidden border border-zinc-200 dark:border-white/15 bg-white dark:bg-zinc-800 flex items-center justify-center shrink-0">
                  {draft.trainerPhotoUrl ? (
                    <img
                      src={draft.trainerPhotoUrl}
                      alt={draft.trainerName || 'Trainer preview'}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <User className="w-8 h-8 text-zinc-400" />
                  )}
                </div>

                <div className="space-y-2 min-w-0">
                  <input
                    ref={trainerPhotoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={handleTrainerPhotoFile}
                    className="hidden"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      disabled={uploadingTrainerPhoto}
                      onClick={() => trainerPhotoInputRef.current?.click()}
                      className="h-9 px-3.5 rounded-lg bg-zinc-900 dark:bg-[#0066FF] text-white dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      {uploadingTrainerPhoto
                        ? 'Uploading...'
                        : draft.trainerPhotoUrl
                        ? 'Change trainer pic'
                        : 'Upload trainer pic'}
                    </button>
                    {draft.trainerPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setDraft({ ...draft, trainerPhotoUrl: '' })}
                        className="h-9 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 hover:border-red-300 dark:hover:border-red-900/60 transition-colors"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                    JPG, PNG, or WebP. Automatically compressed for fast loading on mobile.
                  </p>
                  {trainerPhotoError && (
                    <p className="text-xs text-red-600 dark:text-red-400">{trainerPhotoError}</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Head trainer / Owner name
                  </label>
                  <input
                    type="text"
                    value={draft.trainerName}
                    onChange={(e) => setDraft({ ...draft, trainerName: e.target.value })}
                    placeholder="Trainer name"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Trainer mobile number
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="tel"
                      value={draft.trainerPhone || ''}
                      onChange={(e) => setDraft({ ...draft, trainerPhone: e.target.value })}
                      placeholder="+91 98765 43210"
                      className="w-full h-10 pl-9 pr-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 font-mono"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Experience
                  </label>
                  <input
                    type="text"
                    value={draft.trainerExperience}
                    onChange={(e) => setDraft({ ...draft, trainerExperience: e.target.value })}
                    placeholder="e.g. 8 years coaching"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                    Trainer bio
                  </label>
                  <textarea
                    rows={2}
                    value={draft.trainerBio}
                    onChange={(e) => setDraft({ ...draft, trainerBio: e.target.value })}
                    placeholder="Specialties, certifications, and coaching style..."
                    className="w-full p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-6 pt-5 border-t border-zinc-100 dark:border-[#1C2B45] flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="h-10 px-4 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-sm font-medium text-zinc-700 dark:text-zinc-300 disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <ChevronLeft className="w-4 h-4" />
            Previous
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.min(4, s + 1))}
              className="h-10 px-5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium inline-flex items-center gap-1.5"
            >
              Next step
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave()}
              className="h-10 px-5 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm transition-colors disabled:opacity-60"
            >
              {saving ? 'Saving…' : mode === 'new' || !activeOwnerGym ? 'Publish gym' : 'Save changes'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
