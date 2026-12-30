# D-Seeker 전체 UI/UX 디자인 품질 진단 보고서 (Anti-Slop Audit)

- **진단 기준**: `.agents/skills/anti-slop/SKILL.md`, `.agents/rules/ui-design-rule.md`, `DESIGN_SYSTEM.md`
- **진단 범위**:
  - **실제 브라우저 렌더링 검증** (`http://localhost:3000/`): 데스크톱 `1440×900` (다크 모드 `지금`, 라이트 모드 `휴양지`, 공간형 모드) 및 모바일 `390×844` 전 메뉴·하위 모달·팝오버 순회 점검
  - **소스코드 교차 검증**: `src/App.tsx`, `src/components/*.tsx`, `src/styles/tokens/*`, `src/index.css` 정적 전수 감사
- **원칙**: 기존 디자인 콘셉트·메뉴 구조·비즈니스 로직·디자인 시스템은 변경하지 않았으며, 본 문서는 진단 및 개선 설계 보고서입니다.

---

## 1. 핵심 진단 요약 (Executive Summary)

### 1.1 의도된 시그니처 디자인 vs 제거 대상 AI-Slop 구분

| 구분 | 항목 | 판단 기준 |
| :--- | :--- | :--- |
| **보존 대상 (Intentional Signature)** | 3D 공간형 3면 무대, 거래처 3D 궤도 구체 캐러셀, 프로젝트 카드 셔플 스택, 사용자 7단계 권한 피라미드, 문서 상세 2페이지 스프레드 + 썸네일 스트립, 7단계 권한 보석 구슬(Orb) | D-Seeker 고유의 제품 정체성 및 공간형 인터랙션 콘셉트 → **유지** |
| **개선 대상 (AI-Slop & 품질 결함)** | 모달·AI 챗봇 반투명 유리 뒤 배경 비침(Bleed-through), 카드 안의 카드 중첩, 과도한 청보라 그라데이션·네온 글로우 남용, 4열 와이어프레임 SVG 템플릿 카드, 반복되는 `열기 ↗`/`복제 작성` 버튼, 비토큰 색상 하드코딩(133건), 라이트 모드 칠흑색(`#0F172A`)·로열블루·그린 3원화 충돌, 모바일 클리핑 및 이중 헤더 | 정보 위계·가독성·일관성을 저해하는 장식 및 구조 결함 → **단계적 정리 필요** |

### 1.2 정적 소스코드 디자인 시스템 준수 지표

| 점검 지표 | 측정 결과 | 주요 집중 파일 |
| :--- | :--- | :--- |
| 비토큰 Tailwind 색상 (`violet-400`, `blue-400`, `amber-400`, `slate-*` 등) | **133건** | `ReportWriterModal.tsx`(51), `WeeklyReportStepper.tsx`(39), `DocumentPageCanvas.tsx`(17), `DeleteRequestManagementPanel.tsx`(13), `SpatialCardRibbon.tsx`(10) |
| 하드코딩 `bg-black/*`, `text-white`, `bg-white` (라이트 모드 대비 위험) | **61건+** | `FolderBrowserModal.tsx`(13), `LoginScreen.tsx`(11), `WeeklyReportStepper.tsx`(10), `ProposalGeneratorTab.tsx`(9), `DocumentPageCanvas.tsx`(9) |
| 공통 UI 컴포넌트(`DSButton`·`DSCard`·`DSBadge`·`DSInput`·`DSDropdown`) 재사용 | **48건** vs 원시 `<button>` **781건** | `DSDropdown` 위주로만 사용되며 버튼·카드·배지는 대부분 컴포넌트별 개별 스타일링 |
| 과도한 그림자(`shadow-2xl` / 커스텀 글로우) 및 인라인 그라데이션 | **다수 분산** | `ProposalGeneratorTab.tsx`(8), `FolderBrowserModal.tsx`(13), `DocumentManagementDrawers.tsx`(6) |

---

## 2. 전역(Cross-Cutting) 디자인 시스템 진단

