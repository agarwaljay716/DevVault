import { Bookmark } from 'lucide-react';
import { ResourceCategory } from '../types/devvault';

interface FooterProps {
  savedCount: number;
  onJumpCategory: (cat: ResourceCategory) => void;
  onOpenSaved: () => void;
}

export function Footer({
  savedCount,
  onJumpCategory,
  onOpenSaved,
}: FooterProps) {
  return (
    <footer className="border-t border-slate-900/[0.06] bg-white px-4 py-12 dark:border-white/10 dark:bg-slate-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        {/* Top CTA Banner */}
        <div className="hero-mesh mb-12 flex flex-col items-start justify-between gap-6 rounded-[28px] border border-white/80 p-6 shadow-spatial dark:border-white/10 sm:flex-row sm:items-center sm:p-10">
          <div>
            <h2 className="text-balance text-2xl font-extrabold tracking-tight text-ink-950 dark:text-white sm:text-3xl">
              Build your personal developer vault today
            </h2>
            <p className="mt-1.5 max-w-xl text-sm font-medium text-ink-600 dark:text-slate-300">
              Bookmark your go-to documentation and export your
              curated collection as Markdown or JSON anytime.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={onOpenSaved}
              className="tactile-btn inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-white bg-white px-5 py-2.5 text-sm font-semibold text-ink-900 shadow-sm hover:border-vault-blue/40 dark:border-white/15 dark:bg-slate-900 dark:text-white"
            >
              <Bookmark className="h-4 w-4 text-vault-blue dark:text-sky-400" />
              <span className="tabular-nums">Saved ({savedCount})</span>
            </button>
          </div>
        </div>

        {/* Footer Links */}
        <div className="flex flex-col justify-between gap-8 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-vault-blue to-vault-indigo text-white">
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
              <span className="text-base font-extrabold text-ink-950 dark:text-white">
                DevVault
              </span>
            </div>
            <p className="mt-2 text-xs font-medium text-ink-500 dark:text-slate-400">
              Developer Resource Hub — Roadmaps, Handbooks, Courses, Repos &amp; Dev Tools.
            </p>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 text-xs font-semibold text-ink-600 dark:text-slate-300">
            <a href="#roadmaps" className="whitespace-nowrap hover:text-vault-blue dark:hover:text-sky-300">
              Language Roadmaps
            </a>
            <button
              type="button"
              onClick={() => onJumpCategory('course-docs')}
              className="whitespace-nowrap hover:text-vault-blue dark:hover:text-sky-300"
            >
              Courses &amp; Docs
            </button>
            <button
              type="button"
              onClick={() => onJumpCategory('handbook')}
              className="whitespace-nowrap hover:text-vault-blue dark:hover:text-sky-300"
            >
              Books &amp; Notes
            </button>
            <button
              type="button"
              onClick={() => onJumpCategory('github-repo')}
              className="whitespace-nowrap hover:text-vault-blue dark:hover:text-sky-300"
            >
              GitHub Repos
            </button>
            <button
              type="button"
              onClick={() => onJumpCategory('dev-tool')}
              className="whitespace-nowrap hover:text-vault-blue dark:hover:text-sky-300"
            >
              Dev Tools
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
