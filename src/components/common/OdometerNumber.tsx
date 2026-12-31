import { useEffect, useRef, useState } from 'react';

interface OdometerNumberProps {
  value: number;
  className?: string;
}

/**
 * Animated number that counts up on mount and ease-out animates between
 * values afterwards (e.g. roadmap progress %). Respects reduced motion.
 */
export function OdometerNumber({ value, className = '' }: OdometerNumberProps) {
  const [display, setDisplay] = useState(0);
  const prevRef = useRef(0);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) {
      setDisplay(end);
      return;
    }
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      prevRef.current = end;
      setDisplay(end);
      return;
    }

    const duration = Math.min(900, 320 + Math.abs(end - start) * 4);
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      // Strong ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = end;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      prevRef.current = end;
    };
  }, [value]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
}
