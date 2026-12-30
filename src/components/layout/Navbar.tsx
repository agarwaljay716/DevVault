"use client";

import { MouseEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  Briefcase,
  ChevronDown,
  Code2,
  Compass,
  FileText,
  FolderHeart,
  FolderKanban,
  Home,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  MessageSquareCode,
  MessagesSquare,
  Monitor,
  Moon,
  Rocket,
  Search,
  ShieldCheck,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import { PublicUser, ResolvedTheme, ThemeMode } from '@/types/devvault';

interface NavbarProps {
  user: PublicUser | null;
  theme: ThemeMode;
  resolvedTheme: ResolvedTheme;
  activeSection: 'home' | 'explorer' | 'books' | 'roadmaps';
  onToggleTheme: (e: MouseEvent<HTMLButtonElement>) => void;
  savedCount: number;
  onOpenSaved: () => void;
  onOpenSearch: () => void;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onSignOut: () => void;
  onNavigate: (section: 'home' | 'explorer' | 'collections' | 'categories') => void;
}

type NavLeaf = {
  label: string;
  icon: typeof Home;
  href?: string;
  action?: () => void;
  active?: boolean;
  badge?: string;
};

type NavGroupDef = {
  id: string;
  label: string;
  items: NavLeaf[];
};

export function Navbar({
  user,
  theme,
  resolvedTheme,
  activeSection,
  savedCount,
  onOpenSaved,
  onOpenSearch,
  isAdmin,
  onOpenAdmin,
  onOpenAuth,
  onSignOut,
  onNavigate,
  onToggleTheme,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!profileOpen) return;
    const onPointer = (event: globalThis.MouseEvent | PointerEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [profileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const go = (section: 'home' | 'explorer' | 'collections' | 'categories') => {
    setMobileOpen(false);
    onNavigate(section);
  };

  const ThemeIcon = theme === 'system' ? Monitor : resolvedTheme === 'dark' ? Moon : Sun;
  const themeLabel = theme === 'system' ? 'System' : resolvedTheme === 'dark' ? 'Dark' : 'Light';
  const [isApplePlatform, setIsApplePlatform] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    const platform = nav.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
    setIsApplePlatform(/mac|iphone|ipad|ipod/i.test(platform));
  }, []);
  const searchShortcut = isApplePlatform ? '?K' : 'Ctrl K';

  const groups: NavGroupDef[] = [
    {
      id: 'discover',
      label: 'Discover',
      items: [
        { label: 'Home', icon: Home, action: () => go('home'), active: activeSection === 'home' },
        { label: 'Explore', icon: Compass, action: () => go('explorer'), active: activeSection === 'explorer' },
        { label: 'Categories', icon: LayoutGrid, action: () => go('categories') },
        { label: 'Collections', icon: FolderHeart, href: '/collections' },
      ],
    },
    {
      id: 'build',
      label: 'Build',
      items: [
        { label: 'Projects', icon: FolderKanban, href: '/projects' },
        { label: 'Showcase', icon: Rocket, href: '/showcase' },
      ],
    },
    {
      id: 'career',
      label: 'Career',
      items: [
        { label: 'DSA Tracker', icon: Code2, href: '/career/dsa' },
        { label: 'Interview Prep', icon: MessageSquareCode, href: '/career/interview' },
        { label: 'Resume Builder', icon: FileText, href: '/career/resume' },
        { label: 'Opportunities', icon: Briefcase, href: '/career/opportunities' },
      ],
    },
    {
      id: 'community',
      label: 'Community',
      items: [
        { label: 'Discussions', icon: MessagesSquare, href: '/discussions' },
        { label: 'Profile', icon: UserCircle2, href: '/profile' },
      ],
    },
  ];

  const toggleGroup = (id: string) => setCollapsed((prev) => ({ ...prev, [id]: !prev[id] }));

  const NavItem = ({ item }: { item: NavLeaf }) => {
    const Icon = item.icon;
    const base =
      'group relative flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium transition-all duration-200 ease-out';
    const active = item.active
      ? 'bg-[var(--primary)]/[0.08] text-[var(--text)] shadow-[inset_0_0_0_1px_rgba(128,128,128,0.08)] dark:bg-white/[0.08]'
      : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]/80 hover:text-[var(--text)]';
    const content = (
      <>
        <span className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-all duration-200 ${item.active ? 'bg-[var(--primary)] text-[var(--primary-fg)] shadow-sm' : 'bg-[var(--surface-2)]/70 text-[var(--text-muted)] group-hover:bg-[var(--surface-2)] group-hover:text-[var(--text)]'}`}>
          <Icon className="h-[15px] w-[15px]" strokeWidth={1.8} />
        </span>
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {item.badge && <span className="rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-muted)]">{item.badge}</span>}
        {item.active && <motion.span layoutId="sidebar-active-dot" className="absolute right-2 h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />}
      </>
    );

    if (item.href) {
      return (
        <Link href={item.href} onClick={() => setMobileOpen(false)} className={`${base} ${active}`} aria-current={item.active ? 'page' : undefined}>
          {content}
        </Link>
      );
    }
    return (
      <button type="button" onClick={item.action} className={`${base} ${active}`} aria-current={item.active ? 'page' : undefined}>
        {content}
      </button>
    );
  };

  const SidebarContent = ({ mobile = false }: { mobile?: boolean }) => (
    <div className="flex h-full flex-col">
      {/* Brand */}
      <div className="flex items-center justify-between px-4 pb-4 pt-5">
        <button type="button" onClick={() => go('home')} className="group flex items-center gap-3 text-left" aria-label="DevVault home">
          <span className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)] bg-[linear-gradient(180deg,var(--surface),var(--surface-2))] text-[var(--text)] shadow-sm transition-transform duration-200 group-hover:scale-[1.03]">
            <svg viewBox="0 0 24 24" fill="none" className="h-[18px] w-[18px]" stroke="currentColor" strokeWidth="1.75">
              <path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2L12 3Z" />
              <path d="M12 21v-9" />
              <path d="m19.5 7.2-7.5 4.8-7.5-4.8" />
            </svg>
          </span>
          <div className="min-w-0">
            <p className="font-display text-[15px] font-semibold tracking-[0.01em] text-[var(--text)]">DevVault</p>
            <p className="text-[11px] text-[var(--text-muted)]">Developer workspace</p>
          </div>
        </button>
        {mobile && (
          <button type="button" onClick={() => setMobileOpen(false)} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]" aria-label="Close menu">
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Search */}
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={() => { setMobileOpen(false); onOpenSearch(); }}
          className="group flex w-full items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 px-3 py-2.5 text-left text-[13px] text-[var(--text-muted)] shadow-sm transition-all duration-200 hover:border-[var(--border-strong)] hover:bg-[var(--surface)] hover:text-[var(--text)]"
          aria-label="Search resources"
        >
          <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span className="flex-1 truncate">Search</span>
          <kbd className="hidden rounded-md border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] leading-none text-[var(--text-muted)] sm:inline-block">{searchShortcut}</kbd>
        </button>
      </div>

      <div className="mx-4 h-px bg-[var(--border)]/80" />

      {/* Nav groups */}
      <div className="flex-1 overflow-y-auto px-3 py-3">
        {user && (
          <div className="mb-3">
            <NavItem item={{ label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' }} />
          </div>
        )}

        <div className="space-y-4">
          {groups.map((group) => {
            const isCollapsed = !!collapsed[group.id];
            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-[var(--text-muted)] transition-colors hover:text-[var(--text-secondary)]"
                  aria-expanded={!isCollapsed}
                  aria-controls={`sidebar-group-${group.id}`}
                >
                  <span>{group.label}</span>
                  <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${isCollapsed ? '-rotate-90' : ''}`} />
                </button>
                <AnimatePresence initial={false}>
                  {!isCollapsed && (
                    <motion.div
                      id={`sidebar-group-${group.id}`}
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="mt-1 space-y-1">
                        {group.items.map((item) => (
                          <NavItem key={item.label} item={item} />
                        ))}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mx-4 h-px bg-[var(--border)]/80" />

      {/* Bottom actions */}
      <div className="space-y-1 px-3 py-3">
        <button
          type="button"
          onClick={() => { setMobileOpen(false); if (!user && savedCount === 0) { onOpenAuth('signin'); return; } onOpenSaved(); }}
          className="group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-[var(--text-muted)] transition-all duration-200 hover:bg-[var(--surface-2)]/80 hover:text-[var(--text)]"
        >
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-2)]/70 text-[var(--text-muted)] transition-colors group-hover:text-[var(--text)]">
            <Bookmark className={`h-[15px] w-[15px] ${savedCount > 0 ? 'fill-[var(--accent)] text-[var(--accent)]' : ''}`} strokeWidth={1.8} />
          </span>
          <span className="flex-1 truncate text-left">Saved</span>
          {savedCount > 0 && <span className="rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[var(--text)]">{savedCount}</span>}
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          className="group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-[var(--text-muted)] transition-all duration-200 hover:bg-[var(--surface-2)]/80 hover:text-[var(--text)]"
          aria-label={`Theme: ${themeLabel}. Click to switch.`}
        >
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-2)]/70 text-[var(--text-muted)] transition-colors group-hover:text-[var(--text)]">
            <ThemeIcon className="h-[15px] w-[15px]" strokeWidth={1.8} />
          </span>
          <span className="flex-1 truncate text-left">Theme</span>
          <span className="text-[11px] text-[var(--text-muted)]">{themeLabel}</span>
        </button>

        {isAdmin && (
          <button
            type="button"
            onClick={() => { setMobileOpen(false); onOpenAdmin(); }}
            className="group flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-medium text-[var(--text-muted)] transition-all duration-200 hover:bg-[var(--surface-2)]/80 hover:text-[var(--text)]"
          >
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-2)]/70 text-[var(--accent)]">
              <ShieldCheck className="h-[15px] w-[15px]" strokeWidth={1.8} />
            </span>
            <span className="flex-1 truncate text-left">Admin</span>
          </button>
        )}
      </div>

      {/* User / auth */}
      <div className="border-t border-[var(--border)]/80 p-3">
        {user ? (
          <div className="relative" ref={profileRef}>
            <button
              type="button"
              onClick={() => setProfileOpen((v) => !v)}
              className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-all duration-200 hover:bg-[var(--surface-2)]/80"
              aria-haspopup="menu"
              aria-expanded={profileOpen}
            >
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-9 w-9 rounded-xl object-cover ring-1 ring-[var(--border)]" />
              ) : (
                <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-xs font-semibold text-white ring-1 ring-white/10 ${user.avatarColor}`}>
                  {user.name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('')}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13px] font-medium text-[var(--text)]">{user.name}</p>
                <p className="truncate text-[11px] text-[var(--text-muted)]">{user.email}</p>
              </div>
              <ChevronDown className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${profileOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {profileOpen && (
                <motion.div
                  initial={{ opacity: 0, y: 6, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 6, scale: 0.98 }}
                  transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
                  className="absolute bottom-full left-0 right-0 z-50 mb-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-float"
                  role="menu"
                >
                  <Link href="/dashboard" onClick={() => { setProfileOpen(false); setMobileOpen(false); }} role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
                    <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} /> Dashboard
                  </Link>
                  <Link href="/profile" onClick={() => { setProfileOpen(false); setMobileOpen(false); }} role="menuitem" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
                    <UserCircle2 className="h-4 w-4" strokeWidth={1.75} /> Profile
                  </Link>
                  <div className="my-1 h-px bg-[var(--border)]" />
                  <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); setMobileOpen(false); onSignOut(); }} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
                    <LogOut className="h-4 w-4" strokeWidth={1.75} /> Sign out
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div className="grid gap-2">
            <button type="button" onClick={() => { setMobileOpen(false); onOpenAuth('signup'); }} className="inline-flex h-10 items-center justify-center rounded-xl bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-fg)] transition-all duration-200 hover:opacity-90 active:scale-[0.99]">
              Sign up
            </button>
            <button type="button" onClick={() => { setMobileOpen(false); onOpenAuth('signin'); }} className="inline-flex h-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 text-sm font-medium text-[var(--text-secondary)] transition-all duration-200 hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
              Log in
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[280px] border-r border-[var(--border)] bg-[color-mix(in_srgb,var(--bg)_88%,var(--surface))] backdrop-blur-xl lg:flex lg:flex-col">
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(ellipse_at_top_left,rgba(128,128,128,0.08),transparent_70%)]" />
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-xl lg:hidden">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          <button type="button" onClick={() => go('home')} className="flex items-center gap-2.5" aria-label="DevVault home">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]">
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.75">
                <path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2L12 3Z" />
                <path d="M12 21v-9" />
                <path d="m19.5 7.2-7.5 4.8-7.5-4.8" />
              </svg>
            </span>
            <span className="font-display text-sm font-semibold tracking-[0.01em] text-[var(--text)]">DevVault</span>
          </button>
          <div className="flex items-center gap-2">
            <button type="button" onClick={onOpenSearch} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]" aria-label="Search">
              <Search className="h-4 w-4" />
            </button>
            <button type="button" onClick={() => setMobileOpen(true)} className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)]" aria-label="Open menu" aria-expanded={mobileOpen}>
              <Menu className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close menu"
              className="fixed inset-0 z-50 bg-black/30 backdrop-blur-[2px] lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileOpen(false)}
            />
            <motion.aside
              className="fixed inset-y-0 left-0 z-50 w-[min(320px,calc(100vw-1.5rem))] border-r border-[var(--border)] bg-[var(--bg)] shadow-2xl lg:hidden"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 34 }}
              aria-label="Navigation menu"
            >
              <SidebarContent mobile />
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
