import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { api, type Benchmark, type City, type Overview, type Sector, type Source } from './api'
import { DUR, EASE, reduceMotion } from './motion'
import Hero from './components/Hero'
import CityMap from './components/CityMap'
import RoleExplorer from './components/RoleExplorer'
import SectorChart from './components/SectorChart'
import AgeCurve from './components/AgeCurve'
import SubmitForm from './components/SubmitForm'
import Sources from './components/Sources'

const SECTIONS = [
  { id: 'cities', label: 'Cities' },
  { id: 'jobs', label: 'Jobs' },
  { id: 'sectors', label: 'Sectors' },
  { id: 'age', label: 'Age' },
  { id: 'sources', label: 'Sources' },
]

export default function App() {
  const [overview, setOverview] = useState<Overview | null>(null)
  const [sectors, setSectors] = useState<Sector[]>([])
  const [benchmarks, setBenchmarks] = useState<Benchmark[]>([])
  const [cities, setCities] = useState<City[]>([])
  const [error, setError] = useState<string | null>(null)
  const [current, setCurrent] = useState<string | null>(null)
  const nav = useRef<HTMLElement>(null)
  const ready = overview != null

  useEffect(() => {
    Promise.all([api.overview(), api.sectors(), api.benchmarks(), api.cities()])
      .then(([o, s, b, c]) => {
        setOverview(o)
        setSectors(s)
        setBenchmarks(b)
        setCities(c)
      })
      .catch((e: Error) => setError(e.message))
  }, [])

  const refreshCities = useCallback(() => {
    api.cities().then(setCities).catch(() => {})
    api.overview().then(setOverview).catch(() => {})
  }, [])

  const sources = useMemo(() => {
    const map: Record<string, Source> = {}
    overview?.sources.forEach((s) => (map[s.key] = s))
    return map
  }, [overview])

  // Every scroll trigger remembers where its section was. When the page changes height (a filtered job list,
  // "Show all", the other sector tab, fonts loading), recompute them all, or a reveal waits at a spot the
  // section has left and the chart stays empty.
  useEffect(() => {
    if (!ready) return
    const page = document.querySelector('main')
    if (!page) return
    let timer = 0
    const ro = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = window.setTimeout(() => ScrollTrigger.refresh(), 120)
    })
    ro.observe(page)
    return () => {
      clearTimeout(timer)
      ro.disconnect()
    }
  }, [ready])

  // The nav marks the section being read, and slides away while reading down so it never covers a chart.
  useGSAP(
    () => {
      if (!ready || !nav.current) return
      ScrollTrigger.create({ trigger: '#top', start: 'top top', end: 'bottom 40%', onToggle: (t) => t.isActive && setCurrent(null) })
      for (const { id } of [...SECTIONS, { id: 'share' }]) {
        ScrollTrigger.create({ trigger: `#${id}`, start: 'top 40%', end: 'bottom 40%', onToggle: (t) => t.isActive && setCurrent(id) })
      }
      if (reduceMotion) return
      const hide = gsap.to(nav.current, { yPercent: -100, duration: DUR.quick, ease: EASE.move, paused: true })
      ScrollTrigger.create({
        start: 120,
        end: 'max',
        onUpdate: (t) => (t.direction === 1 ? hide.play() : hide.reverse()),
        onLeaveBack: () => hide.reverse(),
      })
      // Tabbing back into the nav brings it back.
      const el = nav.current
      const show = () => hide.reverse()
      el.addEventListener('focusin', show)
      return () => el.removeEventListener('focusin', show)
    },
    { dependencies: [ready] },
  )

  if (error) {
    return (
      <main className="state">
        <h1>The salary data didn’t load</h1>
        <p>{error}</p>
        <p>
          <button type="button" className="btn" onClick={() => window.location.reload()}>
            Try again
          </button>
        </p>
        <p className="fineprint">
          Running it yourself? Start it with <code>docker compose up -d</code> first.
        </p>
      </main>
    )
  }

  if (!overview) {
    return (
      <div className="loading" aria-busy="true">
        <p className="hero-ar" lang="ar" dir="rtl">
          كم يربح المغاربة؟
        </p>
        <p className="loading-text">Loading salaries…</p>
      </div>
    )
  }

  return (
    <>
      <a className="skip" href="#cities">
        Skip to the charts
      </a>
      <nav className="nav" ref={nav} aria-label="Sections">
        <a href="#top" className="brand">
          Morocco Salary Map
        </a>
        <div className="nav-links">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} aria-current={current === s.id ? 'location' : undefined}>
              {s.label}
            </a>
          ))}
        </div>
        <a href="#share" className="nav-cta" aria-current={current === 'share' ? 'location' : undefined}>
          Add your salary
        </a>
      </nav>

      <Hero overview={overview} benchmarks={benchmarks} sources={sources} />
      <main>
        <CityMap cities={cities} sources={sources} nationalAverage={overview.stats.national_average?.value ?? 0} />
        <RoleExplorer benchmarks={benchmarks} sectors={sectors} sources={sources} />
        <SectorChart sectors={sectors} sources={sources} />
        <AgeCurve groups={overview.age_groups} sources={sources} />
        <SubmitForm sectors={sectors} cities={cities} benchmarks={benchmarks} onSubmitted={refreshCities} />
        <Sources sources={overview.sources} />
      </main>

      <footer className="footer">
        <p>
          Made by Yahia Raki with Laravel, React, MySQL, GSAP and Docker. Figures are indicative, not official
          statistics: check each one’s source and whether it is gross pay, net pay or an expectation.
        </p>
      </footer>
    </>
  )
}
