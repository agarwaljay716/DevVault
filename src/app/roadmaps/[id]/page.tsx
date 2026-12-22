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
    <main className="min-h-screen bg-[#0F1115] dark:bg-[#F3F4F6] px-4 py-10 text-[#0F1115] dark:text-[#F3F4F6] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Link href="/#roadmaps" className="inline-flex items-center gap-2 text-sm font-medium text-[#4B5563] dark:text-[#9CA3AF] transition hover:text-[#0F1115] dark:hover:text-[#F3F4F6]">
          <ArrowLeft className="h-4 w-4" /> Back to DevVault
        </Link>
        <div className="mt-8 rounded-[32px] border border-[#D1D5DB] dark:border-[#2A2F36] bg-[linear-gradient(180deg,#1A1E24_0%,#12151A_100%)] p-7 sm:p-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#4B5563] dark:text-[#9CA3AF]">Learning roadmap</p>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-[-0.03em] text-[#0F1115] dark:text-[#F3F4F6] sm:text-5xl">{roadmap.name}</h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{roadmap.tagline}</p>
        </div>
        <ol className="mt-6 space-y-4">
          {stages.map((stage: { id: string; step_number?: number; stepNumber?: number; title: string; summary?: string; description?: string }) => (
            <li key={stage.id} className="rounded-[24px] border border-[#D1D5DB] dark:border-[#2A2F36] bg-white dark:bg-[#171A1F] p-6 transition hover:border-[#9CA3AF] dark:border-[#4B5563]">
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#4B5563] dark:text-[#9CA3AF]">Stage {stage.step_number ?? stage.stepNumber}</p>
              <h2 className="mt-2 font-display text-xl font-semibold text-[#0F1115] dark:text-[#F3F4F6]">{stage.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#4B5563] dark:text-[#9CA3AF]">{stage.summary ?? stage.description}</p>
            </li>
          ))}
        </ol>
      </div>
    </main>
  );
}
