# D-Seeker Anti-Slop UI/UX 개선 및 디자인 시스템 정합성 최종 검증 보고서

- **작업 브랜치**: `feature/ui-ux-anti-slop` (기존 `main` 브랜치 무손상 보존)
- **검증 기준**: `.agents/skills/anti-slop/SKILL.md`, `.agents/rules/ui-design-rule.md`, `DESIGN_SYSTEM.md`, `UI_UX_DESIGN_AUDIT_REPORT.md`
- **검증 일자**: 2026-12-31
- **검증 범위**: 1~6차 Anti-Slop UI/UX 개선 결과 + 7차 정적 토큰·컴포넌트 전수 감사 + 최소 범위 오류 정비 + `tsc --noEmit` / `vite build` / 실제 브라우저 회귀 검증

---

## 1. 작업 개요

D-Seeker 프로젝트의 AI Slop(과도한 중첩 카드, 반투명 배경 비침, 비토큰 색상 하드코딩, 장식용 SVG·그라데이션, 모바일 레이아웃 클리핑 등)을 단계적으로 제거하고, **3-Tier 디자인 토큰(`foundation.ts` → `semantic.ts` → `component.ts`)** 및 **공통 UI 규칙**과의 정합성을 확보하기 위해 1~7차에 걸쳐 개선과 검증을 수행했습니다.

### 차수별 진행 이력 (`feature/ui-ux-anti-slop`)

| 차수 | 커밋 | 작업 대상 및 핵심 내용 |
| :---: | :---: | :--- |
| **기준선** | `f9b1454` | Anti-Slop Skill(`.agents/skills/anti-slop/SKILL.md`), 상시 Workspace Rule(`.agents/rules/ui-design-rule.md`), 최초 진단 보고서(`UI_UX_DESIGN_AUDIT_REPORT.md`) 구축 |
| **1차** | `d4bde32` | **AI 에이전트**(`AIChatModal.tsx`): 미니/확장 모달 반투명 배경 비침(Bleed-through) 해소, 헤더 제목 잘림 수정, 명칭(`AI 에이전트`) 통일, 말풍선 중첩 카드 경량화 |
| **2차** | `e953b1f`, `651fabf` | **홈 대시보드**(`TriWallRoomStage.tsx`, `SpatialCardRibbon.tsx`, `AIChatModal.tsx`): 상단 플로팅 바 스크롤 겹침 가드, 모바일 통합검색 필터 줄바꿈·하단 AI 구슬 여백(`pb-24`), 보고서 전체화면 버튼 동작 수정, 빠른업로드 점선 대비 완화 |
| **3차** | `50e37b1`, `6bc966e` | **프로젝트 관리 & 사용자 구성도**(`ProjectShuffleModal.tsx`, `UserHierarchyModal.tsx`, `SpinningUserOrb.tsx`): 프로젝트 관리자 영역 잘림 해소, 상세 박스 시맨틱 캔버스(`--ds-bg-base`)·정적 카드(`ds-surface-static`) 적용, 사용자 7단계 피라미드 최하단 사원 행 가림 해소 및 네온 글로우 절제 |
| **4차** | `2332c1e`, `2019909` | **문서폴더 · 통합검색 · 모바일 유형 필터**(`FolderBrowserModal.tsx`, `IntegratedSearchModal.tsx`, `MobileTypeFilterBar.tsx`, `DashboardIconSidebar.tsx`): 모달 전환 고스팅 및 사이드바 이중 활성화 해소, 라이트 모드 3D 폴더 파스텔 톤 보정, 모바일 이중 헤더 축소, 서버실 배경 교체 및 거래처 3D 궤도 링 제거 |
| **5차** | `70159b5`, `7906e4f` | **문서작성 · 보고서 작성**(`DocAutoGenModal.tsx`, `ProposalGeneratorTab.tsx`, `ReportWriterModal.tsx`, `WeeklyReportStepper.tsx`): 장식 SVG 카드 경량화, 제안 칩 통합, 비토큰 `violet-400`/`slate-*` 시맨틱 토큰 치환, 통합검색 리스트 보기·문서폴더 문서 형식 다중 필터·PC 3D 폴더 독 축소·다크 테마 순백 솔리드 버튼 통일 |
| **6차** | `295bea6`, `44880e5` | **게시판 · 상단 팝오버 · 삭제 요청 관리 · 성능/태블릿 정렬**(`BoardExplorerModal.tsx`, `TopBarPopovers.tsx`, `DeleteRequestManagementPanel.tsx`, `PermissionOrb.tsx`, `index.css`): 게시판 중앙 정렬(`max-w-[1080px]`)·카테고리 배지 구분, 알림/계정/화면 안내 팝오버 정제, 삭제 요청 활성 탭 배지 가시성·테이블 가로 클리핑 수정, CPU 100% 완화(`.ds-modal-shell-opaque`·Canvas 22fps 스로틀) 및 태블릿 프로젝트 상세 하단 정렬 |
| **7차** | *(본 커밋)* | **디자인 시스템 정합성 최종 검증 및 최소 범위 정비**: 전수 정적 감사, `border-ds-border-default` 오타 및 잔여 비토큰 색상 3건 정리, 회귀 검증에서 발견된 2건의 명확한 레이아웃 버그 수정(`FolderBrowserModal` 문서 형식 드롭다운 `z-index`, `IntegratedSearchModal` 리스트 보기 테이블 가로 클리핑), 최종 검증 보고서(`UI_UX_DESIGN_AUDIT_RESULT.md`) 작성 |

