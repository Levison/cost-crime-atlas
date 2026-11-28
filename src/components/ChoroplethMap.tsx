import { useEffect, useMemo, useRef } from 'react'
import { GeoJSON, MapContainer, TileLayer, useMap, ZoomControl } from 'react-leaflet'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import type { PathOptions, Layer, LeafletMouseEvent } from 'leaflet'
import L from 'leaflet'
import { colorForValue, type MetricKey } from '../lib/colors'
import { metricValue } from '../lib/stats'
import type { RegionMetrics } from '../lib/types'
import 'leaflet/dist/leaflet.css'

type Props = {
  geo: FeatureCollection
  metricsById: Record<string, RegionMetrics>
  metric: MetricKey
  min: number
  max: number
  selectedId: string | null
  onSelect: (id: string) => void
  fitBoundsKey: string
}

/** Prefer a continental frame when Alaska/Hawaii/overseas territories blow out the bbox. */
function preferredBounds(geo: FeatureCollection, fitBoundsKey: string): L.LatLngBounds | null {
  if (fitBoundsKey === 'USA') {
    return L.latLngBounds([
      [24.5, -125],
      [49.5, -66],
    ])
  }
  if (fitBoundsKey === 'world') {
    return null
  }
  if (!geo.features.length) return null
  const layer = L.geoJSON(geo as GeoJSON.GeoJsonObject)
  const bounds = layer.getBounds()
  return bounds.isValid() ? bounds : null
}

function FitBounds({ geo, fitBoundsKey }: { geo: FeatureCollection; fitBoundsKey: string }) {
  const map = useMap()
  const lastKey = useRef('')
  useEffect(() => {
    if (fitBoundsKey === lastKey.current) return
    lastKey.current = fitBoundsKey
    if (fitBoundsKey === 'world') {
      const wide = window.matchMedia('(min-width: 901px)').matches
      // Desktop: bias west so the Americas clear the left panel.
      // Mobile: center the globe under the slim top chrome.
      map.setView(wide ? [22, -45] : [20, 0], wide ? 2.2 : 1.4, { animate: true })
      return
    }
    const bounds = preferredBounds(geo, fitBoundsKey)
    if (!bounds) return
    const wide = window.matchMedia('(min-width: 901px)').matches
    map.fitBounds(bounds, {
      paddingTopLeft: wide ? [400, 40] : [16, 110],
      paddingBottomRight: wide ? [340, 48] : [16, 72],
      maxZoom: 6,
      animate: true,
    })
  }, [geo, fitBoundsKey, map])
  return null
}

export function ChoroplethMap({
  geo,
  metricsById,
  metric,
  min,
  max,
  selectedId,
  onSelect,
  fitBoundsKey,
}: Props) {
  const styleFn = useMemo(() => {
    return (feature?: Feature<Geometry, { id: string }>): PathOptions => {
      const id = feature?.properties?.id
      const region = id ? metricsById[id] : undefined
      const value = metricValue(region, metric)
      const selected = id === selectedId
      return {
        fillColor: colorForValue(value, min, max, metric),
        weight: selected ? 2.5 : 0.7,
        opacity: 1,
        color: selected ? '#f4efe6' : '#0c1a1c',
        fillOpacity: value == null ? 0.35 : selected ? 0.95 : 0.82,
      }
    }
  }, [metricsById, metric, min, max, selectedId])

  const onEach = useMemo(() => {
    return (feature: Feature<Geometry, { id: string; name?: string }>, layer: Layer) => {
      const id = feature.properties?.id
      const name = feature.properties?.name ?? metricsById[id]?.name ?? id
      const region = metricsById[id]
      const value = metricValue(region, metric)
      layer.bindTooltip(
        `<strong>${name}</strong>${
          value != null
            ? `<br/>${value.toLocaleString(undefined, { maximumFractionDigits: 1 })}`
            : '<br/>No data'
        }`,
        { sticky: true, opacity: 0.95, className: 'atlas-tooltip' },
      )
      layer.on({
        click: (e: LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(e)
          if (id) onSelect(id)
        },
        mouseover: (e: LeafletMouseEvent) => {
          const path = e.target as L.Path
          path.setStyle({ weight: 2, color: '#f4efe6' })
          path.bringToFront()
        },
        mouseout: (e: LeafletMouseEvent) => {
          const path = e.target as L.Path
          path.setStyle(styleFn(feature))
        },
      })
    }
  }, [metricsById, metric, onSelect, styleFn])

  return (
    <MapContainer
      center={[22, -45]}
      zoom={2.2}
      minZoom={1}
      maxZoom={10}
      worldCopyJump
      className="atlas-map"
      zoomControl={false}
      attributionControl
    >
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        attribution="Tiles &copy; Esri — Natural Earth boundaries"
      />
      <ZoomControl position="bottomright" />
      <FitBounds geo={geo} fitBoundsKey={fitBoundsKey} />
      <GeoJSON
        key={`${fitBoundsKey}-${metric}-${selectedId ?? 'none'}-${geo.features.length}`}
        data={geo}
        style={styleFn}
        onEachFeature={onEach}
      />
    </MapContainer>
  )
}
