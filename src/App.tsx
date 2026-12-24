import { useEffect, useMemo, useRef, useState } from 'react'
import type { FeatureCollection } from 'geojson'
import { ChoroplethMap } from './components/ChoroplethMap'
import { Controls } from './components/Controls'
import { DetailPanel } from './components/DetailPanel'
import { buildSearchIndex, crimeUnitForView, type SearchHit } from './lib/search'
import { extent, metricValue } from './lib/stats'
import type { MetaFile, MetricKey, RegionMetrics } from './lib/types'
import countriesJson from './data/countries.json'
import provincesJson from './data/provinces.json'
import metaJson from './data/meta.json'
import './App.css'

const countriesMetrics = countriesJson as Record<string, RegionMetrics>
const provincesMetrics = provincesJson as Record<string, RegionMetrics>
const meta = metaJson as MetaFile
const searchIndex = buildSearchIndex(countriesMetrics, provincesMetrics)

function provinceNoun(countryId: string) {
  return countryId === 'CAN' ? 'provinces' : 'states'
}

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
  const hoverFrozen = useRef(false)
  const [hoverLocked, setHoverLocked] = useState(false)
  const [metric, setMetric] = useState<MetricKey>('composite')
  const [costFilterMetric, setCostFilterMetric] = useState<'costOfLiving' | 'vacationCost'>('costOfLiving')
  const [pinnedId, setPinnedId] = useState<string | null>(null)
  const [hoverId, setHoverId] = useState<string | null>(null)
  const [focusCountry, setFocusCountry] = useState<string | null>(null)
  const [flyToId, setFlyToId] = useState<string | null>(null)
  const [countriesGeo, setCountriesGeo] = useState<FeatureCollection | null>(null)
  const [provincesGeo, setProvincesGeo] = useState<FeatureCollection | null>(null)
  const [controlsOpen, setControlsOpen] = useState(false)
  const [detailOpen, setDetailOpen] = useState(false)

  useEffect(() => {
    setControlsOpen(!compact)
    setDetailOpen(!compact)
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

  const baseExtent = useMemo(() => {
    if (metric === 'politicalTerror') return { min: 1, max: 5 }
    return extent(Object.values(activeMetrics), metric)
  }, [activeMetrics, metric])
  const costExtent = useMemo(
    () => extent(Object.values(activeMetrics), costFilterMetric),
    [activeMetrics, costFilterMetric],
  )
  const crimeExtent = useMemo(
    () => extent(Object.values(activeMetrics), 'violentCrime'),
    [activeMetrics],
  )
  const crimeUnit = useMemo(() => crimeUnitForView(Object.values(activeMetrics)), [activeMetrics])

  const [costCap, setCostCap] = useState(200)
  const [crimeCap, setCrimeCap] = useState(20000)

  useEffect(() => {
    setCostCap(Math.ceil(costExtent.max))
    setCrimeCap(Math.ceil(crimeExtent.max))
  }, [costExtent.max, crimeExtent.max, view])

  const includedIds = useMemo(() => {
    const ids = new Set<string>()
    for (const [id, region] of Object.entries(activeMetrics)) {
      const cost = region[costFilterMetric]
      const crime = region.violentCrime
      if (cost != null && cost > costCap) continue
      if (crime != null && crime > crimeCap) continue
      ids.add(id)
    }
    return ids
  }, [activeMetrics, costCap, crimeCap, costFilterMetric])

  const inspectId = hoverId ?? pinnedId
  const inspect = inspectId ? activeMetrics[inspectId] ?? countriesMetrics[inspectId] ?? provincesMetrics[inspectId] ?? null : null
  const pinned = Boolean(pinnedId && inspectId === pinnedId)
  const preview = Boolean(inspectId && !pinned)

  const openProvinces = (countryId: string) => {
    setFocusCountry(countryId)
    setPinnedId(null)
    setHoverId(null)
    setFlyToId(null)
    setDetailOpen(!compact)
    if (compact) setControlsOpen(false)
  }

  const backToWorld = () => {
    setFocusCountry(null)
    setPinnedId(null)
    setHoverId(null)
    setFlyToId(null)
    setDetailOpen(!compact)
  }

  const handleMetric = (m: MetricKey) => {
    setMetric(m)
    if (m === 'costOfLiving' || m === 'vacationCost') setCostFilterMetric(m)
  }

  const handleSelect = (id: string) => {
    setPinnedId(id)
    setHoverId(null)
    setDetailOpen(true)
    if (compact) setControlsOpen(false)
  }

  const handleSearchPick = (hit: SearchHit) => {
    setHoverLocked(true)
    if (hit.level === 'province' && hit.countryId) {
      setFocusCountry(hit.countryId)
      setPinnedId(hit.id)
      setHoverId(null)
      setFlyToId(hit.id)
      setDetailOpen(true)
      if (compact) setControlsOpen(false)
      return
    }
    if (view === 'province') {
      setFocusCountry(null)
    }
    setPinnedId(hit.id)
    setHoverId(null)
    setFlyToId(hit.id)
    setDetailOpen(true)
    if (compact) setControlsOpen(false)
  }

  const closeDetail = () => {
    setDetailOpen(false)
    setPinnedId(null)
    setHoverId(null)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const tag = target?.tagName
      const typing =
        tag === 'TEXTAREA' ||
        (tag === 'INPUT' && (target as HTMLInputElement).type !== 'range')
      if (typing) return
      if (e.key === 'Escape') {
        if (focusCountry) backToWorld()
        else closeDetail()
      }
      if (e.key === '1') handleMetric('composite')
      if (e.key === '2') handleMetric('costOfLiving')
      if (e.key === '3') handleMetric('vacationCost')
      if (e.key === '4') handleMetric('violentCrime')
      if (e.key === '5') handleMetric('politicalTerror')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  return (
    <div className={`app-shell ${compact ? 'is-compact' : 'is-wide'}`}>
      <div className="map-plane" aria-label="Choropleth map">
        {activeGeo ? (
          <ChoroplethMap
            geo={activeGeo}
            metricsById={activeMetrics}
            includedIds={includedIds}
            metric={metric}
            min={baseExtent.min}
            max={baseExtent.max}
            selectedId={pinnedId}
            hoverId={hoverId}
            onSelect={handleSelect}
            hoverLocked={hoverLocked}
            onPointerMove={() => {
              if (hoverLocked) setHoverLocked(false)
            }}
            onHover={(id) => {
              if (hoverFrozen.current || hoverLocked) return
              if (id) setHoverId(id)
            }}
            onBackgroundClick={() => {
              setPinnedId(null)
              setHoverId(null)
              if (compact) setDetailOpen(false)
            }}
            fitBoundsKey={focusCountry ?? 'world'}
            flyToId={flyToId}
          />
        ) : (
          <div className="map-loading">Loading map…</div>
        )}
      </div>

      <div className="overlay">
        <div
          className="overlay-slot"
          onMouseEnter={() => {
            hoverFrozen.current = true
          }}
          onMouseLeave={() => {
            hoverFrozen.current = false
          }}
        >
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
          crimeUnit={crimeUnit}
          expanded={controlsOpen}
          onToggle={() => {
            setControlsOpen((open) => {
              const next = !open
              if (next && compact) setDetailOpen(false)
              return next
            })
          }}
          searchIndex={searchIndex}
          onSearchPick={handleSearchPick}
          provinceAction={
            inspect?.hasProvinces && inspect.id
              ? {
                  label: `Open ${inspect.name} ${provinceNoun(inspect.id)}`,
                  onClick: () => openProvinces(inspect.id),
                }
              : undefined
          }
        />
        </div>
        <div
          className="overlay-slot"
          onMouseEnter={() => {
            hoverFrozen.current = true
          }}
          onMouseLeave={() => {
            hoverFrozen.current = false
          }}
        >
        <DetailPanel
          region={inspect}
          pinned={pinned}
          preview={preview}
          metric={metric}
          meta={meta}
          min={baseExtent.min}
          max={baseExtent.max}
          crimeUnit={crimeUnit}
          matchesFilter={!inspectId || includedIds.has(inspectId)}
          onOpenProvinces={
            inspect?.hasProvinces && inspect.id ? () => openProvinces(inspect.id) : undefined
          }
          expanded={detailOpen || (!compact && Boolean(inspect))}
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
      </div>

      <footer className="site-foot">
        <span>
          Showing {includedIds.size} of {Object.keys(activeMetrics).length} regions
          {inspect
            ? ` · ${inspect.name}: ${
                metricValue(inspect, metric)?.toLocaleString(undefined, {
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
