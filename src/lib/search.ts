import type { RegionMetrics } from './types'

export type SearchHit = {
  id: string
  name: string
  level: 'country' | 'province'
  countryId?: string
  countryName?: string
}

export function buildSearchIndex(
  countries: Record<string, RegionMetrics>,
  provinces: Record<string, RegionMetrics>,
): SearchHit[] {
  const hits: SearchHit[] = Object.values(countries).map((c) => ({
    id: c.id,
    name: c.name,
    level: 'country',
  }))
  for (const p of Object.values(provinces)) {
    hits.push({
      id: p.id,
      name: p.name,
      level: 'province',
      countryId: p.countryId,
      countryName: p.countryId ? countries[p.countryId]?.name : undefined,
    })
  }
  return hits
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim()
}

export function searchPlaces(index: SearchHit[], query: string, limit = 8): SearchHit[] {
  const q = normalize(query)
  if (!q) return []
  const scored: { hit: SearchHit; score: number }[] = []
  for (const hit of index) {
    const name = normalize(hit.name)
    const country = hit.countryName ? normalize(hit.countryName) : ''
    let score = -1
    if (name === q) score = 0
    else if (name.startsWith(q)) score = 1
    else if (name.includes(q)) score = 2
    else if (country.startsWith(q) || country.includes(q)) score = 3
    if (score >= 0) scored.push({ hit, score })
  }
  scored.sort((a, b) => a.score - b.score || a.hit.name.localeCompare(b.hit.name))
  return scored.slice(0, limit).map((s) => s.hit)
}

export function crimeUnitForView(regions: Iterable<RegionMetrics>): string {
  for (const region of regions) {
    if (region.violentCrimeUnit) return region.violentCrimeUnit
  }
  return 'per 100k people'
}
