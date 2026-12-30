import Link from 'next/link';
import { ArrowRight, Bookmark } from 'lucide-react';
import { ResourceCategory } from '@/types/devvault';
import { Reveal } from '@/components/motion/Reveal';

interface FooterProps {
  savedCount: number;
  onJumpCategory: (cat: ResourceCategory) => void;
  onOpenSaved: () => void;
}

const FOOTER_LINKS: { label: string; category: ResourceCategory }[] = [
  { label: 'Courses & Docs', category: 'course-docs' },
  { label: 'Books & Notes', category: 'handbook' },
  { label: 'GitHub Repos', category: 'github-repo' },
  { label: 'Dev Tools', category: 'dev-tool' },
];

export function Footer({ savedCount, onJumpCategory, onOpenSaved }: FooterProps) {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--bg)] px-4 pb-28 pt-14 sm:px-6 sm:pb-14 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <div className="relative mb-12 flex flex-col items-start justify-between gap-6 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card sm:flex-row sm:items-center sm:p-10">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--text-muted)]">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                Free &amp; open access
              </span>
              <h2 className="mt-4 max-w-xl text-balance font-display text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">
                Build your personal developer vault today
              </h2>
              <p className="mt-2 max-w-xl text-sm text-[var(--text-muted)]">
                Bookmark your go-to documentation, track roadmaps, and export your curated collection as Markdown or JSON anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSaved}
              className="tactile-btn inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-[var(--primary)] px-5 py-2.5 text-sm font-semibold text-[var(--primary-fg)] transition hover:opacity-90"
            >
              <Bookmark className="h-4 w-4" />
              <span className="tabular-nums">Saved resources ({savedCount})</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>

        <div className="flex flex-col justify-between gap-8 border-t border-[var(--border)] pt-8 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--text)]">
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.9">
                  <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" />
                  <path d="M12 22V12" />
                  <path d="M21 7l-9 5-9-5" />
                </svg>
              </span>
              <span className="font-display text-sm font-bold tracking-[0.06em] text-[var(--text)]">DEVVAULT</span>
            </div>
            <p className="mt-2 text-xs text-[var(--text-muted)]">
              Developer Resource Hub · Roadmaps, Handbooks, Courses, Repos &amp; Dev Tools.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[var(--text-muted)]">
            <a href="#roadmaps" className="whitespace-nowrap transition hover:text-[var(--text)]">
              Roadmaps
            </a>
            {FOOTER_LINKS.map((link) => (
              <button
                key={link.category}
                type="button"
                onClick={() => onJumpCategory(link.category)}
                className="whitespace-nowrap transition hover:text-[var(--text)]"
              >
                {link.label}
              </button>
            ))}
            <Link href="/projects" className="whitespace-nowrap transition hover:text-[var(--text)]">
              Project Hub
            </Link>
            <Link href="/career/dsa" className="whitespace-nowrap transition hover:text-[var(--text)]">
              Career
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
