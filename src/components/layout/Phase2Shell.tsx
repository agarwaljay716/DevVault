'use client';

import { createContext, MouseEvent, ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
 ArrowRight,
 Binary,
 Briefcase,
 ChevronDown,
 FileText,
 FolderHeart,
 FolderKanban,
 Globe2,
 LayoutDashboard,
 LogOut,
 MessageSquareText,
 MessagesSquare,
 Monitor,
 Moon,
 Rocket,
 Search,
 ShieldCheck,
 Sparkles,
 Sun,
 UserCircle2,
 Vault,
 X,
} from 'lucide-react';
import { AuthModal } from '@/features/auth/AuthModal';
import { useModalA11y } from '@/hooks/useModalA11y';
import { ToastStack } from '@/components/common/ToastStack';
import { AmbientBackdrop } from '@/components/layout/AmbientBackdrop';
import type { VaultAtmosphere } from '@/components/layout/VaultUniverse';
import { ScrollProgress } from '@/components/common/ScrollProgress';
import { EASE_OUT } from '@/lib/motion';
import { UserAvatar } from '@/components/common/UserAvatar';
import { checkAdminAccess } from '@/lib/backend';
import { getPhase2Session, phase2ErrorMessage } from '@/lib/phase2-data';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import { loadTheme, saveTheme } from '@/utils/storage';
import { enforceLoginCooldown } from '@/utils/security';
import { isValidNewPassword, MIN_PASSWORD_LENGTH } from '@/utils/password';
import { getOAuthErrorMessage, setOAuthIntent } from '@/utils/googleAuth';
import { PublicUser, ResolvedTheme, ThemeMode, ToastItem } from '@/types/devvault';
import { Phase2Session } from '@/types/phase2';

/** Section-specific atmosphere for the animated backdrop. */
const TAB_ATMOSPHERE: Record<Phase2Tab, VaultAtmosphere> = {
  dashboard: 'dashboard',
  collections: 'courses',
  projects: 'projects',
  career: 'explore',
  'career-dsa': 'dsa',
  'career-interview': 'courses',
  'career-resume': 'explore',
  'career-opportunities': 'explore',
  showcase: 'projects',
  community: 'explore',
  profile: 'explore',
  none: 'home',
};

type Phase2Tab =
 | 'dashboard'
 | 'collections'
 | 'projects'
 | 'career'
 | 'career-dsa'
 | 'career-interview'
 | 'career-resume'
 | 'career-opportunities'
 | 'showcase'
 | 'community'
 | 'profile'
 | 'none';

