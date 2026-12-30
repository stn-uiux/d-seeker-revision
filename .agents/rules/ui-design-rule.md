---
trigger: always_on
---

# D-Seeker UI/UX 디자인 상시 적용 규칙 (Always On)

본 프로젝트에서 프론트엔드 UI/UX를 생성하거나 수정할 때는 아래 규칙을 항상 준수한다.

## 1. Anti-Slop Skill 필수 참조
- 모든 UI 생성·수정, 레이아웃 개편, 스타일·테마 조정 작업 전에 반드시 `.agents/skills/anti-slop/SKILL.md`를 읽고 해당 원칙과 절차를 따른다.

## 2. 기존 디자인 시스템 및 토큰 우선 사용
- 스타일 기준은 `DESIGN_SYSTEM.md`와 3-Tier 디자인 토큰 파일(`src/styles/tokens/foundation.ts`, `src/styles/tokens/semantic.ts`, `src/styles/tokens/component.ts`, `src/index.css`)을 최우선으로 따른다.
- 컴포넌트 내부에 `--fd-*`, `--ds-*`, `--cmp-*` 토큰 및 `.ds-*` 유틸리티 클래스를 사용한다.

## 3. 기존 공통 컴포넌트 재사용
- 버튼, 카드, 배지, 입력창, 드롭다운 등 기본 UI 요소는 `src/components/ui/DesignSystem.tsx`(`DSButton`, `DSCard`, `DSBadge`, `DSInput`, `DSDropdown`)와 기존 패턴을 우선 재사용한다.

## 4. 임의의 색상·폰트·여백 규칙 추가 금지
- 원시 Hex 색상이나 비토큰 Tailwind 색상(`bg-blue-500`, `text-slate-300` 등)을 임의로 하드코딩하지 않는다.
- 공식 글꼴(`Pretendard Variable`)과 4px 기반 간격(`FOUNDATION_SPACING`), 정의된 Radius 스케일(`FOUNDATION_RADIUS`)을 임의로 벗어나지 않는다.

## 5. 불필요한 테두리·카드·그림자·그라데이션 최소화
- 카드 안의 카드 중첩, 과도한 외곽선·드롭 섀도우·네온 글로우·임의 그라데이션·반복 장식 아이콘을 배제한다.
- 구분선(`divide-y`), 여백, 타이포그래피 위계 중심으로 업무용 시스템에 적합한 정보 밀도와 깔끔한 스캔성을 유지한다.

## 6. 기존 기능·메뉴 구조·비즈니스 로직 유지
- UI 개선 작업 중 기존 기능, 내비게이션/메뉴 구조, 권한·필터 정책, 상태 관리, 데이터 처리 및 비즈니스 로직을 임의로 변경하거나 삭제하지 않는다.

## 7. 라이트 모드 및 다크 모드 일관성 고려
- 5개 공간 테마(`current`, `resort`, `server`, `living`, `office`) 전체에서 명도 대비와 가독성이 유지되도록 설계한다.
- 특히 라이트 모드(`resort`, `data-ds-tone="light"`)와 다크 모드 간 표면·테두리·텍스트 대비가 어색해지지 않도록 반드시 함께 확인한다.

## 8. 수정 후 실제 렌더링 화면 검증
- UI 수정 후 `npm run lint`(`tsc --noEmit`) 통과만으로 끝내지 않고, 실제 실행 중인 브라우저 화면(PC 및 모바일 뷰포트)에서 레이아웃 겹침·잘림·테마 대비·상호작용을 직접 검증한다.
