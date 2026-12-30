import { FormEvent, useState } from 'react';
import { KeyRound, Mail, X } from 'lucide-react';
import { MIN_PASSWORD_LENGTH } from '@/utils/password';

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
    <div
      className="fixed inset-0 z-[70] flex min-h-[100svh] items-center justify-center bg-[var(--overlay)] p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        className="absolute inset-0 h-full w-full cursor-default"
        onClick={onClose}
        aria-label="Close password recovery"
      />
      <section className="modal-pop relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-float">
        <header className="flex items-start justify-between gap-4 border-b border-[var(--border)] bg-[var(--bg-secondary)] px-6 py-5">
          <div>
            <h2 className="font-display text-lg font-bold text-[var(--text)]">{title}</h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {mode === 'request'
                ? 'We will email you a secure link to set a new password.'
                : 'Your recovery link is verified. Set a new password for your account.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-1.5 text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        {sent ? (
          <div className="space-y-4 p-6">
            <p
              role="status"
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4 text-sm font-medium text-[var(--text-secondary)]"
            >
              If an account exists for that email, a password reset link has been sent. Check your inbox and spam folder.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="h-10 w-full rounded-xl bg-[var(--primary)] text-sm font-semibold text-[var(--primary-fg)]"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4 p-6">
            {error && (
              <p
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-300"
              >
                {error}
              </p>
            )}
            {mode === 'request' ? (
              <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                Email address
                <span className="relative mt-1.5 block">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@example.com"
                    className="input-shell pl-10"
                  />
                </span>
              </label>
            ) : (
              <>
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  New password
                  <span className="relative mt-1.5 block">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      type="password"
                      required
                      minLength={MIN_PASSWORD_LENGTH}
                      autoComplete="new-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
                      className="input-shell pl-10"
                    />
                  </span>
                </label>
                <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                  Confirm new password
                  <input
                    type="password"
                    required
                    minLength={MIN_PASSWORD_LENGTH}
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    placeholder="Enter it again"
                    className="input-shell mt-1.5"
                  />
                </label>
              </>
            )}
            <button
              disabled={submitting}
              type="submit"
              className="tactile-btn h-11 w-full rounded-xl bg-[var(--primary)] text-sm font-semibold text-[var(--primary-fg)] transition hover:opacity-90 disabled:opacity-60"
            >
              {submitting ? 'Please wait…' : mode === 'request' ? 'Send reset link' : 'Save new password'}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
