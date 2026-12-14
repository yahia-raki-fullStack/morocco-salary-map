// Builds src/data/morocco-map.json from Natural Earth (via the world-atlas package).
// Run once with `npm run build:map`; the output is committed so the app ships only the shapes it needs.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { feature, merge } from 'topojson-client'
import { geoArea } from 'd3-geo'

const require = createRequire(import.meta.url)
const topo = require('world-atlas/countries-50m.json')
const geoms = topo.objects.countries.geometries

const MOROCCO = ['504', '732'] // Morocco, and the Sahara drawn as part of it as on Moroccan maps
const NEIGHBOURS = ['012', '478', '466', '724', '620'] // Algeria, Mauritania, Mali, Spain, Portugal: faint context only

const round = (v) => (Array.isArray(v) ? v.map(round) : Math.round(v * 1000) / 1000)
// d3-geo reads ring direction: a ring wound the "wrong" way is drawn as the whole globe minus the country.
// Rounding can flip small rings, so after rounding, reverse any polygon that covers more than half the sphere.
const fixPolygon = (rings) =>
  geoArea({ type: 'Polygon', coordinates: rings }) > 2 * Math.PI ? rings.map((r) => [...r].reverse()) : rings
const shrink = (geometry) => {
  const coordinates = round(geometry.coordinates)
  return {
    ...geometry,
    coordinates: geometry.type === 'Polygon' ? fixPolygon(coordinates) : coordinates.map(fixPolygon),
  }
}

const morocco = shrink(merge(topo, geoms.filter((g) => MOROCCO.includes(g.id))))
const neighbours = geoms
  .filter((g) => NEIGHBOURS.includes(g.id))
  .map((g) => ({ type: 'Feature', properties: { name: g.properties.name }, geometry: shrink(feature(topo, g).geometry) }))

mkdirSync(new URL('../src/data/', import.meta.url), { recursive: true })
const out = new URL('../src/data/morocco-map.json', import.meta.url)
writeFileSync(
  out,
  JSON.stringify({
    source: 'Natural Earth 1:50m, via world-atlas',
    morocco: { type: 'Feature', properties: { name: 'Morocco' }, geometry: morocco },
    neighbours: { type: 'FeatureCollection', features: neighbours },
  }),
)
console.log(`wrote ${out.pathname} (${Math.round(readFileSync(out).length / 1024)} KB)`)
