import { DEFAULT_TIER, PRICE_RULES } from '../data/priceRules'
import type { Cuisine, PriceTier, RawPlace } from '../types'

const CUISINE_MAP: [string, Cuisine][] = [
  ['한식', '한식'],
  ['일식', '일식'],
  ['양식', '양식'],
  ['중식', '중식'],
  ['분식', '분식'],
  ['아시아음식', '아시안'],
  ['패스트푸드', '치킨·버거'],
  ['치킨', '치킨·버거'],
  ['술집', '술집'],
  ['카페', '카페'],
  ['간식', '카페'],
]

/** "음식점 > 일식 > 초밥,롤" → { cuisine: '일식', sub: '초밥,롤' } */
export function classifyCuisine(p: Pick<RawPlace, 'categoryPath' | 'groupCode'>): {
  cuisine: Cuisine
  sub: string
} {
  const parts = p.categoryPath.split('>').map((s) => s.trim()).filter(Boolean)
  const sub = parts.length > 1 ? parts[parts.length - 1] : parts[0] ?? ''
  if (p.groupCode === 'CE7') return { cuisine: '카페', sub }
  const level2 = parts[1] ?? ''
  for (const [key, cuisine] of CUISINE_MAP) {
    if (level2.includes(key)) return { cuisine, sub }
  }
  return { cuisine: '기타', sub }
}

export function estimatePrice(categoryPath: string, cuisine: Cuisine): PriceTier {
  for (const rule of PRICE_RULES) {
    if (rule.keywords.some((k) => categoryPath.includes(k))) return rule.tier
  }
  return DEFAULT_TIER[cuisine]
}
