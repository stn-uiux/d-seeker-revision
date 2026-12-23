import {
  SPATIAL_DESIGN_THEMES,
  CURRENT_HALL_BG,
  PERMISSION_PALETTE,
} from '../styles/designSystem';

export interface ScheduleItem {
  id: string;
  time: string;
  title: string;
  location: string;
}

export interface AlarmItem {
  id: string;
  time: string;
  repeat: string;
  enabled: boolean;
}

export interface RoomColorTheme {
  id: string;
  label: string;
  wallPrimary: string;
  wallDeep: string;
  slatGlow: string;
  accentSlider: string;
  ringAccent: string;
}

export type ScreenAnchorId =
  | 'search'
  | 'docs'
  | 'board'
  | 'partners'
  | 'projects'
  | 'users'
  | 'docgen'
  | 'reports';

export type MainViewMode = 'spatial' | 'dashboard';

export type DashboardWidgetSize = 'S' | 'M' | 'L' | 'XL';

export const DASHBOARD_SIZE_META: Record<
  DashboardWidgetSize,
  { label: string; colsLabel: string; spanClass: string }
> = {
  S: {
    label: 'S',
    colsLabel: '4컬럼',
    spanClass: 'md:col-span-6 xl:col-span-4',
  },
  M: {
    label: 'M',
    colsLabel: '6컬럼',
    spanClass: 'md:col-span-6 xl:col-span-6',
  },
  L: {
    label: 'L',
    colsLabel: '8컬럼',
    spanClass: 'md:col-span-12 xl:col-span-8',
  },
  XL: {
    label: 'XL',
    colsLabel: '12컬럼',
    spanClass: 'md:col-span-12 xl:col-span-12',
  },
};

export interface MainWidgetMeta {
  id: ScreenAnchorId;
  labelKo: string;
  dockLabel: string;
  spatialWidth: number;
  defaultDashboardSize: DashboardWidgetSize;
  allowedDashboardSizes: DashboardWidgetSize[];
  dashboardHeightClass: string;
}

export const MAIN_WIDGET_REGISTRY: MainWidgetMeta[] = [
  {
    id: 'search',
    labelKo: '통합 검색',
    dockLabel: 'Search',
    spatialWidth: 460,
    defaultDashboardSize: 'XL',
    allowedDashboardSizes: ['L', 'XL'],
    dashboardHeightClass: 'h-[400px]',
  },
  {
    id: 'docs',
    labelKo: '문서 폴더',
    dockLabel: 'Docs',
    spatialWidth: 300,
    defaultDashboardSize: 'M',
    allowedDashboardSizes: ['M', 'L', 'XL'],
    dashboardHeightClass: 'h-[430px]',
  },
  {
    id: 'board',
    labelKo: '게시판',
    dockLabel: 'Board',
    spatialWidth: 460,
    defaultDashboardSize: 'M',
    allowedDashboardSizes: ['M', 'L', 'XL'],
    dashboardHeightClass: 'h-[430px]',
  },
  {
    id: 'partners',
    labelKo: '거래처',
    dockLabel: 'Partners',
    spatialWidth: 310,
    defaultDashboardSize: 'S',
    allowedDashboardSizes: ['S', 'M', 'L'],
    dashboardHeightClass: 'h-[410px]',
  },
  {
    id: 'projects',
    labelKo: '프로젝트',
    dockLabel: 'Projects',
    spatialWidth: 310,
    defaultDashboardSize: 'S',
    allowedDashboardSizes: ['S', 'M', 'L'],
    dashboardHeightClass: 'h-[410px]',
  },
  {
    id: 'users',
    labelKo: '사용자',
    dockLabel: 'Users',
    spatialWidth: 310,
    defaultDashboardSize: 'S',
    allowedDashboardSizes: ['S', 'M', 'L'],
    dashboardHeightClass: 'h-[410px]',
  },
  {
    id: 'docgen',
    labelKo: '장표 생성',
    dockLabel: 'DocGen',
    spatialWidth: 340,
    defaultDashboardSize: 'M',
    allowedDashboardSizes: ['M', 'L', 'XL'],
    dashboardHeightClass: 'h-[420px]',
  },
  {
    id: 'reports',
    labelKo: '업무보고',
    dockLabel: 'Reports',
    spatialWidth: 460,
    defaultDashboardSize: 'M',
    allowedDashboardSizes: ['M', 'L', 'XL'],
    dashboardHeightClass: 'h-[420px]',
  },
];

export interface WidgetPreferenceItem {
  id: ScreenAnchorId;
  visible: boolean;
  /** Dashboard grid size (preserved even when hidden; ignored in spatial mode) */
  size?: DashboardWidgetSize;
}

export interface ViewModeLayoutConfig {
  /** Ordered list of all main widgets (preserves order even when hidden) */
  widgets: WidgetPreferenceItem[];
  /** Starting widget ID (must be visible; defaults to 'search') */
  startWidgetId: ScreenAnchorId;
}

export interface MainLayoutPreferences {
  spatial: ViewModeLayoutConfig;
  dashboard: ViewModeLayoutConfig;
}

export function createDefaultViewModeLayoutConfig(
  mode: MainViewMode = 'spatial'
): ViewModeLayoutConfig {
  return {
    widgets: MAIN_WIDGET_REGISTRY.map((w) => ({
      id: w.id,
      visible: true,
      ...(mode === 'dashboard' ? { size: w.defaultDashboardSize } : {}),
    })),
    startWidgetId: 'search',
  };
}

export function createDefaultMainLayoutPreferences(): MainLayoutPreferences {
  return {
    spatial: createDefaultViewModeLayoutConfig('spatial'),
    dashboard: createDefaultViewModeLayoutConfig('dashboard'),
  };
}

export type DocumentFolderKey = 'favorites' | 'user' | 'all';

export interface CustomFolderNode {
  id: string;
  name: string;
  parentId: string;
  colorIndex: number;
}

export const INITIAL_CUSTOM_FOLDERS: CustomFolderNode[] = [
  {
    id: 'cf-work',
    name: '개인 업무 자료',
    parentId: 'user',
    colorIndex: 1,
  },
  {
    id: 'cf-work-pres',
    name: '2026 발표 준비',
    parentId: 'cf-work',
    colorIndex: 4,
  },
  {
    id: 'cf-empty',
    name: '임시 보관함',
    parentId: 'user',
    colorIndex: 2,
  },
];

export type SearchScope = 'title' | 'author' | 'content';

export type DatePresetId = '7d' | '30d' | '3m' | 'year' | null;

export interface SearchFilterState {
  query: string;
  scope: SearchScope;
  startDate: string;
  endDate: string;
  datePreset: DatePresetId;
  selectedDocTypes: string[];
  favoritesOnly: boolean;
  filterOpen: boolean;
  appliedCount: number;
}