---

## 2. 최초 진단 대비 개선 결과 비교표

최초 진단 보고서(`UI_UX_DESIGN_AUDIT_REPORT.md`)와 동일한 정적 측정 기준(`src/App.tsx`, `src/components/*.tsx` 대상 정규식 전수 검사)으로 현재 상태를 비교했습니다.

| 점검 지표 | 최초 진단 (AS-IS) | 7차 최종 (TO-BE) | 증감 / 변화 | 비고 (의도된 예외 구분) |
| :--- | :---: | :---: | :---: | :--- |
| **비토큰 Tailwind 색상** (`violet-*`, `blue-*`, `amber-*`, `emerald-*`, `rose-*`, `slate-*` 등) | **133건** | **58건** *(일반 UI **9건**)* | **-75건 (-56.4%)**<br>*(일반 UI 기준 **-93.2%**)* | 잔여 58건 중 **49건**은 의도된 A4 인쇄용 흰 종이 미리보기(`ReportWriterModal.tsx` 34건, `DocumentPageCanvas.tsx` 15건). 일반/특수 UI 잔여는 9건뿐임 |
| **하드코딩 `bg-black/*`, `bg-white`, `text-white`** | **61건+** | **39건** *(일반 UI **14건**)* | **-22건 이상 (-36%+)** | 잔여 39건 중 **25건**은 A4 종이 미리보기(9), 다크 전용 로그인(8), 다크 전용 3D 폴더 전면(6), 슬라이드 썸네일 오버레이(2) 등 의도된 특수 그래픽 영역 |
| **Tailwind v4 토큰 오타** (`border-ds-border-default`) | 다수 잔존 | **0건** | **전량 해소** | `SpatialCardRibbon`, `AIChatModal`, `TopBarPopovers` 전량 `border-ds-border`로 교정 |
| **공통 UI 컴포넌트 (`DSButton`·`DSCard`·`DSBadge`·`DSInput`·`DSDropdown`) 사용** | **48건** | **45건** | -3건 | 7차 제한("대규모 컴포넌트 리팩터링 금지")에 따라 원시 HTML 버튼 일괄 치환은 미수행(11장 권고 사항으로 분리) |
| **원시 `<button>` 사용 건수** | **781건** | **791건** | +10건 | 4~6차 신규 기능(문서 형식 다중 필터, 통합검색 요약/리스트 보기 토글, 모바일 액션 버튼) 추가분 반영 |
| **최초 진단 P0 (높음) 항목 11건 해결률** | 0 / 11 | **10 / 11 완료**<br>*(1건 부분 완료)* | **90.9% 완료** | 미완료 1건: 공간형 홈 스타일 팝오버 영문 라벨(`Corner Fold Angle`, `Wall Flow`)은 1~6차 범위 외 |
| **최초 진단 P1 (중간) 항목 10건 해결률** | 0 / 10 | **7 / 10 완료**<br>*(3건 범위 외 미진행)* | **70.0% 완료** | 미진행 3건: 문서 상세 KPI 3줄 깨짐, 거래처/협력사 명칭 통일, 공간형 영문 라벨(7장 상세 명시) |
| **최초 진단 P2 (낮음) 항목 2건 해결률** | 0 / 2 | **1 / 2 완료** | **50.0% 완료** | 계정 팝오버 `팀원` 아이콘·배지 정리 완료, 원시 `<button>` 점진적 치환은 별도 리팩터링 과제로 분리 |

