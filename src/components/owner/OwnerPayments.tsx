import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Download, Link2, Save, Search, Smartphone, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import type { Member } from '../../types';
import { buildMonthlyRevenueSeries, downloadReceiptText, formatCurrency } from '../../utils/format';

export function OwnerPayments() {
  const {
    activeOwnerGym,
    payments,
    members,
    recordOwnerPayment,
    sendFeeReminder,
    updateGymPaymentDetails,
    theme,
  } = useApp();
  const [statusFilter, setStatusFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [search, setSearch] = useState('');

  const [upiInput, setUpiInput] = useState(activeOwnerGym?.upiId || '');
  const [linkInput, setLinkInput] = useState(activeOwnerGym?.paymentLink || '');
  const [savingPayDetails, setSavingPayDetails] = useState(false);

  const [reminderTarget, setReminderTarget] = useState<Member | null>(null);
  const [remAmount, setRemAmount] = useState(0);
  const [remUpi, setRemUpi] = useState('');
  const [remLink, setRemLink] = useState('');
  const [remNote, setRemNote] = useState('');

  useEffect(() => {
    setUpiInput(activeOwnerGym?.upiId || '');
    setLinkInput(activeOwnerGym?.paymentLink || '');
  }, [activeOwnerGym?.id, activeOwnerGym?.upiId, activeOwnerGym?.paymentLink]);

  useEffect(() => {
    if (!reminderTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setReminderTarget(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reminderTarget]);

  if (!activeOwnerGym) {
    return (
      <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-12 text-center text-sm text-zinc-500 dark:text-zinc-400">
        List your gym first to track membership payments and revenue.
      </div>
    );
  }

  const gymId = activeOwnerGym.id;
  const gymPayments = payments.filter((p) => p.gymId === gymId);
  const gymMembers = members.filter((m) => m.gymId === gymId);

  const paidTotal = gymPayments.filter((p) => p.status === 'paid').reduce((s, p) => s + p.amount, 0);
  const pendingTotal = gymPayments.filter((p) => p.status === 'pending').reduce((s, p) => s + p.amount, 0);
  const paidMembers = gymMembers.filter((m) => m.paymentStatus === 'paid').length;
  const unpaidMembers = gymMembers.filter((m) => m.paymentStatus !== 'paid');
  const revenueSeries = buildMonthlyRevenueSeries(gymPayments);

  const filtered = gymPayments.filter((p) => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.memberName.toLowerCase().includes(q) ||
      p.receiptNumber.toLowerCase().includes(q) ||
      p.planName.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Payments & Revenue · {activeOwnerGym.name}
        </p>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
          Revenue analytics & transactions
        </h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Collected revenue</p>
          <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1.5 tabular-nums">
            {formatCurrency(paidTotal)}
          </p>
          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 tabular-nums">
            {paidMembers} members paid
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Pending / overdue fees</p>
          <p className="font-mono text-2xl font-semibold text-amber-700 dark:text-amber-400 mt-1.5 tabular-nums">
            {formatCurrency(pendingTotal)}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
            {unpaidMembers.length} follow-ups due
          </p>
        </div>
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Total transactions</p>
          <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1.5 tabular-nums">
            {gymPayments.length}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
            {gymPayments.filter((p) => p.status === 'paid').length} completed
          </p>
        </div>
      </div>

      {/* Payment Collection Details (UPI ID & Payment Link) */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          setSavingPayDetails(true);
          try {
            await updateGymPaymentDetails(activeOwnerGym.id, {
              upiId: upiInput,
              paymentLink: linkInput,
            });
          } finally {
            setSavingPayDetails(false);
          }
        }}
        className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Member payment options
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
              Save your UPI ID or payment link so members see it directly inside fee reminders and their membership pass.
            </p>
          </div>
          <button
            type="submit"
            disabled={savingPayDetails}
            className="h-9 px-4 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-xs inline-flex items-center gap-1.5 self-start sm:self-auto whitespace-nowrap disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            {savingPayDetails ? 'Saving…' : 'Save payment details'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              UPI ID
            </label>
            <div className="relative">
              <Smartphone className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={upiInput}
                onChange={(e) => setUpiInput(e.target.value)}
                placeholder="yourgym@okicici"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1.5">
              Payment link (Razorpay / Stripe / Pay page)
            </label>
            <div className="relative">
              <Link2 className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="url"
                value={linkInput}
                onChange={(e) => setLinkInput(e.target.value)}
                placeholder="https://razorpay.me/@yourgym"
                className="w-full h-10 pl-9 pr-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
              />
            </div>
          </div>
        </div>
      </form>

      {/* Bar chart */}
      <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
        <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-1">
          Monthly collections
        </h2>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-4">
          Aggregated from actual paid membership receipts
        </p>
        {revenueSeries.length === 0 ? (
          <div className="h-48 flex items-center justify-center text-sm text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-200 dark:border-[#1C2B45] rounded-lg">
            Collections will appear here once members pay their membership fees.
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueSeries} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? 'rgba(0,102,255,0.1)' : '#e4e4e7'} vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: theme === 'dark' ? '#a1a1aa' : '#71717a', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                  tick={{ fill: theme === 'dark' ? '#a1a1aa' : '#71717a', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={52}
                />
                <Tooltip
                  formatter={(value) => [formatCurrency(Number(value)), 'Revenue']}
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#18181b' : '#ffffff',
                    borderColor: theme === 'dark' ? '#3f3f46' : '#e4e4e7',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="revenue" fill="#00A3FF" radius={[6, 6, 0, 0]} maxBarSize={44} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Transaction History */}
      <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] overflow-hidden">
        <div className="p-4 sm:px-5 border-b border-zinc-100 dark:border-[#1C2B45] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member or receipt..."
              className="w-full h-9 pl-9 pr-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#00A3FF]/35"
            />
          </div>
          <div className="flex items-center gap-1 p-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 self-start">
            {(['all', 'paid', 'pending'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setStatusFilter(tab)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                  statusFilter === tab
                    ? 'bg-white dark:bg-[#10182A] text-zinc-900 dark:text-zinc-100 shadow-sm'
                    : 'text-zinc-600 dark:text-zinc-400'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-100 dark:border-[#1C2B45] text-left text-xs text-zinc-500 dark:text-zinc-400">
                <th className="py-3 px-5 font-medium">Receipt</th>
                <th className="py-3 px-4 font-medium">Member</th>
                <th className="py-3 px-4 font-medium">Plan</th>
                <th className="py-3 px-4 font-medium">Method</th>
                <th className="py-3 px-4 font-medium text-right">Amount</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-5 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 transition-colors">
                    <td className="py-3 px-5 font-mono text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap tabular-nums">
                      {p.receiptNumber}
                    </td>
                    <td className="py-3 px-4 font-medium text-zinc-900 dark:text-zinc-100 whitespace-nowrap">
                      {p.memberName}
                    </td>
                    <td className="py-3 px-4 text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                      {p.planName}
                    </td>
                    <td className="py-3 px-4 text-xs uppercase text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                      {p.method}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-medium text-zinc-900 dark:text-zinc-100 tabular-nums whitespace-nowrap">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium capitalize ${
                          p.status === 'paid'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                    <td className="py-3 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {p.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => void recordOwnerPayment(p.id)}
                            className="h-8 px-2.5 rounded-md bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium inline-flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Mark paid
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            downloadReceiptText({
                              receiptNumber: p.receiptNumber,
                              gymName: activeOwnerGym.name,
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
                          className="h-8 w-8 rounded-md border border-zinc-200 dark:border-zinc-700 flex items-center justify-center text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                          title="Download receipt"
                          aria-label="Download receipt"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {unpaidMembers.length > 0 && (
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
          <h3 className="font-display text-sm font-semibold text-zinc-900 dark:text-zinc-100 mb-3">
            Unpaid & expiring accounts
          </h3>
          <div className="divide-y divide-zinc-100 dark:divide-zinc-800">
            {unpaidMembers.map((m) => (
              <div key={m.id} className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{m.name}</p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {m.planName} · {formatCurrency(m.planPrice)} · Ends {m.endDate}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setReminderTarget(m);
                    setRemAmount(m.planPrice);
                    setRemUpi(activeOwnerGym.upiId || '');
                    setRemLink(activeOwnerGym.paymentLink || '');
                    setRemNote('');
                  }}
                  className="h-8 px-3 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Bell className="w-3.5 h-3.5" />
                  Remind
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {reminderTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Send payment reminder"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReminderTarget(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] overflow-hidden">
            <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-[#1C2B45]">
              <div>
                <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                  Send payment reminder
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  To {reminderTarget.name} · {reminderTarget.planName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReminderTarget(null)}
                className="h-8 w-8 rounded-lg flex items-center justify-center text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                aria-label="Close reminder modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await sendFeeReminder(reminderTarget, {
                  amountDue: Math.min(500000, Math.max(0, Number(remAmount) || 0)),
                  upiId: remUpi,
                  paymentLink: remLink,
                  note: remNote,
                });
                setReminderTarget(null);
              }}
              className="p-5 space-y-3.5"
            >
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Amount due (INR)
                </label>
                <input
                  type="number"
                  min={0}
                  max={500000}
                  value={remAmount}
                  onChange={(e) => setRemAmount(Number(e.target.value))}
                  className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  UPI ID to include
                </label>
                <input
                  type="text"
                  value={remUpi}
                  onChange={(e) => setRemUpi(e.target.value)}
                  placeholder="yourgym@okicici"
                  className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Payment link to include (https://)
                </label>
                <input
                  type="url"
                  value={remLink}
                  onChange={(e) => setRemLink(e.target.value)}
                  placeholder="https://razorpay.me/@yourgym"
                  className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                  Custom note (optional)
                </label>
                <textarea
                  rows={2}
                  value={remNote}
                  onChange={(e) => setRemNote(e.target.value)}
                  placeholder="Please clear your renewal before your next batch."
                  className="w-full p-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm text-zinc-900 dark:text-zinc-100"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setReminderTarget(null)}
                  className="h-9 px-4 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-700 dark:text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-4 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-xs inline-flex items-center gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5" />
                  Send reminder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
