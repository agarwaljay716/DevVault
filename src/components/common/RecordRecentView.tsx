'use client';

import { useEffect } from 'react';
import { recordRecentView } from '@/lib/phase2-data';
import { RecentViewType } from '@/types/phase2';

export function RecordRecentView({ itemType, itemId }: { itemType: RecentViewType; itemId: string }) {
  useEffect(() => {
    void recordRecentView(itemType, itemId);
  }, [itemType, itemId]);
  return null;
}
