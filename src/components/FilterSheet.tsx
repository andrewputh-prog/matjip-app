import { DEFAULT_FILTERS, type Filters, type SortKey } from '../lib/places'
import { PRICE_LABEL, PRICE_RANGE, type PriceTier } from '../types'

interface Props {
  filters: Filters
  onChange: (f: Filters) => void
  radius: number
  onRadius: (r: number) => void
  resultCount: number
  onClose: () => void
}

function Segment<T extends string | number | null>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <div className="segment">
      {options.map((o) => (
        <button
          key={String(o.value)}
          className={o.value === value ? 'on' : ''}
          aria-pressed={o.value === value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function FilterSheet({ filters, onChange, radius, onRadius, resultCount, onClose }: Props) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="필터">
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h3>필터</h3>
          <button
            className="text-btn"
            onClick={() => {
              onChange({ ...DEFAULT_FILTERS, keyword: filters.keyword, query: filters.query, cuisines: filters.cuisines })
              onRadius(1000)
            }}
          >
            초기화
          </button>
        </div>

        <section>
          <h4>금액대 <small>1인 기준 · 업종으로 추정</small></h4>
          <div className="price-grid">
            {([1, 2, 3] as PriceTier[]).map((t) => {
              const on = filters.prices.has(t)
              return (
                <button
                  key={t}
                  className={`price-opt${on ? ' on' : ''}`}
                  aria-pressed={on}
                  onClick={() => {
                    const next = new Set(filters.prices)
                    if (on) next.delete(t)
                    else next.add(t)
                    onChange({ ...filters, prices: next })
                  }}
                >
                  <b>{PRICE_LABEL[t]}</b>
                  <span>{PRICE_RANGE[t].replace('1인 ', '')}</span>
                </button>
              )
            })}
          </div>
        </section>

        <section>
          <h4>걸어서</h4>
          <Segment
            value={filters.maxWalk}
            onChange={(v) => onChange({ ...filters, maxWalk: v })}
            options={[
              { value: null, label: '전체' },
              { value: 5, label: '5분' },
              { value: 10, label: '10분' },
              { value: 15, label: '15분' },
              { value: 30, label: '30분' },
            ]}
          />
        </section>

        <section>
          <h4>검색 반경</h4>
          <Segment
            value={radius}
            onChange={onRadius}
            options={[
              { value: 500, label: '500m' },
              { value: 1000, label: '1km' },
              { value: 2000, label: '2km' },
              { value: 3000, label: '3km' },
            ]}
          />
        </section>

        <section>
          <h4>정렬</h4>
          <Segment<SortKey>
            value={filters.sort}
            onChange={(v) => onChange({ ...filters, sort: v })}
            options={[
              { value: 'distance', label: '가까운순' },
              { value: 'price', label: '저렴한순' },
            ]}
          />
        </section>

        <button className="primary-btn" onClick={onClose}>
          {resultCount}곳 보기
        </button>
      </div>
    </div>
  )
}
