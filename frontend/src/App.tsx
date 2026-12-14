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
import snapshot from './data/snapshot.json'
import { applyLang, dictFor, initialLang, LangContext, langName, LANGS, type Lang } from './i18n'

const SECTIONS = ['cities', 'jobs', 'sectors', 'age', 'sources'] as const

export default function App() {
  // The language lives here so a switch re-renders the whole page; applyLang sets direction, lang and title.
  const [lang, setLangState] = useState<Lang>(() => {
    const l = initialLang()
    applyLang(l)
    return l
  })
  const setLang = useCallback((l: Lang) => {
    applyLang(l, true)
    setLangState(l)
  }, [])
  const t = dictFor(lang)
  const langValue = useMemo(() => ({ lang, t, setLang }), [lang, t, setLang])
  // The page draws at once from the saved copy of the published figures, then swaps in the live answer
  // (which adds visitor medians). If the API is asleep or down, the saved copy stays and nothing is lost.
  const [overview, setOverview] = useState<Overview>(snapshot.overview as Overview)
  const [sectors, setSectors] = useState<Sector[]>(snapshot.sectors as Sector[])
  const [benchmarks, setBenchmarks] = useState<Benchmark[]>(snapshot.benchmarks as Benchmark[])
  const [cities, setCities] = useState<City[]>(snapshot.cities as City[])
  const [current, setCurrent] = useState<string | null>(null)
  const nav = useRef<HTMLElement>(null)

  useEffect(() => {
    Promise.all([api.overview(), api.sectors(), api.benchmarks(), api.cities()])
      .then(([o, s, b, c]) => {
        setOverview(o)
        setSectors(s)
        setBenchmarks(b)
        setCities(c)
      })
      .catch(() => {})
  }, [])

  const refreshCities = useCallback(() => {
    api.cities().then(setCities).catch(() => {})
    api.overview().then(setOverview).catch(() => {})
  }, [])

  const sources = useMemo(() => {
    const map: Record<string, Source> = {}
    overview.sources.forEach((s) => (map[s.key] = s))
    return map
  }, [overview])

  // Every scroll trigger remembers where its section was. When the page changes height (a filtered job list,
  // "Show all", the other sector tab, fonts loading), recompute them all, or a reveal waits at a spot the
  // section has left and the chart stays empty.
  useEffect(() => {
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
  }, [])

  // The nav marks the section being read, and slides away while reading down so it never covers a chart.
  useGSAP(
    () => {
      if (!nav.current) return
      ScrollTrigger.create({ trigger: '#top', start: 'top top', end: 'bottom 40%', onToggle: (t) => t.isActive && setCurrent(null) })
      for (const id of [...SECTIONS, 'share']) {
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
    { dependencies: [] },
  )

  return (
    <LangContext.Provider value={langValue}>
      <a className="skip" href="#cities">
        {t.nav.skip}
      </a>
      <nav className="nav" ref={nav} aria-label={t.nav.aria}>
        <a href="#top" className="brand">
          {t.nav.brand}
        </a>
        <div className="nav-links">
          {SECTIONS.map((id) => (
            <a key={id} href={`#${id}`} aria-current={current === id ? 'location' : undefined}>
              {t.nav[id]}
            </a>
          ))}
        </div>
        <a href="#share" className="nav-cta" aria-current={current === 'share' ? 'location' : undefined}>
          {t.nav.cta}
        </a>
        <div className="lang-switch" role="group" aria-label={t.nav.language}>
          {LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              lang={l.code}
              aria-pressed={lang === l.code}
              aria-label={langName(l.code)}
              onClick={() => setLang(l.code)}
            >
              {l.label}
            </button>
          ))}
        </div>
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
        <p>{t.footer}</p>
      </footer>
    </LangContext.Provider>
  )
}
