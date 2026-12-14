import { useRef } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import type { Overview, Source } from '../api'
import { num } from '../format'
import SourceTag from './SourceTag'
import { reduceMotion } from '../motion'

export default function Hero({ overview, sources }: { overview: Overview; sources: Record<string, Source> }) {
  const root = useRef<HTMLElement>(null)
  const s = overview.stats

  useGSAP(
    () => {
      const tl = gsap.timeline({ defaults: { ease: 'power4.out' } })
      tl.from('.hero-word', { yPercent: 110, duration: 1.1, stagger: 0.08 })
        .from('.hero-sub', { opacity: 0, y: 20, duration: 0.8 }, '-=0.6')
        .from('.hero-card', { opacity: 0, y: 40, duration: 0.8, stagger: 0.1 }, '-=0.5')

      gsap.utils.toArray<HTMLElement>('[data-count]').forEach((el) => {
        const target = Number(el.dataset.count)
        const obj = { v: 0 }
        tl.to(obj, { v: target, duration: 1.8, ease: 'power2.out', onUpdate: () => (el.textContent = num(obj.v)) }, 0.4)
      })

      gsap.to('.hero-band-fill', { scaleX: 1, duration: 1.6, ease: 'expo.out', delay: 0.9 })
      if (!reduceMotion) gsap.to('.orb', { y: -30, x: 20, duration: 6, yoyo: true, repeat: -1, ease: 'sine.inOut', stagger: 1.5 })
    },
    { scope: root },
  )

  const p10 = s.p10?.value ?? 0
  const p90 = s.p90?.value ?? 0

  return (
    <header className="hero" id="top" ref={root}>
      <div className="orb orb-a" />
      <div className="orb orb-b" />
      <p className="kicker">Salaries in Morocco · 2026</p>
      <h1 className="hero-title">
        {['What', 'Morocco'].map((w) => (
          <span className="mask" key={w}>
            <span className="hero-word">{w}</span>
          </span>
        ))}
        <span className="mask">
          <span className="hero-word accent">earns.</span>
        </span>
      </h1>
      <p className="hero-sub">
        {overview.counts.benchmarks} salary figures for {overview.counts.roles} roles across {overview.counts.sectors}{' '}
        sectors and {overview.counts.cities} cities, from {overview.sources.length} public sources. Every number shows
        where it came from.
      </p>

      <div className="hero-grid">
        <div className="hero-card big">
          <span className="card-label">Average monthly pay</span>
          <span className="card-value">
            <span data-count={s.national_average?.value}>0</span> <small>MAD</small>
          </span>
          <div className="hero-band" aria-hidden>
            <div className="hero-band-fill" />
          </div>
          <span className="card-note">
            80% of workers earn between <b>{num(p10)}</b> and <b>{num(p90)}</b> MAD
          </span>
          <SourceTag source={sources[s.national_average?.source]} />
        </div>
        <div className="hero-card">
          <span className="card-label">Minimum wage (SMIG)</span>
          <span className="card-value">
            <span data-count={s.smig_monthly?.value}>0</span> <small>MAD</small>
          </span>
          <span className="card-note">{s.smig_hourly?.value} MAD per hour since January 2026</span>
          <SourceTag source={sources[s.smig_monthly?.source]} />
        </div>
        <div className="hero-card">
          <span className="card-label">Average civil servant</span>
          <span className="card-value">
            <span data-count={s.civil_servant_average?.value}>0</span> <small>MAD net</small>
          </span>
          <span className="card-note">Public sector, 2025</span>
          <SourceTag source={sources[s.civil_servant_average?.source]} />
        </div>
        <div className="hero-card">
          <span className="card-label">Gender gap</span>
          <span className="card-value">
            <span data-count={Math.round(((s.men_average?.value ?? 0) / (s.women_average?.value || 1) - 1) * 100)}>0</span>
            <small>%</small>
          </span>
          <span className="card-note">
            Men {num(s.men_average?.value)} vs women {num(s.women_average?.value)} MAD on average
          </span>
          <SourceTag source={sources[s.men_average?.source]} />
        </div>
      </div>
      <a className="scroll-hint" href="#map">
        Explore the map ↓
      </a>
    </header>
  )
}
