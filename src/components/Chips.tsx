import { KEYWORDS } from '../data/keywords'
import { CUISINES, CUISINE_EMOJI, type Cuisine } from '../types'

export function KeywordBar({
  value,
  counts,
  onChange,
}: {
  value: string | null
  counts: Record<string, number>
  onChange: (id: string | null) => void
}) {
  return (
    <div className="scroll-row keyword-row" role="group" aria-label="상황별 키워드">
      {KEYWORDS.map((k) => {
        const on = value === k.id
        return (
          <button
            key={k.id}
            className={`kw${on ? ' kw--on' : ''}`}
            onClick={() => onChange(on ? null : k.id)}
            aria-pressed={on}
            title={k.hint}
          >
            <span className="kw-emoji">{k.emoji}</span>
            <span className="kw-label">{k.label}</span>
            <span className="kw-count">{counts[k.id] ?? 0}</span>
          </button>
        )
      })}
    </div>
  )
}

export function CuisineBar({
  value,
  counts,
  onChange,
}: {
  value: Set<Cuisine>
  counts: Partial<Record<Cuisine, number>>
  onChange: (v: Set<Cuisine>) => void
}) {
  return (
    <div className="scroll-row" role="group" aria-label="음식 종류">
      <button className={`chip${value.size === 0 ? ' chip--on' : ''}`} onClick={() => onChange(new Set())}>
        전체
      </button>
      {CUISINES.filter((c) => counts[c]).map((c) => {
        const on = value.has(c)
        return (
          <button
            key={c}
            className={`chip${on ? ' chip--on' : ''}`}
            aria-pressed={on}
            onClick={() => {
              const next = new Set(value)
              if (on) next.delete(c)
              else next.add(c)
              onChange(next)
            }}
          >
            {CUISINE_EMOJI[c]} {c}
          </button>
        )
      })}
    </div>
  )
}
