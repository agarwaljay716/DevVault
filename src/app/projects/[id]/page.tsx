import type { Metadata } from 'next';
import { ProjectDetail } from '@/features/projects/ProjectDetail';

interface ProjectDetailPageProps {
  params: Promise<{ id: string }>;
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export async function generateMetadata({ params }: ProjectDetailPageProps): Promise<Metadata> {
  const { id } = await params;
  const name = safeDecode(id).replace(/^proj-/, '').replace(/-/g, ' ');
  return {
    title: `${name} | Project Hub | DEVVAULT`,
    description: `View the DEVVAULT project blueprint, including problem statement, objectives, milestones, implementation steps, and learning resources.`,
  };
}

export default async function ProjectDetailRoute({ params }: ProjectDetailPageProps) {
  const { id } = await params;
  return <ProjectDetail projectId={safeDecode(id)} />;
}
