import { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { EASE_OUT, REVEAL_VIEWPORT } from '@/lib/motion';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  once?: boolean;
  amount?: number;
}

/**
 * Scroll-triggered entrance with a hint of physicality: content rises,
 * un-tilts from rotateX, and de-blurs as it settles — like a card being
 * placed on the table. Falls back to a plain div for reduced motion.
 */
export function Reveal({
  children,
  className,
  delay = 0,
  y = 18,
  once = true,
  amount = 0.15,
}: RevealProps) {
  const prefersReducedMotion = useReducedMotion();

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y, rotateX: 4, filter: 'blur(5px)' }}
      whileInView={{ opacity: 1, y: 0, rotateX: 0, filter: 'blur(0px)' }}
      viewport={{ ...REVEAL_VIEWPORT, once, amount }}
      transition={{ duration: 0.55, delay, ease: EASE_OUT }}
      style={{ transformPerspective: 900 }}
    >
      {children}
    </motion.div>
  );
}
