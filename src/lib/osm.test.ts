import { describe, expect, it } from 'vitest'
import { classifyCuisine, estimatePrice } from './classify'
import { buildQuery, osmToPlace, type OsmElement } from './osm'

const el = (tags: Record<string, string>, extra: Partial<OsmElement> = {}): OsmElement => ({
  type: 'node', id: 1, lat: 37.5, lon: 127.0, tags, ...extra,
})

function kind(tags: Record<string, string>) {
  const p = osmToPlace(el(tags))!
  const { cuisine } = classifyCuisine(p)
  return { cuisine, price: estimatePrice(p.categoryPath, cuisine), path: p.categoryPath }
}

describe('osmToPlace', () => {
  it('cuisine 태그로 종류를 나눈다', () => {
    expect(kind({ amenity: 'restaurant', name: 'A', cuisine: 'korean' }).cuisine).toBe('한식')
    expect(kind({ amenity: 'restaurant', name: 'A', cuisine: 'sushi;japanese' })).toMatchObject({ cuisine: '일식', path: '음식점 > 일식 > 초밥' })
    expect(kind({ amenity: 'restaurant', name: 'A', cuisine: 'steak_house' })).toMatchObject({ cuisine: '양식', price: 3 })
    expect(kind({ amenity: 'restaurant', name: 'A', cuisine: 'chinese' }).cuisine).toBe('중식')
    expect(kind({ amenity: 'restaurant', name: 'A', cuisine: 'vietnamese' }).cuisine).toBe('아시안')
    expect(kind({ amenity: 'fast_food', name: 'A', cuisine: 'burger' })).toMatchObject({ cuisine: '치킨·버거', price: 1 })
    expect(kind({ amenity: 'fast_food', name: 'A', cuisine: 'chicken' }).cuisine).toBe('치킨·버거')
    expect(kind({ amenity: 'cafe', name: 'A' })).toMatchObject({ cuisine: '카페', price: 1 })
    expect(kind({ amenity: 'pub', name: 'A' }).cuisine).toBe('술집')
  })

  it('cuisine 태그가 없으면 이름으로 추측한다', () => {
    expect(kind({ amenity: 'restaurant', name: '명동 칼국수' })).toMatchObject({ cuisine: '한식', price: 1 })
    expect(kind({ amenity: 'restaurant', name: '홍콩반점' }).cuisine).toBe('중식')
    expect(kind({ amenity: 'restaurant', name: '엽기떡볶이' }).cuisine).toBe('분식')
    expect(kind({ amenity: 'restaurant', name: 'The Place' }).cuisine).toBe('기타')
  })

  it('한국어 이름·주소·링크를 만들고 이름 없는 곳은 뺀다', () => {
    const p = osmToPlace(el(
      { amenity: 'restaurant', name: 'Sushi Ha', 'name:ko': '스시 하', phone: '02-123-4567', 'addr:street': '테헤란로', 'addr:housenumber': '1' },
      { type: 'way', id: 9, lat: undefined, lon: undefined, center: { lat: 37.1, lon: 127.1 } },
    ))!
    expect(p).toMatchObject({
      id: 'osm-way-9', name: '스시 하', lat: 37.1, lng: 127.1, phone: '02-123-4567',
      address: '테헤란로 1', url: 'https://www.openstreetmap.org/way/9',
    })
    expect(osmToPlace(el({ amenity: 'restaurant' }))).toBeNull()
  })

  it('반경은 3km로 제한한다', () => {
    expect(buildQuery({ lat: 37.5, lng: 127 }, 9000)).toContain('around:3000,37.5,127')
  })
})