export const DOCUMENT_TYPES: string[] = [
  '보고서',
  '회의록',
  '제안서',
  '견적서',
  '발주서',
  '계약서',
  '제안요청서',
  '물품내역서',
  '청약 요청자료',
  '마스터파일',
  '바코드',
  'WBS',
  '실장도',
  '상면도',
  '제원조사서',
  '선번장',
  'AIS등록 문서',
  'IP리스트',
  '출입 관련 문서',
  '실사 관련 문서',
  '계획서',
  '확인서',
  '철거 문서',
  '준공 문서',
  '망 구성도',
  '정산서',
  '시험성적서',
  '공정표',
  '인수증',
  '사진첩',
  '기타산출물',
  '교육자료',
  '기술자료',
];

export type DocumentFileFormat = 'PDF' | 'XLSX' | 'HWP' | 'DOCX' | 'PPTX';

export interface DocumentPreviewTable {
  headers: string[];
  rows: string[][];
}

export interface DocumentPreviewSection {
  heading: string;
  body: string;
  table?: DocumentPreviewTable;
}

export interface DocumentRevision {
  version: string;
  fileName: string;
  author: string;
  date: string; // YYYY-MM-DD
  fileSize: string;
  changeNote?: string;
  branchTag?: string;
  summaryOverride?: string;
}

export interface DocumentExtractedField {
  key: string;
  label: string;
  value: string;
  evidence?: string;
  needsReview?: boolean;
  noEvidence?: boolean;
}

export interface DocumentExtractedInfo {
  docTypeLabel: string;
  extractedAt: string;
  modelName: string;
  fields: DocumentExtractedField[];
  hasMaskedPii?: boolean;
}

export type DocumentVisibilityScope = 'company' | 'division' | 'team' | 'personal';

export type DocumentDeleteRequestStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'cancelled';

export interface DocumentDeleteRequest {
  requestId?: string;
  reason: string;
  requestedBy: string;
  requestedById?: string;
  requesterDepartment?: string;
  requestedAt: string; // YYYY-MM-DD HH:mm
  status: DocumentDeleteRequestStatus;
  processedAt?: string;
  processedBy?: string;
  processedById?: string;
  rejectReason?: string;
}

export interface DocumentDeleteRequestRecord {
  id: string;
  docId: string;
  docTitle: string;
  docFileFormat?: DocumentFileFormat;
  docProject?: string;
  reason: string;
  requestedBy: string;
  requestedById: string;
  requesterDepartment: string;
  requesterTeam?: string;
  requestedAt: string; // YYYY-MM-DD HH:mm
  requestedAtMs: number;
  status: DocumentDeleteRequestStatus;
  processedAt?: string;
  processedBy?: string;
  processedById?: string;
  rejectReason?: string;
}

export const INITIAL_DELETE_REQUESTS: DocumentDeleteRequestRecord[] = [
  {
    id: 'delreq-seed-1',
    docId: 'doc-2',
    docTitle: '주간 공간 UI 설계 회의록',
    docFileFormat: 'DOCX',
    docProject: 'D-Seeker 공간 UX 고도화',
    reason: '최종 확정본(v2)으로 대체되어 구버전 회의록 정리 요청합니다.',
    requestedBy: '안현정',
    requestedById: 'current-user',
    requesterDepartment: 'AX 연구소',
    requesterTeam: 'AI팀',
    requestedAt: '2026-12-22 15:20',
    requestedAtMs: new Date('2026-12-22T15:20:00').getTime(),
    status: 'pending',
  },
  {
    id: 'delreq-seed-2',
    docId: 'doc-4',
    docTitle: '스마트 조명 제어 모듈 시험성적서',
    docFileFormat: 'PDF',
    docProject: '2026 스마트 공간 구축',
    reason: '중복 등록된 초안 문서로 삭제 요청합니다.',
    requestedBy: '안현정',
    requestedById: 'current-user',
    requesterDepartment: 'AX 연구소',
    requesterTeam: 'AI팀',
    requestedAt: '2026-12-19 11:05',
    requestedAtMs: new Date('2026-12-19T11:05:00').getTime(),
    status: 'rejected',
    processedAt: '2026-12-19 14:40',
    processedBy: '김도현',
    processedById: 'user-admin-1',
    rejectReason:
      '품질검증팀 감사 보관 대상 문서입니다. v2 등록 후에도 원본 시험성적서는 보존해야 합니다.',
  },
  {
    id: 'delreq-seed-3',
    docId: 'doc-5',
    docTitle: '4분기 장비 납품 견적서 및 물품내역서',
    docFileFormat: 'XLSX',
    docProject: '데이터센터 코어망 증설',
    reason: '단가 수정 전 임시 견적 파일 정리 요청',
    requestedBy: '안현정',
    requestedById: 'current-user',
    requesterDepartment: 'AX 연구소',
    requesterTeam: 'AI팀',
    requestedAt: '2026-12-16 09:30',
    requestedAtMs: new Date('2026-12-16T09:30:00').getTime(),
    status: 'cancelled',
    processedAt: '2026-12-16 10:12',
    processedBy: '안현정',
    processedById: 'current-user',
  },
  {
    id: 'delreq-seed-4',
    docId: 'doc-3',
    docTitle: '서버실 상면도 및 랙 실장도 최종본',
    docFileFormat: 'PDF',
    docProject: '데이터센터 코어망 증설',
    reason: '리비전 통합 완료 후 구 상면도 정리 요청드립니다.',
    requestedBy: '이준호',
    requestedById: 'user-infra-1',
    requesterDepartment: '인프라수행팀',
    requestedAt: '2026-12-23 09:45',
    requestedAtMs: new Date('2026-12-23T09:45:00').getTime(),
    status: 'pending',
  },
  {
    id: 'delreq-seed-5',
    docId: 'doc-1',
    docTitle: '2026 스마트 공간 네트워크 망 구성도 v3',
    docFileFormat: 'PDF',
    docProject: '2026 스마트 공간 구축',
    reason: '오래된 임시 버전 이력 정리 완료 요청',
    requestedBy: '김도현',
    requestedById: 'user-ict-1',
    requesterDepartment: 'ICT수행팀',
    requestedAt: '2026-12-14 16:10',
    requestedAtMs: new Date('2026-12-14T16:10:00').getTime(),
    status: 'approved',
    processedAt: '2026-12-15 09:05',
    processedBy: '박서연',
    processedById: 'user-sys-1',
  },
];