| 항목 | 현재 문제점 | 개선 방향 | 우선순위 | 관련 소스코드 |
| :--- | :--- | :--- | :---: | :--- |
| **라이트 모드(`휴양지`) 액센트 3원화 충돌** | 라이트 모드에서 `ds-btn-solid`가 칠흑색(`#1e293b`), `ds-btn-accent`가 로열 블루(`#2563eb`), AI 구슬이 에메랄드 그린으로 동시에 노출되어 한 화면에 3가지 주색상이 충돌함 | 라이트 모드 세그먼트·정렬·필터 활성 상태는 `ds-btn-solid`(칠흑색) 남용을 줄이고 `ds-surface-card-active` 또는 `ds-accent-soft` 계열로 통일 | **높음** | `src/styles/tokens/semantic.ts#L214-L225`, `src/components/IntegratedSearchModal.tsx`, `src/components/SpatialCardRibbon.tsx` |
| **공통 컴포넌트(`DS*`) 미활용 및 버튼 형태 불일치** | `DSButton` 대신 원시 `<button>`이 781건 직접 작성되어 화면마다 `rounded-full` / `rounded-xl` / `rounded-md`, 닫기 버튼(`X` vs `X 닫기`) 형태가 제각각임 | 신규·개편 화면부터 `DSButton`, `DSCard`, `DSBadge`, `DSInput` 재사용 기준 적용 및 모달 헤더 닫기 버튼 패턴 단일화 | **중간** | `src/components/ui/DesignSystem.tsx`, `src/components/ReportWriterModal.tsx`, `src/components/IntegratedSearchModal.tsx` |
| **모달 스크림 하드코딩 (`bg-black/70~80`)** | `ds-modal-scrim` 대신 `bg-black/70`, `bg-black/78`, `bg-black/80`을 직접 사용해 라이트 모드에서도 과도하게 어두운 검은 막이 깔림 | 모든 오버레이/라이트박스 스크림을 `.ds-modal-scrim` 토큰 클래스로 통일 | **중간** | `src/components/BoardExplorerModal.tsx#L167`, `src/components/DocAutoGenModal.tsx#L2130`, `src/components/ProposalGeneratorTab.tsx#L3155-L4280`, `src/components/AIChatModal.tsx#L1896` |
| **한·영 UI 라벨 및 아이콘 스타일 혼재** | 한국어 화면 내에 `Partner Gallery`, `Project Shuffle`, `User Hierarchy`, `Corner Fold Angle`, `Wall Flow`, `상세 설정 (Soft)` 영문 혼용. 플랫 라인 아이콘과 3D 스큐어모픽 아이콘이 동일 화면에 혼재 | 사용자 대면 라벨은 한국어 기준으로 통일하고, 위젯/보고서 아이콘은 기존 라인 아이콘 시스템과 시각적 톤 조율 | **중간** | `src/components/SpatialCardRibbon.tsx#L314`, `src/App.tsx#L5040-L5145`, `src/components/ProposalGeneratorTab.tsx`, `src/components/Report3DGlassIcon.tsx` |

---

## 3. 화면별·메뉴별 상세 진단 결과

### 3.1 홈 — 대시보드 모드 & 공간형 모드 (`홈`)

