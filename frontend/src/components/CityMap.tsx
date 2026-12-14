import { useState } from 'react'
import { geoMercator, geoPath } from 'd3-geo'
import type { Feature, FeatureCollection } from 'geojson'
import type { City, Source } from '../api'
import { mad, signedPct } from '../format'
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
const LABEL_SIDE: Record<string, 'left' | 'upleft' | 'above' | 'below'> = {
  tanger: 'left',
  kenitra: 'above',
  rabat: 'left',
  casablanca: 'below',
  'el-jadida': 'left',
  meknes: 'below',
  fes: 'above',
  safi: 'left',
  agadir: 'left',
}

function labelProps(slug: string, r: number) {
  switch (LABEL_SIDE[slug]) {
    case 'left':
      return { x: -r - 6, y: 4, textAnchor: 'end' as const }
    case 'upleft':
      return { x: -r - 4, y: -r - 3, textAnchor: 'end' as const }
    case 'above':
      return { x: 0, y: -r - 6, textAnchor: 'middle' as const }
    case 'below':
      return { x: 0, y: r + 14, textAnchor: 'middle' as const }
    default:
      return { x: r + 6, y: 4, textAnchor: 'start' as const }
  }
}

const mid = (c: City) => ((c.index_min ?? 0) + (c.index_max ?? 0)) / 2
const tone = (c: City) => (c.index_min == null ? 'none' : mid(c) > 0 ? 'above' : mid(c) < 0 ? 'below' : 'level')

function difference(c: City) {
  if (c.index_min == null || c.index_max == null) return ''
  if (c.index_min === 0 && c.index_max === 0) return 'about average'
  if (c.index_min === c.index_max) return signedPct(c.index_min)
  return `${signedPct(c.index_min)} to ${signedPct(c.index_max)}`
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
  const [selected, setSelected] = useState('casablanca')
  const ranked = cities.filter((c) => c.index_min != null).sort((a, b) => mid(b) - mid(a))
  const noData = cities.filter((c) => c.index_min == null)
  const src = sources[ranked[0]?.source ?? '']

  return (
    <section className="section" id="cities">
      <div className="section-head">
        <h2>Casablanca pays a quarter to a third more than average</h2>
        <p className="lede">
          Rabat and Tanger also sit above the national average. Fès, Meknès and Oujda sit 10 to 20% below it. No public
          source gives city salaries in dirhams, so the amounts here are our estimate: the national average moved by
          each city’s published difference.
        </p>
      </div>

      <div className="cities">
        <svg className="map" viewBox={`-90 -16 ${W + 170} ${H + 34}`} role="img" aria-label="Map of Moroccan cities by pay level">
          <rect x={-90} y={-16} width={W + 170} height={H + 34} className="map-sea" />
          {neighbourPaths.map((d, i) => (
            <path key={i} d={d} className="map-neighbour" />
          ))}
          <path d={moroccoPath} className="map-land" />
          {cities.map((c) => {
            const p = project(c.lat, c.lng)
            const r = c.index_min != null ? 6 + Math.max(0, mid(c)) / 4 : 3.5
            const on = c.slug === selected
            return (
              <g
                key={c.slug}
                className={`map-city tone-${tone(c)} ${on ? 'on' : ''}`}
                transform={`translate(${p.x} ${p.y})`}
                onClick={() => setSelected(c.slug)}
              >
                {on && <circle r={r + 5} className="map-ring" />}
                <circle r={r} />
                <text {...labelProps(c.slug, r)}>{c.name}</text>
              </g>
            )
          })}
        </svg>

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
                  <td className="num">
                    {c.estimate_min === c.estimate_max
                      ? mad(c.estimate_min)
                      : `${(c.estimate_min ?? 0).toLocaleString('en-US')} to ${mad(c.estimate_max)}`}
                  </td>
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
          <p className="fineprint">
            No public figure yet for {noData.map((c) => c.name).join(', ')}.{' '}
            <a href="#share">Add your salary</a> to fill them in: a city shows a median once 3 people have answered.
          </p>
        </div>
      </div>
    </section>
  )
}