export interface ArchiveDocument {
  id: string;
  title: string;
  author: string;
  content: string;
  docType: string;
  docTypes?: string[];
  date: string; // YYYY-MM-DD
  minPermission: PermissionLevelId;
  fileFormat: DocumentFileFormat;
  fileSize: string;
  fileName: string;
  summary: string;
  project: string;
  department: string;
  division: string;
  docCode: string;
  previewSections: DocumentPreviewSection[];
  revisions?: DocumentRevision[];
  extractedInfo?: DocumentExtractedInfo;
  sourceSlideIds?: string[];
  isUserUpload?: boolean;
  customFolderId?: string;
  /** 기본 열람 범위 설정 (전사 / 본부 / 팀 / 개인) */
  visibilityScope?: DocumentVisibilityScope;
  /** @deprecated 기존 대상 조직 추가 선택 (allowedOrgScopes로 이관) */
  viewOrgScopes?: string[];
  /** 기본 열람 범위 외 추가 열람 허용 조직 ID 목록 (ORG_SCOPE_OPTIONS ID) */
  allowedOrgScopes?: string[];
  /** 기본 열람 범위 외 개별 열람 허용 사용자 ID 목록 */
  allowedUserIds?: string[];
  /** 열람 차단 조직 ID 목록 (ORG_SCOPE_OPTIONS ID) */
  blockedOrgScopes?: string[];
  /** 열람 차단 사용자 ID 목록 (작성자 및 필수 관리자 제외) */
  blockedUserIds?: string[];
  /** 사용자 폴더에 링크 추가된 폴더 ID 목록 (원본 문서 이동·복제 없음) */
  linkedCustomFolderIds?: string[];
  /** 삭제 요청 상태 (즉시 삭제 방지) */
  deleteRequest?: DocumentDeleteRequest;
}

export function getDocumentTypes(doc: ArchiveDocument): string[] {
  if (!doc.docTypes || doc.docTypes.length === 0) {
    return [doc.docType];
  }
  return Array.from(new Set([doc.docType, ...doc.docTypes]));
}

