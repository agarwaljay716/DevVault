import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ROADMAPS } from '@/data/roadmaps';
import { getCachedRoadmap } from '@/lib/public-content';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const id = (await params).id;
  const local = ROADMAPS.find((roadmap) => roadmap.id === id);
  const remote = local ? null : await getCachedRoadmap(id);
  const roadmap = local ?? remote;
  return roadmap ? { title: `${roadmap.name} roadmap | DEVVAULT`, description: roadmap.tagline } : {};
}

export default async function RoadmapPage({ params }: Props) {
  const id = (await params).id;
  const local = ROADMAPS.find((roadmap) => roadmap.id === id);
  const remote = local ? null : await getCachedRoadmap(id);
  const roadmap = local ?? remote;
  if (!roadmap) notFound();
  const stages = local ? local.stages : (remote?.stages ?? []);
  return (
    <main className="min-h-screen bg-[var(--bg)] px-4 py-8 text-[var(--text)] sm:px-6 sm:py-12 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/#roadmaps"
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-muted)] transition hover:text-[var(--text)]"
        >
          <ArrowLeft className="h-4 w-4" /> Back to DevVault
        </Link>
        <div className="mt-6 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-card sm:mt-8 sm:p-10">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
            Learning roadmap
          </p>
          <h1 className="mt-3 font-display text-3xl font-bold tracking-[-0.03em] text-[var(--text)] sm:text-5xl">
            {roadmap.name}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
            {roadmap.tagline}
          </p>
        </div>
        <ol className="mt-6 space-y-4">
          {stages.map((stage: { id: string; step_number?: number; stepNumber?: number; title: string; summary?: string; description?: string }) => (
            <li
              key={stage.id}
              className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 shadow-card transition hover:border-[var(--border-strong)] sm:p-6"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
                Stage {stage.step_number ?? stage.stepNumber}
              </p>
              <h2 className="mt-1.5 font-display text-xl font-bold text-[var(--text)]">{stage.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                {stage.summary ?? stage.description}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
