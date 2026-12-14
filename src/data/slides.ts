import type {
  ArchiveDocument,
  PermissionLevelId,
} from '../types/bedroom';

export type SlideType =
  | 'architecture_diagram'
  | 'timeline'
  | 'process_diagram'
  | 'dashboard'
  | 'table'
  | 'text';

export type SlideEquipment =
  | 'IP-MPLS'
  | 'PTN/전송망'
  | 'NMS/관제'
  | '보안/방화벽'
  | '클라우드/DR'
  | 'T-SDN'
  | '공통/사업관리';

export type SlideVisualTemplate =
  | 'cutover_timeline'
  | 'network_arch'
  | 'dark_cover'
  | 'process_flow'
  | 'nms_dashboard'
  | 'gantt_schedule'
  | 'security_layers'
  | 'org_chart'
  | 'metrics_grid'
  | 'comparison_table';

export interface SlideItem {
  id: string;
  title: string;
  subtitle: string;
  client: string;
  year: number;
  fileName: string;
  pageNumber: number;
  slideType: SlideType;
  equipment: SlideEquipment;
  visualTemplate: SlideVisualTemplate;
  accentHex: string;
  keywords: string[];
  bullets: string[];
  baseScore: number;
  isUserAdded?: boolean;
}

export const SLIDE_TYPES: Array<{ id: '전체' | SlideType; label: string }> = [
  { id: '전체', label: '유형 전체' },
  { id: 'architecture_diagram', label: '아키텍처 구성도' },
  { id: 'timeline', label: '일정 · 단계 (Timeline)' },
  { id: 'process_diagram', label: '절차 · 프로세스' },
  { id: 'dashboard', label: '관제 대시보드' },
  { id: 'table', label: '비교표 · 실적표' },
  { id: 'text', label: '전략 · 요약 장표' },
];

export const SLIDE_EQUIPMENTS: Array<'전체' | SlideEquipment> = [
  '전체',
  'IP-MPLS',
  'PTN/전송망',
  'NMS/관제',
  '보안/방화벽',
  '클라우드/DR',
  'T-SDN',
  '공통/사업관리',
];

export const SLIDE_YEARS: Array<'전체' | number> = [
  '전체',
  2026,
  2025,
  2024,
  2023,
  2022,
  2020,
  2015,
];

export const EXAMPLE_QUERY_SETS: string[][] = [
  [
    '재해복구 이중화 방안',
    '농림축산검역본부 망구성도',
    '최근 IP-MPLS 목표 구성도',
    '국가정보통신망 전송장비 소개',
  ],
  [
    '4. 무중단 서비스 전환',
    '2023년 국세청 관제 대시보드',
    'T-SDN 기반 회선정보 관리',
    'RCA 장애분석 및 유지보수 방안',
  ],
  [
    '전송망 구축 일정표',
    '통합관제 NMS 연동 방안',
    '사업 수행 실적 및 회사 소개',
    '보안 대책 및 제로트러스트 구성',
  ],
];

export const RECOMMENDED_KEYWORDS: string[] = [
  'NMS 연동 구성도',
  '전송망 관제',
  '망 이중화 구성',
  '보안 대책',
  '구축 일정',
  '회선정보 관리',
  'T-SDN',
  'RCA 장애분석',
  '품질 정보 시스템',
  '아키텍처 구성도',
  '회사 소개',
  '사업 수행 실적',
  '유지보수 방안',
  '조직도',
];

