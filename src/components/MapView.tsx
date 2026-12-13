/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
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
    const ro = new ResizeObserver(() => map.relayout())
    ro.observe(divRef.current!)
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

const ZOOM_BY_RADIUS: Record<number, number> = { 500: 16, 1000: 15, 2000: 14, 3000: 13 }

function markerHtml(p: Place, selected: boolean): string {
  const name = selected ? `<b>${p.name.replace(/[<>&]/g, '')}</b>` : ''
  return `<div class="marker marker--abs${selected ? ' marker--selected' : ''}"><span>${CUISINE_EMOJI[p.cuisine]}</span>${name}</div>`
}

/** OpenStreetMap 지도 (Leaflet, 키 불필요) */
export function LeafletMap({ me, center, radius, places, selectedId, onSelect, onMoved }: Props) {
  const divRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  const fixedRef = useRef<{ me?: L.Marker; circle?: L.Circle }>({})
  const movedRef = useRef(onMoved)
  movedRef.current = onMoved

  useEffect(() => {
    const map = L.map(divRef.current!, { zoomControl: false, attributionControl: true }).setView(
      [center.lat, center.lng],
      ZOOM_BY_RADIUS[radius] ?? 15,
    )
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(map)
    map.attributionControl.setPrefix(false)
    map.on('dragend', () => {
      const c = map.getCenter()
      movedRef.current?.({ lat: c.lat, lng: c.lng })
    })
    layerRef.current = L.layerGroup().addTo(map)
    mapRef.current = map
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(divRef.current!)
    return () => {
      ro.disconnect()
      map.remove()
      mapRef.current = null
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const map = mapRef.current!
    fixedRef.current.circle?.remove()
    fixedRef.current.circle = L.circle([center.lat, center.lng], {
      radius, weight: 1, color: '#ff5a36', opacity: 0.6, fillColor: '#ff5a36', fillOpacity: 0.05, interactive: false,
    }).addTo(map)
    // 검색 반경 전체가 화면에 들어오도록
    map.fitBounds(fixedRef.current.circle.getBounds(), { padding: [8, 8] })
  }, [center, radius])

  useEffect(() => {
    fixedRef.current.me?.remove()
    fixedRef.current.me = L.marker([me.lat, me.lng], {
      icon: L.divIcon({ className: '', html: '<div class="me-dot me-dot--abs"></div>', iconSize: [0, 0] }),
      interactive: false,
      zIndexOffset: 500,
    }).addTo(mapRef.current!)
  }, [me])

  useEffect(() => {
    const layer = layerRef.current!
    layer.clearLayers()
    for (const p of places) {
      const selected = p.id === selectedId
      L.marker([p.lat, p.lng], {
        icon: L.divIcon({ className: '', html: markerHtml(p, selected), iconSize: [0, 0] }),
        zIndexOffset: selected ? 1000 : 0,
        title: p.name,
      })
        .on('click', () => onSelect(p.id))
        .addTo(layer)
    }
    const sel = places.find((p) => p.id === selectedId)
    if (sel) mapRef.current!.panTo([sel.lat, sel.lng])
  }, [places, selectedId, onSelect])

  return <div ref={divRef} className="map" />
}
