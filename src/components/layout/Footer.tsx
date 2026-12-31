import Link from 'next/link';
import { ArrowRight, Bookmark } from 'lucide-react';
import { ResourceCategory } from '@/types/devvault';

interface FooterProps {
 savedCount: number;
 onJumpCategory: (cat: ResourceCategory) => void;
 onOpenSaved: () => void;
}

const FOOTER_LINKS: { label: string; category: ResourceCategory }[] = [
 { label: 'Courses and docs', category: 'course-docs' },
 { label: 'Books and notes', category: 'handbook' },
 { label: 'GitHub repos', category: 'github-repo' },
 { label: 'Developer tools', category: 'dev-tool' },
];

export function Footer({ savedCount, onJumpCategory, onOpenSaved }: FooterProps) {
 return (
 <footer className="border-t border-[var(--border)] bg-[var(--bg)] px-4 pb-28 pt-16 sm:px-6 sm:pb-16 lg:px-8">
 <div className="mx-auto max-w-7xl">
 <div className="dv-glass dv-halo dv-spotlight relative mb-12 flex flex-col items-start justify-between gap-6 overflow-hidden rounded-[28px] border border-[var(--border)] bg-[var(--surface)] p-6 shadow-stage sm:flex-row sm:items-center sm:p-9">
 <div aria-hidden="true" className="pointer-events-none absolute -right-24 -top-32 h-72 w-72 rounded-full bg-[radial-gradient(circle,rgba(108,123,255,0.35),transparent_65%)] blur-2xl" />
 <div aria-hidden="true" className="pointer-events-none absolute -bottom-36 -left-16 h-64 w-64 rounded-full bg-[radial-gradient(circle,rgba(168,85,247,0.28),transparent_65%)] blur-2xl" />
 <div className="relative">
 <p className="text-sm font-semibold text-[var(--accent)]">Free and open access</p>
 <h2 className="mt-3 max-w-xl text-balance font-display text-2xl font-semibold tracking-[-0.02em] text-[var(--text)] sm:text-3xl">
 Keep useful developer resources in one place.
 </h2>
 <p className="mt-2 max-w-xl text-sm leading-6 text-[var(--text-muted)]">
 Bookmark documentation, follow roadmaps, and return to the resources you use most.
 </p>
 </div>
 <button type="button" onClick={onOpenSaved} className="dv-gradient-primary dv-btn-3d dv-shine tactile-btn group/btn relative inline-flex h-12 items-center gap-2 whitespace-nowrap rounded-2xl px-6 text-sm font-semibold">
 <Bookmark className="h-4 w-4" strokeWidth={1.75} />
 <span className="tabular-nums">Saved resources ({savedCount})</span>
 <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover/btn:translate-x-1" strokeWidth={2} />
 </button>
 </div>

 <div className="flex flex-col justify-between gap-8 border-t border-[var(--border)] pt-8 sm:flex-row sm:items-center">
 <div>
 <div className="flex items-center gap-2">
 <span className="dv-gradient-mark flex h-8 w-8 items-center justify-center rounded-lg text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_8px_18px_-8px_rgba(108,123,255,0.8)]">
 <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" stroke="currentColor" strokeWidth="1.75">
 <path d="M12 2L3 7v10l9 5 9-5V7l-9-5z" />
 <path d="M12 22V12" />
 <path d="M21 7l-9 5-9-5" />
 </svg>
 </span>
 <span className="font-display text-sm font-semibold text-[var(--text)]">DevVault</span>
 </div>
 <p className="mt-2 text-sm text-[var(--text-muted)]">A curated library of tools, repositories, courses, books, and roadmaps.</p>
 </div>

 <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-[var(--text-muted)]">
 <a href="#roadmaps" className="whitespace-nowrap transition-colors duration-150 hover:text-[var(--text)]">Roadmaps</a>
 {FOOTER_LINKS.map((link) => (
 <button key={link.category} type="button" onClick={() => onJumpCategory(link.category)} className="whitespace-nowrap transition-colors duration-150 hover:text-[var(--text)]">{link.label}</button>
 ))}
 <Link href="/projects" className="whitespace-nowrap transition-colors duration-150 hover:text-[var(--text)]">Project hub</Link>
 <Link href="/career/dsa" className="whitespace-nowrap transition-colors duration-150 hover:text-[var(--text)]">Career</Link>
 </div>
 </div>
 </div>
 </footer>
 );
}
