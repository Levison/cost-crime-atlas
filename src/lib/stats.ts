import type { MetricKey } from './colors'
import type { RegionMetrics } from './types'

export function ptsLabel(score: number | undefined): string | undefined {
  if (score == null) return undefined
  return (
    {
      1: 'secure rule of law',
      2: 'limited political imprisonment',
      3: 'extensive imprisonment or brutality',
      4: 'terror against politically active people',
      5: 'terror extended to the whole population',
    } as Record<number, string>
  )[score]
}

export function extent(
  regions: Iterable<RegionMetrics>,
  metric: MetricKey,
): { min: number; max: number } {
  let min = Infinity
  let max = -Infinity
  for (const r of regions) {
    const v = metricValue(r, metric)
    if (v == null || !Number.isFinite(v)) continue
    if (v < min) min = v
    if (v > max) max = v
  }
  if (!Number.isFinite(min) || !Number.isFinite(max)) return { min: 0, max: 1 }
  if (min === max) return { min: min * 0.9, max: max * 1.1 || 1 }
  return { min, max }
}

/**
 * Equal-weight 0–100 composite of cost of living, violent crime, and PTS.
 * Higher is cheaper, safer, and lower state violence. Vacation cost is unused.
 */
export function valueScore(region: RegionMetrics): number | null {
  const cost = region.costOfLiving
  const crime = region.violentCrime
  const pts = region.politicalTerror
  if (cost == null || crime == null || pts == null) return null
  // Soft caps so extreme outliers don't crush the scale
  const costN = Math.min(1, cost / 110)
  const crimeN = Math.min(1, Math.log10(1 + crime) / Math.log10(1 + 15000))
  const ptsN = Math.min(1, Math.max(0, (pts - 1) / 4))
  return Math.round(100 * (1 - (costN + crimeN + ptsN) / 3))
}

export function metricValue(region: RegionMetrics | undefined, metric: MetricKey): number | undefined {
  if (!region) return undefined
  if (metric === 'composite') return valueScore(region) ?? undefined
  return region[metric]
}

export function formatNumber(n: number | undefined, digits = 1): string {
  if (n == null || !Number.isFinite(n)) return '—'
  return n.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits === 0 ? 0 : Math.min(1, digits) })
}
