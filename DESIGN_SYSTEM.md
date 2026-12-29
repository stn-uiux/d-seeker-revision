# D-Seeker Design System Guide

D-Seeker 웹 애플리케이션(3D 공간형 + 2D 대시보드 + 서비스 모달 + 모바일 반응형)에 적용된 **3-Tier 디자인 시스템** 공식 명세서입니다.  
모든 신규 화면 및 기능 개발 시 하드코딩된 색상/스타일 대신 본 문서에 정의된 **토큰(`--fd-*`, `--ds-*`, `--cmp-*`)**, **유틸리티 클래스(`.ds-*`)**, **공통 UI 컴포넌트**를 사용해야 합니다.

---

## 1. 아키텍처 및 파일 구조

D-Seeker 디자인 시스템은 **Foundation → Semantic → Component** 3계층 구조로 설계되어 있으며, 테마 전환 시 `:root`에 CSS 커스텀 프로퍼티와 `data-ds-theme`, `data-ds-tone` 속성이 즉시 주입됩니다.

| 계층 | 접두사 | 파일 경로 | 역할 |
| :--- | :--- | :--- | :--- |
| **Tier 1: Foundation** | `--fd-*` | `src/styles/tokens/foundation.ts` | 원시 색상 스케일, 타이포그래피, Spacing, Radius, Blur, Elevation, Z-Index, Motion, 도메인 팔레트(권한/문서/폴더) |
| **Tier 2: Semantic** | `--ds-*` | `src/styles/tokens/semantic.ts` | 5개 공간 테마(`current`, `resort`, `server`, `living`, `office`)별 표면·글래스·보더·액센트·버튼 시맨틱 매핑 |
| **Tier 3: Component** | `--cmp-*` | `src/styles/tokens/component.ts` | 카드·버튼·입력창·모달·도크·드로어·바텀시트·탭 컴포넌트 계약 토큰 |
| **Entry Point** | — | `src/styles/designSystem.ts` | `applyDesignThemeToRoot(theme)`를 통한 `:root` 토큰 일괄 주입 및 통합 export |
| **CSS Utilities** | `.ds-*`, `.mr-glass-*` | `src/index.css` | 공통 글래스/표면/버튼/네비게이션/대시보드 배경 블렌드 클래스 |
| **UI Primitives** | `DS*` | `src/components/ui/DesignSystem.tsx` | `DSButton`, `DSCard`, `DSBadge`, `DSInput`, `DSDropdown` 공통 컴포넌트 |

---

## 2. 테마 시스템 (5개 공간 테마)

`:root`에 `data-ds-theme="<id>"` 및 `data-ds-tone="dark|light"`가 자동 설정됩니다.

| ID | 표시명 | 부제 | 톤 (`tone`) | 기본 배경 (`--ds-bg-base`) | 기본 텍스트 (`--ds-ink`) | 대표 액센트 (`--ds-accent`) |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`current`** *(기본)* | 지금 | 루미너스 홀 | `dark` | `#111829` (`navy.925`) | `#ffffff` | `#38bdf8` (`sky.400`) + 시그니처 그라데이션 |
| **`resort`** | 휴양지 | 화이트 리조트 | `light` | `#f8fafc` (`pearl.100`) | `#0f172a` (`slate.900`) | `#2563eb` (`blue.600`) |
| **`server`** | 서버실 | 사이버 관제 | `dark` | `#051014` (`cyber.900`) | `#ffffff` | `#34d399` (`emerald.300`) |
| **`living`** | 집 거실 | 따뜻한 라운지 | `dark` | `#140d09` (`walnut.900`) | `#ffffff` | `#fbbf24` (`amber.400`) |
| **`office`** | 집무실 | 클래식 서재 | `dark` | `#111015` (`charcoal.900`) | `#ffffff` | `#e2b879` (`brass.400`) |

### 2.1 시그니처(`current`) 테마 전용 그라데이션 규칙 (`src/index.css`)
기본 테마(`:root[data-ds-theme="current"]`)에서는 주요 활성 상태에 **Cyan → Blue → Violet** 시그니처 그라데이션이 자동 적용됩니다.