---

## 3. 디자인 시스템 정합성 검증 결과

### 3.1 3-Tier 디자인 토큰 체계 준수 여부
- **Foundation (`src/styles/tokens/foundation.ts`)**: `Pretendard Variable` 글꼴, 4px 기반 간격, Radius 스케일, 7단계 직급 색상(`PERMISSION_LEVELS`), 라이트/다크 3D 문서폴더 팔레트(`archivalFoldersLight`)가 일관되게 유지되고 있습니다.
- **Semantic (`src/styles/tokens/semantic.ts`)**: 5개 공간 테마(`current`, `resort`, `server`, `living`, `office`)의 표면·텍스트·테두리·상태 색상(`status-warning`, `status-success`, `status-danger`, `status-info`)이 정의되어 있으며, 4개 다크 테마의 `btnSolidBg`가 순백(`#FFFFFF`) 기준으로 통일되어 테마별 색 번짐(초록·노랑 틴트)이 제거되었습니다.
- **Component (`src/styles/tokens/component.ts`, `src/index.css`)**: `.ds-modal-shell`, `.ds-modal-shell-opaque`, `.ds-modal-scrim`, `.ds-surface-card`, `.ds-surface-static`, `.ds-surface-card-active`, `.ds-btn-solid`, `.ds-btn-accent`, `.ds-badge-*` 유틸리티 클래스가 전반적으로 일관되게 적용되었습니다.

### 3.2 라이트 모드(`휴양지`) vs 다크 모드(`지금` 등) 일관성
- **해소된 불일치**:
  - `AIChatModal` 및 모달 전환 시 라이트 모드 배경 비침(Bleed-through) 제거
  - `FolderBrowserModal` 하단 3D 폴더 독의 라이트 모드 다크 블록 이질감 해소(파스텔 프로스트 톤)
  - `DeleteRequestManagementPanel` 활성 탭(`내 삭제 요청 1`, `승인 관리 2`)에서 `ds-btn-solid`와 `ds-badge-*`가 겹쳐 숫자가 안 보이던 문제 해소(`ds-surface-card-active` 전환)
  - `DocumentHistoryModal`의 `border-ds-border-default` 오타로 발생하던 밝은 흰색 외곽선 해소
- **관찰된 미세 불일치 (8장 신규 발견 참고)**:
  - 라이트 모드(`휴양지`)에서 상단 알림 종 아이콘 활성 시 배경이 어두운 톤으로 강조되는 현상(`App.tsx`)

### 3.3 의도된 특수 그래픽 색상과 일반 UI 색상의 구분 검증
- **보존 확인**: 3D 공간형 무대(`TriWallRoomStage`), 3D 거래처 구체(`PartnerGalleryModal`), 3D 프로젝트 셔플 카드(`ProjectShuffleModal`), 7단계 직급 보석 구슬(`PermissionOrb`, `SpinningUserOrb`), 3D 문서폴더(`FolderBrowserModal`), A4 인쇄 미리보기(`ReportWriterModal`, `DocumentPageCanvas`)의 전용 색상은 일반 UI 토큰과 분리되어 의도대로 보존되었습니다.

---

## 4. 디자인 토큰 사용 현황

### 4.1 비토큰 Tailwind 색상 잔여 내역 (총 58건)

| 파일 | 잔여 건수 | 성격 분류 | 세부 내용 |
| :--- | :---: | :---: | :--- |
| `src/components/ReportWriterModal.tsx` | 34건 | **의도된 예외 (A4 종이 미리보기)** | 인쇄/PDF 출력용 흰 종이(`bg-white`, `text-slate-900`, `border-slate-200`) 전용 영역 |
| `src/components/DocumentPageCanvas.tsx` | 15건 | **의도된 예외 (문서 페이지 미리보기)** | 2페이지 스프레드 문서 본문 종이 렌더링 전용 영역 |
| `src/components/SpatialCardRibbon.tsx` | 7건 | **일반 UI 잔여 (저위험)** | 위젯 내부 일부 보조 배지/테두리 틴트 |
| `src/components/DocumentDetailModal.tsx` | 1건 | **의도된 예외 (종이 구분선)** | 2페이지 스프레드 중앙 제본선(`border-slate-300/80`) |
| `src/components/PermissionOrb.tsx` | 1건 | **의도된 예외 (3D 구슬 오버레이)** | 3D 보석 구슬 위 고대비 숫자 알림 배지(`bg-slate-900/85 text-white`) |

