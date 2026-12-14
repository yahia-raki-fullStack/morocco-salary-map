import { useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { Flip } from 'gsap/Flip'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import type { Benchmark, Sector, Source } from '../api'
import { describe, kindOf, kmad, logPos, mainValue, SCALE_TICKS } from '../format'
import { DUR, EASE, reduceMotion } from '../motion'
import { experienceLabel, roleName, sectorName, startEdge, useLang } from '../i18n'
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
  const { t, lang } = useLang()
  const tj = t.jobs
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
        (!q || b.role.toLowerCase().includes(q) || roleName(b.role).toLowerCase().includes(q)) &&
        (!hideRough || kindOf(sources[b.source]) !== 'rough'),
    )
    list.sort((a, b) =>
      sort === 'az' ? roleName(a.role).localeCompare(roleName(b.role), lang) : sort === 'high' ? mainValue(b) - mainValue(a) : mainValue(a) - mainValue(b),
    )
    return list
  }, [benchmarks, sources, query, sector, sort, hideRough, lang])

  const visible = showAll ? filtered : filtered.slice(0, PAGE)
  const visibleKey = visible.map((b) => b.id).join(',')

  // Bars grow from their start edge (left, or right in Arabic) as rows scroll into view, the first time only.
  useGSAP(
    () => {
      if (reduceMotion) return
      gsap.set('.jobs .mark-range', { scaleX: 0, transformOrigin: `${startEdge()} center` })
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

  const empty = query.trim() ? tj.emptyQuery(query.trim()) : hideRough ? tj.emptyRough : tj.empty

  return (
    <section className="section" id="jobs" ref={root}>
      <div className="section-head">
        <h2>{tj.title}</h2>
        <p className="lede">{tj.lede}</p>
      </div>

      <div className="controls">
        <label className="field search">
          <span>{tj.job}</span>
          <input
            type="search"
            placeholder={tj.placeholder}
            value={query}
            onChange={(e) => change(setQuery)(e.target.value)}
          />
        </label>
        <label className="field">
          <span>{tj.sector}</span>
          <select value={sector} onChange={(e) => change(setSector)(e.target.value)}>
            <option value="all">{tj.allSectors}</option>
            {sectors
              .filter((s) => s.benchmark_count > 0)
              .map((s) => (
                <option key={s.key} value={s.key}>
                  {sectorName(s.key, s.name)} ({s.benchmark_count})
                </option>
              ))}
          </select>
        </label>
        <label className="field">
          <span>{tj.order}</span>
          <select value={sort} onChange={(e) => change(setSort)(e.target.value as Sort)}>
            <option value="high">{tj.high}</option>
            <option value="low">{tj.low}</option>
            <option value="az">{tj.az}</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={hideRough} onChange={(e) => change(setHideRough)(e.target.checked)} />
          <span>{tj.hideRough}</span>
        </label>
      </div>

      <p className="count" aria-live="polite">
        {filtered.length === 0
          ? tj.noMatch
          : visible.length < filtered.length
            ? tj.showing(visible.length, filtered.length)
            : tj.count(filtered.length)}
      </p>

      <div className="scale-row" aria-hidden>
        <span />
        <div className="scale">
          {SCALE_TICKS.map((t) => (
            <span key={t} style={{ insetInlineStart: `${logPos(t)}%` }}>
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
                <strong>{roleName(b.role)}</strong>
                <span>
                  {sectorName(b.sector.key, b.sector.name)}
                  {b.experience ? `${lang === 'ar' ? '، ' : ', '}${experienceLabel(b.experience)}` : ''}
                </span>
              </div>
              <div className="job-chart">
                <div className="track">
                  {SCALE_TICKS.map((t) => (
                    <i key={t} style={{ insetInlineStart: `${logPos(t)}%` }} />
                  ))}
                  {b.average != null ? (
                    <span className="mark-dot" style={{ insetInlineStart: `${logPos(b.average)}%` }} />
                  ) : (
                    <>
                      {lo != null && hi != null && (
                        <span
                          className="mark-range"
                          style={{ insetInlineStart: `${logPos(lo)}%`, width: `max(4px, ${logPos(hi) - logPos(lo)}%)` }}
                        />
                      )}
                      {b.median != null && <span className="mark-median" style={{ insetInlineStart: `${logPos(b.median)}%` }} />}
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
          {empty} <a href="#share">{t.cities.addLink}</a>
          {tj.emptyTail}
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
          {showAll ? tj.showFirst(PAGE) : tj.showAll(filtered.length)}
        </button>
      )}
    </section>
  )
}
