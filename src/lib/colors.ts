export type MetricKey = 'costOfLiving' | 'vacationCost' | 'violentCrime'

/** Sequential teal→amber for cost metrics; deep wine for crime. */
const COST_STOPS = ['#1a3a3f', '#2f6f6a', '#7eb8a8', '#e8c07a', '#d97706']
const CRIME_STOPS = ['#1f2933', '#3d4f5f', '#8b5a5a', '#b33b3b', '#7f1d1d']

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`
}

function lerpColor(a: string, b: string, t: number): string {
  const [ar, ag, ab] = hexToRgb(a)
  const [br, bg, bb] = hexToRgb(b)
  return rgbToHex(ar + (br - ar) * t, ag + (bg - ag) * t, ab + (bb - ab) * t)
}

export function colorForValue(
  value: number | undefined,
  min: number,
  max: number,
  metric: MetricKey,
): string {
  if (value == null || !Number.isFinite(value) || max <= min) return '#2a3538'
  const stops = metric === 'violentCrime' ? CRIME_STOPS : COST_STOPS
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)))
  const scaled = t * (stops.length - 1)
  const i = Math.floor(scaled)
  if (i >= stops.length - 1) return stops[stops.length - 1]
  return lerpColor(stops[i], stops[i + 1], scaled - i)
}

export function legendStops(metric: MetricKey): string[] {
  return metric === 'violentCrime' ? CRIME_STOPS : COST_STOPS
}