export const INITIAL_SLIDES: SlideItem[] = [
  {
    id: 'sl-01',
    title: '4. 무중단 서비스 전환방안',
    subtitle: '이중화 절체 기반 기존망-신규망 무중단 마이그레이션 시나리오',
    client: '인천광역시',
    year: 2020,
    fileName: '제3권 기술부문 본보고서 III. 시공계획.pptx',
    pageNumber: 20,
    slideType: 'architecture_diagram',
    equipment: 'IP-MPLS',
    visualTemplate: 'network_arch',
    accentHex: '#2563eb',
    keywords: ['무중단', '서비스', '전환', '이중화', '절체', '망구성도', '시공계획', '인천광역시'],
    bullets: [
      '병행 운용(Parallel Run) 구간 구성으로 50ms 이내 절체 보장',
      '사전 회선 검증 및 Rollback 자동화 스크립트 적용',
      '국사별 야간 Cut-over 전담반 및 실시간 모니터링 체계 가동',
    ],
    baseScore: 0.91,
  },
  {
    id: 'sl-02',
    title: '4. 무중단 서비스 전환',
    subtitle: '핵심 거점 국사 단계별 트래픽 우회 및 무중단 전환 절차',
    client: '행정안전부',
    year: 2022,
    fileName: '0221_IV. 사업수행 계획_4. 무중단서비스전환_v3.pptx',
    pageNumber: 8,
    slideType: 'timeline',
    equipment: 'PTN/전송망',
    visualTemplate: 'cutover_timeline',
    accentHex: '#0284c7',
    keywords: ['무중단', '서비스', '전환', '사업수행', '전송망', '트래픽', '절체'],
    bullets: [
      '1단계: 신규 백본 장비 선구축 및 단위/연동 시험 완료',
      '2단계: 예비 회선 우선 절체 후 패킷 손실률 0% 검증',
      '3단계: 주 회선 무중단 전환 및 구 장비 철거 완료',
    ],
    baseScore: 0.94,
  },
  {
    id: 'sl-03',
    title: '4. 무중단 서비스 전환 (STN 구간)',
    subtitle: 'STN 백본 링 토폴로지 기반 자동 보호절체 및 전환 검증',
    client: '기상청',
    year: 2022,
    fileName: '기상청_IV. 사업수행 계획_95p_0315(STN).pptx',
    pageNumber: 90,
    slideType: 'timeline',
    equipment: 'PTN/전송망',
    visualTemplate: 'cutover_timeline',
    accentHex: '#0ea5e9',
    keywords: ['무중단', '서비스', '전환', '기상청', 'STN', '사업계획', '전송망'],
    bullets: [
      '기상 관측 데이터 실시간 유실 방지를 위한 Dual-Homing 구성',
      '절체 전/후 지연시간(Latency) 및 지터 자동 비교 리포트',
      '현장/상황실 2원화 비상 대응 핫라인 운영',
    ],
    baseScore: 0.89,
  },
  {
    id: 'sl-04',
    title: '4. 무중단 서비스 전환 (위드아이에스 표준안)',
    subtitle: '사전 모의훈련 및 체크리스트 기반 무결점 서비스 전환 모델',
    client: '조달청',
    year: 2023,
    fileName: 'IV. 사업수행 계획_100p_0322_위드아이에스.pptx',
    pageNumber: 98,
    slideType: 'timeline',
    equipment: 'IP-MPLS',
    visualTemplate: 'process_flow',
    accentHex: '#3b82f6',
    keywords: ['무중단', '서비스', '전환', '사업계획', '표준안', '체크리스트'],
    bullets: [
      'D-7 사전 리허설 및 트래픽 미러링 정합성 테스트',
      'D-Day 단계별 Go/No-Go 의사결정 게이트 운영',
      '전환 직후 72시간 집중 안정화 관제 수행',
    ],
    baseScore: 0.87,
  },
  {
    id: 'sl-05',
    title: '4. 무중단 서비스 전환 프로세스',
    subtitle: '광전송망 회선 절체 및 장애 발생 시 즉시 복구(Fallback) 흐름도',
    client: '한국수자원공사',
    year: 2015,
    fileName: 'III 사업수행 기술 부분_4. 무중단서비스.pptx',
    pageNumber: 12,
    slideType: 'process_diagram',
    equipment: 'PTN/전송망',
    visualTemplate: 'process_flow',
    accentHex: '#0d9488',
    keywords: ['무중단', '서비스', '한국수자원공사', '프로세스', '복구', '전송망'],
    bullets: [
      '수자원 원격 제어망(SCADA) 전용 우회 경로 사전 확보',
      '광신호 레벨(-dBm) 실시간 계측 후 단계적 패치 전환',
      '전환 완료 확인서 자동 생성 및 발주처 즉시 보고',
    ],
    baseScore: 0.84,
  },
  {
    id: 'sl-06',
    title: '03 무중단 전환 추진전략',
    subtitle: '국내 최다 PTN 망 전환 경험 기반의 중단없는 서비스 전환 전략',
    client: '롯데그룹',
    year: 2024,
    fileName: '설명회_KT_발표본_롯데정보통신.pptx',
    pageNumber: 22,
    slideType: 'text',
    equipment: 'PTN/전송망',
    visualTemplate: 'dark_cover',
    accentHex: '#dc2626',
    keywords: ['무중단', '전환', '추진전략', '롯데그룹', 'PTN', '발표본'],
    bullets: [
      '전 계열사 140여 거점 무중단 PTN 전환 레퍼런스 보유',
      '업무 시간 외 초단시간 절체(평균 18ms) 달성 노하우',
      '전담 마이그레이션 엔지니어링 조직 상시 투입',
    ],
    baseScore: 0.86,
  },
  {
    id: 'sl-07',
    title: '재해복구(DR) 액티브-액티브 이중화 방안',
    subtitle: '주센터-재해복구센터 간 실시간 동기화 및 자동 페일오버 아키텍처',
    client: '국세청',
    year: 2024,
    fileName: '2024_국세청_차세대_DR_이중화_제안서.pptx',
    pageNumber: 34,
    slideType: 'architecture_diagram',
    equipment: '클라우드/DR',
    visualTemplate: 'network_arch',
    accentHex: '#4f46e5',
    keywords: ['재해복구', '이중화', '방안', 'DR', '망 이중화 구성', '액티브', '국세청'],
    bullets: [
      'RPO 0초 / RTO 15분 이내 목표 달성 이중화 토폴로지',
      'DWDM 광전송 전용회선 이중 경로 및 자동 경로 우회',
      '정기 모의 재해복구 훈련 자동화 시나리오 내장',
    ],
    baseScore: 0.93,
  },
  {
    id: 'sl-08',
    title: '농림축산검역본부 전국 지부 망 구성도',
    subtitle: '본부-지역본부-사무소 3계층 계위형 백본 및 액세스 망 구성',
    client: '농림축산검역본부',
    year: 2023,
    fileName: '농림축산검역본부_국가망_고도화_기술제안서.pptx',
    pageNumber: 15,
    slideType: 'architecture_diagram',
    equipment: 'IP-MPLS',
    visualTemplate: 'network_arch',
    accentHex: '#059669',
    keywords: ['농림축산검역본부', '망구성도', '아키텍처 구성도', '이중화', '백본'],
    bullets: [
      '김천 본부 코어 스위치 Active-Active 이중화 및 전국 6개 지역본부 연동',
      '검역 현장 무선 단말용 보안 VPN 터널링 및 VLAN 격리',
      '중앙 집중형 정책 배포 및 트래픽 가시성 확보',
    ],
    baseScore: 0.92,
  },
  {
    id: 'sl-09',
    title: '최근 IP-MPLS 목표 망 구성도',
    subtitle: 'Segment Routing(SR-MPLS) 기반 차세대 초고속 백본 목표 아키텍처',
    client: '국가정보자원관리원',
    year: 2025,
    fileName: '2025_차세대_IP-MPLS_목표구성도_설계서.pptx',
    pageNumber: 11,
    slideType: 'architecture_diagram',
    equipment: 'IP-MPLS',
    visualTemplate: 'network_arch',
    accentHex: '#2563eb',
    keywords: ['IP-MPLS', '목표 구성도', '아키텍처 구성도', '망 이중화 구성', 'SR-MPLS'],
    bullets: [
      'PE-P 코어 구간 400G 광트렁크 및 TI-LFA 50ms 미만 고속 복구',
      'L3VPN / EVPN 서비스 슬라이싱을 통한 기관별 논리 망 분리',
      'SDN 컨트롤러 연동을 통한 실시간 트래픽 엔지니어링(TE)',
    ],
    baseScore: 0.95,
  },
  {
    id: 'sl-10',
    title: '국가정보통신망 차세대 전송장비 소개',
    subtitle: '대용량 MSPP/PTN/ROADM 전송장비 라인업 및 주요 제원 비교',
    client: '한국지능정보사회진흥원(NIA)',
    year: 2025,
    fileName: '국가정보통신망_전송장비_제안_소개자료.pptx',
    pageNumber: 6,
    slideType: 'table',
    equipment: 'PTN/전송망',
    visualTemplate: 'comparison_table',
    accentHex: '#0284c7',
    keywords: ['국가정보통신망', '전송장비', '소개', 'PTN', 'ROADM', '전송망'],
    bullets: [
      '최대 12.8Tbps 스위칭 용량 및 저전력 친환경 섀시 설계',
      '국정원 보안기능확인서 및 K-ICT 장비 인증 규격 충족',
      '제어부/전원부/스위치패브릭 완전 1+1 하드웨어 이중화',
    ],
    baseScore: 0.90,
  },
  {
    id: 'sl-11',
    title: '2023년 국세청 통합관제 대시보드',
    subtitle: '전국 세무서 회선 상태·트래픽 임계치·경보 현황 실시간 관제 화면',
    client: '국세청',
    year: 2023,
    fileName: '2023_국세청_통합관제_고도화_제안서.pptx',
    pageNumber: 42,
    slideType: 'dashboard',
    equipment: 'NMS/관제',
    visualTemplate: 'nms_dashboard',
    accentHex: '#0ea5e9',
    keywords: ['국세청', '관제', '대시보드', 'NMS', '전송망 관제', '통합관제', '품질 정보 시스템'],
    bullets: [
      '전국 133개 세무서 회선 가용률(99.99%) GIS 맵 실시간 시각화',
      '장애 등급별(Critical/Major/Minor) 원클릭 드릴다운 분석',
      '연말정산·부가세 신고 피크 기간 자동 트래픽 이상징후 탐지',
    ],
    baseScore: 0.95,
  },
  {
    id: 'sl-12',
    title: '통합관제 NMS 연동 구성도',
    subtitle: '이기종 전송·네트워크 장비 SNMP/NETCONF/gRPC 표준 연동 아키텍처',
    client: '한국전력공사',
    year: 2025,
    fileName: '통합관제_NMS_연동방안_아키텍처_v2.pptx',
    pageNumber: 18,
    slideType: 'architecture_diagram',
    equipment: 'NMS/관제',
    visualTemplate: 'network_arch',
    accentHex: '#6366f1',
    keywords: ['NMS 연동 구성도', '통합관제', 'NMS', '연동 방안', '아키텍처 구성도', '전송망 관제'],
    bullets: [
      'SNMPv3, Syslog, Streaming Telemetry(gRPC) 멀티 프로토콜 수집기',
      '상위 ITSM·장애전파(SMS/카카오톡) 시스템 양방향 REST API 연계',
      '수집 서버 이중화 및 초당 50,000건 이벤트 무손실 처리',
    ],
    baseScore: 0.94,
  },
  {
    id: 'sl-13',
    title: '전송망 통합 관제 및 장애 예측 체계',
    subtitle: '광레벨·CRC 에러 추세 분석을 통한 선제적 예방보전(Proactive) 관제',
    client: 'KT 엔터프라이즈',
    year: 2025,
    fileName: '전송망_통합관제_운영고도화_제안.pptx',
    pageNumber: 29,
    slideType: 'dashboard',
    equipment: 'NMS/관제',
    visualTemplate: 'nms_dashboard',
    accentHex: '#0891b2',
    keywords: ['전송망 관제', '관제', 'NMS', '품질 정보 시스템', '장애 예측', '전송망'],
    bullets: [
      '광모듈(SFP/QSFP) Tx/Rx 광파워 열화 추이 사전 경보',
      'E2E 회선 구간별 SLA 품질 지표(지연·손실·가용성) 자동 산출',
      '관제원 맞춤형 토폴로지 뷰 및 자동 보고서 발행',
    ],
    baseScore: 0.91,
  },
  {
    id: 'sl-14',
    title: 'T-SDN 기반 자동화 제어 아키텍처',
    subtitle: '개방형 OpenFlow/NETCONF 기반 다벤더 광전송망 중앙 제어 구조',
    client: '한국통신사업자연합회',
    year: 2025,
    fileName: '차세대_T-SDN_제어플랫폼_구축제안.pptx',
    pageNumber: 14,
    slideType: 'architecture_diagram',
    equipment: 'T-SDN',
    visualTemplate: 'network_arch',
    accentHex: '#7c3aed',
    keywords: ['T-SDN', 'SDN', '아키텍처 구성도', '전송망', '자동화', '회선정보 관리'],
    bullets: [
      '멀티벤더 전송장비 단일 추상화 모델(TAPI) 기반 통합 제어',
      '클릭 한 번으로 E2E 최적 경로 자동 계산 및 프로비저닝(3분 이내)',
      '링크 장애 발생 시 가용 대역폭 기반 동적 경로 재설정',
    ],
    baseScore: 0.93,
  },
  {
    id: 'sl-15',
    title: '회선정보 통합 관리 및 선번장 자동화',
    subtitle: '물리 포트·논리 회선·상면 실장 정보의 실시간 동기화 DB 관리',
    client: '국방통합데이터센터',
    year: 2024,
    fileName: '회선정보관리_선번장자동화_시스템_제안서.pptx',
    pageNumber: 24,
    slideType: 'dashboard',
    equipment: 'NMS/관제',
    visualTemplate: 'metrics_grid',
    accentHex: '#2563eb',
    keywords: ['회선정보 관리', '선번장', '자산관리', 'NMS', 'T-SDN', '전송망'],
    bullets: [
      '장비 실장도-포트-패치패널-고객 회선 전 구간 자동 매핑',
      '유휴 포트 및 중복 할당 회선 자동 검출 리포트 제공',
      '변경 이력 감사 추적 및 엑셀/PDF 원클릭 산출물 출력',
    ],
    baseScore: 0.90,
  },
  {
    id: 'sl-16',
    title: 'AI 기반 RCA 장애 근본원인 분석',
    subtitle: '연관 경보 상관분석(Correlation)을 통한 1차 원인 노드 자동 식별',
    client: '신한금융그룹',
    year: 2026,
    fileName: 'AION_RCA_지능형장애분석_제안서_2026.pptx',
    pageNumber: 31,
    slideType: 'process_diagram',
    equipment: 'NMS/관제',
    visualTemplate: 'process_flow',
    accentHex: '#9333ea',
    keywords: ['RCA 장애분석', '장애분석', 'AI', '관제', 'NMS', '상관분석'],
    bullets: [
      '수백 건의 파생 알람을 토폴로지 그래프로 압축해 단일 근본원인 도출',
      '과거 유사 장애 조치 이력 자동 추천으로 MTTR 62% 단축',
      '장애 영향권(고객·서비스·회선) 즉시 산출 및 보고서 자동 작성',
    ],
    baseScore: 0.94,
  },
  {
    id: 'sl-17',
    title: '품질 정보 시스템(SQM) SLA 지표 관리',
    subtitle: '기관별·회선별 가용률, 지연, 패킷손실 실시간 측정 및 SLA 정산',
    client: '우정사업본부',
    year: 2024,
    fileName: '품질정보시스템_SQM_구축방안_제안.pptx',
    pageNumber: 27,
    slideType: 'dashboard',
    equipment: 'NMS/관제',
    visualTemplate: 'nms_dashboard',
    accentHex: '#0284c7',
    keywords: ['품질 정보 시스템', 'SLA', '품질', '관제', '대시보드', 'NMS'],
    bullets: [
      'TWAMP/Y.1731 기반 마이크로초 단위 E2E 전송 품질 정밀 계측',
      '월간·분기별 SLA 달성률 자동 집계 및 임계치 초과 사전 알림',
      '발주처 전용 품질 포털 및 커스텀 리포트 다운로드 지원',
    ],
    baseScore: 0.89,
  },
  {
    id: 'sl-18',
    title: '제로트러스트 기반 망 보안 대책',
    subtitle: '접근통제·구간암호화·권한별 감사로그를 포함한 다계층 보안 아키텍처',
    client: '금융결제원',
    year: 2025,
    fileName: '2025_통합망_정보보호_보안대책_제안서.pptx',
    pageNumber: 46,
    slideType: 'architecture_diagram',
    equipment: '보안/방화벽',
    visualTemplate: 'security_layers',
    accentHex: '#0f766e',
    keywords: ['보안 대책', '보안', '제로트러스트', '방화벽', '암호화', '아키텍처 구성도'],
    bullets: [
      '국정원 검증필 KCMVP 암호모듈 기반 전 구간 전송 데이터 암호화',
      '관리자 MFA 2차 인증 및 RBAC 7단계 최소권한 접근통제 적용',
      'SIEM/SOAR 연동 실시간 침해위협 탐지 및 자동 격리 대응',
    ],
    baseScore: 0.93,
  },
  {
    id: 'sl-19',
    title: '전송망 구축 전체 추진 일정표 (WBS)',
    subtitle: '착수·설계·장비납품·구축·시험·무중단전환·준공 8개월 마스터 공정표',
    client: '국토교통부',
    year: 2025,
    fileName: '2025_전송망_고도화_사업수행계획서.pptx',
    pageNumber: 54,
    slideType: 'timeline',
    equipment: '공통/사업관리',
    visualTemplate: 'gantt_schedule',
    accentHex: '#2563eb',
    keywords: ['구축 일정', '일정표', '전송망 구축 일정표', '사업계획', 'WBS', '공정표'],
    bullets: [
      'M+1~M+2: 현장 실사, 상세 설계 및 장비 발주 완료',
      'M+3~M+5: 전국 거점 장비 설치, 연동 시험 및 보안 점검',
      'M+6~M+8: 단계별 무중단 서비스 전환, 안정화 및 최종 준공',
    ],
    baseScore: 0.95,
  },
  {
    id: 'sl-20',
    title: '체계적 유지보수 및 24×365 운영 지원 방안',
    subtitle: '정기 예방점검, 장애 등급별 대응 SLA, 예비품 거점 확보 계획',
    client: '국민건강보험공단',
    year: 2025,
    fileName: '유지보수_운영지원_표준제안서_2025.pptx',
    pageNumber: 63,
    slideType: 'process_diagram',
    equipment: '공통/사업관리',
    visualTemplate: 'process_flow',
    accentHex: '#1d4ed8',
    keywords: ['유지보수 방안', '유지보수', '운영지원', 'SLA', '장애대응'],
    bullets: [
      '전국 6개 권역 유지보수 센터 및 핵심 예비품(Spare) 10% 상시 비축',
      '중대 장애 30분 이내 원격 착수 · 2시간 이내 현장 출동 복구 보장',
      '월 1회 정기 점검 리포트 및 분기별 운용자 기술이전 교육 실시',
    ],
    baseScore: 0.91,
  },
  {
    id: 'sl-21',
    title: '회사 소개 및 핵심 기술 역량',
    subtitle: '통신망 통합관제·AI 기반 인프라 자동화 선도 기업 개요 및 연혁',
    client: '공통 제안 템플릿',
    year: 2026,
    fileName: '2026_회사소개서_표준제안_마스터.pptx',
    pageNumber: 3,
    slideType: 'text',
    equipment: '공통/사업관리',
    visualTemplate: 'metrics_grid',
    accentHex: '#334155',
    keywords: ['회사 소개', '기업개요', '기술역량', '특허', '인증'],
    bullets: [
      '공공·금융·통신 436개 파트너사와 함께한 1,046건 프로젝트 수행 역량',
      'GS인증 1등급, ISO 9001/27001, AI 관제 핵심 특허 18건 보유',
      '전송망·IP-MPLS·T-SDN·클라우드 통합 관제 자체 원천 솔루션 확보',
    ],
    baseScore: 0.90,
  },
  {
    id: 'sl-22',
    title: '주요 사업 수행 실적 (공공 · 통신 · 금융)',
    subtitle: '최근 3개년 국가망·통합관제·무중단 전환 대표 레퍼런스 요약표',
    client: '공통 제안 템플릿',
    year: 2026,
    fileName: '2026_사업수행실적_레퍼런스_종합.pptx',
    pageNumber: 7,
    slideType: 'table',
    equipment: '공통/사업관리',
    visualTemplate: 'comparison_table',
    accentHex: '#0f172a',
    keywords: ['사업 수행 실적', '수행실적', '레퍼런스', '회사 소개', '구축사례'],
    bullets: [
      '국가융합망 통합관제 고도화 및 AI 이상탐지 체계 구축 완료',
      '국세청·기상청·한국수자원공사 전국 전송망 무중단 전환 성공',
      '금융권 핵심 백본 IP-MPLS 및 DR 이중화 다수 수행',
    ],
    baseScore: 0.92,
  },
  {
    id: 'sl-23',
    title: '사업 수행 조직도 및 투입 인력 구성',
    subtitle: 'PMO·설계·구축·관제연동·품질보증(QA) 전담 수행 체계',
    client: '공통 제안 템플릿',
    year: 2026,
    fileName: '2026_사업수행계획_조직도_투입계획.pptx',
    pageNumber: 49,
    slideType: 'architecture_diagram',
    equipment: '공통/사업관리',
    visualTemplate: 'org_chart',
    accentHex: '#475569',
    keywords: ['조직도', '수행조직', '투입인력', '사업계획', 'PMO'],
    bullets: [
      '특급 기술사급 PM 총괄 하에 설계/전환/NMS/보안 4개 전문 분과 운영',
      '핵심 인력 전담 배치 및 비상 시 본사 R&D 연구소 즉시 기술지원',
      '발주처-주사업자-협력사 주간 공정회의 및 리스크 상시 관리',
    ],
    baseScore: 0.90,
  },
  {
    id: 'sl-24',
    title: '망 이중화 구성 및 경로 다양화 설계',
    subtitle: '광케이블 이원화 포설 및 코어-분배 계층 Full-Mesh 이중화 구조',
    client: '한국철도공사',
    year: 2024,
    fileName: '철도통신망_이중화_설계보고서.pptx',
    pageNumber: 16,
    slideType: 'architecture_diagram',
    equipment: 'IP-MPLS',
    visualTemplate: 'network_arch',
    accentHex: '#0369a1',
    keywords: ['망 이중화 구성', '이중화', '아키텍처 구성도', '재해복구', '광케이블'],
    bullets: [
      '단일 장애점(SPOF) 완전 제거를 위한 물리 경로 및 전원 2중화',
      'BFD + FRR 조합으로 50ms 이내 자동 우회 경로 전환 검증',
      '링크 부하 분산(ECMP)을 통한 평시 대역폭 활용률 극대화',
    ],
    baseScore: 0.91,
  },
];

