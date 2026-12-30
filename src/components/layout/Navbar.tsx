'use client';

import { MouseEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bookmark, ChevronDown, FolderHeart, LayoutDashboard, LogOut, Menu, Monitor, Moon, Search, ShieldCheck, Sun, UserCircle2, X } from 'lucide-react';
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

export function Navbar({ user, theme, resolvedTheme, activeSection, savedCount, onOpenSaved, onOpenSearch, isAdmin, onOpenAdmin, onOpenAuth, onSignOut, onNavigate, onToggleTheme }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [bookmarkOpen, setBookmarkOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const bookmarkRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!openGroup) return;
    const onPointer = (event: globalThis.MouseEvent | PointerEvent) => { if (!navRef.current?.contains(event.target as Node)) setOpenGroup(null); };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpenGroup(null); };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onPointer); document.removeEventListener('keydown', onKey); };
  }, [openGroup]);

  useEffect(() => {
    if (!bookmarkOpen && !profileOpen) return;
    const onPointer = (event: globalThis.MouseEvent | PointerEvent) => {
      if (bookmarkOpen && !bookmarkRef.current?.contains(event.target as Node)) setBookmarkOpen(false);
      if (profileOpen && !profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    };
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { setBookmarkOpen(false); setProfileOpen(false); } };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('pointerdown', onPointer); document.removeEventListener('keydown', onKey); };
  }, [bookmarkOpen, profileOpen]);

  const go = (section: 'home' | 'explorer' | 'collections' | 'categories') => { setMobileOpen(false); setOpenGroup(null); onNavigate(section); };
  const ThemeIcon = theme === 'system' ? Monitor : resolvedTheme === 'dark' ? Moon : Sun;
  const themeLabel = theme === 'system' ? 'System' : resolvedTheme === 'dark' ? 'Dark' : 'Light';
  const [isApplePlatform, setIsApplePlatform] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    const platform = nav.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
    setIsApplePlatform(/mac|iphone|ipad|ipod/i.test(platform));
  }, []);
  const searchShortcut = isApplePlatform ? 'Cmd K' : 'Ctrl K';
  const searchShortcutAria = isApplePlatform ? 'Meta+K' : 'Control+K';
  const navLinkBase = 'whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition-colors duration-150';
  const iconBtn = 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]';

  const groups: Group[] = [
    { label: 'Learn', items: [{ label: 'Browse resources', action: () => go('explorer') }, { label: 'Browse categories', action: () => go('categories') }, { label: 'Saved collections', href: '/collections' }] },
    { label: 'Build', items: [{ label: 'Project hub', href: '/projects' }, { label: 'Project showcase', href: '/showcase' }] },
    { label: 'Career', items: [{ label: 'DSA tracker', href: '/career/dsa' }, { label: 'Interview prep', href: '/career/interview' }, { label: 'Resume builder', href: '/career/resume' }, { label: 'Opportunities', href: '/career/opportunities' }] },
    { label: 'Community', items: [{ label: 'Discussions', href: '/discussions' }, { label: 'Developer profile', href: '/profile' }] },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--border)] bg-[var(--bg)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-6 xl:gap-8">
          <button type="button" onClick={() => go('home')} className="group flex shrink-0 items-center gap-2.5 text-[var(--text)]" aria-label="DevVault home">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]">
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.75">
                <path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2L12 3Z" />
                <path d="M12 21v-9" />
                <path d="m19.5 7.2-7.5 4.8-7.5-4.8" />
              </svg>
            </span>
            <span className="font-display text-sm font-semibold tracking-[0.02em] text-[var(--text)]">DevVault</span>
          </button>

          <nav ref={navRef} className="hidden items-center gap-1 2xl:flex 2xl:gap-1" aria-label="Primary">
            <button type="button" onClick={() => go('home')} className={`${navLinkBase} ${activeSection === 'home' ? 'bg-[var(--surface-2)] text-[var(--text)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'}`}>Home</button>
            {user && <Link href="/dashboard" className={`${navLinkBase} text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]`}>Dashboard</Link>}
            {groups.map((group) => (
              <div key={group.label} className="relative">
                <button type="button" onClick={() => setOpenGroup((v) => (v === group.label ? null : group.label))} className={`${navLinkBase} inline-flex items-center gap-1 ${openGroup === group.label ? 'bg-[var(--surface-2)] text-[var(--text)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]'}`} aria-haspopup="menu" aria-expanded={openGroup === group.label}>
                  {group.label}
                  <ChevronDown className={`h-4 w-4 transition-transform duration-150 ${openGroup === group.label ? 'rotate-180' : ''}`} strokeWidth={1.75} />
                </button>
                {openGroup === group.label && (
                  <div className="absolute left-0 top-full z-50 w-56 pt-2">
                    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-float" role="menu" aria-label={group.label}>
                      {group.items.map((item) => item.href ? (
                        <Link key={item.label} href={item.href} role="menuitem" onClick={() => setOpenGroup(null)} className="block rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-2)] hover:text-[var(--text)]">{item.label}</Link>
                      ) : (
                        <button key={item.label} type="button" role="menuitem" onClick={() => { item.action?.(); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-2)] hover:text-[var(--text)]">{item.label}</button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </nav>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={onOpenSearch} className="hidden h-9 w-44 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-left text-sm text-[var(--text-muted)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text)] xl:flex 2xl:w-52" aria-label="Search resources" aria-keyshortcuts={searchShortcutAria} title={`Search resources (${searchShortcut})`}>
            <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} />
            <span className="flex-1 truncate">Search</span>
            <kbd className="rounded border border-[var(--border)] bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] leading-none text-[var(--text-muted)]">{searchShortcut}</kbd>
          </button>
          <button type="button" onClick={onOpenSearch} className={`${iconBtn} xl:hidden`} aria-label="Search resources" aria-keyshortcuts={searchShortcutAria}><Search className="h-4 w-4" strokeWidth={1.75} /></button>
          <button type="button" onClick={onToggleTheme} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] 2xl:px-3" aria-label={`Theme: ${themeLabel}. Click to switch.`} title={`Theme: ${themeLabel}`}>
            <ThemeIcon className="h-4 w-4" strokeWidth={1.75} />
            <span className="hidden 2xl:inline">{themeLabel}</span>
          </button>

          <div className="relative hidden sm:block" ref={bookmarkRef}>
            <button type="button" onClick={() => setBookmarkOpen((v) => !v)} className="inline-flex h-9 shrink-0 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 text-sm text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] 2xl:px-3" aria-label={user ? `Saved resources (${savedCount})` : 'Saved resources'} aria-haspopup="menu" aria-expanded={bookmarkOpen}>
              <Bookmark className={`h-4 w-4 ${savedCount > 0 ? 'fill-[var(--accent)] text-[var(--accent)]' : ''}`} strokeWidth={1.75} />
              <span className="hidden 2xl:inline">Saved</span>
              {savedCount > 0 && <span className="rounded bg-[var(--surface-2)] px-1.5 py-0.5 font-mono text-[10px] leading-none tabular-nums text-[var(--text)]">{savedCount}</span>}
            </button>
            {bookmarkOpen && (
              <div role="menu" aria-label="Saved resources" className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-float">
                <p className="text-sm font-medium text-[var(--text)]">Saved resources</p>
                {user ? (
                  <>
                    <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">{savedCount > 0 ? `${savedCount} saved resource${savedCount === 1 ? '' : 's'} in your vault.` : 'No saved resources yet.'}</p>
                    <button type="button" role="menuitem" onClick={() => { setBookmarkOpen(false); onOpenSaved(); }} className="mt-4 inline-flex h-10 w-full items-center justify-center rounded-lg bg-[var(--primary)] px-3 text-sm font-medium text-[var(--primary-fg)] transition-colors duration-150 hover:opacity-90">{savedCount > 0 ? 'Open saved' : 'Browse library'}</button>
                  </>
                ) : (
                  <>
                    <p className="mt-2 text-sm leading-6 text-[var(--text-muted)]">Sign in to sync bookmarks across devices.{savedCount > 0 ? ` (${savedCount} saved locally)` : ''}</p>
                    <div className="mt-4 grid gap-2">
                      <button type="button" role="menuitem" onClick={() => { setBookmarkOpen(false); onOpenAuth('signin'); }} className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-[var(--primary)] px-3 text-sm font-medium text-[var(--primary-fg)]">Sign in</button>
                      {savedCount > 0 && <button type="button" role="menuitem" onClick={() => { setBookmarkOpen(false); onOpenSaved(); }} className="inline-flex h-10 w-full items-center justify-center rounded-lg border border-[var(--border)] px-3 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)]">View local items ({savedCount})</button>}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {isAdmin && <button type="button" onClick={onOpenAdmin} className="hidden h-9 shrink-0 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text-secondary)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] xl:inline-flex" aria-label="Admin panel"><ShieldCheck className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} /><span>Admin</span></button>}

          {!user ? (
            <div className="hidden items-center gap-2 lg:flex">
              <button type="button" onClick={() => onOpenAuth('signin')} className="h-9 rounded-lg px-3 text-sm font-medium text-[var(--text-secondary)] transition-colors duration-150 hover:bg-[var(--surface-2)] hover:text-[var(--text)]">Log in</button>
              <button type="button" onClick={() => onOpenAuth('signup')} className="inline-flex h-9 items-center rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-fg)] transition-colors duration-150 hover:opacity-90">Sign up</button>
            </div>
          ) : (
            <div className="relative hidden lg:block" ref={profileRef}>
              <button type="button" onClick={() => setProfileOpen((v) => !v)} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] py-1 pl-1 pr-3 text-sm text-[var(--text)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:bg-[var(--surface-2)]" aria-haspopup="menu" aria-expanded={profileOpen}>
                {user.avatarUrl ? <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-6 w-6 rounded-full object-cover" /> : <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-medium text-white ${user.avatarColor}`}>{user.name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('')}</span>}
                <span className="max-w-[96px] truncate font-medium">{user.name.split(' ')[0]}</span>
                <ChevronDown className="h-4 w-4 text-[var(--text-muted)]" strokeWidth={1.75} />
              </button>
              {profileOpen && (
                <div role="menu" className="absolute right-0 top-full z-50 mt-2 w-56 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-float">
                  <div className="border-b border-[var(--border)] px-3 py-2">
                    <p className="truncate text-sm font-medium text-[var(--text)]">{user.name}</p>
                    <p className="truncate text-xs text-[var(--text-muted)]">{user.email}</p>
                  </div>
                  <div className="py-1">
                    <Link href="/dashboard" onClick={() => setProfileOpen(false)} role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"><LayoutDashboard className="h-4 w-4" strokeWidth={1.75} /> Dashboard</Link>
                    <Link href="/collections" onClick={() => setProfileOpen(false)} role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"><FolderHeart className="h-4 w-4" strokeWidth={1.75} /> Collections</Link>
                    <Link href="/profile" onClick={() => setProfileOpen(false)} role="menuitem" className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"><UserCircle2 className="h-4 w-4" strokeWidth={1.75} /> Developer profile</Link>
                    {isAdmin && <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); onOpenAdmin(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"><ShieldCheck className="h-4 w-4 text-[var(--accent)]" strokeWidth={1.75} /> Resource admin</button>}
                  </div>
                  <div className="border-t border-[var(--border)] pt-1">
                    <button type="button" role="menuitem" onClick={() => { setProfileOpen(false); onSignOut(); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"><LogOut className="h-4 w-4" strokeWidth={1.75} /> Sign out</button>
                  </div>
                </div>
              )}
            </div>
          )}

          <button type="button" onClick={() => setMobileOpen((v) => !v)} className={`${iconBtn} 2xl:hidden`} aria-label="Toggle menu" aria-expanded={mobileOpen}>{mobileOpen ? <X className="h-4 w-4" strokeWidth={1.75} /> : <Menu className="h-4 w-4" strokeWidth={1.75} />}</button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] 2xl:hidden">
          <div className="max-h-[75vh] overflow-y-auto px-4 py-4">
            <button type="button" onClick={() => go('home')} className="block w-full rounded-lg px-3 py-2 text-left text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)]">Home</button>
            {user && <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-2)]">Dashboard</Link>}
            {groups.map((group) => (
              <div key={group.label} className="mt-4">
                <p className="px-3 py-1 text-sm font-medium text-[var(--text-muted)]">{group.label}</p>
                {group.items.map((item) => item.href ? (
                  <Link key={item.label} href={item.href} onClick={() => setMobileOpen(false)} className="block rounded-lg px-3 py-2 text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">{item.label}</Link>
                ) : (
                  <button key={item.label} type="button" onClick={item.action} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]">{item.label}</button>
                ))}
              </div>
            ))}
            <div className="my-4 h-px bg-[var(--border)]" />
            <button type="button" onClick={() => { setMobileOpen(false); onToggleTheme({} as MouseEvent<HTMLButtonElement>); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)]">Theme: {themeLabel}</button>
            <button type="button" onClick={() => { setMobileOpen(false); if (!user && savedCount === 0) { onOpenAuth('signin'); return; } onOpenSaved(); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)]">{user ? `Saved resources (${savedCount})` : savedCount > 0 ? `Saved resources (${savedCount} local)` : 'Saved resources (sign in)'}</button>
            {isAdmin && <button type="button" onClick={() => { setMobileOpen(false); onOpenAdmin(); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm text-[var(--text-secondary)] hover:bg-[var(--surface-2)]">Admin panel</button>}
            {!user ? (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <button type="button" onClick={() => { setMobileOpen(false); onOpenAuth('signin'); }} className="h-10 rounded-lg border border-[var(--border)] px-4 text-sm font-medium text-[var(--text)]">Log in</button>
                <button type="button" onClick={() => { setMobileOpen(false); onOpenAuth('signup'); }} className="h-10 rounded-lg bg-[var(--primary)] px-4 text-sm font-medium text-[var(--primary-fg)]">Sign up</button>
              </div>
            ) : (
              <button type="button" onClick={() => { setMobileOpen(false); onSignOut(); }} className="mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-[var(--border)] px-4 text-sm font-medium text-[var(--text-secondary)]"><LogOut className="h-4 w-4" strokeWidth={1.75} /> Sign out</button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
