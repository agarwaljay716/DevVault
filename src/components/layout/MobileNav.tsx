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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-[var(--surface)]/95 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-1.5 backdrop-blur-xl md:hidden"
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
              className={`relative flex min-h-[50px] flex-col items-center justify-center gap-1 rounded-xl px-1 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'font-semibold text-[var(--text)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              <span
                className={`relative inline-flex h-7 w-9 items-center justify-center rounded-lg ${
                  isActive ? 'bg-[var(--surface-2)] text-[var(--accent)]' : ''
                }`}
              >
                <Icon className={`h-4 w-4 ${isSaved && savedCount > 0 ? 'fill-[var(--accent)] text-[var(--accent)]' : ''}`} />
                {isSaved && savedCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-[16px] items-center justify-center rounded-full bg-[var(--primary)] px-1 text-[10px] font-bold leading-4 text-[var(--primary-fg)]">
                    {savedCount > 99 ? '99+' : savedCount}
                  </span>
                )}
              </span>
              <span className="leading-none">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
