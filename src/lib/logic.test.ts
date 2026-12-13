import { describe, expect, it } from 'vitest'
import { mockPlacesAround } from '../data/mockPlaces'
import { classifyCuisine, estimatePrice } from './classify'
import { DEFAULT_POS, estimateTimes, haversine } from './geo'
import { applyFilters, enrich } from './places'

describe('classifyCuisine', () => {
  it('카카오 카테고리 2단계로 종류를 나눈다', () => {
    expect(classifyCuisine({ categoryPath: '음식점 > 일식 > 초밥,롤', groupCode: 'FD6' })).toEqual({ cuisine: '일식', sub: '초밥,롤' })
    expect(classifyCuisine({ categoryPath: '음식점 > 한식 > 육류,고기', groupCode: 'FD6' }).cuisine).toBe('한식')
    expect(classifyCuisine({ categoryPath: '음식점 > 아시아음식 > 베트남음식', groupCode: 'FD6' }).cuisine).toBe('아시안')
    expect(classifyCuisine({ categoryPath: '음식점 > 치킨', groupCode: 'FD6' }).cuisine).toBe('치킨·버거')
    expect(classifyCuisine({ categoryPath: '카페 > 커피전문점', groupCode: 'CE7' }).cuisine).toBe('카페')
    expect(classifyCuisine({ categoryPath: '음식점 > 뷔페', groupCode: 'FD6' }).cuisine).toBe('기타')
  })
})

describe('estimatePrice', () => {
  it('키워드로 금액대를 추정한다', () => {
    expect(estimatePrice('음식점 > 분식 > 김밥', '분식')).toBe(1)
    expect(estimatePrice('음식점 > 일식 > 일식집 > 오마카세', '일식')).toBe(3)
    expect(estimatePrice('음식점 > 한식 > 육류,고기 > 소고기', '한식')).toBe(3)
    expect(estimatePrice('음식점 > 한식 > 해장국', '한식')).toBe(1)
    expect(estimatePrice('음식점 > 양식 > 이탈리안', '양식')).toBe(2)
  })
})

describe('geo', () => {
  it('거리와 시간을 추정한다', () => {
    const d = haversine(DEFAULT_POS, { lat: DEFAULT_POS.lat + 0.009, lng: DEFAULT_POS.lng })
    expect(d).toBeGreaterThan(990)
    expect(d).toBeLessThan(1010)
    expect(estimateTimes(1000)).toEqual({ walkMin: 19, carMin: 7 })
    expect(estimateTimes(10).walkMin).toBe(1)
  })
})

describe('filters', () => {
  const places = enrich(mockPlacesAround(DEFAULT_POS), DEFAULT_POS, { s1: 3 })
  it('사용자 금액 수정을 반영한다', () => {
    const s1 = places.find((p) => p.id === 's1')!
    expect(s1.price).toBe(3)
    expect(s1.estimatedPrice).toBe(1)
    expect(s1.priceEdited).toBe(true)
  })
  it('종류·금액·도보시간으로 거르고 정렬한다', () => {
    const r = applyFilters(places, { keyword: null, query: '', cuisines: new Set(['일식']), prices: new Set([2]), maxWalk: 20, sort: 'distance' })
    expect(r.map((p) => p.name)).toEqual(['스시 하나'])
    const cheap = applyFilters(places, { keyword: null, query: '', cuisines: new Set(), prices: new Set(), maxWalk: null, sort: 'price' })
    expect(cheap[0].price).toBe(1)
    const near = applyFilters(places, { keyword: null, query: '', cuisines: new Set(), prices: new Set(), maxWalk: 5, sort: 'distance' })
    expect(near.every((p) => p.walkMin <= 5)).toBe(true)
    expect(near[0].distance).toBeLessThanOrEqual(near[near.length - 1].distance)
  })
})
