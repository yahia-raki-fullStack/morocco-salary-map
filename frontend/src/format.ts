import type { Benchmark, Source } from './api'

const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

export const mad = (n: number | null | undefined) => (n == null ? '–' : `${nf.format(n)} MAD`)
export const num = (n: number | null | undefined) => (n == null ? '–' : nf.format(n))
export const kmad = (n: number) => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(n))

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

export const basisLabel: Record<string, string> = {
  gross: 'gross pay',
  net: 'net pay',
  expectation: 'what candidates ask for',
  unspecified: 'gross or net not stated',
}

/** How far to trust a figure, in words a visitor understands. */
export const trustLabel: Record<string, string> = {
  high: 'official',
  medium: 'large survey',
  low: 'unverified',
}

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
  if (b.average != null) return `${mad(b.average)} average`
  if (b.median != null && b.q1 != null && b.q3 != null) return `${mad(b.median)} median, middle half ${num(b.q1)} to ${num(b.q3)}`
  if (b.median != null) return `${mad(b.median)} median`
  return `${num(b.min)} to ${mad(b.max)}`
}
