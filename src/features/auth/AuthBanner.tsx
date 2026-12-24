import { LogIn, LogOut, ShieldCheck, UserPlus } from 'lucide-react';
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
    <section aria-label="Account and progress sync" className="px-4 py-3 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {!user ? (
          <div className="spatial-panel rounded-[28px] p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#202831] text-[#F3F4F6] ring-1 ring-[#4B5563]/20 dark:bg-[#E8EBEF] dark:text-[#141920] sm:flex">
                  <ShieldCheck className="h-6 w-6" />
                </span>
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115] px-3 py-0.5 text-xs font-bold text-[#2A2F36] dark:bg-[#F3F4F6]/20 dark:text-[#2A2F36] dark:text-[#D1D5DB]">
                    Personal Account Sync
                  </span>
                  <h2 className="mt-2 text-balance text-lg font-extrabold tracking-tight text-ink-950 dark:text-white sm:text-xl">
                    Save your bookmarks and roadmap progress
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm font-medium leading-relaxed text-ink-600 dark:text-slate-300">
                    Create a free DevVault profile to keep your saved resources, custom links,
                    and completed roadmap milestones together.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-3 sm:min-w-[230px] sm:shrink-0">
                <SkillLevelPicker value={skillLevel} onChange={onSkillLevelChange} />
                <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenAuth('signin')}
                  className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-900/10 bg-white/90 px-4 py-2.5 text-sm font-semibold text-ink-900 shadow-sm hover:border-[#9CA3AF] dark:border-[#4B5563]/40 hover:text-[#2A2F36] dark:border-white/15 dark:bg-slate-800/80 dark:text-white"
                >
                  <LogIn className="h-4 w-4" />
                  <span>Sign In</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0F1115] dark:bg-[#F3F4F6] px-5 py-2.5 text-sm font-semibold text-white shadow-none hover:bg-[#E5E7EB] dark:bg-[#2A2F36]"
                >
                  <UserPlus className="h-4 w-4" />
                  <span>Create Free Account</span>
                </button>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="spatial-panel flex flex-col justify-between gap-4 rounded-[28px] p-5 sm:flex-row sm:items-center sm:px-7">
            <div className="flex items-center gap-3.5">
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-11 w-11 shrink-0 rounded-2xl object-cover shadow-sm"
                />
              ) : (
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold text-white shadow-sm ${user.avatarColor}`}
                >
                  {getInitials(user.name)}
                </span>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="truncate text-base font-extrabold text-ink-950 dark:text-white">
                    {user.name}
                  </p>
                  <span className="rounded-full bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115] px-2.5 py-0.5 text-xs font-bold text-[#2A2F36] dark:bg-[#F3F4F6]/20 dark:text-[#2A2F36] dark:text-[#D1D5DB]">
                    {user.focusRole}
                  </span>
                </div>
                <p className="truncate text-xs font-medium text-ink-600 tabular-nums dark:text-slate-300">
                  {user.email} • {savedCount} saved • {completedStagesCount} roadmap stages done
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3">
              <SkillLevelPicker value={skillLevel} onChange={onSkillLevelChange} />
              {user.googleLinked && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115] px-3 py-1.5 text-xs font-semibold text-[#2A2F36] ring-1 ring-[#D1D5DB] dark:bg-[#E5E7EB] dark:bg-[#2A2F36]/40 dark:text-[#2A2F36] dark:text-[#D1D5DB] dark:ring-[#9CA3AF]/30">
                  <GoogleIcon className="h-3.5 w-3.5" />
                  Google connected
                </span>
              )}
              <button
                type="button"
                onClick={onSignOut}
                className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-900/10 bg-white/90 px-4 py-2 text-xs font-semibold text-ink-700 shadow-sm hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-white/15 dark:bg-slate-800/80 dark:text-slate-200 dark:hover:bg-rose-950/50 dark:hover:text-rose-300"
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

