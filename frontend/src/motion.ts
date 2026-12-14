/** True when the visitor prefers reduced motion, or the page is opened with ?static (useful for screenshots). */
export const reduceMotion =
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('static')

/**
 * One motion vocabulary for the whole page, so every animation feels related.
 * Entrances ease out (fast start, soft landing); things that move between two places ease in and out.
 */
export const EASE = {
  enter: 'power3.out',
  move: 'power2.inOut',
  pop: 'back.out(2.2)',
} as const

export const DUR = {
  quick: 0.22,
  base: 0.5,
  slow: 0.9,
  draw: 1.4,
} as const

/** Scroll reveals start when the top of a block is 80% down the screen, and play once. */
export const REVEAL = { start: 'top 80%', once: true } as const
