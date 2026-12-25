'use client';

import { createContext, MouseEvent, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { BookOpen, ChevronDown, FolderHeart, LayoutDashboard, LogOut, Monitor, Moon, ShieldCheck, Sun, Target } from 'lucide-react';
import { AuthModal } from '@/features/auth/AuthModal';
import { ToastStack } from '@/components/common/ToastStack';
import { checkAdminAccess } from '@/lib/backend';
import { getPhase2Session, phase2ErrorMessage } from '@/lib/phase2-data';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { loadTheme, saveTheme } from '@/utils/storage';
import { enforceLoginCooldown } from '@/utils/security';
import { isValidNewPassword, MIN_PASSWORD_LENGTH } from '@/utils/password';
import { getOAuthErrorMessage, setOAuthIntent } from '@/utils/googleAuth';
import { PublicUser, ResolvedTheme, ThemeMode, ToastItem } from '@/types/devvault';
import { Phase2Session } from '@/types/phase2';

type Phase2Tab = 'dashboard' | 'collections' | 'projects' | 'career' | 'showcase' | 'community' | 'profile' | 'none';

interface Phase2ContextValue {
  session: Phase2Session | null;
  sessionLoading: boolean;
  isAdmin: boolean;
  refreshSession: () => Promise<void>;
  notify: (title: string, subtitle?: string, tone?: ToastItem['tone']) => void;
  openAuth: (mode?: 'signin' | 'signup') => void;
}

const Phase2Context = createContext<Phase2ContextValue | null>(null);

export function usePhase2(): Phase2ContextValue {
  const value = useContext(Phase2Context);
  if (!value) throw new Error('usePhase2 must be used inside Phase2Shell');
  return value;
}

function resolveTheme(mode: ThemeMode): ResolvedTheme {
  if (mode !== 'system') return mode;
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

const NAV_ITEMS: { href: string; label: string; tab: Phase2Tab; icon: typeof LayoutDashboard }[] = [
  { href: '/dashboard', label: 'Dashboard', tab: 'dashboard', icon: LayoutDashboard },
  { href: '/collections', label: 'Collections', tab: 'collections', icon: FolderHeart },
  { href: '/projects', label: 'Projects', tab: 'projects', icon: BookOpen },
  { href: '/showcase', label: 'Showcase', tab: 'showcase', icon: BookOpen },
  { href: '/career/dsa', label: 'DSA', tab: 'career', icon: Target },
  { href: '/career/interview', label: 'Interview', tab: 'career', icon: Target },
  { href: '/career/resume', label: 'Resume', tab: 'career', icon: Target },
  { href: '/career/opportunities', label: 'Opportunities', tab: 'career', icon: Target },
  { href: '/discussions', label: 'Community', tab: 'community', icon: BookOpen },
];

type NavGroup = { label: string; items: { href: string; label: string; tab: Phase2Tab }[] };

const NAV_GROUPS: NavGroup[] = [
  { label: 'Workspace', items: [
    { href: '/dashboard', label: 'Dashboard', tab: 'dashboard' },
    { href: '/collections', label: 'Collections', tab: 'collections' },
  ]},
  { label: 'Build', items: [
    { href: '/projects', label: 'Projects', tab: 'projects' },
    { href: '/showcase', label: 'Showcase', tab: 'showcase' },
  ]},
  { label: 'Career', items: [
    { href: '/career/dsa', label: 'DSA Tracker', tab: 'career' },
    { href: '/career/interview', label: 'Interview Prep', tab: 'career' },
    { href: '/career/resume', label: 'Resume Builder', tab: 'career' },
    { href: '/career/opportunities', label: 'Opportunities', tab: 'career' },
  ]},
  { label: 'Community', items: [
    { href: '/discussions', label: 'Discussions', tab: 'community' },
    { href: '/profile', label: 'Developer Profile', tab: 'profile' },
  ]},
];

export function Phase2Shell({ active, children }: { active: Phase2Tab; children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolveTheme(loadTheme()));
  const [session, setSession] = useState<Phase2Session | null>(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const navRef = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<number | null>(null);
  const clearCloseTimer = () => { if (closeTimerRef.current) { window.clearTimeout(closeTimerRef.current); closeTimerRef.current = null; } };
  const openMenu = (label: string) => { clearCloseTimer(); setOpenGroup(label); };
  const scheduleCloseMenu = () => { clearCloseTimer(); closeTimerRef.current = window.setTimeout(() => { setOpenGroup(null); closeTimerRef.current = null; }, 280); };
  useEffect(() => () => clearCloseTimer(), []);
  const [authState, setAuthState] = useState<{ open: boolean; mode: 'signin' | 'signup' }>({
    open: false,
    mode: 'signin',
  });

  useEffect(() => {
    if (!openGroup) return;
    const onPointer = (event: globalThis.MouseEvent | PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) { clearCloseTimer(); setOpenGroup(null); }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { clearCloseTimer(); setOpenGroup(null); }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [openGroup]);

  const notify = useCallback((title: string, subtitle?: string, tone?: ToastItem['tone']) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    setToasts((current) => [...current, { id, title, subtitle, tone }]);
    window.setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 4500);
  }, []);

  const refreshSession = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      setSession(null);
      setIsAdmin(false);
      return;
    }
    try {
      const next = await getPhase2Session();
      setSession(next);
      if (next) setIsAdmin(await checkAdminAccess());
      else setIsAdmin(false);
    } catch (error) {
      console.warn('Session lookup failed:', phase2ErrorMessage(error));
      setSession(null);
      setIsAdmin(false);
    } finally {
      setSessionLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (nextSession) {
        void refreshSession();
      } else {
        setSession(null);
        setIsAdmin(false);
        setSessionLoading(false);
      }
    });
    return () => data.subscription.unsubscribe();
  }, [refreshSession]);

  useEffect(() => {
    const apply = () => {
      const next = resolveTheme(theme);
      setResolvedTheme(next);
      const root = document.documentElement;
      root.classList.toggle('dark', next === 'dark');
      root.dataset.theme = next;
      root.style.colorScheme = next;
      saveTheme(theme);
    };
    apply();
    if (theme !== 'system') return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  const openAuth = useCallback((mode: 'signin' | 'signup' = 'signin') => {
    setAuthState({ open: true, mode });
  }, []);

  const handleSignIn = useCallback(async (email: string, password: string) => {
    if (!supabase || !isSupabaseConfigured) {
      return { ok: false as const, error: 'Supabase is not configured.' };
    }
    const cooldown = enforceLoginCooldown();
    if (cooldown) return { ok: false as const, error: `Please wait ${cooldown} seconds before trying again.` };
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (error) return { ok: false as const, error: error.message };
    await refreshSession();
    notify('Welcome back', 'Your personal vault is ready.');
    return { ok: true as const };
  }, [notify, refreshSession]);

  const handleSignUp = useCallback(async (params: {
    name: string;
    email: string;
    password: string;
    focusRole: string;
    syncGuest: boolean;
  }) => {
    if (!supabase || !isSupabaseConfigured) {
      return { ok: false as const, error: 'Supabase is not configured.' };
    }
    if (!isValidNewPassword(params.password)) {
      return { ok: false as const, error: `Use at least ${MIN_PASSWORD_LENGTH} characters for your password.` };
    }
    const { data, error } = await supabase.auth.signUp({
      email: params.email.trim(),
      password: params.password,
      options: {
        data: { name: params.name.trim(), focus_role: params.focusRole },
        emailRedirectTo: window.location.origin,
      },
    });
    if (error) return { ok: false as const, error: error.message };
    if (!data.session) return { ok: true as const, needsConfirmation: true };
    await refreshSession();
    notify('Account created', 'Your personal workspace is ready.');
    return { ok: true as const };
  }, [notify, refreshSession]);

  const handleOAuth = useCallback(async (mode: 'signin' | 'signup', syncGuest: boolean) => {
    void syncGuest;
    if (!supabase || !isSupabaseConfigured) {
      return { ok: false as const, error: 'Supabase is not configured.' };
    }
    const cooldown = enforceLoginCooldown();
    if (cooldown) return { ok: false as const, error: `Please wait ${cooldown} seconds before trying again.` };
    setOAuthIntent(mode);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin, queryParams: { prompt: 'select_account' } },
    });
    if (error) return { ok: false as const, error: getOAuthErrorMessage(error) };
    return { ok: true as const };
  }, []);

  const handleSignOut = useCallback(async () => {
    if (supabase) await supabase.auth.signOut();
    setSession(null);
    setIsAdmin(false);
    notify('Signed out', 'You can sign in again anytime.', 'info');
  }, [notify]);

  const contextValue = useMemo<Phase2ContextValue>(
    () => ({ session, sessionLoading, isAdmin, refreshSession, notify, openAuth }),
    [session, sessionLoading, isAdmin, refreshSession, notify, openAuth]
  );

  const ThemeIcon = theme === 'system' ? Monitor : resolvedTheme === 'dark' ? Moon : Sun;
  const themeLabel = theme === 'system' ? 'System' : resolvedTheme === 'dark' ? 'Dark' : 'Light';
  const linkClass = 'text-[13px] font-medium transition-colors whitespace-nowrap';

  return (
    <Phase2Context.Provider value={contextValue}>
      <div className="flex min-h-screen flex-col bg-[#F3F4F6] text-[#0F1115] dark:bg-[#0F1115] dark:text-[#F3F4F6]">
        <header className="sticky top-0 z-50 border-b border-[#D1D5DB]/70 bg-[#F3F4F6]/88 backdrop-blur-xl dark:border-[#2A2F36]/90 dark:bg-[#0F1115]/82">
          <div className="mx-auto grid max-w-7xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-4 py-2 sm:px-5 lg:px-6">
            <Link href="/" className="group flex min-w-0 shrink-0 items-center gap-2 text-[#0F1115] dark:text-[#F3F4F6]" aria-label="DevVault home">
              <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D1D5DB] bg-white text-[#0F1115] shadow-sm dark:border-[#4B5563] dark:bg-[#171A1F] dark:text-[#F3F4F6]">
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.8">
                  <path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2L12 3Z" />
                  <path d="M12 21v-9" />
                  <path d="m19.5 7.2-7.5 4.8-7.5-4.8" />
                </svg>
              </span>
              <span className="hidden font-display text-[0.95rem] font-semibold tracking-[0.08em] sm:inline">DEVVAULT</span>
            </Link>

            <nav ref={navRef} className="hidden min-w-0 flex-1 items-center justify-center gap-1.5 lg:flex xl:gap-2" aria-label="Primary">
              <Link href="/#top" className={`${linkClass} shrink-0 rounded-md px-1.5 py-1.5 text-[#4B5563] hover:text-[#0F1115] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]`}>
                Explore
              </Link>
              {NAV_GROUPS.map((group) => {
                const isActiveGroup = group.items.some((item) => item.tab === active);
                return (
                  <div key={group.label} className="relative shrink-0" onMouseEnter={() => openMenu(group.label)} onMouseLeave={scheduleCloseMenu}>
                    <button
                      type="button"
                      onClick={() => { clearCloseTimer(); setOpenGroup((v) => (v === group.label ? null : group.label)); }}
                      className={`${linkClass} inline-flex items-center gap-0.5 rounded-md px-1.5 py-1.5 ${isActiveGroup ? 'text-[#0F1115] dark:text-[#F3F4F6]' : 'text-[#4B5563] hover:text-[#0F1115] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]'}`}
                      aria-haspopup="menu"
                      aria-expanded={openGroup === group.label}
                    >
                      {group.label}
                      <ChevronDown className={`h-3.5 w-3.5 transition ${openGroup === group.label ? 'rotate-180' : ''}`} />
                    </button>
                    {openGroup === group.label && (
                      <div className="absolute left-1/2 top-full z-50 w-56 -translate-x-1/2 pt-2" onMouseEnter={() => openMenu(group.label)} onMouseLeave={scheduleCloseMenu}>
                        <div className="rounded-2xl border border-[#D1D5DB] bg-white p-2 shadow-lg dark:border-[#343B45] dark:bg-[#171A1F]" role="menu" aria-label={group.label}>
                        {group.items.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            role="menuitem"
                            onClick={() => { clearCloseTimer(); setOpenGroup(null); }}
                            aria-current={active === item.tab ? 'page' : undefined}
                            className={`block rounded-xl px-3 py-2 text-sm transition hover:bg-[#F3F4F6] dark:hover:bg-[#20252D] ${active === item.tab ? 'font-semibold text-[#0F1115] dark:text-[#F3F4F6]' : 'text-[#2A2F36] dark:text-[#D1D5DB]'}`}
                          >
                            {item.label}
                          </Link>
                        ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            <div className="flex min-w-0 shrink-0 items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={(e: MouseEvent<HTMLButtonElement>) => {
                  e.preventDefault();
                  const order: ThemeMode[] = ['light', 'dark', 'system'];
                  setTheme(order[(order.indexOf(theme) + 1) % order.length]);
                }}
                className="theme-control inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium transition"
                aria-label={`Theme: ${themeLabel}. Click to switch.`}
                title={`Theme: ${themeLabel}`}
              >
                <ThemeIcon className="h-4 w-4" />
                <span className="hidden xl:inline">{themeLabel}</span>
              </button>
              {isAdmin && (
                <Link
                  href="/#admin"
                  className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-2.5 text-[13px] font-medium text-[#0F1115] transition hover:bg-[#F3F4F6] dark:border-[#4B5563] dark:bg-[#171A1F] dark:text-[#F3F4F6] dark:hover:bg-[#2A2F36]"
                  aria-label="Admin"
                  title="Admin"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span className="hidden 2xl:inline">Admin</span>
                </Link>
              )}
              {session ? (
                <div className="flex min-w-0 items-center gap-2">
                  <span className="hidden items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white py-1 pl-1 pr-1 text-[13px] text-[#0F1115] lg:inline-flex xl:pr-2.5 dark:border-[#2A2F36] dark:bg-[#171A1F] dark:text-[#F3F4F6]">
                    {session.user.avatarUrl ? (
                      <img src={session.user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-7 w-7 rounded-full object-cover" />
                    ) : (
                      <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white ${session.user.avatarColor}`}>
                        {session.user.name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('')}
                      </span>
                    )}
                    <span className="hidden max-w-[100px] truncate font-medium xl:inline">{session.user.name.split(' ')[0]}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D1D5DB] bg-white text-[#4B5563] transition hover:border-[#9CA3AF] hover:text-[#0F1115] dark:border-[#2A2F36] dark:bg-transparent dark:text-[#D1D5DB] dark:hover:text-[#F3F4F6]"
                    aria-label="Sign out"
                    title="Sign out"
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openAuth('signin')}
                    className="hidden h-9 shrink-0 items-center rounded-full px-2.5 text-[13px] font-medium text-[#4B5563] transition hover:text-[#0F1115] md:inline-flex dark:text-[#D1D5DB] dark:hover:text-[#F3F4F6]"
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() => openAuth('signup')}
                    className="inline-flex h-9 shrink-0 items-center rounded-full bg-[#0F1115] px-3.5 text-[13px] font-semibold text-[#F3F4F6] transition hover:bg-[#2A2F36] dark:bg-[#F3F4F6] dark:text-[#0F1115] dark:hover:bg-white"
                  >
                    <span className="sm:hidden">Sign in</span>
                    <span className="hidden sm:inline">Sign up</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          <nav className="flex items-center gap-1 overflow-x-auto border-t border-[#D1D5DB]/70 px-4 py-2 lg:hidden dark:border-[#2A2F36]/90" aria-label="Workspace navigation">
            {NAV_ITEMS.map(({ href, label, tab }) => (
              <Link
                key={href}
                href={href}
                aria-current={active === tab ? 'page' : undefined}
                className={`whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold transition ${
                  active === tab
                    ? 'bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]'
                    : 'text-[#4B5563] hover:bg-white dark:text-[#9CA3AF] dark:hover:bg-white/[0.04]'
                }`}
              >
                {label}
              </Link>
            ))}
            <Link href="/#top" className="whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold text-[#4B5563] hover:bg-white dark:text-[#9CA3AF] dark:hover:bg-white/[0.04]">
              Explore
            </Link>
          </nav>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          {children}
        </main>

        <footer className="border-t border-[#D5DAE0] px-4 py-6 text-center text-xs text-[#4B5563] dark:border-[#2A2F36] dark:text-[#9CA3AF]">
          DEVVAULT Ã‚Â· Personal workspace powered by your authenticated vault
        </footer>

        <ToastStack
          toasts={toasts}
          onDismiss={(id) => setToasts((current) => current.filter((item) => item.id !== id))}
        />

        <AuthModal
          isOpen={authState.open}
          initialMode={authState.mode}
          onClose={() => setAuthState((current) => ({ ...current, open: false }))}
          onSignIn={handleSignIn}
          onSignUp={handleSignUp}
          onGoogleAuth={handleOAuth}
          onForgotPassword={() => {
            setAuthState((current) => ({ ...current, open: false }));
            window.location.href = '/?recover=1';
          }}
        />
      </div>
    </Phase2Context.Provider>
  );
}

export function userDisplayName(user: PublicUser | null): string {
  return user?.name.split(' ')[0] || 'Developer';
}
