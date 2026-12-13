import { describe, expect, it } from 'vitest'
import { DEFAULT_POS } from '../lib/geo'
import { applyFilters, DEFAULT_FILTERS, enrich } from '../lib/places'
import { mockPlacesAround } from './mockPlaces'
import { KEYWORD_BY_ID, tagsFor } from './keywords'

const places = enrich(mockPlacesAround(DEFAULT_POS), DEFAULT_POS, {})
const byName = (n: string) => places.find((p) => p.name === n)!
const names = (kw: string) => applyFilters(places, { ...DEFAULT_FILTERS, keyword: kw }).map((p) => p.name)

describe('상황 키워드', () => {
  it('업종으로 상황을 추정한다', () => {
    expect(names('solo')).toEqual(expect.arrayContaining(['골목 김밥천국집', '할매 순대국밥', '라멘 이치', '칼국수 명동집']))
    expect(names('solo')).not.toContain('한우 명가')
    expect(names('solo')).not.toContain('소금빵 베이커리') // '베이커리'의 '커리'에 걸리지 않게
    expect(names('date')).toEqual(expect.arrayContaining(['오마카세 겐', '파스타 공방', '브런치 테라스', '루프탑 와인바']))
    expect(names('group')).toEqual(expect.arrayContaining(['삼겹살 연구소', '한우 명가', '동네 포차']))
    expect(names('hangover')).toEqual(expect.arrayContaining(['할매 순대국밥', '칼국수 명동집']))
    expect(names('drink')).toEqual(expect.arrayContaining(['동네 포차', '루프탑 와인바']))
    expect(names('cafe')).toEqual(expect.arrayContaining(['모퉁이 커피', '소금빵 베이커리']))
    expect(names('family')).not.toContain('동네 포차')
  })

  it('가성비는 ₩ 금액대, 5분 거리는 도보 시간 기준', () => {
    expect(names('cheap').every((n) => byName(n).price === 1)).toBe(true)
    expect(names('cheap')).not.toContain('모퉁이 커피')
    expect(names('near').every((n) => byName(n).walkMin <= 5)).toBe(true)
  })

  it('카드 태그에는 거리 키워드를 넣지 않는다', () => {
    expect(tagsFor(byName('골목 김밥천국집')).map((t) => t.id)).toEqual(['cheap', 'solo'])
    expect(tagsFor(byName('모퉁이 커피')).some((t) => t.id === 'near')).toBe(false)
    expect(KEYWORD_BY_ID.near.tag).toBe(false)
  })

  it('검색어는 이름·메뉴·종류에서 찾고 키워드와 함께 걸린다', () => {
    const r = applyFilters(places, { ...DEFAULT_FILTERS, query: '국밥' }).map((p) => p.name)
    expect(r).toEqual(['할매 순대국밥'])
    expect(applyFilters(places, { ...DEFAULT_FILTERS, query: '일식' }).length).toBeGreaterThanOrEqual(3)
    expect(applyFilters(places, { ...DEFAULT_FILTERS, query: '스시', keyword: 'drink' })).toEqual([])
  })
})
