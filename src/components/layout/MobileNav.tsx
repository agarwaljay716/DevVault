'use client';

import { Bookmark, BookOpen, Compass, Home, Route } from 'lucide-react';
import { motion } from 'framer-motion';
import { SPRING } from '@/lib/motion';

export type MobileSection = 'home' | 'explorer' | 'books' | 'roadmaps';

interface MobileNavProps {
  active: MobileSection;
  savedCount: number;
  onHome: () => void;
  onExplore: () => void;
  onBooks: () => void;
  onRoadmaps: () => void;
  onSaved: () => void;
}

const items = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'explorer', label: 'Explore', icon: Compass },
  { id: 'books', label: 'Books', icon: BookOpen },
  { id: 'roadmaps', label: 'Roadmaps', icon: Route },
  { id: 'saved', label: 'Saved', icon: Bookmark },
] as const;

/** Floating glass bottom bar with a springy active pill that glides between tabs. */
export function MobileNav({ active, savedCount, onHome, onExplore, onBooks, onRoadmaps, onSaved }: MobileNavProps) {
  const handlers: Record<(typeof items)[number]['id'], () => void> = {
    home: onHome,
    explorer: onExplore,
    books: onBooks,
    roadmaps: onRoadmaps,
    saved: onSaved,
  };

  return (
    <nav
      className="fixed inset-x-3 bottom-[max(env(safe-area-inset-bottom),0.75rem)] z-40 lg:hidden"
      aria-label="Mobile navigation"
    >
      <div className="dv-glass dv-halo mx-auto grid max-w-lg grid-cols-5 gap-1 rounded-[26px] p-1.5 shadow-float">
        {items.map(({ id, label, icon: Icon }) => {
          const isActive = id !== 'saved' && active === id;
          const isSaved = id === 'saved';
          return (
            <button
              key={id}
              type="button"
              onClick={handlers[id]}
              aria-current={isActive ? 'page' : undefined}
              aria-label={isSaved ? `Saved, ${savedCount} items` : label}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 overflow-hidden rounded-[20px] px-1 text-xs font-medium transition-colors duration-200 ${
                isActive
                  ? 'font-semibold text-[var(--text)]'
                  : 'text-[var(--text-muted)] active:text-[var(--text)]'
              }`}
            >
              {isActive && (
                <motion.span
                  layoutId="mobile-nav-active"
                  transition={SPRING.tactile}
                  className="absolute inset-0 rounded-[20px] border border-[rgba(99,102,241,0.28)] bg-[linear-gradient(135deg,rgba(108,123,255,0.22),rgba(168,85,247,0.14))] shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_8px_18px_-10px_rgba(99,102,241,0.7)]"
                  aria-hidden="true"
                />
              )}
              <span className={`relative inline-flex h-6 items-center justify-center transition-transform duration-200 ${isActive ? 'scale-110 text-[var(--accent)]' : ''}`}>
                <Icon className={`h-[18px] w-[18px] ${isSaved && savedCount > 0 ? 'fill-[var(--accent)] text-[var(--accent)]' : ''}`} strokeWidth={isActive ? 2.25 : 1.75} />
                {isSaved && savedCount > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 inline-flex min-w-[16px] items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[10px] font-bold leading-4 text-[var(--primary-fg)] shadow-[0_4px_10px_-4px_rgba(99,102,241,0.9)]">
                    {savedCount > 99 ? '99+' : savedCount}
                  </span>
                )}
              </span>
              <span className="relative leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
