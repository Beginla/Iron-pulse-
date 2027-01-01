import { useEffect } from 'react';
import {
  Bell,
  CalendarClock,
  CheckCheck,
  Copy,
  CreditCard,
  ExternalLink,
  Smartphone,
  Utensils,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NotificationCategory } from '../types';
import { buildUpiPaymentUri, formatCurrency, safeExternalUrl } from '../utils/format';

function categoryIcon(cat: NotificationCategory) {
  switch (cat) {
    case 'payment':
      return <CreditCard className="w-4 h-4" />;
    case 'nutrition':
      return <Utensils className="w-4 h-4" />;
    case 'slot':
      return <CalendarClock className="w-4 h-4" />;
    default:
      return <Bell className="w-4 h-4" />;
  }
}

export function NotificationsDrawer({
  open,
  onClose,
  onOpenMembership,
}: {
  open: boolean;
  onClose: () => void;
  onOpenMembership?: () => void;
}) {
  const {
    notifications,
    portalRole,
    profile,
    gyms,
    markNotificationRead,
    markAllNotificationsRead,
    notify,
  } = useApp();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const visible = notifications.filter((n) => {
    if (!profile || n.userId !== profile.uid) return false;
    if (portalRole === 'owner') return n.category === 'payment';
    return true;
  });

  const handleCopyUpi = (upiId: string) => {
    void navigator.clipboard?.writeText(upiId);
    notify(`Copied UPI ID: ${upiId}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Notifications"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[2px]"
    >
      <div className="w-full max-w-sm bg-white dark:bg-[#10182A] h-full border-l border-zinc-200 dark:border-[#1C2B45] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-100 dark:border-[#1C2B45]">
          <div>
            <h3 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              Notifications
            </h3>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              {portalRole === 'owner' ? 'Fee reminders & renewals' : 'Reminders, payment links & updates'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {visible.some((n) => !n.read) && (
              <button
                type="button"
                onClick={markAllNotificationsRead}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 flex items-center gap-1 transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label="Close notifications"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/70">
          {visible.length === 0 ? (
            <div className="p-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
              You are all caught up.
            </div>
          ) : (
            visible.map((item) => {
              const gym = gyms.find((g) => g.id === item.gymId);
              const resolvedUpi = item.upiId || gym?.upiId || '';
              const resolvedLink = safeExternalUrl(item.paymentLink || gym?.paymentLink);
              const isPaymentReminder =
                portalRole === 'customer' &&
                item.category === 'payment' &&
                (typeof item.amountDue === 'number' ||
                  Boolean(resolvedUpi) ||
                  Boolean(resolvedLink) ||
                  item.title.toLowerCase().includes('reminder'));
              const upiUri =
                resolvedUpi &&
                buildUpiPaymentUri({
                  upiId: resolvedUpi,
                  payeeName: gym?.name || 'Gym Membership',
                  amount: item.amountDue,
                  note: 'Gym renewal fee',
                });

              return (
                <div
                  key={item.id}
                  onClick={() => markNotificationRead(item.id)}
                  className={`px-5 py-4 flex gap-3 cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-900/50 transition-colors ${
                    !item.read ? 'bg-blue-50/70 dark:bg-[#0066FF]/10' : ''
                  }`}
                >
                  <div className="w-9 h-9 rounded-lg bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300 flex items-center justify-center shrink-0 mt-0.5">
                    {categoryIcon(item.category)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 truncate">
                        {item.title}
                      </p>
                      <span className="text-[11px] text-zinc-500 dark:text-zinc-400 whitespace-nowrap shrink-0 tabular-nums">
                        {item.timeLabel}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1 leading-relaxed">
                      {item.body}
                    </p>

                    {isPaymentReminder && (
                      <div
                        className="mt-3 rounded-xl border border-zinc-200 dark:border-zinc-700/80 bg-white dark:bg-[#05070D] p-3 space-y-2.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {typeof item.amountDue === 'number' && item.amountDue > 0 && (
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="text-[11px] text-zinc-500">Amount due</span>
                            <span className="font-mono text-sm font-semibold text-zinc-900 dark:text-zinc-100 tabular-nums">
                              {formatCurrency(item.amountDue)}
                            </span>
                          </div>
                        )}

                        {resolvedUpi && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 rounded-lg bg-zinc-50 dark:bg-zinc-900 px-2.5 py-1.5">
                              <span className="font-mono text-[11px] text-zinc-800 dark:text-zinc-200 truncate">
                                {resolvedUpi}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyUpi(resolvedUpi)}
                                className="text-[11px] font-medium text-[#0066FF] dark:text-[#00A3FF] hover:underline inline-flex items-center gap-1 shrink-0"
                              >
                                <Copy className="w-3 h-3" />
                                Copy
                              </button>
                            </div>
                            {upiUri && (
                              <a
                                href={upiUri}
                                className="w-full h-8 px-3 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-xs inline-flex items-center justify-center gap-1.5 transition-colors"
                              >
                                <Smartphone className="w-3.5 h-3.5" />
                                Pay via UPI app
                              </a>
                            )}
                          </div>
                        )}

                        {resolvedLink && (
                          <a
                            href={resolvedLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full h-8 px-3 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
                          >
                            Open payment link
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}

                        {onOpenMembership && (
                          <button
                            type="button"
                            onClick={() => {
                              markNotificationRead(item.id);
                              onOpenMembership();
                              onClose();
                            }}
                            className="w-full text-[11px] font-medium text-zinc-600 dark:text-zinc-400 hover:text-[#0066FF] dark:hover:text-[#00A3FF] underline underline-offset-2 text-center pt-0.5"
                          >
                            View all payment options & receipt
                          </button>
                        )}
                      </div>
                    )}

                    {!item.read && (
                      <span className="inline-block mt-1.5 text-[11px] font-medium text-[#0066FF] dark:text-[#00A3FF]">
                        Unread
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
