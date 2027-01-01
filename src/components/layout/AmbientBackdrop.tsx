'use client';

import { useEffect, useState } from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from 'framer-motion';

/**
 * Living page backdrop: drifting aurora orbs, a fading blueprint grid,
 * photographic film grain, and a soft pool of light that follows the
 * cursor (fine pointers only). All decorative layers are pointer-none.
 */
export function AmbientBackdrop() {
  const prefersReducedMotion = useReducedMotion();
  const [cursorGlow, setCursorGlow] = useState(false);
  const mx = useMotionValue(-400);
  const my = useMotionValue(-400);
  const glowX = useSpring(mx, { stiffness: 60, damping: 20, mass: 0.6 });
  const glowY = useSpring(my, { stiffness: 60, damping: 20, mass: 0.6 });
  const glow = useMotionTemplate`radial-gradient(520px circle at ${glowX}px ${glowY}px, rgba(52, 211, 153, 0.08), rgba(148, 163, 184, 0.05) 45%, transparent 70%)`;

  useEffect(() => {
    if (prefersReducedMotion) return;
    const fine = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!fine.matches) return;
    setCursorGlow(true);
    const onMove = (event: PointerEvent) => {
      mx.set(event.clientX);
      my.set(event.clientY);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [mx, my, prefersReducedMotion]);

  return (
    <div className="dv-ambient" aria-hidden="true">
      <span className="dv-grid-overlay" />
      <span className="dv-orb dv-orb-a" />
      <span className="dv-orb dv-orb-b" />
      <span className="dv-orb dv-orb-c" />
      <span className="dv-orb dv-orb-d" />
      {cursorGlow && <motion.span className="absolute inset-0" style={{ background: glow }} />}
      <span className="dv-grain" />
    </div>
  );
}
