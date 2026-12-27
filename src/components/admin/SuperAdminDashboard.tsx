import { useEffect, useState } from 'react';
import {
  Activity,
  BellRing,
  Building2,
  CreditCard,
  Database,
  Lock,
  RefreshCw,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  fetchAdminOverview,
  fetchConfigStatus,
  runNotificationScheduler,
  type ConfigStatus,
} from '../../lib/api';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';

export function SuperAdminDashboard({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [config, setConfig] = useState<ConfigStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [schedulerMsg, setSchedulerMsg] = useState('');
  const [overviewError, setOverviewError] = useState('');
  const [overview, setOverview] = useState<{
    stats: {
      totalUsers: number;
      totalGyms: number;
      activeMemberships: number;
      expiredMemberships: number;
      verifiedRevenueInr: number;
      totalPayments: number;
    };
    auditLogs: {
      id: string;
      action: string;
      resource_type: string;
      actor_role: string | null;
      created_at: string;
    }[];
    recentPayments: {
      id: string;
      plan_code: string;
      amount_paise: number;
      status: string;
      razorpay_order_id: string;
      created_at: string;
    }[];
  } | null>(null);

  const loadData = async () => {
    setLoading(true);
    setOverviewError('');
    try {
      const [cfg, ov] = await Promise.all([fetchConfigStatus(), fetchAdminOverview()]);
      setConfig(cfg);
      if (ov.ok) {
        setOverview({
          stats: ov.stats,
          auditLogs: ov.auditLogs,
          recentPayments: ov.recentPayments,
        });
      } else {
        setOverview(null);
        setOverviewError(ov.error);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) void loadData();
  }, [open]);

  if (!open) return null;

  const handleRunScheduler = async () => {
    setSchedulerMsg('');
    const res = await runNotificationScheduler();
    if (res.ok) {
      setSchedulerMsg(
        `Scheduler completed: ${res.expiredUpdated} expired updated, ${res.notificationsCreated} alerts queued.`,
      );
      void loadData();
    } else {
      setSchedulerMsg(`Error: ${res.error}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-[#05070D]/95 backdrop-blur-xl p-4 sm:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1C2B45] pb-5">
          <div>
            <Badge variant="neon">
              <ShieldCheck className="w-3.5 h-3.5" />
              Protected Super Admin Route
            </Badge>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white mt-2">
              MAX FITNESS Platform Command Center
            </h1>
            <p className="text-xs sm:text-sm text-zinc-400 mt-1">
              RBAC monitoring, Razorpay ledger verification, audit logs, and automated expiry jobs.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" onClick={() => void loadData()} disabled={loading}>
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
              Close
            </Button>
          </div>
        </div>

        {/* Integration Health (booleans only — never exposes secret values) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              label: 'Supabase PostgreSQL + RLS',
              active: config?.supabaseConfigured,
              icon: Database,
              detail: config?.supabaseConfigured
                ? 'Service role active server-side'
                : 'Set SUPABASE_URL & SUPABASE_SERVICE_ROLE_KEY',
            },
            {
              label: 'Razorpay Verification',
              active: config?.razorpayConfigured,
              icon: CreditCard,
              detail: config?.razorpayConfigured
                ? `Mode: ${config.mode.toUpperCase()} (HMAC-SHA256)`
                : 'Set RAZORPAY_KEY_ID, SECRET & WEBHOOK_SECRET',
            },
            {
              label: 'Email Notifications (Resend)',
              active: config?.emailConfigured,
              icon: BellRing,
              detail: config?.emailConfigured
                ? 'Automated email channel active'
                : 'Optional: set RESEND_API_KEY & EMAIL_FROM',
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.label} className="glass-card">
                <CardContent className="p-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-zinc-400 flex items-center gap-1.5">
                      <Icon className="w-3.5 h-3.5 text-[#00A3FF]" />
                      {item.label}
                    </p>
                    <p className="text-xs font-mono text-zinc-300 mt-2">{item.detail}</p>
                  </div>
                  <Badge variant={item.active ? 'neon' : 'warning'}>
                    {item.active ? 'Connected' : 'Pending'}
                  </Badge>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {overviewError && (
          <Card className="border-amber-400/35 bg-amber-500/5">
            <CardContent className="p-5 flex items-start gap-3">
              <Lock className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs sm:text-sm text-amber-200">
                <p className="font-semibold">Server-side Super Admin authorization enforced</p>
                <p className="text-amber-200/80">{overviewError}</p>
                <p className="text-xs text-zinc-400">
                  Live database metrics and audit logs load strictly after authenticating via Supabase with{' '}
                  <code className="font-mono text-[#00A3FF]">profiles.role = &apos;super_admin&apos;</code>.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: 'Total Users', value: overview?.stats.totalUsers ?? '—', icon: Users },
            { label: 'Registered Gyms', value: overview?.stats.totalGyms ?? '—', icon: Building2 },
            { label: 'Active Plans', value: overview?.stats.activeMemberships ?? '—', icon: Activity },
            {
              label: 'Verified Revenue',
              value: overview ? `₹${overview.stats.verifiedRevenueInr.toLocaleString('en-IN')}` : '—',
              icon: CreditCard,
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <Card key={kpi.label} className="glass-card">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between text-zinc-400 text-xs">
                    <span>{kpi.label}</span>
                    <Icon className="w-4 h-4 text-[#00A3FF]" />
                  </div>
                  <p className="font-mono text-2xl font-bold text-white mt-2 tabular-nums">
                    {kpi.value}
                  </p>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Notification Scheduler Trigger */}
        <Card className="glass-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-3">
            <div>
              <CardTitle>Automated Expiry & Reminder Job</CardTitle>
              <p className="text-xs text-zinc-400 mt-1">
                Checks 5-day reminders, 1-day reminders, and expired memberships with dedupe protection.
              </p>
            </div>
            <Button size="sm" onClick={() => void handleRunScheduler()}>
              <BellRing className="w-3.5 h-3.5" />
              Run Now
            </Button>
          </CardHeader>
          {schedulerMsg && (
            <CardContent className="pt-0">
              <p className="text-xs font-mono text-[#00A3FF]">{schedulerMsg}</p>
            </CardContent>
          )}
        </Card>

        {/* Recent Payments & Audit Logs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Verified Payment Ledger</CardTitle>
            </CardHeader>
            <CardContent>
              {overview && overview.recentPayments.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="text-zinc-400 border-b border-[#1C2B45]">
                      <tr>
                        <th className="text-left pb-2 font-medium">Order</th>
                        <th className="text-left pb-2 font-medium">Plan</th>
                        <th className="text-right pb-2 font-medium">Amount</th>
                        <th className="text-right pb-2 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono">
                      {overview.recentPayments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 text-zinc-300">{p.razorpay_order_id}</td>
                          <td className="py-2.5 text-zinc-400">{p.plan_code}</td>
                          <td className="py-2.5 text-right text-white">₹{p.amount_paise / 100}</td>
                          <td className="py-2.5 text-right">
                            <Badge variant={p.status === 'verified' ? 'neon' : p.status === 'failed' ? 'danger' : 'subtle'}>
                              {p.status}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="text-xs text-zinc-500 py-6 text-center">
                  No server payment records loaded yet. Connect Supabase & authenticate as Super Admin to view live transactions.
                </p>
              )}
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle>Security Audit Logs</CardTitle>
            </CardHeader>
            <CardContent>
              {overview && overview.auditLogs.length > 0 ? (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {overview.auditLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-xl bg-[#0B1020] border border-[#1C2B45] p-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[#00A3FF] truncate">{log.action}</p>
                        <p className="text-zinc-500 mt-0.5">
                          {log.resource_type} · {log.actor_role || 'system'}
                        </p>
                      </div>
                      <span className="font-mono text-[10px] text-zinc-500 shrink-0">
                        {new Date(log.created_at).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-zinc-500 py-6 text-center">
                  Append-only audit trail activates automatically once Supabase service role is configured.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
