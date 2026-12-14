import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'
import type { Benchmark, Overview, Source } from '../api'
import { describe, kindOf, kmad, logPos, mainValue, num, SCALE_TICKS, type Kind } from '../format'
import { DUR, EASE } from '../motion'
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

const summary = (d: Dot) =>
  `${d.b.role}, ${d.b.sector.name}: ${describe(d.b)}${d.b.experience ? `, ${d.b.experience}` : ''}`

/** How far from a dot a pointer still picks it: generous, so 8px dots work under a finger. */
const PICK_RADIUS = 36

const KEY_STEP: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 10, PageDown: -10 }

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
  const halo = useRef<SVGCircleElement>(null)
  const [width, setWidth] = useState(1100)
  const [activeId, setActiveId] = useState<number | null>(null)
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
  const x = (v: number) => pad + (logPos(v) / 100) * (width - pad * 2)

  const dots = useMemo(() => {
    const xs = (v: number) => pad + (logPos(v) / 100) * (width - pad * 2)
    return swarm(
      benchmarks.map((b) => {
        const v = mainValue(b)
        return { b, v, kind: kindOf(sources[b.source]), x: xs(v) }
      }),
      r,
    )
  }, [benchmarks, sources, width, r])

  const order = useMemo(() => [...dots].sort((a, b) => a.v - b.v), [dots])
  const active = dots.find((d) => d.b.id === activeId) ?? null
  const activeIndex = active ? order.indexOf(active) : -1
  const median = order[Math.floor(order.length / 2)]

  const spread = Math.max(40, ...dots.map((d) => Math.abs(d.y))) + r + 4
  const H = spread * 2 + 70
  const mid = spread + 36

  // The page's one orchestrated entrance: the question, the headline word by word, then every job drops into place.
  useGSAP(
    () => {
      const split = SplitText.create('.hero h1', { type: 'words', mask: 'words' })
      const tl = gsap.timeline({ defaults: { ease: EASE.enter }, onComplete: () => split.revert() })
      tl.from('.hero-ar', { y: 14, opacity: 0, duration: DUR.base })
        .from(split.words, { yPercent: 110, duration: DUR.slow, stagger: 0.07 }, 0.05)
        .from('.hero-lede', { y: 14, opacity: 0, duration: DUR.base }, 0.4)
        .from('.tick, .tick-label', { opacity: 0, duration: DUR.base }, 0.55)
        .from('.swarm-dot', { y: -60, opacity: 0, duration: 0.7, stagger: { each: 0.012, from: 'start' } }, 0.6)
        .from('.ref-line line', { drawSVG: '0%', duration: DUR.slow, ease: EASE.move, stagger: 0.15 }, 1.6)
        .from('.ref-label', { opacity: 0, x: -6, duration: DUR.base, stagger: 0.15 }, 1.8)
        .from('.readout > *, .facts > div', { y: 10, opacity: 0, duration: DUR.base, stagger: 0.06 }, 1.7)
    },
    { scope: root },
  )

  // The highlight ring glides from one job to the next instead of jumping.
  useGSAP(
    () => {
      if (!active || !halo.current) return
      const to = { attr: { cx: active.x, cy: mid + active.y } }
      if (halo.current.style.opacity !== '1') {
        gsap.set(halo.current, { ...to, opacity: 1 })
        gsap.from(halo.current, { attr: { r: 0 }, duration: DUR.quick, ease: EASE.pop })
      } else {
        gsap.to(halo.current, { ...to, duration: DUR.quick, ease: EASE.move, overwrite: 'auto' })
      }
      gsap.fromTo('.readout-line', { opacity: 0.35, y: 3 }, { opacity: 1, y: 0, duration: DUR.quick, overwrite: 'auto' })
    },
    { scope: root, dependencies: [activeId, width] },
  )

  function pick(e: PointerEvent<SVGSVGElement>) {
    const rect = e.currentTarget.getBoundingClientRect()
    const px = e.clientX - rect.left
    const py = e.clientY - rect.top
    let best: Dot | null = null
    let bestDist = PICK_RADIUS
    for (const d of dots) {
      const dist = Math.hypot(d.x - px, mid + d.y - py)
      if (dist < bestDist) {
        best = d
        bestDist = dist
      }
    }
    if (best) setActiveId(best.b.id)
  }

  function onKey(e: KeyboardEvent<SVGSVGElement>) {
    const from = activeIndex < 0 ? order.indexOf(median) : activeIndex
    const step = KEY_STEP[e.key]
    const next = e.key === 'Home' ? 0 : e.key === 'End' ? order.length - 1 : step != null ? from + step : null
    if (next == null) return
    e.preventDefault()
    setActiveId(order[Math.min(order.length - 1, Math.max(0, next))].b.id)
  }

  const smig = s.smig_monthly?.value ?? 0
  const avg = s.national_average?.value ?? 0
  const gap = Math.round(((s.men_average?.value ?? 0) / (s.women_average?.value || 1) - 1) * 100)

  return (
    <header className="hero" id="top" ref={root}>
      <div className="hero-text">
        <p className="hero-ar" lang="ar" dir="rtl">
          كم يربح المغاربة؟
        </p>
        <h1>What Morocco’s jobs pay</h1>
        <p className="hero-lede">
          {overview.counts.benchmarks} monthly salary figures for {overview.counts.roles} jobs, from nursery school
          assistants and tailors to senior bankers and specialist doctors. Each dot is one figure.
        </p>
      </div>

      <div className="swarm" ref={box}>
        <svg
          width={width}
          height={H}
          tabIndex={0}
          role="slider"
          aria-label="Salary figures, from lowest to highest paid"
          aria-valuemin={1}
          aria-valuemax={order.length}
          aria-valuenow={activeIndex + 1 || undefined}
          aria-valuetext={active ? summary(active) : 'No job chosen yet'}
          onPointerMove={pick}
          onPointerDown={pick}
          onKeyDown={onKey}
          onFocus={() => setActiveId((id) => id ?? median?.b.id ?? null)}
        >
          {SCALE_TICKS.map((t) => (
            <g key={t} transform={`translate(${x(t)} 0)`}>
              <line y1={30} y2={H - 26} className="tick" />
              <text y={H - 6} textAnchor="middle" className="tick-label">
                {kmad(t)}
              </text>
            </g>
          ))}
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
            <circle key={d.b.id} className={`swarm-dot kind-${d.kind}`} cx={d.x} cy={mid + d.y} r={r} />
          ))}
          <circle ref={halo} className="halo" r={r + 5} style={{ opacity: 0 }} />
        </svg>
      </div>

      <div className="readout">
        <p className="readout-line">
          {active ? (
            <>
              <strong>{active.b.role}</strong>, {active.b.sector.name}: {describe(active.b)}
              {active.b.experience ? `, ${active.b.experience}` : ''}. <SourceTag source={sources[active.b.source]} />
            </>
          ) : (
            <span className="hint">
              Point at a dot or drag along the chart to see the job. With a keyboard, use the arrow keys.
            </span>
          )}
        </p>
        <p className="legend-line">
          <span className="key kind-paid" /> salaries people are paid
          <span className="key kind-ask" /> what job seekers ask for
          <span className="key kind-rough" /> unverified ranges, at their midpoint. Monthly pay in MAD.
        </p>
      </div>

      <dl className="facts">
        <div>
          <dt>Half the figures are below</dt>
          <dd>{num(median?.v)} MAD</dd>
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
