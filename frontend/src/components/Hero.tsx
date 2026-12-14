import { useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'
import type { Benchmark, Overview, Source } from '../api'
import { mainValue, num } from '../format'
import { DUR, EASE } from '../motion'
import SourceTag from './SourceTag'

/** Jobs most readers know, from the one large survey of gross pay, so every rung measures the same thing. */
const LANDMARK_JOBS = ['Chief Executive Officer', 'Software Engineer', 'Pilot', 'Security Guard', 'Nursery School Teacher Assistant']

/** The ladder is drawn to a straight (linear) scale up to this many dirhams, so the gaps look as big as they are. */
const LADDER_MAX = 25000
const SLIDER = { min: 2000, max: 25000, step: 100 }

type Rung = { key: string; label: string; value: number; kind: 'job' | 'marker' | 'wage' }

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
      return b ? [{ key: `job-${b.id}`, label: b.role, value: b.average!, kind: 'job' as const }] : []
    })
    return [
      ...jobs,
      { key: 'p90', label: '9 in 10 workers earn less than this', value: p90, kind: 'marker' as const },
      { key: 'avg', label: 'Average pay', value: avg, kind: 'marker' as const },
      { key: 'smig', label: 'Legal minimum wage', value: smig, kind: 'wage' as const },
      { key: 'p10', label: '1 in 10 workers earns less than this', value: p10, kind: 'marker' as const },
    ]
      .filter((r) => r.value > 0)
      .sort((a, b) => b.value - a.value)
  }, [paidJobs, avg, smig, p10, p90])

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
        .from('.rung-bar', { scaleX: 0, transformOrigin: 'left center', duration: DUR.slow, stagger: { each: 0.08, from: 'end' } }, 0.6)
        .from('.rung-label, .rung-value', { opacity: 0, x: -8, duration: DUR.base, stagger: { each: 0.04, from: 'end' } }, 0.7)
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
    if (pay < smig) lines.push(`That is below the legal minimum wage of ${num(smig)} MAD for a full-time job.`)
    if (pay < p10) lines.push('That puts you among the lowest-paid 10% of workers.')
    else if (pay > p90) lines.push('That puts you among the best-paid 10% of workers.')
    else lines.push('That is within the middle 80% of workers.')
    const diff = Math.round((pay / avg - 1) * 100)
    lines.push(
      pay / avg >= 2
        ? `It is about ${(pay / avg).toFixed(1)} times the average of ${num(avg)} MAD.`
        : Math.abs(diff) < 3
        ? `It is about the average of ${num(avg)} MAD.`
        : `It is ${Math.abs(diff)}% ${diff > 0 ? 'above' : 'below'} the average of ${num(avg)} MAD.`,
    )
    const nearest = [...paidJobs].sort(
      (a, b) => Math.abs(Math.log(mainValue(a) / pay)) - Math.abs(Math.log(mainValue(b) / pay)),
    )[0]
    // Only name a job when it really is close (within 15%); the survey has few jobs in the middle of the range.
    if (nearest && Math.abs(nearest.average! / pay - 1) <= 0.15)
      lines.push(`Close to the average for ${nearest.role} (${num(nearest.average)} MAD).`)
    return lines.join(' ')
  }, [hasPay, pay, smig, p10, p90, avg, paidJobs])

  const byValue = useMemo(() => benchmarks.map(mainValue).sort((a, b) => a - b), [benchmarks])
  const median = byValue[Math.floor(byValue.length / 2)]
  const gap = Math.round(((s.men_average?.value ?? 0) / (s.women_average?.value || 1) - 1) * 100)

  return (
    <header className="hero" id="top" ref={root}>
      <div className="hero-text">
        <p className="hero-ar" lang="ar" dir="rtl">
          كم يربح المغاربة؟
        </p>
        <h1>What Morocco’s jobs pay</h1>
        <p className="hero-lede">
          {top && smig > 0 ? `A ${top.label.toLowerCase()} earns about ${Math.round(top.value / smig)} times the minimum wage. ` : ''}
          Here is the ladder in between, in monthly pay before tax, and where your own salary sits on it.
        </p>
      </div>

      <div className="hero-grid">
        <div className="ladder-wrap">
          <ol className="ladder" ref={ladder} aria-label="Monthly gross pay, highest first">
            {rungs.map((r) => (
              <li
                key={r.key}
                className={`rung kind-${r.kind} ${hasPay ? (r.value <= pay ? 'under-you' : 'over-you') : ''}`}
              >
                <span className="rung-label">{r.label}</span>
                <span className="rung-track">
                  <span className="rung-bar" style={{ width: `${at(r.value) * 100}%` }} />
                </span>
                <span className="rung-value">{num(r.value)}</span>
              </li>
            ))}
            <li className="you-marker" aria-hidden style={{ opacity: 0 }}>
              <span>You: {hasPay ? (pay > LADDER_MAX ? `${num(LADDER_MAX)}+` : num(pay)) : ''}</span>
            </li>
          </ol>
          <p className="ladder-note">
            Monthly gross pay in MAD. Jobs, average and the 1 in 10 lines: <SourceTag source={sources.paylab} short />.
            Minimum wage: <SourceTag source={sources.smig} short />.
          </p>
        </div>

        <div className="you">
          <label htmlFor="you-pay">Your monthly pay before tax, in MAD</label>
          <input
            id="you-pay"
            type="number"
            inputMode="numeric"
            min={0}
            placeholder="e.g. 8000"
            value={input}
            onChange={(e) => setInput(e.target.value)}
          />
          <input
            type="range"
            aria-label="Your monthly pay, slider"
            min={SLIDER.min}
            max={SLIDER.max}
            step={SLIDER.step}
            value={hasPay ? Math.min(Math.max(pay, SLIDER.min), SLIDER.max) : avg}
            onChange={(e) => setInput(e.target.value)}
          />
          <p className="verdict" aria-live="polite">
            {verdict ?? 'Type your pay or drag the slider to see where it sits on the ladder. Nothing you type leaves this page.'}
          </p>
        </div>
      </div>

      <dl className="facts">
        <div>
          <dt>Half the job figures on this page are below</dt>
          <dd>{num(median)} MAD</dd>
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