- **`.ds-btn-accent`**: `linear-gradient(135deg, #22d3ee 0%, #3b82f6 52%, #8b5cf6 100%)` + 흰색 텍스트 + `border: 1px solid rgba(255,255,255,0.22)`
- **`.ds-nav-item-active`**: `linear-gradient(135deg, #22d3ee 0%, #3b82f6 52%, #8b5cf6 100%)` + 아이콘/라벨 `#ffffff`
- **`.ds-surface-card-active`**: `rgba(34,211,238,0.20) → rgba(59,130,246,0.22) → rgba(139,92,246,0.24)` + 테두리 `rgba(56,189,248,0.34)`

### 2.2 대시보드 모드 3D 웨이브 배경 & 5개 테마 대비 규칙
- 공통 무채색 웨이브 이미지: `src/assets/images/dashboard-wave.webp` (단일 자산으로 전 테마 공유)
- 강도 제어 변수: `--ds-dashboard-wave-opacity` (기본값 `0.15`)
- **다크 4개 테마 (`current` / `server` / `living` / `office`)**:
  - 배경(`.ds-dashboard-backdrop`)을 한 단계 밝고 입체감 있는 테마 톤으로 띄우고, 위젯 카드(`.mr-glass-card`)는 더 어둡고 묵직한 반투명 스모크 글래스(`84%~90%`)로 눌러 배경-위젯 대비를 선명하게 유지합니다.
  - 데스크톱 좌측 사이드바(`aside[aria-label="대시보드 좌측 메뉴"]`)는 딥 네이비 기준 앵커를 유지합니다.
  - 웨이브 이미지는 `background-blend-mode: soft-light`로 합성합니다.
- **라이트 테마 (`resort`, `data-ds-tone="light"`)**:
  - 배경은 부드러운 쿨 그레이(`#ebeef3 → #e0e5ec → #d6dce6`)로 낮춰 순백색 유리 위젯 카드가 깔끔하게 떠오르도록 구성하며, 웨이브 이미지는 `mix-blend-mode: multiply`로 합성합니다.
  - 다크 모드 기준의 `bg-ds-ink/*`·`border-ds-ink/*` 투명도가 라이트 모드에서 과도하게 진해지지 않도록 `:root[data-ds-tone="light"]` 전역 보정 레이어(`src/index.css`)로 회색 배경(`2.6%~7.5%`) 및 테두리(`6.8%~15%`)를 자동 완화합니다.

---

## 3. 색상 시스템 & 도메인 팔레트

### 3.1 시맨틱 상태 컬러 (`FOUNDATION_COLORS.status`)
테마 톤(`dark` / `light`)에 따라 텍스트 대비가 자동 보정됩니다.

| 상태 | 기본색 | 강조색 | 다크 모드 텍스트 | 라이트 모드 텍스트 |
| :--- | :--- | :--- | :--- | :--- |
| **Success** | `#34d399` | `#10b981` | `#a7f3d0` | `#047857` |
| **Warning** | `#fbbf24` | `#f59e0b` | `#fde68a` | `#b45309` |
| **Danger** | `#f43f5e` | `#e11d48` | `#fecdd3` | `#be123c` |
| **Info** | `#38bdf8` | `#0ea5e9` | `#bae6fd` | `#0369a1` |

### 3.2 7단계 직급/권한 레인보우 팔레트 (`PERMISSION_PALETTE`)
모든 공간 테마에서 직급·권한 식별성을 일관되게 유지하는 독립 도메인 팔레트입니다.

| 레벨 | 직급 | 색상명 | Swatch Hex |
| :--- | :--- | :--- | :--- |
| Lv.1 | 사원 | 실버 (Luminous Silver Pearl) | `#94A3B8` |
| Lv.2 | 선임 | 에메랄드 (Emerald Green) | `#22C55E` |
| Lv.3 | 책임 | 시안 (Luminous Cyan) | `#06B6D4` |
| Lv.4 | 팀장 | 블루 (Royal Blue) | `#3B82F6` |
| Lv.5 | 실장 | 바이올렛 (Violet Purple) | `#A855F7` |
| Lv.6 | 본부장 | 레드 (Crimson Red) | `#EF4444` |
| Lv.7 | 임원 | 앰버 골드 (Sovereign Amber Gold) | `#F59E0B` |

