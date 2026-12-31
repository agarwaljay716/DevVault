import { PointerEvent, ReactNode, useRef } from 'react';
import {
  motion,
  useMotionTemplate,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'framer-motion';
import { SPRING } from '@/lib/motion';

interface TiltCardProps {
  children: ReactNode;
  className?: string;
  intensity?: number;
}

/**
 * Physical 3D tilt card: spring-damped rotateX/rotateY toward the cursor,
 * a specular glare that tracks the pointer, and a rim of light (via the
 * `--mx/--my` custom properties consumed by `.dv-spotlight`) that follows
 * the same point. Gated to fine pointers + no reduced-motion.
 */
export function TiltCard({ children, className = '', intensity = 6 }: TiltCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const rotateXRaw = useSpring(0, SPRING.tilt);
  const rotateYRaw = useSpring(0, SPRING.tilt);
  // Direct rotation is capped so cards feel like thick objects, not paper.
  const rotateX = useTransform(rotateXRaw, (v) => Math.max(-intensity, Math.min(intensity, v)));
  const rotateY = useTransform(rotateYRaw, (v) => Math.max(-intensity, Math.min(intensity, v)));
  const glareX = useSpring(50, { stiffness: 260, damping: 28, mass: 0.5 });
  const glareY = useSpring(0, { stiffness: 260, damping: 28, mass: 0.5 });
  const glare = useMotionTemplate`radial-gradient(560px circle at ${glareX}% ${glareY}%, rgba(148, 168, 255, 0.2), rgba(45, 212, 191, 0.07) 42%, transparent 68%)`;

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || event.pointerType !== 'mouse' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;
    glareX.set(px * 100);
    glareY.set(py * 100);
    rotateYRaw.set((px - 0.5) * intensity * 2);
    rotateXRaw.set(-(py - 0.5) * intensity * 2);
    ref.current.style.setProperty('--mx', `${px * 100}%`);
    ref.current.style.setProperty('--my', `${py * 100}%`);
  };

  const handlePointerLeave = () => {
    rotateXRaw.set(0);
    rotateYRaw.set(0);
    glareX.set(50);
    glareY.set(0);
    ref.current?.style.setProperty('--mx', '50%');
    ref.current?.style.setProperty('--my', '0%');
  };

  return (
    <motion.div
      ref={ref}
      className={`tilt-card dv-spotlight group relative ${className}`}
      style={
        prefersReducedMotion
          ? undefined
          : { rotateX, rotateY, transformPerspective: 1200 }
      }
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden rounded-[inherit] opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: glare }}
      />
      <div className="relative z-10 flex h-full flex-col justify-between">{children}</div>
    </motion.div>
  );
}