export interface ScoredSlide extends SlideItem {
  score: number;
  matchedTerms: string[];
}

export function extractQueryTerms(query: string): string[] {
  return query
    .replace(/[?!.,·()\[\]]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 1);
}

export function searchAndScoreSlides(
  slides: SlideItem[],
  params: {
    aiQuery: string;
    keyword: string;
    slideType: '전체' | SlideType;
    equipment: '전체' | SlideEquipment;
    fileNameFilter: string;
    year: '전체' | number;
    similarToId: string | null;
    sortBy: 'relevance' | 'latest';
  }
): ScoredSlide[] {
  const combinedQuery = `${params.aiQuery} ${params.keyword}`.trim();
  const terms = extractQueryTerms(combinedQuery);
  const fileFilterLower = params.fileNameFilter.trim().toLowerCase();
  const anchorSlide = params.similarToId
    ? slides.find((s) => s.id === params.similarToId) ?? null
    : null;

  // Detect implicit year in natural language query (e.g. "2023년 국세청")
  const nlYearMatch = params.aiQuery.match(/(20\d{2})/);
  const nlYear = nlYearMatch ? Number(nlYearMatch[1]) : null;

  const scored: ScoredSlide[] = [];

  for (const slide of slides) {
    if (params.slideType !== '전체' && slide.slideType !== params.slideType) {
      continue;
    }
    if (params.equipment !== '전체' && slide.equipment !== params.equipment) {
      continue;
    }
    if (params.year !== '전체' && slide.year !== params.year) {
      continue;
    }
    if (
      fileFilterLower &&
      !slide.fileName.toLowerCase().includes(fileFilterLower)
    ) {
      continue;
    }

    const haystack = [
      slide.title,
      slide.subtitle,
      slide.client,
      String(slide.year),
      slide.fileName,
      slide.equipment,
      slide.slideType,
      ...slide.keywords,
      ...slide.bullets,
    ]
      .join(' ')
      .toLowerCase();

    let score = slide.baseScore * 0.52;
    const matchedTerms: string[] = [];

    if (anchorSlide) {
      if (slide.id === anchorSlide.id) {
        score = 0.99;
      } else {
        let overlap = 0;
        for (const kw of anchorSlide.keywords) {
          if (slide.keywords.includes(kw)) overlap++;
        }
        if (slide.slideType === anchorSlide.slideType) score += 0.16;
        if (slide.equipment === anchorSlide.equipment) score += 0.18;
        score += Math.min(0.32, overlap * 0.09);
      }
    }

    if (terms.length > 0) {
      let hitCount = 0;
      for (const rawTerm of terms) {
        const lower = rawTerm.toLowerCase();
        // Skip generic question helper particles
        if (['있어', '찾아줘', '보여줘', '알려줘', '관련', '최근'].includes(lower)) {
          continue;
        }
        const stripped = lower.replace(/(년|의|을|를|은|는|이|가|에|와|과)$/, '');
        const check = stripped.length >= 2 ? stripped : lower;
        if (haystack.includes(check)) {
          hitCount++;
          matchedTerms.push(rawTerm);
          if (slide.title.toLowerCase().includes(check)) score += 0.14;
          else if (slide.keywords.some((k) => k.toLowerCase().includes(check)))
            score += 0.11;
          else score += 0.07;
        }
      }
      if (nlYear && slide.year === nlYear) {
        score += 0.12;
      }
      // If user typed a specific query and nothing matched at all, demote sharply
      if (hitCount === 0 && !anchorSlide) {
        continue;
      }
    }

    const finalScore = Number(Math.min(0.98, Math.max(0.62, score)).toFixed(2));
    scored.push({
      ...slide,
      score: finalScore,
      matchedTerms: Array.from(new Set(matchedTerms)),
    });
  }

  // Fallback: if strict query returned 0 slides, return closest top slides by baseScore
  if (scored.length === 0 && !anchorSlide && terms.length > 0) {
    return slides
      .slice(0, 8)
      .map((s) => ({
        ...s,
        score: Number((s.baseScore * 0.78).toFixed(2)),
        matchedTerms: [],
      }));
  }

  scored.sort((a, b) => {
    if (params.sortBy === 'latest') {
      if (b.year !== a.year) return b.year - a.year;
      return b.score - a.score;
    }
    if (b.score !== a.score) return b.score - a.score;
    return b.year - a.year;
  });

  return scored;
}