export const SAMPLE_ARCHIVE_DOCS: ArchiveDocument[] = [
  {
    id: 'doc-1',
    title: '2026 스마트 공간 네트워크 망 구성도 v3',
    author: '김도현',
    content: '코어 스위치 이중화 및 객실 IoT 게이트웨이 대역 설계서',
    docType: '망 구성도',
    docTypes: ['망 구성도', '기술자료'],
    date: '2026-11-28',
    minPermission: 1,
    fileFormat: 'PDF',
    fileSize: '4.8 MB',
    fileName: '2026_스마트공간_네트워크_망구성도_v3.pdf',
    summary:
      '스마트 공간 전 구역의 백본 코어 스위치 Active-Active 이중화 토폴로지와 객실 IoT 게이트웨이 VLAN 분리 설계를 정의한 기술 문서입니다. 장애 시 50ms 이내 자동 절체 기준과 대역폭 할당 계획을 포함합니다.',
    project: 'ICT 스마트 공간 고도화 프로젝트',
    department: 'ICT수행팀',
    division: 'ICT사업본부',
    docCode: 'DOC-NET-2026-031',
    previewSections: [
      {
        heading: '1. 백본 및 액세스 계층 이중화 개요',
        body: '코어 L3 스위치 2식을 VRRP/MC-LAG 기반으로 이중화 구성하여 단일 노드 장애 발생 시에도 공간 제어 센서 및 미디어 스트리밍 세션이 중단되지 않도록 설계하였습니다.',
        table: {
          headers: ['구간', '장비 사양', '대역폭', '이중화 방식'],
          rows: [
            ['Core Backbone', 'L3 Switch 48P x2', '40Gbps', 'MC-LAG Active-Active'],
            ['Room IoT VLAN', 'PoE+ Access Switch', '10Gbps', 'Uplink Dual Homing'],
            ['Wireless Mesh', 'Wi-Fi 7 Spatial AP', '5.8Gbps', 'Controller N+1'],
          ],
        },
      },
      {
        heading: '2. VLAN 대역 분리 및 보안 정책',
        body: '제어망(VLAN 10), 미디어망(VLAN 20), 게스트망(VLAN 30)을 논리적으로 완전히 격리하고 방화벽 ACL을 통해 권한 등급별 API 접근만 허용합니다.',
      },
    ],
    revisions: [
      {
        version: 'v3',
        fileName: '2026_스마트공간_네트워크_망구성도_v3.pdf',
        author: '김도현',
        date: '2026-11-28',
        fileSize: '4.8 MB',
        changeNote: 'Wi-Fi 7 Spatial AP N+1 이중화 구간 반영',
        branchTag: 'main',
      },
      {
        version: 'v2',
        fileName: '2026_스마트공간_네트워크_망구성도_v2.pdf',
        author: '안현정',
        date: '2026-11-19',
        fileSize: '4.5 MB',
        changeNote: '객실 IoT VLAN 10/20/30 방화벽 ACL 분리 수정',
        branchTag: 'rev/vlan',
        summaryOverride:
          '2차 개정판으로, 제어망(VLAN 10)과 미디어망(VLAN 20) 간 방화벽 ACL 분리 규칙과 코어 L3 스위치 이중화 경로를 보완한 설계 문서입니다.',
      },
      {
        version: 'v1',
        fileName: '2026_스마트공간_네트워크_망구성도_v1.pdf',
        author: '김도현',
        date: '2026-11-04',
        fileSize: '4.1 MB',
        changeNote: '최초 망 구성 초안 등록',
        branchTag: 'init',
        summaryOverride:
          '초안 등록본(v1)으로, 스마트 공간 기본 백본 코어 스위치 구성과 초기 객실 액세스 스위치 연결도를 수록하고 있습니다.',
      },
    ],
    extractedInfo: {
      docTypeLabel: '망 구성도',
      extractedAt: '2026-11-28 14:12:08',
      modelName: 'gemma-4-31b-it',
      fields: [
        {
          key: 'backbone',
          label: '코어 이중화 방식',
          value: 'MC-LAG Active-Active (40Gbps)',
          evidence: '코어 L3 스위치 2식을 VRRP/MC-LAG 기반으로 이중화 구성',
        },
        {
          key: 'failover',
          label: '절체 기준 시간',
          value: '50ms 이내 자동 절체',
          evidence: '장애 시 50ms 이내 자동 절체 기준과 대역폭 할당 계획을 포함',
        },
        {
          key: 'vlan',
          label: 'VLAN 분리 대역',
          value: 'VLAN 10(제어) · 20(미디어) · 30(게스트)',
          evidence:
            '제어망(VLAN 10), 미디어망(VLAN 20), 게스트망(VLAN 30)을 논리적으로 완전히 격리',
        },
        {
          key: 'wireless',
          label: '무선 규격',
          value: 'Wi-Fi 7 Spatial AP (5.8Gbps, N+1)',
          needsReview: true,
          noEvidence: true,
        },
      ],
      hasMaskedPii: false,
    },
  },
  {
    id: 'doc-2',
    title: '주간 공간 UI 설계 회의록',
    author: '박서연',
    content: '3D 벽면 코너 폴딩 모션 및 권한별 구슬 컬러 스펙 확정',
    docType: '회의록',
    docTypes: ['회의록', '제안서'],
    date: '2026-11-25',
    minPermission: 1,
    fileFormat: 'HWP',
    fileSize: '1.4 MB',
    fileName: '주간_공간UI_설계_회의록_20261125.hwp',
    summary:
      '혼합 현실(MR) 3면 벽체 코너 폴딩 인터랙션의 시야각·원근감 기준과 7단계 권한 등급(빨주노초파남보)에 연동되는 하단 AI 구슬 시각화 규칙을 확정한 주간 정기 회의록입니다.',
    project: 'ICT 스마트 공간 고도화 프로젝트',
    department: '공간UX설계팀',
    division: 'ICT사업본부',
    docCode: 'DOC-MTG-2026-118',
    isUserUpload: true,
    customFolderId: 'cf-work',
    previewSections: [
      {
        heading: '1. 회의 안건 및 주요 결정 사항',
        body: '좌측·정면·우측 3개 평면을 통과하는 위젯 리본의 스크롤 동기화 품질을 최우선 과제로 선정하였으며, 문서 상세 조회 시 배경 위젯의 Z축 원근 후퇴 모션을 적용하기로 합의하였습니다.',
        table: {
          headers: ['안건 번호', '핵심 결정 내용', '담당자', '완료 예정'],
          rows: [
            ['AG-01', '3면 벽체 코너 각도 기본값 66° 확정', '박서연', '2026-11-27'],
            ['AG-02', '7단계 무지개 권한 색상 토큰 표준화', '김도현', '2026-11-29'],
            ['AG-03', 'AI 챗봇 출처 기반 응답 UX 적용', '이준호', '2026-12-01'],
          ],
        },
      },
      {
        heading: '2. 차주 후속 조치',
        body: '검색 결과 선택 시 좌측 메타데이터 요약 패널과 우측 실시간 문서 미리보기 패널의 2분할 전환 애니메이션을 검증합니다.',
      },
    ],
    revisions: [
      {
        version: 'v2',
        fileName: '주간_공간UI_설계_회의록_20261125.hwp',
        author: '안현정',
        date: '2026-12-04',
        fileSize: '1.4 MB',
        changeNote: '후속 조치 일정 및 담당자 최종 반영',
        branchTag: 'main',
      },
      {
        version: 'v1',
        fileName: '주간_공간UI_설계_회의록_초안.hwp',
        author: '박서연',
        date: '2026-11-25',
        fileSize: '1.2 MB',
        changeNote: '회의 종료 직후 초안 등록',
        branchTag: 'init',
        summaryOverride:
          '회의 직후 공유된 초안(v1)으로, 3면 벽체 코너 각도 검토 내용과 초기 권한 색상 시안을 담고 있습니다.',
      },
    ],
  },
  {
    id: 'doc-3',
    title: '서버실 상면도 및 랙 실장도 최종본',
    author: '이준호',
    content: '전원 이중화 및 상면 배치도 기준 실장 계획',
    docType: '상면도',
    date: '2026-11-18',
    minPermission: 2,
    fileFormat: 'PDF',
    fileSize: '6.2 MB',
    fileName: '서버실_상면도_랙실장도_최종본.pdf',
    summary:
      '전산실 A구역 표준 42U 랙 4본의 상면 배치 좌표, 냉기/열기 통로 분리(Hot/Cold Aisle) 설계, 그리고 UPS A/B 계통 전원 분배 실장 위치를 정리한 최종 도면 패키지입니다.',
    project: '차세대 전산 인프라 구축',
    department: '인프라수행팀',
    division: 'ICT사업본부',
    docCode: 'DOC-LAY-2026-044',
    previewSections: [
      {
        heading: '1. 랙별 장비 실장 현황 (Rack #01 ~ #04)',
        body: '하중 분산을 위해 무정전 전원장치(UPS)와 스토리지 어레이는 하단 U01~U12에 배치하고, 네트워크 패치 패널과 코어 스위치는 상단 U34~U42에 실장합니다.',
        table: {
          headers: ['랙 번호', '실장 위치', '장비명', '소비전력'],
          rows: [
            ['RACK-01', 'U38 ~ U42', 'Core Backbone Switch #1/#2', '1.4 kW'],
            ['RACK-02', 'U20 ~ U32', 'AI Archive Search Cluster', '3.8 kW'],
            ['RACK-03', 'U01 ~ U14', 'Dual UPS & PDU Distribution', '4.2 kW'],
          ],
        },
      },
      {
        heading: '2. 공조 및 케이블 포설 기준',
        body: '이중마루 하부 450mm 공간을 전력 트레이와 광케이블 트레이로 이격 배치하여 전자기 간섭을 최소화합니다.',
      },
    ],
  },
  {
    id: 'doc-4',
    title: '스마트 조명 제어 모듈 시험성적서',
    author: '최유진',
    content: '디밍 안정성 및 색온도 편차 측정 결과 적합 판정',
    docType: '시험성적서',
    date: '2026-11-10',
    minPermission: 3,
    fileFormat: 'PDF',
    fileSize: '3.1 MB',
    fileName: '스마트조명_제어모듈_시험성적서_20261110.pdf',
    summary:
      '스마트 공간 천장 루버 및 간접 조명 제어 모듈(LCM-2026)의 0~100% 선형 디밍 안정성, 플리커 지수, 색온도 편차(ΔCCT) 항목에 대한 공인 시험 결과서이며 전 항목 적합 판정을 획득하였습니다.',
    project: 'ICT 스마트 공간 고도화 프로젝트',
    department: '품질검증팀',
    division: 'ICT사업본부',
    docCode: 'DOC-TST-2026-089',
    isUserUpload: true,
    customFolderId: 'cf-work-pres',
    previewSections: [
      {
        heading: '1. 항목별 시험 측정 결과',
        body: '항온항습 시험실(23±2°C, RH 50%) 조건에서 연속 72시간 부하 인가 후 측정한 데이터입니다.',
        table: {
          headers: ['시험 항목', '기준치', '실측치', '판정'],
          rows: [
            ['디밍 응답 지연', '100 ms 이하', '34 ms', '적합'],
            ['플리커 지수', '0.05 이하', '0.012', '적합'],
            ['색온도 편차(ΔCCT)', '±100 K 이내', '±28 K', '적합'],
            ['대기 소비전력', '0.5 W 이하', '0.29 W', '적합'],
          ],
        },
      },
      {
        heading: '2. 종합 소견',
        body: '야간 루틴(Night Routine) 전환 시 16% 저휘도 구간에서도 깜빡임 없이 부드러운 감광 곡선을 유지함을 확인하였습니다.',
      },
    ],
  },
  {
    id: 'doc-5',
    title: '4분기 장비 납품 견적서 및 물품내역서',
    author: '정민수',
    content: 'IoT 센서, 전동 블라인드 컨트롤러, 오디오 모듈 단가표',
    docType: '견적서',
    docTypes: ['견적서', '물품내역서', '계약서'],
    date: '2026-10-22',
    minPermission: 4,
    fileFormat: 'XLSX',
    fileSize: '860 KB',
    fileName: '2026_4Q_장비납품_견적서_물품내역서.xlsx',
    summary:
      '2026년 4분기 스마트 공간 구축을 위한 환경 IoT 센서, 천창 전동 블라인드 컨트롤러, 공간 음향 앰프 모듈의 수량별 단가와 공급가액(VAT 별도)을 정리한 공식 견적 내역서입니다.',
    project: 'ICT 스마트 공간 고도화 프로젝트',
    department: '조달구매팀',
    division: '경영지원본부',
    docCode: 'DOC-EST-2026-204',
    previewSections: [
      {
        heading: '물품 납품 내역 및 견적 산출표 (단위: 원)',
        body: '납기: 발주 후 14영업일 이내 / 무상 보증 기간: 검수 완료일로부터 24개월',
        table: {
          headers: ['품목명', '규격', '수량', '단가', '공급가액'],
          rows: [
            ['복합 환경 IoT 센서', 'Temp/Hum/CO2', '24 EA', '185,000', '4,440,000'],
            ['전동 블라인드 컨트롤러', 'RS-485 / Zigbee', '12 EA', '320,000', '3,840,000'],
            ['공간 음향 DSP 모듈', 'Hi-Res 24bit', '8 EA', '540,000', '4,320,000'],
            ['현장 설치 및 시운전', '통합 연동 테스트', '1 식', '2,400,000', '2,400,000'],
          ],
        },
      },
    ],
    revisions: [
      {
        version: 'v2',
        fileName: '2026_4Q_장비납품_견적서_물품내역서.xlsx',
        author: '안현정',
        date: '2026-12-04',
        fileSize: '860 KB',
        changeNote: '부대장비 및 공사비 수량 조정 반영',
        branchTag: 'main',
      },
      {
        version: 'v1',
        fileName: '2026_4Q_장비납품_견적서_1차.xlsx',
        author: '정민수',
        date: '2026-10-22',
        fileSize: '790 KB',
        changeNote: '최초 견적서 업로드',
        branchTag: 'init',
        summaryOverride:
          '최초 제출된 1차 견적서(v1)로, 기본 장비 단가 기준 산출 내역을 포함하고 있습니다.',
      },
    ],
    extractedInfo: {
      docTypeLabel: '견적서',
      extractedAt: '2026-11-11 09:28:54',
      modelName: 'gemma-4-31b-it',
      fields: [
        {
          key: 'client',
          label: '거래처명',
          value: 'KT',
          evidence: '수 신 | KT 영업대표 박형원 부장님 귀하',
        },
        {
          key: 'quoteDate',
          label: '견적일자',
          value: '2023-08-23',
          evidence: '견적일자 | 2023-08-23',
        },
        {
          key: 'supplyAmount',
          label: '공급가액',
          value: '169,500,375',
          evidence: '공급가액 합계 | ₩169,500,375 (VAT 별도)',
        },
        {
          key: 'manager',
          label: '담당자',
          value: '양광석 이사',
          evidence: '영 업 담 당 | 양광석 이사 (ICT사업본부)',
        },
        {
          key: 'items',
          label: '품목',
          value: '1830PSS-32, 부대장비, 공사비',
          needsReview: true,
          noEvidence: true,
        },
      ],
      hasMaskedPii: true,
    },
  },
  {
    id: 'doc-6',
    title: '데이터센터 출입 관련 문서 및 IP리스트',
    author: '한지우',
    content: '보안 구역 상주 인력 출입 승인 및 고정 IP 할당 내역',
    docType: 'IP리스트',
    docTypes: ['IP리스트', '출입 관련 문서'],
    date: '2026-10-05',
    minPermission: 5,
    fileFormat: 'XLSX',
    fileSize: '1.9 MB',
    fileName: '데이터센터_출입승인_고정IP리스트.xlsx',
    summary:
      'Lv.5 매니저 등급 이상 열람 가능한 보안 구역 상주 인력 출입 인가 명단과 서버·네트워크 장비별 내부 고정 IPv4/MAC 바인딩 할당 대장입니다.',
    project: '전산센터 보안 운영 고도화',
    department: '보안운영팀',
    division: '디지털보안본부',
    docCode: 'DOC-SEC-2026-052',
    previewSections: [
      {
        heading: '보안 구역 고정 IP 할당 대장 (내부망)',
        body: '미인가 단말 접속 시 포트 자동 차단(802.1X) 정책이 적용되어 있으며, 변경 시 보안운영팀 사전 승인이 필수입니다.',
        table: {
          headers: ['장비 호스트명', '할당 IP', 'VLAN', '보안 등급'],
          rows: [
            ['gw-spatial-01', '10.24.10.11', 'VLAN 10', 'Lv.5 제한'],
            ['ai-rag-engine', '10.24.20.45', 'VLAN 20', 'Lv.5 제한'],
            ['vault-auth-01', '10.24.90.10', 'VLAN 90', 'Lv.6 기밀'],
          ],
        },
      },
    ],
    revisions: [
      {
        version: 'v3',
        fileName: '데이터센터_출입승인_고정IP리스트.xlsx',
        author: '한지우',
        date: '2026-10-05',
        fileSize: '1.9 MB',
        changeNote: '신규 AI 검색 서버 대역(10.24.20.45) 추가',
        branchTag: 'main',
      },
      {
        version: 'v2',
        fileName: '데이터센터_출입승인_고정IP리스트_v2.xlsx',
        author: '한지우',
        date: '2026-09-21',
        fileSize: '1.8 MB',
        changeNote: '상주 인력 3명 출입 권한 갱신',
        branchTag: 'rev/access',
      },
      {
        version: 'v1',
        fileName: '데이터센터_출입승인_고정IP리스트_v1.xlsx',
        author: '안현정',
        date: '2026-09-02',
        fileSize: '1.6 MB',
        changeNote: '최초 고정 IP 대장 등록',
        branchTag: 'init',
      },
    ],
    extractedInfo: {
      docTypeLabel: 'IP리스트',
      extractedAt: '2026-10-05 16:40:19',
      modelName: 'gemma-4-31b-it',
      fields: [
        {
          key: 'zone',
          label: '대상 보안 구역',
          value: '전산센터 A동 3층 보안 구역',
          evidence: '보안 구역 상주 인력 출입 승인 (전산센터 A동 3층)',
        },
        {
          key: 'subnet',
          label: '할당 IP 대역',
          value: '10.24.10.x / 10.24.20.x / 10.24.90.x',
          evidence: 'gw-spatial-01 (10.24.10.11), ai-rag-engine (10.24.20.45)',
        },
        {
          key: 'policy',
          label: '접근 통제 정책',
          value: '802.1X 미인가 단말 포트 자동 차단',
          evidence: '미인가 단말 접속 시 포트 자동 차단(802.1X) 정책이 적용',
        },
      ],
      hasMaskedPii: true,
    },
  },
  {
    id: 'doc-7',
    title: '구축 완료 준공 문서 및 정산서',
    author: '윤태영',
    content: '최종 검수 확인서 포함 전체 프로젝트 정산 보고',
    docType: '준공 문서',
    docTypes: ['준공 문서', '정산서', '확인서', '보고서'],
    date: '2026-09-14',
    minPermission: 6,
    fileFormat: 'HWP',
    fileSize: '5.4 MB',
    fileName: '스마트공간_구축완료_준공문서_정산서.hwp',
    summary:
      '1~3단계 공간 제어 인프라 구축 완료에 따른 최종 감리 검수 확인서, 하자이행보증 증권 사본, 그리고 최종 집행 예산 정산 내역을 통합 수록한 준공 보고서입니다.',
    project: 'ICT 스마트 공간 고도화 프로젝트',
    department: 'PMO사업관리팀',
    division: 'ICT사업본부',
    docCode: 'DOC-FIN-2026-019',
    previewSections: [
      {
        heading: '1. 최종 준공 검수 요약',
        body: '전체 42개 세부 산출물 및 128개 기능 테스트 케이스를 100% 통과하여 계약 기한 내 정상 준공 처리되었습니다.',
        table: {
          headers: ['정산 항목', '계약 예산', '집행 금액', '집행률'],
          rows: [
            ['H/W 인프라 구축', '120,000,000', '118,400,000', '98.7%'],
            ['공간 UI/UX 개발', '85,000,000', '85,000,000', '100.0%'],
            ['보안·품질 검수', '25,000,000', '24,100,000', '96.4%'],
          ],
        },
      },
      {
        heading: '2. 유지보수 인계 사항',
        body: '준공일로부터 12개월간 월 1회 정기 점검 및 장애 2시간 이내 원격 대응 체계로 운영팀에 공식 인계 완료하였습니다.',
      },
    ],
    revisions: [
      {
        version: 'v2',
        fileName: '스마트공간_구축완료_준공문서_정산서.hwp',
        author: '윤태영',
        date: '2026-09-14',
        fileSize: '5.4 MB',
        changeNote: '최종 집행 금액 및 하자이행보증 첨부 완료',
        branchTag: 'main',
      },
      {
        version: 'v1',
        fileName: '스마트공간_준공검수_정산서_가집계.hwp',
        author: '윤태영',
        date: '2026-09-08',
        fileSize: '4.9 MB',
        changeNote: '준공 가집계 및 검수 초안 등록',
        branchTag: 'init',
      },
    ],
    extractedInfo: {
      docTypeLabel: '정산서',
      extractedAt: '2026-09-14 17:05:32',
      modelName: 'gemma-4-31b-it',
      fields: [
        {
          key: 'totalBudget',
          label: '총 계약 예산',
          value: '230,000,000원',
          evidence: 'H/W 120,000,000 + UI/UX 85,000,000 + 보안·품질 25,000,000',
        },
        {
          key: 'executed',
          label: '최종 집행 금액',
          value: '227,500,000원 (집행률 98.9%)',
          evidence: '집행 금액 합계 227,500,000원 정산 완료',
        },
        {
          key: 'warranty',
          label: '유지보수 기간',
          value: '준공일로부터 12개월',
          evidence: '준공일로부터 12개월간 월 1회 정기 점검 및 장애 2시간 이내 원격 대응',
        },
      ],
      hasMaskedPii: false,
    },
  },
  {
    id: 'doc-8',
    title: '전체 보안 마스터파일 및 계약서 원본',
    author: '관리자',
    content: '최상위 마스터 권한 전용 통합 마스터파일 아카이브',
    docType: '마스터파일',
    date: '2026-06-12',
    minPermission: 7,
    fileFormat: 'DOCX',
    fileSize: '12.6 MB',
    fileName: '통합보안_마스터파일_계약서원본_Lv7.docx',
    summary:
      'Lv.7 마스터(보라) 최고 권한자만 열람 가능한 전사 보안 아키텍처 마스터 키 관리 정책, 원계약서 및 비밀유지협약(NDA) 원본 인덱스 문서입니다.',
    project: '전사 통합 보안 거버넌스',
    department: '최고보안관리실',
    division: '경영전략본부',
    docCode: 'DOC-MST-2026-001',
    previewSections: [
      {
        heading: '1. 최상위 권한(Lv.7) 접근 통제 원칙',
        body: '본 마스터파일에 포함된 암호화 키 관리 기준 및 계약 원문은 외부 반출이 엄격히 통제되며, 모든 열람 및 다운로드 이력이 감사 로그에 기록됩니다.',
        table: {
          headers: ['문서 분류', '보관 위치', '암호화 기준', '보존 연한'],
          rows: [
            ['원계약서 및 부속합의서', 'Vault-A01', 'AES-256-GCM', '영구'],
            ['HSM 루트 인증 정책', 'Vault-K01', 'FIPS 140-3', '10년'],
            ['권한 체계 마스터 테이블', 'Vault-R07', 'Zero-Trust RBAC', '영구'],
          ],
        },
      },
    ],
  },
];

