import { useRef, useState, type KeyboardEvent } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { geoMercator, geoPath } from 'd3-geo'
import type { Feature, FeatureCollection } from 'geojson'
import type { City, Source } from '../api'
import { mad, madRange, signedPct } from '../format'
import { cityName, t, useLang } from '../i18n'
import { DUR, EASE, REVEAL, reduceMotion } from '../motion'
import SourceTag from './SourceTag'
import shapes from '../data/morocco-map.json'

// Morocco's outline from Natural Earth (see scripts/build-map.mjs), fitted to a fixed-width frame.
const morocco = shapes.morocco as Feature
const neighbours = shapes.neighbours as FeatureCollection
const W = 520
const PAD = 12
const projection = geoMercator().fitWidth(W - PAD * 2, morocco)
const outline = geoPath(projection)
const [[, top], [, bottom]] = outline.bounds(morocco)
const H = Math.ceil(bottom - top + PAD * 2)
projection.translate([projection.translate()[0] + PAD, projection.translate()[1] - top + PAD])
const project = (lat: number, lng: number) => {
  const [x, y] = projection([lng, lat]) ?? [0, 0]
  return { x, y }
}
const moroccoPath = outline(morocco) ?? ''
const neighbourPaths = neighbours.features.map((f) => outline(f) ?? '')

// Label placement so names in the crowded north don't collide. Default is to the right.
const LABEL_SIDE: Record<string, 'left' | 'above' | 'below'> = {
  tanger: 'left',
  rabat: 'left',
  casablanca: 'below',
  meknes: 'below',
  fes: 'above',
  safi: 'left',
  agadir: 'left',
  kenitra: 'above',
  'el-jadida': 'left',
}

// Cities with no figure that sit on top of busier ones: their names show on hover, focus or selection only.
const QUIET = new Set(['kenitra', 'el-jadida', 'beni-mellal'])

function labelProps(slug: string, r: number) {
  switch (LABEL_SIDE[slug]) {
    case 'left':
      return { x: -r - 6, y: 5, textAnchor: 'end' as const }
    case 'above':
      return { x: 0, y: -r - 7, textAnchor: 'middle' as const }
    case 'below':
      return { x: 0, y: r + 17, textAnchor: 'middle' as const }
    default:
      return { x: r + 6, y: 5, textAnchor: 'start' as const }
  }
}

const mid = (c: City) => ((c.index_min ?? 0) + (c.index_max ?? 0)) / 2
const hasData = (c: City) => c.index_min != null
/** No published figure, but enough visitors have answered for a median (the API sends one from 3 answers). */
const fromVisitors = (c: City) => !hasData(c) && c.submissions.median != null
const tone = (c: City) =>
  fromVisitors(c) ? 'visitors' : !hasData(c) ? 'none' : mid(c) > 0 ? 'above' : mid(c) < 0 ? 'below' : 'level'
const radius = (c: City) => (hasData(c) ? 6 + Math.max(0, mid(c)) / 4 : fromVisitors(c) ? 5 : 3.5)

/** What one city's figure is, in a sentence, for the map caption and screen readers. */
function summary(c: City) {
  const tc = t().cities
  if (hasData(c)) return tc.compared(difference(c))
  if (fromVisitors(c)) return tc.visitorsSummary(mad(c.submissions.median), c.submissions.count)
  return tc.noFigure
}

function difference(c: City) {
  if (c.index_min == null || c.index_max == null) return ''
  if (c.index_min === 0 && c.index_max === 0) return t().cities.aboutAverage
  if (c.index_min === c.index_max) return signedPct(c.index_min)
  return t().range(signedPct(c.index_min), signedPct(c.index_max))
}

const estimate = (c: City) => madRange(c.estimate_min, c.estimate_max)

