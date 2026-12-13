import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CuisineBar, KeywordBar } from './components/Chips'
import { FilterSheet } from './components/FilterSheet'
import { KakaoMap, LeafletMap } from './components/MapView'
import { PlaceCard } from './components/PlaceCard'
import { PriceEditSheet } from './components/PriceEditSheet'
import { KEYWORDS, KEYWORD_BY_ID } from './data/keywords'
import { mockPlacesAround } from './data/mockPlaces'
import { haversine, useGeolocation } from './lib/geo'
import { KAKAO_KEY, loadKakao, searchNearby } from './lib/kakao'
import { searchNearbyOSM } from './lib/osm'
import {
  applyFilters,
  DEFAULT_FILTERS,
  enrich,
  loadOverrides,
  saveOverrides,
  sheetFilterCount,
  type Filters,
} from './lib/places'
import { PRICE_LABEL, type Cuisine, type LatLng, type PriceTier, type RawPlace } from './types'

type Mode = 'loading' | 'kakao' | 'osm'

const RADIUS_LABEL: Record<number, string> = { 500: '500m', 1000: '1km', 2000: '2km', 3000: '3km' }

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
  const [sheetOpen, setSheetOpen] = useState(false)
  const [mapTall, setMapTall] = useState(false)
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS)
  const cardRefs = useRef(new Map<string, HTMLLIElement>())

  // 카카오 SDK 준비 (키가 있을 때만)
  useEffect(() => {
    if (!KAKAO_KEY) return
    loadKakao()
      .then(() => setMode('kakao'))
      .catch((e: Error) => {
        setNotice(`${e.message} OpenStreetMap으로 보여드려요.`)
        setMode('osm')
      })
  }, [])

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
        setNotice(`${e.message} 잠시 샘플 데이터를 보여드려요.`)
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
    return enrich(raw, me, overrides).filter((p) => haversine(center, p) <= radius)
  }, [raw, me, center, radius, overrides])

  const cuisineCounts = useMemo(() => {
    const c: Partial<Record<Cuisine, number>> = {}
    for (const p of places) c[p.cuisine] = (c[p.cuisine] ?? 0) + 1
    return c
  }, [places])

  const keywordCounts = useMemo(
    () => Object.fromEntries(KEYWORDS.map((k) => [k.id, places.filter(k.match).length])),
    [places],
  )

  const visible = useMemo(() => applyFilters(places, filters), [places, filters])

  const select = useCallback((id: string) => {
    setSelectedId((cur) => (cur === id ? null : id))
    cardRefs.current.get(id)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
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

  const recenter = () => {
    if (!me) return
    setCenter({ ...me })
    setPendingCenter(null)
    setNotice(null)
  }

  // 적용 중인 조건을 한눈에 보여주고 바로 지울 수 있게
  const active: { key: string; label: string; clear: () => void }[] = []
  if (filters.query) active.push({ key: 'q', label: `“${filters.query}”`, clear: () => setFilters({ ...filters, query: '' }) })
  if (filters.keyword) {
    const k = KEYWORD_BY_ID[filters.keyword]
    active.push({ key: 'kw', label: `${k.emoji} ${k.label}`, clear: () => setFilters({ ...filters, keyword: null }) })
  }
  for (const c of filters.cuisines) {
    active.push({
      key: `c-${c}`,
      label: c,
      clear: () => {
        const next = new Set(filters.cuisines)
        next.delete(c)
        setFilters({ ...filters, cuisines: next })
      },
    })
  }
  if (filters.prices.size > 0) {
    active.push({
      key: 'price',
      label: [...filters.prices].sort().map((t) => PRICE_LABEL[t]).join('·'),
      clear: () => setFilters({ ...filters, prices: new Set() }),
    })
  }
  if (filters.maxWalk !== null) {
    active.push({ key: 'walk', label: `도보 ${filters.maxWalk}분 이내`, clear: () => setFilters({ ...filters, maxWalk: null }) })
  }

  const editing = places.find((p) => p.id === editingId)

  if (!me || !center || mode === 'loading') {
    return (
      <div className="splash">
        <div className="splash-logo">🍽️</div>
        <div className="spinner" />
        <p>{!me ? '현재 위치를 찾는 중…' : '지도를 불러오는 중…'}</p>
      </div>
    )
  }

  const MapComp = mode === 'kakao' ? KakaoMap : LeafletMap
  const locText =
    geoStatus === 'ok' ? '현재 위치 기준' : geoStatus === 'locating' ? '위치 확인 중' : '기본 위치(강남역) 기준'
  const sheetCount = sheetFilterCount(filters, radius)

  return (
    <div className="app">
      <header className="top">
        <div className="top-row">
          <div>
            <h1>내 주변 맛집</h1>
            <p className="loc">
              <span className={`dot${geoStatus === 'ok' ? ' dot--ok' : ''}`} />
              {locText} · 반경 {RADIUS_LABEL[radius] ?? `${radius}m`}
            </p>
          </div>
          <button className="icon-btn" onClick={recenter} aria-label="내 위치에서 다시 찾기" title="내 위치에서 다시 찾기">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="3.5" />
              <path d="M12 2v3M12 19v3M2 12h3M19 12h3" strokeLinecap="round" />
              <circle cx="12" cy="12" r="7.5" />
            </svg>
          </button>
        </div>

        <div className="search-row">
          <label className="search">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="메뉴·가게 이름 검색 (국밥, 파스타)"
              value={filters.query}
              onChange={(e) => setFilters({ ...filters, query: e.target.value })}
              enterKeyHint="search"
            />
            {filters.query && (
              <button className="clear" onClick={() => setFilters({ ...filters, query: '' })} aria-label="검색어 지우기">
                ×
              </button>
            )}
          </label>
          <button className={`filter-btn${sheetCount ? ' filter-btn--on' : ''}`} onClick={() => setSheetOpen(true)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
              <circle cx="16" cy="6" r="2" />
              <circle cx="10" cy="12" r="2" />
              <circle cx="18" cy="18" r="2" />
            </svg>
            필터{sheetCount > 0 && <span className="badge">{sheetCount}</span>}
          </button>
        </div>

        <KeywordBar value={filters.keyword} counts={keywordCounts} onChange={(keyword) => setFilters({ ...filters, keyword })} />
      </header>

      {notice && (
        <button className="banner banner--warn" onClick={() => setNotice(null)}>
          {notice} <u>닫기</u>
        </button>
      )}
      {usingSample && !notice && <div className="banner">샘플 데이터(가상의 가게)를 보여주고 있어요.</div>}

      <div className={`map-wrap${mapTall ? ' map-wrap--tall' : ''}`}>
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
        <button className="map-toggle" onClick={() => setMapTall(!mapTall)}>
          {mapTall ? '지도 줄이기' : '지도 크게'}
        </button>
      </div>

      <CuisineBar value={filters.cuisines} counts={cuisineCounts} onChange={(cuisines) => setFilters({ ...filters, cuisines })} />

      <div className="result-head">
        <div className="result-title">
          {searching && raw.length === 0 ? (
            '맛집 찾는 중…'
          ) : (
            <>
              <b>{visible.length}곳</b>
              <span className="muted">
                {' '}
                · {filters.sort === 'price' ? '저렴한순' : '가까운순'}
                {searching && ' · 새로 찾는 중…'}
              </span>
            </>
          )}
        </div>
        {active.length > 0 && (
          <div className="scroll-row active-row">
            {active.map((a) => (
              <button key={a.key} className="pill" onClick={a.clear} aria-label={`${a.label} 조건 지우기`}>
                {a.label} <span>×</span>
              </button>
            ))}
            {active.length > 1 && (
              <button
                className="text-btn"
                onClick={() => setFilters({ ...DEFAULT_FILTERS, sort: filters.sort })}
              >
                모두 지우기
              </button>
            )}
          </div>
        )}
      </div>

      <ul className="list">
        {searching && raw.length === 0
          ? Array.from({ length: 5 }, (_, i) => <li key={i} className="card skeleton" />)
          : visible.map((p) => (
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
          <li className="empty">
            <div className="empty-emoji">🔍</div>
            <p>
              {places.length === 0 ? '이 근처에서 찾은 가게가 없어요.' : '조건에 맞는 맛집이 없어요.'}
            </p>
            {places.length === 0 ? (
              <button className="primary-btn small" onClick={() => setRadius(Math.min(radius * 2, 3000))}>
                반경 넓혀서 찾기
              </button>
            ) : (
              <button className="primary-btn small" onClick={() => setFilters(DEFAULT_FILTERS)}>
                조건 초기화
              </button>
            )}
          </li>
        )}
      </ul>

      <footer className="foot">
        금액대·이동 시간은 추정값이에요. 정확한 경로는 길찾기로 확인하세요.
        <br />
        {mode === 'kakao' ? '데이터: 카카오' : '데이터: © OpenStreetMap contributors'}
      </footer>

      {sheetOpen && (
        <FilterSheet
          filters={filters}
          onChange={setFilters}
          radius={radius}
          onRadius={setRadius}
          resultCount={visible.length}
          onClose={() => setSheetOpen(false)}
        />
      )}
      {editing && <PriceEditSheet place={editing} onPick={pickPrice} onClose={() => setEditingId(null)} />}
    </div>
  )
}
