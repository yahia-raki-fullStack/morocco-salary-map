import { useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { Benchmark, Sector, Source } from '../api'
import { kmad, logPos, mad, num, SCALE_TICKS } from '../format'
import SourceTag from './SourceTag'

type Sort = 'high' | 'low' | 'az'

function mainValue(b: Benchmark) {
  return b.average ?? b.median ?? (b.min != null && b.max != null ? (b.min + b.max) / 2 : 0)
}

function describe(b: Benchmark) {
  if (b.average != null) return `avg ${mad(b.average)}`
  if (b.median != null && b.q1 != null && b.q3 != null) return `median ${mad(b.median)} · middle half ${num(b.q1)}–${num(b.q3)}`
  if (b.median != null) return `median ${mad(b.median)}`
  return `${num(b.min)} – ${mad(b.max)}`
}

export default function RoleExplorer({
  benchmarks,
  sectors,
  sources,
}: {
  benchmarks: Benchmark[]
  sectors: Sector[]
  sources: Record<string, Source>
}) {
  const root = useRef<HTMLElement>(null)
  const [query, setQuery] = useState('')
  const [sector, setSector] = useState<string>('all')
  const [sort, setSort] = useState<Sort>('high')
  const [showAll, setShowAll] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = benchmarks.filter(
      (b) => (sector === 'all' || b.sector.key === sector) && (!q || b.role.toLowerCase().includes(q)),
    )
    list.sort((a, b) =>
      sort === 'az' ? a.role.localeCompare(b.role) : sort === 'high' ? mainValue(b) - mainValue(a) : mainValue(a) - mainValue(b),
    )
    return list
  }, [benchmarks, query, sector, sort])

  const visible = showAll ? filtered : filtered.slice(0, 18)

  useGSAP(
    () => {
      gsap.fromTo(
        '.role-row',
        { opacity: 0, x: -16 },
        { opacity: 1, x: 0, duration: 0.45, stagger: 0.025, ease: 'power3.out' },
      )
      gsap.fromTo(
        '.bar-shape',
        { scaleX: 0 },
        { scaleX: 1, duration: 0.9, stagger: 0.025, ease: 'expo.out', transformOrigin: 'left center' },
      )
    },
    { scope: root, dependencies: [query, sector, sort, showAll] },
  )

  const sectorsWithData = sectors.filter((s) => s.benchmark_count > 0)

  return (
    <section className="section" id="roles" ref={root}>
      <div className="section-head">
        <p className="kicker">02 · Roles</p>
        <h2>
          Find <em>your</em> job.
        </h2>
        <p className="lede">
          {benchmarks.length} figures from four sources. Bars show a range or the middle half of answers, dots show an
          average, and the colour of the tag shows how much to trust the source.
        </p>
      </div>

      <div className="controls">
        <input
          className="search"
          type="search"
          placeholder="Search a role: developer, nurse, accountant…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search roles"
        />
        <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort">
          <option value="high">Highest paid first</option>
          <option value="low">Lowest paid first</option>
          <option value="az">A to Z</option>
        </select>
      </div>
      <div className="chips">
        <button className={sector === 'all' ? 'chip on' : 'chip'} onClick={() => setSector('all')}>
          All sectors
        </button>
        {sectorsWithData.map((s) => (
          <button key={s.key} className={sector === s.key ? 'chip on' : 'chip'} onClick={() => setSector(s.key)}>
            {s.name} <span>{s.benchmark_count}</span>
          </button>
        ))}
      </div>

      <div className="scale" aria-hidden>
        {SCALE_TICKS.map((t) => (
          <span key={t} style={{ left: `${logPos(t)}%` }}>
            {kmad(t)}
          </span>
        ))}
      </div>

      <ul className="roles">
        {visible.map((b) => {
          const src = sources[b.source]
          let bar: React.ReactNode
          if (b.average != null) {
            bar = <span className="bar-shape bar-dot" style={{ left: `calc(${logPos(b.average)}% - 7px)` }} />
          } else {
            const lo = b.q1 ?? b.min ?? b.median ?? 0
            const hi = b.q3 ?? b.max ?? b.median ?? 0
            bar = (
              <>
                <span
                  className={`bar-shape bar-range rel-${src?.reliability ?? 'low'}`}
                  style={{ left: `${logPos(lo)}%`, width: `max(6px, ${logPos(hi) - logPos(lo)}%)` }}
                />
                {b.median != null && <span className="bar-median" style={{ left: `${logPos(b.median)}%` }} />}
              </>
            )
          }
          return (
            <li className="role-row" key={b.id}>
              <div className="role-meta">
                <span className="role-name">{b.role}</span>
                <span className="role-sub">
                  {b.sector.name}
                  {b.experience ? ` · ${b.experience}` : ''}
                </span>
              </div>
              <div className="role-bar">
                <div className="track">
                  {SCALE_TICKS.map((t) => (
                    <i key={t} style={{ left: `${logPos(t)}%` }} />
                  ))}
                  {bar}
                </div>
                <div className="role-figure">
                  <span>{describe(b)}</span>
                  <SourceTag source={src} compact />
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      {filtered.length === 0 && <p className="muted center">No role matches “{query}”. Add yours below.</p>}
      {filtered.length > 18 && (
        <button className="btn ghost center-btn" onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Show fewer' : `Show all ${filtered.length} figures`}
        </button>
      )}
    </section>
  )
}
