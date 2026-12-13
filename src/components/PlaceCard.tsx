import { forwardRef } from 'react'
import { formatDistance } from '../lib/geo'
import { CUISINE_EMOJI, PRICE_LABEL, type Place } from '../types'

interface Props {
  place: Place
  selected: boolean
  onSelect: () => void
  onEditPrice: () => void
}

export const PlaceCard = forwardRef<HTMLLIElement, Props>(function PlaceCard(
  { place: p, selected, onSelect, onEditPrice },
  ref,
) {
  const directions = `https://map.kakao.com/link/to/${encodeURIComponent(p.name)},${p.lat},${p.lng}`
  return (
    <li ref={ref} className={`card${selected ? ' card--selected' : ''}`} onClick={onSelect}>
      <div className="card-main">
        <div className="card-title">
          <span className="emoji">{CUISINE_EMOJI[p.cuisine]}</span>
          <strong>{p.name}</strong>
        </div>
        <div className="card-meta">
          {p.cuisine} · {p.sub} ·{' '}
          <button
            className="price-tag"
            onClick={(e) => {
              e.stopPropagation()
              onEditPrice()
            }}
            title="금액대 수정"
          >
            {PRICE_LABEL[p.price]}
            <small>{p.priceEdited ? ' ✓' : ' 추정'}</small>
          </button>
        </div>
        {selected && (
          <div className="card-actions">
            <a href={directions} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
              🧭 길찾기
            </a>
            {p.url && (
              <a href={p.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                {p.url.includes('openstreetmap.org') ? '🗺️ 지도정보' : 'ℹ️ 상세정보'}
              </a>
            )}
            {p.phone && (
              <a href={`tel:${p.phone}`} onClick={(e) => e.stopPropagation()}>
                📞 전화
              </a>
            )}
            <span className="addr">{p.address}</span>
          </div>
        )}
      </div>
      <div className="card-time">
        <div className="walk">
          🚶 <b>{p.walkMin}</b>분
        </div>
        <div className="sub">
          {formatDistance(p.distance)}
          {p.walkMin > 15 && <> · 🚗 {p.carMin}분</>}
        </div>
      </div>
    </li>
  )
})
