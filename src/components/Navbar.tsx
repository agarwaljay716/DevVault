import { MouseEvent, useState } from 'react';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Bookmark, LogOut, Menu, Search, ShieldCheck, X } from 'lucide-react';
import { PublicUser, ThemeMode } from '../types/devvault';

interface NavbarProps {
  user: PublicUser | null;
  theme: ThemeMode;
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

export function Navbar({
  user,
  savedCount,
  onOpenSaved,
  onOpenSearch,
  isAdmin,
  onOpenAdmin,
  onOpenAuth,
  onSignOut,
  onNavigate,
}: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 26, restDelta: 0.001 });

  const go = (section: 'home' | 'explorer' | 'collections' | 'categories') => {
    setMobileOpen(false);
    onNavigate(section);
  };

  const linkClass =
    'text-sm font-medium text-[#9CA3AF] transition-colors hover:text-[#F3F4F6]';

  return (
    <header className="sticky top-0 z-50 border-b border-[#2A2F36]/90 bg-[#0F1115]/82 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => go('home')}
          className="group flex items-center gap-3 text-[#F3F4F6]"
          aria-label="DevVault home"
        >
          <span className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-[#4B5563] bg-[#171A1F] text-[#F3F4F6] shadow-[0_0_0_1px_rgba(243,244,246,0.04)]">
            <svg viewBox="0 0 24 24" fill="none" className="h-4.5 w-4.5" stroke="currentColor" strokeWidth="1.8">
              <path d="M12 3 4.5 7.2v9.6L12 21l7.5-4.2V7.2L12 3Z" />
              <path d="M12 21v-9" />
              <path d="m19.5 7.2-7.5 4.8-7.5-4.8" />
            </svg>
          </span>
          <span className="font-display text-[1.05rem] font-semibold tracking-[0.08em]">DEVVAULT</span>
        </button>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          <button type="button" onClick={() => go('home')} className={linkClass}>Home</button>
          <button type="button" onClick={() => go('explorer')} className={linkClass}>Explore</button>
          <button type="button" onClick={() => go('categories')} className={linkClass}>Categories</button>
          <button type="button" onClick={() => go('collections')} className={linkClass}>Collections</button>
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenSearch}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#2A2F36] text-[#D1D5DB] transition hover:border-[#4B5563] hover:bg-white/[0.04] hover:text-[#F3F4F6]"
            aria-label="Search resources"
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={onOpenSaved}
            className="hidden h-10 items-center gap-2 rounded-full border border-[#2A2F36] px-3.5 text-sm font-medium text-[#D1D5DB] transition hover:border-[#4B5563] hover:bg-white/[0.04] hover:text-[#F3F4F6] sm:inline-flex"
            aria-label={`Saved resources: ${savedCount}`}
          >
            <Bookmark className={`h-4 w-4 ${savedCount > 0 ? 'fill-[#F3F4F6] text-[#F3F4F6]' : ''}`} />
            <span className="tabular-nums">{savedCount}</span>
          </button>

          {isAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hidden h-10 items-center gap-2 rounded-full border border-[#4B5563] bg-[#171A1F] px-3.5 text-sm font-medium text-[#F3F4F6] transition hover:bg-[#2A2F36] lg:inline-flex"
            >
              <ShieldCheck className="h-4 w-4" />
              Admin
            </button>
          )}

          {!user ? (
            <div className="hidden items-center gap-2 md:flex">
              <button
                type="button"
                onClick={() => onOpenAuth('signin')}
                className="h-10 rounded-full px-4 text-sm font-medium text-[#D1D5DB] transition hover:text-[#F3F4F6]"
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => onOpenAuth('signup')}
                className="inline-flex h-10 items-center rounded-full bg-[#F3F4F6] px-5 text-sm font-semibold text-[#0F1115] transition hover:bg-white"
              >
                Sign up
              </button>
            </div>
          ) : (
            <div className="hidden items-center gap-2 md:flex">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#2A2F36] bg-[#171A1F] py-1.5 pl-1.5 pr-3 text-sm text-[#F3F4F6]">
                {user.avatarUrl ? (
                  <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="h-7 w-7 rounded-full object-cover" />
                ) : (
                  <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[10px] font-bold text-white ${user.avatarColor}`}>
                    {user.name.split(' ').filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('')}
                  </span>
                )}
                <span className="max-w-[100px] truncate font-medium">{user.name.split(' ')[0]}</span>
              </div>
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#2A2F36] text-[#9CA3AF] transition hover:border-[#4B5563] hover:text-[#F3F4F6]"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#2A2F36] text-[#D1D5DB] transition hover:bg-white/[0.04] md:hidden"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      <motion.div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-px origin-left bg-gradient-to-r from-[#4B5563] via-[#D1D5DB] to-[#4B5563]"
        style={{ scaleX: progress }}
      />

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-[#2A2F36] bg-[#0F1115] md:hidden"
          >
            <div className="flex flex-col gap-1 px-4 py-4">
              {(['home', 'explorer', 'categories', 'collections'] as const).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => go(item)}
                  className="rounded-xl px-3 py-3 text-left text-[15px] font-medium capitalize text-[#D1D5DB] transition hover:bg-white/[0.04] hover:text-[#F3F4F6]"
                >
                  {item}
                </button>
              ))}
              <div className="my-2 h-px bg-[#2A2F36]" />
              <button type="button" onClick={() => { setMobileOpen(false); onOpenSaved(); }} className="rounded-xl px-3 py-3 text-left text-[15px] font-medium text-[#D1D5DB] hover:bg-white/[0.04]">
                Saved ({savedCount})
              </button>
              {isAdmin && (
                <button type="button" onClick={() => { setMobileOpen(false); onOpenAdmin(); }} className="rounded-xl px-3 py-3 text-left text-[15px] font-medium text-[#D1D5DB] hover:bg-white/[0.04]">
                  Admin
                </button>
              )}
              {!user ? (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => { setMobileOpen(false); onOpenAuth('signin'); }} className="min-h-[46px] rounded-full border border-[#4B5563] px-4 text-sm font-semibold text-[#F3F4F6]">Log in</button>
                  <button type="button" onClick={() => { setMobileOpen(false); onOpenAuth('signup'); }} className="min-h-[46px] rounded-full bg-[#F3F4F6] px-4 text-sm font-semibold text-[#0F1115]">Sign up</button>
                </div>
              ) : (
                <button type="button" onClick={() => { setMobileOpen(false); onSignOut(); }} className="mt-3 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border border-[#4B5563] px-4 text-sm font-semibold text-[#F3F4F6]">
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
