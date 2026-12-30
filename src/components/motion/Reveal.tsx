import { ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { REVEAL_VIEWPORT, revealTransition } from '@/lib/motion';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  y?: number;
  once?: boolean;
  amount?: number;
}

export function Reveal({
  children,
  className,
  delay = 0,
  y = 16,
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
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ ...REVEAL_VIEWPORT, once, amount }}
      transition={revealTransition(delay)}
    >
      {children}
    </motion.div>
  );
}
