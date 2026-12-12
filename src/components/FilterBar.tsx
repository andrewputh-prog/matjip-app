import type { Filters, SortKey } from '../lib/places'
import { CUISINES, CUISINE_EMOJI, PRICE_LABEL, PRICE_RANGE, type Cuisine, type PriceTier } from '../types'

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
  radius: number
  onRadius: (r: number) => void
  counts: Partial<Record<Cuisine, number>>
}

function toggle<T>(set: Set<T>, v: T): Set<T> {
  const next = new Set(set)
  if (next.has(v)) next.delete(v)
  else next.add(v)
  return next
}

export function FilterBar({ filters, onChange, radius, onRadius, counts }: Props) {
  return (
    <div className="filters">
      <div className="chip-row" role="group" aria-label="음식 종류">
        <button
          className={`chip${filters.cuisines.size === 0 ? ' chip--on' : ''}`}
          onClick={() => onChange({ ...filters, cuisines: new Set() })}
        >
          전체
        </button>
        {CUISINES.filter((c) => counts[c]).map((c) => (
          <button
            key={c}
            className={`chip${filters.cuisines.has(c) ? ' chip--on' : ''}`}
            onClick={() => onChange({ ...filters, cuisines: toggle(filters.cuisines, c) })}
          >
            {CUISINE_EMOJI[c]} {c} <small>{counts[c]}</small>
          </button>
        ))}
      </div>
      <div className="chip-row" role="group" aria-label="금액대 및 거리">
        {([1, 2, 3] as PriceTier[]).map((t) => (
          <button
            key={t}
            title={PRICE_RANGE[t]}
            className={`chip chip--price${filters.prices.has(t) ? ' chip--on' : ''}`}
            onClick={() => onChange({ ...filters, prices: toggle(filters.prices, t) })}
          >
            {PRICE_LABEL[t]}
          </button>
        ))}
        <span className="sep" />
        <select
          aria-label="도보 시간"
          className="chip"
          value={filters.maxWalk ?? ''}
          onChange={(e) => onChange({ ...filters, maxWalk: e.target.value ? Number(e.target.value) : null })}
        >
          <option value="">🚶 시간 무관</option>
          <option value="5">🚶 5분 이내</option>
          <option value="10">🚶 10분 이내</option>
          <option value="15">🚶 15분 이내</option>
          <option value="30">🚶 30분 이내</option>
        </select>
        <select aria-label="검색 반경" className="chip" value={radius} onChange={(e) => onRadius(Number(e.target.value))}>
          <option value={500}>반경 500m</option>
          <option value={1000}>반경 1km</option>
          <option value={2000}>반경 2km</option>
          <option value={3000}>반경 3km</option>
        </select>
        <select
          aria-label="정렬"
          className="chip"
          value={filters.sort}
          onChange={(e) => onChange({ ...filters, sort: e.target.value as SortKey })}
        >
          <option value="distance">가까운순</option>
          <option value="price">저렴한순</option>
        </select>
      </div>
    </div>
  )
}
