import { ArrowRight, Bookmark } from 'lucide-react';
import { ResourceCategory } from '../types/devvault';
import { Reveal } from './motion/Reveal';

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

export function Footer({
  savedCount,
  onJumpCategory,
  onOpenSaved,
}: FooterProps) {
  return (
    <footer className="border-t border-slate-900/[0.06] bg-white/70 px-4 py-12 dark:border-white/[0.08] dark:bg-[#040711] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Top CTA Banner */}
        <Reveal>
          <div className="hero-shell relative mb-12 flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[28px] p-6 sm:flex-row sm:items-center sm:p-10">
            <div className="hero-grid-overlay" aria-hidden="true" />
            <div className="relative">
              <span className="inline-flex items-center gap-2 rounded-full border border-cyan-300/20 bg-white/[0.06] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-200">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                Free forever
              </span>
              <h2 className="mt-4 max-w-xl text-balance font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
                Build your personal developer vault today
              </h2>
              <p className="mt-2 max-w-xl text-sm font-medium text-slate-300">
                Bookmark your go-to documentation and export your curated collection as
                Markdown or JSON anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenSaved}
              className="tactile-btn relative inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-blue-500 to-cyan-400 px-5 py-2.5 text-sm font-bold text-white shadow-[0_14px_36px_-10px_rgba(34,211,238,0.7)] hover:brightness-110"
            >
              <Bookmark className="h-4 w-4" />
              <span className="tabular-nums">Saved ({savedCount})</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </Reveal>

        {/* Footer Links */}
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-vault-blue via-indigo-500 to-cyan-400 text-white">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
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
              <span className="font-display text-base font-bold text-ink-950 dark:text-white">
                DevVault
              </span>
            </div>
            <p className="mt-2 text-xs font-medium text-ink-500 dark:text-slate-400">
              Developer Resource Hub — Roadmaps, Handbooks, Courses, Repos &amp; Dev Tools.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-ink-600 dark:text-slate-300">
            <a href="#roadmaps" className="whitespace-nowrap hover:text-vault-blue dark:hover:text-cyan-300">
              Language Roadmaps
            </a>
            {FOOTER_LINKS.map((link) => (
              <button
                key={link.category}
                type="button"
                onClick={() => onJumpCategory(link.category)}
                className="whitespace-nowrap hover:text-vault-blue dark:hover:text-cyan-300"
              >
                {link.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
