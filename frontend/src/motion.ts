/** True when the visitor prefers reduced motion, or the page is opened with ?static (useful for screenshots). */
export const reduceMotion =
  window.matchMedia('(prefers-reduced-motion: reduce)').matches || new URLSearchParams(location.search).has('static')
