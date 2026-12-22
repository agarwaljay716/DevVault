import { MouseEvent, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Bookmark, LogOut, Menu, Moon, Search, ShieldCheck, Sun, X } from 'lucide-react';
import { PublicUser, ResourceCategory, ThemeMode } from '../types/devvault';
import { Magnetic } from './motion/Magnetic';

interface NavbarProps {
  user: PublicUser | null;
  theme: ThemeMode;
  onToggleTheme: (e: MouseEvent<HTMLButtonElement>) => void;
  savedCount: number;
  onOpenSaved: () => void;
  onOpenSearch: () => void;
  isAdmin: boolean;
  onOpenAdmin: () => void;
  onOpenAuth: (mode: 'signin' | 'signup') => void;
  onSignOut: () => void;
  onQuickCategory: (category: ResourceCategory) => void;
  onOpenBooks: () => void;
}

const NAV_LINK_CLASS =
  'group relative whitespace-nowrap py-1 text-sm font-semibold text-ink-600 transition-colors hover:text-ink-950 dark:text-slate-300 dark:hover:text-white';

export function Navbar({
  user,
  theme,
  onToggleTheme,
  savedCount,
  onOpenSaved,
  onOpenSearch,
  isAdmin,
  onOpenAdmin,
  onOpenAuth,
  onSignOut,
  onQuickCategory,
  onOpenBooks,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, restDelta: 0.001 });

  const scrollToSection = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-900/[0.06] bg-white/80 backdrop-blur-xl dark:border-white/[0.08] dark:bg-[#050814]/80">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <a
          href="#top"
          className="group flex shrink-0 items-center gap-2.5 text-ink-950 transition-opacity hover:opacity-90 dark:text-white"
          aria-label="DevVault home"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-vault-blue via-indigo-500 to-cyan-400 text-white shadow-[0_10px_28px_-8px_rgba(34,211,238,0.7)] transition-transform duration-300 group-hover:scale-105">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-5 w-5"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" />
              <path d="M12 22V12" />
              <path d="M21 7l-9 5-9-5" />
            </svg>
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-display whitespace-nowrap text-lg font-bold tracking-tight">
              DevVault
            </span>
            <span className="mt-0.5 hidden text-[9px] font-bold uppercase tracking-[0.22em] text-ink-400 dark:text-slate-500 sm:block">
              resource os
            </span>
          </span>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 xl:flex" aria-label="Primary">
          <button type="button" onClick={onOpenBooks} className={NAV_LINK_CLASS}>
            Books &amp; PDFs
            <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-gradient-to-r from-vault-blue to-cyan-400 transition-all duration-300 group-hover:w-full" />
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('roadmaps')}
            className={NAV_LINK_CLASS}
          >
            Roadmaps
            <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-gradient-to-r from-vault-blue to-cyan-400 transition-all duration-300 group-hover:w-full" />
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-vault-blue/20 bg-vault-soft px-3 py-2 text-xs font-semibold text-vault-blue hover:border-vault-blue/50 dark:border-cyan-300/20 dark:bg-cyan-300/10 dark:text-cyan-200"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Admin</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onQuickCategory('course-docs');
              scrollToSection('explorer');
            }}
            className={NAV_LINK_CLASS}
          >
            Courses &amp; Docs
            <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-gradient-to-r from-vault-blue to-cyan-400 transition-all duration-300 group-hover:w-full" />
          </button>
          <button
            type="button"
            onClick={() => {
              onQuickCategory('handbook');
              scrollToSection('explorer');
            }}
            className={NAV_LINK_CLASS}
          >
            Notes &amp; Books
            <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-gradient-to-r from-vault-blue to-cyan-400 transition-all duration-300 group-hover:w-full" />
          </button>
          <button
            type="button"
            onClick={() => {
              onQuickCategory('github-repo');
              scrollToSection('explorer');
            }}
            className={NAV_LINK_CLASS}
          >
            Repos
            <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-gradient-to-r from-vault-blue to-cyan-400 transition-all duration-300 group-hover:w-full" />
          </button>
          <button
            type="button"
            onClick={() => {
              onQuickCategory('dev-tool');
              scrollToSection('explorer');
            }}
            className={NAV_LINK_CLASS}
          >
            Dev Tools
            <span className="absolute -bottom-0.5 left-0 h-px w-0 bg-gradient-to-r from-vault-blue to-cyan-400 transition-all duration-300 group-hover:w-full" />
          </button>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="tactile-btn hidden items-center gap-2 whitespace-nowrap rounded-full border border-slate-900/10 bg-slate-50/90 px-3 py-1.5 text-xs font-semibold text-ink-600 hover:border-vault-blue/40 hover:bg-white hover:text-ink-950 dark:border-white/10 dark:bg-white/[0.05] dark:text-slate-300 dark:hover:border-cyan-300/40 dark:hover:bg-white/[0.08] dark:hover:text-white sm:inline-flex"
            aria-label="Quick search resources"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
            <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-ink-500 shadow-sm ring-1 ring-slate-200 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="tactile-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-900/10 text-ink-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.08] sm:hidden"
            aria-label="Search resources"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Dark Mode Wipe Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="theme-toggle tactile-btn inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full border border-vault-blue/25 bg-vault-soft px-3 text-xs font-bold text-vault-blue shadow-sm hover:border-vault-blue/60 hover:shadow-pill dark:border-cyan-300/25 dark:bg-cyan-300/10 dark:text-cyan-200"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="theme-toggle-icon h-4 w-4 text-amber-300" />
                <span className="hidden sm:inline">Light</span>
              </>
            ) : (
              <>
                <Moon className="theme-toggle-icon h-4 w-4 text-vault-blue" />
                <span className="hidden sm:inline">Dark</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSaved}
            className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-900/10 bg-white px-3 py-2 text-xs font-semibold text-ink-900 hover:border-vault-blue/40 hover:bg-vault-ice/60 dark:border-white/10 dark:bg-white/[0.05] dark:text-white dark:hover:border-cyan-300/40 dark:hover:bg-white/[0.08] sm:px-3.5"
            aria-label={`Open saved vault, ${savedCount} saved`}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${
                savedCount > 0
                  ? 'fill-vault-blue text-vault-blue dark:fill-cyan-300 dark:text-cyan-300'
                  : 'text-ink-500 dark:text-slate-400'
              }`}
            />
            <span className="hidden sm:inline">Saved</span>
            <span
              className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                savedCount > 0
                  ? 'bg-vault-blue text-white dark:bg-cyan-400 dark:text-slate-950'
                  : 'bg-slate-100 text-ink-600 dark:bg-white/10 dark:text-slate-300'
              }`}
            >
              {savedCount}
            </span>
          </button>

          {!user ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="whitespace-nowrap rounded-full px-3 py-2 text-xs font-semibold text-ink-700 transition-colors hover:text-vault-blue dark:text-slate-300 dark:hover:text-white"
              >
                Log In
              </button>
              <Magnetic strength={3}>
                <button
                  type="button"
                  onClick={() => onOpenAuth('signup')}
                  className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-vault-blue to-cyan-500 px-4 py-2 text-xs font-bold text-white shadow-pill hover:brightness-110"
                >
                  <span>Sign Up Free</span>
                </button>
              </Magnetic>
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <div className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-slate-900/10 bg-slate-50/90 py-1 pl-1.5 pr-3 text-xs font-bold text-ink-900 dark:border-white/10 dark:bg-white/[0.05] dark:text-white">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="h-6 w-6 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-extrabold text-white ${user.avatarColor}`}
                  >
                    {user.name
                      .split(' ')
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((p) => p[0]?.toUpperCase() ?? '')
                      .join('')}
                  </span>
                )}
                <span className="max-w-[90px] truncate">{user.name.split(' ')[0]}</span>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="tactile-btn inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 text-ink-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-white/10 dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/40"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="tactile-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-900/10 text-ink-700 hover:bg-slate-50 dark:border-white/10 dark:text-slate-200 dark:hover:bg-white/[0.08] xl:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Scroll progress */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-[2px] origin-left bg-gradient-to-r from-vault-blue via-cyan-400 to-violet-500"
        style={{ scaleX: progress }}
      />

      {/* Mobile & Tablet Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-slate-900/[0.06] bg-white dark:border-white/10 dark:bg-[#070c1c] xl:hidden"
          >
            <div className="flex flex-col gap-1 px-4 pb-5 pt-3">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenSearch();
                }}
                className="mb-2 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-left text-sm font-semibold text-ink-700 dark:border-white/10 dark:bg-white/[0.04] dark:text-slate-200"
              >
                <Search className="h-4 w-4 text-vault-blue dark:text-cyan-300" />
                Quick search
                <kbd className="ml-auto rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-ink-500 ring-1 ring-slate-200 dark:bg-white/10 dark:text-slate-300 dark:ring-white/10">
                  ⌘K
                </kbd>
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('roadmaps')}
                className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-white/[0.05]"
              >
                Programming Roadmaps
              </button>
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenBooks();
                }}
                className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-white/[0.05]"
              >
                Books &amp; PDFs
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickCategory('course-docs');
                  scrollToSection('explorer');
                }}
                className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-white/[0.05]"
              >
                Free Courses &amp; Docs
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickCategory('handbook');
                  scrollToSection('explorer');
                }}
                className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-white/[0.05]"
              >
                Books, Notes &amp; Handbooks
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickCategory('github-repo');
                  scrollToSection('explorer');
                }}
                className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-white/[0.05]"
              >
                Useful GitHub Repos
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickCategory('dev-tool');
                  scrollToSection('explorer');
                }}
                className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-white/[0.05]"
              >
                Developer Tools Directory
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAdmin();
                  }}
                  className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-vault-blue hover:bg-vault-soft dark:text-cyan-300 dark:hover:bg-white/[0.05]"
                >
                  Resource Admin
                </button>
              )}
              {!user ? (
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAuth('signin');
                    }}
                    className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-900 dark:border-white/15 dark:bg-white/[0.05] dark:text-white"
                  >
                    Log In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      onOpenAuth('signup');
                    }}
                    className="whitespace-nowrap rounded-full bg-gradient-to-r from-vault-blue to-cyan-500 px-4 py-2.5 text-sm font-bold text-white shadow-pill"
                  >
                    Sign Up Free
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onSignOut();
                  }}
                  className="mt-2 inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm font-semibold text-rose-700 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Sign Out ({user.name.split(' ')[0]})</span>
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
