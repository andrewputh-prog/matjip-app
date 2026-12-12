export type Cuisine =
  | '한식' | '일식' | '양식' | '중식' | '분식' | '아시안'
  | '치킨·버거' | '카페' | '술집' | '기타'

export const CUISINES: Cuisine[] = [
  '한식', '일식', '양식', '중식', '분식', '아시안', '치킨·버거', '카페', '술집', '기타',
]

export const CUISINE_EMOJI: Record<Cuisine, string> = {
  한식: '🍚', 일식: '🍣', 양식: '🍝', 중식: '🥟', 분식: '🍢',
  아시안: '🍜', '치킨·버거': '🍗', 카페: '☕', 술집: '🍺', 기타: '🍽️',
}

/** 1 = ₩, 2 = ₩₩, 3 = ₩₩₩ */
export type PriceTier = 1 | 2 | 3

export const PRICE_LABEL: Record<PriceTier, string> = {
  1: '₩', 2: '₩₩', 3: '₩₩₩',
}
export const PRICE_RANGE: Record<PriceTier, string> = {
  1: '1인 1.5만원 이하', 2: '1인 1.5~4만원', 3: '1인 4만원 이상',
}

export interface LatLng { lat: number; lng: number }

/** 카카오 응답(또는 샘플 데이터)에서 정규화한 가게 정보 */
export interface RawPlace {
  id: string
  name: string
  categoryPath: string // 예: "음식점 > 일식 > 초밥,롤"
  groupCode: string // FD6(음식점) | CE7(카페)
  lat: number
  lng: number
  phone: string
  address: string
  url: string
}

export interface Place extends RawPlace {
  cuisine: Cuisine
  sub: string // 세부 분류 (가장 마지막 단계)
  estimatedPrice: PriceTier
  price: PriceTier // 사용자 수정값이 있으면 그 값
  priceEdited: boolean
  distance: number // 내 위치로부터 직선거리(m)
  walkMin: number
  carMin: number
}
