import { formatNumber, ptsLabel, valueScore } from '../lib/stats'
import type { MetaFile, MetricKey, RegionMetrics } from '../lib/types'
import { legendStops } from '../lib/colors'

type Props = {
  region: RegionMetrics | null
  pinned: boolean
  preview: boolean
  metric: MetricKey
  meta: MetaFile
  min: number
  max: number
  crimeUnit: string
  matchesFilter: boolean
  onOpenProvinces?: () => void
  expanded: boolean
  onToggle: () => void
  onClose?: () => void
}

export function DetailPanel({
  region,
  pinned,
  preview,
  metric,
  meta,
  min,
  max,
  crimeUnit,
  matchesFilter,
  onOpenProvinces,
  expanded,
  onToggle,
  onClose,
}: Props) {
  const stops = legendStops(metric)
  const m = meta.metrics[metric]
  const unit = metric === 'violentCrime' ? crimeUnit : m.unit

  return (
    <aside
      className={`detail ${expanded ? 'is-expanded' : 'is-collapsed'}${pinned ? ' is-pinned' : ''}`}
    >
      <div className="panel-bar">
        <div className="legend legend-compact">
          <div className="legend-label">
            <span>{m.label}</span>
            <span>{unit}</span>
          </div>
          <div className="legend-bar" style={{ background: `linear-gradient(90deg, ${stops.join(',')})` }} />
          <div className="legend-ends">
            <span>{formatNumber(min, metric === 'violentCrime' || metric === 'politicalTerror' || metric === 'composite' ? 0 : 1)}</span>
            <span>{formatNumber(max, metric === 'violentCrime' || metric === 'politicalTerror' || metric === 'composite' ? 0 : 1)}</span>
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
            <h2>Move across the map</h2>
            <p>
              Hover a country or state for the composite, cost, vacation, crime, and state violence. The last place stays in this
              panel. Click to pin sources.
            </p>
          </div>
        ) : (
          <div className="detail-body">
            <p className="eyebrow">
              {region.level === 'province' ? 'Province / state' : 'Country'}
              {preview && !pinned ? ' · preview' : pinned ? ' · pinned' : ''}
            </p>
            <h2>{region.name}</h2>
            {!matchesFilter ? (
              <p className="note">This place is outside the current cost or crime filters.</p>
            ) : null}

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
                <dt>State violence</dt>
                <dd>
                  {region.politicalTerror != null ? (
                    <>
                      {formatNumber(region.politicalTerror, 0)}
                      <small> / 5{ptsLabel(region.politicalTerror) ? ` · ${ptsLabel(region.politicalTerror)}` : ''}</small>
                    </>
                  ) : (
                    '—'
                  )}
                </dd>
              </div>
              <div>
                <dt>Composite score</dt>
                <dd>
                  {(() => {
                    const s = valueScore(region)
                    return s == null ? '—' : s
                  })()}
                  <small> / 100</small>
                </dd>
              </div>
            </dl>

            {region.hasProvinces && onOpenProvinces ? (
              <button type="button" className="primary-btn" onClick={onOpenProvinces}>
                Open provinces / states
              </button>
            ) : null}

            {pinned ? (
              <>
                {region.violentCrimeNote ? <p className="note">{region.violentCrimeNote}</p> : null}
                {region.politicalTerrorNote ? <p className="note">{region.politicalTerrorNote}</p> : null}
                <ul className="sources">
                  {region.colSource ? <li>COL: {region.colSource}</li> : null}
                  {region.vacationSource ? <li>Vacation: {region.vacationSource}</li> : null}
                  {region.violentCrimeSource ? (
                    <li>
                      Crime{region.violentCrimeYear ? ` (${region.violentCrimeYear})` : ''}:{' '}
                      {region.violentCrimeSource}
                    </li>
                  ) : null}
                  {region.politicalTerrorSource ? (
                    <li>
                      State violence
                      {region.politicalTerrorYear ? ` (${region.politicalTerrorYear})` : ''}:{' '}
                      {region.politicalTerrorSource}
                    </li>
                  ) : null}
                </ul>
              </>
            ) : (
              <p className="hint">Click to pin this place and show sources.</p>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