const SLIDE_AUTHORS = [
  '안현정',
  '박서연',
  '김도현',
  '이준혁',
  '최민수',
  '정수빈',
];

function inferSlideDocTypes(slidesInDeck: SlideItem[]): {
  primary: string;
  all: string[];
} {
  const combined = slidesInDeck
    .map((s) => `${s.fileName} ${s.title} ${s.subtitle} ${s.keywords.join(' ')}`)
    .join(' ');
  const types: string[] = [];

  if (/제안|소개자료|회사소개|발표본/.test(combined)) types.push('제안서');
  if (/구성도|아키텍처|이중화/.test(combined)) types.push('망 구성도');
  if (/계획|전환/.test(combined)) types.push('계획서');
  if (/보고서|설계서/.test(combined)) types.push('보고서');
  if (/일정표|WBS|공정표/.test(combined)) {
    types.push('WBS');
    types.push('공정표');
  }
  if (/선번장/.test(combined)) types.push('선번장');
  if (
    slidesInDeck.some((s) => s.equipment !== '공통/사업관리') ||
    /기술|전송장비|관제|보안|SDN|MPLS/.test(combined)
  ) {
    types.push('기술자료');
  }

  if (types.length === 0) {
    types.push('제안서', '기술자료');
  }

  const deduped = Array.from(new Set(types));
  return { primary: deduped[0], all: deduped };
}

