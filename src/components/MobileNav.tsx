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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#D5DAE0] bg-[#FAFBFC]/95 pb-[max(env(safe-area-inset-bottom),0.5rem)] pt-2 backdrop-blur-xl dark:border-[#2A2F36] dark:bg-[#0F1115]/95 md:hidden"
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
                isActive ? 'text-[#0F1115] dark:text-[#F3F4F6]' : 'text-[#4B5563] dark:text-[#9CA3AF] hover:text-[#0F1115] dark:hover:text-[#F3F4F6]'
              }`}
            >
              <span className={`relative inline-flex h-8 w-8 items-center justify-center rounded-full ${isActive ? 'bg-[#E5E7EB] dark:bg-[#2A2F36]' : ''}`}>
                <Icon className={`h-5 w-5 ${isSaved && savedCount > 0 ? 'fill-current' : ''}`} />
                {isSaved && savedCount > 0 && (
                  <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-[#0F1115] text-[#F3F4F6] dark:bg-[#F3F4F6] dark:text-[#0F1115] px-1 text-[10px] font-bold leading-4 text-[#0F1115]">
                    {savedCount > 99 ? '99+' : savedCount}
                  </span>
                )}
              </span>
              <span className="leading-none">{label}</span>
              {isActive && <span className="absolute top-1 h-1 w-1 rounded-full bg-[#0F1115] dark:bg-[#F3F4F6]" />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}

