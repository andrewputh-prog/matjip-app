import type { LatLng, RawPlace } from '../types'

/**
 * OpenStreetMap 데이터(Overpass API)로 근처 음식점을 찾는다. 키·가입 불필요.
 * 결과는 카카오와 같은 모양의 categoryPath("음식점 > 일식 > 초밥")로 바꿔서
 * 기존 분류·금액 추정 로직(classify.ts)을 그대로 쓴다.
 */

const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
]

/** OSM cuisine 태그 → [카카오식 2단계 분류, 세부 분류(한국어)] */
const CUISINE_TABLE: Record<string, [string, string]> = {
  korean: ['한식', '한식'],
  korean_bbq: ['한식', '고기'],
  barbecue: ['한식', '고기'],
  bbq: ['한식', '고기'],
  galbi: ['한식', '갈비'],
  samgyeopsal: ['한식', '삼겹살'],
  gukbap: ['한식', '국밥'],
  soup: ['한식', '국밥'],
  noodle: ['한식', '국수'],
  seafood: ['한식', '해산물'],
  fish: ['한식', '해산물'],
  kimbap: ['분식', '김밥'],
  gimbap: ['분식', '김밥'],
  tteokbokki: ['분식', '떡볶이'],
  bunsik: ['분식', '분식'],
  japanese: ['일식', '일식'],
  sushi: ['일식', '초밥'],
  ramen: ['일식', '일본식라면'],
  udon: ['일식', '우동'],
  tonkatsu: ['일식', '돈까스'],
  sashimi: ['일식', '회'],
  omakase: ['일식', '오마카세'],
  italian: ['양식', '이탈리안'],
  pasta: ['양식', '파스타'],
  pizza: ['양식', '피자'],
  french: ['양식', '프렌치'],
  steak_house: ['양식', '스테이크'],
  steak: ['양식', '스테이크'],
  american: ['양식', '아메리칸'],
  mexican: ['양식', '멕시칸'],
  spanish: ['양식', '스페인음식'],
  western: ['양식', '양식'],
  brunch: ['양식', '브런치'],
  chinese: ['중식', '중국요리'],
  dumpling: ['중식', '만두'],
  dim_sum: ['중식', '딤섬'],
  vietnamese: ['아시아음식', '베트남음식'],
  thai: ['아시아음식', '태국음식'],
  indian: ['아시아음식', '인도음식'],
  nepalese: ['아시아음식', '인도음식'],
  indonesian: ['아시아음식', '동남아음식'],
  asian: ['아시아음식', '아시아음식'],
  burger: ['패스트푸드', '햄버거'],
  sandwich: ['패스트푸드', '샌드위치'],
  chicken: ['치킨', '치킨'],
  fried_chicken: ['치킨', '치킨'],
  coffee_shop: ['카페', '커피전문점'],
  bakery: ['간식', '제과,베이커리'],
  dessert: ['간식', '디저트'],
  ice_cream: ['간식', '아이스크림'],
  donut: ['간식', '도넛'],
}

/** cuisine 태그가 없을 때 이름으로 추측 */
const NAME_HINTS: [RegExp, [string]][] = [
  [/김밥|떡볶이|분식/, ['분식']],
  [/치킨/, ['치킨']],
  [/버거/, ['패스트푸드']],
  [/스시|초밥|라멘|돈까스|돈카츠|우동|이자카야|오마카세/, ['일식']],
  [/파스타|피자|스테이크|비스트로|브런치/, ['양식']],
  [/짜장|짬뽕|반점|중화|마라|훠궈|딤섬/, ['중식']],
  [/쌀국수|타이|커리|카레/, ['아시아음식']],
  [/국밥|해장국|찌개|갈비|삼겹|곱창|냉면|칼국수|한식|백반|순대|감자탕|설렁탕/, ['한식']],
  [/베이커리|제과|빵/, ['간식']],
]

export interface OsmElement {
  type: 'node' | 'way' | 'relation'
  id: number
  lat?: number
  lon?: number
  center?: { lat: number; lon: number }
  tags?: Record<string, string>
}

export function osmToPlace(el: OsmElement): RawPlace | null {
  const t = el.tags ?? {}
  const name = t['name:ko'] || t.name
  const lat = el.lat ?? el.center?.lat
  const lng = el.lon ?? el.center?.lon
  if (!name || lat === undefined || lng === undefined) return null

  const amenity = t.amenity
  const cuisines = (t.cuisine ?? '').toLowerCase().split(/[;,]/).map((s) => s.trim()).filter(Boolean)
  let pair: [string, string] | undefined = cuisines.map((c) => CUISINE_TABLE[c]).find(Boolean)
  if (!pair) {
    // 이름에서 찾은 단어(예: 칼국수)를 세부 분류로 써서 금액 추정에도 반영
    for (const [re, [level2]] of NAME_HINTS) {
      const m = name.match(re)
      if (m) {
        pair = [level2, m[0]]
        break
      }
    }
  }

  let categoryPath: string
  let groupCode = 'FD6'
  if (amenity === 'cafe' && (!pair || pair[0] === '카페' || pair[0] === '간식')) {
    groupCode = 'CE7'
    categoryPath = `카페 > ${pair?.[1] ?? '커피전문점'}`
  } else if (amenity === 'bar' || amenity === 'pub') {
    categoryPath = `음식점 > 술집 > ${amenity === 'pub' ? '호프,요리주점' : '바'}`
  } else if (pair) {
    categoryPath = pair[0] === pair[1] ? `음식점 > ${pair[0]}` : `음식점 > ${pair[0]} > ${pair[1]}`
  } else if (amenity === 'fast_food') {
    categoryPath = '음식점 > 패스트푸드'
  } else if (amenity === 'food_court') {
    categoryPath = '음식점 > 푸드코트'
  } else {
    categoryPath = '음식점 > 음식점'
  }

  const address =
    [t['addr:city'], t['addr:district'], t['addr:street'], t['addr:housenumber']].filter(Boolean).join(' ') ||
    t['addr:full'] ||
    ''

  return {
    id: `osm-${el.type}-${el.id}`,
    name,
    categoryPath,
    groupCode,
    lat,
    lng,
    phone: t.phone || t['contact:phone'] || '',
    address,
    url: `https://www.openstreetmap.org/${el.type}/${el.id}`,
  }
}

export function buildQuery(center: LatLng, radius: number): string {
  const r = Math.min(Math.round(radius), 3000)
  return `[out:json][timeout:15];nwr(around:${r},${center.lat},${center.lng})[amenity~"^(restaurant|fast_food|cafe|bar|pub|food_court)$"][name];out center tags 300;`
}

export async function searchNearbyOSM(center: LatLng, radius: number): Promise<RawPlace[]> {
  const body = new URLSearchParams({ data: buildQuery(center, radius) })
  let lastError: unknown
  for (const url of ENDPOINTS) {
    try {
      const ctrl = new AbortController()
      const timer = setTimeout(() => ctrl.abort(), 20000)
      const res = await fetch(url, { method: 'POST', body, signal: ctrl.signal })
      clearTimeout(timer)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const json = (await res.json()) as { elements: OsmElement[] }
      return json.elements.map(osmToPlace).filter((p): p is RawPlace => p !== null)
    } catch (e) {
      lastError = e
    }
  }
  throw new Error(`가게 정보를 불러오지 못했어요 (${String(lastError)})`)
}
