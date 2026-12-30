// Add up the stars of every public, non-fork repository of the profile owner
// and write the README badges (English and Spanish) as SVG files.
// Usage: GITHUB_TOKEN=… node scripts/write-star-badges.mjs <owner> <output dir>
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const [owner, outDir] = process.argv.slice(2)
if (!owner || !outDir) throw new Error('Usage: write-star-badges.mjs <owner> <output dir>')

const PER_PAGE = 100
let stars = 0
for (let page = 1; ; page++) {
  const url = `https://api.github.com/users/${owner}/repos?type=owner&sort=full_name&per_page=${PER_PAGE}&page=${page}`
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'star-badges' }
  if (process.env.GITHUB_TOKEN) headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`
  const response = await fetch(url, { headers })
  // Fail instead of publishing a partial total.
  if (!response.ok) throw new Error(`GitHub API: ${response.status} ${await response.text()}`)
  const repos = await response.json()
  for (const repo of repos) if (!repo.fork) stars += repo.stargazers_count
  if (repos.length < PER_PAGE) break
}

// Same look as the profile views badge: flat-square, 20 px, #6d28d9.
function badge(label, labelText, value, valueText) {
  const left = labelText + 10
  const right = valueText + 10
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${left + right}" height="20" role="img" aria-label="${label}: ${value}"><title>${label}: ${value}</title><g shape-rendering="crispEdges"><rect width="${left}" height="20" fill="#555"/><rect x="${left}" width="${right}" height="20" fill="#6d28d9"/></g><g fill="#fff" text-anchor="middle" font-family="Verdana,Geneva,DejaVu Sans,sans-serif" font-size="11"><text x="${left / 2}" y="14" textLength="${labelText}">${label}</text><text x="${left + right / 2}" y="14" textLength="${valueText}">${value}</text></g></svg>\n`
}

// Verdana 11 px: digits are 7 px wide and a comma or full stop is 4 px.
const width = text => [...text].reduce((sum, c) => sum + (/\d/.test(c) ? 7 : 4), 0)
const group = separator => String(stars).replace(/\B(?=(\d{3})+$)/g, separator)
const en = group(',')
const es = group('.')

await mkdir(outDir, { recursive: true })
await writeFile(join(outDir, 'stars.svg'), badge('GitHub stars', 71, en, width(en)))
await writeFile(join(outDir, 'stars.es.svg'), badge('Estrellas en GitHub', 113, es, width(es)))
console.log(`${stars} stars`)
