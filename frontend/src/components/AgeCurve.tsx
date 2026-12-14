import { useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { AgeGroup, Source } from '../api'
import { kmad, num } from '../format'
import { DUR, EASE, REVEAL, reduceMotion } from '../motion'
import SourceTag from './SourceTag'

const W = 760, H = 340, PAD = { l: 52, r: 34, t: 28, b: 40 }
const Y_MAX = 15000
const WIPE = 1.6

export default function AgeCurve({ groups, sources }: { groups: AgeGroup[]; sources: Record<string, Source> }) {
  const root = useRef<HTMLElement>(null)
  const [active, setActive] = useState<number | null>(null)

  const x = (i: number) => PAD.l + (i / Math.max(1, groups.length - 1)) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - v / Y_MAX) * (H - PAD.t - PAD.b)
  const line = (key: keyof AgeGroup) => groups.map((g, i) => `${i ? 'L' : 'M'}${x(i)},${y(g[key] as number)}`).join(' ')
  const band = (lo: keyof AgeGroup, hi: keyof AgeGroup) =>
    groups.map((g, i) => `${i ? 'L' : 'M'}${x(i)},${y(g[hi] as number)}`).join(' ') +
    ' ' +
    [...groups].reverse().map((g, i) => `L${x(groups.length - 1 - i)},${y(g[lo] as number)}`).join(' ') +
    ' Z'
  // Each age group owns the strip of chart halfway to its neighbours, so pointing anywhere near it works.
  const strip = (i: number) => {
    const half = (W - PAD.l - PAD.r) / Math.max(1, groups.length - 1) / 2
    return { x: Math.max(0, x(i) - half), width: Math.min(W, x(i) + half) - Math.max(0, x(i) - half) }
  }
  // Point labels at the two ends lean inwards so they never touch the axis labels.
  const anchor = (i: number) => (i === 0 ? 'start' : i === groups.length - 1 ? 'end' : 'middle')
  const nudge = (i: number) => (i === 0 ? -4 : i === groups.length - 1 ? 4 : 0)

  const first = groups[0]
  const peak = groups.reduce((a, b) => (b.median > a.median ? b : a), groups[0])
  const shown = active != null ? groups[active] : null

  // On first view the chart wipes in from young to old, each point landing as the wipe reaches it.
  useGSAP(
    () => {
      if (reduceMotion) return
      gsap
        .timeline({ scrollTrigger: { trigger: '.age', ...REVEAL }, defaults: { ease: EASE.enter } })
        .from('.age-wipe', { attr: { width: 0 }, duration: WIPE, ease: 'power1.inOut' }, 0)
        .from('.age .point', { scale: 0, transformOrigin: '50% 50%', duration: 0.4, ease: EASE.pop, stagger: WIPE / groups.length }, 0.15)
        .from('.age .point-label', { opacity: 0, y: 6, duration: DUR.base, stagger: WIPE / groups.length }, 0.3)
    },
    { scope: root },
  )

  return (
    <section className="section" id="age" ref={root}>
      <div className="section-head">
        <h2>Pay climbs until your early forties, then levels off</h2>
        <p className="lede">
          The median goes from {num(first?.median)} MAD for under-25s to {num(peak?.median)} MAD at {peak?.label}. The
          gap between the lowest and best paid is widest from 35 to 54.
        </p>
      </div>

      <figure className="age">
        <svg viewBox={`0 0 ${W} ${H}`} aria-label="Monthly pay by age group" onMouseLeave={() => setActive(null)}>
          <defs>
            <clipPath id="age-clip">
              <rect className="age-wipe" x={0} y={0} width={W} height={H} />
            </clipPath>
          </defs>
          {[0, 5000, 10000, 15000].map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="grid" />
              <text x={PAD.l - 12} y={y(v) + 4} className="axis" textAnchor="end">
                {kmad(v)}
              </text>
            </g>
          ))}
          {shown && <line className="guide" x1={x(active!)} x2={x(active!)} y1={PAD.t} y2={H - PAD.b} />}
          <g clipPath="url(#age-clip)">
            <path d={band('p10', 'p90')} className="band outer" />
            <path d={band('p25', 'p75')} className="band inner" />
            <path d={line('average')} className="curve avg" />
            <path d={line('median')} className="curve med" />
          </g>
          {groups.map((g, i) => (
            <g key={g.label} className={active === i ? 'on' : ''}>
              <circle cx={x(i)} cy={y(g.median)} r={active === i ? 7 : 5} className="point" />
              <text
                x={x(i) + nudge(i)}
                y={y(g.median) - 14}
                className="point-label"
                textAnchor={anchor(i)}
              >
                {num(g.median)}
              </text>
              <text x={x(i)} y={H - 12} className="axis" textAnchor="middle">
                {g.label}
              </text>
              <rect
                {...strip(i)}
                y={PAD.t}
                height={H - PAD.t - PAD.b}
                className="age-hit"
                tabIndex={0}
                role="button"
                aria-pressed={active === i}
                aria-label={`${g.label}: median ${num(g.median)} MAD, average ${num(g.average)} MAD`}
                onMouseEnter={() => setActive(i)}
                onFocus={() => setActive(i)}
                onClick={() => setActive(i)}
              />
            </g>
          ))}
        </svg>
        <p className="age-readout" aria-live="polite">
          {shown ? (
            <>
              <strong>{shown.label}</strong>: median {num(shown.median)} MAD, average {num(shown.average)} MAD. Half of
              workers earn {num(shown.p25)} to {num(shown.p75)}, and 80% earn {num(shown.p10)} to {num(shown.p90)}.
            </>
          ) : (
            <span className="hint">Point at an age group to see its spread.</span>
          )}
        </p>
        <figcaption className="legend-line">
          <span className="key line-med" /> median
          <span className="key line-avg" /> average
          <span className="key band-inner" /> middle half of workers
          <span className="key band-outer" /> 80% of workers.
          Monthly gross pay in MAD. Source: <SourceTag source={sources[first?.source ?? '']} />.
        </figcaption>
      </figure>
    </section>
  )
}
