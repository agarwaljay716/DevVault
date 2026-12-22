import { FormEvent, useEffect, useState } from 'react';
import { Check, Eye, EyeOff, Github, Lock, Mail, User, X } from 'lucide-react';
import { GoogleIcon } from './GoogleIcon';
import { isValidNewPassword, MIN_PASSWORD_LENGTH } from '../utils/password';

interface AuthModalProps {
  isOpen: boolean;
  initialMode: 'signin' | 'signup';
  initialError?: string;
  onClose: () => void;
  onSignIn: (email: string, password: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  onSignUp: (params: {
    name: string;
    email: string;
    password: string;
    focusRole: string;
    syncGuest: boolean;
  }) => Promise<{ ok: true; needsConfirmation?: boolean } | { ok: false; error: string }>;
  onGoogleAuth: (
    mode: 'signin' | 'signup',
    syncGuest: boolean
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onGitHubAuth: (
    mode: 'signin' | 'signup',
    syncGuest: boolean
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  onForgotPassword: (email: string) => void;
}

const FOCUS_ROLES = [
  'Frontend / React',
  'Full-Stack Developer',
  'Python & AI Builder',
  'Backend / Go & Rust',
  'DevOps & Cloud',
];

export function AuthModal({
  isOpen,
  initialMode,
  initialError,
  onClose,
  onSignIn,
  onSignUp,
  onGoogleAuth,
  onGitHubAuth,
  onForgotPassword,
}: AuthModalProps) {
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [focusRole, setFocusRole] = useState('Full-Stack Developer');
  const [syncGuest, setSyncGuest] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [touched, setTouched] = useState<{ name?: boolean; email?: boolean; password?: boolean }>({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(initialError ?? '');
      setNotice('');
      setTouched({});
    }
  }, [isOpen, initialMode, initialError]);

  if (!isOpen) return null;

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const passwordValid = mode === 'signup' ? isValidNewPassword(password) : password.length > 0;
  const nameValid = name.trim().length >= 2;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
    setTouched({ name: true, email: true, password: true });

    if (!emailValid) {
      setError('Enter a valid email address.');
      return;
    }
    if (mode === 'signup') {
      if (!nameValid) {
        setError('Enter your full name (at least 2 characters).');
        return;
      }
      if (!isValidNewPassword(password)) {
        setError(`Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`);
        return;
      }
    } else if (!password) {
      setError('Enter your password.');
      return;
    }

    setSubmitting(true);

    try {
      if (mode === 'signin') {
        const res = await onSignIn(email, password);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        setPassword('');
        onClose();
        return;
      }

      const res = await onSignUp({ name, email, password, focusRole, syncGuest });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setPassword('');
      if (res.needsConfirmation) {
        setNotice('Check your email to confirm your account, then sign in.');
      } else {
        onClose();
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Authentication failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleAuth = async () => {
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const res = await onGoogleAuth(mode, mode === 'signup' && syncGuest);
      if (!res.ok) setError(res.error);
    } catch (googleError) {
      setError(
        googleError instanceof Error
          ? googleError.message
          : 'Google sign-in failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleGitHubAuth = async () => {
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const res = await onGitHubAuth(mode, mode === 'signup' && syncGuest);
      if (!res.ok) setError(res.error);
    } catch (githubError) {
      setError(
        githubError instanceof Error
          ? githubError.message
          : 'GitHub sign-in failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex min-h-[100svh] items-center justify-center bg-black/65 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'signup' ? 'Create DevVault account' : 'Sign in to DevVault'}
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="modal-pop relative z-10 w-full max-w-md overflow-hidden rounded-[28px] border border-[#D1D5DB] dark:border-[#2A2F36] bg-[#12151A] shadow-[0_30px_100px_-35px_rgba(0,0,0,0.9)]">
        {/* Header */}
        <div className="border-b border-[#D1D5DB] dark:border-[#2A2F36] bg-[linear-gradient(180deg,#1C2027_0%,#12151A_100%)] px-6 py-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-balance text-xl font-extrabold text-ink-950 dark:text-white">
                {mode === 'signup' ? 'Create your DevVault' : 'Welcome back'}
              </h3>
              <p className="mt-1 text-xs font-medium text-ink-600 dark:text-slate-300">
                {mode === 'signup'
                  ? 'Save resources, roadmaps & your daily streak in one place.'
                  : 'Sign in to restore your saved vault and learning heatmap.'}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="tactile-btn inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/90 text-ink-700 shadow-sm hover:text-ink-950 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6]"
              aria-label="Close authentication modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Segmented Mode Tabs */}
          <div className="mt-4 grid grid-cols-2 rounded-full bg-white/85 p-1 shadow-sm dark:bg-slate-900/70">
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError('');
              }}
              className={`whitespace-nowrap rounded-full py-1.5 text-xs font-bold transition-all ${
                mode === 'signup'
                  ? 'bg-[#0F1115] dark:bg-[#F3F4F6] text-white shadow-sm'
                  : 'text-ink-600 hover:text-ink-950 dark:text-slate-300'
              }`}
            >
              Create Account
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError('');
              }}
              className={`whitespace-nowrap rounded-full py-1.5 text-xs font-bold transition-all ${
                mode === 'signin'
                  ? 'bg-[#0F1115] dark:bg-[#F3F4F6] text-white shadow-sm'
                  : 'text-ink-600 hover:text-ink-950 dark:text-slate-300'
              }`}
            >
              Sign In
            </button>
          </div>
        </div>

        {/* Form with inline validation */}
        <form onSubmit={handleSubmit} className="space-y-4 p-6" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
            >
              {error}
            </div>
          )}
          {notice && <p role="status" className="rounded-2xl border border-[#D1D5DB] bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115] px-3.5 py-2.5 text-xs font-semibold text-[#2A2F36] dark:border-[#9CA3AF]/30 dark:bg-[#E5E7EB] dark:bg-[#2A2F36]/40 dark:text-[#2A2F36] dark:text-[#D1D5DB]">{notice}</p>}

          <button
            type="button"
            onClick={handleGoogleAuth}
            disabled={submitting}
            className="tactile-btn inline-flex w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-ink-900 shadow-sm hover:border-[#9CA3AF] dark:border-[#4B5563]/40 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6] dark:hover:bg-slate-700"
          >
            <GoogleIcon />
            <span>Continue with Google</span>
          </button>
          <button
            type="button"
            onClick={handleGitHubAuth}
            disabled={submitting}
            aria-label="Continue with GitHub"
            className="tactile-btn inline-flex w-full items-center justify-center gap-2.5 whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-ink-900 shadow-sm hover:border-[#9CA3AF] dark:border-[#4B5563]/40 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60 dark:border-slate-700 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6] dark:hover:bg-slate-700"
          >
            <Github className="h-4 w-4" aria-hidden="true" />
            <span>Continue with GitHub</span>
          </button>
          <div className="flex items-center gap-3" aria-hidden="true">
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-400 dark:text-slate-400">
              or continue with email
            </span>
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
          </div>

          {mode === 'signup' && (
            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-ink-700 dark:text-slate-200">
                  Full Name
                </label>
                {touched.name && (
                  <span
                    className={`text-xs font-semibold ${
                      nameValid ? 'text-[#4B5563]' : 'text-rose-600'
                    }`}
                  >
                    {nameValid ? 'Looks good' : 'Min 2 characters'}
                  </span>
                )}
              </div>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  type="text"
                  required
                  value={name}
                  onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Rivera"
                  className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm font-medium text-ink-900 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-slate-700 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6]"
                />
                {nameValid && (
                  <Check className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
                )}
              </div>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-ink-700 dark:text-slate-200">
                Email Address
              </label>
              {touched.email && !emailValid && (
                <span className="text-xs font-semibold text-rose-600">
                  Enter a valid email
                </span>
              )}
            </div>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                type="email"
                required
                value={email}
                onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm font-medium text-ink-900 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-slate-700 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6]"
              />
              {emailValid && (
                <Check className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#4B5563]" />
              )}
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="text-xs font-semibold text-ink-700 dark:text-slate-200">
                Password
              </label>
              {touched.password && !passwordValid && (
                <span className="text-xs font-semibold text-rose-600">
                  {mode === 'signup' ? `Min ${MIN_PASSWORD_LENGTH} characters` : 'Required'}
                </span>
              )}
            </div>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                minLength={mode === 'signup' ? MIN_PASSWORD_LENGTH : undefined}
                value={password}
                onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={mode === 'signup' ? `At least ${MIN_PASSWORD_LENGTH} characters` : 'Your password'}
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm font-medium text-ink-900 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-slate-700 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-700 dark:hover:text-white"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {mode === 'signin' && (
            <div className="-mt-2 text-right">
              <button
                type="button"
                onClick={() => onForgotPassword(email)}
                className="text-xs font-semibold text-[#2A2F36] hover:underline dark:text-[#2A2F36] dark:text-[#D1D5DB]"
              >
                Forgot password?
              </button>
            </div>
          )}

          {mode === 'signup' && (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink-700 dark:text-slate-200">
                  Developer Focus
                </label>
                <select
                  value={focusRole}
                  onChange={(e) => setFocusRole(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-ink-800 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-slate-700 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6]"
                >
                  {FOCUS_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-medium text-ink-700 dark:bg-slate-800/80 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={syncGuest}
                  onChange={(e) => setSyncGuest(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-[#2A2F36] focus:ring-[#4B5563]"
                />
                <span>Carry over my current bookmarks &amp; roadmap progress</span>
              </label>
            </>
          )}

          {/* Single Primary CTA */}
          <button
            type="submit"
            disabled={submitting}
            className="tactile-btn w-full whitespace-nowrap rounded-full bg-[#0F1115] dark:bg-[#F3F4F6] py-3 text-sm font-semibold text-white shadow-none hover:bg-[#E5E7EB] dark:bg-[#2A2F36] disabled:cursor-wait disabled:opacity-60"
          >
            {submitting ? 'Please waitâ€¦' : mode === 'signup' ? 'Create Account & Save Data' : 'Sign In to DevVault'}
          </button>
        </form>
      </div>
    </div>
  );
}

