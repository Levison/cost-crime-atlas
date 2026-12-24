import { useEffect, useId, useMemo, useRef, useState } from 'react'
import type { MetricKey } from '../lib/colors'
import { searchPlaces, type SearchHit } from '../lib/search'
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
  crimeUnit: string
  expanded: boolean
  onToggle: () => void
  searchIndex: SearchHit[]
  onSearchPick: (hit: SearchHit) => void
  provinceAction?: { label: string; onClick: () => void }
}

const METRICS: MetricKey[] = ['composite', 'costOfLiving', 'vacationCost', 'violentCrime', 'politicalTerror']

const SOURCE_ROWS = [
  {
    source: 'Political Terror Scale',
    measures: 'State killings, torture, disappearances, political imprisonment',
    decision: 'Used. Annual academic scores, bodily harm, light to keep current.',
  },
  {
    source: 'Travel advisories',
    measures: 'Visitor risks: crime, terrorism, unrest, kidnapping, detention',
    decision: 'Closer to visitor harm, but ratings change often and mix diplomacy.',
  },
  {
    source: 'UCDP',
    measures: 'War deaths and organized attacks on civilians',
    decision: 'Useful as a war flag. The 25-death cutoff misses most other harm.',
  },
  {
    source: 'V-Dem physical violence',
    measures: 'Political killings and torture by the state',
    decision: 'Narrower than PTS. A visitor is rarely the intended target.',
  },
  {
    source: 'Freedom House',
    measures: 'Political rights and civil liberties',
    decision: 'Too broad. A country can be unfree while a visitor is physically fine.',
  },
  {
    source: 'CPJ',
    measures: 'Journalists killed or imprisoned',
    decision: 'Best journalist count, too sparse for a country choropleth.',
  },
]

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
  crimeUnit,
  expanded,
  onToggle,
  searchIndex,
  onSearchPick,
  provinceAction,
}: Props) {
  const listId = useId()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)
  const hits = useMemo(() => searchPlaces(searchIndex, query), [searchIndex, query])
  const activeHit = hits.length ? Math.min(active, hits.length - 1) : 0

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const tag = (e.target as HTMLElement | null)?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA') return
      e.preventDefault()
      inputRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const pick = (hit: SearchHit) => {
    onSearchPick(hit)
    setQuery('')
    inputRef.current?.blur()
  }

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

      <div className="search-block">
        <label className="search-label" htmlFor={listId}>
          Find a place
        </label>
        <input
          ref={inputRef}
          id={listId}
          className="search-input"
          type="search"
          placeholder="Country, state, or province"
          autoComplete="off"
          value={query}
          aria-autocomplete="list"
          aria-controls={`${listId}-hits`}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((i) => Math.min(hits.length - 1, Math.min(i, hits.length - 1) + 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((i) => Math.max(0, i - 1))
            } else if (e.key === 'Enter' && hits[activeHit]) {
              e.preventDefault()
              pick(hits[activeHit])
            } else if (e.key === 'Escape') {
              setQuery('')
              inputRef.current?.blur()
            }
          }}
        />
        {hits.length ? (
          <ul id={`${listId}-hits`} className="search-hits" role="listbox">
            {hits.map((hit, i) => (
              <li key={`${hit.level}-${hit.id}`}>
                <button
                  type="button"
                  role="option"
                  aria-selected={i === activeHit}
                  className={i === activeHit ? 'active' : undefined}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => pick(hit)}
                >
                  <span>{hit.name}</span>
                  <small>
                    {hit.level === 'province'
                      ? hit.countryName ?? 'Province / state'
                      : 'Country'}
                  </small>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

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

      {view === 'province' ? (
        <button type="button" className="back-btn" onClick={onBack}>
          ← All countries{countryName ? ` · ${countryName}` : ''}
        </button>
      ) : provinceAction ? (
        <button type="button" className="primary-btn compact-back" onClick={provinceAction.onClick}>
          {provinceAction.label}
        </button>
      ) : null}

      <div id="controls-body" className="controls-body" hidden={!expanded}>
        <p className="lede">
          Sweep the map to compare places. The readout updates as you pause, including over the
          floating panel. Click to pin sources. The United States, Canada, Australia, Mexico, and
          Brazil open from the button that appears while that country is selected.
        </p>

        <p className="metric-help">{meta.metrics[metric].description}</p>

        {view === 'province' ? (
          <p className="hint">Esc returns to the world map. Hover a region for its full readout.</p>
        ) : (
          <p className="hint">
            Hover for the composite, cost, vacation, crime, and state violence together. Zoom buttons follow the pointer. Press /
            to search. Click the ocean to clear. Dimmed places sit outside the current filters.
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
              Max violent crime ({crimeUnit})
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

        <div className="source-table-wrap">
          <p className="source-table-title">Why state violence uses PTS</p>
          <table className="source-table">
            <thead>
              <tr>
                <th>Source</th>
                <th>Measures</th>
                <th>Decision</th>
              </tr>
            </thead>
            <tbody>
              {SOURCE_ROWS.map((row) => (
                <tr key={row.source}>
                  <td>{row.source}</td>
                  <td>{row.measures}</td>
                  <td>{row.decision}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