### 3.3 3D 문서 폴더 팔레트 (다크 / 라이트 분기)
- **다크 테마 (`DOC_GRAPHIC_PALETTE.archivalFolders`)**: 발광 프로스트 글래스 6종 — 오로라 민트(`#10B981`), 프로스트 시안블루(`#38BDF8`), 라벤더 바이올렛(`#8B5CF6`), 스틸 사파이어(`#60A5FA`), 에메랄드 글래스(`#14B8A6`), 코스믹 퍼플(`#A855F7`)
- **라이트 테마 `resort` (`DOC_GRAPHIC_PALETTE.archivalFoldersLight`)**: 눈이 편안한 저채도 노르딕 매트 6종 — 소프트 세이지(`#5F8F8A`), 노르딕 블루(`#5B82AD`), 웜 스톤(`#7B8094`), 미스트 인디고(`#7478B0`), 포레스트 민트(`#4E8C7D`), 더스티 플럼(`#917289`)

---

## 4. 타이포그래피 (`FOUNDATION_TYPOGRAPHY`)

`index.html`에서 **Pretendard Variable (Dynamic Subset)** 웹폰트를 로드하며, 모든 Display/Body 텍스트에 통일 적용합니다.

### 4.1 폰트 패밀리
- **`--fd-font-display` / `--fd-font-body`**: `'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif`
- **`--fd-font-mono`**: `ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace` *(사업자등록번호, 프로젝트 코드, 날짜/숫자 정렬 `tabular-nums`에 활용)*

### 4.2 타입 스케일 & 행간 · 굵기

| 토큰 | 크기 | px 환산 | 주요 용도 |
| :--- | :--- | :--- | :--- |
| `2xs` | `0.625rem` | `10px` | 미세 배지, 카운터, 탭 라벨 |
| `xs` | `0.75rem` | `12px` | 테이블 셀, 버튼, 필터 칩, 메타데이터 |
| `sm` | `0.875rem` | `14px` | 본문 기본, 카드 타이틀 |
| `base` | `1rem` | `16px` | 모달 섹션 제목 |
| `lg` | `1.125rem` | `18px` | 서비스 헤더 타이틀 |
| `xl` | `1.25rem` | `20px` | 주요 위젯 타이틀 |
| `2xl` | `1.5rem` | `24px` | 대형 화면 타이틀 |
| `3xl` | `1.875rem` | `30px` | 히어로/로그인 타이틀 |

- **행간 (`lineHeight`)**: `tight: 1.2` / `snug: 1.35` / `normal: 1.5` / `relaxed: 1.65`
- **굵기 (`fontWeight`)**: `regular: 400` / `medium: 500` / `semibold: 600` / `bold: 700`

---

## 5. 간격 · 모서리 · 블러 · 모션

### 5.1 간격 (`FOUNDATION_SPACING`, 4px 그리드)
`0: 0px`, `1: 4px`, `2: 8px`, `3: 12px`, `4: 16px`, `5: 20px`, `6: 24px`, `8: 32px`, `10: 40px`, `12: 48px`, `16: 64px`

### 5.2 모서리 반경 (`FOUNDATION_RADIUS`)

| 토큰 | CSS 변수 | 값 | Tailwind 대응 | 권장 용도 |
| :--- | :--- | :--- | :--- | :--- |
| `xs` | `--fd-radius-xs` | `6px` | `rounded-md` | 소형 배지, 태그 |
| `sm` | `--fd-radius-sm` | `8px` | `rounded-lg` | 세그먼트 내부 버튼, 테이블 아이콘 버튼 |
| `md` | `--fd-radius-md` | `12px` | `rounded-xl` | 기본 버튼(`DSButton`), 입력창(`DSInput`), 세그먼트 외부 컨테이너 |
| `lg` | `--fd-radius-lg` | `16px` | `rounded-2xl` | 내부 카드(`DSCard`), 팝오버, 드롭다운 메뉴 |
| `xl` | `--fd-radius-xl` | `20px` | `rounded-[20px]` | 중형 패널 |
| `2xl` | `--fd-radius-2xl` | `24px` | `rounded-3xl` | 대시보드 글래스 카드, 바텀 시트 상단 모서리(`rounded-t-3xl`) |
| `3xl` / `4xl` | `--fd-radius-3xl` / `4xl` | `28px` / `32px` | `rounded-[28px]` | 대형 서비스 모달 쉘 |
| `full` | `--fd-radius-full` | `9999px` | `rounded-full` | Pill 버튼, 검색바, 아바타, 유형 선택 캡슐 |

