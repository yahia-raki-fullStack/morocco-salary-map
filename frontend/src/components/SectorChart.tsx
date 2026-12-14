import { useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { Sector, Source } from '../api'
import { kmad, logPos, num, SCALE_TICKS } from '../format'
import SourceTag from './SourceTag'

type Mode = 'jobsquare' | 'lesafriques'

export default function SectorChart({ sectors, sources }: { sectors: Sector[]; sources: Record<string, Source> }) {
  const root = useRef<HTMLElement>(null)
  const [mode, setMode] = useState<Mode>('jobsquare')

  const rows = useMemo(() => {
    const out = sectors.flatMap((s) =>
      s.stats.filter((st) => st.source === mode).map((st) => ({ ...st, sectorName: s.name })),
    )
    return out.sort((a, b) => (b.median ?? b.max ?? 0) - (a.median ?? a.max ?? 0))
  }, [sectors, mode])

  useGSAP(
    () => {
      gsap.fromTo(
        '.sector-bar',
        { scaleX: 0 },
        {
          scaleX: 1,
          duration: 1,
          ease: 'expo.out',
          stagger: 0.04,
          transformOrigin: 'left center',
          scrollTrigger: { trigger: '.sector-list', start: 'top 80%' },
        },
      )
    },
    { scope: root, dependencies: [mode] },
  )

  const src = sources[mode]

  return (
    <section className="section" id="sectors" ref={root}>
      <div className="section-head">
        <p className="kicker">03 · Sectors</p>
        <h2>
          Same country, <em>different</em> paycheques.
        </h2>
        <p className="lede">
          Two views that don't measure the same thing. Switch between what job seekers ask for and the published
          sector ranges.
        </p>
      </div>
      <div className="toggle">
        <button className={mode === 'jobsquare' ? 'on' : ''} onClick={() => setMode('jobsquare')}>
          What candidates ask for
        </button>
        <button className={mode === 'lesafriques' ? 'on' : ''} onClick={() => setMode('lesafriques')}>
          Published sector ranges
        </button>
      </div>
      <div className="sector-source">
        <SourceTag source={src} />
        <span className="fineprint">{src?.note}</span>
      </div>

      <div className="scale" aria-hidden>
        {SCALE_TICKS.map((t) => (
          <span key={t} style={{ left: `${logPos(t)}%` }}>
            {kmad(t)}
          </span>
        ))}
      </div>
      <ul className="sector-list">
        {rows.map((r) => {
          const lo = r.q1 ?? r.min ?? 0
          const hi = r.q3 ?? r.max ?? 0
          return (
            <li key={r.label} className="sector-row">
              <span className="sector-name">
                {r.label}
                {r.sample ? <small> · {num(r.sample)} CVs</small> : null}
              </span>
              <div className="track">
                {SCALE_TICKS.map((t) => (
                  <i key={t} style={{ left: `${logPos(t)}%` }} />
                ))}
                <span
                  className={`sector-bar rel-${src?.reliability}`}
                  style={{ left: `${logPos(lo)}%`, width: `${logPos(hi) - logPos(lo)}%` }}
                />
                {r.median != null && <span className="bar-median" style={{ left: `${logPos(r.median)}%` }} />}
                {r.managers_median != null && (
                  <span className="bar-manager" style={{ left: `${logPos(r.managers_median)}%` }} title="Managers' median" />
                )}
              </div>
              <span className="sector-figure">
                {r.median != null ? `${num(r.median)} median` : `${num(r.min)}–${num(r.max)}`}
              </span>
            </li>
          )
        })}
      </ul>
      {mode === 'jobsquare' && (
        <p className="fineprint legend-line">
          <i className="lg-bar" /> middle half of candidates <i className="lg-median" /> median <i className="lg-manager" />{' '}
          managers' median
        </p>
      )}
    </section>
  )
}
