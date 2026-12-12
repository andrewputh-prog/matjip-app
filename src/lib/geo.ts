import { useEffect, useState } from 'react'
import type { LatLng } from '../types'

/** 위치 권한이 없을 때 쓰는 기본 위치 (강남역) */
export const DEFAULT_POS: LatLng = { lat: 37.4979, lng: 127.0276 }

export function haversine(a: LatLng, b: LatLng): number {
  const R = 6371000
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/**
 * 직선거리로 이동 시간을 추정한다.
 * - 도보: 실제 길은 직선보다 약 1.3배 길고, 보행 속도는 분당 약 67m(시속 4km)
 * - 차량: 도로 굴곡 1.4배, 도심 평균 시속 20km + 출발/주차 3분
 */
export function estimateTimes(distanceM: number): { walkMin: number; carMin: number } {
  const walkMin = Math.max(1, Math.round((distanceM * 1.3) / 67))
  const carMin = Math.max(1, Math.round((distanceM * 1.4) / 333 + 3))
  return { walkMin, carMin }
}

export function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`
}

export type GeoStatus = 'locating' | 'ok' | 'denied' | 'unavailable'

export function useGeolocation(): { pos: LatLng | null; status: GeoStatus } {
  const [pos, setPos] = useState<LatLng | null>(null)
  const [status, setStatus] = useState<GeoStatus>('locating')

  useEffect(() => {
    if (!('geolocation' in navigator)) {
      setStatus('unavailable')
      setPos(DEFAULT_POS)
      return
    }
    const id = navigator.geolocation.watchPosition(
      (p) => {
        setStatus('ok')
        setPos((prev) => {
          const next = { lat: p.coords.latitude, lng: p.coords.longitude }
          // 10m 미만으로 흔들리는 건 무시해서 불필요한 재계산을 줄인다
          return prev && haversine(prev, next) < 10 ? prev : next
        })
      },
      (err) => {
        setStatus(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable')
        setPos((prev) => prev ?? DEFAULT_POS)
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
    )
    return () => navigator.geolocation.clearWatch(id)
  }, [])

  return { pos, status }
}
