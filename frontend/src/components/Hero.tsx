import { useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'
import type { Benchmark, Overview, Source } from '../api'
import { mad, mainValue, num } from '../format'
import { DUR, EASE } from '../motion'
import { roleName, startEdge, useLang } from '../i18n'
import SourceTag from './SourceTag'

/** Jobs most readers know, from the one large survey of gross pay, so every rung measures the same thing. */
const LANDMARK_JOBS = ['Chief Executive Officer', 'Software Engineer', 'Pilot', 'Security Guard', 'Nursery School Teacher Assistant']

/** The ladder is drawn to a straight (linear) scale up to this many dirhams, so the gaps look as big as they are. */
const LADDER_MAX = 25000
const SLIDER = { min: 2000, max: 25000, step: 100 }

type Marker = 'p90' | 'average' | 'smig' | 'p10'
type Rung = { key: string; value: number; kind: 'job' | 'marker' | 'wage'; role?: string; marker?: Marker }

export default function Hero({
  overview,
  benchmarks,
  sources,
}: {
  overview: Overview
  benchmarks: Benchmark[]
  sources: Record<string, Source>
}) {
  const { t, lang } = useLang()
  const h = t.hero
  const root = useRef<HTMLElement>(null)
  const ladder = useRef<HTMLOListElement>(null)
  const [input, setInput] = useState('')
  const s = overview.stats
  const smig = s.smig_monthly?.value ?? 0
  const avg = s.national_average?.value ?? 0
  const p10 = s.p10?.value ?? 0
  const p90 = s.p90?.value ?? 0

  const paidJobs = useMemo(() => benchmarks.filter((b) => b.source === 'paylab' && b.average != null), [benchmarks])

  const rungs = useMemo<Rung[]>(() => {
    const jobs = LANDMARK_JOBS.flatMap((role) => {
      const b = paidJobs.find((j) => j.role === role)
      return b ? [{ key: `job-${b.id}`, role: b.role, value: b.average!, kind: 'job' as const }] : []
    })
    return [
      ...jobs,
      { key: 'p90', marker: 'p90' as const, value: p90, kind: 'marker' as const },
      { key: 'avg', marker: 'average' as const, value: avg, kind: 'marker' as const },
      { key: 'smig', marker: 'smig' as const, value: smig, kind: 'wage' as const },
      { key: 'p10', marker: 'p10' as const, value: p10, kind: 'marker' as const },
    ]
      .filter((r) => r.value > 0)
      .sort((a, b) => b.value - a.value)
  }, [paidJobs, avg, smig, p10, p90])

  const label = (r: Rung) => (r.role ? roleName(r.role) : h[r.marker!])
  const top = rungs.find((r) => r.kind === 'job')
  const pay = Number(input)
  const hasPay = input.trim() !== '' && pay > 0
  const at = (v: number) => Math.min(v, LADDER_MAX) / LADDER_MAX

  // The page's one orchestrated entrance: the question, the headline word by word, then the ladder builds from the bottom.
  useGSAP(
    () => {
      const split = SplitText.create('.hero h1', { type: 'words', mask: 'words' })
      gsap
        .timeline({ defaults: { ease: EASE.enter }, onComplete: () => split.revert() })
        .from('.hero-ar', { y: 14, opacity: 0, duration: DUR.base })
        .from(split.words, { yPercent: 110, duration: DUR.slow, stagger: 0.07 }, 0.05)
        .from('.hero-lede', { y: 14, opacity: 0, duration: DUR.base }, 0.4)
        .from('.rung-bar', { scaleX: 0, transformOrigin: `${startEdge()} center`, duration: DUR.slow, stagger: { each: 0.08, from: 'end' } }, 0.6)
        .from('.rung-label, .rung-value', { opacity: 0, x: lang === 'ar' ? 8 : -8, duration: DUR.base, stagger: { each: 0.04, from: 'end' } }, 0.7)
        .from('.you, .ladder-note, .facts > div', { y: 12, opacity: 0, duration: DUR.base, stagger: 0.08 }, 1.3)
    },
    { scope: root },
  )

  // Your marker glides to your pay as you type or drag; it fades in the first time.
  useGSAP(
    () => {
      if (!ladder.current) return
      if (!hasPay) {
        gsap.to('.you-marker', { opacity: 0, duration: DUR.quick })
        return
      }
      const shown = gsap.getProperty('.you-marker', 'opacity') === 1
      gsap.to(ladder.current, { '--p': at(pay), duration: shown ? DUR.base : 0, ease: EASE.move, overwrite: 'auto' })
      gsap.to('.you-marker', { opacity: 1, duration: DUR.quick })
      gsap.fromTo('.verdict', { opacity: 0.4 }, { opacity: 1, duration: DUR.quick, overwrite: 'auto' })
    },
    { scope: root, dependencies: [hasPay, pay] },
  )

  const verdict = useMemo(() => {
    if (!hasPay) return null
    const lines: string[] = []
    if (pay < smig) lines.push(h.belowSmig(mad(smig)))
    if (pay < p10) lines.push(h.low10)
    else if (pay > p90) lines.push(h.top10)
    else lines.push(h.middle)
    const diff = Math.round((pay / avg - 1) * 100)
    lines.push(
      pay / avg >= 2
        ? h.timesAverage((pay / avg).toFixed(1), mad(avg))
        : Math.abs(diff) < 3
          ? h.aboutAverage(mad(avg))
          : diff > 0
            ? h.aboveAverage(diff, mad(avg))
            : h.belowAverage(-diff, mad(avg)),
    )
    const nearest = [...paidJobs].sort(
      (a, b) => Math.abs(Math.log(mainValue(a) / pay)) - Math.abs(Math.log(mainValue(b) / pay)),
    )[0]
    // Only name a job when it really is close (within 15%); the survey has few jobs in the middle of the range.
    if (nearest && Math.abs(nearest.average! / pay - 1) <= 0.15) lines.push(h.closeTo(roleName(nearest.role), mad(nearest.average)))
    return lines.join(' ')
    // lang: the sentences are rebuilt in the new language when it changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasPay, pay, smig, p10, p90, avg, paidJobs, lang])

  const byValue = useMemo(() => benchmarks.map(mainValue).sort((a, b) => a - b), [benchmarks])
  const median = byValue[Math.floor(byValue.length / 2)]
  const gap = Math.round(((s.men_average?.value ?? 0) / (s.women_average?.value || 1) - 1) * 100)

  return (
    <header className="hero" id="top" ref={root}>
      <div className="hero-text">
        <p className="hero-ar" lang={h.tagline.lang} dir={h.tagline.lang === 'ar' ? 'rtl' : 'ltr'}>
          {h.tagline.text}
        </p>
        {/* Keyed by language: the intro splits this heading into words, and a new language needs a fresh element. */}
        <h1 key={lang}>{h.title}</h1>
        <p className="hero-lede">
          {top && smig > 0 ? h.ledeTop(label(top), Math.round(top.value / smig)) : ''}
          {h.lede}
        </p>
      </div>

      <div className="hero-grid">
        <div className="ladder-wrap">
          <ol className="ladder" ref={ladder} aria-label={h.ladderAria}>
            {rungs.map((r) => (
              <li
                key={r.key}
                className={`rung kind-${r.kind} ${hasPay ? (r.value <= pay ? 'under-you' : 'over-you') : ''}`}
              >
                <span className="rung-label">{label(r)}</span>
                <span className="rung-track">
                  <span className="rung-bar" style={{ width: `${at(r.value) * 100}%` }} />
                </span>
                <span className="rung-value">{num(r.value)}</span>
              </li>
            ))}
            <li className="you-marker" aria-hidden style={{ opacity: 0 }}>
              <span>
                {h.you}: {hasPay ? (pay > LADDER_MAX ? `${num(LADDER_MAX)}+` : num(pay)) : ''}
              </span>
            </li>
          </ol>
          <p className="ladder-note">
            {h.noteJobs} <SourceTag source={sources.paylab} short />. {h.noteSmig} <SourceTag source={sources.smig} short />.
          </p>
        </div>

        <div className="you">
          <label htmlFor="you-pay">{h.payLabel}</label>
          <input
            id="you-pay"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder={h.placeholder}
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <input
            type="range"
            aria-label={h.sliderAria}
            min={SLIDER.min}
            max={SLIDER.max}
            step={SLIDER.step}
            value={hasPay ? Math.min(Math.max(pay, SLIDER.min), SLIDER.max) : avg}
            onChange={(e) => setInput(e.target.value)}
          />
          <p className="verdict" aria-live="polite">
            {verdict ?? h.hint}
          </p>
        </div>
      </div>

      <dl className="facts">
        <div>
          <dt>{h.factMedian}</dt>
          <dd>{mad(median)}</dd>
        </div>
        <div>
          <dt>{h.factCivil}</dt>
          <dd>{h.factCivilValue(mad(s.civil_servant_average?.value))}</dd>
        </div>
        <div>
          <dt>{h.factGap}</dt>
          <dd>{h.factGapValue(gap)}</dd>
        </div>
      </dl>
    </header>
  )
}
