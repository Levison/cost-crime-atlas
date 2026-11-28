import { formatNumber, valueScore } from '../lib/stats'
import type { MetaFile, MetricKey, RegionMetrics } from '../lib/types'
import { legendStops } from '../lib/colors'

type Props = {
  region: RegionMetrics | null
  metric: MetricKey
  meta: MetaFile
  min: number
  max: number
  onOpenProvinces?: () => void
  expanded: boolean
  onToggle: () => void
  onClose?: () => void
}

export function DetailPanel({
  region,
  metric,
  meta,
  min,
  max,
  onOpenProvinces,
  expanded,
  onToggle,
  onClose,
}: Props) {
  const stops = legendStops(metric)
  const m = meta.metrics[metric]

  return (
    <aside className={`detail ${expanded ? 'is-expanded' : 'is-collapsed'}`}>
      <div className="panel-bar">
        <div className="legend legend-compact">
          <div className="legend-label">
            <span>{m.label}</span>
            <span>{m.unit}</span>
          </div>
          <div className="legend-bar" style={{ background: `linear-gradient(90deg, ${stops.join(',')})` }} />
          <div className="legend-ends">
            <span>{formatNumber(min, metric === 'violentCrime' ? 0 : 1)}</span>
            <span>{formatNumber(max, metric === 'violentCrime' ? 0 : 1)}</span>
          </div>
        </div>
        <div className="panel-bar-actions">
          {region || expanded ? (
            <button
              type="button"
              className="panel-toggle"
              aria-expanded={expanded}
              aria-controls="detail-body"
              onClick={onToggle}
            >
              {expanded ? 'Minimize' : region ? region.name : 'Details'}
            </button>
          ) : null}
          {onClose && (region || expanded) ? (
            <button type="button" className="panel-close" aria-label="Close details" onClick={onClose}>
              Close
            </button>
          ) : null}
        </div>
      </div>

      <div id="detail-body" className="detail-body-wrap" hidden={!expanded}>
        {!region ? (
          <div className="detail-empty">
            <h2>Select a place</h2>
            <p>Tap the map for sources, units, and a cheap-and-safe score.</p>
          </div>
        ) : (
          <div className="detail-body">
            <p className="eyebrow">{region.level === 'province' ? 'Province / state' : 'Country'}</p>
            <h2>{region.name}</h2>

            <dl className="stats">
              <div>
                <dt>Cost of living</dt>
                <dd>{formatNumber(region.costOfLiving)}</dd>
              </div>
              <div>
                <dt>Vacation cost</dt>
                <dd>{formatNumber(region.vacationCost)}</dd>
              </div>
              <div>
                <dt>Violent crime</dt>
                <dd>
                  {formatNumber(
                    region.violentCrime,
                    region.violentCrime && region.violentCrime >= 100 ? 0 : 1,
                  )}
                  {region.violentCrimeUnit ? <small> {region.violentCrimeUnit}</small> : null}
                </dd>
              </div>
              <div>
                <dt>Cheap + safe score</dt>
                <dd>
                  {(() => {
                    const s = valueScore(region, 'costOfLiving')
                    return s == null ? '—' : s
                  })()}
                  <small> / 100</small>
                </dd>
              </div>
            </dl>

            {region.violentCrimeNote ? <p className="note">{region.violentCrimeNote}</p> : null}

            <ul className="sources">
              {region.colSource ? <li>COL: {region.colSource}</li> : null}
              {region.vacationSource ? <li>Vacation: {region.vacationSource}</li> : null}
              {region.violentCrimeSource ? (
                <li>
                  Crime{region.violentCrimeYear ? ` (${region.violentCrimeYear})` : ''}:{' '}
                  {region.violentCrimeSource}
                </li>
              ) : null}
            </ul>

            {region.hasProvinces && onOpenProvinces ? (
              <button type="button" className="primary-btn" onClick={onOpenProvinces}>
                Open provinces / states
              </button>
            ) : null}
          </div>
        )}
      </div>
    </aside>
  )
}