### 4.2 하드코딩 `bg-black/*`, `bg-white`, `text-white` 잔여 내역 (총 39건)

| 구분 | 건수 | 주요 파일 및 사유 |
| :--- | :---: | :--- |
| **의도된 특수 그래픽 / 다크 전용** | **25건** | `DocumentPageCanvas.tsx`(9, 종이), `LoginScreen.tsx`(8, 다크 전용 로그인 화면), `FolderBrowserModal.tsx`(6, 다크 모드 전용 3D 폴더 전면), `ProposalGeneratorTab.tsx`(2, 슬라이드 썸네일 오버레이) |
| **일반 UI 잔여** | **14건** | `App.tsx`(4), `WidgetManagementSection.tsx`(2), `SystemRoleBadge.tsx`(1), `DashboardIconSidebar.tsx`(1), `TopBarPopovers.tsx`(1), `SpinningUserOrb.tsx`(1), 기타 소수 인라인 배지 |

### 4.3 7차에서 즉시 교정한 토큰 불일치 (3건)
1. `src/components/TopBarPopovers.tsx` (`DocumentHistoryModal`): `border-ds-border-default` 오타 → `border-ds-border`
2. `src/components/DeleteRequestManagementPanel.tsx`: 반려/삭제 경고 영역 `bg-rose-500/10 border-rose-400/25|30` → `bg-status-danger-soft border-status-danger/25|30`
3. `src/components/QuickUploadRegisterModal.tsx`: `<option className="bg-slate-900">` → `<option className="bg-ds-surface-deep text-ds-ink">`

---

## 5. 공통 컴포넌트 사용 현황

`src/components/ui/DesignSystem.tsx`에 정의된 공식 공통 컴포넌트와 프로젝트 전체 사용 현황은 다음과 같습니다.

| 공통 컴포넌트 | 역할 | 현재 사용 건수 | 현황 분석 및 판단 |
| :--- | :--- | :---: | :--- |
| `DSDropdown` | 드롭다운 / 셀렉트 | 다수 (주요 폼·필터) | 가장 일관되게 재사용됨 |
| `DSButton` | 표준 버튼 (`solid`, `accent`, `ghost`, `subtle`) | 일부 화면 | 대다수 화면에서 `.ds-btn-solid`, `.ds-btn-accent`, `.ds-pill-btn` CSS 클래스를 원시 `<button>`(791건)에 직접 조합해 사용 중 |
| `DSCard` | 표준 표면 카드 | 일부 화면 | `.ds-surface-card` / `.ds-surface-static` 유틸리티 클래스 직접 사용 비중이 높음 |
| `DSBadge` | 상태/카테고리 배지 | 일부 화면 | `.ds-badge-*`, `.ds-accent-badge` 클래스 직접 사용과 혼재 |
| `DSInput` | 표준 입력 필드 | 일부 화면 | `.ds-input` 클래스 직접 사용과 혼재 |

- **검증 판단**: `DS*` 래퍼 컴포넌트 직접 호출 건수(45건)는 낮으나, 대다수 원시 요소가 동일한 `.ds-*` 디자인 시스템 유틸리티 클래스를 공유하고 있어 시각적 일관성은 크게 개선되었습니다. 다만 버튼 높이·모서리·포커스 링의 장기적 유지보수를 위해 원시 `<button>`을 `DSButton`으로 점진 전환하는 것이 바람직합니다(11장 권고 사항).

---

## 6. 화면별 개선 완료 항목