> **동심원(Concentric) Radius 규칙**: 세그먼트 토글(예: 카드/리스트 보기)처럼 컨테이너 안에 버튼이 들어갈 경우, 외부 `rounded-xl` + 내부 `rounded-lg` 조합을 유지하며 전역 `border-radius` 덮어쓰기를 금지합니다.

### 5.3 블러 (`FOUNDATION_BLUR`) & 3D 주의사항
`none: 0px`, `xs: 4px`, `sm: 10px`, `md: 14px`, `lg: 18px`, `xl: 24px`  
- **2D 대시보드 위젯 / 모달 / 도크 / 드로어**: `backdrop-filter: blur(24px~32px) saturate(165%~175%)` 적용
- **3D 공간형 벽면(`preserve-3d`) 내부**: GPU 합성과 크롬 렌더링 깨짐 방지를 위해 3D 벽면 내부 카드에는 `backdrop-filter`를 직접 올리지 않고 반투명 그라데이션(`--cmp-glass-card-bg`)을 사용합니다.

### 5.4 모션 (`FOUNDATION_MOTION`)
- **Duration**: `instant: 120ms`, `fast: 180ms`, `normal: 260ms`, `slow: 340ms`, `spatial: 500ms`
- **Easing**: `standard: cubic-bezier(0.4, 0, 0.2, 1)`, `spatial: cubic-bezier(0.22, 1, 0.36, 1)`, `snappy: cubic-bezier(0.2, 0.8, 0.2, 1)`

---

## 6. Z-Index & 모바일 레이어(Portal) 정책

### 6.1 기준 레이어 계층 (`FOUNDATION_Z_INDEX` + 운영 레이어)

| 레이어 | Z-Index | 대상 컴포넌트 |
| :--- | :--- | :--- |
| Stage | `10` | 3D 공간 배경 / 대시보드 메인 캔버스 |
| Chrome | `40` | 상단 헤더, 대시보드 좌측 사이드바 |
| Popover | `50` | 드롭다운, 툴팁 |
| Modal | `55` ~ `60` | 서비스 전체 모달 (문서 폴더, 통합검색, 거래처, 사용자 구성도 등) |
| Floating Dock | `70` | 하단 도크, AI 에이전트 구슬 / 우측 미니 도크 탭(`✨ AI`) |
| Drawer | `80` | 사이드 패널 |
| Overlay | `120` | 전체 화면 2차 오버레이 |
| Toast | `220` | 알림 토스트 |
| **Mobile Portal Sheet / Drawer** | **`240`** | **모바일 검색 필터 Drawer, 문서 유형 선택 Bottom Sheet, 문서 정보 수정/열람 범위 관리, 사용자/거래처 상세 Bottom Sheet** |

### 6.2 공통 모바일 팝업·바텀시트 구현 규격
1. **React Portal 필수**: 부모 요소의 `transform`, `overflow`, `stacking context` 충돌을 원천 차단하기 위해 `createPortal(..., document.body)`로 마운트합니다.
2. **배경 상호작용 차단**: 스크림(`ds-modal-scrim`, `fixed inset-0 z-[240]`)에 `onPointerDown={(e) => e.stopPropagation()}` 및 `pointer-events-auto`를 적용하여 배경 폴더·버튼·AI 구슬 터치를 차단합니다.
3. **AI 구슬 / 토스트 자동 숨김**: 모바일 필터 Drawer·Bottom Sheet가 열린 동안 `data-mobile-overlay-open` 또는 전역 상태로 AI 에이전트 구슬 및 알림 토스트를 일시 숨기고, 종료 시 원복합니다.
4. **내부 스크롤 & 하단 고정 액션 + Safe Area**:
   - 본문 목록 영역에만 `flex-1 min-h-0 overflow-y-auto mr-scroll` + `data-scroll-area` 부여
   - 하단 CTA 영역은 고정(`shrink-0`)하고 `pb-[max(1rem,env(safe-area-inset-bottom))]`로 iOS/Android 하단 홈 인디케이터 영역 확보