export const INITIAL_SEARCH_FILTER: SearchFilterState = {
  query: '',
  scope: 'title',
  startDate: '',
  endDate: '',
  datePreset: null,
  selectedDocTypes: [],
  favoritesOnly: false,
  filterOpen: true,
  appliedCount: 0,
};

export type PermissionLevelId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export interface PermissionConfig {
  level: PermissionLevelId;
  colorNameKo: string;
  roleLabel: string;
  swatch: string;
  coreRgb: [number, number, number];
  ribbonRgb: [number, number, number];
  accentRgb: [number, number, number];
  haloRgb: [number, number, number];
}

export const PERMISSION_LEVELS: PermissionConfig[] = [
  {
    level: 1,
    colorNameKo: '실버',
    roleLabel: 'Lv.1 사원',
    ...PERMISSION_PALETTE[1],
  },
  {
    level: 2,
    colorNameKo: '그린',
    roleLabel: 'Lv.2 선임',
    ...PERMISSION_PALETTE[2],
  },
  {
    level: 3,
    colorNameKo: '시안',
    roleLabel: 'Lv.3 책임',
    ...PERMISSION_PALETTE[3],
  },
  {
    level: 4,
    colorNameKo: '블루',
    roleLabel: 'Lv.4 팀장',
    ...PERMISSION_PALETTE[4],
  },
  {
    level: 5,
    colorNameKo: '퍼플',
    roleLabel: 'Lv.5 실장',
    ...PERMISSION_PALETTE[5],
  },
  {
    level: 6,
    colorNameKo: '레드',
    roleLabel: 'Lv.6 본부장',
    ...PERMISSION_PALETTE[6],
  },
  {
    level: 7,
    colorNameKo: '골드',
    roleLabel: 'Lv.7 임원',
    ...PERMISSION_PALETTE[7],
  },
];

