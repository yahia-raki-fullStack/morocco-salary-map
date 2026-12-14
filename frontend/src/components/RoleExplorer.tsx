import { useMemo, useState } from 'react'
import type { Benchmark, Sector, Source } from '../api'
import { describe, kindOf, kmad, logPos, mainValue, SCALE_TICKS } from '../format'
import SourceTag from './SourceTag'

type Sort = 'high' | 'low' | 'az'
const PAGE = 20

export default function RoleExplorer({
  benchmarks,
  sectors,
  sources,
}: {
  benchmarks: Benchmark[]
  sectors: Sector[]
  sources: Record<string, Source>
}) {
  const [query, setQuery] = useState('')
  const [sector, setSector] = useState('all')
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

  const visible = showAll ? filtered : filtered.slice(0, PAGE)

  return (
    <section className="section" id="jobs">
      <div className="section-head">
        <h2>Look up a job</h2>
        <p className="lede">
          A solid dot is an average salary. A bar is a range: the middle half of answers, or a published low and high.
          Faded, striped bars come from pages that cite no survey, so treat them as rough.
        </p>
      </div>

      <div className="controls">
        <label className="field grow">
          <span>Job</span>
          <input
            type="search"
            placeholder="Nurse, developer, accountant"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="field">
          <span>Sector</span>
          <select value={sector} onChange={(e) => setSector(e.target.value)}>
            <option value="all">All sectors</option>
            {sectors
              .filter((s) => s.benchmark_count > 0)
              .map((s) => (
                <option key={s.key} value={s.key}>
                  {s.name} ({s.benchmark_count})
                </option>
              ))}
          </select>
        </label>
        <label className="field">
          <span>Order</span>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            <option value="high">Highest paid first</option>
            <option value="low">Lowest paid first</option>
            <option value="az">A to Z</option>
          </select>
        </label>
      </div>

      <div className="scale-row" aria-hidden>
        <span />
        <div className="scale">
          {SCALE_TICKS.map((t) => (
            <span key={t} style={{ left: `${logPos(t)}%` }}>
              {kmad(t)}
            </span>
          ))}
        </div>
      </div>

      <ul className="jobs">
        {visible.map((b) => {
          const src = sources[b.source]
          const kind = kindOf(src)
          const lo = b.q1 ?? b.min
          const hi = b.q3 ?? b.max
          return (
            <li key={b.id} className={`job kind-${kind}`}>
              <div className="job-name">
                <strong>{b.role}</strong>
                <span>
                  {b.sector.name}
                  {b.experience ? `, ${b.experience}` : ''}
                </span>
              </div>
              <div className="job-chart">
                <div className="track">
                  {SCALE_TICKS.map((t) => (
                    <i key={t} style={{ left: `${logPos(t)}%` }} />
                  ))}
                  {b.average != null ? (
                    <span className="mark-dot" style={{ left: `${logPos(b.average)}%` }} />
                  ) : (
                    <>
                      {lo != null && hi != null && (
                        <span
                          className="mark-range"
                          style={{ left: `${logPos(lo)}%`, width: `max(4px, ${logPos(hi) - logPos(lo)}%)` }}
                        />
                      )}
                      {b.median != null && <span className="mark-median" style={{ left: `${logPos(b.median)}%` }} />}
                    </>
                  )}
                </div>
                <p className="job-figure">
                  {describe(b)}. <SourceTag source={src} />
                </p>
              </div>
            </li>
          )
        })}
      </ul>

      {filtered.length === 0 && (
        <p className="empty">
          No figure for “{query}” yet. <a href="#share">Add your salary</a> and it will count towards your city.
        </p>
      )}
      {filtered.length > PAGE && (
        <button type="button" className="btn quiet" onClick={() => setShowAll((v) => !v)}>
          {showAll ? `Show the first ${PAGE}` : `Show all ${filtered.length} figures`}
        </button>
      )}
    </section>
  )
}