| 화면명 및 메뉴 경로 | 문제 위치 | 현재 문제점 | 개선 방향 | 우선순위 | 관련 소스코드 경로 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **대시보드 홈** (`좌측 사이드바 > 홈`) | 상단 플로팅 필 바 (`시계·검색·컬러휠·알림·프로필`) | 본문 스크롤 시 상단 플로팅 바 뒤로 위젯 카드 제목과 콘텐츠가 직접 겹쳐 보임 | 대시보드 스크롤 영역 상단에 고정 헤더 배경 가드(또는 상단 페이드 마스크) 적용해 스크롤 콘텐츠와 시각적 분리 | **높음** | `src/App.tsx#L4074-L4135`, `src/components/TriWallRoomStage.tsx` |
| **대시보드 홈** (`좌측 사이드바 > 홈`) | 모바일(`390×844`) 통합 검색 카드 상단 & 하단 AI 구슬 | `제목·게시자·내용·즐겨찾기·필터` 줄이 줄바꿈되지 않아 우측 `필터` 버튼이 카드 밖으로 잘림(`필...`). 좌측 하단 고정 AI 구슬이 하단 위젯 제목(`빠른 업로드`)을 덮음 | 검색 범위·액션 바에 `flex-wrap` 또는 2행 분리 적용, 모바일 대시보드 스크롤 컨테이너 하단 `pb-24` 확보로 AI 구슬 겹침 해소 | **높음** | `src/components/SpatialCardRibbon.tsx#L1506-L1586`, `src/components/TriWallRoomStage.tsx` |
| **대시보드 홈** (`좌측 사이드바 > 홈`) | `통합 검색` · `문서 폴더` · `빠른 업로드` 위젯 | `통합 검색` 위젯에 33개 자료 유형 칩이 기본 펼침 상태로 초기 화면 절반을 점유. `문서 폴더` 하단에 `빠른 업로드` 점선 박스가 중첩되어 Card-in-Card 밀도 과다 | 대시보드 위젯 기본 상태에서는 대표 유형 6~8개만 노출 후 `+ 더보기` 접기/펼치기 제공, `빠른 업로드`는 중첩 박스 대신 컴팩트 드롭존 행으로 경량화 | **중간** | `src/components/SpatialCardRibbon.tsx#L1650-L1760`, `src/components/SpatialCardRibbon.tsx#L1960-L2120` |
| **대시보드 홈** (`좌측 사이드바 > 홈`) | 위젯 헤더 & 우측 이동 버튼 (`거래처`·`프로젝트`·`사용자`·`보고서`) | 위젯마다 헤더 정렬(좌측/중앙)과 우측 버튼(`전체 화면` / `→` / `Partner Gallery` 영문)이 불일치. `보고서` 위젯 버튼에 비토큰 `hover:border-blue-400/55` 하드코딩 | 모든 대시보드 위젯 헤더를 `좌측 제목 + 우측 한국어 액션(전체 보기 →)` 패턴으로 표준화하고 `hover:border-ds-border-accent` 토큰으로 교체 | **중간** | `src/components/SpatialCardRibbon.tsx#L236-L320`, `src/components/SpatialCardRibbon.tsx#L934-L975` |
| **공간형 홈** (`우측 상단 > 공간형 전환`) | 기울어진 3면 벽면 위젯 & 스타일 설정 팝오버 | 기울어진 `문서 폴더` 카드 밖으로 흰색 폴더 그래픽이 삐져나오고 제목이 줄바꿈됨. 하단 독 라벨이 전부 영문(`Search`, `Docs`, `Wall Flow`). 스타일 설정 팝오버에 영문(`Corner Fold Angle`) 혼재 및 `1440×900` 하단 잘림 | 벽면 카드 내부 `overflow-hidden` 및 그래픽 경계 클리핑 보정, 하단 독·스타일 팝오버 한국어 통일 및 팝오버 `max-h-[76dvh] overflow-y-auto` 적용 | **높음** | `src/components/TriWallRoomStage.tsx`, `src/App.tsx#L4970-L5147` |

---

### 3.2 통합검색 (`사이드바 > 통합검색`)

