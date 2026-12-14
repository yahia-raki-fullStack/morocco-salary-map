export type Reliability = 'high' | 'medium' | 'low'
export type Basis = 'gross' | 'net' | 'expectation' | 'unspecified'

export interface Source {
  key: string
  name: string
  publisher: string
  url: string
  published_on: string | null
  basis: Basis
  reliability: Reliability
  note: string | null
}

export interface Stat {
  label: string
  value: number
  unit: string
  note: string | null
  source: string
}

export interface AgeGroup {
  label: string
  average: number
  median: number
  p10: number
  p25: number
  p75: number
  p90: number
  source: string
}

export interface Overview {
  stats: Record<string, Stat>
  age_groups: AgeGroup[]
  sources: Source[]
  counts: { benchmarks: number; roles: number; sectors: number; cities: number; submissions: number }
}

export interface SectorStat {
  label: string
  median: number | null
  q1: number | null
  q3: number | null
  min: number | null
  max: number | null
  managers_median: number | null
  sample: number | null
  source: string
}

export interface Sector {
  key: string
  name: string
  benchmark_count: number
  stats: SectorStat[]
}

export interface Benchmark {
  id: number
  role: string
  sector: { key: string; name: string }
  min: number | null
  max: number | null
  median: number | null
  q1: number | null
  q3: number | null
  average: number | null
  sample: number | null
  experience: string | null
  source: string
}

export interface City {
  slug: string
  name: string
  region: string
  lat: number
  lng: number
  index_min: number | null
  index_max: number | null
  source: string | null
  estimate_min: number | null
  estimate_max: number | null
  submissions: { count: number; median: number | null }
}

export interface SubmissionInput {
  role: string
  sector: string
  city: string
  experience_years: number
  monthly_gross: number
  website?: string
}

/** Fetch with a time limit, so a server that never answers ends in an error message instead of an endless spinner. */
async function request(path: string, init: RequestInit = {}): Promise<Response> {
  try {
    return await fetch(`/api${path}`, { ...init, signal: AbortSignal.timeout(15000) })
  } catch (err) {
    throw new Error(
      (err as Error).name === 'TimeoutError'
        ? 'The server took too long to answer.'
        : 'The server could not be reached. Check your connection.',
    )
  }
}

async function get<T>(path: string): Promise<T> {
  const res = await request(path, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`The server answered with an error (${res.status}).`)
  return res.json() as Promise<T>
}

export const api = {
  overview: () => get<Overview>('/overview'),
  sectors: () => get<Sector[]>('/sectors'),
  benchmarks: () => get<Benchmark[]>('/benchmarks'),
  cities: () => get<City[]>('/cities'),
  async submit(input: SubmissionInput): Promise<{ message: string }> {
    const res = await request('/submissions', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    })
    const body = await res.json().catch(() => ({}))
    if (!res.ok) {
      const first = body?.errors ? Object.values(body.errors as Record<string, string[]>)[0]?.[0] : null
      throw new Error(first || body?.message || `Submission failed (${res.status})`)
    }
    return body
  },
}
