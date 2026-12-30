'use client';

import dynamic from 'next/dynamic';

const App = dynamic(() => import('@/app/App').then((module) => module.App), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-[var(--bg)]" aria-label="Loading DEVVAULT" />,
});

export function AppShell() {
  return <App />;
}
