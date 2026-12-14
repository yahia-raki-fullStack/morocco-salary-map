// Saves the published figures into src/data/snapshot.json, so the page can draw everything at once,
// before the API answers. On a free host the API sleeps when idle and takes about a minute to wake.
//
// Run it after changing backend/database/data/salary-data.json, with the API running:
//   npm run snapshot                      (reads http://localhost:8080/api)
//   npm run snapshot -- https://host/api  (reads another API)
//
// Visitor submissions are left out: the snapshot holds published figures only. The live API adds
// visitor medians once it answers.
import { writeFile } from 'node:fs/promises'

const base = (process.argv[2] ?? 'http://localhost:8080/api').replace(/\/$/, '')

async function get(path) {
  const res = await fetch(base + path, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`${base}${path} answered ${res.status}`)
  return res.json()
}

const [overview, sectors, benchmarks, cities] = await Promise.all([
  get('/overview'),
  get('/sectors'),
  get('/benchmarks'),
  get('/cities'),
])

overview.counts.submissions = 0
for (const city of cities) city.submissions = { count: 0, median: null }

const out = new URL('../src/data/snapshot.json', import.meta.url)
await writeFile(out, JSON.stringify({ overview, sectors, benchmarks, cities }) + '\n')
console.log(`Saved ${benchmarks.length} figures, ${sectors.length} sectors and ${cities.length} cities from ${base}`)
