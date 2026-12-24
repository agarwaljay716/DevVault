'use client';

import dynamic from 'next/dynamic';

const App = dynamic(() => import('@/app/App').then((module) => module.App), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-[#F2F4F7] dark:bg-[#0F1115]" />,
});

export function AppShell() {
  return <App />;
}
