export const EASE_OUT: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const DURATION = {
  fast: 0.15,
  base: 0.2,
  modal: 0.22,
  route: 0.2,
  reveal: 0.4,
} as const;

export const STAGGER = 0.05;

export const REVEAL_VIEWPORT = { once: true, amount: 0.15 } as const;

export function revealTransition(delay = 0) {
  return { duration: DURATION.reveal, delay, ease: EASE_OUT };
}

export function staggerDelay(index: number, step = STAGGER) {
  return Math.min(index * step, 0.3);
}
