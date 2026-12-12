/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef } from 'react'
import { haversine } from '../lib/geo'
import { CUISINE_EMOJI, type LatLng, type Place } from '../types'

interface Props {
  me: LatLng
  center: LatLng
  radius: number
  places: Place[]
  selectedId: string | null
  onSelect: (id: string) => void
  onMoved?: (center: LatLng) => void
}

const LEVEL_BY_RADIUS: Record<number, number> = { 500: 4, 1000: 5, 2000: 6, 3000: 7 }

function markerEl(p: Place, selected: boolean, onClick: () => void): HTMLElement {
  const el = document.createElement('button')
  el.className = `marker${selected ? ' marker--selected' : ''}`
  el.title = p.name
  el.innerHTML = `<span>${CUISINE_EMOJI[p.cuisine]}</span>${selected ? `<b>${p.name}</b>` : ''}`
  el.addEventListener('click', (e) => {
    e.stopPropagation()
    onClick()
  })
  return el
}

/** 카카오 지도 */
export function KakaoMap({ me, center, radius, places, selectedId, onSelect, onMoved }: Props) {
  const divRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)
  const overlaysRef = useRef<any[]>([])
  const fixedRef = useRef<{ me?: any; circle?: any }>({})
  const movedRef = useRef(onMoved)
  movedRef.current = onMoved

  // 지도 생성 (최초 1회)
  useEffect(() => {
    const kakao = window.kakao
    const map = new kakao.maps.Map(divRef.current, {
      center: new kakao.maps.LatLng(center.lat, center.lng),
      level: LEVEL_BY_RADIUS[radius] ?? 5,
    })
    mapRef.current = map
    kakao.maps.event.addListener(map, 'dragend', () => {
      const c = map.getCenter()
      movedRef.current?.({ lat: c.getLat(), lng: c.getLng() })
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 검색 중심/반경이 바뀌면 이동 + 반경 원 표시
  useEffect(() => {
    const kakao = window.kakao
    const map = mapRef.current
    const pos = new kakao.maps.LatLng(center.lat, center.lng)
    map.setLevel(LEVEL_BY_RADIUS[radius] ?? 5)
    map.panTo(pos)
    fixedRef.current.circle?.setMap(null)
    fixedRef.current.circle = new kakao.maps.Circle({
      center: pos, radius, strokeWeight: 1, strokeColor: '#ff5a36',
      strokeOpacity: 0.6, fillColor: '#ff5a36', fillOpacity: 0.05, map,
    })
  }, [center, radius])

  // 내 위치
  useEffect(() => {
    const kakao = window.kakao
    fixedRef.current.me?.setMap(null)
    const el = document.createElement('div')
    el.className = 'me-dot'
    fixedRef.current.me = new kakao.maps.CustomOverlay({
      position: new kakao.maps.LatLng(me.lat, me.lng), content: el, zIndex: 5, map: mapRef.current,
    })
  }, [me])

  // 가게 마커
  useEffect(() => {
    const kakao = window.kakao
    overlaysRef.current.forEach((o) => o.setMap(null))
    overlaysRef.current = places.map(
      (p) =>
        new kakao.maps.CustomOverlay({
          position: new kakao.maps.LatLng(p.lat, p.lng),
          content: markerEl(p, p.id === selectedId, () => onSelect(p.id)),
          zIndex: p.id === selectedId ? 10 : 1,
          map: mapRef.current,
        }),
    )
    const sel = places.find((p) => p.id === selectedId)
    if (sel) mapRef.current.panTo(new kakao.maps.LatLng(sel.lat, sel.lng))
  }, [places, selectedId, onSelect])

  return <div ref={divRef} className="map" />
}

/** API 키가 없을 때 쓰는 간이 지도 (상대 위치만 표시) */
export function SampleMap({ me, center, radius, places, selectedId, onSelect }: Props) {
  const mPerLat = 111320
  const mPerLng = 111320 * Math.cos((center.lat * Math.PI) / 180)
  const toPct = (p: LatLng) => ({
    left: 50 + (((p.lng - center.lng) * mPerLng) / radius) * 45,
    top: 50 - (((p.lat - center.lat) * mPerLat) / radius) * 45,
  })
  const meP = toPct(me)
  return (
    <div className="map map--sample">
      <div className="sample-radius" />
      <span className="sample-badge">샘플 지도</span>
      {haversine(me, center) <= radius * 1.1 && (
        <div className="me-dot" style={{ left: `${meP.left}%`, top: `${meP.top}%`, position: 'absolute' }} />
      )}
      {places.map((p) => {
        const { left, top } = toPct(p)
        if (left < 0 || left > 100 || top < 0 || top > 100) return null
        const selected = p.id === selectedId
        return (
          <button
            key={p.id}
            className={`marker marker--abs${selected ? ' marker--selected' : ''}`}
            style={{ left: `${left}%`, top: `${top}%`, zIndex: selected ? 10 : 1 }}
            onClick={() => onSelect(p.id)}
            title={p.name}
          >
            <span>{CUISINE_EMOJI[p.cuisine]}</span>
            {selected && <b>{p.name}</b>}
          </button>
        )
      })}
    </div>
  )
}
