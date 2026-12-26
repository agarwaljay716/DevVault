'use client';

import { MouseEvent, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Bookmark, ChevronDown, LogOut, Menu, Monitor, Moon, Search, ShieldCheck, Sun, X } from 'lucide-react';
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

export function Navbar({ user, theme, resolvedTheme, savedCount, onOpenSaved, onOpenSearch, isAdmin, onOpenAdmin, onOpenAuth, onSignOut, onNavigate, onToggleTheme }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [bookmarkOpen, setBookmarkOpen] = useState(false);
  const bookmarkRef = useRef<HTMLDivElement>(null);
  const navCloseTimerRef = useRef<number | null>(null);
  const clearNavCloseTimer = () => { if (navCloseTimerRef.current) { window.clearTimeout(navCloseTimerRef.current); navCloseTimerRef.current = null; } };
  const openNavMenu = (label: string) => { clearNavCloseTimer(); setOpenGroup(label); };
  const scheduleCloseNavMenu = () => { clearNavCloseTimer(); navCloseTimerRef.current = window.setTimeout(() => { setOpenGroup(null); navCloseTimerRef.current = null; }, 280); };
  useEffect(() => () => clearNavCloseTimer(), []);
  const navRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll();
  useEffect(() => {
    if (!openGroup) return;
    const onPointer = (event: globalThis.MouseEvent | PointerEvent) => {
      if (!navRef.current?.contains(event.target as Node)) { clearNavCloseTimer(); setOpenGroup(null); }
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { clearNavCloseTimer(); setOpenGroup(null); }
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [openGroup]);
  useEffect(() => {
    if (!bookmarkOpen) return;
    const onPointer = (event: globalThis.MouseEvent | PointerEvent) => {
      if (!bookmarkRef.current?.contains(event.target as Node)) setBookmarkOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setBookmarkOpen(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, [bookmarkOpen]);
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, restDelta: 0.001 });
  const go = (section: 'home' | 'explorer' | 'collections' | 'categories') => { setMobileOpen(false); setOpenGroup(null); onNavigate(section); };
  const ThemeIcon = theme === 'system' ? Monitor : resolvedTheme === 'dark' ? Moon : Sun;
  const themeLabel = theme === 'system' ? 'System' : resolvedTheme === 'dark' ? 'Dark' : 'Light';
  const [isApplePlatform, setIsApplePlatform] = useState(false);
  useEffect(() => {
    const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
    const platform = nav.userAgentData?.platform || navigator.platform || navigator.userAgent || '';
    setIsApplePlatform(/mac|iphone|ipad|ipod/i.test(platform));
  }, []);
  const searchShortcut = isApplePlatform ? 'âŒ˜K' : 'Ctrl K';
  const searchShortcutAria = isApplePlatform ? 'Meta+K' : 'Control+K';
  const linkClass = 'whitespace-nowrap text-[13px] font-medium text-[#4B5563] transition-colors hover:text-[#0F1115] dark:text-[#9CA3AF] dark:hover:text-[#F3F4F6]';
  const iconBtn = 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#D1D5DB] bg-white text-[#4B5563] transition hover:border-[#9CA3AF] hover:bg-[#F3F4F6] hover:text-[#0F1115] dark:border-[#2A2F36] dark:bg-transparent dark:text-[#D1D5DB] dark:hover:border-[#4B5563] dark:hover:bg-white/[0.04] dark:hover:text-[#F3F4F6]';

  const groups: Group[] = [
    { label: 'Learn', items: [{ label: 'Explore', action: () => go('explorer') }, { label: 'Categories', action: () => go('categories') }, { label: 'Collections', href: '/collections' }] },
    { label: 'Build', items: [{ label: 'Project Hub', href: '/projects' }, { label: 'Project Showcase', href: '/showcase' }] },
    { label: 'Career', items: [{ label: 'DSA Tracker', href: '/career/dsa' }, { label: 'Interview Prep', href: '/career/interview' }, { label: 'Resume Builder', href: '/career/resume' }, { label: 'Opportunities', href: '/career/opportunities' }] },
    { label: 'Community', items: [{ label: 'Discussions', href: '/discussions' }, { label: 'My Profile', href: '/profile' }] },
  ];

  return (
    <header className="sticky top-0 z-50 border-b border-[#D1D5DB]/70 bg-[#F3F4F6]/88 backdrop-blur-xl dark:border-[#2A2F36]/90 dark:bg-[#0F1115]/82">
      <div className="mx-auto grid max-w-7xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-4 py-2 sm:px-5 lg:px-6">
        <button type="button" onClick={() => go('home')} className="group flex min-w-0 shrink-0 items-center gap-2 text-dv-text dark:text-dv-text-dark" aria-label="DevVault home">
          <span className="relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D1D5DB] bg-white text-[#0F1115] shadow-sm dark:border-[#4B5563] dark:bg-[#171A1F] dark:text-[#F3F4F6]">
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.8"><path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2L12 3Z" /><path d="M12 21v-9" /><path d="m19.5 7.2-7.5 4.8-7.5-4.8" /></svg>
          </span>
          <span className="hidden font-display text-[0.95rem] font-semibold tracking-[0.08em] sm:inline">DEVVAULT</span>
        </button>

        <nav ref={navRef} className="hidden min-w-0 flex-1 items-center justify-center gap-1.5 lg:flex xl:gap-2" aria-label="Primary">
          <button type="button" onClick={() => go('home')} className={`${linkClass} shrink-0 rounded-md px-1.5 py-1.5`}>Home</button>
          {user && <Link href="/dashboard" className={`${linkClass} shrink-0 rounded-md px-1.5 py-1.5`}>Dashboard</Link>}
          {groups.map((group) => (
            <div key={group.label} className="relative shrink-0" onMouseEnter={() => openNavMenu(group.label)} onMouseLeave={scheduleCloseNavMenu}>
              <button type="button" onClick={() => { clearNavCloseTimer(); setOpenGroup((v) => v === group.label ? null : group.label); }} className={`inline-flex items-center gap-0.5 rounded-md px-1.5 py-1.5 ${linkClass}`} aria-haspopup="menu" aria-expanded={openGroup === group.label}>
                {group.label} <ChevronDown className={`h-3.5 w-3.5 transition ${openGroup === group.label ? 'rotate-180' : ''}`} />
              </button>
              {openGroup === group.label && (
                <div className="absolute left-1/2 top-full z-50 w-56 -translate-x-1/2 pt-2" onMouseEnter={() => openNavMenu(group.label)} onMouseLeave={scheduleCloseNavMenu}>
                  <div className="rounded-2xl border border-[#D1D5DB] bg-white p-2 shadow-lg dark:border-[#343B45] dark:bg-[#171A1F]" role="menu" aria-label={group.label}>
                  {group.items.map((item) => item.href ? (
                    <Link key={item.label} href={item.href} role="menuitem" onClick={() => { clearNavCloseTimer(); setOpenGroup(null); }} className="block rounded-xl px-3 py-2 text-sm text-[#2A2F36] hover:bg-[#F3F4F6] dark:text-[#D1D5DB] dark:hover:bg-[#20252D]">{item.label}</Link>
                  ) : (
                    <button key={item.label} type="button" role="menuitem" onClick={() => { clearNavCloseTimer(); item.action?.(); }} className="block w-full rounded-xl px-3 py-2 text-left text-sm text-[#2A2F36] hover:bg-[#F3F4F6] dark:text-[#D1D5DB] dark:hover:bg-[#20252D]">{item.label}</button>
                  ))}
                  </div>
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="flex min-w-0 shrink-0 items-center justify-end gap-1.5">
          <button type="button" onClick={onToggleTheme} className="theme-control inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium transition" aria-label={`Theme: ${themeLabel}. Click to switch.`} title={`Theme: ${themeLabel} (click to change)`}>
            <ThemeIcon className="h-4 w-4" />
            <span className="hidden xl:inline">{themeLabel}</span>
          </button>
          <button type="button" onClick={onOpenSearch} className="theme-control hidden h-9 w-[132px] shrink-0 items-center gap-1.5 rounded-xl px-2.5 text-left text-[13px] transition lg:flex xl:w-[170px]" aria-label="Search resources" aria-keyshortcuts={searchShortcutAria} title={`Search resources (${searchShortcut})`}>
            <Search className="h-4 w-4 shrink-0" />
            <span className="flex-1">Search...</span>
            <kbd className="hidden rounded-md border border-[#D1D5DB] bg-[#F3F4F6] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B7280] dark:border-[#4B5563] dark:bg-[#11151B] dark:text-[#9CA3AF] xl:inline-flex">{searchShortcut}</kbd>
          </button>
          <button type="button" onClick={onOpenSearch} className={'theme-control ' + iconBtn + ' lg:hidden'} aria-label="Search resources" aria-keyshortcuts={searchShortcutAria} title={`Search resources (${searchShortcut})`}><Search className="h-4 w-4" /></button>
          <div className="relative hidden sm:block" ref={bookmarkRef}>
            <button
              type="button"
              onClick={() => setBookmarkOpen((v) => !v)}
              className="theme-control inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-[13px] font-medium transition"
              aria-label={user ? `Saved resources (${savedCount})` : 'Saved resources. Sign in to save resources.'}
              aria-haspopup="menu"
              aria-expanded={bookmarkOpen}
              aria-controls="saved-resources-menu"
              title={user ? `Saved resources (${savedCount})` : 'Sign in to save resources'}
            >
              <Bookmark className={`h-4 w-4 ${user && savedCount > 0 ? 'fill-current' : ''}`} />
              <span className="hidden xl:inline">Saved</span>
              {user && <span className="hidden tabular-nums text-dv-faint dark:text-dv-faint-dark xl:inline">({savedCount})</span>}
            </button>
            {bookmarkOpen && (
              <div id="saved-resources-menu" role="menu" aria-label="Saved resources" className="absolute right-0 top-full z-50 mt-3 w-72 rounded-2xl border border-[#D1D5DB] bg-white p-3 shadow-lg dark:border-[#343B45] dark:bg-[#171A1F]">
                <p className="px-1 text-sm font-semibold text-dv-text dark:text-dv-text-dark">Saved Resources</p>
                {user ? (
                  <>
                    <p className="mt-1 px-1 text-xs text-dv-faint dark:text-dv-faint-dark">
                      {savedCount > 0 ? `${savedCount} saved resource${savedCount === 1 ? '' : 's'} in your vault.` : 'No saved resources yet. Bookmark resources to find them here.'}
                    </p>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => { setBookmarkOpen(false); onOpenSaved(); }}
                      className="mt-3 inline-flex min-h-[40px] w-full items-center justify-center rounded-xl bg-[#0F1115] px-3 text-sm font-semibold text-[#F3F4F6] transition hover:bg-[#2A2F36] dark:bg-[#F3F4F6] dark:text-[#0F1115]"
                    >
                      {savedCount > 0 ? 'View saved resources' : 'Browse resources'}
                    </button>
                  </>
                ) : (
                  <>
                    <p className="mt-1 px-1 text-xs text-dv-faint dark:text-dv-faint-dark">
                      Sign in to save resources and sync them across devices.
                      {savedCount > 0 ? ` You have ${savedCount} local saved item${savedCount === 1 ? '' : 's'} on this device.` : ''}
                    </p>
                    <div className="mt-3 grid gap-2">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => { setBookmarkOpen(false); onOpenAuth('signin'); }}
                        className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl bg-[#0F1115] px-3 text-sm font-semibold text-[#F3F4F6] transition hover:bg-[#2A2F36] dark:bg-[#F3F4F6] dark:text-[#0F1115]"
                      >
                        Sign in to save resources
                      </button>
                      {savedCount > 0 && (
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => { setBookmarkOpen(false); onOpenSaved(); }}
                          className="inline-flex min-h-[40px] w-full items-center justify-center rounded-xl border border-[#D1D5DB] px-3 text-sm font-medium text-[#2A2F36] transition hover:bg-[#F3F4F6] dark:border-[#4B5563] dark:text-[#D1D5DB] dark:hover:bg-[#20252D]"
                        >
                          View local saved items
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
          {isAdmin && (
            <button type="button" onClick={onOpenAdmin} className="hidden h-9 shrink-0 items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white px-2.5 text-[13px] font-medium text-[#0F1115] transition hover:bg-[#F3F4F6] dark:border-[#4B5563] dark:bg-[#171A1F] dark:text-[#F3F4F6] dark:hover:bg-[#2A2F36] xl:inline-flex" aria-label="Admin" title="Admin">
              <ShieldCheck className="h-4 w-4" /> <span className="hidden xl:inline">Admin</span>
            </button>
          )}
          {!user ? (
            <div className="hidden items-center gap-1.5 lg:flex">
              <button type="button" onClick={() => onOpenAuth('signin')} className="h-9 shrink-0 rounded-full px-2.5 text-[13px] font-medium text-[#4B5563] transition hover:text-[#0F1115] dark:text-[#D1D5DB] dark:hover:text-[#F3F4F6]">Log in</button>
              <button type="button" onClick={() => onOpenAuth('signup')} className="inline-flex h-9 shrink-0 items-center rounded-full bg-[#0F1115] px-3.5 text-[13px] font-semibold text-[#F3F4F6] transition hover:bg-[#2A2F36] dark:bg-[#F3F4F6] dark:text-[#0F1115] dark:hover:bg-white">Sign up</button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 lg:flex">
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#D1D5DB] bg-white py-1 pl-1 pr-2 text-[13px] text-[#0F1115] dark:border-[#2A2F36] dark:bg-[#171A1F] dark:text-[#F3F4F6]">
                {user.avatarUrl ? <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-7 w-7 rounded-full object-cover" /> : <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white ${user.avatarColor}`}>{user.name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('')}</span>}
                <span className="hidden max-w-[88px] truncate font-medium xl:inline">{user.name.split(' ')[0]}</span>
              </div>
              <button type="button" onClick={onSignOut} className={iconBtn} aria-label="Sign out" title="Sign out"><LogOut className="h-4 w-4" /></button>
            </div>
          )}
          <button type="button" onClick={() => setMobileOpen((v) => !v)} className={iconBtn + ' lg:hidden'} aria-label="Toggle menu" aria-expanded={mobileOpen}>{mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
        </div>
      </div>

      <motion.div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r from-[#4B5563] via-[#D1D5DB] to-[#4B5563]" style={{ scaleX: progress }} />

      <AnimatePresence>
        {mobileOpen && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }} className="overflow-hidden border-t border-[#D1D5DB] bg-[#F3F4F6] dark:border-[#2A2F36] dark:bg-[#0F1115] lg:hidden">
            <div className="max-h-[75vh] overflow-y-auto px-4 py-4">
              <button type="button" onClick={() => go('home')} className="block w-full rounded-xl px-3 py-3 text-left text-[15px] font-medium text-[#2A2F36] hover:bg-white dark:text-[#D1D5DB] dark:hover:bg-white/[0.04]">Home</button>
              {user && <Link href="/dashboard" onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-3 text-[15px] font-medium text-[#2A2F36] hover:bg-white dark:text-[#D1D5DB] dark:hover:bg-white/[0.04]">Dashboard</Link>}
              {groups.map((group) => (
                <div key={group.label} className="mt-2">
                  <p className="px-3 py-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-dv-faint dark:text-dv-faint-dark">{group.label}</p>
                  {group.items.map((item) => item.href ? (
                    <Link key={item.label} href={item.href} onClick={() => setMobileOpen(false)} className="block rounded-xl px-3 py-2.5 text-sm text-[#2A2F36] hover:bg-white dark:text-[#D1D5DB] dark:hover:bg-white/[0.04]">{item.label}</Link>
                  ) : (
                    <button key={item.label} type="button" onClick={item.action} className="block w-full rounded-xl px-3 py-2.5 text-left text-sm text-[#2A2F36] hover:bg-white dark:text-[#D1D5DB] dark:hover:bg-white/[0.04]">{item.label}</button>
                  ))}
                </div>
              ))}
              <div className="my-3 h-px bg-[#D1D5DB] dark:bg-[#2A2F36]" />
              <button type="button" onClick={() => { setMobileOpen(false); onToggleTheme({} as MouseEvent<HTMLButtonElement>); }} className="block w-full rounded-xl px-3 py-3 text-left text-[15px] font-medium text-[#2A2F36] hover:bg-white dark:text-[#D1D5DB] dark:hover:bg-white/[0.04]">Theme: {themeLabel}</button>
              <button type="button" onClick={() => { setMobileOpen(false); if (!user && savedCount === 0) { onOpenAuth('signin'); return; } onOpenSaved(); }} className="block w-full rounded-xl px-3 py-3 text-left text-[15px] font-medium text-[#2A2F36] hover:bg-white dark:text-[#D1D5DB] dark:hover:bg-white/[0.04]">{user ? `Saved resources (${savedCount})` : (savedCount > 0 ? `Saved resources (${savedCount} local)` : 'Saved resources (sign in)')}</button>
              {isAdmin && <button type="button" onClick={() => { setMobileOpen(false); onOpenAdmin(); }} className="block w-full rounded-xl px-3 py-3 text-left text-[15px] font-medium text-[#2A2F36] hover:bg-white dark:text-[#D1D5DB] dark:hover:bg-white/[0.04]">Admin</button>}
              {!user ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => { setMobileOpen(false); onOpenAuth('signin'); }} className="min-h-[46px] rounded-full border border-[#9CA3AF] px-4 text-sm font-semibold text-[#0F1115] dark:border-[#4B5563] dark:text-[#F3F4F6]">Log in</button>
                  <button type="button" onClick={() => { setMobileOpen(false); onOpenAuth('signup'); }} className="min-h-[46px] rounded-full bg-[#0F1115] px-4 text-sm font-semibold text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115]">Sign up</button>
                </div>
              ) : (
                <button type="button" onClick={() => { setMobileOpen(false); onSignOut(); }} className="mt-3 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#9CA3AF] px-4 text-sm font-semibold text-[#0F1115] dark:border-[#4B5563] dark:text-[#F3F4F6]">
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
