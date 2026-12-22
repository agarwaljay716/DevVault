'use client';

import dynamic from 'next/dynamic';

const App = dynamic(() => import('../App').then((module) => module.App), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-white dark:bg-slate-950" />,
});

export function AppShell() {
  return <App />;
}
