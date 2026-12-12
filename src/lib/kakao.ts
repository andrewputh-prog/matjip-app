/* eslint-disable @typescript-eslint/no-explicit-any */
import type { LatLng, RawPlace } from '../types'

declare global {
  interface Window {
    kakao: any
  }
}

export const KAKAO_KEY: string = import.meta.env.VITE_KAKAO_JS_KEY ?? ''

let loading: Promise<any> | null = null

/** Kakao Maps JS SDK(services 라이브러리 포함)를 한 번만 불러온다. */
export function loadKakao(): Promise<any> {
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    if (!KAKAO_KEY) return reject(new Error('VITE_KAKAO_JS_KEY가 설정되지 않았습니다.'))
    if (window.kakao?.maps?.services) return resolve(window.kakao)
    const s = document.createElement('script')
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KAKAO_KEY}&libraries=services&autoload=false`
    s.async = true
    s.onload = () => {
      if (!window.kakao?.maps) return reject(new Error('카카오 SDK 초기화 실패 (키/도메인 등록 확인)'))
      window.kakao.maps.load(() => resolve(window.kakao))
    }
    s.onerror = () => reject(new Error('카카오 SDK를 불러오지 못했습니다.'))
    document.head.appendChild(s)
  })
  loading.catch(() => {
    loading = null
  })
  return loading
}

function searchCategory(kakao: any, code: 'FD6' | 'CE7', center: LatLng, radius: number): Promise<RawPlace[]> {
  return new Promise((resolve, reject) => {
    const ps = new kakao.maps.services.Places()
    const out: RawPlace[] = []
    const cb = (data: any[], status: string, pagination: any) => {
      if (status === kakao.maps.services.Status.ZERO_RESULT) return resolve(out)
      if (status !== kakao.maps.services.Status.OK) return reject(new Error(`장소 검색 실패: ${status}`))
      for (const d of data) {
        out.push({
          id: d.id,
          name: d.place_name,
          categoryPath: d.category_name,
          groupCode: d.category_group_code || code,
          lat: Number(d.y),
          lng: Number(d.x),
          phone: d.phone,
          address: d.road_address_name || d.address_name,
          url: d.place_url,
        })
      }
      // 카카오는 페이지당 15개, 최대 3페이지(45개)까지 제공
      if (pagination?.hasNextPage) pagination.nextPage()
      else resolve(out)
    }
    ps.categorySearch(code, cb, {
      location: new kakao.maps.LatLng(center.lat, center.lng),
      radius: Math.min(radius, 20000),
      sort: kakao.maps.services.SortBy.DISTANCE,
    })
  })
}

/** 반경 내 음식점(FD6) + 카페(CE7)를 거리순으로 검색 */
export async function searchNearby(center: LatLng, radius: number): Promise<RawPlace[]> {
  const kakao = await loadKakao()
  const [food, cafe] = await Promise.all([
    searchCategory(kakao, 'FD6', center, radius),
    searchCategory(kakao, 'CE7', center, radius),
  ])
  const seen = new Set<string>()
  return [...food, ...cafe].filter((p) => (seen.has(p.id) ? false : (seen.add(p.id), true)))
}
