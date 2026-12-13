# 🍽️ 근처 맛집 가이드 (PWA)

내 위치 기준으로 근처 맛집을 지도와 목록으로 보여주는 모바일 웹앱입니다.

- **종류 필터**: 한식 · 일식 · 양식 · 중식 · 분식 · 아시안 · 치킨·버거 · 카페 · 술집 (여러 개 동시 선택 가능)
- **금액대 필터**: ₩(1인 1.5만원 이하) / ₩₩(1.5~4만원) / ₩₩₩(4만원 이상)
- **이동 시간**: 각 가게까지 도보 N분, 거리를 표시합니다. 15분이 넘으면 차량 시간도 함께 보여줍니다. "도보 5/10/15/30분 이내" 필터를 쓸 수 있습니다.
- 반경 500m~3km, 가까운순·저렴한순 정렬, 지도를 옮긴 뒤 "이 지역에서 다시 찾기"
- 가게를 누르면 🧭 길찾기(카카오맵), ℹ️ 상세정보, 📞 전화 버튼이 나옵니다.
- 홈 화면에 추가하면 앱처럼 실행됩니다(PWA).

## 🗺️ 지도와 데이터

| 모드 | 언제 | 지도 | 맛집 데이터 |
|---|---|---|---|
| **OpenStreetMap (기본)** | 카카오 키가 없을 때 | OpenStreetMap (Leaflet) | OpenStreetMap에 등록된 실제 음식점·카페 (Overpass API) |
| 카카오 | `VITE_KAKAO_JS_KEY`가 있을 때 | 카카오맵 | 카카오 장소 검색 |
| 샘플 | 데이터 서버에 연결하지 못했을 때 | (현재 지도) | 가상의 가게 25곳 |

OpenStreetMap 모드는 키나 가입 없이 바로 동작합니다. 다만 OSM은 자원봉사자가 만드는 지도라서,
서울 도심은 꽤 많이 등록돼 있지만 지역에 따라 빠진 가게가 많을 수 있습니다. 종류는 OSM의
`cuisine` 태그로 나누고, 태그가 없으면 가게 이름(예: "칼국수", "반점")으로 추측합니다(`src/lib/osm.ts`).

## 📱 바로 쓰기 (GitHub Pages)

**https://andrewputh-prog.github.io/matjip-app/** 를 폰에서 열고 "홈 화면에 추가"를 누르세요.
`main` 브랜치에 push하면 GitHub Actions(`.github/workflows/deploy.yml`)가 자동으로 다시 배포합니다.

배포된 사이트에서 실제 카카오 데이터를 쓰려면:
1. 저장소 **Settings → Secrets and variables → Actions → New repository secret**에서
   이름 `VITE_KAKAO_JS_KEY`, 값에 카카오 JavaScript 키를 넣습니다.
2. 카카오 개발자 콘솔 **플랫폼 → Web 사이트 도메인**에 `https://andrewputh-prog.github.io`를 등록합니다.
3. **Actions** 탭에서 "Deploy to GitHub Pages"를 다시 실행(Re-run)합니다.

키가 없으면 OpenStreetMap 모드로 동작합니다.

## 1. 카카오 키 발급 (무료)

1. https://developers.kakao.com 에 로그인한 뒤 **내 애플리케이션 → 애플리케이션 추가하기**를 누릅니다.
2. **앱 키**에서 **JavaScript 키**를 복사합니다.
3. **플랫폼 → Web → 사이트 도메인**에 아래 주소를 등록합니다.
   - `http://localhost:5173` (개발용)
   - 폰으로 테스트할 PC 주소(예: `http://192.168.0.10:5173`) 또는 배포한 도메인(예: `https://내아이디.github.io`)
4. **카카오맵** 서비스가 꺼져 있다면 사용 설정을 켭니다(앱 설정 → 카카오맵).
5. 프로젝트 폴더에서 `.env.example`을 복사해 `.env` 파일을 만들고 키를 넣습니다.
   ```
   VITE_KAKAO_JS_KEY=복사한_자바스크립트_키
   ```

키가 없거나 SDK를 불러오지 못하면 **OpenStreetMap 모드**로 동작합니다.

## 2. 실행

```bash
npm install
npm run dev            # http://localhost:5173
npm test               # 분류·시간 계산 단위 테스트
npm run build          # dist/ 에 배포용 파일 생성
```

> ⚠️ 브라우저는 **HTTPS 또는 localhost**에서만 위치 정보를 줍니다. 폰에서 실제 위치로 쓰려면
> GitHub Pages, Vercel, Netlify 같은 HTTPS 주소에 배포하는 게 가장 간단합니다.
> GitHub Pages처럼 하위 경로에 배포할 때는 `BASE_PATH=/저장소이름/ npm run build`로 빌드하세요.

## 3. 알아둘 점 (데이터의 한계)

- **금액대는 추정값입니다.** 카카오 API는 가격 정보를 주지 않아서 업종 키워드로 추정합니다
  (`src/data/priceRules.ts`, 예: 김밥·국밥은 ₩, 오마카세·한우는 ₩₩₩).
  목록에서 금액 태그를 누르면 가게별로 직접 고칠 수 있고, 고친 값은 이 기기에 저장됩니다.
- **이동 시간도 추정값입니다.** 직선거리 × 1.3 ÷ 분당 67m(도보)로 계산합니다. 정확한 경로와 시간은
  🧭 길찾기 버튼으로 카카오맵에서 확인하세요.
- 카카오 장소 검색은 한 번에 카테고리당 최대 45곳까지 반환합니다(음식점과 카페를 합쳐 최대 90곳).
  번화가에서는 반경을 좁히면 더 정확하게 볼 수 있습니다.
- 평점과 영업시간은 카카오 공개 API에 없어 표시하지 않습니다.

## 구조

| 파일 | 역할 |
|---|---|
| `src/lib/osm.ts` | OpenStreetMap(Overpass) 검색, 태그를 종류로 분류 |
| `src/lib/kakao.ts` | 카카오 SDK 로더, 반경 검색(음식점 FD6 + 카페 CE7, 페이지네이션) |
| `src/lib/classify.ts` | 카테고리를 종류로 분류, 금액대 추정 |
| `src/lib/geo.ts` | 위치 추적, 거리와 도보·차량 시간 계산 |
| `src/lib/places.ts` | 데이터 정리, 필터와 정렬, 금액 수정값 저장 |
| `src/components/` | 지도, 필터 바, 가게 카드, 금액 수정 시트 |
| `src/data/` | 금액대 규칙, 샘플 데이터 |
