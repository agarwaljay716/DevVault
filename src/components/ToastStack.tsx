import { CheckCircle2, Info, X } from 'lucide-react';
import { ToastItem } from '../types/devvault';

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
          className="toast-in pointer-events-auto flex items-start justify-between gap-3 rounded-2xl border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F]/96 p-3.5 shadow-[0_20px_60px_-24px_rgba(0,0,0,0.8)] backdrop-blur-xl"
        >
          <div className="flex items-start gap-2.5">
            {toast.tone === 'info' ? (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2A2F36]" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#2A2F36]" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-ink-950 dark:text-white">
                {toast.title}
              </p>
              {toast.subtitle && (
                <p className="mt-0.5 text-[11px] font-medium text-ink-500 dark:text-slate-300">
                  {toast.subtitle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="rounded-full p-1 text-ink-400 hover:bg-slate-100 hover:text-ink-900 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

