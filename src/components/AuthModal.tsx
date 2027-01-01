import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Lock, Mail, User, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserRole } from '../types';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';

const authSchema = z.object({
  fullName: z.string().max(80).optional(),
  email: z.string().email('Enter a valid email address.'),
  password: z.string().min(6, 'Password must be at least 6 characters.'),
});

type AuthFormValues = z.infer<typeof authSchema>;

export function AuthModal() {
  const { isAuthModalOpen, setAuthModalOpen, signInWithGoogleAccount, signInLocalAccount, notify } =
    useApp();
  const [role, setRole] = useState<'customer' | 'owner'>('customer');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
    reset,
  } = useForm<AuthFormValues>({
    resolver: zodResolver(authSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  useEffect(() => {
    if (!isAuthModalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        setAuthModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isAuthModalOpen, setAuthModalOpen, submitting]);

  if (!isAuthModalOpen) return null;

  const portalRole: UserRole = role === 'owner' ? 'owner' : 'customer';

  const handleResetPassword = async () => {
    setAuthError('');
    setInfoMessage('');
    const email = getValues('email').trim();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setAuthError('Enter your registered email address first, then click Forgot password.');
      return;
    }
    if (!isSupabaseConfigured || !supabase) {
      setInfoMessage('Password recovery activates when Supabase Auth is connected. For Google accounts, reset your password directly via Google.');
      return;
    }
    setSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin,
      });
      if (error) {
        setAuthError(error.message);
        return;
      }
      setInfoMessage('Password reset link sent! Check your email inbox.');
      notify('Password reset email requested.', 'info');
    } finally {
      setSubmitting(false);
    }
  };

  const onSubmit = async (values: AuthFormValues) => {
    setAuthError('');
    setInfoMessage('');
    setSubmitting(true);

    try {
      // Use real Supabase Auth when configured
      if (isSupabaseConfigured && supabase) {
        if (mode === 'register') {
          const { error } = await supabase.auth.signUp({
            email: values.email.trim(),
            password: values.password,
            options: {
              data: {
                full_name: values.fullName?.trim() || values.email.split('@')[0],
                requested_role: role === 'owner' ? 'gym_owner' : 'gym_member',
              },
            },
          });
          if (error) {
            setAuthError(error.message);
            return;
          }
          setInfoMessage('Account created! Check your email to verify your Supabase session.');
          notify('Supabase account registered — please check email verification.', 'success');
          reset();
          return;
        }

        const { data: signInData, error } = await supabase.auth.signInWithPassword({
          email: values.email.trim(),
          password: values.password,
        });
        if (error) {
          setAuthError(error.message);
          return;
        }
        let resolvedRole: UserRole = portalRole;
        let resolvedName = values.fullName?.trim() || '';
        if (signInData.user) {
          const { data: supaProfile } = await supabase
            .from('profiles')
            .select('role, full_name')
            .eq('id', signInData.user.id)
            .maybeSingle();
          if (supaProfile?.full_name) resolvedName = supaProfile.full_name;
          if (supaProfile?.role === 'gym_owner') resolvedRole = 'owner';
          else if (supaProfile?.role === 'gym_member') resolvedRole = 'customer';
        }
        await signInLocalAccount(resolvedRole, resolvedName, values.email.trim());
        setAuthModalOpen(false);
        return;
      }

      // Honest local portal preview fallback when Supabase env vars are not attached yet
      await signInLocalAccount(
        portalRole,
        values.fullName?.trim() || '',
        values.email.trim(),
      );
      notify('Signed into local preview workspace. Connect Supabase env vars for production RBAC.', 'info');
      setAuthModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) {
          setAuthModalOpen(false);
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className="w-full max-w-md rounded-2xl glass-card border border-[#00A3FF]/25 overflow-hidden shadow-2xl"
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#1C2B45]">
          <div>
            <div className="flex items-center gap-2">
              <h2 id="auth-modal-title" className="font-display text-lg font-semibold text-white">
                {mode === 'login' ? 'Sign in to MAX FITNESS' : 'Create your account'}
              </h2>
              <Badge variant={isSupabaseConfigured ? 'neon' : 'subtle'}>
                {isSupabaseConfigured ? 'Supabase Live' : 'Hybrid Auth'}
              </Badge>
            </div>
            <p className="text-xs text-[#A7B2C5] mt-1">
              Role-based access control powered by Zod validation
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="h-9 w-9 flex items-center justify-center rounded-lg text-[#A7B2C5] hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close sign in dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* 2-Role Selector */}
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#0B1020] border border-[#1C2B45]">
            {[
              { id: 'customer' as const, label: 'Member', icon: User },
              { id: 'owner' as const, label: 'Owner', icon: Building2 },
            ].map((item) => {
              const Icon = item.icon;
              const active = role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setRole(item.id);
                    setAuthError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                    active
                      ? 'bg-[#0066FF] text-white shadow-sm'
                      : 'text-[#A7B2C5] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            onClick={() => void signInWithGoogleAccount(portalRole)}
            className="w-full h-11"
          >
            Continue with Google ({role === 'owner' ? 'Gym Owner' : 'Member'})
          </Button>
          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-[#1C2B45]" />
            <span className="text-[11px] font-mono text-[#A7B2C5]/75 uppercase">or email</span>
            <div className="h-px flex-1 bg-[#1C2B45]" />
          </div>

          {/* Login / Register Toggle */}
          <div className="flex gap-4 border-b border-[#1C2B45]">
            {(['login', 'register'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setMode(tab);
                  setAuthError('');
                  setInfoMessage('');
                }}
                className={`pb-2.5 text-xs font-semibold uppercase tracking-wider border-b-2 transition-colors ${
                  mode === tab
                    ? 'border-[#00A3FF] text-[#00A3FF]'
                    : 'border-transparent text-[#A7B2C5]/75 hover:text-white'
                }`}
              >
                {tab === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#A7B2C5] mb-1.5">Full name</label>
                <Input {...register('fullName')} placeholder="Arjun Mehta" />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#A7B2C5] mb-1.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#00A3FF]" />
                Email address
              </label>
              <Input {...register('email')} type="email" placeholder="Enter your email" />
              {errors.email && (
                <p className="text-[11px] text-red-400 mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-[#A7B2C5] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#00A3FF]" />
                  Password
                </label>
                {mode === 'login' && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void handleResetPassword()}
                    className="text-[11px] font-medium text-[#00A3FF] hover:text-white transition-colors disabled:opacity-50"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <Input {...register('password')} type="password" placeholder="Min 6 characters" />
              {errors.password && (
                <p className="text-[11px] text-red-400 mt-1">{errors.password.message}</p>
              )}
            </div>

            {authError && (
              <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-3 text-xs text-red-300">
                {authError}
              </div>
            )}
            {infoMessage && (
              <div className="rounded-xl border border-[#00A3FF]/35 bg-[#0066FF]/10 p-3 text-xs text-[#7CC4FF]">
                {infoMessage}
              </div>
            )}

            <Button type="submit" variant="secondary" disabled={submitting} className="w-full h-11">
              {submitting
                ? 'Authenticating…'
                : mode === 'register'
                  ? 'Create Account'
                  : `Sign in as ${role === 'owner' ? 'Gym Owner' : 'Member'}`}
            </Button>

            <p className="text-[11px] leading-relaxed text-[#A7B2C5]/80">
              Google Sign-In connects to your existing Firebase Firestore workspace. Email auth uses
              Supabase PostgreSQL RLS when <code className="font-mono text-white">VITE_SUPABASE_URL</code> is configured.
            </p>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
