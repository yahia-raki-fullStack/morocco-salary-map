import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { Sector, Source } from '../api'
import { kmad, logScale, num } from '../format'
import { DUR, EASE, REVEAL, reduceMotion } from '../motion'
import SourceTag from './SourceTag'

type Mode = 'jobsquare' | 'lesafriques'

/**
 * Each source gets a scale fitted to its own values, so the differences between sectors are visible.
 * The two measure different things (asking pay against published ranges), so they aren't meant to be compared bar for bar.
 */
const SCALES: Record<Mode, { pos: (v: number) => number; ticks: number[] }> = {
  jobsquare: { pos: logScale(3000, 11000), ticks: [3000, 4000, 5000, 6000, 8000, 10000] },
  lesafriques: { pos: logScale(2000, 30000), ticks: [2000, 3000, 5000, 10000, 20000, 30000] },
}

const TABS: { mode: Mode; label: string }[] = [
  { mode: 'jobsquare', label: 'What candidates ask for' },
  { mode: 'lesafriques', label: 'Published sector ranges' },
]

export default function SectorChart({ sectors, sources }: { sectors: Sector[]; sources: Record<string, Source> }) {
  const root = useRef<HTMLElement>(null)
  const ink = useRef<HTMLSpanElement>(null)
  const tabRefs = useRef<Record<Mode, HTMLButtonElement | null>>({ jobsquare: null, lesafriques: null })
  const firstRun = useRef(true)
  const inkPlaced = useRef(false)
  const [mode, setMode] = useState<Mode>('jobsquare')
  const { pos, ticks } = SCALES[mode]

  const rows = useMemo(() => {
    const out = sectors.flatMap((s) => s.stats.filter((st) => st.source === mode).map((st) => ({ ...st, name: s.name })))
    return out.sort((a, b) => (b.median ?? b.max ?? 0) - (a.median ?? a.max ?? 0))
  }, [sectors, mode])

  const src = sources[mode]

  // The underline slides to the chosen tab, and follows it if the layout reflows.
  useEffect(() => {
    const place = (animate: boolean) => {
      const tab = tabRefs.current[mode]
      if (!tab || !ink.current) return
      const to = { x: tab.offsetLeft, width: tab.offsetWidth }
      if (animate) gsap.to(ink.current, { ...to, duration: DUR.base, ease: EASE.move, overwrite: 'auto' })
      else gsap.set(ink.current, to)
    }
    place(inkPlaced.current)
    inkPlaced.current = true
    const ro = new ResizeObserver(() => place(false))
    if (ink.current?.parentElement) ro.observe(ink.current.parentElement)
    return () => ro.disconnect()
  }, [mode])

  // Bars grow from the left: when the chart first scrolls into view, then each time the source changes.
  useGSAP(
    () => {
      const first = firstRun.current
      firstRun.current = false
      if (reduceMotion) return
      gsap
        .timeline({
          defaults: { ease: EASE.enter },
          scrollTrigger: first ? { trigger: '.sectors', ...REVEAL } : undefined,
        })
        .from('.sectors .mark-range', { scaleX: 0, transformOrigin: 'left center', duration: DUR.slow, stagger: 0.025 })
        .from('.sectors .mark-median, .sectors .mark-manager', { scale: 0, duration: 0.35, ease: EASE.pop, stagger: 0.02 }, 0.3)
        .from('.sector-figure', { opacity: 0, x: -6, duration: DUR.base, stagger: 0.02 }, 0.2)
        .from('#sectors .scale span', { opacity: 0, y: 4, duration: DUR.base, stagger: 0.04 }, 0)
    },
    { scope: root, dependencies: [mode] },
  )

  function onTabKey(e: KeyboardEvent) {
    const i = TABS.findIndex((t) => t.mode === mode)
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    e.preventDefault()
    const next = TABS[(i + step + TABS.length) % TABS.length].mode
    setMode(next)
    tabRefs.current[next]?.focus()
  }

  return (
    <section className="section" id="sectors" ref={root}>
      <div className="section-head">
        <h2>Job seekers in engineering ask for the most</h2>
        <p className="lede">
          Two sources, and they don’t measure the same thing. One is what about 7,500 job seekers said they would
          accept. The other is a published table of sector ranges.
        </p>
      </div>

      <div className="tabs" role="tablist" aria-label="Choose a source">
        {TABS.map((t) => (
          <button
            key={t.mode}
            ref={(el) => {
              tabRefs.current[t.mode] = el
            }}
            id={`tab-${t.mode}`}
            role="tab"
            aria-selected={mode === t.mode}
            aria-controls="sector-panel"
            tabIndex={mode === t.mode ? 0 : -1}
            onClick={() => setMode(t.mode)}
            onKeyDown={onTabKey}
          >
            {t.label}
          </button>
        ))}
        <span className="tab-ink" ref={ink} aria-hidden />
      </div>

      <div id="sector-panel" role="tabpanel" aria-labelledby={`tab-${mode}`}>
        <div className="scale-row" aria-hidden>
          <span />
          <div className="scale">
            {ticks.map((t) => (
              <span key={`${mode}-${t}`} style={{ left: `${pos(t)}%` }}>
                {kmad(t)}
              </span>
            ))}
          </div>
          <span />
        </div>

        <ul key={mode} className={`sectors kind-${src?.reliability === 'low' ? 'rough' : 'ask'}`}>
          {rows.map((r) => {
            const lo = r.q1 ?? r.min ?? 0
            const hi = r.q3 ?? r.max ?? 0
            return (
              <li key={r.label}>
                <span className="sector-name">
                  {r.label}
                  {r.sample ? <small>{num(r.sample)} CVs</small> : null}
                </span>
                <div className="track">
                  {ticks.map((t) => (
                    <i key={t} style={{ left: `${pos(t)}%` }} />
                  ))}
                  <span className="mark-range" style={{ left: `${pos(lo)}%`, width: `${pos(hi) - pos(lo)}%` }} />
                  {r.median != null && <span className="mark-median" style={{ left: `${pos(r.median)}%` }} />}
                  {r.managers_median != null && (
                    <span className="mark-manager" style={{ left: `${pos(r.managers_median)}%` }} />
                  )}
                </div>
                <span className="sector-figure">
                  {r.median != null ? num(r.median) : `${kmad(r.min ?? 0)} to ${kmad(r.max ?? 0)}`}
                </span>
              </li>
            )
          })}
        </ul>

        <p className="fineprint">
          {mode === 'jobsquare' ? (
            <>
              Bars show the middle half of candidates, the line is the median, and the open square is the median for
              managers.{' '}
            </>
          ) : (
            <>Bars show the published low and high. </>
          )}
          Each tab has its own scale. Source: <SourceTag source={src} />.
        </p>
      </div>
    </section>
  )
}
