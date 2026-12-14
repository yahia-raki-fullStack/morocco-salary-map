import { useCallback, useEffect, useMemo, useState } from 'react'
import { api, type Benchmark, type City, type Overview, type Sector, type Source } from './api'
import Hero from './components/Hero'
import CityMap from './components/CityMap'
import RoleExplorer from './components/RoleExplorer'
import SectorChart from './components/SectorChart'
import AgeCurve from './components/AgeCurve'
import SubmitForm from './components/SubmitForm'
import Sources from './components/Sources'

export default function App() {
  const [overview, setOverview] = useState<Overview | null>(null)
  const [sectors, setSectors] = useState<Sector[]>([])
  const [benchmarks, setBenchmarks] = useState<Benchmark[]>([])
  const [cities, setCities] = useState<City[]>([])
  const [error, setError] = useState<string | null>(null)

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

  if (error) {
    return (
      <main className="state">
        <h1>The salary data didn’t load</h1>
        <p>{error}</p>
        <p>
          Start the app with <code>docker compose up -d</code>, then reload this page.
        </p>
      </main>
    )
  }

  if (!overview) {
    return (
      <main className="state">
        <p>Loading salaries…</p>
      </main>
    )
  }

  return (
    <>
      <nav className="nav">
        <a href="#top" className="brand">
          Morocco Salary Map
        </a>
        <div className="nav-links">
          <a href="#cities">Cities</a>
          <a href="#jobs">Jobs</a>
          <a href="#sectors">Sectors</a>
          <a href="#age">Age</a>
          <a href="#sources">Sources</a>
          <a href="#share" className="nav-cta">
            Add your salary
          </a>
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
        <p>
          Made by Yahia Raki with Laravel, React, MySQL, GSAP and Docker. Figures are indicative, not official
          statistics: check each one’s source and whether it is gross pay, net pay or an expectation.
        </p>
      </footer>
    </>
  )
}
