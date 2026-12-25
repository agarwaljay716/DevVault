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
          className="toast-in pointer-events-auto flex items-start justify-between gap-3 rounded-2xl border border-[#DDDDDD] bg-[#FFFFFF] p-3.5 text-[#000000] shadow-[0_20px_60px_-24px_rgba(0,0,0,0.45)] backdrop-blur-xl dark:border-[#333333] dark:bg-[#181818] dark:text-[#FFFFFF]"
        >
          <div className="flex items-start gap-2.5">
            {toast.tone === 'info' ? (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#333333] dark:text-[#D0D0D0]" />
            ) : (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#333333] dark:text-[#D0D0D0]" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#000000] dark:text-[#FFFFFF]">
                {toast.title}
              </p>
              {toast.subtitle && (
                <p className="mt-0.5 text-[11px] font-medium text-[#555555] dark:text-[#A0A0A0]">
                  {toast.subtitle}
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="rounded-full p-1 text-[#555555] hover:bg-[#F0F0F0] hover:text-[#000000] dark:text-[#A0A0A0] dark:hover:bg-[#222222] dark:hover:text-[#FFFFFF]"
            aria-label="Dismiss notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}

