import { useEffect, useRef, useState } from 'react';
import { Camera, Check, LogOut, Mail, Phone, Save, Trash2, User } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { SlotPeriod } from '../../types';
import { compressImageFile } from '../../utils/format';

const FITNESS_GOALS = [
  'Fat loss',
  'Muscle gain',
  'Strength & power',
  'Endurance & stamina',
  'Mobility & recovery',
  'General fitness',
];

export function CustomerProfile({
  onRequestDeleteAccount,
}: {
  onRequestDeleteAccount: () => void;
}) {
  const {
    profile,
    firebaseUser,
    customerMembership,
    gyms,
    attendance,
    updateUserProfile,
    logOut,
    notify,
  } = useApp();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [phone, setPhone] = useState(profile?.phone || '');
  const [emergencyContact, setEmergencyContact] = useState(profile?.emergencyContact || '');
  const [age, setAge] = useState(profile?.age ? String(profile.age) : '');
  const [heightCm, setHeightCm] = useState(profile?.heightCm ? String(profile.heightCm) : '');
  const [weightKg, setWeightKg] = useState(profile?.weightKg ? String(profile.weightKg) : '');
  const [fitnessGoal, setFitnessGoal] = useState(profile?.fitnessGoal || 'General fitness');
  const [preferredSlot, setPreferredSlot] = useState<SlotPeriod>(profile?.preferredSlot || 'Morning');
  const [photoUrl, setPhotoUrl] = useState(profile?.photoUrl || '');

  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const savedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!profile) return;
    setDisplayName(profile.displayName || '');
    setPhone(profile.phone || '');
    setEmergencyContact(profile.emergencyContact || '');
    setAge(profile.age ? String(profile.age) : '');
    setHeightCm(profile.heightCm ? String(profile.heightCm) : '');
    setWeightKg(profile.weightKg ? String(profile.weightKg) : '');
    setFitnessGoal(profile.fitnessGoal || 'General fitness');
    setPreferredSlot(profile.preferredSlot || 'Morning');
    setPhotoUrl(profile.photoUrl || '');
  }, [profile]);

  if (!profile) return null;

  const enrolledGym = customerMembership
    ? gyms.find((g) => g.id === customerMembership.gymId)
    : undefined;
  const myWorkouts = attendance.filter(
    (a) =>
      a.memberUserId === profile.uid ||
      (customerMembership ? a.memberId === customerMembership.id : false),
  ).length;

  const parsedHeight = Number(heightCm);
  const parsedWeight = Number(weightKg);
  const bmi =
    parsedHeight >= 80 && parsedHeight <= 260 && parsedWeight >= 20 && parsedWeight <= 300
      ? parsedWeight / Math.pow(parsedHeight / 100, 2)
      : null;

  const initials = (displayName || profile.displayName || 'M')
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 90000);
      setPhotoUrl(compressed);
      await updateUserProfile(
        { photoUrl: compressed },
        { toastMessage: photoUrl ? 'Profile photo updated.' : 'Profile photo added.' },
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not upload profile photo.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = async () => {
    setPhotoUrl('');
    await updateUserProfile({ photoUrl: '' }, { toastMessage: 'Profile photo deleted.' });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) {
      notify('Please enter your full name.', 'error');
      return;
    }
    const ageNum = age.trim() ? Number(age) : undefined;
    const heightNum = heightCm.trim() ? Number(heightCm) : undefined;
    const weightNum = weightKg.trim() ? Number(weightKg) : undefined;

    if (ageNum !== undefined && (!Number.isFinite(ageNum) || ageNum < 10 || ageNum > 110)) {
      notify('Age must be between 10 and 110 years.', 'error');
      return;
    }
    if (heightNum !== undefined && (!Number.isFinite(heightNum) || heightNum < 80 || heightNum > 260)) {
      notify('Height must be between 80 and 260 cm.', 'error');
      return;
    }
    if (weightNum !== undefined && (!Number.isFinite(weightNum) || weightNum < 20 || weightNum > 300)) {
      notify('Weight must be between 20 and 300 kg.', 'error');
      return;
    }

    setSaving(true);
    setSavedNotice(false);
    try {
      await updateUserProfile({
        displayName: displayName.trim(),
        phone: phone.trim(),
        emergencyContact: emergencyContact.trim(),
        age: ageNum !== undefined ? Math.round(ageNum) : undefined,
        heightCm: heightNum,
        weightKg: weightNum,
        fitnessGoal,
        preferredSlot,
        photoUrl,
      });
      setSavedNotice(true);
      if (savedTimerRef.current) {
        window.clearTimeout(savedTimerRef.current);
      }
      savedTimerRef.current = window.setTimeout(() => {
        setSavedNotice(false);
        savedTimerRef.current = null;
      }, 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Member Profile
        </p>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          Personal details & fitness goals
        </h1>
      </div>

      {/* Header Card with Avatar + Quick Summary */}
      <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-center gap-4 min-w-0">
          <div className="relative shrink-0">
            <div className="w-20 h-20 rounded-2xl overflow-hidden bg-zinc-100 dark:bg-zinc-800 border border-zinc-200 dark:border-zinc-700 flex items-center justify-center">
              {photoUrl ? (
                <img src={photoUrl} alt={displayName || 'Member'} className="w-full h-full object-cover object-top" />
              ) : (
                <span className="font-display text-xl font-semibold text-zinc-600 dark:text-zinc-300">
                  {initials || <User className="w-7 h-7" />}
                </span>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={(e) => void handlePhotoUpload(e)}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploadingPhoto}
              onClick={() => fileInputRef.current?.click()}
              aria-label={photoUrl ? 'Change profile photo' : 'Add profile photo'}
              className="absolute -bottom-1.5 -right-1.5 h-8 w-8 rounded-full bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold flex items-center justify-center shadow-sm transition-colors disabled:opacity-60"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="min-w-0">
            <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100 truncate">
              {profile.displayName}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 truncate">
              {enrolledGym ? `${enrolledGym.name} · ${customerMembership?.planName}` : 'No active gym membership'}
            </p>
            <div className="flex flex-wrap items-center gap-2 mt-2.5">
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                className="h-8 px-3 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-xs inline-flex items-center gap-1.5 transition-colors disabled:opacity-60"
              >
                <Camera className="w-3.5 h-3.5" />
                {uploadingPhoto ? 'Uploading…' : photoUrl ? 'Change photo' : 'Add photo'}
              </button>
              {photoUrl && (
                <button
                  type="button"
                  onClick={() => void handleRemovePhoto()}
                  className="h-8 px-3 rounded-lg border border-red-200 dark:border-red-900/70 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 text-xs font-medium inline-flex items-center gap-1.5 transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete photo
                </button>
              )}
              <span className="text-[11px] text-zinc-400 ml-0.5">
                {firebaseUser ? 'Synced with cloud' : 'Saved locally'}
              </span>
            </div>
          </div>
        </div>

        {/* Summary KPIs */}
        <div className="grid grid-cols-3 gap-4 pt-4 md:pt-0 border-t md:border-t-0 border-zinc-100 dark:border-[#1C2B45] shrink-0">
          <div>
            <p className="text-[11px] text-zinc-500">Workouts</p>
            <p className="font-mono text-xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums mt-0.5">
              {myWorkouts}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500">Streak</p>
            <p className="font-mono text-xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums mt-0.5">
              {customerMembership?.streakDays || 0}d
            </p>
          </div>
          <div>
            <p className="text-[11px] text-zinc-500">BMI</p>
            <p className="font-mono text-xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums mt-0.5">
              {bmi ? bmi.toFixed(1) : '—'}
            </p>
          </div>
        </div>
      </div>

      {/* Editable Profile Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5 sm:p-6 space-y-6"
      >
        {/* Personal & Contact */}
        <div className="space-y-4">
          <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Personal & contact information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Full name *
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  required
                  type="text"
                  maxLength={100}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Email address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  readOnly
                  value={profile.email}
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-zinc-100/80 dark:bg-zinc-900/50 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-500 dark:text-zinc-400 cursor-not-allowed"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Phone number
              </label>
              <div className="relative">
                <Phone className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  maxLength={32}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full h-10 pl-9 pr-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Emergency contact
              </label>
              <input
                type="text"
                maxLength={80}
                value={emergencyContact}
                onChange={(e) => setEmergencyContact(e.target.value)}
                placeholder="Name & phone for gym front desk"
                className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
          </div>
        </div>

        {/* Fitness Metrics & Preferences */}
        <div className="pt-5 border-t border-zinc-100 dark:border-[#1C2B45] space-y-4">
          <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Fitness details & batch preference
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Age
              </label>
              <input
                type="number"
                min={10}
                max={110}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                placeholder="25"
                className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Height (cm)
              </label>
              <input
                type="number"
                min={80}
                max={260}
                value={heightCm}
                onChange={(e) => setHeightCm(e.target.value)}
                placeholder="175"
                className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Weight (kg)
              </label>
              <input
                type="number"
                min={20}
                max={300}
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="72"
                className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
              />
            </div>

            <div className="col-span-2 sm:col-span-1">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Fitness goal
              </label>
              <select
                value={fitnessGoal}
                onChange={(e) => setFitnessGoal(e.target.value)}
                className="w-full h-10 px-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
              >
                {FITNESS_GOALS.map((goal) => (
                  <option key={goal} value={goal}>
                    {goal}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2 sm:col-span-2 lg:col-span-1">
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
                Preferred slot
              </label>
              <select
                value={preferredSlot}
                onChange={(e) => setPreferredSlot(e.target.value as SlotPeriod)}
                className="w-full h-10 px-2.5 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
              >
                <option value="Morning">Morning</option>
                <option value="Evening">Evening</option>
              </select>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-zinc-100 dark:border-[#1C2B45] flex items-center justify-between gap-3">
          <div className="text-xs text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-1.5">
            {savedNotice && (
              <>
                <Check className="w-4 h-4" />
                Profile saved
              </>
            )}
          </div>
          <button
            type="submit"
            disabled={saving}
            className="h-10 px-5 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>

      {/* Account Controls */}
      <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Account & session
          </h3>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
            Sign out of this device or permanently delete your member account and records.
          </p>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => void logOut()}
            className="h-9 px-4 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign out
          </button>
          <button
            type="button"
            onClick={onRequestDeleteAccount}
            className="h-9 px-4 rounded-lg border border-red-200 dark:border-red-900/70 text-xs font-medium text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete account
          </button>
        </div>
      </div>
    </div>
  );
}