interface Phase2ContextValue {
 session: Phase2Session | null;
 sessionLoading: boolean;
 isAdmin: boolean;
 refreshSession: () => Promise<void>;
 notify: (title: string, subtitle?: string, tone?: ToastItem['tone']) => void;
 openAuth: (mode?: 'signin' | 'signup') => void;
 signOut: () => Promise<void>;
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

const NAV_ITEMS: { href: string; label: string; tab: Phase2Tab }[] = [
 { href: '/#explorer', label: 'Explore', tab: 'none' },
 { href: '/#books', label: 'Books', tab: 'none' },
 { href: '/#roadmaps', label: 'Roadmaps', tab: 'none' },
 { href: '/dashboard', label: 'Dashboard', tab: 'dashboard' },
 { href: '/projects', label: 'Projects', tab: 'projects' },
 { href: '/career/dsa', label: 'Career', tab: 'career-dsa' },
 { href: '/discussions', label: 'Community', tab: 'community' },
];

type NavGroup = {
 label: string;
 items: { href: string; label: string; tab: Phase2Tab; icon: typeof LayoutDashboard }[];
};

function isTabActive(active: Phase2Tab, tab: Phase2Tab): boolean {
 if (active === tab) return true;
 if (tab === 'career' || tab.startsWith('career-')) {
 return active === 'career' || active.startsWith('career-');
 }
 return false;
}

const NAV_GROUPS: NavGroup[] = [
 { label: 'Pages', items: [
   { href: '/dashboard', label: 'Dashboard', tab: 'dashboard', icon: LayoutDashboard },
   { href: '/collections', label: 'Collections', tab: 'collections', icon: FolderHeart },
   { href: '/projects', label: 'Projects', tab: 'projects', icon: FolderKanban },
   { href: '/showcase', label: 'Showcase', tab: 'showcase', icon: Rocket },
 ] },
 { label: 'Career', items: [
   { href: '/career/dsa', label: 'DSA Tracker', tab: 'career-dsa', icon: Binary },
   { href: '/career/interview', label: 'Interview Prep', tab: 'career-interview', icon: MessageSquareText },
   { href: '/career/resume', label: 'Resume Builder', tab: 'career-resume', icon: FileText },
   { href: '/career/opportunities', label: 'Opportunities', tab: 'career-opportunities', icon: Briefcase },
 ] },
 { label: 'Community', items: [
   { href: '/discussions', label: 'Discussions', tab: 'community', icon: MessagesSquare },
   { href: '/profile', label: 'Developer Profile', tab: 'profile', icon: UserCircle2 },
   { href: '/', label: 'Resource Library', tab: 'none', icon: Globe2 },
 ] },
];

const QUICK_ROUTES = [
 { href: '/', title: 'Home & Catalog', desc: 'Explore resources, books & interactive roadmaps' },
 { href: '/dashboard', title: 'Personal Dashboard', desc: 'Your saved progress, collections & views' },
 { href: '/collections', title: 'Collections', desc: 'Organize saved resources & books' },
 { href: '/projects', title: 'Project Hub', desc: 'Blueprints & implementation steps' },
 { href: '/showcase', title: 'Project Showcase', desc: 'Community builds & repositories' },
 { href: '/career/dsa', title: 'DSA Tracker', desc: 'Track core algorithms & data structures' },
 { href: '/career/interview', title: 'Interview Prep', desc: 'Practice original developer questions' },
 { href: '/career/resume', title: 'Resume Builder', desc: 'Private resume editor & PDF export' },
 { href: '/career/opportunities', title: 'Opportunities', desc: 'Verified internships & programs' },
 { href: '/discussions', title: 'Discussions', desc: 'Ask questions and share insights' },
 { href: '/profile', title: 'Developer Profile', desc: 'Manage your public developer identity' },
];

export function Phase2Shell({ active, children }: { active: Phase2Tab; children: ReactNode }) {
 const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
 const [resolvedTheme, setResolvedTheme] = useState<ResolvedTheme>(() => resolveTheme(loadTheme()));
 const [session, setSession] = useState<Phase2Session | null>(null);
 const [sessionLoading, setSessionLoading] = useState(true);
 const [isAdmin, setIsAdmin] = useState(false);
 const [toasts, setToasts] = useState<ToastItem[]>([]);
 const [openGroup, setOpenGroup] = useState<string | null>(null);
 const [profileOpen, setProfileOpen] = useState(false);
 const [quickJumpOpen, setQuickJumpOpen] = useState(false);
 const [quickQuery, setQuickQuery] = useState('');
 const quickJumpRef = useModalA11y<HTMLDivElement>(quickJumpOpen, () => setQuickJumpOpen(false));
 const navRef = useRef<HTMLDivElement>(null);
 const profileRef = useRef<HTMLDivElement>(null);
 const closeTimerRef = useRef<number | null>(null);

 const clearCloseTimer = () => {
 if (closeTimerRef.current) {
 window.clearTimeout(closeTimerRef.current);
 closeTimerRef.current = null;
 }
 };
 const openMenu = (label: string) => {
 clearCloseTimer();
 setOpenGroup(label);
 };
 const scheduleCloseMenu = () => {
 clearCloseTimer();
 closeTimerRef.current = window.setTimeout(() => {
 setOpenGroup(null);
 closeTimerRef.current = null;
 }, 240);
 };
 useEffect(() => () => clearCloseTimer(), []);

 const [authState, setAuthState] = useState<{ open: boolean; mode: 'signin' | 'signup' }>({
 open: false,
 mode: 'signin',
 });

 useEffect(() => {
 const onKey = (event: KeyboardEvent) => {
 if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
 event.preventDefault();
 setQuickJumpOpen((v) => !v);
 } else if (event.key === 'Escape') {
 clearCloseTimer();
 setOpenGroup(null);
 setProfileOpen(false);
 setQuickJumpOpen(false);
 }
 };
 window.addEventListener('keydown', onKey);
 return () => window.removeEventListener('keydown', onKey);
 }, []);