export default function CityMap({
  cities,
  sources,
  nationalAverage,
}: {
  cities: City[]
  sources: Record<string, Source>
  nationalAverage: number
}) {
  const { t: d, lang } = useLang()
  const tc = d.cities
  const name = (c: City) => cityName(c.slug, c.name)
  const root = useRef<HTMLElement>(null)
  const ring = useRef<SVGCircleElement>(null)
  const [selected, setSelected] = useState('casablanca')
  const ranked = cities.filter(hasData).sort((a, b) => mid(b) - mid(a))
  const visitorOnly = cities.filter(fromVisitors).sort((a, b) => (b.submissions.median ?? 0) - (a.submissions.median ?? 0))
  const noData = cities.filter((c) => !hasData(c) && !fromVisitors(c))
  // North to south, so the dots appear in reading order when the map is revealed.
  const byLatitude = [...cities].sort((a, b) => b.lat - a.lat)
  const current = cities.find((c) => c.slug === selected)
  const src = sources[ranked[0]?.source ?? '']

  // On first view: Morocco's coast and borders draw themselves, then the cities appear from north to south.
  useGSAP(
    () => {
      if (reduceMotion) return
      gsap
        .timeline({ scrollTrigger: { trigger: '.map', ...REVEAL }, defaults: { ease: EASE.enter } })
        .from('.map-neighbour', { opacity: 0, duration: DUR.slow }, 0)
        .from('.map-land', { drawSVG: '0%', duration: DUR.draw, ease: EASE.move }, 0)
        .from('.map-land', { fillOpacity: 0, duration: DUR.base }, DUR.draw - 0.5)
        .from('.map-city .dot', { scale: 0, transformOrigin: '50% 50%', duration: 0.4, ease: EASE.pop, stagger: 0.05 }, 0.9)
        .from('.map-city:not(.quiet) text', { opacity: 0, duration: DUR.base, stagger: 0.04 }, 1.1)
        .from('.map-ring', { opacity: 0, duration: DUR.base }, 1.6)
        .from('.city-list tbody tr', { opacity: 0, x: 16, duration: DUR.base, stagger: 0.05 }, 0.2)
    },
    { scope: root },
  )

  // The yellow ring travels to the chosen city rather than blinking from one to the other.
  useGSAP(
    () => {
      if (!current || !ring.current) return
      const p = project(current.lat, current.lng)
      const to = { attr: { cx: p.x, cy: p.y, r: radius(current) + 5 } }
      if (ring.current.dataset.placed) {
        gsap.to(ring.current, { ...to, duration: DUR.base, ease: EASE.move, overwrite: 'auto' })
      } else {
        gsap.set(ring.current, to)
        ring.current.dataset.placed = '1'
      }
      gsap.fromTo('.city-detail', { opacity: 0.3, y: 4 }, { opacity: 1, y: 0, duration: DUR.quick, overwrite: 'auto' })
    },
    { scope: root, dependencies: [selected, cities] },
  )

  function onCityKey(e: KeyboardEvent, slug: string) {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    setSelected(slug)
  }

  return (
    <section className="section" id="cities" ref={root}>
      <div className="section-head">
        <h2>{tc.title}</h2>
        <p className="lede">{tc.lede}</p>
      </div>

      <div className="cities">
        <figure className="map-wrap">
          <svg className="map" viewBox={`-90 -16 ${W + 170} ${H + 34}`} aria-label={tc.mapAria}>
            <rect x={-90} y={-16} width={W + 170} height={H + 34} className="map-sea" />
            {neighbourPaths.map((d, i) => (
              <path key={i} d={d} className="map-neighbour" />
            ))}
            <path d={moroccoPath} className="map-land" />
            <circle ref={ring} className="map-ring" r={0} />
            {byLatitude.map((c) => {
              const p = project(c.lat, c.lng)
              const r = radius(c)
              const on = c.slug === selected
              return (
                <g
                  key={c.slug}
                  className={`map-city tone-${tone(c)} ${on ? 'on' : ''} ${QUIET.has(c.slug) ? 'quiet' : ''}`}
                  transform={`translate(${p.x} ${p.y})`}
                  tabIndex={0}
                  role="button"
                  aria-pressed={on}
                  aria-label={`${name(c)}: ${summary(c)}`}
                  onClick={() => setSelected(c.slug)}
                  onKeyDown={(e) => onCityKey(e, c.slug)}
                >
                  <circle r={r + 9} className="hit" />
                  <circle r={r + 4} className="focus" />
                  <circle r={r} className="dot" />
                  <text {...labelProps(c.slug, r)}>{name(c)}</text>
                </g>
              )
            })}
          </svg>
          <figcaption className="city-detail" aria-live="polite">
            {current && hasData(current) ? (
              <>
                <strong>{name(current)}</strong>: {tc.captionData(difference(current), estimate(current))}
              </>
            ) : current && fromVisitors(current) ? (
              <>
                <strong>{name(current)}</strong>: {tc.captionVisitors(current.submissions.count, mad(current.submissions.median))}
              </>
            ) : current ? (
              <>
                <strong>{name(current)}</strong>: {tc.captionNone}
                {current.submissions.count > 0 ? tc.captionSoFar(current.submissions.count) : ''}.{' '}
                <a href="#share">{tc.addLink}</a>
                {tc.captionAddTail}
              </>
            ) : null}
          </figcaption>
        </figure>

        <div className="city-list">
          <table>
            <thead>
              <tr>
                <th scope="col">{tc.colCity}</th>
                <th scope="col" className="num">{tc.colDiff}</th>
                <th scope="col" className="num">{tc.colPay}</th>
              </tr>
            </thead>
            <tbody>
              {ranked.map((c) => (
                <tr
                  key={c.slug}
                  className={`tone-${tone(c)} ${c.slug === selected ? 'on' : ''}`}
                  onClick={() => setSelected(c.slug)}
                >
                  <th scope="row">
                    <button type="button" onClick={() => setSelected(c.slug)} aria-pressed={c.slug === selected}>
                      {name(c)}
                    </button>
                    {c.submissions.count > 0 && (
                      <span className="sub-note">
                        {c.submissions.median != null
                          ? tc.rowVisitors(c.submissions.count, mad(c.submissions.median))
                          : tc.rowSoFar(c.submissions.count)}
                      </span>
                    )}
                  </th>
                  <td className="num diff">{difference(c)}</td>
                  <td className="num">{estimate(c)}</td>
                </tr>
              ))}
              {visitorOnly.map((c) => (
                <tr
                  key={c.slug}
                  className={`tone-visitors ${c.slug === selected ? 'on' : ''}`}
                  onClick={() => setSelected(c.slug)}
                >
                  <th scope="row">
                    <button type="button" onClick={() => setSelected(c.slug)} aria-pressed={c.slug === selected}>
                      {name(c)}
                    </button>
                    <span className="sub-note">{tc.rowVisitorOnly(c.submissions.count)}</span>
                  </th>
                  <td className="num diff">{tc.fromVisitors}</td>
                  <td className="num">{tc.medianSuffix(mad(c.submissions.median))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="fineprint">
            {tc.diffsFrom} <SourceTag source={src} />
            {tc.estimatesUse(mad(nationalAverage))}
            <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">
              Natural Earth
            </a>
            .
          </p>
          {noData.length > 0 && (
            <p className="fineprint">
              {tc.noFigureFor(noData.map(name).join(lang === 'ar' ? '، ' : ', '))}
              <a href="#share">{tc.addLink}</a>
              {tc.fillTail}
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
