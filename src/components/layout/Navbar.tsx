'use client';

import { MouseEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import {
  Bookmark,
  ChevronDown,
  FolderHeart,
  LayoutDashboard,
  LogOut,
  Menu,
  Monitor,
  Moon,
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

type Group = { label: string; items: Array<{ label: string; href?: string; action?: () => void }> };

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
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [bookmarkOpen, setBookmarkOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const bookmarkRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const navCloseTimerRef = useRef<number | null>(null);

  const clearNavCloseTimer = () => {
    if (navCloseTimerRef.current) {
      window.clearTimeout(navCloseTimerRef.current);
      navCloseTimerRef.current = null;
    }
  };

  const openNavMenu = (label: string) => {
    clearNavCloseTimer();
    setOpenGroup(label);
  };

  const scheduleCloseNavMenu = () => {
    clearNavCloseTimer();
    navCloseTimerRef.current = window.setTimeout(() => {
      setOpenGroup(null);
      navCloseTimerRef.current = null;
    }, 240);
  };

  useEffect(() => () => clearNavCloseTimer(), []);

  const navRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 160, damping: 28, restDelta: 0.001 });

  useEffect(() => {
    if (!openGroup) return;
    const onPointer = (event: globalThis.MouseEvent | PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) {
        clearNavCloseTimer();
        setOpenGroup(null);
      }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        clearNavCloseTimer();
        setOpenGroup(null);
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [openGroup]);

  useEffect(() => {
    if (!bookmarkOpen && !profileOpen) return;
    const onPointer = (event: globalThis.MouseEvent | PointerEvent) => {
      if (bookmarkOpen && !bookmarkRef.current?.contains(event.target as Node)) setBookmarkOpen(false);
      if (profileOpen && !profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setBookmarkOpen(false);
        setProfileOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [bookmarkOpen, profileOpen]);

  const go = (section: 'home' | 'explorer' | 'collections' | 'categories') => {
    setMobileOpen(false);
    setOpenGroup(null);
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

  const searchShortcut = isApplePlatform ? '⌘K' : 'Ctrl K';
  const searchShortcutAria = isApplePlatform ? 'Meta+K' : 'Control+K';

  const navLinkBase =
    'whitespace-nowrap rounded-lg px-2.5 py-1.5 text-[13px] font-medium transition-colors';
  const iconBtn =
    'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]';

  const groups: Group[] = [
    {
      label: 'Learn',
      items: [
        { label: 'Explore catalog', action: () => go('explorer') },
        { label: 'Browse categories', action: () => go('categories') },
        { label: 'Saved collections', href: '/collections' },
      ],
    },
    {
      label: 'Build',
      items: [
        { label: 'Project Hub', href: '/projects' },
        { label: 'Project Showcase', href: '/showcase' },
      ],
    },
    {
      label: 'Career',
      items: [
        { label: 'DSA Tracker', href: '/career/dsa' },
        { label: 'Interview Prep', href: '/career/interview' },
        { label: 'Resume Builder', href: '/career/resume' },
        { label: 'Opportunities', href: '/career/opportunities' },
      ],
    },
    {
      label: 'Community',
      items: [
        { label: 'Discussions', href: '/discussions' },
        { label: 'Developer Profile', href: '/profile' },
      ],
    },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-6">
          <button
            type="button"
            onClick={() => go('home')}
            className="group flex shrink-0 items-center gap-2.5 text-[var(--text)]"
            aria-label="DevVault home"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] shadow-sm transition group-hover:border-[var(--border-strong)]">
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.9">
                <path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2L12 3Z" />
                <path d="M12 21v-9" />
                <path d="m19.5 7.2-7.5 4.8-7.5-4.8" />
              </svg>
            </span>
            <span className="font-display text-sm font-bold tracking-[0.08em] text-[var(--text)]">
              DEVVAULT
            </span>
          </button>

          <nav ref={navRef} className="hidden items-center gap-1 lg:flex" aria-label="Primary">
            <button
              type="button"
              onClick={() => go('home')}
              className={`${navLinkBase} ${
                activeSection === 'home'
                  ? 'bg-[var(--surface-2)] font-semibold text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]/60 hover:text-[var(--text)]'
              }`}
            >
              Home
            </button>
            {user && (
              <Link
                href="/dashboard"
                className={`${navLinkBase} text-[var(--text-muted)] hover:bg-[var(--surface-2)]/60 hover:text-[var(--text)]`}
              >
                Dashboard
              </Link>
            )}
            {groups.map((group) => (
              <div
                key={group.label}
                className="relative"
                onMouseEnter={() => openNavMenu(group.label)}
                onMouseLeave={scheduleCloseNavMenu}
              >
                <button
                  type="button"
                  onClick={() => {
                    clearNavCloseTimer();
                    setOpenGroup((v) => (v === group.label ? null : group.label));
                  }}
                  className={`${navLinkBase} inline-flex items-center gap-1 ${
                    openGroup === group.label
                      ? 'bg-[var(--surface-2)] text-[var(--text)]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]/60 hover:text-[var(--text)]'
                  }`}
                  aria-haspopup="menu"
                  aria-expanded={openGroup === group.label}
                >
                  {group.label}
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      openGroup === group.label ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {openGroup === group.label && (
                  <div
                    className="absolute left-0 top-full z-50 w-52 pt-1.5"
                    onMouseEnter={() => openNavMenu(group.label)}
                    onMouseLeave={scheduleCloseNavMenu}
                  >
                    <div
                      className="modal-pop rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-float"
                      role="menu"
                      aria-label={group.label}
                    >
                      {group.items.map((item) =>
                        item.href ? (
                          <Link
                            key={item.label}
                            href={item.href}
                            role="menuitem"
                            onClick={() => {
                              clearNavCloseTimer();
                              setOpenGroup(null);
                            }}
                            className="block rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                          >
                            {item.label}
                          </Link>
                        ) : (
                          <button
                            key={item.label}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              clearNavCloseTimer();
                              item.action?.();
                            }}
                            className="block w-full rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                          >
                            {item.label}
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="hidden h-8 w-44 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-left text-[13px] text-[var(--text-muted)] transition hover:border-[var(--border-strong)] hover:text-[var(--text)] md:flex xl:w-52"
            aria-label="Search resources"
            aria-keyshortcuts={searchShortcutAria}
            title={`Search resources (${searchShortcut})`}
          >
            <Search className="h-3.5 w-3.5 shrink-0" />
            <span className="flex-1 truncate">Search...</span>
            <kbd className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-medium text-[var(--text-muted)]">
              {searchShortcut}
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className={`${iconBtn} md:hidden`}
            aria-label="Search resources"
            aria-keyshortcuts={searchShortcutAria}
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            aria-label={`Theme: ${themeLabel}. Click to switch.`}
            title={`Theme: ${themeLabel}`}
          >
            <ThemeIcon className="h-3.5 w-3.5" />
            <span className="hidden xl:inline">{themeLabel}</span>
          </button>

          <div className="relative hidden sm:block" ref={bookmarkRef}>
            <button
              type="button"
              onClick={() => setBookmarkOpen((v) => !v)}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              aria-label={user ? `Saved resources (${savedCount})` : 'Saved resources'}
              aria-haspopup="menu"
              aria-expanded={bookmarkOpen}
              aria-controls="saved-resources-menu"
            >
              <Bookmark className={`h-3.5 w-3.5 ${savedCount > 0 ? 'fill-[var(--accent)] text-[var(--accent)]' : ''}`} />
              <span className="hidden xl:inline">Saved</span>
              {savedCount > 0 && (
                <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[var(--text)]">
                  {savedCount}
                </span>
              )}
            </button>
            {bookmarkOpen && (
              <div
                id="saved-resources-menu"
                role="menu"
                aria-label="Saved resources"
                className="modal-pop absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 shadow-float"
              >
                <p className="px-1 text-sm font-semibold text-[var(--text)]">Saved Resources</p>
                {user ? (
                  <>
                    <p className="mt-1 px-1 text-xs text-[var(--text-muted)]">
                      {savedCount > 0
                        ? `${savedCount} saved resource${savedCount === 1 ? '' : 's'} synced to your vault.`
                        : 'No saved resources yet. Bookmark items to view them here.'}
                    </p>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setBookmarkOpen(false);
                        onOpenSaved();
                      }}
                      className="tactile-btn mt-3 inline-flex h-9 w-full items-center justify-center rounded-lg bg-[var(--primary)] px-3 text-xs font-semibold text-[var(--primary-fg)] transition hover:opacity-90"
                    >
                      {savedCount > 0 ? 'Open Saved Vault' : 'Browse Catalog'}
                    </button>
                  </>
                ) : (
                  <>
                    <p className="mt-1 px-1 text-xs text-[var(--text-muted)]">
                      Sign in to sync bookmarks across devices.
                      {savedCount > 0 ? ` (${savedCount} saved locally)` : ''}
                    </p>
                    <div className="mt-3 grid gap-2">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setBookmarkOpen(false);
                          onOpenAuth('signin');
                        }}
                        className="tactile-btn inline-flex h-9 w-full items-center justify-center rounded-lg bg-[var(--primary)] px-3 text-xs font-semibold text-[var(--primary-fg)]"
                      >
                        Sign in to sync
                      </button>
                      {savedCount > 0 && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setBookmarkOpen(false);
                            onOpenSaved();
                          }}
                          className="inline-flex h-9 w-full items-center justify-center rounded-lg border border-[var(--border)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)]"
                        >
                          View local items ({savedCount})
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden h-8 shrink-0 items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] xl:inline-flex"
              aria-label="Admin panel"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Admin</span>
            </button>
          )}

          {!user ? (
            <div className="hidden items-center gap-1.5 lg:flex">
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="h-8 shrink-0 rounded-lg px-2.5 text-[13px] font-medium text-[var(--text-secondary)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="tactile-btn inline-flex h-8 shrink-0 items-center rounded-lg bg-[var(--primary)] px-3.5 text-[13px] font-semibold text-[var(--primary-fg)] transition hover:opacity-90"
              >
                Sign up
              </button>
            </div>
          ) : (
            <div className="relative hidden lg:block" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1 pl-1.5 pr-2.5 text-[13px] text-[var(--text)] transition hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]"
                aria-haspopup="menu"
                aria-expanded={profileOpen}
              >
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-5 w-5 rounded-full object-cover" />
                ) : (
                  <span className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white ${user.avatarColor}`}>
                    {user.name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('')}
                  </span>
                )}
                <span className="max-w-[90px] truncate font-medium">{user.name.split(' ')[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="modal-pop absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-1.5 shadow-float"
                >
                  <div className="border-b border-[var(--border)] px-3 py-2">
                    <p className="truncate text-xs font-semibold text-[var(--text)]">{user.name}</p>
                    <p className="truncate text-[11px] text-[var(--text-muted)]">{user.email}</p>
                  </div>
                  <div className="py-1">
                    <Link href="/dashboard" onClick={() => setProfileOpen(false)} role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
                      <LayoutDashboard className="h-4 w-4" /> Dashboard
                    </Link>
                    <Link href="/collections" onClick={() => setProfileOpen(false)} role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
                      <FolderHeart className="h-4 w-4" /> Collections
                    </Link>
                    <Link href="/profile" onClick={() => setProfileOpen(false)} role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">
                      <UserCircle2 className="h-4 w-4" /> Developer Profile
                    </Link>
                    {isAdmin && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setProfileOpen(false);
                          onOpenAdmin();
                        }}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                      >
                        <ShieldCheck className="h-4 w-4 text-[var(--accent)]" /> Resource Admin
                      </button>
                    )}
                  </div>
                  <div className="border-t border-[var(--border)] pt-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setProfileOpen(false);
                        onSignOut();
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-[13px] font-medium text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/30"
                    >
                      <LogOut className="h-4 w-4" /> Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className={`${iconBtn} lg:hidden`}
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[1.5px] origin-left bg-[var(--accent)]"
        style={{ scaleX: progress }}
      />

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[var(--border)] bg-[var(--surface)] lg:hidden"
          >
            <div className="max-h-[75vh] overflow-y-auto px-4 py-4">
              <button
                type="button"
                onClick={() => go('home')}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)]"
              >
                Home
              </button>
              {user && (
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="block rounded-lg px-3 py-2.5 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)]"
                >
                  Dashboard
                </Link>
              )}
              {groups.map((group) => (
                <div key={group.label} className="mt-3">
                  <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                    {group.label}
                  </p>
                  {group.items.map((item) =>
                    item.href ? (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setMobileOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                      >
                        {item.label}
                      </Link>
                    ) : (
                      <button
                        key={item.label}
                        type="button"
                        onClick={item.action}
                        className="block w-full rounded-lg px-3 py-2 text-left text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                      >
                        {item.label}
                      </button>
                    )
                  )}
                </div>
              ))}
              <div className="my-3 h-px bg-[var(--border)]" />
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onToggleTheme({} as MouseEvent<HTMLButtonElement>);
                }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)]"
              >
                Theme: {themeLabel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  if (!user && savedCount === 0) {
                    onOpenAuth('signin');
                    return;
                  }
                  onOpenSaved();
                }}
                className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)]"
              >
                {user ? `Saved resources (${savedCount})` : savedCount > 0 ? `Saved resources (${savedCount} local)` : 'Saved resources (sign in)'}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAdmin();
                  }}
                  className="block w-full rounded-lg px-3 py-2.5 text-left text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--surface-2)]"
                >
                  Admin panel
                </button>
              )}
              {!user ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAuth('signin');
                    }}
                    className="h-10 rounded-lg border border-[var(--border)] px-4 text-sm font-semibold text-[var(--text)]"
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAuth('signup');
                    }}
                    className="h-10 rounded-lg bg-[var(--primary)] px-4 text-sm font-semibold text-[var(--primary-fg)]"
                  >
                    Sign up
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onSignOut();
                  }}
                  className="mt-3 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-4 text-sm font-semibold text-rose-600 dark:text-rose-400"
                >
                  <LogOut className="h-4 w-4" /> Sign out
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
