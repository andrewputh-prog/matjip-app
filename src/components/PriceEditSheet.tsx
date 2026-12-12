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
        <h3>{place.name}</h3>
        <p className="muted">
          카카오 지도에는 가격 정보가 없어 업종으로 추정한 값이에요. 실제와 다르면 고쳐 주세요. 이 기기에
          저장돼요.
        </p>
        <div className="sheet-options">
          {([1, 2, 3] as PriceTier[]).map((t) => (
            <button key={t} className={`opt${place.price === t ? ' opt--on' : ''}`} onClick={() => onPick(t)}>
              <b>{PRICE_LABEL[t]}</b>
              <span>{PRICE_RANGE[t]}</span>
            </button>
          ))}
        </div>
        {place.priceEdited && (
          <button className="link" onClick={() => onPick(null)}>
            추정값({PRICE_LABEL[place.estimatedPrice]})으로 되돌리기
          </button>
        )}
      </div>
    </div>
  )
}