function inferDepartmentAndDivision(equipment: SlideEquipment): {
  department: string;
  division: string;
} {
  switch (equipment) {
    case 'NMS/관제':
      return { department: '관제솔루션팀', division: 'ICT사업본부' };
    case '보안/방화벽':
      return { department: '정보보호팀', division: '보안사업본부' };
    case '클라우드/DR':
      return { department: '클라우드아키텍처팀', division: 'ICT사업본부' };
    case 'T-SDN':
      return { department: 'SDN플랫폼팀', division: '기술연구소' };
    case '공통/사업관리':
      return { department: '제안기획팀', division: '사업전략본부' };
    case 'IP-MPLS':
    case 'PTN/전송망':
    default:
      return { department: '네트워크구축팀', division: '인프라사업본부' };
  }
}

/**
 * Converts PPTX slide search items (grouped by fileName) into ArchiveDocument entries
 * so every PPTX source deck shown in Slide Search is also browsable and searchable
 * in the Document Library (문서함) and Integrated Search (통합 검색).
 */
export function buildSlideArchiveDocuments(
  slides: SlideItem[]
): ArchiveDocument[] {
  const byFileName = new Map<string, SlideItem[]>();
  for (const slide of slides) {
    const key = slide.fileName.trim();
    if (!key) continue;
    const list = byFileName.get(key) ?? [];
    list.push(slide);
    byFileName.set(key, list);
  }

  const result: ArchiveDocument[] = [];
  let deckIdx = 0;

  byFileName.forEach((deckSlides, fileName) => {
    const first = deckSlides[0];
    const { primary, all } = inferSlideDocTypes(deckSlides);
    const { department, division } = inferDepartmentAndDivision(first.equipment);
    const cleanTitle = fileName
      .replace(/\.pptx?$/i, '')
      .replace(/_/g, ' ')
      .trim();

    const month = String(((deckIdx * 3 + 2) % 11) + 1).padStart(2, '0');
    const day = String(((deckIdx * 7 + 5) % 26) + 1).padStart(2, '0');
    const dateStr = `${first.year}-${month}-${day}`;

    const maxPage = Math.max(...deckSlides.map((s) => s.pageNumber), 12);
    const estMb = (4.2 + (maxPage % 35) * 0.45 + deckSlides.length * 0.9).toFixed(
      1
    );

    const minPermission: PermissionLevelId =
      first.equipment === '보안/방화벽' || first.client.includes('국방')
        ? 3
        : first.equipment === '공통/사업관리'
          ? 1
          : 2;

    const projectLabel =
      first.client === '공통 제안 템플릿'
        ? '사내 표준 제안 마스터 아카이브'
        : `${first.client} ${first.equipment} 고도화 사업`;

    const allBullets = deckSlides.flatMap((s) => s.bullets);
    const slideTypeLabelMap: Record<SlideType, string> = {
      architecture_diagram: '아키텍처 구성도',
      timeline: '일정 · 단계',
      process_diagram: '절차 · 프로세스',
      dashboard: '관제 대시보드',
      table: '비교표 · 실적표',
      text: '전략 · 요약',
    };

    result.push({
      id: `doc-ppt-${first.id}`,
      title: cleanTitle || first.title,
      author: SLIDE_AUTHORS[deckIdx % SLIDE_AUTHORS.length],
      content: `${first.subtitle} · ${first.client} (${first.equipment})`,
      docType: primary,
      docTypes: all,
      date: dateStr,
      minPermission,
      fileFormat: 'PPTX',
      fileSize: `${estMb} MB`,
      fileName,
      summary: `${first.client} 대상「${first.title}」발표 및 제안용 PPTX 원본 문서입니다. ${first.subtitle}. 주요 키워드: ${first.keywords.slice(0, 5).join(', ')}.`,
      project: projectLabel,
      department,
      division,
      docCode: `DOC-PPT-${first.year}-${String(deckIdx + 1).padStart(3, '0')}`,
      sourceSlideIds: deckSlides.map((s) => s.id),
      isUserUpload: deckSlides.some((s) => s.isUserAdded),
      previewSections: [
        {
          heading: '1. 핵심 발표 내용 요약',
          body: allBullets.slice(0, 4).join(' / '),
        },
        {
          heading: '2. 색인된 대표 장표 목록',
          body: `장표 검색 엔진에 자동 색인된 ${deckSlides.length}건의 대표 장표 정보입니다.`,
          table: {
            headers: ['페이지', '장표 제목', '장비·분야', '장표 유형'],
            rows: deckSlides.map((s) => [
              `p.${s.pageNumber}`,
              s.title,
              s.equipment,
              slideTypeLabelMap[s.slideType],
            ]),
          },
        },
      ],
    });

    deckIdx++;
  });

  return result;
}

