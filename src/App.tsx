import { useEffect, useMemo, useState } from 'react'
import type { FeatureCollection } from 'geojson'
import { ChoroplethMap } from './components/ChoroplethMap'
import { Controls } from './components/Controls'
import { DetailPanel } from './components/DetailPanel'
import { extent, metricValue } from './lib/stats'
import type { MetaFile, MetricKey, RegionMetrics } from './lib/types'
import countriesJson from './data/countries.json'
import provincesJson from './data/provinces.json'
import metaJson from './data/meta.json'
import './App.css'

const countriesMetrics = countriesJson as Record<string, RegionMetrics>
const provincesMetrics = provincesJson as Record<string, RegionMetrics>
const meta = metaJson as MetaFile

const PROVINCE_COUNTRIES = new Set(
  Object.values(provincesMetrics).map((p) => p.countryId).filter(Boolean) as string[],
)

function useIsCompact() {
  const [compact, setCompact] = useState(
    () => typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches,
  )
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 900px)')
    const onChange = () => setCompact(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return compact
}

export default function App() {
  const compact = useIsCompact()
  const [metric, setMetric] = useState<MetricKey>('costOfLiving')
  const [costFilterMetric, setCostFilterMetric] = useState<'costOfLiving' | 'vacationCost'>('costOfLiving')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [focusCountry, setFocusCountry] = useState<string | null>(null)
  const [countriesGeo, setCountriesGeo] = useState<FeatureCollection | null>(null)
  const [provincesGeo, setProvincesGeo] = useState<FeatureCollection | null>(null)
  const [controlsOpen, setControlsOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)

  useEffect(() => {
    // Desktop keeps panels open; mobile starts collapsed so the map is usable.
    setControlsOpen(!compact)
    if (!compact) setDetailOpen(true)
  }, [compact])

  useEffect(() => {
    let cancelled = false
    const base = import.meta.env.BASE_URL
    Promise.all([
      fetch(`${base}geo/countries.geojson`).then((r) => r.json()),
      fetch(`${base}geo/provinces.geojson`).then((r) => r.json()),
    ]).then(([c, p]) => {
      if (cancelled) return
      setCountriesGeo(c)
      setProvincesGeo(p)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const view: 'world' | 'province' = focusCountry ? 'province' : 'world'

  const activeMetrics = useMemo(() => {
    if (view === 'province' && focusCountry) {
      return Object.fromEntries(
        Object.entries(provincesMetrics).filter(([, m]) => m.countryId === focusCountry),
      ) as Record<string, RegionMetrics>
    }
    return countriesMetrics
  }, [view, focusCountry])

  const activeGeo = useMemo(() => {
    if (!countriesGeo || !provincesGeo) return null
    if (view === 'province' && focusCountry) {
      return {
        type: 'FeatureCollection' as const,
        features: provincesGeo.features.filter((f) => f.properties?.countryId === focusCountry),
      }
    }
    return countriesGeo
  }, [countriesGeo, provincesGeo, view, focusCountry])

  const baseExtent = useMemo(() => extent(Object.values(activeMetrics), metric), [activeMetrics, metric])
  const costExtent = useMemo(
    () => extent(Object.values(activeMetrics), costFilterMetric),
    [activeMetrics, costFilterMetric],
  )
  const crimeExtent = useMemo(
    () => extent(Object.values(activeMetrics), 'violentCrime'),
    [activeMetrics],
  )

  const [costCap, setCostCap] = useState(200)
  const [crimeCap, setCrimeCap] = useState(20000)

  useEffect(() => {
    setCostCap(Math.ceil(costExtent.max))
    setCrimeCap(Math.ceil(crimeExtent.max))
  }, [costExtent.max, crimeExtent.max, view])

  const filteredMetrics = useMemo(() => {
    const out: Record<string, RegionMetrics> = {}
    for (const [id, region] of Object.entries(activeMetrics)) {
      const cost = region[costFilterMetric]
      const crime = region.violentCrime
      if (cost != null && cost > costCap) continue
      if (crime != null && crime > crimeCap) continue
      out[id] = region
    }
    return out
  }, [activeMetrics, costCap, crimeCap, costFilterMetric])

  const filteredGeo = useMemo(() => {
    if (!activeGeo) return null
    return {
      type: 'FeatureCollection' as const,
      features: activeGeo.features.filter((f) => {
        const id = f.properties?.id as string | undefined
        return id != null && id in filteredMetrics
      }),
    }
  }, [activeGeo, filteredMetrics])

  const selected = selectedId ? filteredMetrics[selectedId] ?? activeMetrics[selectedId] ?? null : null

  const openProvinces = (countryId: string) => {
    setFocusCountry(countryId)
    setSelectedId(null)
    setDetailOpen(false)
    if (compact) setControlsOpen(false)
  }

  const backToWorld = () => {
    setFocusCountry(null)
    setSelectedId(null)
    setDetailOpen(false)
  }

  const handleMetric = (m: MetricKey) => {
    setMetric(m)
    if (m === 'costOfLiving' || m === 'vacationCost') setCostFilterMetric(m)
  }

  const handleSelect = (id: string) => {
    if (view === 'world' && PROVINCE_COUNTRIES.has(id)) {
      openProvinces(id)
      return
    }
    setSelectedId(id)
    setDetailOpen(true)
    if (compact) setControlsOpen(false)
  }

  const closeDetail = () => {
    setDetailOpen(false)
    setSelectedId(null)
  }

  return (
    <div className={`app-shell ${compact ? 'is-compact' : 'is-wide'}`}>
      <div className="map-plane" aria-label="Choropleth map">
        {filteredGeo ? (
          <ChoroplethMap
            geo={filteredGeo}
            metricsById={filteredMetrics}
            metric={metric}
            min={baseExtent.min}
            max={baseExtent.max}
            selectedId={selectedId}
            onSelect={handleSelect}
            fitBoundsKey={focusCountry ?? 'world'}
          />
        ) : (
          <div className="map-loading">Loading map…</div>
        )}
      </div>

      <div className="overlay">
        <Controls
          metric={metric}
          onMetric={handleMetric}
          meta={meta}
          view={view}
          countryName={focusCountry ? countriesMetrics[focusCountry]?.name : undefined}
          onBack={backToWorld}
          maxCost={costExtent.max}
          maxCrime={crimeExtent.max}
          costCap={costCap}
          crimeCap={crimeCap}
          onCostCap={setCostCap}
          onCrimeCap={setCrimeCap}
          costMetricForFilter={costFilterMetric}
          expanded={controlsOpen}
          onToggle={() => {
            setControlsOpen((open) => {
              const next = !open
              if (next && compact) setDetailOpen(false)
              return next
            })
          }}
        />
        <DetailPanel
          region={selected}
          metric={metric}
          meta={meta}
          min={baseExtent.min}
          max={baseExtent.max}
          onOpenProvinces={
            selected?.hasProvinces && selected.id
              ? () => openProvinces(selected.id)
              : undefined
          }
          expanded={detailOpen}
          onToggle={() => {
            setDetailOpen((open) => {
              const next = !open
              if (next && compact) setControlsOpen(false)
              return next
            })
          }}
          onClose={compact ? closeDetail : undefined}
        />
      </div>

      <footer className="site-foot">
        <span>
          Showing {Object.keys(filteredMetrics).length} regions
          {selected
            ? ` · ${selected.name}: ${
                metricValue(selected, metric)?.toLocaleString(undefined, {
                  maximumFractionDigits: 1,
                }) ?? '—'
              }`
            : ''}
        </span>
        <span>Boundaries: Natural Earth · Updated {meta.updated}</span>
      </footer>
    </div>
  )
}
