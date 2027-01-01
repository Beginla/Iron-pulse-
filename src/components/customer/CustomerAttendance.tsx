import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import jsQR from 'jsqr';
import { Camera, CheckCircle2, Clock, Flame, QrCode, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function CustomerAttendance() {
  const { customerMembership, attendance, scanGymQrCheckIn } = useApp();

  const [scannerOpen, setScannerOpen] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [manualCode, setManualCode] = useState('');
  const [scanResult, setScanResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const handlingRef = useRef(false);
  const scannerOpenRef = useRef(false);
  scannerOpenRef.current = scannerOpen;

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  const handleDecodedPayload = useCallback(
    async (payload: string) => {
      if (handlingRef.current) return;
      handlingRef.current = true;
      setSubmitting(true);
      stopCamera();
      try {
        const res = await scanGymQrCheckIn(payload);
        setScanResult({ ok: res.ok, message: res.message });
        if (res.ok) {
          setManualCode('');
        }
      } finally {
        setSubmitting(false);
        handlingRef.current = false;
      }
    },
    [scanGymQrCheckIn, stopCamera],
  );

  const startCamera = useCallback(async () => {
    setCameraError('');
    setScanResult(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera access is not supported in this browser. Enter the desk check-in code below.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      if (!scannerOpenRef.current) {
        for (const track of stream.getTracks()) track.stop();
        return;
      }
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);

      const scanFrame = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (!video || !canvas || !streamRef.current) return;
        if (video.readyState === video.HAVE_ENOUGH_DATA) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const decoded = jsQR(imageData.data, imageData.width, imageData.height, {
              inversionAttempts: 'dontInvert',
            });
            if (decoded?.data) {
              void handleDecodedPayload(decoded.data);
              return;
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanFrame);
      };
      rafRef.current = requestAnimationFrame(scanFrame);
    } catch {
      setCameraError('Camera permission denied or unavailable. Enter the desk check-in code manually below.');
      stopCamera();
    }
  }, [handleDecodedPayload, stopCamera]);

  useEffect(() => {
    if (!scannerOpen) {
      stopCamera();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setScannerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      stopCamera();
    };
  }, [scannerOpen, stopCamera]);

  const myLogs = useMemo(() => {
    if (!customerMembership) return [];
    return attendance.filter(
      (a) => a.memberId === customerMembership.id || a.memberUserId === customerMembership.userId,
    );
  }, [attendance, customerMembership]);

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOffset = new Date(year, month, 1).getDay();
  const todayDay = now.getDate();

  const attendedDates = useMemo(() => new Set(myLogs.map((l) => l.dateStr)), [myLogs]);
  const elapsedDays = Math.max(1, todayDay);
  const monthVisits = Array.from({ length: daysInMonth }, (_, i) => {
    const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(i + 1).padStart(2, '0')}`;
    return attendedDates.has(dayStr);
  }).filter(Boolean).length;

  const attendancePct = customerMembership
    ? Math.min(100, Math.round((monthVisits / elapsedDays) * 100))
    : 0;
  const streak = customerMembership?.streakDays || 0;

  const radius = 30;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (attendancePct / 100) * circumference;

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    await handleDecodedPayload(manualCode);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            Personal Attendance · {monthLabel}
          </p>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100 mt-1">
            Your workout consistency
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            setScanResult(null);
            setCameraError('');
            setScannerOpen(true);
          }}
          className="h-10 px-4 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors self-start sm:self-auto"
        >
          <QrCode className="w-4 h-4" />
          Scan Gym QR
        </button>
      </div>

      {/* Stat Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5 flex items-center justify-between gap-4">
          <div>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Monthly attendance</p>
            <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
              {attendancePct}%
            </p>
            <p className="text-xs text-zinc-500 mt-0.5 tabular-nums">
              {myLogs.length} logged sessions
            </p>
          </div>
          <svg width="72" height="72" viewBox="0 0 72 72" className="shrink-0 -rotate-90">
            <circle cx="36" cy="36" r={radius} fill="none" stroke="currentColor" strokeWidth="6" className="text-zinc-100 dark:text-zinc-800" />
            <circle
              cx="36"
              cy="36"
              r={radius}
              fill="none"
              stroke="#00A3FF"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
            />
          </svg>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Current streak</p>
          <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums flex items-center gap-2">
            <Flame className="w-5 h-5 text-[#0066FF] dark:text-[#00A3FF]" />
            {streak} days
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {customerMembership?.isCheckedIn ? 'Currently checked in' : 'Scan the gym desk QR on arrival'}
          </p>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Latest check-in</p>
          <p className="font-mono text-2xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1 tabular-nums">
            {myLogs[0]?.checkInTime || '—'}
          </p>
          <p className="text-xs text-zinc-500 mt-1 truncate">
            {myLogs[0]?.slotLabel || customerMembership?.slotLabel || 'No check-ins yet'}
          </p>
        </div>
      </div>

      {/* Calendar + Timestamps */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100">
              {monthLabel}
            </h2>
            <div className="flex items-center gap-4 text-xs text-zinc-500">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#0066FF]" /> Attended
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm border border-zinc-400" /> Today
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-zinc-500 mb-2">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
              <div key={d} className="py-1">{d}</div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`pad-${i}`} className="aspect-square" />
            ))}
            {Array.from({ length: daysInMonth }, (_, i) => {
              const day = i + 1;
              const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const attended = attendedDates.has(dateStr);
              const isToday = day === todayDay;
              return (
                <div
                  key={day}
                  className={`aspect-square rounded-lg flex items-center justify-center font-mono text-xs tabular-nums transition-colors ${
                    attended
                      ? 'bg-[#0066FF] text-white font-semibold'
                      : isToday
                        ? 'border border-zinc-900 dark:border-zinc-100 text-zinc-900 dark:text-zinc-100 font-semibold'
                        : 'bg-zinc-50 dark:bg-zinc-900/70 text-zinc-600 dark:text-zinc-400'
                  }`}
                >
                  {day}
                </div>
              );
            })}
          </div>
        </div>

        <div className="rounded-xl bg-white dark:bg-[#10182A] border border-zinc-200/80 dark:border-[#1C2B45] p-5">
          <h2 className="font-display text-base font-semibold text-zinc-900 dark:text-zinc-100 mb-4">
            Check-in timestamps
          </h2>
          <div className="space-y-3 max-h-[360px] overflow-y-auto pr-1">
            {myLogs.length === 0 ? (
              <p className="text-sm text-zinc-500 py-6 text-center">No check-ins recorded yet.</p>
            ) : (
              myLogs.map((log) => (
                <div
                  key={log.id}
                  className="pb-3 border-b border-zinc-100 dark:border-[#1C2B45]/70 last:border-0"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="font-mono text-xs font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
                      {log.dateStr}
                    </p>
                    <span className="text-[11px] text-zinc-500 uppercase">{log.method}</span>
                  </div>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1 flex items-center gap-1.5 font-mono tabular-nums">
                    <Clock className="w-3 h-3" />
                    {log.checkInTime}
                    {log.checkOutTime ? ` – ${log.checkOutTime}` : ' (In floor)'}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Member QR Scanner Modal */}
      {scannerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Scan Gym Check-In QR"
          onClick={(e) => {
            if (e.target === e.currentTarget) setScannerOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#10182A] border border-zinc-200 dark:border-[#1C2B45] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
                  Scan Gym Check-In QR
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Point your camera at the reception desk QR
                </p>
              </div>
              <button
                type="button"
                onClick={() => setScannerOpen(false)}
                className="h-9 w-9 flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                aria-label="Close scanner"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Live Camera Viewport */}
            <div className="relative aspect-square rounded-xl overflow-hidden bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] flex items-center justify-center">
              <video
                ref={videoRef}
                playsInline
                muted
                className={`w-full h-full object-cover ${cameraActive ? 'block' : 'hidden'}`}
              />
              <canvas ref={canvasRef} className="hidden" />

              {!cameraActive && !scanResult && (
                <div className="text-center p-5 space-y-3">
                  <QrCode className="w-12 h-12 text-[#0066FF] dark:text-[#00A3FF] mx-auto" />
                  <p className="text-xs text-zinc-600 dark:text-zinc-400">
                    Start your camera to scan the gym owner’s QR code automatically.
                  </p>
                  <button
                    type="button"
                    onClick={() => void startCamera()}
                    className="h-10 px-4 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium inline-flex items-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Open camera scanner
                  </button>
                </div>
              )}

              {cameraActive && (
                <div className="pointer-events-none absolute inset-8 border-2 border-[#00A3FF] rounded-xl" />
              )}

              {scanResult && (
                <div className="p-6 text-center space-y-2">
                  <CheckCircle2
                    className={`w-12 h-12 mx-auto ${
                      scanResult.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'
                    }`}
                  />
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                    {scanResult.ok ? 'Attendance updated' : 'Could not verify QR'}
                  </p>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {scanResult.message}
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <p className="text-xs text-amber-700 dark:text-amber-400 leading-relaxed">
                {cameraError}
              </p>
            )}

            <div className="flex items-center gap-2">
              <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
              <span className="text-[11px] text-zinc-500">or enter desk code</span>
              <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
            </div>

            <form onSubmit={(e) => void handleManualSubmit(e)} className="flex gap-2">
              <input
                type="text"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                placeholder="e.g. IP-7K9P2M"
                className="flex-1 h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-[#1C2B45] text-sm font-mono text-zinc-900 dark:text-zinc-100"
              />
              <button
                type="submit"
                disabled={submitting}
                className="h-10 px-4 rounded-lg bg-[#0066FF] hover:bg-[#168BFF] text-white font-semibold text-xs disabled:opacity-60 whitespace-nowrap"
              >
                {submitting ? 'Checking…' : 'Mark'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
