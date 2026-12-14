import { useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { Benchmark, Overview, Source } from '../api'
import { describe, kindOf, kmad, logPos, mainValue, num, SCALE_TICKS, type Kind } from '../format'
import SourceTag from './SourceTag'

type Dot = { b: Benchmark; v: number; kind: Kind; x: number; y: number }

/** Lays dots along the x axis and stacks them up and down so none overlap (a beeswarm). */
function swarm(items: Omit<Dot, 'y'>[], r: number) {
  const placed: Dot[] = []
  const gap = r * 2 + 1.5
  for (const it of [...items].sort((a, b) => a.x - b.x)) {
    const near = placed.filter((p) => Math.abs(p.x - it.x) < gap)
    let y = 0
    for (let step = 0; step < 80; step++) {
      y = step === 0 ? 0 : Math.ceil(step / 2) * (step % 2 ? -1 : 1) * (gap * 0.5)
      if (near.every((p) => Math.hypot(p.x - it.x, p.y - y) >= gap)) break
    }
    placed.push({ ...it, y })
  }
  return placed
}

export default function Hero({
  overview,
  benchmarks,
  sources,
}: {
  overview: Overview
  benchmarks: Benchmark[]
  sources: Record<string, Source>
}) {
  const root = useRef<HTMLElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(1100)
  const [active, setActive] = useState<Dot | null>(null)
  const s = overview.stats

  useEffect(() => {
    const el = box.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const r = width < 640 ? 4 : 6
  const pad = 8

  const dots = useMemo(() => {
    const x = (v: number) => pad + (logPos(v) / 100) * (width - pad * 2)
    return swarm(
      benchmarks.map((b) => {
        const v = mainValue(b)
        return { b, v, kind: kindOf(sources[b.source]), x: x(v) }
      }),
      r,
    )
  }, [benchmarks, sources, width, r])

  const x = (v: number) => pad + (logPos(v) / 100) * (width - pad * 2)
  const spread = Math.max(40, ...dots.map((d) => Math.abs(d.y))) + r + 4
  const H = spread * 2 + 70
  const mid = spread + 36

  // The one orchestrated moment on the page: every job drops into its place on the scale.
  useGSAP(
    () => {
      gsap.from('.swarm-dot', {
        y: -60,
        opacity: 0,
        duration: 0.8,
        ease: 'power3.out',
        stagger: { each: 0.014, from: 'start' },
        delay: 0.2,
      })
      gsap.from('.ref-line', { opacity: 0, duration: 0.6, delay: 1.4, stagger: 0.15 })
    },
    { scope: root, dependencies: [benchmarks.length] },
  )

  const smig = s.smig_monthly?.value ?? 0
  const avg = s.national_average?.value ?? 0
  const gap = Math.round(((s.men_average?.value ?? 0) / (s.women_average?.value || 1) - 1) * 100)
  const byValue = [...dots].sort((a, b) => a.v - b.v)
  const median = byValue[Math.floor(byValue.length / 2)]?.v

  return (
    <header className="hero" id="top" ref={root}>
      <div className="hero-text">
        <p className="hero-ar" lang="ar" dir="rtl">
          كم يربح المغاربة؟
        </p>
        <h1>What Morocco’s jobs pay</h1>
        <p className="hero-lede">
          {overview.counts.benchmarks} monthly salary figures for {overview.counts.roles} jobs, from nursery
          school assistants and tailors to senior bankers and specialist doctors. Each dot is one figure. Point at one to see the job.
        </p>
      </div>

      <div className="swarm" ref={box}>
        <svg width={width} height={H} role="img" aria-label="Every salary figure on one scale, from 2,000 to 65,000 MAD a month">
          {SCALE_TICKS.map((t) => (
            <g key={t} transform={`translate(${x(t)} 0)`}>
              <line y1={30} y2={H - 26} className="tick" />
              <text y={H - 6} textAnchor="middle" className="tick-label">
                {kmad(t)}
              </text>
            </g>
          ))}
          {width >= 640 && (
            <text x={width - pad} y={H - 6} textAnchor="end" className="tick-label unit">
              MAD a month
            </text>
          )}
          {[
            { v: smig, label: `Minimum wage ${num(smig)}`, y: 26 },
            { v: avg, label: `Average ${num(avg)}`, y: 10 },
          ].map((ref) => (
            <g key={ref.label} className="ref-line" transform={`translate(${x(ref.v)} 0)`}>
              <line y1={ref.y - 10} y2={H - 26} />
              <text y={ref.y} x={6} className="ref-label">
                {ref.label}
              </text>
            </g>
          ))}
          {dots.map((d) => (
            <circle
              key={d.b.id}
              className={`swarm-dot kind-${d.kind} ${active?.b.id === d.b.id ? 'on' : ''}`}
              cx={d.x}
              cy={mid + d.y}
              r={active?.b.id === d.b.id ? r + 2.5 : r}
              onMouseEnter={() => setActive(d)}
              onClick={() => setActive(d)}
            />
          ))}
        </svg>
      </div>

      <div className="readout" aria-live="polite">
        {active ? (
          <p>
            <strong>{active.b.role}</strong>, {active.b.sector.name}: {describe(active.b)}{active.b.experience ? `, ${active.b.experience}` : ''}.{' '}
            <SourceTag source={sources[active.b.source]} />
          </p>
        ) : (
          <p className="legend-line">
            <span className="key kind-paid" /> salaries people are paid
            <span className="key kind-ask" /> what job seekers ask for
            <span className="key kind-rough" /> unverified ranges, at their midpoint. Monthly pay in MAD.
          </p>
        )}
      </div>

      <dl className="facts">
        <div>
          <dt>Half the figures are below</dt>
          <dd>{num(median)} MAD</dd>
        </div>
        <div>
          <dt>80% of workers earn between</dt>
          <dd>
            {num(s.p10?.value)} and {num(s.p90?.value)} MAD
          </dd>
        </div>
        <div>
          <dt>Civil servants average</dt>
          <dd>{num(s.civil_servant_average?.value)} MAD net</dd>
        </div>
        <div>
          <dt>Men earn more than women by</dt>
          <dd>{gap}% on average</dd>
        </div>
      </dl>
    </header>
  )
}