| 화면명 (메뉴 경로) | 주요 파일 | 1~7차 개선 완료 내역 |
| :--- | :--- | :--- |
| **AI 에이전트** (하단 구슬 / `✨ AI`) | `AIChatModal.tsx` | 미니/확장 모달 불투명 백킹으로 라이트·다크 배경 비침 완전 해소, 미니 창 헤더 제목 잘림 수정, `AI 에이전트` 명칭 통일, 말풍선 중첩 카드 경량화 |
| **홈 대시보드** (`사이드바 > 홈`) | `TriWallRoomStage.tsx`, `SpatialCardRibbon.tsx` | 상단 플로팅 바 스크롤 겹침 가드 적용, 모바일 통합검색 필터 줄바꿈(`flex-wrap`) 및 하단 AI 구슬 여백(`pb-24`) 확보, 보고서 전체화면 버튼 동작 수정, 빠른업로드 점선 대비 완화, `.ds-search-bar` 과도한 그림자 제거 |
| **프로젝트 관리** (`사이드바 > 프로젝트`) | `ProjectShuffleModal.tsx` | `1440×900` 하단 프로젝트 관리자 행 잘림 해소, 태블릿(`md+`) 상세 박스 하단 정렬 교정, 3D 셔플 카드 시그니처 보존 + 하단 상세 영역 `--ds-bg-base` 및 정적 카드(`ds-surface-static`) 적용 |
| **사용자 구성도** (`사이드바 > 사용자`) | `UserHierarchyModal.tsx`, `SpinningUserOrb.tsx` | 하단 상세 카드에 의한 최하단 `사원` 티어 가림 해소, 7단계 피라미드 과도한 네온 글로우 절제, 상세 정보 그리드 정돈 |
| **문서폴더 & 삭제 요청 관리** (`사이드바 > 문서폴더`) | `FolderBrowserModal.tsx`, `MobileTypeFilterBar.tsx`, `DeleteRequestManagementPanel.tsx`, `DashboardIconSidebar.tsx` | 모달 전환 고스팅 및 사이드바 이중 활성화 해소, 라이트 모드 하단 3D 폴더 파스텔 톤 보정, PC 3D 폴더 독 크기 축소(~25%), `문서 형식` 다중 필터 추가 및 7차 `z-index`(`z-40`) 스택 교정, 모바일 유형 필터 체크 도배 완화, 삭제 요청 관리 AI KPI 카드 5개 → 슬림 1행 상태 필터 바 전환·활성 탭 배지 가시성 복구·테이블 가로 클리핑 해소 |
| **통합검색** (`사이드바 > 통합검색`) | `IntegratedSearchModal.tsx` | 모바일 이중 헤더 슬림화 및 문서명 가독 폭 확보, `파일 형식` 균등 그리드 정렬, 요약/리스트 보기 토글 추가, 7차 데스크톱 `리스트 보기` 테이블 `table-fixed` 및 반응형 열 폭 교정으로 가로 클리핑 완전 해소 |
| **문서작성 (장표 검색 / 제안서 생성)** (`사이드바 > 문서작성`) | `DocAutoGenModal.tsx`, `ProposalGeneratorTab.tsx` | 4열 장식 SVG 카드 경량화, 중복 검색 제안 영역 통합, `word-break: keep-all` 적용, `ds-modal-scrim` 통일, 입력/드롭다운 정렬 개선 |
| **보고서 작성** (`사이드바 > 보고서`) | `ReportWriterModal.tsx`, `WeeklyReportStepper.tsx` | UI 컨트롤의 비토큰 `violet-400`/`slate-*` 시맨틱 토큰 치환, `월간보고` 준비 중 상태 안내 명확화, 최근 보고서 목록 플랫 리스트 정제, 주간보고 스테퍼 대비 개선 |
| **사내 게시판** (`사이드바 > 게시판`) | `BoardExplorerModal.tsx` | 와이드 화면 `max-w-[1080px]` 중앙 정렬, 카테고리 배지 시맨틱 색상 구분, 상세 에디토리얼 레이아웃, 모바일 헤더 가림·2줄 제목 처리, `ds-modal-scrim` 적용 |
| **상단 팝오버 & 문서 이력** (`알림 / 계정 / 화면 안내`) | `TopBarPopovers.tsx` | 알림 팝오버 읽음/안 읽음 구분·슬림 타임라인 통일(하단 테스트 스트립 유지), 계정 팝오버 중복 배지 정리 및 `팀원` 아이콘 추가, 화면 안내 모달 플랫 `divide-y` 및 문구 정합성 수정, `DocumentHistoryModal` 외곽선 토큰 오타(`border-ds-border`) 교정 |
| **거래처 관리 & 성능/테마** (`사이드바 > 협력사` / 전역) | `PartnerGalleryModal.tsx`, `PermissionOrb.tsx`, `semantic.ts`, `index.css` | 3D 거래처 궤도 타원 링 제거, 서버실 복도 배경 교체, 다크 테마 순백 솔리드 버튼 통일, 불투명 전체화면 모달 32px blur 제거(`.ds-modal-shell-opaque`) 및 3D Canvas 22fps 스로틀링으로 CPU 점유율 완화 |