| 화면명 및 메뉴 경로 | 문제 위치 | 현재 문제점 | 개선 방향 | 우선순위 | 관련 소스코드 경로 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **통합검색** (`사이드바 > 통합검색`) | 모바일(`390×844`) 헤더 & 검색 결과 카드 | 모바일 상단 내비게이션 바로 아래 모달 헤더가 이중으로 쌓여 상단 약 150px 소모. 결과 카드 우측에 `Lv.1 · 날짜 · 열기 ↗`가 가로 배치되어 문서명이 10~12자 만에 잘림 | 모바일에서 모달 상단 중복 타이틀을 슬림화하고, 결과 카드 메타데이터를 제목 아래 2행으로 내려 문서명 가독 폭 확보 | **높음** | `src/components/IntegratedSearchModal.tsx#L780-L875` |
| **통합검색** (`사이드바 > 통합검색`) | 좌측 필터 패널 (`파일 형식`, `자료 유형 33종`) & 결과 목록 | `파일 형식` 6개 중 `HWP`만 2행에 고아 배치. `자료 유형` 33개 칩 목록이 스크롤 경계에서 반쯤 잘림. 모든 결과 행마다 `열기 ↗` 필 버튼이 반복 노출되어 시각적 노이즈 유발 | `파일 형식`을 `grid-cols-3` 균등 2행 배치, `자료 유형` 스크롤 영역 하단에 미세 페이드 처리, 반복 `열기 ↗` 버튼은 행 전체 클릭 + PC 호버 시에만 노출 | **중간** | `src/components/IntegratedSearchModal.tsx#L540-L660`, `src/components/IntegratedSearchModal.tsx#L845-L868` |

---

### 3.3 문서폴더 & 문서 상세 미리보기 (`사이드바 > 문서폴더`)

| 화면명 및 메뉴 경로 | 문제 위치 | 현재 문제점 | 개선 방향 | 우선순위 | 관련 소스코드 경로 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **문서폴더** (`사이드바 > 문서폴더`) | 모달 전환 트랜지션 & 사이드바 활성 상태 | `통합검색 → 문서폴더` 전환 시 이전 화면과 대시보드 홈이 반투명 배경 뒤로 겹쳐 비치며(Ghosting), 사이드바에 두 메뉴가 동시 활성화되는 순간이 발생 | 서비스 모달 전환 시 이전 모달 즉시 언마운트 또는 불투명도 높은 `ds-modal-shell` 배킹 적용, 활성 메뉴 상태 단일 소스화 | **높음** | `src/App.tsx`, `src/components/DashboardIconSidebar.tsx#L188-L224`, `src/components/FolderBrowserModal.tsx` |
| **문서폴더 (라이트 모드)** (`휴양지 > 문서폴더`) | 하단 3D 폴더 독 (`프로젝트별`·`부서별`·`게시자별`) | 라이트 모드에서 상단·좌우 도크는 밝은 화이트 톤인데 하단 3D 폴더 카드 3개가 짙은 다크 톤으로 남아 강한 이질감 발생. 모바일에서는 좌상단 숫자 배지(`26 ...`) 말줄임 및 데스크톱 전용 `원래 크기로 축소` 버튼이 노출됨 | 라이트 모드 `archivalFoldersLight` 팔레트의 명도를 한 단계 더 밝은 파스텔/라이트 톤으로 보정하고, 모바일(`< md`)에서는 `원래 크기로 축소` 버튼 숨김 처리 | **높음** | `src/styles/tokens/foundation.ts#L515-L589`, `src/components/FolderBrowserModal.tsx#L1464-L1477` |
| **문서폴더 (모바일)** (`390×844 > 문서폴더`) | 상단 가로 유형 필터 바 (`MobileTypeFilterBar`) | `전체` 선택 상태에서 33개 필터 칩 모두에 파란 체크 아이콘(`✔`)이 찍혀 시각적 피로가 크고, 우측 `유형` 버튼 뒤로 칩이 페이드 없이 잘림 | `selectionMode === 'all'`일 때는 개별 칩마다 체크 아이콘을 도배하지 않고 `전체` 칩에만 강조 표시, 가로 스크롤 우측 끝 페이드 마스크 추가 | **중간** | `src/components/MobileTypeFilterBar.tsx#L130-L210` |
| **문서폴더 > 삭제 요청 관리** (`좌측 하단 > 삭제 요청 관리`) | 상태 배지·카드 강조 스타일 | `bg-amber-400`, `border-amber-400/50`, `bg-emerald-500/10`, `bg-rose-500/10` 등 비토큰 Tailwind 색상 13건 직접 사용 | `status-warning`, `status-success`, `status-danger` 시맨틱 토큰으로 일괄 치환 | **중간** | `src/components/DeleteRequestManagementPanel.tsx#L57-L77` |
| **문서 상세 미리보기** (`문서 클릭 > 2페이지 스프레드`) | 좌측 페이지 KPI 박스·테이블 & 상단 툴바 | 좁은 페이지 폭에서 3개 KPI 박스 라벨이 3줄로 깨지고 날짜(`2026-11-28`)가 줄 중간에서 끊김, 하단 표 행이 경계에서 잘림. 상단 바에 컨트롤 10개 밀집 및 `추출 정보` 버튼 중복 | KPI 라벨 `whitespace-nowrap` + 컴팩트 폰트/패딩으로 1줄 유지, 날짜 `whitespace-nowrap tabular-nums`, 중복 `추출 정보` 버튼 1곳으로 통합 | **중간** | `src/components/DocumentPageCanvas.tsx#L440-L680`, `src/components/DocumentDetailModal.tsx#L2300-L2530` |

