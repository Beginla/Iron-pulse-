import {
  ArrowRight,
  Bell,
  Building2,
  Plus,
  QrCode,
  ShoppingBag,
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
import { TODAY_STR } from '../../data/seedData';
import type { OwnerSection } from '../../types';
import { buildMonthlyRevenueSeries, formatCurrency } from '../../utils/format';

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
      <div className="rounded-2xl bg-white dark:bg-[#0E1110] border border-zinc-200 dark:border-zinc-800 p-10 sm:p-14 text-center max-w-2xl mx-auto">
        <div className="w-12 h-12 rounded-xl bg-emerald-50 dark:bg-[#A3E635]/12 text-emerald-700 dark:text-[#A3E635] flex items-center justify-center mx-auto mb-4">
          <Building2 className="w-6 h-6" />
        </div>
        <h1 className="font-display text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
          Set up your first gym
        </h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400 mt-2 max-w-md mx-auto leading-relaxed">
          Add your gym location, Morning and Evening batch slots, membership pricing, and facilities to generate your check-in QR code and accept members.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('onboarding')}
          className="mt-6 h-11 px-6 rounded-lg bg-[#A3E635] hover:bg-[#BEF264] text-[#070908] font-semibold text-sm font-medium inline-flex items-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" />
          List your gym
        </button>
      </div>
    );
  }

  const gymId = activeOwnerGym.id;
  const gymMembers = members.filter((m) => m.gymId === gymId);
  const gymPayments = payments.filter((p) => p.gymId === gymId);
  const gymTodayLogs = attendance.filter((a) => a.gymId === gymId && a.dateStr === TODAY_STR);

  const paidRevenue = gymPayments.filter((p) => p.status === 'paid').reduce((sum, p) => sum + p.amount, 0);
  const pendingAmount = gymPayments.filter((p) => p.status === 'pending').reduce((sum, p) => sum + p.amount, 0);
  const checkedInNow = gymMembers.filter((m) => m.isCheckedIn).length;
  const expiringMembers = gymMembers.filter((m) => m.status === 'expiring' || m.status === 'expired');
  const revenueSeries = buildMonthlyRevenueSeries(gymPayments);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Owner Overview · {activeOwnerGym.area || activeOwnerGym.city}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            {activeOwnerGym.name}
          </h1>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={() => onNavigate('attendance')}
            className="h-10 px-4 rounded-lg bg-[#A3E635] hover:bg-[#BEF264] text-[#070908] font-semibold text-sm font-medium transition-colors inline-flex items-center gap-2 whitespace-nowrap"
          >
            <QrCode className="w-4 h-4" />
            Show desk QR
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl bg-white dark:bg-[#0E1110] border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Collected revenue</p>
          <p className="font-mono text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1.5 tabular-nums">
            {formatCurrency(paidRevenue)}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
            {gymPayments.filter((p) => p.status === 'paid').length} paid transactions
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#0E1110] border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Active members</p>
          <p className="font-mono text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1.5 tabular-nums">
            {gymMembers.filter((m) => m.status === 'active').length}
            <span className="text-sm font-normal text-zinc-400"> / {gymMembers.length}</span>
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
            {expiringMembers.length} due for renewal
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#0E1110] border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">On floor now</p>
          <p className="font-mono text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1.5 tabular-nums">
            {checkedInNow}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
            {gymTodayLogs.length} check-ins today
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#0E1110] border border-zinc-200/80 dark:border-zinc-800 p-4 sm:p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Pending fees</p>
          <p className="font-mono text-xl sm:text-2xl font-semibold text-amber-700 dark:text-amber-400 mt-1.5 tabular-nums">
            {formatCurrency(pendingAmount)}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 tabular-nums">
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
              className="group text-left rounded-xl bg-white dark:bg-[#0E1110] border border-zinc-200/80 dark:border-zinc-800 p-4 hover:border-zinc-300 dark:hover:border-zinc-700 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <Icon className="w-4 h-4 text-emerald-700 dark:text-[#A3E635]" />
                <ArrowRight className="w-4 h-4 text-zinc-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">{item.label}</p>
              <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{item.sub}</p>
            </button>
          );
        })}
      </div>

      {/* Revenue Chart + Slot Capacity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl bg-white dark:bg-[#0E1110] border border-zinc-200/80 dark:border-zinc-800 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Revenue trend
              </h2>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                Recorded paid membership collections
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('payments')}
              className="text-xs font-medium text-emerald-700 dark:text-[#A3E635] hover:underline whitespace-nowrap"
            >
              View ledger
            </button>
          </div>
          {revenueSeries.length === 0 ? (
            <div className="h-56 flex items-center justify-center text-sm text-zinc-500 dark:text-zinc-400 border border-dashed border-zinc-200 dark:border-zinc-800 rounded-lg">
              No paid membership transactions recorded yet.
            </div>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={revenueSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#A3E635" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="#A3E635" stopOpacity={0.01} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke={theme === 'dark' ? 'rgba(163,230,53,0.1)' : '#e4e4e7'}
                    vertical={false}
                  />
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
                  <Area
                    type="monotone"
                    dataKey="revenue"
                    stroke="#A3E635"
                    strokeWidth={2}
                    fill="url(#revFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        {/* Batch Capacity */}
        <div className="rounded-xl bg-white dark:bg-[#0E1110] border border-zinc-200/80 dark:border-zinc-800 p-5">
          <div className="mb-4">
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Batch capacity
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Morning & Evening slots
            </p>
          </div>
          <div className="space-y-4">
            {activeOwnerGym.slots.map((slot) => {
              const pct = Math.min(100, Math.round((slot.enrolled / Math.max(1, slot.capacity)) * 100));
              const activeInSlot = gymMembers.filter((m) => m.isCheckedIn && m.slotId === slot.id).length;
              return (
                <div key={slot.id} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                      {slot.label}
                    </p>
                    <span className="font-mono text-xs text-zinc-600 dark:text-zinc-400 tabular-nums shrink-0">
                      {slot.enrolled}/{slot.capacity}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${pct >= 85 ? 'bg-amber-600' : 'bg-[#A3E635]'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
                    {slot.period} · {slot.startTime}–{slot.endTime} · {activeInSlot} inside now
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Expiring / Pending Memberships */}
      <div className="rounded-xl bg-white dark:bg-[#0E1110] border border-zinc-200/80 dark:border-zinc-800 overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-zinc-800">
          <div>
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Renewals requiring attention
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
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
