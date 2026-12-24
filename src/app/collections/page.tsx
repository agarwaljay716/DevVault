import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CollectionsPage } from '@/features/collections/CollectionsPage';

export const metadata: Metadata = {
  title: 'Collections | DEVVAULT',
  description: 'Create private collections of DEVVAULT resources and books.',
  robots: { index: false, follow: false },
};

export default function CollectionsRoute() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-12"><div className="skeleton h-64 rounded-[28px]" /></div>}>
      <CollectionsPage />
    </Suspense>
  );
}