---

### 3.4 게시판 (`사이드바 > 게시판`)

| 화면명 및 메뉴 경로 | 문제 위치 | 현재 문제점 | 개선 방향 | 우선순위 | 관련 소스코드 경로 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **사내 게시판** (`사이드바 > 게시판`) | 게시글 리스트 행 & 카테고리 배지 & 모달 스크림 | `공지` 외 카테고리 배지(`업무`·`자료`·`Q&A`·`자유`)가 저대비 모노크롬으로 동일해 구분력이 약함. 와이드 화면(`1440px`)에서 제목과 우측 작성자/조회수 사이 공백이 약 600px 벌어져 시선 추적 저하. 모달 배경에 `bg-black/70` 하드코딩 | 목록 컨테이너에 최대 폭(`max-w-[1160px] mx-auto`) 또는 메타 열 간격 축소 적용, 카테고리별 절제된 시맨틱 틴트 구분, 스크림을 `ds-modal-scrim`으로 교체 | **중간** | `src/components/BoardExplorerModal.tsx#L164-L169`, `src/components/BoardExplorerModal.tsx#L650-L790` |

---

### 3.5 프로젝트 (`사이드바 > 프로젝트`)

| 화면명 및 메뉴 경로 | 문제 위치 | 현재 문제점 | 개선 방향 | 우선순위 | 관련 소스코드 경로 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **프로젝트 관리** (`사이드바 > 프로젝트`) | 하단 상세 카드 (`프로젝트 관리자` 영역) & 헤더 정렬 | `1440×900` 해상도에서 하단 상세 카드의 `프로젝트 관리자 (2명)` 아바타 행이 하단 스티키 푸터에 의해 절반 잘림(다크·라이트 공통). 타 화면과 달리 모달 제목이 중앙 정렬되어 일관성 저하 | 캐러셀 스테이지 높이를 뷰포트 비례(`clamp`)로 소폭 축소하거나 상세 영역에 하단 안전 패딩(`pb-6`) 확보, 제목 정렬을 좌측 기준으로 통일 | **높음** | `src/components/ProjectShuffleModal.tsx#L900-L960`, `src/components/ProjectShuffleModal.tsx#L1525-L1570` |

---

### 3.6 협력사 / 거래처 (`사이드바 > 협력사`)

| 화면명 및 메뉴 경로 | 문제 위치 | 현재 문제점 | 개선 방향 | 우선순위 | 관련 소스코드 경로 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **거래처 관리** (`사이드바 > 협력사`) | 3D 궤도 양 끝 구체 라벨 & 메뉴 명칭 | 사이드바(`협력사`)·홈 위젯(`거래처`)·전체 화면(`거래처 관리`) 명칭이 3가지로 불일치. 3D 궤도 좌우 끝에서 구체가 겹치며 라벨을 가리고 축약 사명(`인포`, `한빛`)이 중복 표시됨 | 전체 명칭을 `거래처` 또는 `협력사` 중 하나로 통일, 궤도 양 끝 구체의 라벨 겹침을 줄이기 위해 뒤쪽 depth 구체의 라벨 opacity 감쇄 및 축약명 중복 구분 | **중간** | `src/components/PartnerGalleryModal.tsx`, `src/components/DashboardIconSidebar.tsx`, `src/components/SpatialCardRibbon.tsx` |

