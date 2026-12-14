import type { Benchmark, Source } from './api'
import { currentLang, t } from './i18n'

// Latin digits in every language, as Moroccan Arabic writing uses them; French groups thousands with a thin space.
const FORMATS = {
  en: new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }),
  fr: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }),
  ar: new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }),
}
const nf = () => FORMATS[currentLang()]

export const num = (n: number | null | undefined) => (n == null ? '–' : nf().format(n))
export const mad = (n: number | null | undefined) => (n == null ? '–' : `${num(n)} ${t().currency}`)
export const kmad = (n: number) => (n >= 1000 ? t().thousand(Math.round(n / 100) / 10) : String(n))
/** "8,580 to 9,260 MAD": the unit once, at the end. */
export const madRange = (lo: number | null, hi: number | null) =>
  lo === hi ? mad(lo) : `${t().range(num(lo), num(hi))} ${t().currency}`

export const signedPct = (n: number) => (n > 0 ? `+${n}%` : `${n < 0 ? '−' : ''}${Math.abs(n)}%`)

/** A log scale from min to max, returning a position from 0 to 100 (percent of the chart's width). */
export function logScale(min: number, max: number) {
  return (v: number) => {
    const c = Math.min(Math.max(v, min), max)
    return ((Math.log(c) - Math.log(min)) / (Math.log(max) - Math.log(min))) * 100
  }
}

/** The scale shared by the hero and the job list, so 3,000 and 60,000 MAD both stay readable. */
export const SCALE_MIN = 2000
export const SCALE_MAX = 65000
export const logPos = logScale(SCALE_MIN, SCALE_MAX)
export const SCALE_TICKS = [3000, 5000, 10000, 20000, 40000]

/** Paid salaries, salary expectations, and figures we can't verify are drawn differently everywhere. */
export type Kind = 'paid' | 'ask' | 'rough'
export function kindOf(source?: Source): Kind {
  if (!source || source.reliability === 'low') return 'rough'
  return source.basis === 'expectation' ? 'ask' : 'paid'
}

/** One number per figure: the average, else the median, else the middle of the range (on the log scale). */
export function mainValue(b: Benchmark) {
  if (b.average != null) return b.average
  if (b.median != null) return b.median
  if (b.min != null && b.max != null) return Math.round(Math.sqrt(b.min * b.max))
  return b.min ?? b.max ?? 0
}

export function describe(b: Benchmark) {
  const f = t().figure
  if (b.average != null) return f.average(mad(b.average))
  if (b.median != null && b.q1 != null && b.q3 != null) return f.medianMid(mad(b.median), num(b.q1), num(b.q3))
  if (b.median != null) return f.median(mad(b.median))
  return madRange(b.min, b.max)
}
