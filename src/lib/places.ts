import { KEYWORD_BY_ID } from '../data/keywords'
import { classifyCuisine, estimatePrice } from './classify'
import { estimateTimes, haversine } from './geo'
import type { Cuisine, LatLng, Place, PriceTier, RawPlace } from '../types'

const OVERRIDE_KEY = 'matjip.priceOverrides'

export function loadOverrides(): Record<string, PriceTier> {
  try {
    return JSON.parse(localStorage.getItem(OVERRIDE_KEY) ?? '{}')
  } catch {
    return {}
  }
}

export function saveOverrides(o: Record<string, PriceTier>) {
  localStorage.setItem(OVERRIDE_KEY, JSON.stringify(o))
}

export function enrich(raw: RawPlace[], me: LatLng, overrides: Record<string, PriceTier>): Place[] {
  return raw.map((r) => {
    const { cuisine, sub } = classifyCuisine(r)
    // 가게 이름에 메뉴가 들어 있는 경우가 많아서(예: "○○국밥") 이름도 함께 본다
    const estimatedPrice = estimatePrice(`${r.categoryPath} ${r.name}`, cuisine)
    const distance = haversine(me, r)
    const o = overrides[r.id]
    return {
      ...r,
      cuisine,
      sub,
      estimatedPrice,
      price: o ?? estimatedPrice,
      priceEdited: o !== undefined,
      distance,
      ...estimateTimes(distance),
    }
  })
}

export type SortKey = 'distance' | 'price'

export interface Filters {
  keyword: string | null // 상황 키워드 id (KEYWORDS)
  query: string // 검색어 (가게 이름·메뉴·종류)
  cuisines: Set<Cuisine> // 비어 있으면 전체
  prices: Set<PriceTier> // 비어 있으면 전체
  maxWalk: number | null // 도보 N분 이내 (null이면 제한 없음)
  sort: SortKey
}

export const DEFAULT_FILTERS: Filters = {
  keyword: null,
  query: '',
  cuisines: new Set(),
  prices: new Set(),
  maxWalk: null,
  sort: 'distance',
}

function matchesQuery(p: Place, q: string): boolean {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return true
  const hay = `${p.name} ${p.categoryPath} ${p.cuisine}`.toLowerCase()
  return words.every((w) => hay.includes(w))
}

export function applyFilters(places: Place[], f: Filters): Place[] {
  const kw = f.keyword ? KEYWORD_BY_ID[f.keyword] : null
  const list = places.filter(
    (p) =>
      (!kw || kw.match(p)) &&
      matchesQuery(p, f.query) &&
      (f.cuisines.size === 0 || f.cuisines.has(p.cuisine)) &&
      (f.prices.size === 0 || f.prices.has(p.price)) &&
      (f.maxWalk === null || p.walkMin <= f.maxWalk),
  )
  return list.sort((a, b) =>
    f.sort === 'price' ? a.price - b.price || a.distance - b.distance : a.distance - b.distance,
  )
}

/** 필터 시트 안의 조건(금액·도보시간·정렬 기본값 제외) 개수 */
export function sheetFilterCount(f: Filters, radius: number): number {
  return (f.prices.size > 0 ? 1 : 0) + (f.maxWalk !== null ? 1 : 0) + (f.sort !== 'distance' ? 1 : 0) + (radius !== 1000 ? 1 : 0)
}
