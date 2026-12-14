import { useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { City, Source } from '../api'
import { mad, signedPct } from '../format'
import SourceTag from './SourceTag'
import { reduceMotion } from '../motion'

// Simple equirectangular projection, corrected for latitude so distances look right.
const LNG_MIN = -16.9, LNG_MAX = -1.2, LAT_MIN = 23.0, LAT_MAX = 36.2
const K = Math.cos((30 * Math.PI) / 180)
const W = 560
const H = Math.round(((LAT_MAX - LAT_MIN) / ((LNG_MAX - LNG_MIN) * K)) * W)
const project = (lat: number, lng: number) => ({
  x: ((lng - LNG_MIN) / (LNG_MAX - LNG_MIN)) * W,
  y: ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * H,
})

// Where each label sits, so names in the crowded north don't overlap. Default is to the right.
const LABEL_SIDE: Record<string, 'left' | 'upleft' | 'right' | 'above' | 'below'> = {
  tanger: 'left',
  tetouan: 'right',
  kenitra: 'above',
  rabat: 'upleft',
  casablanca: 'below',
  'el-jadida': 'left',
  meknes: 'below',
  fes: 'above',
  safi: 'left',
  agadir: 'left',
}

function labelProps(slug: string, r: number) {
  switch (LABEL_SIDE[slug] ?? 'right') {
    case 'left':
      return { x: -r - 8, y: 4, textAnchor: 'end' as const }
    case 'upleft':
      return { x: -r - 6, y: -r - 4, textAnchor: 'end' as const }
    case 'above':
      return { x: 0, y: -r - 8, textAnchor: 'middle' as const }
    case 'below':
      return { x: 0, y: r + 16, textAnchor: 'middle' as const }
    default:
      return { x: r + 8, y: 4, textAnchor: 'start' as const }
  }
}

function cityColor(c: City) {
  if (c.index_min == null || c.index_max == null) return 'var(--muted)'
  const mid = (c.index_min + c.index_max) / 2
  if (mid >= 20) return 'var(--saffron)'
  if (mid > 0) return 'var(--terracotta)'
  if (mid === 0) return 'var(--paper)'
  return 'var(--zellige)'
}

export default function CityMap({
  cities,
  sources,
  nationalAverage,
}: {
  cities: City[]
  sources: Record<string, Source>
  nationalAverage: number
}) {
  const root = useRef<HTMLElement>(null)
  const [selected, setSelected] = useState<string>('casablanca')
  const city = cities.find((c) => c.slug === selected) ?? cities[0]

  // A faint dot field behind the cities: decoration only, not a border.
  const field = useMemo(() => {
    const dots: { x: number; y: number }[] = []
    for (let x = 8; x < W; x += 16) for (let y = 8; y < H; y += 16) dots.push({ x, y })
    return dots
  }, [])

  useGSAP(
    () => {
      gsap.from('.city', {
        scale: 0,
        transformOrigin: 'center',
        opacity: 0,
        duration: 0.8,
        stagger: { each: 0.05, from: 'random' },
        ease: 'back.out(2.5)',
        scrollTrigger: { trigger: '.map-svg', start: 'top 75%' },
      })
      if (reduceMotion) return
      gsap.to('.city-pulse', {
        scale: 2.6,
        opacity: 0,
        duration: 2.2,
        repeat: -1,
        ease: 'power1.out',
        stagger: { each: 0.4, repeat: -1 },
        transformOrigin: 'center',
      })
    },
    { scope: root, dependencies: [cities.length] },
  )

  useGSAP(
    () => {
      gsap.from('.city-panel > *', { opacity: 0, y: 14, duration: 0.5, stagger: 0.05, ease: 'power3.out' })
    },
    { scope: root, dependencies: [selected] },
  )

  if (!city) return null
  const src = city.source ? sources[city.source] : undefined

  return (
    <section className="section" id="map" ref={root}>
      <div className="section-head">
        <p className="kicker">01 · Cities</p>
        <h2>
          Where you work <em>matters</em>.
        </h2>
        <p className="lede">
          Pay in Casablanca runs well above the national average, while Fès, Meknès and Oujda sit below it. Click a
          city.
        </p>
      </div>

      <div className="map-layout">
        <svg className="map-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Moroccan cities by pay level">
          {field.map((d, i) => (
            <circle key={i} cx={d.x} cy={d.y} r={1} className="field-dot" />
          ))}
          {cities.map((c) => {
            const p = project(c.lat, c.lng)
            const hasData = c.index_min != null
            const r = hasData ? 7 + Math.max(0, (c.index_max ?? 0) / 5) : 5
            const active = c.slug === selected
            return (
              <g
                key={c.slug}
                className={`city ${active ? 'active' : ''}`}
                transform={`translate(${p.x} ${p.y})`}
                onClick={() => setSelected(c.slug)}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && setSelected(c.slug)}
                tabIndex={0}
                role="button"
                aria-label={c.name}
              >
                {hasData && <circle r={r} className="city-pulse" style={{ fill: cityColor(c) }} />}
                <circle r={r} style={{ fill: cityColor(c) }} className="city-core" />
                {active && <circle r={r + 6} className="city-ring" />}
                <text {...labelProps(c.slug, r)} className="city-label">
                  {c.name}
                </text>
              </g>
            )
          })}
        </svg>

        <aside className="city-panel" key={city.slug}>
          <p className="kicker">{city.region}</p>
          <h3>{city.name}</h3>
          {city.index_min != null && city.index_max != null ? (
            <>
              <p className="big-number">
                {city.index_min === city.index_max
                  ? city.index_min === 0
                    ? '≈ average'
                    : signedPct(city.index_min)
                  : `${signedPct(city.index_min)} to ${signedPct(city.index_max)}`}
              </p>
              <p className="muted">compared with the national average</p>
              <div className="estimate">
                <span className="card-label">Estimated typical monthly pay</span>
                <span className="estimate-value">
                  {city.estimate_min === city.estimate_max
                    ? mad(city.estimate_min)
                    : `${mad(city.estimate_min)} – ${mad(city.estimate_max)}`}
                </span>
                <span className="fineprint">
                  Our estimate: national average ({mad(nationalAverage)}, Paylab) × this city's difference from the
                  source below.
                </span>
              </div>
              <SourceTag source={src} />
            </>
          ) : (
            <p className="muted">No public city-level figure yet for {city.name}. Submissions below will fill it in.</p>
          )}
          <div className="community">
            <span className="card-label">Community submissions</span>
            {city.submissions.count > 0 ? (
              <span>
                <b>{city.submissions.count}</b> {city.submissions.count === 1 ? 'person' : 'people'} · median{' '}
                <b>{mad(city.submissions.median)}</b>
              </span>
            ) : (
              <span className="muted">None yet. Be the first.</span>
            )}
            <a href="#share" className="link">
              Add your salary →
            </a>
          </div>
        </aside>
      </div>
      <div className="legend">
        <span><i style={{ background: 'var(--saffron)' }} /> 20%+ above average</span>
        <span><i style={{ background: 'var(--terracotta)' }} /> above average</span>
        <span><i style={{ background: 'var(--paper)' }} /> around average</span>
        <span><i style={{ background: 'var(--zellige)' }} /> below average</span>
        <span><i style={{ background: 'var(--muted)' }} /> no public data yet</span>
      </div>
    </section>
  )
}
