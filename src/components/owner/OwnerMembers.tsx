import { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Camera,
  Download,
  LogOut,
  Pencil,
  Phone,
  PlayCircle,
  Plus,
  Search,
  Snowflake,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { TODAY_STR } from '../../data/seedData';
import type { Member, MemberPaymentStatus, MemberStatus, OwnerSection } from '../../types';
import {
  addDaysFromDate,
  compressImageFile,
  csvEscape,
  formatCurrency,
  formatShortDate,
  getDaysRemaining,
} from '../../utils/format';

function memberInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'M';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function MemberAvatar({ name, photoUrl, size = 'md' }: { name: string; photoUrl?: string; size?: 'sm' | 'md' | 'lg' }) {
  const [imgError, setImgError] = useState(false);
  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);
  const dim = size === 'lg' ? 'w-14 h-14 text-base' : size === 'sm' ? 'w-8 h-8 text-[11px]' : 'w-10 h-10 text-xs';
  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={name}
        onError={() => setImgError(true)}
        className={`${dim} rounded-full object-cover object-top border border-zinc-200 dark:border-white/15 shrink-0 bg-zinc-100 dark:bg-white/5`}
      />
    );
  }
  return (
    <div
      className={`${dim} rounded-full bg-blue-50 dark:bg-[#0066FF]/12 text-[#0066FF] dark:text-[#00A3FF] border border-blue-200/70 dark:border-[#00A3FF]/25 font-display font-semibold flex items-center justify-center shrink-0`}
    >
      {memberInitials(name)}
    </div>
  );
}

type StatusFilter = 'all' | 'active' | 'expiring' | 'expired' | 'frozen' | 'exited' | 'pending';

function deriveStatusFromDueDate(
  endDate: string,
  paymentStatus: MemberPaymentStatus,
): MemberStatus {
  if (paymentStatus === 'pending') return 'pending';
  const days = getDaysRemaining(endDate);
  if (days < 0) return 'expired';
  if (days <= 5) return 'expiring';
  return 'active';
}

function getEffectiveStatus(member: Member): MemberStatus {
  if (member.status === 'frozen') return 'frozen';
  if (member.status === 'exited') return 'exited';
  if (member.status === 'pending' && member.paymentStatus === 'pending') return 'pending';
  const days = getDaysRemaining(member.endDate);
  if (days < 0) return 'expired';
  if (days <= 5) return 'expiring';
  return member.status === 'expired' ? 'expired' : 'active';
}

function statusBadgeMeta(status: MemberStatus) {
  switch (status) {
    case 'active':
      return {
        label: 'Active',
        cls: 'bg-blue-50 dark:bg-[#0066FF]/12 text-[#0066FF] dark:text-[#00A3FF] border-blue-200 dark:border-[#00A3FF]/25',
      };
    case 'expiring':
      return {
        label: 'Due soon',
        cls: 'bg-amber-50 dark:bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-400/25',
      };
    case 'expired':
      return {
        label: 'Expired',
        cls: 'bg-red-50 dark:bg-red-500/12 text-red-700 dark:text-red-300 border-red-200 dark:border-red-400/25',
      };
    case 'frozen':
      return {
        label: 'Frozen',
        cls: 'bg-sky-50 dark:bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-400/30',
      };
    case 'exited':
      return {
        label: 'Exited',
        cls: 'bg-zinc-100 dark:bg-white/8 text-zinc-600 dark:text-zinc-400 border-zinc-300 dark:border-zinc-700',
      };
    default:
      return {
        label: 'Pending',
        cls: 'bg-zinc-100 dark:bg-white/8 text-zinc-700 dark:text-zinc-300 border-zinc-200 dark:border-[#1C2B45]',
      };
  }
}

