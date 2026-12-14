import type { AgeGroup, Source } from '../api'
import { kmad, num } from '../format'
import SourceTag from './SourceTag'

const W = 760, H = 340, PAD = { l: 44, r: 30, t: 28, b: 40 }
const Y_MAX = 15000

export default function AgeCurve({ groups, sources }: { groups: AgeGroup[]; sources: Record<string, Source> }) {
  const x = (i: number) => PAD.l + (i / Math.max(1, groups.length - 1)) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - v / Y_MAX) * (H - PAD.t - PAD.b)
  const line = (key: keyof AgeGroup) => groups.map((g, i) => `${i ? 'L' : 'M'}${x(i)},${y(g[key] as number)}`).join(' ')
  const band = (lo: keyof AgeGroup, hi: keyof AgeGroup) =>
    groups.map((g, i) => `${i ? 'L' : 'M'}${x(i)},${y(g[hi] as number)}`).join(' ') +
    ' ' +
    [...groups].reverse().map((g, i) => `L${x(groups.length - 1 - i)},${y(g[lo] as number)}`).join(' ') +
    ' Z'

  const first = groups[0]
  const peak = groups.reduce((a, b) => (b.median > a.median ? b : a), groups[0])

  return (
    <section className="section" id="age">
      <div className="section-head">
        <h2>Pay climbs until your early forties, then levels off</h2>
        <p className="lede">
          The median goes from {num(first?.median)} MAD for under-25s to {num(peak?.median)} MAD at {peak?.label}. The
          gap between the lowest and best paid is widest from 35 to 54.
        </p>
      </div>

      <figure className="age">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Monthly pay by age group">
          {[0, 5000, 10000, 15000].map((v) => (
            <g key={v}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="grid" />
              <text x={PAD.l - 10} y={y(v) + 4} className="axis" textAnchor="end">
                {kmad(v)}
              </text>
            </g>
          ))}
          <path d={band('p10', 'p90')} className="band outer" />
          <path d={band('p25', 'p75')} className="band inner" />
          <path d={line('average')} className="curve avg" />
          <path d={line('median')} className="curve med" />
          {groups.map((g, i) => (
            <g key={g.label}>
              <circle cx={x(i)} cy={y(g.median)} r={5} className="point" />
              <text x={x(i)} y={y(g.median) - 12} className="point-label" textAnchor="middle">
                {num(g.median)}
              </text>
              <text x={x(i)} y={H - 12} className="axis" textAnchor="middle">
                {g.label}
              </text>
            </g>
          ))}
        </svg>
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
