import { forwardRef } from 'react'
import { tagsFor } from '../data/keywords'
import { formatDistance } from '../lib/geo'
import { CUISINE_EMOJI, PRICE_LABEL, type Cuisine, type Place } from '../types'

const TILE_HUE: Record<Cuisine, number> = {
  한식: 18, 일식: 350, 양식: 35, 중식: 0, 분식: 330, 아시안: 140,
  '치킨·버거': 40, 카페: 25, 술집: 210, 기타: 240,
}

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
  const tags = tagsFor(p)
  const stop = (e: React.MouseEvent) => e.stopPropagation()
  return (
    <li ref={ref} className={`card${selected ? ' card--selected' : ''}`} onClick={onSelect}>
      <div className="card-row">
        <div className="tile" style={{ '--h': TILE_HUE[p.cuisine] } as React.CSSProperties}>
          {CUISINE_EMOJI[p.cuisine]}
        </div>
        <div className="card-body">
          <strong className="card-name">{p.name}</strong>
          <div className="card-meta">
            <span>{p.cuisine}</span>
            {p.sub && p.sub !== p.cuisine && <span>{p.sub}</span>}
            <button
              className="price"
              onClick={(e) => {
                stop(e)
                onEditPrice()
              }}
              title={p.priceEdited ? '내가 고친 금액대' : '업종으로 추정한 금액대 · 눌러서 수정'}
            >
              {PRICE_LABEL[p.price]}
              {!p.priceEdited && <i>추정</i>}
            </button>
          </div>
          {tags.length > 0 && (
            <div className="tags">
              {tags.map((t) => (
                <span key={t.id}>#{t.label}</span>
              ))}
            </div>
          )}
        </div>
        <div className="eta">
          <div className="eta-walk">
            <b>{p.walkMin}</b>분
          </div>
          <div className="eta-sub">
            {formatDistance(p.distance)}
            {p.walkMin > 15 && <> · 🚗{p.carMin}분</>}
          </div>
        </div>
      </div>

      {selected && (
        <div className="card-more">
          {p.address && <p className="addr">{p.address}</p>}
          <div className="actions">
            <a className="act act--primary" href={directions} target="_blank" rel="noreferrer" onClick={stop}>
              길찾기
            </a>
            {p.url && (
              <a className="act" href={p.url} target="_blank" rel="noreferrer" onClick={stop}>
                {p.url.includes('openstreetmap.org') ? '지도 정보' : '상세 정보'}
              </a>
            )}
            {p.phone && (
              <a className="act" href={`tel:${p.phone}`} onClick={stop}>
                전화
              </a>
            )}
          </div>
        </div>
      )}
    </li>
  )
})
