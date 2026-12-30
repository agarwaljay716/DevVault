import { FormEvent, useEffect, useState } from 'react';
import { ArrowRight, Check, Eye, EyeOff, Github, Lock, Mail, User, X } from 'lucide-react';
import { GoogleIcon } from '@/features/auth/GoogleIcon';
import { isValidNewPassword, MIN_PASSWORD_LENGTH, passwordStrengthHint } from '@/utils/password';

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
  onGoogleAuth: (mode: 'signin' | 'signup', syncGuest: boolean) => Promise<{ ok: true } | { ok: false; error: string }>;
  onGitHubAuth?: (mode: 'signin' | 'signup', syncGuest: boolean) => Promise<{ ok: true } | { ok: false; error: string }>;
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
  const [confirmPassword, setConfirmPassword] = useState('');
  const [focusRole, setFocusRole] = useState('Full-Stack Developer');
  const [syncGuest, setSyncGuest] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError(initialError ?? '');
      setNotice('');
      setPassword('');
      setConfirmPassword('');
    }
  }, [isOpen, initialMode, initialError]);

  if (!isOpen) return null;

  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
  const nameValid = name.trim().length >= 2;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setNotice('');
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
        setError(passwordStrengthHint());
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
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
      setConfirmPassword('');
      if (res.needsConfirmation) setNotice('Check your email to confirm your account, then sign in.');
      else onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGitHubAuth = async () => {
    if (!onGitHubAuth) return;
    setError('');
    setNotice('');
    setSubmitting(true);
    try {
      const res = await onGitHubAuth(mode, mode === 'signup' && syncGuest);
      if (!res.ok) setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub sign-in failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const iconCls = 'pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]';
  const inputCls =
    'w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] py-2.5 pl-10 pr-10 text-sm text-[var(--input-text)] placeholder:text-[var(--placeholder)] focus:border-[var(--focus)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-soft)]';

  return (
    <div
      className="fixed inset-0 z-50 flex min-h-[100svh] items-center justify-center bg-[var(--overlay)] p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'signup' ? 'Create DevVault account' : 'Sign in to DevVault'}
    >
      <div className="absolute inset-0" onClick={onClose} />
      <div className="modal-pop relative z-10 grid w-full max-w-4xl overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-float lg:grid-cols-[1.08fr_0.92fr]">
        <div className="relative p-6 sm:p-8 lg:p-10">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] lg:hidden"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>

          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
            {mode === 'signup' ? 'CREATE YOUR ACCOUNT' : 'WELCOME BACK'}
          </p>
          <h3 className="mt-3 font-display text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
            {mode === 'signup' ? 'Join DEVVAULT' : 'Sign in to DEVVAULT'}
          </h3>
          <p className="mt-2 text-sm text-[var(--text-muted)]">
            {mode === 'signup'
              ? 'Save resources, build collections, and keep your learning progress in sync.'
              : 'Access your saved resources, collections, and roadmap progress.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
              >
                {error}
              </div>
            )}
            {notice && (
              <div
                role="status"
                className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-secondary)]"
              >
                {notice}
              </div>
            )}

            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                  Full Name
                </label>
                <div className="relative">
                  <User className={iconCls} />
                  <input
                    id="auth-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Alex Rivera"
                    className={inputCls}
                    autoComplete="name"
                  />
                  {nameValid && <Check className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-500" />}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                Email Address
              </label>
              <div className="relative">
                <Mail className={iconCls} />
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className={inputCls}
                  autoComplete="email"
                />
              </div>
            </div>

            <div className={mode === 'signup' ? 'grid gap-3 sm:grid-cols-2' : ''}>
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <label htmlFor="auth-password" className="text-xs font-semibold text-[var(--text-secondary)]">
                    Password
                  </label>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      onClick={() => onForgotPassword(email)}
                      className="text-xs font-medium text-[var(--accent)] hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className={iconCls} />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'signup' ? `Min ${MIN_PASSWORD_LENGTH} chars` : 'Enter password'}
                    className={inputCls}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className={iconCls} />
                    <input
                      id="auth-confirm-password"
                      type={showConfirm ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm password"
                      className={inputCls}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)]"
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                    >
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {mode === 'signup' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="auth-focus-role" className="mb-1.5 block text-xs font-semibold text-[var(--text-secondary)]">
                    Focus area
                  </label>
                  <select
                    id="auth-focus-role"
                    value={focusRole}
                    onChange={(e) => setFocusRole(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2.5 text-sm text-[var(--input-text)] focus:border-[var(--focus)] focus:outline-none"
                  >
                    {FOCUS_ROLES.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="flex items-start gap-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 text-xs text-[var(--text-secondary)] sm:mt-6">
                  <input
                    type="checkbox"
                    checked={syncGuest}
                    onChange={(e) => setSyncGuest(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-[var(--border)] accent-[var(--accent)]"
                  />
                  <span>Sync guest bookmarks after sign-in</span>
                </label>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="tactile-btn inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[var(--primary)] px-6 text-sm font-semibold text-[var(--primary-fg)] transition hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? 'Please wait...' : mode === 'signup' ? 'Create Account' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>

            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-[var(--border)]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">or</span>
              <span className="h-px flex-1 bg-[var(--border)]" />
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleGoogleAuth}
                disabled={submitting}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--surface-2)] disabled:opacity-60"
              >
                <GoogleIcon />
                <span>Google</span>
              </button>
              {onGitHubAuth && (
                <button
                  type="button"
                  onClick={handleGitHubAuth}
                  disabled={submitting}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] transition hover:bg-[var(--surface-2)] disabled:opacity-60"
                >
                  <Github className="h-4 w-4" aria-hidden="true" />
                  <span>GitHub</span>
                </button>
              )}
            </div>

            <p className="pt-1 text-center text-xs text-[var(--text-muted)]">
              {mode === 'signup' ? (
                <>
                  Existing account?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signin');
                      setError('');
                    }}
                    className="font-semibold text-[var(--text)] underline-offset-4 hover:underline"
                  >
                    Sign In
                  </button>
                </>
              ) : (
                <>
                  New to DevVault?{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setMode('signup');
                      setError('');
                    }}
                    className="font-semibold text-[var(--text)] underline-offset-4 hover:underline"
                  >
                    Create account
                  </button>
                </>
              )}
            </p>
          </form>
        </div>

        <div className="relative hidden flex-col justify-between overflow-hidden border-l border-[var(--border)] bg-[var(--bg-secondary)] p-8 lg:flex">
          <button
            type="button"
            onClick={onClose}
            className="self-end inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="my-auto space-y-4">
            <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card">
              <p className="font-mono text-xs font-semibold text-[var(--accent)]">VAULT ARCHITECTURE</p>
              <p className="mt-2 font-display text-lg font-bold text-[var(--text)]">
                One workspace for tools, repos, courses &amp; career prep.
              </p>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
                Sync bookmarks, track roadmap stages, build curated collections, and follow your DSA and resume progress.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="text-xs font-semibold text-[var(--text)]">Synced Vault</p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">Bookmarks &amp; notes anywhere</p>
              </div>
              <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4">
                <p className="text-xs font-semibold text-[var(--text)]">Roadmaps</p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">Topic-by-topic tracking</p>
              </div>
            </div>
          </div>

          <p className="text-xs text-[var(--text-muted)]">
            Protected with Supabase Auth &amp; row-level security.
          </p>
        </div>
      </div>
    </div>
  );
}
