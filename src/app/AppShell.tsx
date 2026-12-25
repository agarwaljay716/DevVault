'use client';

import dynamic from 'next/dynamic';

const App = dynamic(() => import('@/app/App').then((module) => module.App), {
  ssr: false,
  loading: () => <div className="min-h-screen bg-[#FFFFFF] dark:bg-[#000000]" />,
});

export function AppShell() {
  return <App />;
}