 useEffect(() => {
 if (!openGroup && !profileOpen) return;
 const onPointer = (event: globalThis.MouseEvent | PointerEvent) => {
 if (openGroup && !navRef.current?.contains(event.target as Node)) {
 clearCloseTimer();
 setOpenGroup(null);
 }
 if (profileOpen && !profileRef.current?.contains(event.target as Node)) {
 setProfileOpen(false);
 }
 };
 document.addEventListener('pointerdown', onPointer);
 return () => document.removeEventListener('pointerdown', onPointer);
 }, [openGroup, profileOpen]);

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

 const handleSignIn = useCallback(
 async (email: string, password: string) => {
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
 },
 [notify, refreshSession]
 );

 const handleSignUp = useCallback(
 async (params: {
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
 },
 [notify, refreshSession]
 );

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
 () => ({ session, sessionLoading, isAdmin, refreshSession, notify, openAuth, signOut: handleSignOut }),
 [session, sessionLoading, isAdmin, refreshSession, notify, openAuth, handleSignOut]
 );

 const ThemeIcon = theme === 'system' ? Monitor : resolvedTheme === 'dark' ? Moon : Sun;
 const themeLabel = theme === 'system' ? 'System' : resolvedTheme === 'dark' ? 'Dark' : 'Light';
 const filteredRoutes = useMemo(() => {
 const q = quickQuery.trim().toLowerCase();
 if (!q) return QUICK_ROUTES;
 return QUICK_ROUTES.filter(
 (r) => r.title.toLowerCase().includes(q) || r.desc.toLowerCase().includes(q)
 );
 }, [quickQuery]);

