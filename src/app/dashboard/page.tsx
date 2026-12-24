import type { Metadata } from 'next';
import { Dashboard } from '@/features/dashboard/Dashboard';

export const metadata: Metadata = {
  title: 'Developer Dashboard | DEVVAULT',
  description: 'Your personal DEVVAULT dashboard with real learning progress, saved resources, recent activity, and collections.',
  robots: { index: false, follow: false },
};

export default function DashboardPage() {
  return <Dashboard />;
}
