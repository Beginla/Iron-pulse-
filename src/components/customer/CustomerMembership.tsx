import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  Award,
  Bell,
  Check,
  Clock,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  Flame,
  MapPin,
  Phone,
  Smartphone,
  User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { PaymentMethod } from '../../types';
import {
  buildUpiPaymentUri,
  downloadReceiptText,
  formatCurrency,
  getDaysRemaining,
  safeExternalUrl,
} from '../../utils/format';

export function CustomerMembership({ onBrowseGyms }: { onBrowseGyms: () => void }) {
  const {
    customerMembership,
    gyms,
    payments,
    notifications,
    switchMemberSlot,
    submitMemberRenewalPayment,
    profile,
    notify,
  } = useApp();

  const [payMethod, setPayMethod] = useState<PaymentMethod>('upi');
  const [paying, setPaying] = useState(false);

  if (!customerMembership) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-12 text-center">
        <h2 className="font-display text-xl font-semibold text-zinc-900 dark:text-zinc-100">
          No active gym membership
        </h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 mb-5">
          Explore nearby clubs, pick your preferred daily time slot, and pay online.
        </p>
        <button
          type="button"
          onClick={onBrowseGyms}
          className="h-10 px-5 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm"
        >
          Discover gyms
        </button>
      </div>
    );
  }

  const gym = gyms.find((g) => g.id === customerMembership.gymId);
  const daysLeft = getDaysRemaining(customerMembership.endDate);
  const myReceipts = payments.filter(
    (p) => p.memberId === customerMembership.id || (profile?.uid ? p.userId === profile.uid : false),
  );

  const latestReminder = notifications.find(
    (n) =>
      n.userId === (profile?.uid || customerMembership.userId) &&
      n.gymId === customerMembership.gymId &&
      n.category === 'payment' &&
      (Boolean(n.upiId) || Boolean(n.paymentLink) || n.title.toLowerCase().includes('reminder')),
  );

  const payUpiId = latestReminder?.upiId || gym?.upiId || '';
  const payLink = safeExternalUrl(latestReminder?.paymentLink || gym?.paymentLink);
  const amountDue = latestReminder?.amountDue ?? customerMembership.planPrice;
  const upiUri = payUpiId
    ? buildUpiPaymentUri({
        upiId: payUpiId,
        payeeName: gym?.name || 'Gym Membership',
        amount: amountDue,
        note: `${customerMembership.planName} renewal`,
      })
    : null;
  const isDueOrReminded =
    customerMembership.paymentStatus !== 'paid' ||
    customerMembership.status === 'expiring' ||
    customerMembership.status === 'expired' ||
    daysLeft <= 7 ||
    Boolean(latestReminder);

  const handleConfirmRenewal = async () => {
    setPaying(true);
    try {
      await submitMemberRenewalPayment(customerMembership.id, payMethod);
    } finally {
      setPaying(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          My Membership & Digital Pass
        </p>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          {gym?.name || 'Active Club'}
        </h1>
      </div>

      {/* Membership Pass + QR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-6 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <span
                className={`text-xs font-medium ${
                  isDueOrReminded
                    ? 'text-amber-700 dark:text-amber-400'
                    : 'text-emerald-700 dark:text-emerald-400'
                }`}
              >
                {customerMembership.status === 'pending'
                  ? 'Pending owner confirmation'
                  : daysLeft > 0
                    ? `${customerMembership.status === 'active' ? 'Active' : 'Renewal due'} · ${daysLeft} days remaining`
                    : 'Renewal overdue'}
              </span>
              <span className="font-mono text-xs text-zinc-500">
                {customerMembership.membershipCode}
              </span>
            </div>
            <h2 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
              {customerMembership.planName}
            </h2>
            {gym && (
              <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" />
                {gym.address}, {gym.area}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-5 border-t border-zinc-100 dark:border-[#1C2B45]">
            <div>
              <p className="text-[11px] text-zinc-500">Start date</p>
              <p className="font-mono text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-nums">
                {customerMembership.startDate}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Valid until</p>
              <p className="font-mono text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-nums">
                {customerMembership.endDate}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-zinc-500">Plan fee</p>
              <p className="font-mono text-sm font-medium text-zinc-900 dark:text-zinc-100 mt-0.5 tabular-nums">
                {formatCurrency(customerMembership.planPrice)}
              </p>
            </div>
          </div>

          {/* Slot Switcher */}
          {gym && (
            <div className="pt-4 border-t border-zinc-100 dark:border-[#1C2B45]">
              <label className="block text-xs font-medium text-zinc-600 dark:text-[#A7B2C5] mb-2">
                Preferred daily batch slot
              </label>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <select
                  value={customerMembership.slotId}
                  disabled={customerMembership.status === 'expired'}
                  onChange={(e) => void switchMemberSlot(customerMembership.id, e.target.value)}
                  className="flex-1 h-10 px-3 rounded-lg bg-zinc-50 dark:bg-[#0B1020] border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-white disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {gym.slots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} ({s.startTime}–{s.endTime}) · {Math.max(0, s.capacity - s.enrolled)} open
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={onBrowseGyms}
                  className="h-10 px-4 rounded-lg border border-zinc-200 dark:border-[#1C2B45] text-sm font-medium text-zinc-800 dark:text-white hover:bg-zinc-50 dark:hover:bg-[#142038] hover:border-[#00A3FF]/45 whitespace-nowrap transition-colors cursor-pointer"
                >
                  Explore gyms
                </button>
              </div>
              {customerMembership.status === 'expired' && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1.5">
                  Renew your membership to change your daily batch slot.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Real QR Check-in Pass */}
        <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-6 flex flex-col items-center justify-center text-center">
          <div className="p-3.5 rounded-xl bg-white border border-zinc-200 shadow-sm">
            <QRCodeSVG value={customerMembership.membershipCode} size={136} />
          </div>
          <p className="font-mono text-base font-semibold text-zinc-900 dark:text-white mt-4 tracking-wider">
            {customerMembership.membershipCode}
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#A7B2C5] mt-1 flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            Show at reception to check in
          </p>
          <div className="w-full mt-4 pt-4 border-t border-zinc-100 dark:border-[#1C2B45] space-y-1.5">
            <div className="flex justify-between text-[11px] font-mono">
              <span className="text-zinc-500 dark:text-[#A7B2C5]">Validity countdown</span>
              <span className={daysLeft <= 5 ? 'text-amber-500 font-semibold' : 'text-[#0066FF] dark:text-[#00A3FF] font-semibold'}>
                {daysLeft > 0 ? `${daysLeft}d left` : 'Expired'}
              </span>
            </div>
            <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-[#0B1020] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  daysLeft <= 0 ? 'bg-red-500' : daysLeft <= 5 ? 'bg-amber-400' : 'bg-gradient-to-r from-[#0066FF] to-[#00A3FF]'
                }`}
                style={{ width: `${Math.max(4, Math.min(100, (daysLeft / 30) * 100))}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Workout Progress & Assigned Coach */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-[#0066FF]/15 text-[#0066FF] dark:text-[#00A3FF] flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-[#A7B2C5]">Total workouts logged</p>
            <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-white tabular-nums mt-0.5">
              {customerMembership.attendanceCount}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5 flex items-center gap-4">
          <div className="w-11 h-11 rounded-xl bg-blue-50 dark:bg-[#0066FF]/15 text-[#0066FF] dark:text-[#00A3FF] flex items-center justify-center shrink-0">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs text-zinc-500 dark:text-[#A7B2C5]">Active streak</p>
            <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-white tabular-nums mt-0.5">
              {customerMembership.streakDays} <span className="text-xs font-normal text-zinc-500 dark:text-[#A7B2C5]">days</span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5 flex items-center gap-3.5">
          {gym?.trainerPhotoUrl ? (
            <img
              src={gym.trainerPhotoUrl}
              alt={gym?.trainerName || 'Head coach'}
              className="w-12 h-12 rounded-full object-cover object-top border border-zinc-200 dark:border-white/15 shrink-0"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-zinc-100 dark:bg-white/8 border border-zinc-200 dark:border-[#1C2B45] text-zinc-500 dark:text-zinc-300 flex items-center justify-center shrink-0">
              <User className="w-5 h-5" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-[#0066FF] dark:text-[#00A3FF]">
              Head Coach
            </p>
            <p className="font-display text-base font-semibold text-zinc-900 dark:text-white mt-0.5 truncate">
              {gym?.trainerName || 'Club Trainer'}
            </p>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
              {gym?.trainerExperience || gym?.trainerBio || 'Add coach details in gym profile'}
            </p>
            {gym?.trainerPhone && (
              <a
                href={`tel:${gym.trainerPhone.replace(/[^\d+]/g, '')}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0066FF] dark:text-[#00A3FF] hover:underline mt-1"
              >
                <Phone className="w-3 h-3" />
                <span className="font-mono tabular-nums">{gym.trainerPhone}</span>
              </a>
            )}
          </div>
        </div>
      </div>

      {/* Payment Options & Renewal Card (UPI ID / QR / Payment Link) */}
      <div
        className={`rounded-2xl bg-white dark:bg-[#10182A] border p-5 sm:p-6 space-y-5 ${
          isDueOrReminded
            ? 'border-amber-300 dark:border-amber-800/80'
            : 'border-zinc-200/80 dark:border-[#1C2B45]'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400 inline-flex items-center gap-1.5">
              <Bell className="w-3.5 h-3.5 text-[#0066FF] dark:text-[#00A3FF]" />
              {latestReminder ? 'Payment reminder received' : 'Fee payment & renewal options'}
            </p>
            <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
              Pay via UPI ID or payment link
            </h2>
            {latestReminder && (
              <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 max-w-xl leading-relaxed">
                {latestReminder.body}
              </p>
            )}
          </div>
          <div className="sm:text-right shrink-0">
            <p className="text-[11px] text-zinc-500">Renewal amount</p>
            <p className="font-mono text-xl font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
              {formatCurrency(amountDue)}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-4 border-t border-zinc-100 dark:border-[#1C2B45]">
          {/* UPI ID + Payment Link options */}
          <div className="lg:col-span-7 space-y-4">
            {payUpiId ? (
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-[#1C2B45] p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                {upiUri && (
                  <div className="p-2 rounded-lg bg-white border border-zinc-200 shrink-0">
                    <QRCodeSVG value={upiUri} size={84} />
                  </div>
                )}
                <div className="flex-1 min-w-0 space-y-2 w-full">
                  <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Gym UPI ID
                  </p>
                  <div className="flex items-center justify-between gap-2 rounded-lg bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-zinc-700 px-3 py-2">
                    <span className="font-mono text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {payUpiId}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(payUpiId);
                        notify(`Copied UPI ID: ${payUpiId}`);
                      }}
                      className="text-xs font-medium text-[#0066FF] dark:text-[#00A3FF] hover:underline inline-flex items-center gap-1 shrink-0"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </button>
                  </div>
                  {upiUri && (
                    <a
                      href={upiUri}
                      className="h-9 px-4 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      Pay via UPI app
                    </a>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/60 border border-dashed border-zinc-300 dark:border-zinc-700 p-4 text-xs text-zinc-500 dark:text-zinc-400">
                Your gym owner hasn’t added a UPI ID yet. Once added in their Payments tab, it will appear here and in fee reminders.
              </div>
            )}

            {payLink ? (
              <div className="rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-[#1C2B45] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                    Online payment link
                  </p>
                  <p className="text-xs font-mono text-zinc-500 dark:text-zinc-400 truncate mt-0.5">
                    {payLink}
                  </p>
                </div>
                <a
                  href={payLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="h-9 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 hover:opacity-90 transition-opacity"
                >
                  Open payment link
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ) : null}
          </div>

          {/* Record payment & get receipt */}
          <div className="lg:col-span-5 rounded-xl bg-zinc-50 dark:bg-zinc-900/70 border border-zinc-200/80 dark:border-[#1C2B45] p-4 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                Confirm payment & renew membership
              </p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                After paying through UPI or the payment link above, confirm below to extend your pass and generate a receipt.
              </p>
              <div className="grid grid-cols-2 gap-2">
                {(
                  [
                    { id: 'upi', label: 'UPI', icon: Smartphone },
                    { id: 'card', label: 'Card', icon: CreditCard },
                    { id: 'razorpay', label: 'Razorpay', icon: CreditCard },
                    { id: 'cash', label: 'Desk / Cash', icon: Check },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPayMethod(opt.id)}
                      className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors ${
                        payMethod === opt.id
                          ? 'border-[#00A3FF] bg-white dark:bg-[#10182A] text-zinc-900 dark:text-zinc-100'
                          : 'border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              disabled={paying}
              onClick={() => void handleConfirmRenewal()}
              className="w-full h-10 px-4 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-xs transition-colors disabled:opacity-60"
            >
              {paying ? 'Recording payment…' : `I’ve paid ${formatCurrency(amountDue)} · Get receipt`}
            </button>
          </div>
        </div>
      </div>

      {/* Payment Receipts */}
      <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] overflow-hidden">
        <div className="px-5 py-4 border-b border-zinc-100 dark:border-[#1C2B45]">
          <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
            Payment history & receipts
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-[#1C2B45] text-left text-xs text-zinc-500">
                <th className="py-3 px-5 font-medium">Receipt</th>
                <th className="py-3 px-4 font-medium">Plan</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Method</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-5 font-medium text-right">Download</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {myReceipts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-5 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    No payment receipts recorded yet.
                  </td>
                </tr>
              ) : (
                myReceipts.map((p) => (
                  <tr key={p.id}>
                    <td className="py-3 px-5 font-mono text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap tabular-nums">
                      {p.receiptNumber}
                    </td>
                    <td className="py-3 px-4 font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                      {p.planName}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-500 whitespace-nowrap tabular-nums">
                      {p.paidDate}
                    </td>
                    <td className="py-3 px-4 text-xs uppercase text-zinc-500 whitespace-nowrap">
                      {p.method}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap tabular-nums">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="py-3 px-5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          downloadReceiptText({
                            receiptNumber: p.receiptNumber,
                            gymName: gym?.name || 'MAX FITNESS Gym',
                            memberName: p.memberName,
                            planName: p.planName,
                            billingCycle: p.billingCycle,
                            amount: p.amount,
                            method: p.method,
                            paidDate: p.paidDate,
                            validUntil: p.validUntil,
                            status: p.status,
                          })
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0066FF] dark:text-[#00A3FF] hover:underline"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Receipt
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
