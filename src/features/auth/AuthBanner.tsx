import Link from 'next/link';
import { LayoutDashboard, LogIn, LogOut, ShieldCheck, UserPlus } from 'lucide-react';
import { PublicUser } from '@/types/devvault';
import { GoogleIcon } from '@/features/auth/GoogleIcon';
import { SkillLevelPicker } from '@/features/auth/SkillLevelPicker';

interface AuthBannerProps {
  user: PublicUser | null;
  savedCount: number;
  completedStagesCount: number;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onSignOut: () => void;
  skillLevel: PublicUser['skillLevel'];
  onSkillLevelChange: (level: PublicUser['skillLevel']) => void;
}

function getInitials(name: string): string {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export function AuthBanner({
  user,
  savedCount,
  completedStagesCount,
  onOpenAuth,
  onSignOut,
  skillLevel,
  onSkillLevelChange,
}: AuthBannerProps) {
  return (
    <section aria-label="Account and progress sync" className="px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {!user ? (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card sm:p-7">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)] sm:flex">
                  <ShieldCheck className="h-5 w-5" />
                </span>
                <div>
                  <span className="inline-flex items-center rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--accent)]">
                    Personal Account Sync
                  </span>
                  <h2 className="mt-2 text-balance font-display text-lg font-bold tracking-tight text-[var(--text)] sm:text-xl">
                    Save your bookmarks and roadmap progress
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[var(--text-muted)]">
                    Create a free DevVault profile to sync saved resources, book reading status, and completed roadmap stages across devices.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:min-w-[240px] sm:shrink-0">
                <SkillLevelPicker value={skillLevel} onChange={onSkillLevelChange} />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signin')}
                    className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
                  >
                    <LogIn className="h-3.5 w-3.5" />
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenAuth('signup')}
                    className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--primary)] px-4 py-2 text-xs font-semibold text-[var(--primary-fg)] hover:opacity-90"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    <span>Create Free Account</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card sm:flex-row sm:items-center sm:px-6">
            <div className="flex items-center gap-3.5">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white ${user.avatarColor}`}
                >
                  {getInitials(user.name)}
                </span>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-base font-bold text-[var(--text)]">{user.name}</p>
                  <span className="rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--text-secondary)]">
                    {user.focusRole}
                  </span>
                </div>
                <p className="truncate text-xs font-medium tabular-nums text-[var(--text-muted)]">
                  {user.email} · {savedCount} saved · {completedStagesCount} roadmap stages done
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <SkillLevelPicker value={skillLevel} onChange={onSkillLevelChange} />
              {user.googleLinked && (
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-secondary)]">
                  <GoogleIcon className="h-3.5 w-3.5" />
                  Google
                </span>
              )}
              <Link
                href="/dashboard"
                className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-[var(--primary)] px-3.5 py-2 text-xs font-semibold text-[var(--primary-fg)] hover:opacity-90"
              >
                <LayoutDashboard className="h-3.5 w-3.5" />
                <span>Dashboard</span>
              </Link>
              <button
                type="button"
                onClick={onSignOut}
                className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--text-secondary)] hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/40 dark:hover:text-rose-300"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