---

## 7. 미해결 항목 및 사유

최초 진단 보고서(`UI_UX_DESIGN_AUDIT_REPORT.md`)에 포함되었으나 1~7차 작업 범위 외 또는 대규모 리팩터링 제한에 따라 미해결로 남은 항목입니다.

| 항목 | 관련 파일 | 미해결 사유 |
| :--- | :--- | :--- |
| **문서 상세 미리보기 KPI 3줄 깨짐 및 `추출 정보` 버튼 중복** | `DocumentPageCanvas.tsx`, `DocumentDetailModal.tsx` | 1~6차 지정 작업 범위에 포함되지 않았으며, 7차에서는 임의 범위 확장을 금지하여 미수정 |
| **공간형 홈 하단 독 및 스타일 팝오버 영문 라벨** (`Wall Flow`, `Corner Fold Angle` 등) | `App.tsx`, `TriWallRoomStage.tsx` | 공간형 모드 전용 컨트롤로 2차 대시보드 홈 범위에서 제외되었으며, 기존 승인 UI 변경 방지를 위해 보류 |
| **메뉴 명칭 3원화 통일** (`협력사` vs `거래처` vs `거래처 관리`) | `DashboardIconSidebar.tsx`, `SpatialCardRibbon.tsx`, `PartnerGalleryModal.tsx` | 정보구조(IA)·메뉴 라벨 변경은 기획/운영 합의가 필요한 항목으로 임의 변경 금지 원칙에 따라 보류 |
| **원시 `<button>`(791건)의 `DSButton` 공통 컴포넌트 일괄 치환** | `src/components/*.tsx`, `DesignSystem.tsx` | 7차 작업 제한("대규모 컴포넌트 리팩터링 금지")에 따라 후속 단계로 분리 |
| **`SpatialCardRibbon.tsx` 잔여 비토큰 Tailwind 색상 7건** | `SpatialCardRibbon.tsx` | 2차에서 승인 완료된 홈 위젯 내부 미세 틴트로, 7차 승인 디자인 임의 변경 금지 원칙에 따라 보류 |

---

## 8. 신규 발견 문제

5~7차 브라우저 검증 과정에서 새롭게 확인된 항목입니다.

| 구분 | 화면 및 위치 | 현상 | 처리 상태 |
| :---: | :--- | :--- | :---: |
| **7차 발견 → 즉시 수정** | 문서폴더 > `문서 형식` 다중 필터 드롭다운 (`FolderBrowserModal.tsx`) | 다중 필터 바(`z-30`)와 테이블 고정 헤더(`z-30`)가 동일 스택 레벨이어서 드롭다운 최상단(`PPT (프레젠테이션)`)이 헤더 뒤에 가려짐 | **7차 수정 및 재검증 PASS** (`z-40` 상향) |
| **7차 발견 → 즉시 수정** | 통합검색 > `리스트 보기` 데스크톱 테이블 (`IntegratedSearchModal.tsx`) | `1440×900` 3분할 화면에서 중앙 열 폭(468px) 대비 테이블 폭(619.8px)이 초과해 `등록일`·`권한` 열이 우측으로 잘림 | **7차 수정 및 재검증 PASS** (`table-fixed` + 반응형 열 폭) |
| **후속 조치 필요 (경미)** | 문서작성 > `제안서 고급 설정` 모달 (`ProposalGeneratorTab.tsx`) | `1280px` 뷰포트에서 고급 설정 모달 좌측 가장자리가 소폭 잘림(5차 검증 시 관찰) | 11장 권고 사항에 등록 |
| **후속 조치 필요 (경미)** | 사내 게시판 모바일(`390×844`) 하단 페이지네이션 (`BoardExplorerModal.tsx`) | 모바일 최하단 페이지네이션 버튼 하단이 약 15px 잘림(6차 검증 시 관찰) | 11장 권고 사항에 등록 |
| **후속 조치 필요 (경미)** | 라이트 모드(`휴양지`) 상단 알림 종 활성 상태 (`App.tsx`) | 라이트 모드에서 알림 팝오버가 열렸을 때 상단 종 버튼 배경이 어둡게 반전됨(6차 검증 시 관찰) | 11장 권고 사항에 등록 |

---

## 9. 수정 파일 및 영향 범위 (7차 작업분)