 return (
 <Phase2Context.Provider value={contextValue}>
 <div className={`relative isolate flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)] ${active === 'dashboard' ? 'phase2-dashboard-shell' : 'phase2-product-shell'}`}>
 <AmbientBackdrop variant={TAB_ATMOSPHERE[active]} />
 <ScrollProgress />
 {active !== 'dashboard' && (
 <aside className="phase2-universal-sidebar" aria-label="DevVault workspace navigation">
 <Link href="/" className="phase2-universal-brand" aria-label="DevVault home">
 <span><Vault className="h-4 w-4" strokeWidth={1.75} /></span>
 <strong>DevVault</strong>
 </Link>
 <div className="phase2-universal-workspace">
 <Sparkles className="h-4 w-4 text-[var(--accent)]" />
 <span><small>Workspace</small><b>Developer Hub</b></span>
 <ChevronDown className="h-4 w-4" />
 </div>
 {NAV_GROUPS.map((group, groupIndex) => (
 <div key={group.label} className="phase2-universal-group">
 <p>{group.label}</p>
 <nav className="space-y-1" aria-label={`${group.label} navigation`}>
 {group.items.map((item, itemIndex) => {
 const activeItem = isTabActive(active, item.tab);
 const Icon = item.icon;
 return (
 <motion.div
 key={`${group.label}-${item.label}`}
 initial={{ opacity: 0, x: -10 }}
 animate={{ opacity: 1, x: 0 }}
 transition={{ duration: 0.32, delay: 0.035 * (groupIndex * 2 + itemIndex), ease: EASE_OUT }}
 >
 <Link
 href={item.href}
 className={`relative ${activeItem ? 'active' : ''}`}
 aria-current={activeItem ? 'page' : undefined}
 >
 {activeItem && (
 <motion.span
 layoutId="dv-sidebar-active"
 className="dv-side-active absolute inset-0 rounded-xl"
 transition={{ type: 'spring', stiffness: 420, damping: 36 }}
 />
 )}
 <Icon className="relative z-10 h-4 w-4" strokeWidth={1.75} />
 <span className="relative z-10">{item.label}</span>
 </Link>
 </motion.div>
 );
 })}
 </nav>
 </div>
 ))}
 <div className="phase2-universal-spacer" />
 <div className="phase2-universal-tip">
 <p>Jump to any page instantly with the command palette.</p>
 <button type="button" onClick={() => setQuickJumpOpen(true)}>
 <Sparkles className="h-3.5 w-3.5" />
 Quick jump
 <kbd className="ml-auto text-[10px] font-medium opacity-75">Ctrl K</kbd>
 </button>
 </div>
 <Link href="/profile" className="phase2-universal-profile">
 {session ? <UserAvatar name={session.user.name} avatarUrl={session.user.avatarUrl} id={session.user.id} email={session.user.email} size={30} /> : <span className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-full bg-[var(--surface-2)] text-xs font-semibold">DV</span>}
 <b>{session?.user.name ?? 'User'}</b>
 <ChevronDown className="h-4 w-4" />
 </Link>
 </aside>
 )}
 <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/88 backdrop-blur-xl shadow-[inset_0_1px_0_var(--dv-metal-edge),0_8px_30px_-24px_var(--dv-metal-rim)]">
 <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
 <div className="flex min-w-0 items-center gap-6">
 <Link href="/" className="group flex shrink-0 items-center gap-3 text-[var(--text)]" aria-label="DevVault home">
 <span className="dv-gradient-mark flex h-8 w-8 shrink-0 items-center justify-center rounded-lg shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_18px_-8px_rgba(52,211,153,0.8)] transition duration-300 group-hover:-rotate-6 group-hover:scale-110">
 <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.75">
 <path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2L12 3Z" />
 <path d="M12 21v-9" />
 <path d="m19.5 7.2-7.5 4.8-7.5-4.8" />
 </svg>
 </span>
 <span className="font-display text-sm font-semibold dv-gradient-text">DevVault</span>
 </Link>

 <nav ref={navRef} className="hidden items-center gap-1 2xl:flex" aria-label="Primary">
 <Link
 href="/"
 className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)]/60 hover:text-[var(--text)]"
 >
 Home
 </Link>
 <Link
 href="/#explorer"
 className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-muted)] transition-colors hover:bg-[var(--surface-2)]/60 hover:text-[var(--text)]"
 >
 Explore
 </Link>
 {NAV_GROUPS.map((group) => {
 const isActiveGroup = group.items.some((item) => isTabActive(active, item.tab));
 return (
 <div
 key={group.label}
 className="relative"
 onMouseEnter={() => openMenu(group.label)}
 onMouseLeave={scheduleCloseMenu}
 >
 <button
 type="button"
 onClick={() => {
 clearCloseTimer();
 setOpenGroup((v) => (v === group.label ? null : group.label));
 }}
 className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition-colors ${
 isActiveGroup
 ? 'bg-[var(--surface-2)] font-semibold text-[var(--text)]'
 : 'font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)]/60 hover:text-[var(--text)]'
 }`}
 aria-haspopup="menu"
 aria-expanded={openGroup === group.label}
 >
 {group.label}
 <ChevronDown
 className={`h-4 w-4 transition-transform duration-150 ${
 openGroup === group.label ? 'rotate-180' : ''
 }`}
 />
 </button>
 {openGroup === group.label && (
 <div
 className="absolute left-0 top-full z-50 w-52 pt-2"
 onMouseEnter={() => openMenu(group.label)}
 onMouseLeave={scheduleCloseMenu}
 >
 <div
 className="dv-tooltip modal-pop rounded-2xl p-2"
 role="menu"
 aria-label={group.label}
 >
 {group.items.map((item) => (
 <Link
 key={item.href}
 href={item.href}
 role="menuitem"
 onClick={() => {
 clearCloseTimer();
 setOpenGroup(null);
 }}
 aria-current={isTabActive(active, item.tab) ? 'page' : undefined}
 className={`block rounded-lg px-3 py-2 text-sm transition ${
 isTabActive(active, item.tab)
 ? 'bg-[var(--surface-2)] font-semibold text-[var(--text)]'
 : 'font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
 }`}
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
 </div>

 <div className="flex shrink-0 items-center gap-2">
 <button
 type="button"
 onClick={() => setQuickJumpOpen(true)}
 className="group inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] sm:px-3"
 aria-label="Quick navigation"
 title="Quick navigation (Ctrl/Ctrl K)"
 >
 <Search className="h-4 w-4 transition-transform duration-200 group-hover:scale-110" />
 <span className="hidden text-xs font-medium md:inline">Search</span>
 <kbd className="hidden items-center rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] font-medium md:inline-flex">Ctrl K</kbd>
 </button>

 <button
 type="button"
 onClick={(e: MouseEvent<HTMLButtonElement>) => {
 e.preventDefault();
 const order: ThemeMode[] = ['light', 'dark', 'system'];
 setTheme(order[(order.indexOf(theme) + 1) % order.length]);
 }}
 className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
 aria-label={`Theme: ${themeLabel}. Click to switch.`}
 title={`Theme: ${themeLabel}`}
 >
 <ThemeIcon className="h-4 w-4" />
 </button>

 {isAdmin && (
 <Link
 href="/admin/moderation"
 className="hidden h-8 shrink-0 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] xl:inline-flex"
 aria-label="Admin moderation"
 >
 <ShieldCheck className="h-4 w-4 text-[var(--accent)]" />
 <span>Admin</span>
 </Link>
 )}

 {session ? (
 <div className="relative" ref={profileRef}>
 <button
 type="button"
 onClick={() => setProfileOpen((v) => !v)}
 className="inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1 pl-2 pr-3 text-sm text-[var(--text)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
 aria-haspopup="menu"
 aria-expanded={profileOpen}
 >
 <UserAvatar name={session.user.name} avatarUrl={session.user.avatarUrl} id={session.user.id} email={session.user.email} size={20} className="h-5 w-5" textClassName="text-[9px]" />
 <span className="hidden max-w-[140px] truncate font-medium sm:inline">
 {session.user.name}
 </span>
 <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" />
 </button>

 {profileOpen && (
 <div
 role="menu"
 className="modal-pop absolute right-0 top-full z-50 mt-2 w-56 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-float"
 >
 <div className="border-b border-[var(--border)] px-3 py-2">
 <p className="truncate text-xs font-semibold text-[var(--text)]">{session.user.name}</p>
 <p className="truncate text-xs text-[var(--text-muted)]">{session.user.email}</p>
 </div>
 <div className="py-1">
 <Link href="/dashboard" onClick={() => setProfileOpen(false)} role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
 <LayoutDashboard className="h-4 w-4" /> Dashboard
 </Link>
 <Link href="/collections" onClick={() => setProfileOpen(false)} role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
 <FolderHeart className="h-4 w-4" /> Collections
 </Link>
 <Link href="/profile" onClick={() => setProfileOpen(false)} role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
 <UserCircle2 className="h-4 w-4" /> Developer Profile
 </Link>
 {isAdmin && (
 <>
 <Link href="/admin/moderation" onClick={() => setProfileOpen(false)} role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
 <ShieldCheck className="h-4 w-4 text-[var(--accent)]" /> Moderation
 </Link>
 <Link href="/admin/opportunities" onClick={() => setProfileOpen(false)} role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
 <ShieldCheck className="h-4 w-4 text-[var(--accent)]" /> Manage Opportunities
 </Link>
 </>
 )}
 </div>
 <div className="border-t border-[var(--border)] pt-1">
 <button
 type="button"
 role="menuitem"
 onClick={() => {
 setProfileOpen(false);
 void handleSignOut();
 }}
 className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
 >
 <LogOut className="h-4 w-4" /> Sign out
 </button>
 </div>
 </div>
 )}
 </div>
 ) : (
 <div className="flex items-center gap-2">
 <button
 type="button"
 onClick={() => openAuth('signin')}
 className="inline-flex h-8 shrink-0 items-center rounded-lg px-3 text-sm font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
 >
 Log in
 </button>
 <button
 type="button"
 onClick={() => openAuth('signup')}
 className="dv-gradient-primary dv-btn-3d dv-shine tactile-btn inline-flex h-9 shrink-0 items-center rounded-xl px-4 text-sm font-semibold"
 >
 Sign up
 </button>
 </div>
 )}
 </div>
 </div>

 <nav className="mask-scroll-x flex items-center gap-2 overflow-x-auto border-t border-[var(--border)] px-4 py-2 2xl:hidden" aria-label="Workspace navigation">
 {NAV_ITEMS.map(({ href, label, tab }) => (
 <Link
 key={`${href}-${label}`}
 href={href}
 aria-current={isTabActive(active, tab) ? 'page' : undefined}
 className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition ${
 isTabActive(active, tab)
 ? 'dv-gradient-primary text-white'
 : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'
 }`}
 >
 {label}
 </Link>
 ))}
 </nav>
 </header>

 <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
 {children}
 </main>



 {quickJumpOpen && (
 <div
 className="fixed inset-0 z-[70] flex min-h-[100svh] items-start justify-center p-4 pt-20"
 role="dialog"
 aria-modal="true"
 aria-label="Quick navigation"
 >
 <div className="absolute inset-0 bg-[var(--overlay)] backdrop-blur-sm" onClick={() => setQuickJumpOpen(false)} />
 <div ref={quickJumpRef} tabIndex={-1} className="modal-pop relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-float outline-none">
 <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
 <Search className="h-4 w-4 text-[var(--text-muted)]" />
 <input
 type="text"
 data-autofocus
 value={quickQuery}
 onChange={(e) => setQuickQuery(e.target.value)}
 placeholder="Jump to a DevVault page..."
 className="w-full bg-transparent text-sm text-[var(--text)] placeholder:text-[var(--placeholder)] focus:outline-none"
 />
 <button
 type="button"
 onClick={() => setQuickJumpOpen(false)}
 aria-label="Close"
 className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
 >
 <X className="h-4 w-4" />
 </button>
 </div>
 <div className="max-h-80 overflow-y-auto p-2">
 {filteredRoutes.map((route) => (
 <Link
 key={route.href}
 href={route.href}
 onClick={() => setQuickJumpOpen(false)}
 className="flex items-center justify-between gap-3 rounded-lg px-3 py-3 transition hover:bg-[var(--surface-2)]"
 >
 <div className="min-w-0">
 <p className="text-sm font-semibold text-[var(--text)]">{route.title}</p>
 <p className="truncate text-xs text-[var(--text-muted)]">{route.desc}</p>
 </div>
 <ArrowRight className="h-4 w-4 shrink-0 text-[var(--text-muted)]" />
 </Link>
 ))}
 {filteredRoutes.length === 0 && (
 <p className="px-3 py-6 text-center text-xs text-[var(--text-muted)]">No matching pages.</p>
 )}
 </div>
 </div>
 </div>
 )}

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
