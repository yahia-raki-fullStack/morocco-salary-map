import { useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import type { Benchmark, Sector, Source } from '../api'
import { describe, kindOf, kmad, logPos, mainValue, SCALE_TICKS } from '../format'
import { DUR, EASE, reduceMotion } from '../motion'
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
  const root = useRef<HTMLElement>(null)
  const flipState = useRef<Flip.FlipState | null>(null)
  const reveals = useRef<ScrollTrigger[]>([])
  const [query, setQuery] = useState('')
  const [sector, setSector] = useState('all')
  const [sort, setSort] = useState<Sort>('high')
  const [hideRough, setHideRough] = useState(false)
  const [showAll, setShowAll] = useState(false)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = benchmarks.filter(
      (b) =>
        (sector === 'all' || b.sector.key === sector) &&
        (!q || b.role.toLowerCase().includes(q)) &&
        (!hideRough || kindOf(sources[b.source]) !== 'rough'),
    )
    list.sort((a, b) =>
      sort === 'az' ? a.role.localeCompare(b.role) : sort === 'high' ? mainValue(b) - mainValue(a) : mainValue(a) - mainValue(b),
    )
    return list
  }, [benchmarks, sources, query, sector, sort, hideRough])

  const visible = showAll ? filtered : filtered.slice(0, PAGE)
  const visibleKey = visible.map((b) => b.id).join(',')

  // Bars grow from the left as rows scroll into view, the first time only.
  useGSAP(
    () => {
      if (reduceMotion) return
      gsap.set('.jobs .mark-range', { scaleX: 0, transformOrigin: 'left center' })
      gsap.set('.jobs .mark-dot, .jobs .mark-median', { scale: 0 })
      reveals.current = ScrollTrigger.batch('.job', {
        start: 'top 92%',
        once: true,
        onEnter: (rows) => {
          const inRows = (sel: string) => rows.flatMap((r) => [...r.querySelectorAll(sel)])
          gsap.to(inRows('.mark-range'), { scaleX: 1, duration: DUR.slow, ease: EASE.enter, stagger: 0.04 })
          gsap.to(inRows('.mark-dot, .mark-median'), { scale: 1, duration: 0.4, ease: EASE.pop, stagger: 0.04, delay: 0.2 })
        },
      })
    },
    { scope: root },
  )

  // When the list changes, rows that stay glide to their new place and new rows fade in.
  useGSAP(
    () => {
      const state = flipState.current
      if (!state || !root.current) return
      flipState.current = null
      Flip.from(state, {
        targets: root.current.querySelectorAll('.job'),
        duration: DUR.base,
        ease: EASE.move,
        onEnter: (els) => gsap.fromTo(els, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: DUR.base, delay: 0.1 }),
      })
    },
    { scope: root, dependencies: [visibleKey] },
  )

  /** Records where every row is before a change, and finishes the scroll reveal so no bar is left hidden. */
  function beforeChange() {
    if (!root.current) return
    reveals.current.forEach((t) => t.kill())
    reveals.current = []
    gsap.set(root.current.querySelectorAll('.mark-range, .mark-dot, .mark-median'), { scaleX: 1, scaleY: 1 })
    flipState.current = Flip.getState(root.current.querySelectorAll('.job'))
  }

  const change =
    <T,>(set: (v: T) => void) =>
    (v: T) => {
      beforeChange()
      set(v)
    }

  const empty = query.trim()
    ? `No figure for “${query.trim()}” yet.`
    : hideRough
      ? 'Only unverified figures here so far.'
      : 'No figure here yet.'

  return (
    <section className="section" id="jobs" ref={root}>
      <div className="section-head">
        <h2>Look up a job</h2>
        <p className="lede">
          A solid dot is an average salary. A bar is a range: the middle half of answers, or a published low and high.
          Faded, striped bars come from pages that cite no survey, so treat them as rough.
        </p>
      </div>

      <div className="controls">
        <label className="field search">
          <span>Job</span>
          <input
            type="search"
            placeholder="Nurse, developer, accountant"
            value={query}
            onChange={(e) => change(setQuery)(e.target.value)}
          />
        </label>
        <label className="field">
          <span>Sector</span>
          <select value={sector} onChange={(e) => change(setSector)(e.target.value)}>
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
          <select value={sort} onChange={(e) => change(setSort)(e.target.value as Sort)}>
            <option value="high">Highest paid first</option>
            <option value="low">Lowest paid first</option>
            <option value="az">A to Z</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={hideRough} onChange={(e) => change(setHideRough)(e.target.checked)} />
          <span>Hide unverified figures</span>
        </label>
      </div>

      <p className="count" aria-live="polite">
        {filtered.length === 0
          ? 'No figures match.'
          : visible.length < filtered.length
            ? `Showing ${visible.length} of ${filtered.length} figures`
            : `${filtered.length} ${filtered.length === 1 ? 'figure' : 'figures'}`}
      </p>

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
            <li key={b.id} className={`job kind-${kind}`} data-flip-id={b.id}>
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
          {empty} <a href="#share">Add your salary</a> and it will count towards your city.
        </p>
      )}
      {filtered.length > PAGE && (
        <button
          type="button"
          className="btn quiet"
          aria-expanded={showAll}
          onClick={(e) => {
            const btn = e.currentTarget
            change(setShowAll)(!showAll)
            // After folding the list away, keep the button where the visitor's eyes are.
            if (showAll) requestAnimationFrame(() => btn.scrollIntoView({ block: 'center' }))
          }}
        >
          {showAll ? `Show the first ${PAGE}` : `Show all ${filtered.length} figures`}
        </button>
      )}
    </section>
  )
}