---

## 7. 반응형 브레이크포인트 정책 (Tailwind 기본)

| 브레이크포인트 | 최소 폭 | 주요 UI 전환 규칙 |
| :--- | :--- | :--- |
| **Mobile (기본)** | `< 640px` | 1열/컴팩트 가로 카드, 하단 폴더 도크 좌측 `← 상위 폴더` 버튼 노출, 상단 헤더 2줄 방지·축약 라벨, 상세 정보는 **Bottom Sheet(`z-[240]`)**로 표시 |
| **`sm`** | `≥ 640px` | 데스크톱형 버튼 라벨 복원, 하단 폴더 도크 상위 미니 폴더 스택 노출, 보고서 유형 카드 3열 전환 |
| **`md`** | `≥ 768px` | 좌측 유형 휠 사이드바(`RadialCategorySidebar`), 데스크톱 8열 테이블(행 호버 우측 플로팅 관리 바), 사용자·거래처 인라인 상세 패널 노출 (모바일 Bottom Sheet 비활성화) |
| **`lg`** | `≥ 1024px` | 대시보드 좌측 고정 사이드바, 헤더 인라인 검색창, 3D 폴더 풀사이즈(`148×152px`) |
| **`xl`** | `≥ 1280px` | 와이드 레이아웃 확장 여백 및 다단 위젯 배치 |

---

## 8. 공통 CSS 클래스 & React 컴포넌트

### 8.1 주요 CSS 유틸리티 클래스 (`src/index.css`)
- **표면 / 컨테이너**: `.mr-glass-card`, `.mr-glass-pill`, `.ds-modal-shell`, `.ds-modal-scrim`, `.ds-pane-results`, `.ds-floating-header`, `.ds-dock`, `.ds-dock-bar`, `.ds-drawer`, `.ds-sheet-up`, `.ds-surface-card`, `.ds-surface-card-active`, `.ds-surface-deep`
- **버튼**: `.ds-btn-accent`, `.ds-btn-solid`, `.ds-btn-soft`, `.ds-btn-ghost`, `.ds-btn-danger`, `.ds-btn-danger-solid`
- **입력 / 배지 / 텍스트**: `.ds-input`, `.ds-search-bar`, `.ds-accent-text`, `.ds-accent-icon`, `.ds-accent-badge`, `.ds-nav-item-active`, `.ds-badge-success`, `.ds-badge-warning`, `.ds-badge-danger`
- **스크롤바**: `.mr-scroll` (테마 톤에 맞춰 썸 투명도 자동 전환)

### 8.2 공통 React 컴포넌트 (`src/components/ui/DesignSystem.tsx`)
- **`DSButton`**: `variant="accent | solid | soft | ghost | danger"`, `size="xs | sm | md"`, `pill?: boolean`
- **`DSCard`**: `selected?: boolean`, `glass?: boolean`
- **`DSBadge`**: `tone="accent | neutral"`
- **`DSInput`**: 테마 연동 포커스 링 및 플레이스홀더 대비 자동 적용
- **`DSDropdown`**: Portal 기반 커스텀 드롭다운(`size="xs | sm | md"`, `pill?: boolean`, `align="left | right"`)

---

## 9. 개발자 구현 체크리스트

- [ ] 임의의 Hex / Tailwind 원색(`bg-blue-500`, `text-slate-300` 등) 대신 `--ds-*`, `text-ds-ink/*`, `.ds-*` 클래스 사용
- [ ] 다크(`current`, `server`, `living`, `office`) 및 라이트(`resort`) 5개 테마 전환 시 가독성 깨짐 없는지 확인
- [ ] 신규 모달/드로어/바텀시트는 모바일에서 `createPortal(..., document.body)` + `z-[240]` + Safe Area(`env(safe-area-inset-bottom)`) 적용
- [ ] 선택 강조 테두리는 과도하게 굵거나 눈부시지 않도록 `1px` + 반투명(`color-mix(in srgb, var(--ds-accent) 36%, transparent)` 또는 `border-ds-accent/35`) 유지
- [ ] 숫자/날짜/카운터에는 `tabular-nums` 클래스 적용