7차 최종 정비에서 수정한 파일은 총 **5개 소스 파일 + 1개 보고서 파일**이며, 모두 명확한 오류 및 레이아웃 결함 해결에 한정된 최소 범위 변경입니다.

| 파일 경로 | 변경 내용 | 영향 범위 |
| :--- | :--- | :--- |
| `src/components/TopBarPopovers.tsx` | `DocumentHistoryModal`의 `border-ds-border-default` → `border-ds-border` 교정 | `내 문서 변동 내역 전체 보기` 모달 외곽선 (라이트/다크 공통) |
| `src/components/DeleteRequestManagementPanel.tsx` | 비토큰 `bg-rose-500/10 border-rose-400/25|30` → `bg-status-danger-soft border-status-danger/25|30` 치환 (2곳) | 삭제 요청 관리 반려/경고 안내 박스 |
| `src/components/QuickUploadRegisterModal.tsx` | `<option className="bg-slate-900">` → `bg-ds-surface-deep text-ds-ink` 치환 | 빠른 업로드 등록 모달 셀렉트 옵션 (라이트 모드 가독성 개선) |
| `src/components/FolderBrowserModal.tsx` | 다중 필터 바 컨테이너 `z-30` → `z-40` 상향 | 문서폴더 리스트 보기 시 `프로젝트·부서·게시자·문서 형식` 드롭다운 겹침 해소 |
| `src/components/IntegratedSearchModal.tsx` | 데스크톱 `리스트 보기` 테이블 `table-fixed` 적용, `2xl` 미만에서 `문서 유형·게시자`를 제목 하단 보조행으로 배치 및 열 폭 최적화 | 통합검색 데스크톱(`md+`) 리스트 보기 가로 오버플로 해소 (모바일 및 요약 보기 영향 없음) |
| `UI_UX_DESIGN_AUDIT_RESULT.md` | 7차 최종 검증 보고서 신규 작성 | 문서 산출물 (런타임 영향 없음) |

---

## 10. 테스트 및 검증 결과

### 10.1 정적 검사 및 프로덕션 빌드

| 검사 항목 | 실행 명령 | 결과 | 비고 |
| :--- | :--- | :---: | :--- |
| **TypeScript 타입 검사** | `npm run lint` (`tsc --noEmit`) | **PASS** | 오류 0건 |
| **프로덕션 빌드** | `npm run build` (`vite build`) | **PASS** | 2,118 모듈 변환 완료 (`4.96s`), CSS `188.42 kB` (gzip `27.73 kB`), JS `1,967.51 kB` (gzip `530.62 kB`) |

### 10.2 실제 브라우저 회귀 검증 (`http://localhost:3000/`)

| 뷰포트 / 테마 | 검증 화면 및 시나리오 | 결과 | 확인 내용 |
| :--- | :--- | :---: | :--- |
| **데스크톱 다크** (`지금`, `1440×900`) | 문서폴더 > `문서 형식` 다중 필터 드롭다운 | **PASS** *(수정 후 재검증)* | 테이블 고정 헤더(`y: 127.3`) 위로 드롭다운 패널이 정상 노출되며 `PPT (프레젠테이션) 24건`~`IMG (이미지) 0건` 6개 항목 모두 가림 없음 |
| **데스크톱 다크** (`지금`, `1440×900`) | 문서폴더 > `삭제 요청 관리` | **PASS** | 활성 탭 배지(`내 삭제 요청 1`, `승인 관리 2`) 선명, 1행 상태 필터 바 정상, `상태`·`관리` 열 가로 클리핑 없음 |
| **데스크톱 다크** (`지금`, `1440×900`) | 통합검색 > `리스트 보기` 테이블 | **PASS** *(수정 후 재검증)* | 테이블 폭 `468px` ≤ 컨테이너 `502px` (가로 오버플로 0), `문서명(240)·형식(56)·등록일(82)·권한(58)` 전 열 정상 표시 |
| **데스크톱 다크** (`지금`, `1440×900`) | 알림 팝오버 > `내 문서 변동 내역 전체 보기` | **PASS** | 흰색 외곽선 버그 해소, 시맨틱 `border-ds-border` 정상 렌더링 |
| **데스크톱 라이트** (`휴양지`, `1440×900`) | 대시보드 홈 / 문서폴더(3D 파스텔 폴더·삭제 요청 관리) / 사내 게시판 | **PASS** | 라이트 모드 표면·텍스트·활성 배지 대비 일관성 양호, 고대비 충돌 없음 |
| **모바일 다크** (`지금`, `390×844`) | 통합검색 > `리스트 보기` | **PASS** | 뷰포트 `390px` 내 행 폭 `364px` 정렬, 가로 스크롤/잘림 없음 |

