export type MetricKey = 'composite' | 'costOfLiving' | 'vacationCost' | 'violentCrime' | 'politicalTerror'

/** Sequential teal→amber for cost; deep wine for crime; violet for state violence. */
const COST_STOPS = ['#1a3a3f', '#2f6f6a', '#7eb8a8', '#e8c07a', '#d97706']
const CRIME_STOPS = ['#5d8490', '#7d969c', '#d08978', '#c4453c', '#8f2424']
const PTS_STOPS = ['#6d7f9c', '#8b7ea8', '#b07d9a', '#c45d78', '#8f2d4d']
/** Low composite is costly or unsafe; high composite is cheaper, safer, and lower PTS. */
const COMPOSITE_STOPS = ['#8f2424', '#c45d4a', '#d4a15a', '#7eb8a8', '#1f6f68']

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

function stopsFor(metric: MetricKey): string[] {
  if (metric === 'composite') return COMPOSITE_STOPS
  if (metric === 'violentCrime') return CRIME_STOPS
  if (metric === 'politicalTerror') return PTS_STOPS
  return COST_STOPS
}

export function colorForValue(
  value: number | undefined,
  min: number,
  max: number,
  metric: MetricKey,
): string {
  if (value == null || !Number.isFinite(value) || max <= min) return '#2a3538'
  const stops = stopsFor(metric)
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)))
  const scaled = t * (stops.length - 1)
  const i = Math.floor(scaled)
  if (i >= stops.length - 1) return stops[stops.length - 1]
  return lerpColor(stops[i], stops[i + 1], scaled - i)
}

export function legendStops(metric: MetricKey): string[] {
  return stopsFor(metric)
}
