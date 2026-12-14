import { useRef, useState, type KeyboardEvent } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { geoMercator, geoPath } from 'd3-geo'
import type { Feature, FeatureCollection } from 'geojson'
import type { City, Source } from '../api'
import { mad, signedPct } from '../format'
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
const answers = (n: number) => `${n} ${n === 1 ? 'answer' : 'answers'}`

/** What one city's figure is, in a sentence, for the map caption and screen readers. */
function summary(c: City) {
  if (hasData(c)) return `${difference(c)} compared with the national average`
  if (fromVisitors(c)) return `median of ${mad(c.submissions.median)} gross a month, from ${answers(c.submissions.count)} by visitors`
  return 'no figure yet'
}

function difference(c: City) {
  if (c.index_min == null || c.index_max == null) return ''
  if (c.index_min === 0 && c.index_max === 0) return 'about average'
  if (c.index_min === c.index_max) return signedPct(c.index_min)
  return `${signedPct(c.index_min)} to ${signedPct(c.index_max)}`
}

function estimate(c: City) {
  return c.estimate_min === c.estimate_max
    ? mad(c.estimate_min)
    : `${(c.estimate_min ?? 0).toLocaleString('en-US')} to ${mad(c.estimate_max)}`
}

export default function CityMap({
  cities,
  sources,
  nationalAverage,
}: {
  cities: City[]
  sources: Record<string, Source>
  nationalAverage: number
}) {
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
        <h2>Casablanca pays a quarter to a third more than average</h2>
        <p className="lede">
          Rabat and Tanger also sit above the national average. Fès, Meknès and Oujda sit 10 to 20% below it. No public
          source gives city salaries in dirhams, so the amounts here are our estimate: the national average moved by
          each city’s published difference.
        </p>
      </div>

      <div className="cities">
        <figure className="map-wrap">
          <svg className="map" viewBox={`-90 -16 ${W + 170} ${H + 34}`} aria-label="Map of Moroccan cities by pay level">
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
                  aria-label={`${c.name}: ${summary(c)}`}
                  onClick={() => setSelected(c.slug)}
                  onKeyDown={(e) => onCityKey(e, c.slug)}
                >
                  <circle r={r + 9} className="hit" />
                  <circle r={r + 4} className="focus" />
                  <circle r={r} className="dot" />
                  <text {...labelProps(c.slug, r)}>{c.name}</text>
                </g>
              )
            })}
          </svg>
          <figcaption className="city-detail" aria-live="polite">
            {current && hasData(current) ? (
              <>
                <strong>{current.name}</strong>: {difference(current)} compared with the national average, so about{' '}
                {estimate(current)} a month.
              </>
            ) : current && fromVisitors(current) ? (
              <>
                <strong>{current.name}</strong>: no published figure, but {answers(current.submissions.count)} from
                visitors give a median of {mad(current.submissions.median)} gross a month. Too few to be sure of, and not
                checked.
              </>
            ) : current ? (
              <>
                <strong>{current.name}</strong>: no published figure yet
                {current.submissions.count > 0
                  ? `, and ${answers(current.submissions.count)} from visitors so far (a median shows at 3)`
                  : ''}
                . <a href="#share">Add your salary</a> to help fill it in.
              </>
            ) : null}
          </figcaption>
        </figure>

        <div className="city-list">
          <table>
            <thead>
              <tr>
                <th scope="col">City</th>
                <th scope="col" className="num">Compared with average</th>
                <th scope="col" className="num">Estimated typical pay</th>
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
                      {c.name}
                    </button>
                    {c.submissions.count > 0 && (
                      <span className="sub-note">
                        {c.submissions.median != null
                          ? `${c.submissions.count} visitors, median ${mad(c.submissions.median)}`
                          : `${c.submissions.count} visitor ${c.submissions.count === 1 ? 'answer' : 'answers'} so far`}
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
                      {c.name}
                    </button>
                    <span className="sub-note">{answers(c.submissions.count)} from visitors, not checked</span>
                  </th>
                  <td className="num diff">from visitors</td>
                  <td className="num">{mad(c.submissions.median)} median</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="fineprint">
            Differences from <SourceTag source={src} />. Estimates use the national average of {mad(nationalAverage)}{' '}
            from Paylab. Map outline from{' '}
            <a href="https://www.naturalearthdata.com/" target="_blank" rel="noreferrer">
              Natural Earth
            </a>
            .
          </p>
          {noData.length > 0 && (
            <p className="fineprint">
              No figure yet for {noData.map((c) => c.name).join(', ')}. <a href="#share">Add your salary</a> to fill
              them in: a city shows a median once 3 people have answered.
            </p>
          )}
        </div>
      </div>
    </section>
  )
}