---

## 11. 추가 개선 권고 사항 (후속 단계 제안)

전역 디자인 시스템 변경이나 중·대규모 리팩터링이 필요해 7차에서 직접 수정하지 않고 별도 제안으로 분류한 항목입니다.

1. **공통 컴포넌트(`DSButton`·`DSCard`·`DSBadge`) 점진적 마이그레이션**
   - 현재 791건의 원시 `<button>`을 모달 헤더 닫기 버튼·주요 CTA·필터 칩 단위부터 `DSButton`으로 단계적 치환하면 포커스 링·비활성 상태·높이 규격의 유지보수성이 크게 높아집니다.
2. **문서 상세 미리보기(`DocumentPageCanvas.tsx`, `DocumentDetailModal.tsx`) 정밀 정비**
   - 2페이지 스프레드 좌측 KPI 박스 3줄 줄바꿈 보정(`whitespace-nowrap tabular-nums`) 및 상단 툴바 중복 `추출 정보` 버튼 1곳 통합을 권장합니다.
3. **경미한 뷰포트 엣지 케이스 3건 보완**
   - `ProposalGeneratorTab.tsx` `제안서 고급 설정` 모달의 `1280px` 좌측 잘림 보정
   - `BoardExplorerModal.tsx` 모바일(`390×844`) 하단 페이지네이션 안전 패딩(`pb-6`) 추가
   - `App.tsx` 라이트 모드(`휴양지`) 상단 알림 종 활성 버튼 배경 톤 조정
4. **용어 및 라벨 정책 확정**
   - `협력사` / `거래처` / `거래처 관리` 명칭 단일화 및 공간형 모드 영문 컨트롤(`Wall Flow`, `Corner Fold Angle`)의 한국어 전환 여부를 기획 기준으로 확정한 뒤 일괄 반영할 것을 권장합니다.
5. **번들 코드 스플리팅(성능)**
   - `vite build` 기준 메인 JS 청크가 `1,967 kB`(gzip `530 kB`)로 500 kB 경고가 발생합니다. 대형 모달(`FolderBrowserModal`, `DocumentDetailModal`, `ProposalGeneratorTab` 등)에 `React.lazy` 지연 로딩을 적용하면 초기 로딩과 메모리 사용량을 추가로 절감할 수 있습니다.

---

## 12. 검증하지 못한 항목 및 사유

실제로 검증을 수행하지 못한 항목을 투명하게 명시합니다.

| 미검증 항목 | 사유 |
| :--- | :--- |
| **다크 테마 3종(`server`, `living`, `office`) 개별 브라우저 스크린샷 전수 검증** | 7차 브라우저 회귀 검증은 대표 다크 테마(`지금`)와 라이트 테마(`휴양지`)를 중심으로 수행했으며, 나머지 3개 다크 테마는 `semantic.ts` 토큰 정적 검증만 완료함 |
| **태블릿(`768×1024` / `1024×768`) 실브라우저 전 화면 순회** | 6차 후속 패치(`ProjectShuffleModal.tsx` `md:flex-1`)의 코드 및 빌드 검증은 완료했으나, 7차 브라우저 세션에서는 데스크톱(`1440×900`)과 모바일(`390×844`)만 직접 실행함 |
| **실제 백엔드 API 연동 및 파일 업로드/다운로드 영속성 테스트** | 본 워크스페이스는 프론트엔드 목(Mock) 데이터 기반 로컬 환경(`localhost:3000`)으로 동작하며, 외부 API 및 파일 스토리지 연동 환경이 부재함 |
| **크로스 브라우저(Safari, Firefox, 실기기 iOS/Android) 렌더링 및 CPU 프로파일링** | 내장 Chromium 기반 브라우저 환경에서만 검증했으며, 타 브라우저 엔진 및 실기기 성능 측정은 미수행 |
| **접근성(WCAG 키보드 포커스 트랩·스크린리더 낭독) 자동/수동 감사** | 시각적 대비·레이아웃·기능 회귀 중심으로 검증했으며, `axe-core` 또는 스크린리더 기반 전수 접근성 감사는 미수행 |
