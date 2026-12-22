import { FormEvent, useState } from 'react';
import { KeyRound, Mail, X } from 'lucide-react';
import { MIN_PASSWORD_LENGTH } from '../utils/password';

type RecoveryMode = 'request' | 'update';

interface PasswordRecoveryModalProps {
  mode: RecoveryMode;
  initialEmail: string;
  onClose: () => void;
  onRequest: (email: string) => Promise<{ ok: true } | { ok: false; error: string }>;
  onUpdate: (password: string) => Promise<{ ok: true } | { ok: false; error: string }>;
}

export function PasswordRecoveryModal({
  mode,
  initialEmail,
  onClose,
  onRequest,
  onUpdate,
}: PasswordRecoveryModalProps) {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'request') {
        const result = await onRequest(email.trim());
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setSent(true);
        return;
      }
      if (password.length < MIN_PASSWORD_LENGTH) {
        setError(`Use at least ${MIN_PASSWORD_LENGTH} characters for your new password.`);
        return;
      }
      if (password !== confirmPassword) {
        setError('The passwords do not match.');
        return;
      }
      const result = await onUpdate(password);
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onClose();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Password recovery failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const title = mode === 'request' ? 'Reset your password' : 'Choose a new password';

  return (
    <div className="fixed inset-0 z-[70] flex min-h-[100svh] items-center justify-center bg-ink-950/55 p-4 backdrop-blur-md" role="dialog" aria-modal="true" aria-label={title}>
      <button type="button" className="absolute inset-0 h-full w-full cursor-default" onClick={onClose} aria-label="Close password recovery" />
      <section className="modal-pop relative z-10 w-full max-w-md overflow-hidden rounded-[28px] border border-[#D1D5DB] dark:border-[#2A2F36] bg-[#12151A] shadow-[0_30px_100px_-35px_rgba(0,0,0,0.9)]">
        <header className="hero-mesh flex items-start justify-between gap-4 border-b border-slate-900/[0.06] px-6 py-5 dark:border-[#0F1115]/10 dark:border-white/10">
          <div>
            <h2 className="text-xl font-extrabold text-ink-950 dark:text-white">{title}</h2>
            <p className="mt-1 text-sm text-ink-600 dark:text-slate-300">
              {mode === 'request'
                ? 'Weâ€™ll email you a secure link to set a new password.'
                : 'Your recovery link is verified. Set a new password for your account.'}
            </p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-full bg-white/90 p-2 text-ink-600 shadow-sm dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#2A2F36] dark:text-[#D1D5DB]"><X className="h-4 w-4" /></button>
        </header>

        {sent ? (
          <div className="space-y-4 p-6">
            <p role="status" className="rounded-2xl border border-[#D1D5DB] bg-[#0F1115] dark:bg-[#F3F4F6] p-4 text-sm font-semibold text-[#2A2F36] dark:border-[#9CA3AF]/30 dark:bg-[#E5E7EB] dark:bg-[#2A2F36]/30 dark:text-[#2A2F36] dark:text-[#D1D5DB]">
              If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.
            </p>
            <button type="button" onClick={onClose} className="w-full rounded-full bg-[#0F1115] dark:bg-[#F3F4F6] py-3 text-sm font-bold text-white">Done</button>
          </div>
        ) : (
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4 p-6">
            {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300">{error}</p>}
            {mode === 'request' ? (
              <label className="block text-xs font-semibold text-ink-700 dark:text-slate-200">
                Email address
                <span className="relative mt-1.5 block">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                  <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm font-medium text-ink-900 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-slate-700 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6]" />
                </span>
              </label>
            ) : (
              <>
                <label className="block text-xs font-semibold text-ink-700 dark:text-slate-200">
                  New password
                  <span className="relative mt-1.5 block">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                    <input type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`} className="w-full rounded-xl border border-slate-200 bg-white py-3 pl-10 pr-3 text-sm font-medium text-ink-900 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-slate-700 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6]" />
                  </span>
                </label>
                <label className="block text-xs font-semibold text-ink-700 dark:text-slate-200">
                  Confirm new password
                  <input type="password" required minLength={MIN_PASSWORD_LENGTH} autoComplete="new-password" value={confirmPassword} onChange={(event) => setConfirmPassword(event.target.value)} placeholder="Enter it again" className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm font-medium text-ink-900 focus:border-[#9CA3AF] dark:border-[#4B5563] focus:outline-none dark:border-slate-700 dark:bg-[#E5E7EB] dark:bg-[#2A2F36] dark:text-[#0F1115] dark:text-[#F3F4F6]" />
                </label>
              </>
            )}
            <button disabled={submitting} type="submit" className="w-full rounded-full bg-[#0F1115] dark:bg-[#F3F4F6] py-3 text-sm font-bold text-white shadow-none hover:bg-[#E5E7EB] dark:bg-[#2A2F36] disabled:cursor-wait disabled:opacity-60">
              {submitting ? 'Please waitâ€¦' : mode === 'request' ? 'Send reset link' : 'Save new password'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}


