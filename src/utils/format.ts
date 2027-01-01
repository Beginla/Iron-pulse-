export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

function parseDateInput(dateStr: string): Date {
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    const [y, m, d] = dateStr.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  return new Date(dateStr);
}

export function toLocalIsoDate(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function csvEscape(value: string | number): string {
  const raw = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function formatShortDate(dateStr: string): string {
  if (!dateStr) return '—';
  const parsed = parseDateInput(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export function generateCheckInCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(6);
    crypto.getRandomValues(bytes);
    for (let i = 0; i < 6; i++) {
      code += chars[bytes[i] % chars.length];
    }
    return `IP-${code}`;
  }
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `IP-${code}`;
}

export function buildGymQrPayload(gymId: string, checkInCode: string): string {
  return `IRONPULSE_CHECKIN:${gymId}:${checkInCode}`;
}

export function parseGymQrPayload(raw: string): { gymId?: string; checkInCode: string } | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('MAXFITNESS_CHECKIN:') || trimmed.startsWith('IRONPULSE_CHECKIN:')) {
    const parts = trimmed.split(':');
    if (parts.length >= 3 && parts[1] && parts[2]) {
      return { gymId: parts[1].trim(), checkInCode: parts[2].trim().toUpperCase() };
    }
    return null;
  }
  return { checkInCode: trimmed.toUpperCase() };
}

export function generateReceiptNumber(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `IRP-${new Date().getFullYear()}-${num}`;
}

export function getUtcTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysFromUtcIso(baseIso: string, days: number): string {
  const [y, m, d] = baseIso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return toLocalIsoDate(d);
}

export function addDaysFromDate(dateStr: string, days: number): string {
  const parsed = dateStr ? parseDateInput(dateStr) : new Date();
  if (Number.isNaN(parsed.getTime())) return addDaysIso(days);
  parsed.setDate(parsed.getDate() + days);
  return toLocalIsoDate(parsed);
}

export function currentTimeLabel(): string {
  return new Date().toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function getDaysRemaining(endDateStr: string): number {
  if (!endDateStr) return 0;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const end = parseDateInput(endDateStr);
  if (Number.isNaN(end.getTime())) return 0;
  end.setHours(0, 0, 0, 0);
  return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export function safeExternalUrl(url?: string): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function isValidUpiId(upiId?: string): boolean {
  if (!upiId) return false;
  return /^[a-zA-Z0-9._-]{2,64}@[a-zA-Z0-9.-]{2,32}$/.test(upiId.trim());
}

export function buildUpiPaymentUri(params: {
  upiId: string;
  payeeName: string;
  amount?: number;
  note?: string;
}): string | null {
  const cleanId = params.upiId.trim();
  if (!isValidUpiId(cleanId)) return null;
  const query = new URLSearchParams();
  query.set('pa', cleanId);
  query.set('pn', params.payeeName.trim().slice(0, 60) || 'Gym Membership');
  if (typeof params.amount === 'number' && params.amount > 0) {
    query.set('am', params.amount.toFixed(2));
  }
  query.set('cu', 'INR');
  if (params.note) {
    query.set('tn', params.note.trim().slice(0, 60));
  }
  return `upi://pay?${query.toString()}`;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);
const MAX_RAW_IMAGE_BYTES = 15 * 1024 * 1024;

export async function compressImageFile(file: File, maxChars = 150000): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type.toLowerCase())) {
    throw new Error('Please choose a valid image file (JPG, PNG, WebP, or GIF).');
  }
  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error('Image file is too large (max 15 MB). Please choose a smaller photo.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode the selected image.'));
    el.src = dataUrl;
  });

  const sizes = [800, 640, 512, 400];
  const qualities = [0.72, 0.58, 0.45, 0.35];

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Image compression is not supported in this browser.');

  for (const maxWidth of sizes) {
    const scale = Math.min(1, maxWidth / Math.max(img.width, img.height, 1));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const q of qualities) {
      const encoded = canvas.toDataURL('image/jpeg', q);
      if (encoded.length <= maxChars) {
        return encoded;
      }
    }
  }

  throw new Error('Image is too large even after compression. Try a smaller photo or use an image URL.');
}

export function buildMonthlyRevenueSeries(
  payments: { amount: number; paidDate: string; status: string }[],
): { month: string; revenue: number; renewals: number }[] {
  const paid = payments.filter((p) => p.status === 'paid');
  const buckets = new Map<string, { revenue: number; renewals: number; sortKey: string }>();

  for (const p of paid) {
    const d = parseDateInput(p.paidDate);
    if (Number.isNaN(d.getTime())) continue;
    const sortKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const prev = buckets.get(sortKey) || { revenue: 0, renewals: 0, sortKey };
    buckets.set(sortKey, {
      revenue: prev.revenue + p.amount,
      renewals: prev.renewals + 1,
      sortKey,
    });
  }

  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, val]) => {
      const [y, m] = key.split('-');
      const d = new Date(Number(y), Number(m) - 1, 1);
      return {
        month: d.toLocaleDateString('en-US', { month: 'short' }),
        revenue: val.revenue,
        renewals: val.renewals,
      };
    });
}

export function downloadReceiptText(details: {
  receiptNumber: string;
  gymName: string;
  memberName: string;
  planName: string;
  billingCycle: string;
  amount: number;
  method: string;
  paidDate: string;
  validUntil: string;
  status: string;
}) {
  const content = [
    'MAX FITNESS MEMBERSHIP RECEIPT',
    '================================',
    `Receipt No:    ${details.receiptNumber}`,
    `Gym:           ${details.gymName}`,
    `Member:        ${details.memberName}`,
    `Plan:          ${details.planName} (${details.billingCycle})`,
    `Amount:        ${formatCurrency(details.amount)}`,
    `Payment Mode:  ${details.method.toUpperCase()}`,
    `Status:        ${details.status.toUpperCase()}`,
    `Paid Date:     ${details.paidDate}`,
    `Valid Until:   ${details.validUntil}`,
    '================================',
    'Thank you for training with MAX FITNESS.',
  ].join('\n');

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${details.receiptNumber}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
