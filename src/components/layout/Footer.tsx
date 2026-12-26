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
    <footer className="border-t border-[#D5DAE0] bg-[#F2F4F7] px-4 pb-28 pt-12 sm:px-6 sm:pb-12 lg:px-8 dark:border-[#343B45] dark:bg-[#0F1115]">
      <div className="mx-auto max-w-7xl">
        <Reveal>
          <div className="relative mb-12 flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[28px] border border-dv-border bg-dv-surface p-6 shadow-[0_18px_50px_-35px_rgba(17,21,27,.35)] sm:flex-row sm:items-center sm:p-10 dark:border-[#343B45] dark:bg-[linear-gradient(180deg,#1A1E24_0%,#12151A_100%)] dark:shadow-none">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_20%,rgba(156,163,175,0.12),transparent_40%)] dark:bg-[radial-gradient(circle_at_15%_20%,rgba(243,244,246,0.08),transparent_40%)]" />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#D5DAE0] bg-[#F2F4F7] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#555D67] dark:border-[#4B5563] dark:bg-[#F3F4F6]/10 dark:text-[#D1D5DB]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#9CA3AF]" />
                Free forever
              </span>
              <h2 className="mt-4 max-w-xl text-balance font-display text-2xl font-bold tracking-tight text-dv-text dark:text-dv-text-dark sm:text-3xl">
                Build your personal developer vault today
              </h2>
              <p className="mt-2 max-w-xl text-sm font-medium text-dv-muted dark:text-dv-muted-dark">
                Bookmark your go-to documentation and export your curated collection as Markdown or JSON anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSaved}
              className="relative inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-[#202831] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#11151B] dark:bg-[#F3F4F6] dark:text-[#0F1115] dark:hover:bg-white"
            >
              <Bookmark className="h-4 w-4" />
              <span className="tabular-nums">Saved resources ({savedCount})</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>

        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#9CA3AF] dark:border-[#4B5563] bg-dv-bg dark:bg-dv-surface-dark text-dv-text dark:text-dv-text-dark">
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.8">
                  <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" />
                  <path d="M12 22V12" />
                  <path d="M21 7l-9 5-9-5" />
                </svg>
              </span>
              <span className="font-display text-base font-bold text-dv-text dark:text-dv-text-dark">DevVault</span>
            </div>
            <p className="mt-2 text-xs font-medium text-dv-muted dark:text-dv-muted-dark">
              Developer Resource Hub — Roadmaps, Handbooks, Courses, Repos &amp; Dev Tools.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-dv-muted dark:text-dv-muted-dark">
            <a href="#roadmaps" className="whitespace-nowrap transition hover:text-[#0F1115] dark:hover:text-[#F3F4F6]">Language Roadmaps</a>
            {FOOTER_LINKS.map((link) => (
              <button key={link.category} type="button" onClick={() => onJumpCategory(link.category)} className="whitespace-nowrap transition hover:text-[#0F1115] dark:hover:text-[#F3F4F6]">
                {link.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
