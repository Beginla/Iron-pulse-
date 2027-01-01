import { useEffect, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Camera,
  Clock,
  Copy,
  Download,
  History,
  LogIn,
  LogOut,
  Maximize2,
  Plus,
  Printer,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { Member } from '../../types';
import {
  addDaysFromDate,
  buildGymQrPayload,
  compressImageFile,
  csvEscape,
  formatShortDate,
  getDaysRemaining,
  toLocalIsoDate,
} from '../../utils/format';

export function OwnerAttendance() {
  const {
    activeOwnerGym,
    members,
    attendance,
    rotateGymCheckInCode,
    toggleMemberCheckIn,
    addManualMember,
    notify,
  } = useApp();

  const todayStr = toLocalIsoDate();
  const [search, setSearch] = useState('');
  const [slotFilter, setSlotFilter] = useState<string>('all');
  const [deskQrModalOpen, setDeskQrModalOpen] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [historyMember, setHistoryMember] = useState<Member | null>(null);
  const [addOpen, setAddOpen] = useState(false);

  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('');
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newSlotId, setNewSlotId] = useState('');
  const [newPlanId, setNewPlanId] = useState('');
  const [newStartDate, setNewStartDate] = useState(todayStr);
  const [newEndDate, setNewEndDate] = useState('');

  const [recordSearch, setRecordSearch] = useState('');
  const [recordDate, setRecordDate] = useState('');
  const [recordSlot, setRecordSlot] = useState('all');
  const [recordMethod, setRecordMethod] = useState<'all' | 'qr' | 'toggle' | 'search'>('all');

  useEffect(() => {
    if (!deskQrModalOpen && !historyMember && !addOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (addOpen) setAddOpen(false);
      else if (historyMember) setHistoryMember(null);
      else if (deskQrModalOpen) setDeskQrModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deskQrModalOpen, historyMember, addOpen]);

  if (!activeOwnerGym) {
    return (
      <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
        List your gym first to generate your Desk Check-In QR code and track attendance.
      </div>
    );
  }

  const gymId = activeOwnerGym.id;
  const qrPayload = buildGymQrPayload(activeOwnerGym.id, activeOwnerGym.checkInCode);
  const gymMembers = members.filter((m) => m.gymId === gymId);
  const gymAttendance = attendance
    .filter((a) => a.gymId === gymId)
    .slice()
    .sort((a, b) => b.dateStr.localeCompare(a.dateStr) || b.checkInTime.localeCompare(a.checkInTime));
  const todayLogs = gymAttendance.filter((a) => a.dateStr === todayStr);
  const currentlyInsideCount = gymMembers.filter((m) => m.isCheckedIn).length;
  const qrCheckInsCount = gymAttendance.filter((a) => a.method === 'qr').length;

  const filteredRecords = gymAttendance.filter((log) => {
    const matchDate = !recordDate || log.dateStr === recordDate;
    const matchSlot = recordSlot === 'all' || log.slotId === recordSlot;
    const matchMethod = recordMethod === 'all' || log.method === recordMethod;
    const q = recordSearch.trim().toLowerCase();
    const matchSearch =
      !q ||
      log.memberName.toLowerCase().includes(q) ||
      log.slotLabel.toLowerCase().includes(q) ||
      log.dateStr.includes(q);
    return matchDate && matchSlot && matchMethod && matchSearch;
  });

  const handleExportCsv = () => {
    if (filteredRecords.length === 0) {
      notify('No attendance records to export.', 'info');
      return;
    }
    const rows = [
      ['Date', 'Member', 'Time Slot', 'Check-in', 'Check-out', 'Method', 'Status'].join(','),
      ...filteredRecords.map((log) =>
        [
          csvEscape(log.dateStr),
          csvEscape(log.memberName),
          csvEscape(log.slotLabel),
          csvEscape(log.checkInTime),
          csvEscape(log.checkOutTime || ''),
          csvEscape(log.method.toUpperCase()),
          csvEscape(log.status === 'in' ? 'Inside' : 'Checked out'),
        ].join(','),
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendance-records-${recordDate || todayStr}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify(`Exported ${filteredRecords.length} attendance record(s).`);
  };

  const filteredMembers = gymMembers.filter((m) => {
    const matchSlot = slotFilter === 'all' || m.slotId === slotFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      m.name.toLowerCase().includes(q) ||
      m.membershipCode.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q);
    return matchSlot && matchSearch;
  });

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeOwnerGym.checkInCode);
      notify(`Copied check-in code ${activeOwnerGym.checkInCode}.`);
    } catch {
      notify(activeOwnerGym.checkInCode, 'info');
    }
  };

  const handleRotateCode = async () => {
    setRotating(true);
    try {
      await rotateGymCheckInCode(activeOwnerGym.id);
    } finally {
      setRotating(false);
    }
  };

  const handleOpenAdd = () => {
    const defaultPlan = activeOwnerGym.plans[0];
    setNewSlotId(activeOwnerGym.slots[0]?.id || '');
    setNewPlanId(defaultPlan?.id || '');
    setNewStartDate(todayStr);
    setNewEndDate(addDaysFromDate(todayStr, defaultPlan?.durationDays || 30));
    setNewPhotoUrl('');
    setAddOpen(true);
  };

  const handleAddPhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const compressed = await compressImageFile(file, 90000);
      setNewPhotoUrl(compressed);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not process photo.', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newName.trim();
    if (!trimmedName) {
      notify('Enter the member full name.', 'error');
      return;
    }
    const plan = activeOwnerGym.plans.find((p) => p.id === newPlanId) || activeOwnerGym.plans[0];
    const slot = activeOwnerGym.slots.find((s) => s.id === newSlotId) || activeOwnerGym.slots[0];
    if (!plan || !slot) {
      notify('Add at least one plan and time slot in Gym Profile first.', 'error');
      return;
    }
    let validAge: number | undefined;
    if (newAge.trim()) {
      const parsedAge = Number(newAge.trim());
      if (!Number.isFinite(parsedAge) || parsedAge < 10 || parsedAge > 110) {
        notify('Member age must be between 10 and 110.', 'error');
        return;
      }
      validAge = Math.round(parsedAge);
    }
    const start = newStartDate || todayStr;
    const due = newEndDate || addDaysFromDate(start, plan.durationDays);
    if (due < start) {
      notify('Due date cannot be earlier than start date.', 'error');
      return;
    }
    const daysLeft = getDaysRemaining(due);
    const computedStatus = daysLeft < 0 ? 'expired' : daysLeft <= 5 ? 'expiring' : 'active';
    const trimmedPhoto = newPhotoUrl.trim();
    const emailLocalPart = trimmedName.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '') || 'member';
    await addManualMember({
      gymId: activeOwnerGym.id,
      userId: `walkin-${Date.now().toString(36)}`,
      name: trimmedName,
      ...(validAge !== undefined ? { age: validAge } : {}),
      ...(trimmedPhoto ? { photoUrl: trimmedPhoto } : {}),
      email: newEmail.trim() || `${emailLocalPart}@member.local`,
      phone: newPhone.trim(),
      planId: plan.id,
      planName: plan.name,
      planPrice: plan.price,
      slotId: slot.id,
      slotLabel: `${slot.label} (${slot.startTime}–${slot.endTime})`,
      status: computedStatus,
      paymentStatus: 'paid',
      startDate: start,
      endDate: due,
    });
    setNewName('');
    setNewAge('');
    setNewPhotoUrl('');
    setNewPhone('');
    setNewEmail('');
    setAddOpen(false);
  };

  const selectedMemberLogs = historyMember
    ? attendance.filter((a) => a.memberId === historyMember.id)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Daily Attendance · {todayStr}
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Check-in QR & active floor roster
          </h1>
        </div>
        <button
          type="button"
          onClick={handleOpenAdd}
          className="h-10 px-4 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm inline-flex items-center gap-1.5 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add member
        </button>
      </div>

      {/* Prominent Gym Desk Check-In QR Card */}
      <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5 sm:p-6 flex flex-col md:flex-row items-center gap-6">
        <div className="p-4 rounded-xl bg-white border border-zinc-200 shrink-0">
          <QRCodeSVG value={qrPayload} size={160} level="M" />
        </div>

        <div className="flex-1 text-center md:text-left space-y-3 min-w-0">
          <div>
            <p className="text-xs font-medium text-[#0066FF] dark:text-[#00A3FF]">Front Desk Attendance QR</p>
            <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5">
              {activeOwnerGym.name}
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-1 max-w-lg leading-relaxed">
              Display this QR code at your reception desk. Enrolled members scan it from their Attendance tab to instantly check in or check out.
            </p>
          </div>

          <div className="flex items-center justify-center md:justify-start gap-2">
            <span className="text-xs text-zinc-500">Manual check-in code:</span>
            <span className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100 tracking-wider">
              {activeOwnerGym.checkInCode}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center md:justify-start gap-2 pt-1">
            <button
              type="button"
              onClick={() => setDeskQrModalOpen(true)}
              className="h-9 px-3.5 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              Enlarge for desk
            </button>
            <button
              type="button"
              onClick={() => void handleCopyCode()}
              className="h-9 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy code
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              Print stand
            </button>
            <button
              type="button"
              disabled={rotating}
              onClick={() => void handleRotateCode()}
              className="h-9 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${rotating ? 'animate-spin' : ''}`} />
              Rotate code
            </button>
          </div>
        </div>
      </div>

      {/* Active Members Per Time Slot */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {activeOwnerGym.slots.map((slot) => {
          const activeNow = gymMembers.filter((m) => m.slotId === slot.id && m.isCheckedIn).length;
          const isSelected = slotFilter === slot.id;
          return (
            <button
              key={slot.id}
              type="button"
              onClick={() => setSlotFilter(isSelected ? 'all' : slot.id)}
              className={`text-left rounded-xl p-3.5 border transition-colors ${
                isSelected
                  ? 'border-[#00A3FF] bg-blue-50/60 dark:bg-[#0066FF]/10'
                  : 'border-zinc-200/80 dark:border-[#1C2B45] bg-white dark:bg-[#10182A] hover:border-zinc-300 dark:hover:border-zinc-700'
              }`}
            >
              <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                {slot.label}
              </p>
              <p className="text-[11px] text-zinc-500 dark:text-zinc-400 font-mono tabular-nums mt-0.5">
                {slot.period} · {slot.startTime}–{slot.endTime}
              </p>
              <p className="mt-2 font-mono text-lg font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                {activeNow}
                <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400 ml-1">
                  in floor
                </span>
              </p>
            </button>
          );
        })}
      </div>

      {/* Search & Roster */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] overflow-hidden">
          <div className="p-4 border-b border-zinc-100 dark:border-[#1C2B45] flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, code, or phone..."
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
            {slotFilter !== 'all' && (
              <button
                type="button"
                onClick={() => setSlotFilter('all')}
                className="text-xs font-medium text-[#0066FF] dark:text-[#00A3FF] hover:underline self-start sm:self-center"
              >
                Show all slots
              </button>
            )}
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
            {filteredMembers.length === 0 ? (
              <p className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                No members enrolled yet. Add a walk-in member or share your gym listing.
              </p>
            ) : (
              filteredMembers.map((member) => (
                <div
                  key={member.id}
                  className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {member.photoUrl ? (
                      <img
                        src={member.photoUrl}
                        alt={member.name}
                        className="w-10 h-10 rounded-full object-cover border border-zinc-200 dark:border-white/15 shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-[#0066FF]/12 text-[#0066FF] dark:text-[#00A3FF] border border-blue-200/70 dark:border-[#00A3FF]/25 font-display font-semibold text-xs flex items-center justify-center shrink-0">
                        {member.name.trim().slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-2">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                          {member.name}
                        </p>
                        <span className="font-mono text-xs text-zinc-500 shrink-0">
                          {member.membershipCode}
                        </span>
                      </div>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums truncate">
                        {typeof member.age === 'number' ? `${member.age} yrs · ` : ''}
                        {member.phone ? `${member.phone} · ` : ''}
                        {member.planName} · {member.slotLabel}
                      </p>
                      <p className="text-[11px] font-mono text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums truncate">
                        Start {formatShortDate(member.startDate)} · Due {formatShortDate(member.endDate)} ·{' '}
                        <span className={member.isCheckedIn ? 'text-emerald-700 dark:text-emerald-400 font-medium' : ''}>
                          {member.isCheckedIn ? `Inside since ${member.lastCheckInAt}` : `Last seen ${member.lastCheckInAt}`}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => setHistoryMember(member)}
                      className="h-9 px-2.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 inline-flex items-center gap-1"
                    >
                      <History className="w-3.5 h-3.5" />
                      History
                    </button>
                    <button
                      type="button"
                      onClick={() => void toggleMemberCheckIn(member.id, 'toggle')}
                      className={`h-9 px-3.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                        member.isCheckedIn
                          ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-800 dark:text-zinc-200 hover:bg-zinc-200 dark:hover:bg-zinc-700'
                          : 'bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 hover:opacity-90'
                      }`}
                    >
                      {member.isCheckedIn ? (
                        <>
                          <LogOut className="w-3.5 h-3.5" />
                          Check out
                        </>
                      ) : (
                        <>
                          <LogIn className="w-3.5 h-3.5" />
                          Check in
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Today's Live Log */}
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Today’s log
            </h2>
            <span className="font-mono text-xs text-zinc-500 tabular-nums">
              {todayLogs.length} entries
            </span>
          </div>
          <div className="space-y-3">
            {todayLogs.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400 py-6 text-center">
                No check-ins recorded today yet.
              </p>
            ) : (
              todayLogs.map((log) => (
                <div
                  key={log.id}
                  className="pb-3 border-b border-zinc-100 dark:border-[#1C2B45]/70 last:border-0 last:pb-0"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                      {log.memberName}
                    </p>
                    <span
                      className={`text-xs font-medium ${
                        log.status === 'in'
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-zinc-500 dark:text-zinc-400'
                      }`}
                    >
                      {log.status === 'in' ? 'Checked in' : 'Checked out'}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 flex items-center gap-1.5 font-mono tabular-nums">
                    <Clock className="w-3 h-3" />
                    {log.checkInTime}
                    {log.checkOutTime ? ` → ${log.checkOutTime}` : ''} · via {log.method.toUpperCase()}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Complete Member Attendance Records */}
      <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] overflow-hidden">
        <div className="p-5 border-b border-zinc-100 dark:border-[#1C2B45] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Member attendance records
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                Full check-in and check-out history across all dates and time slots
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="h-9 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          </div>

          {/* Summary KPI strip */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/70 dark:border-[#1C2B45] p-3">
              <p className="text-[11px] text-zinc-500">Total records</p>
              <p className="font-mono text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-nums">
                {gymAttendance.length}
              </p>
            </div>
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/70 dark:border-[#1C2B45] p-3">
              <p className="text-[11px] text-zinc-500">Today’s check-ins</p>
              <p className="font-mono text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-nums">
                {todayLogs.length}
              </p>
            </div>
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/70 dark:border-[#1C2B45] p-3">
              <p className="text-[11px] text-zinc-500">Inside now</p>
              <p className="font-mono text-lg font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5 tabular-nums">
                {currentlyInsideCount}
              </p>
            </div>
            <div className="rounded-lg bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/70 dark:border-[#1C2B45] p-3">
              <p className="text-[11px] text-zinc-500">QR check-ins</p>
              <p className="font-mono text-lg font-semibold text-[#0066FF] dark:text-[#00A3FF] mt-0.5 tabular-nums">
                {qrCheckInsCount}
              </p>
            </div>
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={recordSearch}
                onChange={(e) => setRecordSearch(e.target.value)}
                placeholder="Search member or slot..."
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-xs text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
            <input
              type="date"
              value={recordDate}
              onChange={(e) => setRecordDate(e.target.value)}
              aria-label="Filter by date"
              className="w-full h-9 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-xs font-mono text-zinc-900 dark:text-zinc-100"
            />
            <select
              value={recordSlot}
              onChange={(e) => setRecordSlot(e.target.value)}
              aria-label="Filter by slot"
              className="w-full h-9 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-xs text-zinc-900 dark:text-zinc-100"
            >
              <option value="all">All time slots</option>
              {activeOwnerGym.slots.map((slot) => (
                <option key={slot.id} value={slot.id}>
                  {slot.label} ({slot.period})
                </option>
              ))}
            </select>
            <div className="flex items-center gap-2">
              <select
                value={recordMethod}
                onChange={(e) => setRecordMethod(e.target.value as 'all' | 'qr' | 'toggle' | 'search')}
                aria-label="Filter by method"
                className="flex-1 h-9 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-xs text-zinc-900 dark:text-zinc-100"
              >
                <option value="all">All methods</option>
                <option value="qr">QR Scan</option>
                <option value="toggle">Manual</option>
              </select>
              {(recordSearch || recordDate || recordSlot !== 'all' || recordMethod !== 'all') && (
                <button
                  type="button"
                  onClick={() => {
                    setRecordSearch('');
                    setRecordDate('');
                    setRecordSlot('all');
                    setRecordMethod('all');
                  }}
                  className="h-9 px-2.5 rounded-lg text-xs font-medium text-[#0066FF] dark:text-[#00A3FF] hover:underline whitespace-nowrap"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-[#1C2B45] text-left text-xs text-zinc-500 dark:text-zinc-400">
                <th className="py-3 px-5 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Member</th>
                <th className="py-3 px-4 font-medium">Time slot</th>
                <th className="py-3 px-4 font-medium">Check-in</th>
                <th className="py-3 px-4 font-medium">Check-out</th>
                <th className="py-3 px-4 font-medium">Method</th>
                <th className="py-3 px-5 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    {gymAttendance.length === 0
                      ? 'No attendance records yet. Check in a member or have them scan your desk QR code.'
                      : 'No attendance records match the current filters.'}
                  </td>
                </tr>
              ) : (
                filteredRecords.map((log) => {
                  const matchedMember = gymMembers.find((m) => m.id === log.memberId);
                  return (
                    <tr key={log.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 transition-colors">
                      <td className="py-3 px-5 font-mono text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap tabular-nums">
                        {log.dateStr}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {matchedMember ? (
                          <button
                            type="button"
                            onClick={() => setHistoryMember(matchedMember)}
                            className="font-medium text-zinc-900 dark:text-zinc-100 hover:text-[#0066FF] dark:hover:text-[#00A3FF] hover:underline"
                          >
                            {log.memberName}
                          </button>
                        ) : (
                          <span className="font-medium text-zinc-900 dark:text-zinc-100">
                            {log.memberName}
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                        {log.slotLabel}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-zinc-700 dark:text-zinc-300 whitespace-nowrap tabular-nums">
                        {log.checkInTime}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap tabular-nums">
                        {log.checkOutTime || '—'}
                      </td>
                      <td className="py-3 px-4 text-xs uppercase text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                        {log.method === 'qr' ? 'QR Scan' : 'Manual'}
                      </td>
                      <td className="py-3 px-5 text-right whitespace-nowrap">
                        <span
                          className={`text-xs font-medium ${
                            log.status === 'in'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-zinc-500 dark:text-zinc-400'
                          }`}
                        >
                          {log.status === 'in' ? 'Inside' : 'Checked out'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Fullscreen Desk QR Modal */}
      {deskQrModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Desk Check-In QR"
          onClick={(e) => {
            if (e.target === e.currentTarget) setDeskQrModalOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-8 text-center relative">
            <button
              type="button"
              onClick={() => setDeskQrModalOpen(false)}
              className="absolute top-3 right-3 h-10 w-10 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              aria-label="Close fullscreen QR"
            >
              <X className="w-5 h-5" />
            </button>
            <p className="text-xs font-medium text-[#0066FF] dark:text-[#00A3FF]">Scan to Mark Attendance</p>
            <h3 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
              {activeOwnerGym.name}
            </h3>
            <div className="mt-6 inline-block p-5 rounded-2xl bg-white border border-zinc-200">
              <QRCodeSVG value={qrPayload} size={240} level="M" />
            </div>
            <p className="mt-5 font-mono text-lg font-semibold text-zinc-900 dark:text-zinc-100 tracking-widest">
              {activeOwnerGym.checkInCode}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
              Open MAX FITNESS → Attendance → Scan Gym QR to check in or out.
            </p>
          </div>
        </div>
      )}

      {/* Member History Drawer */}
      {historyMember && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${historyMember.name} attendance history`}
          onClick={(e) => {
            if (e.target === e.currentTarget) setHistoryMember(null);
          }}
          className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
        >
          <div className="w-full max-w-sm bg-white dark:bg-[#10182A] h-full border-l border-zinc-200 dark:border-[#1C2B45] flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-[#1C2B45]">
              <div>
                <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  {historyMember.name}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono tabular-nums">
                  {historyMember.membershipCode} · {historyMember.attendanceCount} visits · {historyMember.streakDays}-day streak
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryMember(null)}
                className="h-9 w-9 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                aria-label="Close history"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {selectedMemberLogs.length === 0 ? (
                <p className="p-8 text-center text-sm text-zinc-500">
                  No check-in history logged yet.
                </p>
              ) : (
                selectedMemberLogs.map((log) => (
                  <div key={log.id} className="px-5 py-3.5">
                    <div className="flex items-baseline justify-between">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 font-mono tabular-nums">
                        {log.dateStr}
                      </p>
                      <span className="text-xs text-zinc-500 uppercase">{log.method}</span>
                    </div>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                      {log.slotLabel} · {log.checkInTime}
                      {log.checkOutTime ? ` – ${log.checkOutTime}` : ' (Active)'}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Member Modal */}
      {addOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Add walk-in member"
          onClick={(e) => {
            if (e.target === e.currentTarget) setAddOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                Add walk-in member
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                aria-label="Close add member modal"
                className="h-9 w-9 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleAddMember(e)} className="space-y-3">
              <div className="flex items-center gap-3 p-2.5 rounded-xl bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45]">
                {newPhotoUrl ? (
                  <img
                    src={newPhotoUrl}
                    alt={newName || 'Member'}
                    className="w-12 h-12 rounded-full object-cover border border-zinc-200 dark:border-white/15 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-[#0066FF]/12 text-[#0066FF] dark:text-[#00A3FF] border border-blue-200/70 dark:border-[#00A3FF]/25 font-display font-semibold text-sm flex items-center justify-center shrink-0">
                    {(newName.trim() || 'M').slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <label className="h-8 px-3 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                      <Camera className="w-3.5 h-3.5" />
                      {uploadingPhoto ? 'Uploading…' : newPhotoUrl ? 'Change pic' : 'Upload pic'}
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        onChange={(e) => void handleAddPhotoChange(e)}
                        disabled={uploadingPhoto}
                        className="sr-only"
                      />
                    </label>
                    {newPhotoUrl && (
                      <button
                        type="button"
                        onClick={() => setNewPhotoUrl('')}
                        className="h-8 px-2.5 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-xs text-zinc-600 dark:text-zinc-300 cursor-pointer"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                  <p className="text-[10px] text-zinc-500">Optional member photo (JPG/PNG/WebP)</p>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-2">
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Full name *</label>
                  <input
                    type="text"
                    required
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="Enter member name"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Age</label>
                  <input
                    type="number"
                    min={10}
                    max={110}
                    value={newAge}
                    onChange={(e) => setNewAge(e.target.value)}
                    placeholder="24"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Mobile number *</label>
                  <input
                    type="tel"
                    required
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    placeholder="+91 ..."
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Email</label>
                  <input
                    type="email"
                    value={newEmail}
                    onChange={(e) => setNewEmail(e.target.value)}
                    placeholder="Enter email"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Plan</label>
                <select
                  value={newPlanId}
                  onChange={(e) => {
                    const pid = e.target.value;
                    setNewPlanId(pid);
                    const p = activeOwnerGym.plans.find((pl) => pl.id === pid);
                    if (p) setNewEndDate(addDaysFromDate(newStartDate || todayStr, p.durationDays));
                  }}
                  className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                >
                  {activeOwnerGym.plans.map((p) => (
                    <option key={p.id} value={p.id}>{p.name}</option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Start date *</label>
                  <input
                    type="date"
                    required
                    value={newStartDate}
                    onChange={(e) => {
                      const s = e.target.value;
                      setNewStartDate(s);
                      const p = activeOwnerGym.plans.find((pl) => pl.id === newPlanId);
                      if (s && p) setNewEndDate(addDaysFromDate(s, p.durationDays));
                    }}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Due date *</label>
                  <input
                    type="date"
                    required
                    value={newEndDate}
                    onChange={(e) => setNewEndDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">Daily time slot</label>
                <select
                  value={newSlotId}
                  onChange={(e) => setNewSlotId(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                >
                  {activeOwnerGym.slots.map((s) => (
                    <option key={s.id} value={s.id}>{s.label} ({s.startTime}–{s.endTime})</option>
                  ))}
                </select>
              </div>
              <button
                type="submit"
                className="w-full h-10 mt-2 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm transition-colors"
              >
                Enroll member
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
