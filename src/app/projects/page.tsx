import type { Metadata } from 'next';
import { ProjectsPage } from '@/features/projects/ProjectsPage';

export const metadata: Metadata = {
 title: 'Project Hub | DevVault',
 description: 'Discover curated software project blueprints with objectives, milestones, tech stacks, and related DevVault learning resources.',
};

export default function ProjectsRoute() {
 return <ProjectsPage />;
}
