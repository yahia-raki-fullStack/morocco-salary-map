const nf = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 })

export const mad = (n: number | null | undefined) => (n == null ? '—' : `${nf.format(n)} MAD`)
export const num = (n: number | null | undefined) => (n == null ? '—' : nf.format(n))
export const kmad = (n: number) => (n >= 1000 ? `${Math.round(n / 100) / 10}k` : String(n))

export const signedPct = (n: number) => (n > 0 ? `+${n}%` : `${n}%`)

/** Log scale used by every salary bar, so 3k and 60k both stay readable. */
export const SCALE_MIN = 2000
export const SCALE_MAX = 65000
export function logPos(v: number) {
  const c = Math.min(Math.max(v, SCALE_MIN), SCALE_MAX)
  return ((Math.log(c) - Math.log(SCALE_MIN)) / (Math.log(SCALE_MAX) - Math.log(SCALE_MIN))) * 100
}
export const SCALE_TICKS = [3000, 5000, 10000, 20000, 40000]

export const basisLabel: Record<string, string> = {
  gross: 'gross pay',
  net: 'net pay',
  expectation: 'salary expectations',
  unspecified: 'gross/net not stated',
}
