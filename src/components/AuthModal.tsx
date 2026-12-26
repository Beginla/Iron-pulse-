import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Building2, Lock, Mail, Shield, User, X } from 'lucide-react';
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
  const [role, setRole] = useState<'customer' | 'owner' | 'admin'>('customer');
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [authError, setAuthError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<AuthFormValues>({
    resolver: zodResolver(authSchema),
    defaultValues: { fullName: '', email: '', password: '' },
  });

  if (!isAuthModalOpen) return null;

  const portalRole: UserRole = role === 'owner' ? 'owner' : 'customer';

  const onSubmit = async (values: AuthFormValues) => {
    setAuthError('');
    setInfoMessage('');
    setSubmitting(true);

    try {
      // Use real Supabase Auth when configured
      if (isSupabaseConfigured && supabase) {
        if (mode === 'register') {
          if (role === 'admin') {
            setAuthError('Super Admin accounts cannot self-register. Contact your platform administrator.');
            return;
          }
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
        let resolvedName = values.fullName?.trim() || values.email.split('@')[0];
        if (signInData.user) {
          const { data: supaProfile } = await supabase
            .from('profiles')
            .select('role, full_name')
            .eq('id', signInData.user.id)
            .maybeSingle();
          if (supaProfile?.full_name) resolvedName = supaProfile.full_name;
          if (role === 'admin' && supaProfile?.role !== 'super_admin') {
            setAuthError('This account does not have Super Admin privileges.');
            await supabase.auth.signOut();
            return;
          }
          if (supaProfile?.role === 'gym_owner') resolvedRole = 'owner';
          else if (supaProfile?.role === 'gym_member') resolvedRole = 'customer';
        }
        signInLocalAccount(resolvedRole, resolvedName, values.email.trim());
        setAuthModalOpen(false);
        return;
      }

      // Honest local portal preview fallback when Supabase env vars are not attached yet
      if (role === 'admin') {
        setAuthError(
          'Super Admin portal requires configured Supabase Auth + profiles.role = super_admin.',
        );
        return;
      }
      signInLocalAccount(
        portalRole,
        values.fullName?.trim() || values.email.split('@')[0],
        values.email.trim(),
      );
      notify('Signed into local preview workspace. Connect Supabase env vars for production RBAC.', 'info');
      setAuthModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
      <div className="w-full max-w-md rounded-2xl glass-card border border-[#A3E635]/25 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display text-lg font-semibold text-white">
                {mode === 'login' ? 'Sign in to MAX FITNESS' : 'Create your account'}
              </h2>
              <Badge variant={isSupabaseConfigured ? 'neon' : 'subtle'}>
                {isSupabaseConfigured ? 'Supabase Live' : 'Hybrid Auth'}
              </Badge>
            </div>
            <p className="text-xs text-zinc-400 mt-1">
              Role-based access control powered by Zod validation
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAuthModalOpen(false)}
            className="h-9 w-9 flex items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white transition-colors"
            aria-label="Close sign in dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* 3-Role Selector */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#0A0D0C] border border-white/10">
            {[
              { id: 'customer' as const, label: 'Member', icon: User },
              { id: 'owner' as const, label: 'Owner', icon: Building2 },
              { id: 'admin' as const, label: 'Admin', icon: Shield },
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
                      ? 'bg-[#A3E635] text-[#070908] shadow-sm'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {item.label}
                </button>
              );
            })}
          </div>

          {role !== 'admin' && (
            <>
              <Button
                type="button"
                onClick={() => void signInWithGoogleAccount(portalRole)}
                className="w-full h-11"
              >
                Continue with Google ({role === 'owner' ? 'Gym Owner' : 'Member'})
              </Button>
              <div className="flex items-center gap-3">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-[11px] font-mono text-zinc-500 uppercase">or email</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>
            </>
          )}

          {/* Login / Register Toggle */}
          <div className="flex gap-4 border-b border-white/10">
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
                    ? 'border-[#A3E635] text-[#A3E635]'
                    : 'border-transparent text-zinc-500 hover:text-zinc-200'
                }`}
              >
                {tab === 'login' ? 'Sign In' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5" noValidate>
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">Full name</label>
                <Input {...register('fullName')} placeholder="Arjun Mehta" />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-[#A3E635]" />
                Email address
              </label>
              <Input {...register('email')} type="email" placeholder="Enter your email" />
              {errors.email && (
                <p className="text-[11px] text-red-400 mt-1">{errors.email.message}</p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1.5 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-[#A3E635]" />
                Password
              </label>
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
              <div className="rounded-xl border border-[#A3E635]/35 bg-[#A3E635]/10 p-3 text-xs text-[#BEF264]">
                {infoMessage}
              </div>
            )}

            <Button type="submit" variant="secondary" disabled={submitting} className="w-full h-11">
              {submitting
                ? 'Authenticating…'
                : mode === 'register'
                  ? 'Create Account'
                  : `Sign in as ${role === 'admin' ? 'Super Admin' : role === 'owner' ? 'Gym Owner' : 'Member'}`}
            </Button>

            <p className="text-[11px] leading-relaxed text-zinc-500">
              Google Sign-In connects to your existing Firebase Firestore workspace. Email auth uses
              Supabase PostgreSQL RLS when <code className="font-mono text-zinc-300">VITE_SUPABASE_URL</code> is configured.
            </p>
          </form>
        </div>
      </div>
    </div>
  );
}
