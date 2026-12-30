import { CheckCircle2, Info, X } from 'lucide-react';
import { ToastItem } from '@/types/devvault';

interface ToastStackProps {
 toasts: ToastItem[];
 onDismiss: (id: string) => void;
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
 if (toasts.length === 0) return null;

 return (
 <div
 aria-live="polite"
 className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-full max-w-xs flex-col gap-2 sm:bottom-6 sm:right-6"
 >
 {toasts.map((toast) => (
 <div
 key={toast.id}
 className="toast-in pointer-events-auto flex items-start justify-between gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 text-[var(--text)] shadow-float backdrop-blur-xl"
 >
 <div className="flex items-start gap-3">
 {toast.tone === 'info' ? (
 <Info className="mt-1 h-4 w-4 shrink-0 text-[var(--accent)]" />
 ) : (
 <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-[var(--success)]" />
 )}
 <div className="min-w-0">
 <p className="text-xs font-semibold text-[var(--text)]">{toast.title}</p>
 {toast.subtitle && (
 <p className="mt-1 text-xs text-[var(--text-muted)]">{toast.subtitle}</p>
 )}
 </div>
 </div>

 <button
 type="button"
 onClick={() => onDismiss(toast.id)}
 className="rounded-lg p-1 text-[var(--text-muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
 aria-label="Dismiss notification"
 >
 <X className="h-4 w-4" />
 </button>
 </div>
 ))}
 </div>
 );
}
