import { PRICE_LABEL, PRICE_RANGE, type Place, type PriceTier } from '../types'

interface Props {
  place: Place
  onPick: (tier: PriceTier | null) => void
  onClose: () => void
}

export function PriceEditSheet({ place, onPick, onClose }: Props) {
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="금액대 수정">
        <div className="sheet-handle" />
        <div className="sheet-head">
          <h3>{place.name}</h3>
        </div>
        <p className="muted">
          지도 데이터에는 가격 정보가 없어 업종으로 추정했어요. 실제와 다르면 고쳐 주세요. 이 기기에만 저장돼요.
        </p>
        <div className="price-grid">
          {([1, 2, 3] as PriceTier[]).map((t) => (
            <button key={t} className={`price-opt${place.price === t ? ' on' : ''}`} onClick={() => onPick(t)}>
              <b>{PRICE_LABEL[t]}</b>
              <span>{PRICE_RANGE[t].replace('1인 ', '')}</span>
            </button>
          ))}
        </div>
        {place.priceEdited && (
          <button className="text-btn" onClick={() => onPick(null)}>
            추정값({PRICE_LABEL[place.estimatedPrice]})으로 되돌리기
          </button>
        )}
      </div>
    </div>
  )
}
