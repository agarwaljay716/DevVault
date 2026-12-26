import { FormEvent, useEffect, useState } from 'react';
import { ArrowRight, Check, Eye, EyeOff, Github, Lock, Mail, User, X } from 'lucide-react';
import { GoogleIcon } from '@/features/auth/GoogleIcon';
import { isValidNewPassword, MIN_PASSWORD_LENGTH } from '@/utils/password';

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

const FOCUS_ROLES = ['Frontend / React', 'Full-Stack Developer', 'Python & AI Builder', 'Backend / Go & Rust', 'DevOps & Cloud'];

export function AuthModal({
  isOpen, initialMode, initialError, onClose, onSignIn, onSignUp, onGoogleAuth, onGitHubAuth, onForgotPassword,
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
    if (!emailValid) { setError('Enter a valid email address.'); return; }
    if (mode === 'signup') {
      if (!nameValid) { setError('Enter your full name (at least 2 characters).'); return; }
      if (!isValidNewPassword(password)) { setError(`Use at least ${MIN_PASSWORD_LENGTH} characters for your password.`); return; }
      if (password !== confirmPassword) { setError('Passwords do not match.'); return; }
    } else if (!password) { setError('Enter your password.'); return; }
    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const res = await onSignIn(email, password);
        if (!res.ok) { setError(res.error); return; }
        setPassword(''); onClose(); return;
      }
      const res = await onSignUp({ name, email, password, focusRole, syncGuest });
      if (!res.ok) { setError(res.error); return; }
      setPassword(''); setConfirmPassword('');
      if (res.needsConfirmation) setNotice('Check your email to confirm your account, then sign in.');
      else onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.');
    } finally { setSubmitting(false); }
  };

  const handleGoogleAuth = async () => {
    setError(''); setNotice(''); setSubmitting(true);
    try {
      const res = await onGoogleAuth(mode, mode === 'signup' && syncGuest);
      if (!res.ok) setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed. Please try again.');
    } finally { setSubmitting(false); }
  };

  const handleGitHubAuth = async () => {
    if (!onGitHubAuth) return;
    setError(''); setNotice(''); setSubmitting(true);
    try {
      const res = await onGitHubAuth(mode, mode === 'signup' && syncGuest);
      if (!res.ok) setError(res.error);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GitHub sign-in failed. Please try again.');
    } finally { setSubmitting(false); }
  };

  const inputWrap = 'relative';
  const iconCls = 'pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#89919B]';
  const inputCls = 'w-full rounded-xl border border-[#D5DAE0] bg-[#FAFBFC] py-3 pl-10 pr-10 text-sm text-[#11151B] placeholder:text-[#89919B] focus:border-[#89919B] focus:outline-none focus:ring-2 focus:ring-[#11151B]/5 dark:border-[#343B45] dark:bg-[#191D23] dark:text-[#F3F4F6] dark:placeholder:text-[#89919B] dark:focus:border-[#6B7280] dark:focus:ring-white/5';

  return (
    <div className="fixed inset-0 z-50 flex min-h-[100svh] items-center justify-center bg-black/45 p-3 backdrop-blur-md dark:bg-black/65 sm:p-6" role="dialog" aria-modal="true" aria-label={mode === 'signup' ? 'Create DevVault account' : 'Sign in to DevVault'}>
      <div className="absolute inset-0" onClick={onClose} />
      <div className="modal-pop relative z-10 grid w-full max-w-5xl overflow-hidden rounded-[28px] border border-[#D5DAE0] bg-[#F2F4F7] shadow-[0_30px_100px_-35px_rgba(0,0,0,0.45)] dark:border-[#343B45] dark:bg-[#0F1115] lg:grid-cols-[1.05fr_0.95fr]">
        <div className="relative p-6 sm:p-8 lg:p-10">
          <button type="button" onClick={onClose} className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D5DAE0] bg-white text-[#555D67] hover:text-[#11151B] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#B3BAC4] dark:hover:text-[#F3F4F6] lg:hidden" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
          <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#89919B]">{mode === 'signup' ? 'CREATE YOUR ACCOUNT' : 'WELCOME BACK'}</p>
          <h3 className="mt-4 max-w-lg font-display text-3xl font-bold tracking-[-0.04em] text-[#11151B] dark:text-[#F3F4F6] sm:text-4xl">
            {mode === 'signup' ? <>Join DEVVAULT.<br />Build What&apos;s Next.</> : <>Sign in to DEVVAULT.<br />Pick up where you left off.</>}
          </h3>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#555D67] dark:text-[#B3BAC4]">
            {mode === 'signup' ? 'Create your account to save resources, build your personal vault, and keep your learning momentum in one place.' : 'Access your saved resources, collections, and learning progress across the vault.'}
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4" noValidate>
            {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300">{error}</div>}
            {notice && <div role="status" className="rounded-xl border border-[#D5DAE0] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#555D67] dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#B3BAC4]">{notice}</div>}

            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-[#555D67] dark:text-[#B3BAC4]">Full Name</label>
                <div className={inputWrap}>
                  <User className={iconCls} />
                  <input id="auth-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex Rivera" className={inputCls} autoComplete="name" />
                  {nameValid && <Check className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#555D67]" />}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-[#555D67] dark:text-[#B3BAC4]">Email Address</label>
              <div className={inputWrap}>
                <Mail className={iconCls} />
                <input id="auth-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className={inputCls} autoComplete="email" />
              </div>
            </div>

            <div className={mode === 'signup' ? 'grid gap-4 sm:grid-cols-2' : ''}>
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <label htmlFor="auth-password" className="text-xs font-semibold text-[#555D67] dark:text-[#B3BAC4]">Password</label>
                  {mode === 'signin' && <button type="button" onClick={() => onForgotPassword(email)} className="text-xs font-medium text-[#89919B] underline-offset-2 hover:text-[#11151B] hover:underline dark:hover:text-[#F3F4F6]">Forgot password?</button>}
                </div>
                <div className={inputWrap}>
                  <Lock className={iconCls} />
                  <input id="auth-password" type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder={mode === 'signup' ? `At least ${MIN_PASSWORD_LENGTH} characters` : 'Enter your password'} className={inputCls} autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#89919B] hover:text-[#11151B] dark:hover:text-[#F3F4F6]" aria-label={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {mode === 'signup' && (
                <div>
                  <label htmlFor="auth-confirm-password" className="mb-1.5 block text-xs font-semibold text-[#555D67] dark:text-[#B3BAC4]">Confirm Password</label>
                  <div className={inputWrap}>
                    <Lock className={iconCls} />
                    <input id="auth-confirm-password" type={showConfirm ? 'text' : 'password'} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} placeholder="Confirm password" className={inputCls} autoComplete="new-password" />
                    <button type="button" onClick={() => setShowConfirm((v) => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#89919B] hover:text-[#11151B] dark:hover:text-[#F3F4F6]" aria-label={showConfirm ? 'Hide password' : 'Show password'}>
                      {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>
              )}
            </div>

            {mode === 'signup' && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="auth-focus-role" className="mb-1.5 block text-xs font-semibold text-[#555D67] dark:text-[#B3BAC4]">Focus area</label>
                  <select id="auth-focus-role" value={focusRole} onChange={(e) => setFocusRole(e.target.value)} className="w-full rounded-xl border border-[#D5DAE0] bg-[#FAFBFC] px-3.5 py-3 text-sm text-[#11151B] focus:border-[#89919B] focus:outline-none dark:border-[#343B45] dark:bg-[#191D23] dark:text-[#F3F4F6]">
                    {FOCUS_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <label className="flex items-start gap-3 rounded-xl border border-[#D5DAE0] bg-white/60 px-3.5 py-3 text-sm text-[#555D67] dark:border-[#343B45] dark:bg-[#20252D]/50 dark:text-[#B3BAC4] sm:mt-6">
                  <input type="checkbox" checked={syncGuest} onChange={(e) => setSyncGuest(e.target.checked)} className="mt-0.5 h-4 w-4 rounded border-[#D5DAE0]" />
                  <span>Sync guest bookmarks after sign-in</span>
                </label>
              </div>
            )}

            <button type="submit" disabled={submitting} className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#202831] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#11151B] disabled:cursor-wait disabled:opacity-60 dark:bg-[#E8EBEF] dark:text-[#141920] dark:hover:bg-white">
              {submitting ? 'Please wait...' : mode === 'signup' ? 'Create Account' : 'Sign In'}
              {!submitting && <ArrowRight className="h-4 w-4" />}
            </button>

            <div className="flex items-center gap-3" aria-hidden="true">
              <span className="h-px flex-1 bg-[#D5DAE0] dark:bg-[#343B45]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#89919B]">or</span>
              <span className="h-px flex-1 bg-[#D5DAE0] dark:bg-[#343B45]" />
            </div>

            <button type="button" onClick={handleGoogleAuth} disabled={submitting} className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full border border-[#D5DAE0] bg-white px-4 py-3 text-sm font-semibold text-[#11151B] transition hover:bg-[#F2F4F7] disabled:cursor-wait disabled:opacity-60 dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#F3F4F6] dark:hover:bg-[#292F38]">
              <GoogleIcon />
              <span>Continue with Google</span>
            </button>

            {onGitHubAuth && (
              <button type="button" onClick={handleGitHubAuth} disabled={submitting} className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-full border border-[#D5DAE0] bg-white px-4 py-3 text-sm font-semibold text-[#11151B] transition hover:bg-[#F2F4F7] disabled:cursor-wait disabled:opacity-60 dark:border-[#343B45] dark:bg-[#20252D] dark:text-[#F3F4F6] dark:hover:bg-[#292F38]">
                <Github className="h-5 w-5" aria-hidden="true" />
                <span>Continue with GitHub</span>
              </button>
            )}

            <p className="pt-1 text-center text-sm text-[#555D67] dark:text-[#B3BAC4]">
              {mode === 'signup' ? (
                <>Existing account? <button type="button" onClick={() => { setMode('signin'); setError(''); }} className="font-semibold text-[#11151B] underline-offset-4 hover:underline dark:text-[#F3F4F6]">Sign In</button></>
              ) : (
                <>New to DevVault? <button type="button" onClick={() => { setMode('signup'); setError(''); }} className="font-semibold text-[#11151B] underline-offset-4 hover:underline dark:text-[#F3F4F6]">Create account</button></>
              )}
            </p>
          </form>
        </div>

        <div className="relative hidden overflow-hidden border-l border-[#D5DAE0] bg-[linear-gradient(180deg,#E9EDF1_0%,#DDE3EA_100%)] dark:border-[#343B45] dark:bg-[linear-gradient(180deg,#191D23_0%,#0F1115_100%)] lg:flex lg:flex-col lg:justify-between">
          <button type="button" onClick={onClose} className="absolute right-5 top-5 z-10 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D5DAE0]/80 bg-white/80 text-[#555D67] hover:text-[#11151B] dark:border-[#343B45] dark:bg-[#20252D]/80 dark:text-[#B3BAC4] dark:hover:text-[#F3F4F6]" aria-label="Close">
            <X className="h-4 w-4" />
          </button>
          <div className="relative flex flex-1 items-center justify-center p-10">
            <div className="pointer-events-none absolute inset-0 opacity-70 [background-image:linear-gradient(rgba(17,21,27,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(17,21,27,0.05)_1px,transparent_1px)] [background-size:44px_44px] dark:[background-image:linear-gradient(rgba(243,244,246,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(243,244,246,0.05)_1px,transparent_1px)]" />
            <div className="relative mx-auto aspect-square w-full max-w-[420px]">
              <div className="absolute inset-[10%] rounded-[36px] border border-[#BFC7D1] bg-[linear-gradient(145deg,#F8FAFC_0%,#D7DDE5_45%,#BFC8D2_100%)] shadow-[0_30px_80px_rgba(17,21,27,0.18)] dark:border-[#4F5865] dark:bg-[linear-gradient(145deg,#3A414B_0%,#20252D_45%,#141920_100%)] dark:shadow-[0_30px_80px_rgba(0,0,0,0.45)]" />
              <div className="absolute inset-[18%] rounded-[28px] border border-white/70 bg-[linear-gradient(180deg,rgba(255,255,255,0.75),rgba(210,218,227,0.55))] backdrop-blur-sm dark:border-white/10 dark:bg-[linear-gradient(180deg,rgba(255,255,255,0.10),rgba(255,255,255,0.02))]" />
              <div className="absolute left-1/2 top-1/2 h-[34%] w-[34%] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-[24px] border border-[#9AA4B2] bg-[linear-gradient(145deg,#F3F4F6,#BFC8D2)] shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:border-[#6B7280] dark:bg-[linear-gradient(145deg,#6B7280,#2A2F36)]" />
              <div className="absolute left-1/2 top-1/2 h-[12%] w-[12%] -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-lg bg-[#202831] dark:bg-[#E8EBEF]" />
              <div className="absolute left-[14%] top-[18%] h-14 w-14 rounded-full bg-[radial-gradient(circle_at_30%_30%,#FFFFFF,#BFC8D2)] shadow-lg dark:bg-[radial-gradient(circle_at_30%_30%,#D1D5DB,#4B5563)]" />
              <div className="absolute bottom-[16%] right-[14%] h-10 w-10 rounded-full bg-[radial-gradient(circle_at_30%_30%,#FFFFFF,#BFC8D2)] shadow-lg dark:bg-[radial-gradient(circle_at_30%_30%,#D1D5DB,#4B5563)]" />
              <div className="absolute right-[18%] top-[20%] h-20 w-20 rotate-12 rounded-2xl border border-white/70 bg-white/35 backdrop-blur dark:border-white/10 dark:bg-white/5" />
              <div className="absolute bottom-[22%] left-[16%] h-16 w-16 -rotate-12 rounded-2xl border border-white/70 bg-white/35 backdrop-blur dark:border-white/10 dark:bg-white/5" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4 border-t border-[#D5DAE0] bg-[#F2F4F7]/80 px-8 py-5 dark:border-[#343B45] dark:bg-[#141920]/80">
            {[
              { title: 'Curated Resources', desc: 'Developer-first picks.' },
              { title: 'Personal Vault', desc: 'Save what matters.' },
              { title: 'Built for Builders', desc: 'Learn, build, ship.' },
            ].map((item) => (
              <div key={item.title}>
                <p className="text-sm font-semibold text-[#11151B] dark:text-[#F3F4F6]">{item.title}</p>
                <p className="mt-1 text-xs text-[#555D67] dark:text-[#B3BAC4]">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}





