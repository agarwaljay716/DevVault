'use client';

import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';

/** Gradient hairline that tracks page scroll progress (top of viewport). */
export function ScrollProgress() {
  const prefersReducedMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 26, mass: 0.4 });

  if (prefersReducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      className="dv-progress-bar pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2.5px]"
      style={{ scaleX }}
    />
  );
}
