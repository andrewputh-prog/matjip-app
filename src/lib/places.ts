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
    const estimatedPrice = estimatePrice(r.categoryPath, cuisine)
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
  cuisines: Set<Cuisine> // 비어 있으면 전체
  prices: Set<PriceTier> // 비어 있으면 전체
  maxWalk: number | null // 도보 N분 이내 (null이면 제한 없음)
  sort: SortKey
}

export function applyFilters(places: Place[], f: Filters): Place[] {
  const list = places.filter(
    (p) =>
      (f.cuisines.size === 0 || f.cuisines.has(p.cuisine)) &&
      (f.prices.size === 0 || f.prices.has(p.price)) &&
      (f.maxWalk === null || p.walkMin <= f.maxWalk),
  )
  return list.sort((a, b) =>
    f.sort === 'price' ? a.price - b.price || a.distance - b.distance : a.distance - b.distance,
  )
}
