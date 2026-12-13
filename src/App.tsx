import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { FilterBar } from './components/FilterBar'
import { KakaoMap, LeafletMap } from './components/MapView'
import { PlaceCard } from './components/PlaceCard'
import { PriceEditSheet } from './components/PriceEditSheet'
import { mockPlacesAround } from './data/mockPlaces'
import { haversine, useGeolocation } from './lib/geo'
import { KAKAO_KEY, loadKakao, searchNearby } from './lib/kakao'
import { searchNearbyOSM } from './lib/osm'
import { applyFilters, enrich, loadOverrides, saveOverrides, type Filters } from './lib/places'
import type { Cuisine, LatLng, PriceTier, RawPlace } from './types'

type Mode = 'loading' | 'kakao' | 'osm'

export default function App() {
  const { pos: me, status: geoStatus } = useGeolocation()
  const [mode, setMode] = useState<Mode>(KAKAO_KEY ? 'loading' : 'osm')
  const [notice, setNotice] = useState<string | null>(null)
  const [center, setCenter] = useState<LatLng | null>(null)
  const [pendingCenter, setPendingCenter] = useState<LatLng | null>(null)
  const [radius, setRadius] = useState(1000)
  const [raw, setRaw] = useState<RawPlace[]>([])
  const [searching, setSearching] = useState(false)
  const [usingSample, setUsingSample] = useState(false)
  const [overrides, setOverrides] = useState(loadOverrides)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [filters, setFilters] = useState<Filters>({
    cuisines: new Set(),
    prices: new Set(),
    maxWalk: null,
    sort: 'distance',
  })
  const cardRefs = useRef(new Map<string, HTMLLIElement>())

  // 카카오 SDK 준비
  useEffect(() => {
    if (!KAKAO_KEY) return
    loadKakao()
      .then(() => setMode('kakao'))
      .catch((e: Error) => {
        setNotice(`${e.message} OpenStreetMap으로 보여드려요.`)
        setMode('osm')
      })
  }, [])

  // 처음 위치를 잡으면 그곳을 검색 중심으로
  useEffect(() => {
    if (me && !center) setCenter(me)
  }, [me, center])

  // 검색
  useEffect(() => {
    if (!center || mode === 'loading') return
    let cancelled = false
    setSearching(true)
    const search = mode === 'kakao' ? searchNearby : searchNearbyOSM
    search(center, radius)
      .then((r) => {
        if (cancelled) return
        setRaw(r)
        setUsingSample(false)
      })
      .catch((e: Error) => {
        if (cancelled) return
        // 실패하면 샘플 데이터라도 보여준다
        setNotice(`${e.message} 잠시 샘플 데이터를 보여드려요. ◎ 내 위치를 눌러 다시 시도할 수 있어요.`)
        setRaw(mockPlacesAround(center))
        setUsingSample(true)
      })
      .finally(() => !cancelled && setSearching(false))
    return () => {
      cancelled = true
    }
  }, [center, radius, mode])

  const places = useMemo(() => {
    if (!me || !center) return []
    // 검색 반경 밖(샘플 데이터 등)은 제외
    return enrich(raw, me, overrides).filter((p) => haversine(center, p) <= radius)
  }, [raw, me, center, radius, overrides])

  const counts = useMemo(() => {
    const c: Partial<Record<Cuisine, number>> = {}
    for (const p of places) c[p.cuisine] = (c[p.cuisine] ?? 0) + 1
    return c
  }, [places])

  const visible = useMemo(() => applyFilters(places, filters), [places, filters])

  const select = useCallback((id: string) => {
    setSelectedId((cur) => (cur === id ? null : id))
    cardRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [])

  const pickPrice = (tier: PriceTier | null) => {
    if (!editingId) return
    const next = { ...overrides }
    if (tier === null) delete next[editingId]
    else next[editingId] = tier
    setOverrides(next)
    saveOverrides(next)
    setEditingId(null)
  }

  const editing = places.find((p) => p.id === editingId)

  if (!me || !center || mode === 'loading') {
    return (
      <div className="splash">
        <div className="spinner" />
        <p>{!me ? '현재 위치를 찾는 중…' : '지도를 불러오는 중…'}</p>
      </div>
    )
  }

  const MapComp = mode === 'kakao' ? KakaoMap : LeafletMap

  return (
    <div className="app">
      <header className="top">
        <h1>🍽️ 근처 맛집</h1>
        <button
          className="locate"
          onClick={() => {
            setCenter({ ...me })
            setPendingCenter(null)
            setNotice(null)
          }}
          title="내 위치에서 다시 찾기"
        >
          ◎ 내 위치
        </button>
      </header>

      {(geoStatus === 'denied' || geoStatus === 'unavailable') && (
        <div className="banner">위치 권한이 없어 기본 위치(강남역) 기준으로 보여드려요.</div>
      )}
      {usingSample && !notice && <div className="banner">샘플 데이터(가상의 가게)를 보여주고 있어요.</div>}
      {notice && (
        <div className="banner banner--warn" onClick={() => setNotice(null)}>
          {notice}
        </div>
      )}

      <div className="map-wrap">
        <MapComp
          me={me}
          center={center}
          radius={radius}
          places={visible}
          selectedId={selectedId}
          onSelect={select}
          onMoved={(c) => setPendingCenter(haversine(c, center) > radius * 0.3 ? c : null)}
        />
        {pendingCenter && (
          <button
            className="research"
            onClick={() => {
              setCenter(pendingCenter)
              setPendingCenter(null)
            }}
          >
            ↻ 이 지역에서 다시 찾기
          </button>
        )}
      </div>

      <FilterBar filters={filters} onChange={setFilters} radius={radius} onRadius={setRadius} counts={counts} />

      <div className="list-head">
        {searching ? '찾는 중…' : `${visible.length}곳`}
        {visible.length !== places.length && <span className="muted"> / 전체 {places.length}곳</span>}
      </div>
      <ul className="list">
        {visible.map((p) => (
          <PlaceCard
            key={p.id}
            ref={(el) => {
              if (el) cardRefs.current.set(p.id, el)
              else cardRefs.current.delete(p.id)
            }}
            place={p}
            selected={p.id === selectedId}
            onSelect={() => select(p.id)}
            onEditPrice={() => setEditingId(p.id)}
          />
        ))}
        {!searching && visible.length === 0 && (
          <li className="empty">조건에 맞는 맛집이 없어요. 필터나 반경을 넓혀 보세요.</li>
        )}
      </ul>

      {editing && <PriceEditSheet place={editing} onPick={pickPrice} onClose={() => setEditingId(null)} />}
    </div>
  )
}
