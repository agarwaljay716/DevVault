import type { Metadata } from 'next';
import { ProjectsPage } from '@/features/projects/ProjectsPage';

export const metadata: Metadata = {
  title: 'Project Hub | DEVVAULT',
  description: 'Discover curated software project blueprints with objectives, milestones, tech stacks, and related DEVVAULT learning resources.',
};

export default function ProjectsRoute() {
  return <ProjectsPage />;
}
