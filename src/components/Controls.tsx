import type { MetricKey } from '../lib/colors'
import type { MetaFile } from '../lib/types'

type Props = {
  metric: MetricKey
  onMetric: (m: MetricKey) => void
  meta: MetaFile
  view: 'world' | 'province'
  countryName?: string
  onBack: () => void
  maxCost: number
  maxCrime: number
  costCap: number
  crimeCap: number
  onCostCap: (n: number) => void
  onCrimeCap: (n: number) => void
  costMetricForFilter: 'costOfLiving' | 'vacationCost'
  expanded: boolean
  onToggle: () => void
}

const METRICS: MetricKey[] = ['costOfLiving', 'vacationCost', 'violentCrime']

export function Controls({
  metric,
  onMetric,
  meta,
  view,
  countryName,
  onBack,
  maxCost,
  maxCrime,
  costCap,
  crimeCap,
  onCostCap,
  onCrimeCap,
  costMetricForFilter,
  expanded,
  onToggle,
}: Props) {
  return (
    <div className={`controls ${expanded ? 'is-expanded' : 'is-collapsed'}`}>
      <div className="panel-bar">
        <div className="brand-block">
          <p className="eyebrow">Interactive atlas</p>
          <h1>{meta.title}</h1>
        </div>
        <button
          type="button"
          className="panel-toggle"
          aria-expanded={expanded}
          aria-controls="controls-body"
          onClick={onToggle}
        >
          {expanded ? 'Minimize' : 'Controls'}
        </button>
      </div>

      {!expanded ? (
        <div className="compact-metrics" role="tablist" aria-label="Map metric">
          {METRICS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={metric === key}
              className={metric === key ? 'active' : undefined}
              onClick={() => onMetric(key)}
            >
              {meta.metrics[key].label}
            </button>
          ))}
        </div>
      ) : null}

      {view === 'province' && !expanded ? (
        <button type="button" className="back-btn compact-back" onClick={onBack}>
          ← All countries
        </button>
      ) : null}

      <div id="controls-body" className="controls-body" hidden={!expanded}>
        <p className="lede">
          Cost of living, vacation cost, and violent crime — countries worldwide, with province
          drill-down for {meta.coverage.provinceCountries.join(', ')}.
        </p>

        <div className="metric-tabs" role="tablist" aria-label="Map metric">
          {METRICS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={metric === key}
              className={metric === key ? 'active' : undefined}
              onClick={() => onMetric(key)}
            >
              {meta.metrics[key].label}
            </button>
          ))}
        </div>

        <p className="metric-help">{meta.metrics[metric].description}</p>

        {view === 'province' ? (
          <button type="button" className="back-btn" onClick={onBack}>
            ← All countries{countryName ? ` · leaving ${countryName}` : ''}
          </button>
        ) : (
          <p className="hint">
            Tap United States, Canada, Australia, Mexico, or Brazil for provinces or states. Tap
            any other country for details.
          </p>
        )}

        <div className="filters">
          <label>
            <span>
              Max {meta.metrics[costMetricForFilter].label} (filter)
              <em>{Math.round(costCap)}</em>
            </span>
            <input
              type="range"
              min={0}
              max={Math.ceil(maxCost)}
              step={1}
              value={Math.min(costCap, Math.ceil(maxCost))}
              onChange={(e) => onCostCap(Number(e.target.value))}
            />
          </label>
          <label>
            <span>
              Max violent crime / 100k (filter)
              <em>{Math.round(crimeCap)}</em>
            </span>
            <input
              type="range"
              min={0}
              max={Math.ceil(maxCrime)}
              step={1}
              value={Math.min(crimeCap, Math.ceil(maxCrime))}
              onChange={(e) => onCrimeCap(Number(e.target.value))}
            />
          </label>
        </div>
      </div>
    </div>
  )
}