---

### 3.7 사용자 구성도 (`사이드바 > 사용자`)

| 화면명 및 메뉴 경로 | 문제 위치 | 현재 문제점 | 개선 방향 | 우선순위 | 관련 소스코드 경로 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **사용자 구성도** (`사이드바 > 사용자`) | 하단 상세 카드 & 7단계 피라미드 네온 글로우 | 하단 사용자 상세 카드가 최하단 `사원` 티어 아바타 행을 덮어 잘라냄. 7개 등급이 동시에 강한 무지개 네온 할로/글로우를 발산해 시각적 피로도가 높으며(특히 라이트 모드), 상세 카드 내 `열람 범위`~`이메일` 사이 과도한 공백 존재 | 피라미드 컨테이너 하단 여백 확보로 `사원` 행 가림 해소, 아바타 외곽 글로우 반경/불투명도를 40~50% 수준으로 절제(호버/선택 시에만 강조), 상세 카드 내부 그리드 간격 정돈 | **높음** | `src/components/UserHierarchyModal.tsx`, `src/components/SpinningUserOrb.tsx` |

---

### 3.8 문서작성 (`사이드바 > 문서작성` — 장표 검색 / 제안서 생성)

| 화면명 및 메뉴 경로 | 문제 위치 | 현재 문제점 | 개선 방향 | 우선순위 | 관련 소스코드 경로 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **장표 검색 / 제안서 생성** (`사이드바 > 문서작성`) | 4열 장식 SVG 카드 그리드 & 검색 제안 영역 & 문구 줄바꿈 | 장식용 와이어프레임 SVG가 크게 들어간 4열 AI 템플릿 카드가 수직 공간을 과점유. `최근 검색`·`이렇게 물어보세요`·`추천 검색어` 3개 필 그룹이 중복 나열되고, 안내 문구 끝에 1음절 고아 줄바꿈(`찾아보세\n요.`) 발생. 모달 내부 `bg-black/72~80` 스크림 9건 하드코딩 | 썸네일 비율을 컴팩트하게 조정하고 핵심 메타(장표명·출처·적합도) 중심으로 밀도 개선, 제안 칩 그룹 1~2개로 통합, `word-break: keep-all` 적용, 모든 스크림을 `ds-modal-scrim`으로 치환 | **높음** | `src/components/DocAutoGenModal.tsx#L2120-L2145`, `src/components/ProposalGeneratorTab.tsx#L3155-L4280` |
| **제안서 생성 폼** (`문서작성 > 제안서 생성`) | 상단 `h1`, 입력/셀렉트 필드, `상세 설정 (Soft)` | 상단 `h1`이 기능명이 아닌 `D-Seeker`로 표기. `사업유형`에만 드롭다운 화살표가 있고 나머지 필드는 일관성 부족, 영문 `(Soft)` 혼용 | `h1`을 `문서 자동 작성`으로 명확화, 입력/셀렉트 컨트롤을 `DSInput`/`DSDropdown`으로 통일, `(Soft)` 영문 제거 | **중간** | `src/components/ProposalGeneratorTab.tsx`, `src/components/DocAutoGenModal.tsx` |

---

### 3.9 보고서 작성 (`사이드바 > 보고서`)

