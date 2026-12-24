import { useEffect, useMemo, useRef, useState } from 'react'
import { CircleMarker, GeoJSON, MapContainer, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import type { Feature, FeatureCollection, Geometry } from 'geojson'
import type { Layer, LeafletMouseEvent, PathOptions } from 'leaflet'
import L from 'leaflet'
import { colorForValue, type MetricKey } from '../lib/colors'
import { formatNumber, metricValue } from '../lib/stats'
import type { RegionMetrics } from '../lib/types'
import 'leaflet/dist/leaflet.css'

type Props = {
  geo: FeatureCollection
  metricsById: Record<string, RegionMetrics>
  includedIds: Set<string>
  metric: MetricKey
  min: number
  max: number
  selectedId: string | null
  hoverId: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  onPointerMove: () => void
  hoverLocked: boolean
  onBackgroundClick: () => void
  fitBoundsKey: string
  flyToId: string | null
}

const HOVER_COMMIT_MS = 140
const HOVER_SETTLE_SPEED = 0.55
const SMALL_HIT_PX = 14

function isWide() {
  return window.matchMedia('(min-width: 901px)').matches
}

function framePadding() {
  if (isWide()) {
    return { paddingTopLeft: [400, 40] as L.PointTuple, paddingBottomRight: [340, 48] as L.PointTuple }
  }
  return { paddingTopLeft: [16, 150] as L.PointTuple, paddingBottomRight: [16, 168] as L.PointTuple }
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
  useEffect(() => {
    const apply = (animate: boolean) => {
      if (fitBoundsKey === 'world') {
        const wide = isWide()
        const zoom = wide ? 2.2 : 1.4
        map.setMinZoom(zoom)
        map.setView(wide ? [22, -45] : [20, 0], zoom, { animate })
        return
      }
      const bounds = preferredBounds(geo, fitBoundsKey)
      if (!bounds) return
      map.setMinZoom(1.5)
      map.fitBounds(bounds, {
        ...framePadding(),
        maxZoom: 6,
        animate,
      })
    }
    apply(true)
    const onResize = () => apply(false)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [geo, fitBoundsKey, map])
  return null
}

function FlyToFeature({
  geo,
  flyToId,
}: {
  geo: FeatureCollection
  flyToId: string | null
}) {
  const map = useMap()
  useEffect(() => {
    if (!flyToId) return
    const feature = geo.features.find((f) => f.properties?.id === flyToId)
    if (!feature) return
    const bounds = L.geoJSON(feature as GeoJSON.GeoJsonObject).getBounds()
    if (!bounds.isValid()) return
    map.flyToBounds(bounds.pad(0.35), {
      ...framePadding(),
      maxZoom: 6,
      duration: 0.7,
    })
  }, [flyToId, geo, map])
  return null
}

function MapBackgroundClick({ onBackgroundClick }: { onBackgroundClick: () => void }) {
  useMapEvents({
    click: () => onBackgroundClick(),
  })
  return null
}

function MapPointerActivity({
  onPointerMove,
  pointerSpeedRef,
  lastPointerMoveAtRef,
}: {
  onPointerMove: () => void
  pointerSpeedRef: { current: number }
  lastPointerMoveAtRef: { current: number }
}) {
  const onPointerMoveRef = useRef(onPointerMove)
  const lastPointer = useRef<{ x: number; y: number; t: number } | null>(null)
  useEffect(() => {
    onPointerMoveRef.current = onPointerMove
  }, [onPointerMove])
  useMapEvents({
    mousemove(e) {
      const now = performance.now()
      const point = e.originalEvent
      const prev = lastPointer.current
      if (prev) {
        const dt = Math.max(1, now - prev.t)
        pointerSpeedRef.current = Math.hypot(point.clientX - prev.x, point.clientY - prev.y) / dt
      }
      lastPointer.current = { x: point.clientX, y: point.clientY, t: now }
      lastPointerMoveAtRef.current = now
      onPointerMoveRef.current()
    },
  })
  return null
}

function closeOtherTooltips(group: L.GeoJSON | null, keep?: Layer) {
  group?.eachLayer((layer) => {
    if (layer !== keep) layer.closeTooltip()
  })
}

function PointerZoomControl() {
  const map = useMap()
  const pointRef = useRef<L.Point | null>(null)
  const boxRef = useRef<HTMLDivElement | null>(null)

  useMapEvents({
    mousemove(e) {
      pointRef.current = e.containerPoint
    },
  })

  useEffect(() => {
    const el = boxRef.current
    if (!el) return
    L.DomEvent.disableClickPropagation(el)
    L.DomEvent.disableScrollPropagation(el)
  }, [])

  const zoomBy = (delta: number) => {
    const next = map.getZoom() + delta
    const point = pointRef.current
    if (point) map.setZoomAround(point, next)
    else map.setZoom(next)
  }

  return (
    <div className="leaflet-bottom leaflet-right">
      <div ref={boxRef} className="leaflet-control leaflet-bar atlas-zoom">
        <button type="button" aria-label="Zoom in" onClick={() => zoomBy(1)}>
          +
        </button>
        <button type="button" aria-label="Zoom out" onClick={() => zoomBy(-1)}>
          −
        </button>
      </div>
    </div>
  )
}

function tooltipHtml(name: string, region: RegionMetrics | undefined): string {
  if (!region) return `<strong>${name}</strong><br/>No data`
  const crime =
    region.violentCrime != null
      ? `${formatNumber(region.violentCrime, region.violentCrime >= 100 ? 0 : 1)}${
          region.violentCrimeUnit ? ` ${region.violentCrimeUnit}` : ''
        }`
      : '—'
  const pts =
    region.politicalTerror != null ? `${formatNumber(region.politicalTerror, 0)} / 5` : '—'
  const composite = metricValue(region, 'composite')
  return `<strong>${name}</strong>
    <div class="tip-row"><span>Composite</span><span>${composite == null ? '—' : `${formatNumber(composite, 0)} / 100`}</span></div>
    <div class="tip-row"><span>Cost of living</span><span>${formatNumber(region.costOfLiving)}</span></div>
    <div class="tip-row"><span>Vacation cost</span><span>${formatNumber(region.vacationCost)}</span></div>
    <div class="tip-row"><span>Violent crime</span><span>${crime}</span></div>
    <div class="tip-row"><span>State violence</span><span>${pts}</span></div>`
}

function featurePixelSize(map: L.Map, feature: Feature<Geometry, { id: string }>) {
  const bounds = L.geoJSON(feature as GeoJSON.GeoJsonObject).getBounds()
  if (!bounds.isValid()) return { width: 0, height: 0, center: bounds.getCenter() }
  const sw = map.latLngToContainerPoint(bounds.getSouthWest())
  const ne = map.latLngToContainerPoint(bounds.getNorthEast())
  return {
    width: Math.abs(ne.x - sw.x),
    height: Math.abs(ne.y - sw.y),
    center: bounds.getCenter(),
  }
}

function SmallRegionHits({
  geo,
  metricsById,
  styleFor,
  hoverLocked,
  onSelect,
  onCommitHover,
  onCancelHover,
}: {
  geo: FeatureCollection
  metricsById: Record<string, RegionMetrics>
  styleFor: (feature?: Feature<Geometry, { id: string }>) => PathOptions
  hoverLocked: boolean
  onSelect: (id: string) => void
  onCommitHover: (id: string) => void
  onCancelHover: (id: string) => void
}) {
  const map = useMap()
  const [viewTick, setViewTick] = useState(0)
  useMapEvents({
    zoomend: () => setViewTick((n) => n + 1),
    moveend: () => setViewTick((n) => n + 1),
    resize: () => setViewTick((n) => n + 1),
  })

  const hoverTips = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (min-width: 901px)',
  ).matches

  const small = useMemo(() => {
    void viewTick
    return geo.features.flatMap((feature) => {
      const id = feature.properties?.id as string | undefined
      if (!id) return []
      const size = featurePixelSize(map, feature as Feature<Geometry, { id: string }>)
      if (Math.max(size.width, size.height) >= SMALL_HIT_PX) return []
      if (size.center.lat < -60 || size.center.lat > 80) return []
      return [{ feature: feature as Feature<Geometry, { id: string; name?: string }>, center: size.center }]
    })
  }, [geo, map, viewTick])

  return (
    <>
      {small.map(({ feature, center }) => {
        const id = feature.properties.id
        const name = feature.properties.name ?? metricsById[id]?.name ?? id
        const region = metricsById[id]
        const style = styleFor(feature)
        return (
          <CircleMarker
            key={`hit-${id}`}
            center={center}
            radius={8}
            pathOptions={{
              ...style,
              weight: 0,
              fillOpacity: 0.01,
              opacity: 0,
            }}
            eventHandlers={{
              click: (e) => {
                L.DomEvent.stopPropagation(e)
                onSelect(id)
              },
              mouseover: (e) => {
                const path = e.target as L.CircleMarker
                if (hoverLocked) {
                  path.closeTooltip()
                  return
                }
                if (hoverTips) {
                  path.bindTooltip(tooltipHtml(name, region), {
                    sticky: true,
                    opacity: 0.96,
                    className: 'atlas-tooltip',
                    direction: 'auto',
                  })
                  path.openTooltip()
                }
                onCommitHover(id)
              },
              mouseout: (e) => {
                const path = e.target as L.CircleMarker
                path.closeTooltip()
                onCancelHover(id)
              },
            }}
          />
        )
      })}
    </>
  )
}

export function ChoroplethMap({
  geo,
  metricsById,
  includedIds,
  metric,
  min,
  max,
  selectedId,
  hoverId,
  onSelect,
  onHover,
  onPointerMove,
  hoverLocked,
  onBackgroundClick,
  fitBoundsKey,
  flyToId,
}: Props) {
  const geoJsonRef = useRef<L.GeoJSON | null>(null)
  const onSelectRef = useRef(onSelect)
  const onHoverRef = useRef(onHover)
  const hoverLockedRef = useRef(hoverLocked)
  const hoverIdRef = useRef(hoverId)
  const hoverCommitTimer = useRef<number | null>(null)
  const pendingHoverId = useRef<string | null>(null)
  const pointerSpeedRef = useRef(0)
  const lastPointerMoveAtRef = useRef(0)
  const styleForRef = useRef<(feature?: Feature<Geometry, { id: string }>) => PathOptions>(() => ({}))
  useEffect(() => {
    onSelectRef.current = onSelect
    onHoverRef.current = onHover
    hoverLockedRef.current = hoverLocked
    hoverIdRef.current = hoverId
  }, [onSelect, onHover, hoverLocked, hoverId])

  useEffect(() => {
    return () => {
      if (hoverCommitTimer.current != null) window.clearTimeout(hoverCommitTimer.current)
    }
  }, [])

  const styleFor = useMemo(() => {
    return (feature?: Feature<Geometry, { id: string }>): PathOptions => {
      const id = feature?.properties?.id
      const region = id ? metricsById[id] : undefined
      const value = metricValue(region, metric)
      const selected = id === selectedId
      const hovered = id === hoverId
      const included = id != null && includedIds.has(id)
      return {
        fillColor: colorForValue(value, min, max, metric),
        weight:
          selected || hovered ? 2.4 : metric === 'violentCrime' || metric === 'politicalTerror' || metric === 'composite' ? 1.15 : 0.9,
        opacity: 1,
        color:
          selected || hovered
            ? '#f4efe6'
            : metric === 'violentCrime' || metric === 'politicalTerror' || metric === 'composite'
              ? '#d5e2e4'
              : '#16383c',
        fillOpacity: !included ? 0.16 : value == null ? 0.42 : selected ? 0.95 : hovered ? 0.92 : 0.82,
        dashArray: value == null ? '3 3' : undefined,
      }
    }
  }, [metricsById, metric, min, max, selectedId, hoverId, includedIds])

  useEffect(() => {
    styleForRef.current = styleFor
  }, [styleFor])

  const onEach = useMemo(() => {
    return (feature: Feature<Geometry, { id: string; name?: string }>, layer: Layer) => {
      const id = feature.properties?.id
      const name = feature.properties?.name ?? (id ? metricsById[id]?.name : undefined) ?? id ?? ''
      const region = id ? metricsById[id] : undefined
      const pathLayer = layer as L.Path & {
        options: L.PolylineOptions
        defaultOptions?: L.PolylineOptions
      }
      pathLayer.options.noClip = true
      if (pathLayer.defaultOptions) pathLayer.defaultOptions.noClip = true
      const hoverTips = window.matchMedia(
        '(hover: hover) and (pointer: fine) and (min-width: 901px)',
      ).matches
      if (hoverTips) {
        layer.bindTooltip(tooltipHtml(name, region), {
          sticky: true,
          opacity: 0.96,
          className: 'atlas-tooltip',
          direction: 'auto',
        })
      }
      layer.on({
        click: (e: LeafletMouseEvent) => {
          L.DomEvent.stopPropagation(e)
          layer.closeTooltip()
          if (id) onSelectRef.current(id)
        },
        mouseover: (e: LeafletMouseEvent) => {
          const path = e.target as L.Path
          closeOtherTooltips(geoJsonRef.current, path)
          if (hoverLockedRef.current) {
            path.closeTooltip()
            return
          }
          path.setStyle({ weight: 2.4, color: '#f4efe6' })
          if (!path.isTooltipOpen()) path.openTooltip()
          window.requestAnimationFrame(() => {
            const tips = document.querySelectorAll('.leaflet-tooltip-pane .leaflet-tooltip')
            tips.forEach((tip, index) => {
              if (index < tips.length - 1) tip.remove()
            })
          })
          if (!id) return
          pendingHoverId.current = id
          if (hoverCommitTimer.current != null) window.clearTimeout(hoverCommitTimer.current)
          const commitWhenSettled = () => {
            hoverCommitTimer.current = null
            if (pendingHoverId.current !== id || hoverLockedRef.current) return
            const idleMs = performance.now() - lastPointerMoveAtRef.current
            if (idleMs < 70 && pointerSpeedRef.current > HOVER_SETTLE_SPEED) {
              hoverCommitTimer.current = window.setTimeout(commitWhenSettled, 40)
              return
            }
            onHoverRef.current(id)
          }
          hoverCommitTimer.current = window.setTimeout(commitWhenSettled, HOVER_COMMIT_MS)
        },
        mouseout: (e: LeafletMouseEvent) => {
          const path = e.target as L.Path
          path.closeTooltip()
          if (pendingHoverId.current === id) {
            pendingHoverId.current = null
            if (hoverCommitTimer.current != null) {
              window.clearTimeout(hoverCommitTimer.current)
              hoverCommitTimer.current = null
            }
          }
          if (id !== hoverIdRef.current) {
            path.setStyle(styleForRef.current(feature as Feature<Geometry, { id: string }>))
          }
        },
      })
    }
  }, [metricsById])

  useEffect(() => {
    const layer = geoJsonRef.current
    if (!layer) return
    layer.setStyle((feature) => styleFor(feature as Feature<Geometry, { id: string }>))
  }, [styleFor])

  useEffect(() => {
    if (!hoverLocked) return
    closeOtherTooltips(geoJsonRef.current)
    pendingHoverId.current = null
    if (hoverCommitTimer.current != null) {
      window.clearTimeout(hoverCommitTimer.current)
      hoverCommitTimer.current = null
    }
  }, [hoverLocked])

  const commitHover = (id: string) => {
    pendingHoverId.current = id
    if (hoverCommitTimer.current != null) window.clearTimeout(hoverCommitTimer.current)
    const commitWhenSettled = () => {
      hoverCommitTimer.current = null
      if (pendingHoverId.current !== id || hoverLockedRef.current) return
      const idleMs = performance.now() - lastPointerMoveAtRef.current
      if (idleMs < 70 && pointerSpeedRef.current > HOVER_SETTLE_SPEED) {
        hoverCommitTimer.current = window.setTimeout(commitWhenSettled, 40)
        return
      }
      onHoverRef.current(id)
    }
    hoverCommitTimer.current = window.setTimeout(commitWhenSettled, HOVER_COMMIT_MS)
  }

  return (
    <MapContainer
      center={[22, -45]}
      zoom={2.2}
      minZoom={1.4}
      maxZoom={8}
      zoomSnap={0.25}
      wheelPxPerZoomLevel={90}
      worldCopyJump
      className="atlas-map"
      zoomControl={false}
      attributionControl
    >
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        attribution="Tiles &copy; Esri — Natural Earth boundaries"
      />
      <PointerZoomControl />
      <FitBounds geo={geo} fitBoundsKey={fitBoundsKey} />
      <FlyToFeature geo={geo} flyToId={flyToId} />
      <MapBackgroundClick onBackgroundClick={onBackgroundClick} />
      <MapPointerActivity
        onPointerMove={onPointerMove}
        pointerSpeedRef={pointerSpeedRef}
        lastPointerMoveAtRef={lastPointerMoveAtRef}
      />
      <GeoJSON
        key={`${fitBoundsKey}-${geo.features.length}`}
        ref={geoJsonRef}
        data={geo}
        style={styleFor}
        onEachFeature={onEach}
        {...{ noClip: true }}

      />
      <SmallRegionHits
        geo={geo}
        metricsById={metricsById}
        styleFor={styleFor}
        hoverLocked={hoverLocked}
        onSelect={(id) => onSelectRef.current(id)}
        onCommitHover={commitHover}
        onCancelHover={(id) => {
          if (pendingHoverId.current === id) {
            pendingHoverId.current = null
            if (hoverCommitTimer.current != null) {
              window.clearTimeout(hoverCommitTimer.current)
              hoverCommitTimer.current = null
            }
          }
        }}
      />
    </MapContainer>
  )
}
