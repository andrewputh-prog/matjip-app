import type { Place } from '../types'

/**
 * 사람들이 맛집을 찾을 때 많이 쓰는 "상황" 키워드.
 * 지도 API에는 이런 정보가 없어서 업종·메뉴·금액대·거리로 추정한다.
 */
export interface Keyword {
  id: string
  label: string
  emoji: string
  hint: string
  match: (p: Place) => boolean
  /** 카드에 #태그로 보여줄지 (거리처럼 상황에 따라 바뀌는 건 제외) */
  tag: boolean
}

const has = (p: Place, re: RegExp) => re.test(p.categoryPath) || re.test(p.name)

export const KEYWORDS: Keyword[] = [
  {
    id: 'near', label: '5분 거리', emoji: '🚶', hint: '도보 5분 이내', tag: false,
    match: (p) => p.walkMin <= 5,
  },
  {
    id: 'cheap', label: '가성비', emoji: '💰', hint: '1인 1.5만원 이하', tag: true,
    match: (p) => p.price === 1 && p.cuisine !== '카페',
  },
  {
    id: 'solo', label: '혼밥', emoji: '🍜', hint: '혼자 먹기 편한 곳', tag: true,
    match: (p) =>
      p.cuisine === '분식' || p.cuisine === '치킨·버거' && /햄버거|샌드위치|패스트푸드/.test(p.categoryPath) ||
      has(p, /국밥|해장국|라멘|일본식라면|국수|칼국수|우동|덮밥|김밥|돈까스|돈카츠|쌀국수|백반|도시락|카레|인도음식|순대/),
  },
  {
    id: 'date', label: '데이트', emoji: '💕', hint: '분위기 있는 곳', tag: true,
    match: (p) =>
      p.cuisine === '양식' ||
      has(p, /오마카세|스시|초밥|와인|브런치|디저트|프렌치|이탈리안|비스트로|파인다이닝|루프탑/),
  },
  {
    id: 'group', label: '회식·모임', emoji: '🍻', hint: '여럿이 가기 좋은 곳', tag: true,
    match: (p) => has(p, /고기|삼겹|갈비|곱창|막창|육류|횟집|해물|해산물|중국요리|샤브|뷔페|족발|보쌈|닭갈비|호프|요리주점|이자카야|포장마차|포차/),
  },
  {
    id: 'family', label: '가족외식', emoji: '👨‍👩‍👧', hint: '아이·부모님과 함께', tag: true,
    match: (p) =>
      p.cuisine !== '술집' &&
      has(p, /한정식|갈비|뷔페|중국요리|딤섬|샤브|오리|백숙|해물|한식$|한식 >|패밀리|돈까스|피자/),
  },
  {
    id: 'hangover', label: '해장', emoji: '🥣', hint: '국물 있는 곳', tag: true,
    match: (p) => has(p, /해장국|국밥|순대|감자탕|설렁탕|곰탕|짬뽕|칼국수|콩나물|북엇국|북어|쌀국수|라멘|일본식라면/),
  },
  {
    id: 'drink', label: '술 한잔', emoji: '🍶', hint: '술집·이자카야·바', tag: true,
    match: (p) => p.cuisine === '술집' || has(p, /이자카야|포차|포장마차|호프|와인바|요리주점/),
  },
  {
    id: 'cafe', label: '카페·디저트', emoji: '🍰', hint: '커피·빵·디저트', tag: true,
    match: (p) => p.cuisine === '카페',
  },
]

export const KEYWORD_BY_ID = Object.fromEntries(KEYWORDS.map((k) => [k.id, k]))

/** 카드에 보여줄 상황 태그 (최대 n개) */
export function tagsFor(p: Place, n = 3): Keyword[] {
  return KEYWORDS.filter((k) => k.tag && k.match(p)).slice(0, n)
}
