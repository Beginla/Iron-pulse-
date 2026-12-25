import { useState } from 'react';
import { Building2, Mail, Phone, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { UserRole } from '../types';

export function AuthModal() {
  const { isAuthModalOpen, setAuthModalOpen, signInWithGoogleAccount, signInLocalAccount } = useApp();
  const [role, setRole] = useState<UserRole>('customer');
  const [mode, setMode] = useState<'email' | 'phone'>('email');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [formError, setFormError] = useState('');

  if (!isAuthModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (mode === 'email') {
      if (!email.trim() || !email.includes('@')) {
        setFormError('Enter a valid email address.');
        return;
      }
      if (password.length < 4) {
        setFormError('Enter a password of at least 4 characters.');
        return;
      }
      signInLocalAccount(role, name || email.split('@')[0], email);
    } else {
      if (!otpSent) {
        if (phone.replace(/\D/g, '').length < 8) {
          setFormError('Enter a valid phone number.');
          return;
        }
        setOtpSent(true);
        return;
      }
      if (otp.trim().length < 4) {
        setFormError('Enter the verification code sent to your phone.');
        return;
      }
      signInLocalAccount(role, name || (role === 'owner' ? 'Gym Owner' : 'Member'), phone);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13161A] border border-zinc-200 dark:border-zinc-800 overflow-hidden shadow-xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-100 dark:border-zinc-800/80">
          <div>
            <h2 className="font-display text-lg font-semibold text-zinc-900 dark:text-zinc-100">
              Sign in to IronPulse
            </h2>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Select your account role to continue
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            aria-label="Close sign in dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Role Selector */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => setRole('customer')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                role === 'customer'
                  ? 'bg-white dark:bg-[#1A1E24] text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <User className="w-4 h-4" />
              Customer
            </button>
            <button
              type="button"
              onClick={() => setRole('owner')}
              className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                role === 'owner'
                  ? 'bg-white dark:bg-[#1A1E24] text-zinc-900 dark:text-zinc-100 shadow-sm'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <Building2 className="w-4 h-4" />
              Gym Owner
            </button>
          </div>

          <button
            type="button"
            onClick={() => void signInWithGoogleAccount(role)}
            className="w-full h-11 rounded-lg bg-[#E85D04] hover:bg-[#DC2F02] text-white text-sm font-medium transition-colors flex items-center justify-center gap-2.5"
          >
            Continue with Google ({role === 'owner' ? 'Owner' : 'Customer'})
          </button>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
            <span className="text-xs text-zinc-500 dark:text-zinc-400">or sign in with email / phone</span>
            <div className="h-px flex-1 bg-zinc-200 dark:bg-zinc-800" />
          </div>

          <div className="flex gap-4 border-b border-zinc-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => {
                setMode('email');
                setFormError('');
              }}
              className={`pb-2.5 text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
                mode === 'email'
                  ? 'border-[#E85D04] text-zinc-900 dark:text-zinc-100'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
              }`}
            >
              <Mail className="w-4 h-4" />
              Email & Password
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('phone');
                setFormError('');
              }}
              className={`pb-2.5 text-sm font-medium border-b-2 transition-colors flex items-center gap-1.5 ${
                mode === 'phone'
                  ? 'border-[#E85D04] text-zinc-900 dark:text-zinc-100'
                  : 'border-transparent text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300'
              }`}
            >
              <Phone className="w-4 h-4" />
              Phone OTP
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                Full name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={role === 'owner' ? 'Your name' : 'Your full name'}
                className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#E85D04]/40"
              />
            </div>

            {mode === 'email' ? (
              <>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Email address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#E85D04]/40"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Password
                  </label>
                  <input
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#E85D04]/40"
                  />
                </div>
              </>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                    Mobile number
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98450 00000"
                    className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#E85D04]/40"
                  />
                </div>
                {otpSent && (
                  <div>
                    <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400 mb-1">
                      Verification code
                    </label>
                    <input
                      type="text"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="Enter OTP"
                      className="w-full h-10 px-3 rounded-lg bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 text-sm font-mono tabular-nums text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[#E85D04]/40"
                    />
                  </div>
                )}
              </>
            )}

            {formError && <p className="text-xs text-red-600 dark:text-red-400">{formError}</p>}

            <button
              type="submit"
              className="w-full h-10 rounded-lg bg-zinc-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-sm font-medium hover:opacity-90 transition-opacity"
            >
              {mode === 'phone' && !otpSent
                ? 'Send verification code'
                : `Sign in as ${role === 'owner' ? 'Gym Owner' : 'Customer'}`}
            </button>

            <p className="text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
              Google Sign-In syncs directly with Cloud Firestore. Email and phone OTP work locally until enabled in Firebase Console.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
