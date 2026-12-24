import type { MetricKey } from './colors'
import type { RegionMetrics } from './types'

export function metricValue(region: RegionMetrics | undefined, metric: MetricKey): number | undefined {
  if (!region) return undefined
  return region[metric]
}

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

/** Lower cost + lower crime is better. Normalized 0–100. */
export function valueScore(region: RegionMetrics, costMetric: 'costOfLiving' | 'vacationCost'): number | null {
  const cost = region[costMetric]
  const crime = region.violentCrime
  if (cost == null || crime == null) return null
  // Soft caps so extreme outliers don't crush the scale
  const costN = Math.min(1, cost / 110)
  const crimeN = Math.min(1, Math.log10(1 + crime) / Math.log10(1 + 15000))
  return Math.round(100 * (1 - 0.55 * costN - 0.45 * crimeN))
}

export function formatNumber(n: number | undefined, digits = 1): string {
  if (n == null || !Number.isFinite(n)) return '—'
  return n.toLocaleString(undefined, { maximumFractionDigits: digits, minimumFractionDigits: digits === 0 ? 0 : Math.min(1, digits) })
}
