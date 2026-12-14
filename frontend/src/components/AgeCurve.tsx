import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { AgeGroup, Source } from '../api'
import { kmad, num } from '../format'
import SourceTag from './SourceTag'

const W = 760, H = 360, PAD = { l: 100, r: 44, t: 24, b: 44 }
const Y_MAX = 15000

export default function AgeCurve({ groups, sources }: { groups: AgeGroup[]; sources: Record<string, Source> }) {
  const root = useRef<HTMLElement>(null)
  const x = (i: number) => PAD.l + (i / Math.max(1, groups.length - 1)) * (W - PAD.l - PAD.r)
  const y = (v: number) => PAD.t + (1 - v / Y_MAX) * (H - PAD.t - PAD.b)

  const line = (key: keyof AgeGroup) => groups.map((g, i) => `${i ? 'L' : 'M'}${x(i)},${y(g[key] as number)}`).join(' ')
  const band = (lo: keyof AgeGroup, hi: keyof AgeGroup) =>
    groups.map((g, i) => `${i ? 'L' : 'M'}${x(i)},${y(g[hi] as number)}`).join(' ') +
    ' ' +
    [...groups].reverse().map((g, i) => `L${x(groups.length - 1 - i)},${y(g[lo] as number)}`).join(' ') +
    ' Z'

  useGSAP(
    () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: '.age-svg', start: 'top 75%' } })
      tl.from('.age-band', { opacity: 0, duration: 0.8, stagger: 0.2 })
      document.querySelectorAll<SVGPathElement>('.age-line').forEach((p) => {
        const len = p.getTotalLength()
        gsap.set(p, { strokeDasharray: len, strokeDashoffset: len })
        tl.to(p, { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut' }, 0.2)
      })
      tl.from('.age-point', { scale: 0, transformOrigin: 'center', stagger: 0.08, ease: 'back.out(3)' }, 0.9)
    },
    { scope: root, dependencies: [groups.length] },
  )

  const src = sources[groups[0]?.source]

  return (
    <section className="section" id="age" ref={root}>
      <div className="section-head">
        <p className="kicker">04 · Age</p>
        <h2>
          Pay <em>peaks</em> between 35 and 44.
        </h2>
        <p className="lede">
          The median rises until the 35–44 bracket, then eases off. The gap between the lowest and highest paid is
          widest in mid-career, from 35 to 54.
        </p>
      </div>
      <svg className="age-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Monthly pay by age group">
        {[0, 5000, 10000, 15000].map((v) => (
          <g key={v}>
            <line x1={40} x2={W - 10} y1={y(v)} y2={y(v)} className="grid-line" />
            <text x={30} y={y(v) + 4} className="axis-label" textAnchor="end">
              {kmad(v)}
            </text>
          </g>
        ))}
        <path d={band('p10', 'p90')} className="age-band outer" />
        <path d={band('p25', 'p75')} className="age-band inner" />
        <path d={line('average')} className="age-line avg" />
        <path d={line('median')} className="age-line med" />
        {groups.map((g, i) => (
          <g key={g.label}>
            <circle cx={x(i)} cy={y(g.median)} r={6} className="age-point" />
            <text x={x(i)} y={y(g.median) - 14} className="point-label" textAnchor="middle">
              {num(g.median)}
            </text>
            <text x={x(i)} y={H - 14} className="axis-label" textAnchor="middle">
              {g.label}
            </text>
          </g>
        ))}
      </svg>
      <div className="legend">
        <span><i className="sw med" /> median</span>
        <span><i className="sw avg" /> average</span>
        <span><i className="sw inner" /> middle half (P25–P75)</span>
        <span><i className="sw outer" /> 80% of workers (P10–P90)</span>
        <SourceTag source={src} />
      </div>
    </section>
  )
}
