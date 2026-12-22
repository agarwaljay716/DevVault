import { MouseEvent, useState } from 'react';
import { Bookmark, LogOut, Menu, Moon, Search, ShieldCheck, Sun, X } from 'lucide-react';
import { PublicUser, ResourceCategory, ThemeMode } from '../types/devvault';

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

  const scrollToSection = (id: string) => {
    setMobileOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-900/[0.06] bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-slate-950/80">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <a
          href="#top"
          className="flex shrink-0 items-center gap-2.5 text-ink-950 transition-opacity hover:opacity-85 dark:text-white"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-vault-blue to-vault-indigo text-white shadow-pill">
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
          <span className="whitespace-nowrap text-lg font-extrabold tracking-tight">
            DevVault
          </span>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-5 text-sm font-semibold text-ink-700 dark:text-slate-300 xl:flex">
          <button
            type="button"
            onClick={onOpenBooks}
            className="whitespace-nowrap transition-colors hover:text-vault-blue dark:hover:text-sky-300"
          >
            Books &amp; PDFs
          </button>
          <button
            type="button"
            onClick={() => scrollToSection('roadmaps')}
            className="whitespace-nowrap transition-colors hover:text-vault-blue dark:hover:text-sky-300"
          >
            Roadmaps
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-vault-blue/20 bg-vault-soft px-3 py-2 text-xs font-semibold text-vault-blue hover:border-vault-blue/50 dark:border-sky-300/20 dark:bg-slate-800 dark:text-sky-200"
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
            className="whitespace-nowrap transition-colors hover:text-vault-blue dark:hover:text-sky-300"
          >
            Courses &amp; Docs
          </button>
          <button
            type="button"
            onClick={() => {
              onQuickCategory('handbook');
              scrollToSection('explorer');
            }}
            className="whitespace-nowrap transition-colors hover:text-vault-blue dark:hover:text-sky-300"
          >
            Notes &amp; Books
          </button>
          <button
            type="button"
            onClick={() => {
              onQuickCategory('github-repo');
              scrollToSection('explorer');
            }}
            className="whitespace-nowrap transition-colors hover:text-vault-blue dark:hover:text-sky-300"
          >
            Repos
          </button>
          <button
            type="button"
            onClick={() => {
              onQuickCategory('dev-tool');
              scrollToSection('explorer');
            }}
            className="whitespace-nowrap transition-colors hover:text-vault-blue dark:hover:text-sky-300"
          >
            Dev Tools
          </button>
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenSearch}
            className="tactile-btn hidden items-center gap-2 whitespace-nowrap rounded-full border border-slate-900/10 bg-slate-50/90 px-3 py-1.5 text-xs font-semibold text-ink-600 hover:border-vault-blue/40 hover:bg-white hover:text-ink-950 dark:border-white/15 dark:bg-slate-900 dark:text-slate-300 sm:inline-flex"
            aria-label="Quick search resources"
          >
            <Search className="h-3.5 w-3.5" />
            <span>Search</span>
            <kbd className="rounded bg-white px-1.5 py-0.5 font-mono text-[11px] text-ink-500 shadow-sm ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:ring-white/10">
              ⌘K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenSearch}
            className="tactile-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-900/10 text-ink-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-slate-800 sm:hidden"
            aria-label="Search resources"
          >
            <Search className="h-4 w-4" />
          </button>

          {/* Dark Mode Wipe Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="theme-toggle tactile-btn inline-flex h-9 items-center gap-2 whitespace-nowrap rounded-full border border-vault-blue/25 bg-vault-soft px-3 text-xs font-bold text-vault-blue shadow-sm hover:border-vault-blue/60 hover:shadow-pill dark:border-sky-300/30 dark:bg-slate-800 dark:text-sky-200"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? (
              <>
                <Sun className="theme-toggle-icon h-4 w-4 text-amber-300" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="theme-toggle-icon h-4 w-4 text-vault-blue" />
                <span>Dark</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSaved}
            className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-900/10 bg-white px-3 py-2 text-xs font-semibold text-ink-900 hover:border-vault-blue/40 hover:bg-vault-ice/60 dark:border-white/15 dark:bg-slate-900 dark:text-white sm:px-3.5"
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${
                savedCount > 0 ? 'fill-vault-blue text-vault-blue' : 'text-ink-500 dark:text-slate-400'
              }`}
            />
            <span>Saved</span>
            <span
              className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                savedCount > 0
                  ? 'bg-vault-blue text-white'
                  : 'bg-slate-100 text-ink-600 dark:bg-slate-800 dark:text-slate-300'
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
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="tactile-btn inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-vault-blue px-4 py-2 text-xs font-semibold text-white shadow-pill hover:bg-vault-indigo"
              >
                <span>Sign Up Free</span>
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <div className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-slate-900/10 bg-slate-50/90 py-1 pl-1.5 pr-3 text-xs font-bold text-ink-900 dark:border-white/15 dark:bg-slate-900 dark:text-white">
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
                className="tactile-btn inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-900/10 text-ink-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600 dark:border-white/15 dark:text-slate-300 dark:hover:bg-rose-950/40"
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
            className="tactile-btn inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-900/10 text-ink-700 hover:bg-slate-50 dark:border-white/15 dark:text-slate-200 dark:hover:bg-slate-800 xl:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-900/[0.06] bg-white px-4 pb-5 pt-3 dark:border-white/10 dark:bg-slate-950 xl:hidden">
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              onClick={() => scrollToSection('roadmaps')}
              className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-900"
            >
              Programming Roadmaps
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenBooks();
              }}
              className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-900"
            >
              Books &amp; PDFs
            </button>
            <button
              type="button"
              onClick={() => {
                onQuickCategory('course-docs');
                scrollToSection('explorer');
              }}
              className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-900"
            >
              Free Courses &amp; Docs
            </button>
            <button
              type="button"
              onClick={() => {
                onQuickCategory('handbook');
                scrollToSection('explorer');
              }}
              className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-900"
            >
              Books, Notes &amp; Handbooks
            </button>
            <button
              type="button"
              onClick={() => {
                onQuickCategory('github-repo');
                scrollToSection('explorer');
              }}
              className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-900"
            >
              Useful GitHub Repos
            </button>
            <button
              type="button"
              onClick={() => {
                onQuickCategory('dev-tool');
                scrollToSection('explorer');
              }}
              className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-ink-900 hover:bg-slate-50 dark:text-slate-100 dark:hover:bg-slate-900"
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
                className="rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-vault-blue hover:bg-vault-soft dark:text-sky-300 dark:hover:bg-slate-900"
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
                  className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-ink-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"
                >
                  Log In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onOpenAuth('signup');
                  }}
                  className="whitespace-nowrap rounded-full bg-vault-blue px-4 py-2.5 text-sm font-semibold text-white shadow-pill"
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
        </div>
      )}
    </header>
  );
}
