export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_IN_OUT: [number, number, number, number] = [0.65, 0, 0.35, 1];
export const EASE_SPRINGY: [number, number, number, number] = [0.34, 1.56, 0.64, 1];

export const DURATION = {
  fast: 0.15,
  base: 0.2,
  modal: 0.22,
  route: 0.2,
  reveal: 0.4,
  cinematic: 0.7,
} as const;

export const STAGGER = 0.05;

export const REVEAL_VIEWPORT = { once: true, amount: 0.15 } as const;

/** Spring presets shared by magnetic / tilt / press interactions. */
export const SPRING = {
  /** Snappy but soft — buttons, chips, magnetic pulls. */
  tactile: { stiffness: 320, damping: 26, mass: 0.6 },
  /** 3D tilt cards — slight overshoot-free settling. */
  tilt: { stiffness: 180, damping: 19, mass: 0.45 },
  /** Large surfaces — drawers, panels, page chrome. */
  panel: { stiffness: 260, damping: 30, mass: 0.8 },
} as const;

export function revealTransition(delay = 0) {
  return { duration: DURATION.reveal, delay, ease: EASE_OUT };
}

export function staggerDelay(index: number, step = STAGGER) {
  return Math.min(index * step, 0.3);
}

/**
 * Container + item variants for orchestrated entrances.
 * Items rise with a hint of 3D (rotateX + blur) so grids feel physical
 * instead of flat-fading. Pair with `prefersReducedMotion` guards in
 * the components that consume these.
 */
export const staggerContainer = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.07, delayChildren: 0.05 },
  },
} as const;

export const staggerItem = {
  hidden: { opacity: 0, y: 22, rotateX: 6, filter: 'blur(6px)' },
  show: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    filter: 'blur(0px)',
    transition: { duration: 0.55, ease: EASE_OUT },
  },
} as const;

/** Word-mask headline reveal: each word slides up from behind an overflow mask. */
export const wordRevealContainer = {
  hidden: {},
  show: { transition: { staggerChildren: 0.055, delayChildren: 0.08 } },
} as const;

export const wordRevealItem = {
  hidden: { y: '115%', rotate: 2 },
  show: {
    y: '0%',
    rotate: 0,
    transition: { duration: 0.65, ease: EASE_OUT },
  },
} as const;