| 화면명 및 메뉴 경로 | 문제 위치 | 현재 문제점 | 개선 방향 | 우선순위 | 관련 소스코드 경로 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **보고서 작성** (`사이드바 > 보고서`) | 이전 보고서 선택 목록 & 주간보고 스테퍼 색상 토큰 | `ReportWriterModal.tsx`에 비토큰 `border-violet-400/50`, `text-violet-400` 등 51건(문서 종이 미리보기 제외하고도 UI 요소에 비토큰 색상 혼재), `WeeklyReportStepper.tsx`에 `slate-*`/`bg-white` 49건 사용 | UI 컨트롤의 `violet-400`을 `ds-border-accent`·`ds-accent-text`로 교체하고, 종이 미리보기 영역은 공식 `bg-paper-bg`/`border-paper-border`/`text-paper-ink` 토큰으로 통일 | **높음** | `src/components/ReportWriterModal.tsx#L774-L780`, `src/components/WeeklyReportStepper.tsx#L115-L210` |
| **보고서 작성** (`사이드바 > 보고서`) | 유형 카드 (`월간보고` 비활성) & 최근 보고서 목록 | 비활성 `월간보고` 카드에 `준비 중` 배지/사유 안내가 없어 클릭 불가 이유 불명확. 최근 보고서 목록이 두꺼운 카드형 행마다 `복제 작성` 필 버튼을 반복 배치 | `월간보고` 카드에 절제된 `준비 중` 텍스트 표기, 최근 보고서 목록을 `divide-y` 플랫 리스트 + 행 호버 시 `복제 작성` 노출로 정제 | **중간** | `src/components/ReportWriterModal.tsx#L680-L750`, `src/components/SpatialCardRibbon.tsx#L950-L962` |

---

### 3.10 상단 팝오버 & AI 에이전트 채팅 (`우측 상단` / `좌측 하단 구슬`)

| 화면명 및 메뉴 경로 | 문제 위치 | 현재 문제점 | 개선 방향 | 우선순위 | 관련 소스코드 경로 |
| :--- | :--- | :--- | :--- | :---: | :--- |
| **AI 에이전트 미니 창 & 확장 모달** (`하단 구슬` / `✨ AI`) | 유리 배경 불투명도, 헤더 제목, 명칭, 말풍선 중첩 | **배경 비침(Bleed-through)**: 특히 라이트 모드(`휴양지`)에서 채팅 말풍선과 대화 목록 뒤로 대시보드의 검은 버튼(`필터·검색·적용`)과 주황 텍스트가 그대로 비쳐 가독성 심각 저하. 미니 창 헤더가 `AI 에...`로 잘리고, 미니 창(`AI 에이전트`)과 확장 창(`AI 챗봇`) 명칭 불일치. 말풍선 내부 중첩 카드 + 거대 청보라 그라데이션 CTA | `AIChatModal` 쉘의 배경 불투명도를 `92%~96%` 수준으로 보강(라이트 모드 전용 불투명 백킹), 명칭을 `AI 에이전트`로 통일, 미니 창 헤더 폭 확보, 말풍선 내부 CTA를 컴팩트 `DSButton`으로 경량화 | **높음** | `src/components/AIChatModal.tsx#L1578-L1650`, `src/components/AIChatModal.tsx#L1797-L1905` |
| **알림 팝오버** (`상단 종 아이콘`) | 상단 디버그 테스트 스트립 & 알림 행 | 상단에 개발/데모용 `구슬 알림 테스트 \| 관리자 지정 \| 주간보고 마감(긴급)` 스트립이 실서비스 UI처럼 상시 노출됨. 알림 행마다 `w-9 h-9 rounded-xl ds-accent-badge` 네모 아이콘 반복(최근 개편된 `DocumentHistoryModal`과 톤 불일치) | 테스트 스트립은 개발 환경 플래그 또는 별도 설정으로 분리하고, 알림 팝오버 행 스타일을 개편된 `DocumentHistoryModal`의 경량 타임라인 스타일과 통일 | **높음** | `src/components/TopBarPopovers.tsx#L155-L250` |
| **화면 안내 모달** (`계정 팝오버 > 화면 안내`) | 온보딩 카드 구조 & 문구 정합성 | `mr-glass-card` 안에 `ds-surface-card` 3개 중첩 + `Sparkles` + 번호 그라데이션 원형 배지 + 순백 CTA의 전형적인 AI 템플릿 구조. 대시보드 모드에서도 공간형 전용 문구 노출, 권한 안내(`7단계`)와 계정 메뉴 선택지(`5개 역할`) 불일치 | 중첩 카드를 `divide-y` 기반 클린 가이드 리스트(`ds-modal-shell`)로 정제하고, 현재 뷰 모드(대시보드/공간형) 및 실제 5개 역할 구조에 맞게 안내 문구 동기화 | **중간** | `src/components/TopBarPopovers.tsx#L835-L905` |
| **계정 팝오버** (`상단 프로필`) | 역할 전환 필 & 배지 중복 | `팀원` 역할 버튼만 아이콘 누락, 상단 프로필 필과 팝오버 간 `최고관리자` 배지가 3회 중복 노출 | `팀원` 아이콘 추가 및 중복 배지 1~2회로 정리 | **낮음** | `src/components/TopBarPopovers.tsx#L470-L515` |

