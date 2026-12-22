import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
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
    <main className="mx-auto min-h-screen max-w-4xl px-6 py-16">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-vault-blue">Learning roadmap</p>
      <h1 className="mt-3 text-4xl font-bold text-ink-950 dark:text-white">{roadmap.name}</h1>
      <p className="mt-4 text-lg text-ink-600 dark:text-slate-300">{roadmap.tagline}</p>
      <ol className="mt-10 space-y-4">
        {stages.map((stage: { id: string; step_number?: number; stepNumber?: number; title: string; summary?: string; description?: string }) => (
          <li key={stage.id} className="rounded-2xl border border-slate-200 p-5 dark:border-white/10">
            <p className="text-xs font-bold uppercase tracking-wide text-vault-blue">Stage {stage.step_number ?? stage.stepNumber}</p>
            <h2 className="mt-1 text-xl font-bold text-ink-950 dark:text-white">{stage.title}</h2>
            <p className="mt-2 text-sm text-ink-600 dark:text-slate-300">{stage.summary ?? stage.description}</p>
          </li>
        ))}
      </ol>
    </main>
  );
}
