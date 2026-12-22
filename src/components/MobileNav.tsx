import { Bookmark, BookOpen, Compass, Home, Route } from 'lucide-react';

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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-900/10 bg-white/95 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur-xl dark:border-white/10 dark:bg-[#050814]/95 md:hidden"
      aria-label="Mobile navigation"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 gap-1 px-2">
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
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-semibold transition-colors ${
                isActive
                  ? 'text-[#2A2F36] dark:text-[#D1D5DB]'
                  : 'text-ink-500 hover:text-ink-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              <span className={`relative inline-flex h-8 w-8 items-center justify-center rounded-full ${isActive ? 'bg-[#F3F4F6] dark:bg-[#D1D5DB]/10' : ''}`}>
                <Icon className={`h-5 w-5 ${isSaved && savedCount > 0 ? 'fill-current' : ''}`} />
                {isSaved && savedCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#0F1115] px-1 text-[10px] font-bold leading-4 text-white dark:bg-[#F3F4F6] dark:text-[#0F1115]">
                    {savedCount > 99 ? '99+' : savedCount}
                  </span>
                )}
              </span>
              <span className="leading-none">{label}</span>
              {isActive && <span className="absolute top-1 h-1 w-1 rounded-full bg-[#0F1115] dark:bg-[#D1D5DB]" />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