---

## 4. 권장 개선 우선순위 로드맵

### P0 — 최우선 (높음 · 가독성/레이어 결함 및 심각한 디자인 시스템 불일치)
1. **AI 에이전트 모달(미니/확장)** 배경 비침(Bleed-through) 해소, `AI 에...` 잘림 수정 및 명칭 통일 (`AIChatModal.tsx`)
2. **대시보드 홈** 상단 플로팅 바 스크롤 겹침 가드 + 모바일 `통합 검색` 필터 줄 잘림 및 하단 AI 구슬 가림 해소 (`App.tsx`, `SpatialCardRibbon.tsx`, `TriWallRoomStage.tsx`)
3. **프로젝트 관리 & 사용자 구성도** 하단 상세 카드 클리핑/아바타 가림 해소 및 과도한 네온 글로우 절제 (`ProjectShuffleModal.tsx`, `UserHierarchyModal.tsx`)
4. **라이트 모드(`휴양지`) 일관성 정비** — 칠흑색 `ds-btn-solid` 남용 축소, 하단 3D 폴더 라이트 톤 보정, 모달 전환 시 배경 비침 해소 (`semantic.ts`, `foundation.ts`, `FolderBrowserModal.tsx`)
5. **알림 팝오버** 디버그 테스트 스트립 분리 및 행 스타일 정제 (`TopBarPopovers.tsx`)
6. **보고서 작성·삭제 요청 관리** 비토큰 Tailwind 색상(`violet-400`, `amber-400`, `emerald-400` 등) 시맨틱 토큰 치환 (`ReportWriterModal.tsx`, `WeeklyReportStepper.tsx`, `DeleteRequestManagementPanel.tsx`)
7. **모바일 통합검색·문서폴더** 이중 헤더 축소 및 문서명 가독 폭 확보 (`IntegratedSearchModal.tsx`, `FolderBrowserModal.tsx`)

### P1 — 중우선 (중간 · AI-Slop 제거, 위계 정돈, 용어/컴포넌트 통일)
1. **장표 검색 / 제안서 생성** 4열 장식 SVG 카드 경량화, 제안 칩 통합, `word-break: keep-all`, `ds-modal-scrim` 통일 (`DocAutoGenModal.tsx`, `ProposalGeneratorTab.tsx`)
2. **화면 안내 모달** AI 템플릿 중첩 카드 제거 및 대시보드/공간형 문구 정합성 수정 (`TopBarPopovers.tsx`)
3. **대시보드 위젯 헤더 & 공간형 독** 한·영 라벨 통일 (`Partner Gallery`, `Wall Flow`, `Corner Fold Angle` 등) 및 `통합 검색` 33개 필터 기본 접기 (`SpatialCardRibbon.tsx`, `App.tsx`)
4. **문서 상세 미리보기 & 게시판** KPI 3줄 깨짐 보정, 와이드 게시판 행 밀도 정돈, 반복 `열기 ↗`/`복제 작성` 버튼 호버 전환 (`DocumentPageCanvas.tsx`, `BoardExplorerModal.tsx`, `IntegratedSearchModal.tsx`, `ReportWriterModal.tsx`)

### P2 — 저우선 (낮음 · 디테일 폴리싱)
1. 계정 팝오버 `팀원` 아이콘 보완 및 중복 배지 정리 (`TopBarPopovers.tsx`)
2. 원시 `<button>` 및 `DSButton`/`DSCard` 공통 컴포넌트 점진적 치환 (`DesignSystem.tsx` 확산)