export interface BedroomState {
  // Room Theme (Top Color Wheel)
  themeId: string;
  // 7-Level Rainbow Permission Orb
  permissionLevel: PermissionLevelId;
  // AC Card
  acOn: boolean;
  acTemp: number; // 16 - 30 °C
  // Light Card
  lightOn: boolean;
  lightBrightness: number; // 0 - 100 %
  // Schedule Card
  schedules: ScheduleItem[];
  // Alarm Card
  alarms: AlarmItem[];
  // Right-Wall Extended Smart Bedroom Card
  curtainOpenness: number; // 0 - 100 %
  sleepModeOn: boolean;
  airPurifierOn: boolean;
}

export const ROOM_COLOR_THEMES: RoomColorTheme[] = SPATIAL_DESIGN_THEMES.map(
  (t) => ({
    id: t.id,
    label: `${t.name} · ${t.subtitle}`,
    wallPrimary: t.tokens.wallPrimary,
    wallDeep: t.tokens.wallDeep,
    slatGlow: t.tokens.slatGlow,
    accentSlider: t.tokens.accentSlider,
    ringAccent: t.tokens.ringAccent,
  })
);

export const LOGIN_SCENE_IMAGE = CURRENT_HALL_BG;
export const BEDROOM_SCENE_IMAGE = CURRENT_HALL_BG;

