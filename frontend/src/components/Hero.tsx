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

type Note = { d: Dot; left: number; lines: [string, string] }

/** Rough width of a 13px label in Readex Pro, which runs wide. */
const textWidth = (s: string) => s.length * 7.2

/**
 * Names a few dots right on the chart, so "each dot is a job" is plain without hovering:
 * a job most readers know, then the lowest and the highest figure. A label that would overlap one already
 * placed is left out, which is how narrow screens end up with fewer labels.
 */
function placeNotes(order: Dot[], width: number, pad: number) {
  const familiar = order.find((d) => d.b.role === 'Software Engineer')
  const wanted = [familiar, order[0], order[order.length - 1]].filter((d): d is Dot => d != null)
  const placed: Note[] = []
  for (const d of wanted) {
    if (placed.some((n) => n.d === d)) continue
    const lines: [string, string] = [d.b.role, `${num(d.v)} MAD`]
    const w = Math.max(...lines.map(textWidth))
    const left = Math.min(Math.max(d.x - w / 2, pad), width - pad - w)
    const clash = placed.some((n) => {
      const nw = Math.max(...n.lines.map(textWidth))
      return left < n.left + nw + 14 && left + w + 14 > n.left
    })
    if (!clash) placed.push({ d, left, lines })
  }
  return placed
}

/** The biggest group of identical asking salaries: the tall column of rings needs a word of explanation. */
function tallestAskStack(dots: Dot[]) {
  const groups = new Map<number, Dot[]>()
  for (const d of dots) if (d.kind === 'ask') groups.set(d.v, [...(groups.get(d.v) ?? []), d])
  const biggest = [...groups.values()].sort((a, b) => b.length - a.length)[0]
  if (!biggest || biggest.length < 5) return null
  const top = biggest.reduce((a, b) => (b.y < a.y ? b : a))
  return { top, count: biggest.length, value: top.v }
}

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

  // Vertical layout: reference labels on top, the swarm, a band for the job labels, then the axis.
  const spread = Math.max(40, ...dots.map((d) => Math.abs(d.y))) + r + 4
  const mid = 36 + spread
  const swarmBottom = mid + spread
  const NOTE_BAND = 42
  const axisY = swarmBottom + NOTE_BAND
  const H = axisY + 46

  const notes = useMemo(() => placeNotes(order, width, pad), [order, width])
  const stack = useMemo(() => tallestAskStack(dots), [dots])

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
        // Dashed lines grow downwards with scaleY: drawing them stroke by stroke would replace their dash pattern.
        .from('.ref-line line', { scaleY: 0, transformOrigin: '50% 0%', duration: DUR.slow, ease: EASE.move, stagger: 0.15 }, 1.6)
        .from('.ref-label', { opacity: 0, x: -6, duration: DUR.base, stagger: 0.15 }, 1.8)
        .from('.note', { opacity: 0, y: 6, duration: DUR.base, stagger: 0.12 }, 1.9)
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
              <line y1={30} y2={axisY} className="tick" />
              <text y={axisY + 18} textAnchor="middle" className="tick-label">
                {kmad(t)}
              </text>
            </g>
          ))}
          {[
            { v: smig, label: `Minimum wage ${num(smig)}`, y: 26 },
            { v: avg, label: `Average ${num(avg)}`, y: 10 },
          ].map((ref) => (
            <g key={ref.label} className="ref-line" transform={`translate(${x(ref.v)} 0)`}>
              <line y1={ref.y - 10} y2={axisY} />
              <text y={ref.y} x={6} className="ref-label">
                {ref.label}
              </text>
            </g>
          ))}
          <g className="axis-caption">
            <text x={pad} y={axisY + 40}>Lower pay</text>
            <text x={width / 2} y={axisY + 40} textAnchor="middle">
              Monthly pay in MAD
            </text>
            <text x={width - pad} y={axisY + 40} textAnchor="end">
              Higher pay
            </text>
          </g>
          {notes.map((n) => (
            <g key={n.d.b.id} className="note" aria-hidden>
              <line x1={n.d.x} x2={n.d.x} y1={mid + n.d.y + r + 2} y2={swarmBottom + 4} className="note-leader" />
              <text x={n.left} y={swarmBottom + 18} className="note-role">
                {n.lines[0]}
              </text>
              <text x={n.left} y={swarmBottom + 33} className="note-value">
                {n.lines[1]}
              </text>
            </g>
          ))}
          {/* On phones the dots are too close together to leave room for this note. */}
          {stack && width >= 640 && (
            <text
              className="note note-stack"
              aria-hidden
              x={stack.top.x + (stack.top.x < width / 2 ? r + 10 : -r - 10)}
              y={mid + stack.top.y + 4}
              textAnchor={stack.top.x < width / 2 ? 'start' : 'end'}
            >
              <tspan>{stack.count} jobs where candidates</tspan>
              <tspan x={stack.top.x + (stack.top.x < width / 2 ? r + 10 : -r - 10)} dy={15}>
                ask for exactly {num(stack.value)}
              </tspan>
            </text>
          )}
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