export function OwnerMembers({ onNavigate }: { onNavigate?: (section: OwnerSection) => void }) {
  const {
    activeOwnerGym,
    members,
    addManualMember,
    updateMemberDetails,
    deleteMember,
    freezeMemberMembership,
    unfreezeMemberMembership,
    exitMemberGym,
    sendFeeReminder,
    notify,
  } = useApp();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Add / Edit modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMember, setEditingMember] = useState<Member | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Member | null>(null);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [planId, setPlanId] = useState('');
  const [slotId, setSlotId] = useState('');
  const [startDate, setStartDate] = useState(TODAY_STR);
  const [endDate, setEndDate] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<MemberPaymentStatus>('paid');

  const gymMembers = useMemo(() => {
    if (!activeOwnerGym) return [];
    return members.filter((m) => m.gymId === activeOwnerGym.id);
  }, [activeOwnerGym, members]);

  const enriched = useMemo(
    () =>
      gymMembers.map((m) => ({
        member: m,
        daysLeft: getDaysRemaining(m.endDate),
        effectiveStatus: getEffectiveStatus(m),
      })),
    [gymMembers],
  );

  const counts = useMemo(() => {
    return {
      total: enriched.length,
      active: enriched.filter((x) => x.effectiveStatus === 'active').length,
      expiring: enriched.filter((x) => x.effectiveStatus === 'expiring').length,
      expired: enriched.filter((x) => x.effectiveStatus === 'expired').length,
      frozen: enriched.filter((x) => x.effectiveStatus === 'frozen').length,
      exited: enriched.filter((x) => x.effectiveStatus === 'exited').length,
      pending: enriched.filter((x) => x.effectiveStatus === 'pending').length,
    };
  }, [enriched]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enriched
      .filter(({ member, effectiveStatus }) => {
        const matchesStatus = statusFilter === 'all' || effectiveStatus === statusFilter;
        const matchesQuery =
          !q ||
          member.name.toLowerCase().includes(q) ||
          member.phone.toLowerCase().includes(q) ||
          member.email.toLowerCase().includes(q) ||
          member.planName.toLowerCase().includes(q) ||
          member.membershipCode.toLowerCase().includes(q);
        return matchesStatus && matchesQuery;
      })
      .sort((a, b) => a.daysLeft - b.daysLeft);
  }, [enriched, search, statusFilter]);

  if (!activeOwnerGym) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-10 sm:p-14 text-center max-w-2xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-[#0066FF]/12 text-[#0066FF] dark:text-[#00A3FF] flex items-center justify-center mx-auto mb-4">
          <Users className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          Set up your gym profile first
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 max-w-md mx-auto leading-relaxed">
          Add your gym plans and time slots to start tracking member names, ages, mobile numbers,
          start dates, and due dates.
        </p>
        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('onboarding')}
            className="mt-6 h-10 px-5 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Create gym profile
          </button>
        )}
      </div>
    );
  }

  const openAddModal = () => {
    const defaultPlan = activeOwnerGym.plans[0];
    const defaultSlot = activeOwnerGym.slots[0];
    setEditingMember(null);
    setName('');
    setAge('');
    setPhotoUrl('');
    setPhone('');
    setEmail('');
    setPlanId(defaultPlan?.id || '');
    setSlotId(defaultSlot?.id || '');
    setStartDate(TODAY_STR);
    setEndDate(addDaysFromDate(TODAY_STR, defaultPlan?.durationDays || 30));
    setPaymentStatus('paid');
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (member: Member) => {
    setEditingMember(member);
    setName(member.name);
    setAge(typeof member.age === 'number' ? String(member.age) : '');
    setPhotoUrl(member.photoUrl || '');
    setPhone(member.phone || '');
    setEmail(member.email || '');
    setPlanId(member.planId || activeOwnerGym.plans[0]?.id || '');
    setSlotId(member.slotId || activeOwnerGym.slots[0]?.id || '');
    setStartDate(member.startDate || TODAY_STR);
    setEndDate(member.endDate || addDaysFromDate(TODAY_STR, 30));
    setPaymentStatus(member.paymentStatus || 'paid');
    setFormError('');
    setModalOpen(true);
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setFormError('');
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 90000);
      setPhotoUrl(compressed);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not process image.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handlePlanChange = (nextPlanId: string) => {
    setPlanId(nextPlanId);
    const selected = activeOwnerGym.plans.find((p) => p.id === nextPlanId);
    if (selected && !editingMember) {
      setEndDate(addDaysFromDate(startDate || TODAY_STR, selected.durationDays));
    }
  };

  const handleStartDateChange = (nextStart: string) => {
    setStartDate(nextStart);
    const selected = activeOwnerGym.plans.find((p) => p.id === planId);
    if (nextStart && selected && !editingMember) {
      setEndDate(addDaysFromDate(nextStart, selected.durationDays));
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const trimmedName = name.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName) {
      setFormError('Enter the member full name.');
      return;
    }
    if (!trimmedPhone || trimmedPhone.replace(/\D/g, '').length < 7) {
      setFormError('Enter a valid mobile number.');
      return;
    }
    let parsedAge: number | undefined;
    if (age.trim()) {
      const n = Number(age.trim());
      if (!Number.isFinite(n) || n < 10 || n > 110) {
        setFormError('Age must be between 10 and 110.');
        return;
      }
      parsedAge = Math.round(n);
    }
    if (!startDate || !endDate) {
      setFormError('Select both start date and due date.');
      return;
    }
    if (endDate < startDate) {
      setFormError('Due date cannot be earlier than start date.');
      return;
    }

    const plan = activeOwnerGym.plans.find((p) => p.id === planId) || activeOwnerGym.plans[0];
    const slot = activeOwnerGym.slots.find((s) => s.id === slotId) || activeOwnerGym.slots[0];
    if (!plan || !slot) {
      setFormError('Add at least one plan and one time slot in Gym Profile first.');
      return;
    }

    const trimmedPhoto = photoUrl.trim();
    const computedStatus =
      editingMember && (editingMember.status === 'frozen' || editingMember.status === 'exited')
        ? editingMember.status
        : deriveStatusFromDueDate(endDate, paymentStatus);
    setSaving(true);
    try {
      if (editingMember) {
        await updateMemberDetails(editingMember.id, {
          name: trimmedName,
          age: parsedAge,
          photoUrl: trimmedPhoto || undefined,
          phone: trimmedPhone,
          email: email.trim() || editingMember.email,
          planId: plan.id,
          planName: plan.name,
          planPrice: plan.price,
          slotId: slot.id,
          slotLabel: `${slot.label} (${slot.startTime}–${slot.endTime})`,
          startDate,
          endDate,
          paymentStatus,
          status: computedStatus,
        });
      } else {
        await addManualMember({
          gymId: activeOwnerGym.id,
          userId: `walkin-${Date.now().toString(36)}`,
          name: trimmedName,
          ...(parsedAge !== undefined ? { age: parsedAge } : {}),
          ...(trimmedPhoto ? { photoUrl: trimmedPhoto } : {}),
          phone: trimmedPhone,
          email: email.trim() || `${trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '.')}@member.local`,
          planId: plan.id,
          planName: plan.name,
          planPrice: plan.price,
          slotId: slot.id,
          slotLabel: `${slot.label} (${slot.startTime}–${slot.endTime})`,
          status: computedStatus,
          paymentStatus,
          startDate,
          endDate,
        });
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(
        err instanceof Error
          ? err.message
          : 'Could not save member details. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    if (filtered.length === 0) {
      notify('No member records to export.', 'info');
      return;
    }
    const rows = [
      ['Code', 'Name', 'Age', 'Mobile Number', 'Email', 'Plan', 'Fee (INR)', 'Slot', 'Start Date', 'Due Date', 'Days Left', 'Payment', 'Status'].join(','),
      ...filtered.map(({ member, daysLeft, effectiveStatus }) =>
        [
          csvEscape(member.membershipCode),
          csvEscape(member.name),
          csvEscape(typeof member.age === 'number' ? member.age : ''),
          csvEscape(member.phone || ''),
          csvEscape(member.email || ''),
          csvEscape(member.planName),
          csvEscape(member.planPrice),
          csvEscape(member.slotLabel),
          csvEscape(member.startDate),
          csvEscape(member.endDate),
          csvEscape(daysLeft),
          csvEscape(member.paymentStatus.toUpperCase()),
          csvEscape(effectiveStatus.toUpperCase()),
        ].join(','),
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `members-${TODAY_STR}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(`Exported ${filtered.length} member record(s).`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Member Directory · {activeOwnerGym.name}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Members &amp; due dates
          </h1>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleExportCsv}
            className="h-10 px-3.5 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-white/5 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={openAddModal}
            className="h-10 px-4 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white text-sm font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            Add member
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-4 sm:p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Total members</p>
          <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1.5 tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-4 sm:p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Active</p>
          <p className="font-mono text-2xl font-semibold text-[#0066FF] dark:text-[#00A3FF] mt-1.5 tabular-nums">
            {counts.active}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-4 sm:p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Due soon (≤5d)</p>
          <p className="font-mono text-2xl font-semibold text-amber-600 dark:text-amber-300 mt-1.5 tabular-nums">
            {counts.expiring}
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-4 sm:p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Expired / Overdue</p>
          <p className="font-mono text-2xl font-semibold text-red-600 dark:text-red-400 mt-1.5 tabular-nums">
            {counts.expired}
          </p>
        </div>
      </div>

      {/* Filters & Directory */}
      <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] overflow-hidden">
        <div className="p-4 border-b border-zinc-100 dark:border-[#1C2B45] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, mobile, plan, or code..."
              className="w-full h-10 pl-9 pr-3 rounded-lg bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/30"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'all', label: `All (${counts.total})` },
                { id: 'active', label: `Active (${counts.active})` },
                { id: 'expiring', label: `Due soon (${counts.expiring})` },
                { id: 'expired', label: `Expired (${counts.expired})` },
                { id: 'frozen', label: `Frozen (${counts.frozen})` },
                { id: 'exited', label: `Exited (${counts.exited})` },
                { id: 'pending', label: `Pending (${counts.pending})` },
              ] as { id: StatusFilter; label: string }[]
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`h-8 px-3 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === pill.id
                    ? 'bg-[#0066FF] text-white font-semibold'
                    : 'bg-zinc-100 dark:bg-white/6 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200 dark:hover:bg-white/10'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="py-14 px-6 text-center space-y-3">
            <Users className="w-8 h-8 text-zinc-400 mx-auto" />
            <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
              {gymMembers.length === 0 ? 'No members added yet' : 'No matching members'}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 max-w-sm mx-auto">
              {gymMembers.length === 0
                ? 'Click “Add member” to record a member’s name, age, mobile number, plan, start date, and due date.'
                : 'Try clearing your search or status filter.'}
            </p>
            {gymMembers.length === 0 && (
              <button
                type="button"
                onClick={openAddModal}
                className="h-9 px-4 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add first member
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-[11px] uppercase tracking-wider text-zinc-500 dark:text-zinc-400 bg-zinc-50/70 dark:bg-white/[0.02] border-b border-zinc-100 dark:border-[#1C2B45]">
                  <tr>
                    <th className="text-left font-medium px-5 py-3">Member</th>
                    <th className="text-left font-medium px-3 py-3">Age</th>
                    <th className="text-left font-medium px-3 py-3">Mobile</th>
                    <th className="text-left font-medium px-3 py-3">Plan</th>
                    <th className="text-left font-medium px-3 py-3">Start Date</th>
                    <th className="text-left font-medium px-3 py-3">Due Date</th>
                    <th className="text-left font-medium px-3 py-3">Status</th>
                    <th className="text-right font-medium px-5 py-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-white/[0.06]">
                  {filtered.map(({ member, daysLeft, effectiveStatus }) => {
                    const badge = statusBadgeMeta(effectiveStatus);
                    return (
                      <tr
                        key={member.id}
                        className="hover:bg-zinc-50/60 dark:hover:bg-white/[0.02] transition-colors"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3 min-w-0">
                            <MemberAvatar name={member.name} photoUrl={member.photoUrl} size="sm" />
                            <div className="min-w-0">
                              <p className="font-medium text-zinc-900 dark:text-zinc-100 truncate">{member.name}</p>
                              <p className="text-[11px] font-mono text-zinc-500 mt-0.5 truncate">
                                {member.membershipCode}
                                {member.email && !member.email.endsWith('@member.local') ? ` · ${member.email}` : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 font-mono text-xs text-zinc-700 dark:text-zinc-300 tabular-nums">
                          {typeof member.age === 'number' ? `${member.age} yrs` : '—'}
                        </td>
                        <td className="px-3 py-3.5">
                          {member.phone ? (
                            <a
                              href={`tel:${member.phone}`}
                              className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-800 dark:text-zinc-200 hover:text-[#0066FF] dark:hover:text-[#00A3FF]"
                            >
                              <Phone className="w-3 h-3 text-zinc-400" />
                              {member.phone}
                            </a>
                          ) : (
                            <span className="text-xs text-zinc-400">—</span>
                          )}
                        </td>
                        <td className="px-3 py-3.5">
                          <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100">
                            {member.planName}
                          </p>
                          <p className="text-[11px] font-mono text-zinc-500 tabular-nums">
                            {formatCurrency(member.planPrice)}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 font-mono text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap tabular-nums">
                          {formatShortDate(member.startDate)}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <p className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
                            {formatShortDate(member.endDate)}
                          </p>
                          <p
                            className={`text-[11px] font-mono tabular-nums ${
                              daysLeft < 0
                                ? 'text-red-600 dark:text-red-400'
                                : daysLeft <= 5
                                  ? 'text-amber-600 dark:text-amber-300'
                                  : 'text-zinc-500'
                            }`}
                          >
                            {daysLeft < 0
                              ? `Expired ${Math.abs(daysLeft)}d ago`
                              : daysLeft === 0
                                ? 'Due today'
                                : `${daysLeft}d left`}
                          </p>
                        </td>
                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-medium whitespace-nowrap ${badge.cls}`}
                          >
                            {badge.label}
                          </span>
                          {effectiveStatus === 'frozen' && member.frozenAt && (
                            <p className="text-[10px] text-sky-600 dark:text-sky-300 font-mono mt-0.5">
                              Since {formatShortDate(member.frozenAt)}
                            </p>
                          )}
                          {effectiveStatus === 'exited' && member.exitedAt && (
                            <p className="text-[10px] text-zinc-500 font-mono mt-0.5">
                              On {formatShortDate(member.exitedAt)}
                            </p>
                          )}
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            {effectiveStatus === 'frozen' ? (
                              <button
                                type="button"
                                onClick={() => void unfreezeMemberMembership(member.id)}
                                className="h-8 w-8 rounded-lg border border-sky-200 dark:border-sky-400/30 text-sky-600 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-500/15 inline-flex items-center justify-center cursor-pointer"
                                aria-label={`Resume ${member.name}`}
                                title="Resume membership"
                              >
                                <PlayCircle className="w-3.5 h-3.5" />
                              </button>
                            ) : (
                              (effectiveStatus === 'active' || effectiveStatus === 'expiring') && (
                                <button
                                  type="button"
                                  onClick={() => void freezeMemberMembership(member.id)}
                                  className="h-8 w-8 rounded-lg border border-sky-200 dark:border-sky-400/30 text-sky-600 dark:text-sky-300 hover:bg-sky-50 dark:hover:bg-sky-500/15 inline-flex items-center justify-center cursor-pointer"
                                  aria-label={`Freeze ${member.name}`}
                                  title="Freeze membership"
                                >
                                  <Snowflake className="w-3.5 h-3.5" />
                                </button>
                              )
                            )}
                            {effectiveStatus !== 'exited' && (
                              <button
                                type="button"
                                onClick={() => void exitMemberGym(member.id)}
                                className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-zinc-600 dark:text-zinc-300 hover:text-amber-600 dark:hover:text-amber-300 hover:bg-zinc-100 dark:hover:bg-white/5 inline-flex items-center justify-center cursor-pointer"
                                aria-label={`Mark ${member.name} exited`}
                                title="Mark exited"
                              >
                                <LogOut className="w-3.5 h-3.5" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => openEditModal(member)}
                              className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 inline-flex items-center justify-center cursor-pointer"
                              aria-label={`Edit ${member.name}`}
                              title="Edit details"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void sendFeeReminder(member)}
                              className="h-8 w-8 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-zinc-600 dark:text-zinc-300 hover:text-[#0066FF] dark:hover:text-[#00A3FF] hover:bg-zinc-100 dark:hover:bg-white/5 inline-flex items-center justify-center cursor-pointer"
                              aria-label={`Remind ${member.name}`}
                              title="Send due reminder"
                            >
                              <Bell className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(member)}
                              className="h-8 w-8 rounded-lg border border-red-200 dark:border-red-500/25 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 inline-flex items-center justify-center cursor-pointer"
                              aria-label={`Remove ${member.name}`}
                              title="Remove member"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-zinc-100 dark:divide-white/[0.06]">
              {filtered.map(({ member, daysLeft, effectiveStatus }) => {
                const badge = statusBadgeMeta(effectiveStatus);
                return (
                  <div key={member.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-3 min-w-0">
                        <MemberAvatar name={member.name} photoUrl={member.photoUrl} size="md" />
                        <div className="min-w-0">
                          <p className="font-medium text-sm text-zinc-900 dark:text-zinc-100 truncate">
                            {member.name}
                            {typeof member.age === 'number' ? (
                              <span className="text-xs font-mono font-normal text-zinc-500 ml-1.5">
                                {member.age} yrs
                              </span>
                            ) : null}
                          </p>
                          <p className="text-xs font-mono text-zinc-500 mt-0.5">
                            {member.membershipCode}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[11px] font-medium shrink-0 ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg bg-zinc-50 dark:bg-white/[0.03] px-3 py-2">
                        <p className="text-[10px] text-zinc-500">Mobile</p>
                        {member.phone ? (
                          <a
                            href={`tel:${member.phone}`}
                            className="font-mono text-zinc-900 dark:text-zinc-200 mt-0.5 inline-block"
                          >
                            {member.phone}
                          </a>
                        ) : (
                          <p className="text-zinc-400 mt-0.5">—</p>
                        )}
                      </div>
                      <div className="rounded-lg bg-zinc-50 dark:bg-white/[0.03] px-3 py-2">
                        <p className="text-[10px] text-zinc-500">Plan</p>
                        <p className="font-medium text-zinc-900 dark:text-zinc-200 mt-0.5 truncate">
                          {member.planName} · {formatCurrency(member.planPrice)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-zinc-50 dark:bg-white/[0.03] px-3 py-2">
                        <p className="text-[10px] text-zinc-500">Start Date</p>
                        <p className="font-mono text-zinc-800 dark:text-zinc-200 mt-0.5">
                          {formatShortDate(member.startDate)}
                        </p>
                      </div>
                      <div className="rounded-lg bg-zinc-50 dark:bg-white/[0.03] px-3 py-2">
                        <p className="text-[10px] text-zinc-500">Due Date</p>
                        <p className="font-mono text-zinc-900 dark:text-zinc-100 mt-0.5">
                          {formatShortDate(member.endDate)}
                          <span
                            className={`ml-1 text-[10px] ${
                              daysLeft < 0
                                ? 'text-red-500'
                                : daysLeft <= 5
                                  ? 'text-amber-500'
                                  : 'text-zinc-500'
                            }`}
                          >
                            ({daysLeft < 0 ? `${Math.abs(daysLeft)}d ago` : `${daysLeft}d`})
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {effectiveStatus === 'frozen' ? (
                        <button
                          type="button"
                          onClick={() => void unfreezeMemberMembership(member.id)}
                          className="h-9 px-3 rounded-lg border border-sky-200 dark:border-sky-400/30 text-sky-600 dark:text-sky-300 text-xs font-medium inline-flex items-center justify-center gap-1.5"
                        >
                          <PlayCircle className="w-3.5 h-3.5" />
                          Resume
                        </button>
                      ) : (
                        (effectiveStatus === 'active' || effectiveStatus === 'expiring') && (
                          <button
                            type="button"
                            onClick={() => void freezeMemberMembership(member.id)}
                            className="h-9 px-3 rounded-lg border border-sky-200 dark:border-sky-400/30 text-sky-600 dark:text-sky-300 text-xs font-medium inline-flex items-center justify-center gap-1.5"
                          >
                            <Snowflake className="w-3.5 h-3.5" />
                            Freeze
                          </button>
                        )
                      )}
                      {effectiveStatus !== 'exited' && (
                        <button
                          type="button"
                          onClick={() => void exitMemberGym(member.id)}
                          className="h-9 px-3 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-xs font-medium text-amber-700 dark:text-amber-300 inline-flex items-center justify-center gap-1.5"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          Exit
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => openEditModal(member)}
                        className="flex-1 h-9 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-xs font-medium text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center gap-1.5"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void sendFeeReminder(member)}
                        className="flex-1 h-9 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-xs font-medium text-zinc-700 dark:text-zinc-200 inline-flex items-center justify-center gap-1.5"
                      >
                        <Bell className="w-3.5 h-3.5" />
                        Remind
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(member)}
                        className="h-9 w-9 rounded-lg border border-red-200 dark:border-red-500/25 text-red-600 dark:text-red-400 inline-flex items-center justify-center shrink-0"
                        aria-label={`Remove ${member.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Add / Edit Member Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-6 shadow-2xl my-auto">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  {editingMember ? 'Edit member details' : 'Add new member'}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Track photo, name, age, mobile number, plan, start date &amp; due date.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="h-9 w-9 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/10 cursor-pointer"
                aria-label="Close member form"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={(e) => void handleSave(e)} className="space-y-4">
              {/* Member Photo Upload */}
              <div className="flex items-center gap-4 p-3 rounded-xl bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45]">
                <MemberAvatar name={name || 'M'} photoUrl={photoUrl} size="lg" />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <p className="text-xs font-medium text-zinc-800 dark:text-zinc-200">
                    Member photo
                  </p>
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="h-8 px-3 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors">
                      <Camera className="w-3.5 h-3.5" />
                      {uploadingPhoto ? 'Uploading…' : photoUrl ? 'Change pic' : 'Upload pic'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handlePhotoChange(e)}
                        disabled={uploadingPhoto}
                        className="sr-only"
                      />
                    </label>
                    {photoUrl && (
                      <button
                        type="button"
                        onClick={() => setPhotoUrl('')}
                        className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/5 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-500">
                    JPG, PNG, or WebP · auto-compressed for fast loading
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Full name *
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter member name"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={110}
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    placeholder="e.g. 24"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Mobile number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98765 43210"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Email (optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter email address"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/30"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Plan *
                  </label>
                  <select
                    value={planId}
                    onChange={(e) => handlePlanChange(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/30"
                  >
                    {activeOwnerGym.plans.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatCurrency(p.price)})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Daily time slot
                  </label>
                  <select
                    value={slotId}
                    onChange={(e) => setSlotId(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/30"
                  >
                    {activeOwnerGym.slots.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.label} ({s.startTime}–{s.endTime})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-zinc-400" />
                    Start date *
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => handleStartDateChange(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-zinc-400" />
                    Due date *
                  </label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Payment status
                  </label>
                  <select
                    value={paymentStatus}
                    onChange={(e) => setPaymentStatus(e.target.value as MemberPaymentStatus)}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/30"
                  >
                    <option value="paid">Paid</option>
                    <option value="pending">Pending</option>
                    <option value="overdue">Overdue</option>
                  </select>
                </div>
              </div>

              {formError && (
                <p className="text-xs font-medium text-red-600 dark:text-red-400">{formError}</p>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-10 px-4 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-10 px-5 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
                >
                  {saving ? 'Saving…' : editingMember ? 'Save changes' : 'Add member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Remove {deleteTarget.name}?
            </h3>
            <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
              This will permanently remove this member record ({deleteTarget.membershipCode}) from
              your roster.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-9 px-4 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-xs font-medium text-zinc-700 dark:text-zinc-300 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const targetId = deleteTarget.id;
                  setDeleteTarget(null);
                  await deleteMember(targetId);
                }}
                className="h-9 px-4 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