export const INITIAL_BEDROOM_STATE: BedroomState = {
  themeId: 'current',
  permissionLevel: 1,
  acOn: true,
  acTemp: 16,
  lightOn: true,
  lightBrightness: 80,
  schedules: [
    {
      id: 'sch-1',
      time: '06:00 AM',
      title: 'Meet with Jhone',
      location: 'Dhaka, Rampura',
    },
    {
      id: 'sch-2',
      time: '08:00 AM',
      title: 'Shopping',
      location: 'Dhaka, Rampura',
    },
    {
      id: 'sch-3',
      time: '09:30 AM',
      title: 'Attend in AR/VR Conferences',
      location: 'Dhaka, Rampura',
    },
  ],
  alarms: [
    { id: 'al-1', time: '06:00 AM', repeat: 'Everyday', enabled: true },
    { id: 'al-2', time: '07:00 AM', repeat: 'Not Scheduled', enabled: false },
    { id: 'al-3', time: '08:00 AM', repeat: 'Sun, Sat, Mon', enabled: true },
  ],
  curtainOpenness: 55,
  sleepModeOn: false,
  airPurifierOn: true,
};

export type BoardCategory = '공지' | '업무' | '자료' | 'Q&A' | '자유';

export interface BoardComment {
  id: string;
  author: string;
  date: string;
  text: string;
}

export interface BoardPost {
  id: string;
  category: BoardCategory;
  title: string;
  content: string;
  author: string;
  /** 작성자 소유 식별자 (본인 글 수정·삭제 권한 확인용; 실서비스에서는 서버 내부 관리) */
  authorId?: string;
  /** 익명 작성 여부 (공지사항에는 적용 불가) */
  isAnonymous?: boolean;
  date: string;
  views: number;
  pinned?: boolean;
  bookmarked?: boolean;
  comments: BoardComment[];
}

export function canBoardCategoryBeAnonymous(category: BoardCategory): boolean {
  return category !== '공지';
}

export function getBoardPostDisplayAuthor(post: BoardPost): string {
  return post.isAnonymous ? '익명' : post.author;
}

/**
 * Board search matcher that excludes author matching for anonymous posts
 * so searching by real author name or author keywords never leaks anonymous posts.
 */
export function matchesBoardPostQuery(
  post: BoardPost,
  rawQuery: string,
  includeContent = false
): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  if (post.title.toLowerCase().includes(q)) return true;
  if (post.category.toLowerCase().includes(q)) return true;
  if (includeContent && post.content.toLowerCase().includes(q)) return true;
  if (!post.isAnonymous && post.author.toLowerCase().includes(q)) return true;
  return false;
}

export interface BoardNoticeSlide {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
}

export interface BoardWidgetState {
  posts: BoardPost[];
  query: string;
  sortBy: 'latest' | 'views';
  bookmarkOnly: boolean;
  categoryFilter: '전체' | BoardCategory;
  currentPage: number;
  noticeIndex: number;
  selectedPostId: string | null;
  isComposing: boolean;
  editingPostId?: string | null;
  draftCategory: BoardCategory;
  draftTitle: string;
  draftContent: string;
  draftAnonymous?: boolean;
  draftComment: string;
  myCommentCount: number;
}

export const BOARD_NOTICE_SLIDES: BoardNoticeSlide[] = [
  {
    id: 'notice-1',
    badge: '공지사항',
    title: '시스템 점검 안내',
    subtitle: '12월 5일(금) 22:00 ~ 12월 6일(토) 02:00',
  },
  {
    id: 'notice-2',
    badge: '배포 안내',
    title: 'AION v2.4 정기 업데이트',
    subtitle: '문서 검색 속도 개선 및 폴더 뷰어 기능 반영',
  },
  {
    id: 'notice-3',
    badge: '보안 공지',
    title: '4분기 권한 등급별 열람 점검',
    subtitle: '각 본부 담당자는 12월 12일까지 권한 확인 요망',
  },
];

