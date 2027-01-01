'use client';

import { useEffect, useState } from 'react';
import { VaultUniverse, type VaultAtmosphere } from '@/components/layout/VaultUniverse';

/**
 * Page backdrop. The self-animating VaultUniverse canvas draws the depth
 * scene; the CSS orbs stay in the DOM as a fallback for environments where
 * the 2D canvas context is unavailable. A soft veil keeps reading areas calm.
 */
export function AmbientBackdrop({ variant = 'home' }: { variant?: VaultAtmosphere }) {
  const [live, setLive] = useState(false);
  // The canvas mounts only after hydration so server and first client markup match.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <div className={`dv-ambient ${live ? 'dv-ambient--live' : ''}`} aria-hidden="true">
      {mounted && <VaultUniverse variant={variant} onReady={() => setLive(true)} />}
      <span className="dv-vault-veil" />
      <span className="dv-grid-overlay" />
      <span className="dv-orb dv-orb-a" />
      <span className="dv-orb dv-orb-b" />
      <span className="dv-orb dv-orb-c" />
      <span className="dv-orb dv-orb-d" />
      <span className="dv-grain" />
    </div>
  );
}
