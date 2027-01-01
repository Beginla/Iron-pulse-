import {
  ArrowRight,
  Bell,
  Building2,
  Plus,
  QrCode,
  Users,
  Utensils,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import type { OwnerSection } from '../../types';
import { buildMonthlyRevenueSeries, formatCurrency, toLocalIsoDate } from '../../utils/format';

export function OwnerOverview({ onNavigate }: { onNavigate: (section: OwnerSection) => void }) {
  const {
    activeOwnerGym,
    members,
    payments,
    attendance,
    dietPlans,
    products,
    sendFeeReminder,
    theme,
  } = useApp();

  if (!activeOwnerGym) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-10 sm:p-14 text-center max-w-2xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-[#0066FF]/15 text-[#0066FF] dark:text-[#00A3FF] flex items-center justify-center mx-auto mb-4">
          <Building2 className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-white">
          Set up your first gym
        </h1>
        <p className="text-sm text-zinc-600 dark:text-[#A7B2C5] mt-2 max-w-md mx-auto leading-relaxed">
          Add your gym location, Morning and Evening batch slots, membership pricing, and facilities to generate your check-in QR code and accept members.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('onboarding')}
          className="mt-6 h-11 px-6 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors shadow-[0_8px_24px_-8px_rgba(0,102,255,0.55)] cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          List your gym
        </button>
      </div>
    );
  }

  const gymId = activeOwnerGym.id;
  const todayStr = toLocalIsoDate();
  const gymMembers = members.filter((m) => m.gymId === gymId);
  const gymPayments = payments.filter((p) => p.gymId === gymId);
  const gymTodayLogs = attendance.filter((a) => a.gymId === gymId && a.dateStr === todayStr);

  const paidRevenue = gymPayments.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
  const pendingAmount = gymPayments.filter((p) => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0);
  const checkedInNow = gymMembers.filter((m) => m.isCheckedIn).length;
  const expiringMembers = gymMembers.filter((m) => m.status === 'expiring' || m.status === 'expired');
  const revenueSeries = buildMonthlyRevenueSeries(gymPayments);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-[#A7B2C5]">
            Owner Overview · {activeOwnerGym.area || activeOwnerGym.city}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-white mt-1">
            {activeOwnerGym.name}
          </h1>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => onNavigate('members')}
            className="h-10 px-4 rounded-lg border border-zinc-200 dark:border-[#1C2B45] bg-white dark:bg-[#10182A] hover:border-[#00A3FF]/50 text-xs sm:text-sm font-medium text-zinc-800 dark:text-white transition-colors inline-flex items-center gap-2 whitespace-nowrap cursor-pointer"
          >
            <Users className="w-4 h-4 text-[#0066FF] dark:text-[#00A3FF]" />
            Members
          </button>
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="h-10 px-4 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm transition-colors inline-flex items-center gap-2 whitespace-nowrap shadow-[0_8px_24px_-8px_rgba(0,102,255,0.5)] cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            Show desk QR
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] hover:border-[#00A3FF]/40 transition-colors p-4 sm:p-5">
          <p className="text-xs font-medium text-zinc-500 dark:text-[#A7B2C5]">Collected revenue</p>
          <p className="font-mono text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-white mt-1.5 tabular-nums">
            {formatCurrency(paidRevenue)}
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#A7B2C5]/80 mt-1 tabular-nums">
            {gymPayments.filter((p) => p.status === 'paid').length} paid transactions
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] hover:border-[#00A3FF]/40 transition-colors p-4 sm:p-5">
          <p className="text-xs font-medium text-zinc-500 dark:text-[#A7B2C5]">Active members</p>
          <p className="font-mono text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-white mt-1.5 tabular-nums">
            {gymMembers.filter((m) => m.status === 'active').length}
            <span className="text-sm font-normal text-zinc-400 dark:text-[#A7B2C5]/60"> / {gymMembers.length}</span>
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#A7B2C5]/80 mt-1 tabular-nums">
            {expiringMembers.length} due for renewal
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] hover:border-[#00A3FF]/40 transition-colors p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-medium text-zinc-500 dark:text-[#A7B2C5]">On floor now</p>
            <span className={`h-2 w-2 rounded-full ${checkedInNow > 0 ? 'bg-[#00A3FF] shadow-[0_0_8px_#00A3FF]' : 'bg-zinc-400/50'}`} />
          </div>
          <p className="font-mono text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-white mt-1.5 tabular-nums">
            {checkedInNow}
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#A7B2C5]/80 mt-1 tabular-nums">
            {gymTodayLogs.length} check-ins today
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] hover:border-amber-400/40 transition-colors p-4 sm:p-5">
          <p className="text-xs font-medium text-zinc-500 dark:text-[#A7B2C5]">Pending fees</p>
          <p className="font-mono text-xl sm:text-2xl font-semibold text-amber-600 dark:text-amber-400 mt-1.5 tabular-nums">
            {formatCurrency(pendingAmount)}
          </p>
          <p className="text-xs text-zinc-500 dark:text-[#A7B2C5]/80 mt-1 tabular-nums">
            {dietPlans.filter((d) => d.gymId === gymId).length} plans · {products.filter((p) => p.gymId === gymId).length} products
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Track members', sub: 'Name, age, phone & due dates', icon: Users, target: 'members' as OwnerSection },
          { label: 'Edit gym profile', sub: 'Photos, slots & pricing', icon: Plus, target: 'onboarding' as OwnerSection },
          { label: 'Desk QR & attendance', sub: 'Scan code or toggle', icon: QrCode, target: 'attendance' as OwnerSection },
          { label: 'Assign diet plan', sub: 'Macros & meal timing', icon: Utensils, target: 'nutrition' as OwnerSection },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.label}
              type="button"
              onClick={() => onNavigate(item.target)}
              className="group text-left rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-4 hover:border-[#0066FF]/40 dark:hover:border-[#00A3FF]/50 hover:-translate-y-0.5 transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="w-8 h-8 rounded-lg bg-blue-50 dark:bg-[#0066FF]/15 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-[#0066FF] dark:text-[#00A3FF]" />
                </div>
                <ArrowRight className="w-4 h-4 text-zinc-400 dark:text-[#A7B2C5] group-hover:text-[#0066FF] dark:group-hover:text-[#00A3FF] group-hover:translate-x-0.5 transition-all" />
              </div>
              <p className="text-sm font-semibold text-zinc-900 dark:text-white">{item.label}</p>
              <p className="text-xs text-zinc-500 dark:text-[#A7B2C5] mt-0.5">{item.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Revenue Chart + Slot Capacity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
                Revenue trend
              </h2>
              <p className="text-xs text-zinc-500 dark:text-[#A7B2C5]">
                Recorded paid membership collections
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="text-xs font-semibold text-[#0066FF] dark:text-[#00A3FF] hover:underline whitespace-nowrap cursor-pointer"
            >
              View ledger
            </button>
          </div>
          {revenueSeries.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-zinc-500 dark:text-[#A7B2C5] border border-dashed border-zinc-200 dark:border-[#1C2B45] rounded-lg">
              No paid membership transactions recorded yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#00A3FF" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#0066FF" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={theme === 'dark' ? '#1C2B45' : '#e4e4e7'}
                    vertical={false}
                  />
                  <XAxis
                    dataKey="month"
                    tick={{ fill: theme === 'dark' ? '#A7B2C5' : '#71717a', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    tick={{ fill: theme === 'dark' ? '#A7B2C5' : '#71717a', fontSize: 12 }}
                    axisLine={false}
                    tickLine={false}
                    width={52}
                  />
                  <Tooltip
                    formatter={(value) => [formatCurrency(Number(value)), 'Revenue']}
                    contentStyle={{
                      backgroundColor: theme === 'dark' ? '#0B1020' : '#ffffff',
                      borderColor: theme === 'dark' ? '#1C2B45' : '#e4e4e7',
                      color: theme === 'dark' ? '#FFFFFF' : '#111315',
                      borderRadius: '10px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#00A3FF"
                    strokeWidth={2.2}
                    fill="url(#revFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Batch Capacity */}
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
              Batch capacity
            </h2>
            <p className="text-xs text-zinc-500 dark:text-[#A7B2C5]">
              Morning &amp; Evening slots
            </p>
          </div>
          <div className="space-y-4">
            {activeOwnerGym.slots.map((slot) => {
              const pct = Math.min(100, Math.round((slot.enrolled / Math.max(1, slot.capacity)) * 100));
              const activeInSlot = gymMembers.filter((m) => m.isCheckedIn && m.slotId === slot.id).length;
              return (
                <div key={slot.id} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-zinc-900 dark:text-white truncate">
                      {slot.label}
                    </p>
                    <span className="font-mono text-xs text-zinc-600 dark:text-[#A7B2C5] tabular-nums shrink-0">
                      {slot.enrolled}/{slot.capacity}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-[#0B1020] overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${pct >= 85 ? 'bg-amber-500' : 'bg-gradient-to-r from-[#0066FF] to-[#00A3FF]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-[#A7B2C5]/80 tabular-nums">
                    {slot.period} · {slot.startTime}–{slot.endTime} · {activeInSlot} inside now
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Expiring / Pending Memberships */}
      <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-[#1C2B45]">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-white">
              Renewals requiring attention
            </h2>
            <p className="text-xs text-zinc-500 dark:text-[#A7B2C5]">
              Send fee due reminders directly to member notifications
            </p>
          </div>
        </div>
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
          {expiringMembers.length === 0 ? (
            <p className="px-5 py-8 text-sm text-zinc-500 dark:text-zinc-400 text-center">
              No overdue or expiring memberships right now.
            </p>
          ) : (
            expiringMembers.map((m) => (
              <div
                key={m.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {m.name}
                    <span className="ml-2 font-mono text-xs font-normal text-zinc-500">
                      {m.membershipCode}
                    </span>
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5 tabular-nums">
                    {m.planName} · {formatCurrency(m.planPrice)} ·{' '}
                    <span className={m.status === 'expired' ? 'text-red-600 dark:text-red-400 font-medium' : 'text-amber-700 dark:text-amber-400 font-medium'}>
                      {m.status === 'expired' ? 'Expired' : 'Expiring soon'}
                    </span>{' '}
                    · Ends {m.endDate}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void sendFeeReminder(m)}
                  className="h-9 px-3.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-xs font-medium text-zinc-800 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-center"
                >
                  <Bell className="w-3.5 h-3.5" />
                  Send reminder
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