export const INITIAL_BOARD_POSTS: BoardPost[] = [
  {
    id: 'post-1',
    category: '공지',
    title: '연말 시스템 점검 및 서비스 일시 중단 안내',
    content:
      '안정적인 서비스 운영과 인프라 보안 패치 적용을 위해 12월 5일(금) 22:00부터 12월 6일(토) 02:00까지 정기 점검이 진행됩니다. 점검 시간 동안 문서 업로드 및 검색 기능이 일시 중단되오니 업무에 참고 부탁드립니다.',
    author: '운영팀',
    date: '12-06',
    views: 248,
    pinned: true,
    bookmarked: false,
    comments: [
      {
        id: 'c-1',
        author: '김철수',
        date: '12-06',
        text: '확인했습니다. 점검 전 업로드 작업 마무리하겠습니다.',
      },
    ],
  },
  {
    id: 'post-2',
    category: '업무',
    title: 'AION v2.4 배포 관련 안내',
    content:
      '금주 AION v2.4 버전이 정식 배포되었습니다. 주요 변경 사항으로는 문서 폴더 트리 3D 탐색, 빠른 파일 업로드, 그리고 권한별 AI 출처 기반 검색 정확도 향상이 포함되어 있습니다.',
    author: '개발팀',
    date: '12-05',
    views: 132,
    bookmarked: false,
    comments: [],
  },
  {
    id: 'post-3',
    category: '자료',
    title: 'IP-MPLS 기능 개선 가이드 (v2.4)',
    content:
      '코어망 IP-MPLS 트래픽 분산 및 장애 절체 기준이 업데이트되었습니다. 현장 수행팀 및 인프라 담당자분들은 최신 가이드라인을 기준으로 장비 설정값을 점검해 주세요.',
    author: '인프라팀',
    date: '12-04',
    views: 306,
    bookmarked: true,
    comments: [
      {
        id: 'c-2',
        author: '박지훈',
        date: '12-04',
        text: '정리 감사합니다. ICT 프로젝트 망 구성도에도 반영하겠습니다.',
      },
    ],
  },
  {
    id: 'post-4',
    category: 'Q&A',
    title: '대시보드 위젯 설정 관련 문의드립니다.',
    content:
      '상단 설정에서 Room Ambience 색상을 변경했을 때 즐겨찾기 문서함과 게시판 위젯 색상도 함께 동기화되는지 궁금합니다. 팀원들과 동일한 테마로 맞추고 싶습니다.',
    author: '김지훈',
    date: '12-03',
    views: 58,
    bookmarked: false,
    comments: [
      {
        id: 'c-3',
        author: '운영팀',
        date: '12-03',
        text: '네, 상단 컬러 휠에서 선택한 테마가 모든 위젯 포인트 컬러에 즉시 반영됩니다.',
      },
    ],
  },
  {
    id: 'post-5',
    category: '자유',
    title: '올해의 개발자 컨퍼런스 후기 공유해요!',
    content:
      '공간 컴퓨팅 UI와 기업용 AI 문서 검색 세션이 특히 인상 깊었습니다. 정리한 발표 요약 노트는 자료실 폴더에도 올려두었으니 관심 있으신 분들 편하게 봐주세요.',
    author: '이수진',
    date: '12-02',
    views: 97,
    bookmarked: false,
    comments: [],
  },
  {
    id: 'post-6',
    category: '업무',
    title: '2026년 1분기 프로젝트 산출물 등록 기준 안내',
    content:
      '신규 착수 프로젝트부터 시험성적서, 망 구성도, 준공 문서 등 필수 산출물은 문서 유형 태그를 지정해 업로드해 주시기 바랍니다.',
    author: 'PMO',
    date: '12-01',
    views: 184,
    bookmarked: true,
    comments: [],
  },
  {
    id: 'post-7',
    category: '자료',
    title: '신규 입사자 사내 문서함 사용 매뉴얼',
    content:
      '권한 등급(Lv.1~Lv.7)별 열람 범위와 AI 챗봇 출처 검증 활용법을 한눈에 볼 수 있는 온보딩 가이드입니다.',
    author: '경영지원팀',
    date: '11-29',
    views: 215,
    bookmarked: false,
    comments: [],
  },
  {
    id: 'post-8',
    category: '업무',
    title: '제안서 자동 생성 스튜디오 템플릿 v3 업데이트',
    content:
      'AX 연구소에서 제안서 생성 스튜디오의 장표 미리보기 및 문서함 즉시 등록 기능을 반영했습니다. 생성된 제안서를 클릭 한 번으로 사내 문서함에 등록해 팀원과 공유할 수 있습니다.',
    author: '안현정',
    date: '11-27',
    views: 164,
    bookmarked: true,
    comments: [],
  },
  {
    id: 'post-9',
    category: '자료',
    title: '한국철도공사 IP-MPLS 제안서 표준 장표 모음',
    content:
      '철도 전송망 구축 사업 제안 시 자주 활용되는 망 이중화, 무중단 절체, OTDR 감시 구성도 표준 장표를 정리해 공유드립니다.',
    author: '네트워크팀',
    date: '11-25',
    views: 279,
    bookmarked: false,
    comments: [],
  },
  {
    id: 'post-10',
    category: 'Q&A',
    title: '권한 등급 Lv.2 이상 기술자료 열람 신청 방법',
    content:
      '타 본부 프로젝트의 시험성적서나 보안 아키텍처 문서를 열람해야 할 때 부서장 승인 요청을 어디서 진행하면 되는지 문의드립니다.',
    author: '최민수',
    date: '11-22',
    views: 83,
    bookmarked: false,
    comments: [],
  },
  {
    id: 'post-11',
    category: '공지',
    title: '사내 정보보호 및 외부 반출 문서 워터마크 의무화',
    content:
      '보안 등급이 지정된 제안서 및 기술자료를 외부 발주처로 송부할 경우 반드시 최신 표준 워터마크를 적용해 주시기 바랍니다.',
    author: '정보보안팀',
    date: '11-19',
    views: 312,
    bookmarked: false,
    comments: [],
  },
  {
    id: 'post-12',
    category: '자유',
    title: '12월 AX 연구소 기술 세미나 참석자 모집',
    content:
      '사내 RAG 검색 고도화와 멀티에이전트 UI 적용 사례를 주제로 가벼운 점심 세미나를 진행합니다. 관심 있으신 분들은 댓글로 신청해 주세요!',
    author: 'AX 연구소',
    date: '11-15',
    views: 118,
    bookmarked: false,
    comments: [],
  },
];

export const INITIAL_BOARD_STATE: BoardWidgetState = {
  posts: INITIAL_BOARD_POSTS,
  query: '',
  sortBy: 'latest',
  bookmarkOnly: false,
  categoryFilter: '전체',
  currentPage: 1,
  noticeIndex: 0,
  selectedPostId: null,
  isComposing: false,
  editingPostId: null,
  draftCategory: '업무',
  draftTitle: '',
  draftContent: '',
  draftAnonymous: false,
  draftComment: '',
  myCommentCount: 3,
};
