import { useMemo, useState } from 'react'
import type { Sector, Source } from '../api'
import { kmad, logPos, num, SCALE_TICKS } from '../format'
import SourceTag from './SourceTag'

type Mode = 'jobsquare' | 'lesafriques'

export default function SectorChart({ sectors, sources }: { sectors: Sector[]; sources: Record<string, Source> }) {
  const [mode, setMode] = useState<Mode>('jobsquare')

  const rows = useMemo(() => {
    const out = sectors.flatMap((s) => s.stats.filter((st) => st.source === mode).map((st) => ({ ...st, name: s.name })))
    return out.sort((a, b) => (b.median ?? b.max ?? 0) - (a.median ?? a.max ?? 0))
  }, [sectors, mode])

  const src = sources[mode]

  return (
    <section className="section" id="sectors">
      <div className="section-head">
        <h2>Job seekers in engineering ask for the most</h2>
        <p className="lede">
          Two sources, and they don’t measure the same thing. One is what about 7,500 job seekers said they would
          accept. The other is a published table of sector ranges.
        </p>
      </div>

      <div className="tabs" role="tablist" aria-label="Choose a source">
        <button role="tab" aria-selected={mode === 'jobsquare'} onClick={() => setMode('jobsquare')}>
          What candidates ask for
        </button>
        <button role="tab" aria-selected={mode === 'lesafriques'} onClick={() => setMode('lesafriques')}>
          Published sector ranges
        </button>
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
        <span />
      </div>

      <ul className={`sectors kind-${src?.reliability === 'low' ? 'rough' : 'ask'}`}>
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
                {SCALE_TICKS.map((t) => (
                  <i key={t} style={{ left: `${logPos(t)}%` }} />
                ))}
                <span className="mark-range" style={{ left: `${logPos(lo)}%`, width: `${logPos(hi) - logPos(lo)}%` }} />
                {r.median != null && <span className="mark-median" style={{ left: `${logPos(r.median)}%` }} />}
                {r.managers_median != null && (
                  <span className="mark-manager" style={{ left: `${logPos(r.managers_median)}%` }} />
                )}
              </div>
              <span className="sector-figure">{r.median != null ? num(r.median) : `${kmad(r.min ?? 0)} to ${kmad(r.max ?? 0)}`}</span>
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
        Source: <SourceTag source={src} />.
      </p>
    </section>
  )
}
