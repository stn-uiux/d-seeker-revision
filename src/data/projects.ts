export type ProjectCategory =
  | '상품매출'
  | '제품매출'
  | '용역서비스매출'
  | '공통업무'
  | '공사매출'
  | '추진사업';

export type ProjectDepartment =
  | 'CEO'
  | '경영기획실'
  | '경영지원실'
  | 'DX 연구소'
  | 'AX 연구소'
  | '전략기획본부'
  | '영업1본부'
  | '영업2본부'
  | '영업3본부'
  | 'ICT사업본부'
  | '기술본부'
  | '자문'
  | '영업4본부'
  | 'CTO';

export type ProjectStatus = '진행' | '완료' | '대기/보류';

export interface ProjectAdminMember {
  id: string;
  name: string;
  rank: string;
  department: ProjectDepartment;
  avatarUrl: string;
}

export const CURRENT_USER_PROJECT_ADMIN: ProjectAdminMember = {
  id: 'current-user',
  name: '안현정',
  rank: '연구원',
  department: 'AX 연구소',
  avatarUrl: '/assets/avatars/avatar-01.png',
};

export const PROJECT_ADMIN_CANDIDATES: ProjectAdminMember[] = [
  CURRENT_USER_PROJECT_ADMIN,
  {
    id: 'adm-02',
    name: '김도현',
    rank: '팀장',
    department: 'ICT사업본부',
    avatarUrl: '/assets/avatars/avatar-02.png',
  },
  {
    id: 'adm-03',
    name: '이서연',
    rank: '책임',
    department: 'DX 연구소',
    avatarUrl: '/assets/avatars/avatar-03.png',
  },
  {
    id: 'adm-04',
    name: '정성현',
    rank: '선임',
    department: '영업3본부',
    avatarUrl: '/assets/avatars/avatar-04.png',
  },
  {
    id: 'adm-05',
    name: '박민석',
    rank: '책임',
    department: '기술본부',
    avatarUrl: '/assets/avatars/avatar-05.png',
  },
  {
    id: 'adm-06',
    name: '윤수진',
    rank: '사원',
    department: 'AX 연구소',
    avatarUrl: '/assets/avatars/avatar-06.png',
  },
  {
    id: 'adm-07',
    name: '최지훈',
    rank: '팀장',
    department: '영업1본부',
    avatarUrl: '/assets/avatars/avatar-07.png',
  },
  {
    id: 'adm-08',
    name: '강지혜',
    rank: '선임',
    department: '전략기획본부',
    avatarUrl: '/assets/avatars/avatar-08.png',
  },
  {
    id: 'adm-09',
    name: '한태우',
    rank: '실장',
    department: '경영기획실',
    avatarUrl: '/assets/avatars/avatar-09.png',
  },
  {
    id: 'adm-10',
    name: '오소희',
    rank: '사원',
    department: '영업2본부',
    avatarUrl: '/assets/avatars/avatar-10.png',
  },
];

export interface ProjectItem {
  id: string;
  name: string;
  code: string;
  category: ProjectCategory;
  department: ProjectDepartment;
  partnerName: string;
  manager: string;
  projectAdmins?: ProjectAdminMember[];
  status: ProjectStatus;
  isRepresentative: boolean;
  monitoringIncluded: boolean;
  isPublic: boolean;
  contractDate: string;
  contractStartDate: string;
  contractEndDate: string;
  maintenanceEndDate: string;
  registrar: string;
  registeredDate: string;
  memo: string;
  progress: number;
}

/**
 * Matches a project by name or project code:
 * - Case-insensitive partial match on name or code
 * - Supports hyphen-omitted code search (e.g. "s24s3038" matches "S-24-S3038")
 * - Trims leading/trailing whitespace
 */
export function matchesProjectQuery(
  name: string,
  code: string | undefined,
  rawQuery: string
): boolean {
  const trimmed = rawQuery.trim().toLowerCase();
  if (!trimmed) return true;
  if (name.toLowerCase().includes(trimmed)) return true;
  const compactQuery = trimmed.replace(/[-\s]/g, '');
  if (compactQuery && name.toLowerCase().replace(/\s+/g, '').includes(compactQuery)) {
    return true;
  }
  if (code) {
    const codeLower = code.toLowerCase();
    if (codeLower.includes(trimmed)) return true;
    if (compactQuery && codeLower.replace(/[-\s]/g, '').includes(compactQuery)) {
      return true;
    }
  }
  return false;
}

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  '상품매출',
  '제품매출',
  '용역서비스매출',
  '공통업무',
  '공사매출',
  '추진사업',
];

export const PROJECT_DEPARTMENTS: ProjectDepartment[] = [
  'CEO',
  '경영기획실',
  '경영지원실',
  'DX 연구소',
  'AX 연구소',
  '전략기획본부',
  '영업1본부',
  '영업2본부',
  '영업3본부',
  'ICT사업본부',
  '기술본부',
  '자문',
  '영업4본부',
  'CTO',
];

export const PROJECT_STATUSES: ProjectStatus[] = ['진행', '완료', '대기/보류'];

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function formatDate(year: number, month: number, day: number): string {
  const m = String(Math.min(12, Math.max(1, month))).padStart(2, '0');
  const d = String(Math.min(28, Math.max(1, day))).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

const CURATED_RECENT_PROJECTS: ProjectItem[] = [
  {
    id: 'prj-0001',
    name: '한국폴리텍대학 HCI 기술지원의 건',
    code: 'S-24-S3038',
    category: '용역서비스매출',
    department: '영업3본부',
    partnerName: '주식회사 엔큐컨설팅',
    manager: '정성현',
    status: '진행',
    isRepresentative: true,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2024-06-01',
    contractStartDate: '2024-06-01',
    contractEndDate: '2024-12-31',
    maintenanceEndDate: '2024-12-31',
    registrar: '정성현',
    registeredDate: '2026-11-30',
    memo: '—',
    progress: 72,
  },
  {
    id: 'prj-0002',
    name: 'AION v2.4 통합관제 플랫폼 고도화 사업',
    code: 'P-26-D1104',
    category: '제품매출',
    department: 'DX 연구소',
    partnerName: 'KT 주식회사',
    manager: '김도현',
    status: '진행',
    isRepresentative: true,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2026-01-12',
    contractStartDate: '2026-01-15',
    contractEndDate: '2026-12-20',
    maintenanceEndDate: '2027-12-20',
    registrar: '김도현',
    registeredDate: '2026-11-29',
    memo: '핵심 관제 엔진 2차 검수 예정',
    progress: 78,
  },
  {
    id: 'prj-0003',
    name: '국가융합망 IP-MPLS 백본 증설 및 연동 구축',
    code: 'C-26-I2041',
    category: '공사매출',
    department: 'ICT사업본부',
    partnerName: '한국정보통신공사',
    manager: '박지훈',
    status: '진행',
    isRepresentative: true,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2026-02-04',
    contractStartDate: '2026-02-10',
    contractEndDate: '2026-11-30',
    maintenanceEndDate: '2027-11-30',
    registrar: '박지훈',
    registeredDate: '2026-11-28',
    memo: '전국 14개 거점 코어 라우터 교체 완료',
    progress: 86,
  },
  {
    id: 'prj-0004',
    name: 'AI 기반 네트워크 이상탐지 및 자동복구 PoC',
    code: 'R-26-A0912',
    category: '추진사업',
    department: 'AX 연구소',
    partnerName: 'SK텔레콤 주식회사',
    manager: '이수진',
    status: '진행',
    isRepresentative: true,
    monitoringIncluded: false,
    isPublic: true,
    contractDate: '2026-03-02',
    contractStartDate: '2026-03-05',
    contractEndDate: '2026-12-15',
    maintenanceEndDate: '2027-06-15',
    registrar: '이수진',
    registeredDate: '2026-11-27',
    memo: '실시간 트래픽 추론 정확도 96.4% 달성',
    progress: 64,
  },
  {
    id: 'prj-0005',
    name: '수도권 광역 관제센터 인프라 장비 납품의 건',
    code: 'M-26-S1182',
    category: '상품매출',
    department: '영업1본부',
    partnerName: '삼성SDS 주식회사',
    manager: '최민석',
    status: '진행',
    isRepresentative: false,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2026-04-08',
    contractStartDate: '2026-04-15',
    contractEndDate: '2026-12-31',
    maintenanceEndDate: '2028-12-31',
    registrar: '최민석',
    registeredDate: '2026-11-26',
    memo: 'L3 스위치 48대 및 스토리지 랙 입고 완료',
    progress: 55,
  },
  {
    id: 'prj-0006',
    name: '공공기관 통합 대시보드 UX 개편 및 유지관리',
    code: 'S-26-T4019',
    category: '용역서비스매출',
    department: '기술본부',
    partnerName: '한국토지주택공사',
    manager: '윤서연',
    status: '완료',
    isRepresentative: false,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2025-10-01',
    contractStartDate: '2025-10-05',
    contractEndDate: '2026-10-31',
    maintenanceEndDate: '2027-10-31',
    registrar: '윤서연',
    registeredDate: '2026-11-25',
    memo: '최종 준공 승인 및 검수서 수령 완료',
    progress: 100,
  },
  {
    id: 'prj-0007',
    name: '차세대 클라우드 보안관제 SIEM 연동 구축',
    code: 'P-26-S2215',
    category: '제품매출',
    department: '영업2본부',
    partnerName: 'LG CNS 주식회사',
    manager: '강태우',
    status: '진행',
    isRepresentative: true,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2026-05-03',
    contractStartDate: '2026-05-10',
    contractEndDate: '2027-02-28',
    maintenanceEndDate: '2028-02-28',
    registrar: '강태우',
    registeredDate: '2026-11-24',
    memo: '—',
    progress: 48,
  },
  {
    id: 'prj-0008',
    name: '전사 ISO 27001 정보보호 관리체계 갱신 지원',
    code: 'G-26-M0108',
    category: '공통업무',
    department: '경영지원실',
    partnerName: '내부 전사 프로젝트',
    manager: '한소희',
    status: '진행',
    isRepresentative: false,
    monitoringIncluded: false,
    isPublic: false,
    contractDate: '2026-01-02',
    contractStartDate: '2026-01-02',
    contractEndDate: '2026-12-31',
    maintenanceEndDate: '2026-12-31',
    registrar: '한소희',
    registeredDate: '2026-11-23',
    memo: '4분기 내부 심사 문서 취합 중',
    progress: 82,
  },
  {
    id: 'prj-0009',
    name: '금융권 재해복구(DR) 센터 전용회선 이중화 공사',
    code: 'C-26-S4077',
    category: '공사매출',
    department: '영업4본부',
    partnerName: '신한DS 주식회사',
    manager: '오현준',
    status: '대기/보류',
    isRepresentative: false,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2026-06-18',
    contractStartDate: '2026-07-01',
    contractEndDate: '2027-01-31',
    maintenanceEndDate: '2028-01-31',
    registrar: '오현준',
    registeredDate: '2026-11-22',
    memo: '발주처 전산실 상면 일정 조정 대기',
    progress: 24,
  },
  {
    id: 'prj-0010',
    name: '2027 중장기 ICT 신사업 포트폴리오 전략 수립',
    code: 'G-26-P0054',
    category: '공통업무',
    department: '전략기획본부',
    partnerName: '내부 전략기획',
    manager: '서동민',
    status: '진행',
    isRepresentative: true,
    monitoringIncluded: false,
    isPublic: false,
    contractDate: '2026-07-01',
    contractStartDate: '2026-07-01',
    contractEndDate: '2026-12-20',
    maintenanceEndDate: '2026-12-20',
    registrar: '서동민',
    registeredDate: '2026-11-21',
    memo: '임원 보고용 최종안 검토 중',
    progress: 70,
  },
  {
    id: 'prj-0011',
    name: '스마트캠퍼스 무선 Wi-Fi 7 인프라 고도화',
    code: 'M-26-S3190',
    category: '상품매출',
    department: '영업3본부',
    partnerName: '연세대학교 산학협력단',
    manager: '정성현',
    status: '진행',
    isRepresentative: false,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2026-04-22',
    contractStartDate: '2026-05-01',
    contractEndDate: '2026-12-15',
    maintenanceEndDate: '2027-12-15',
    registrar: '정성현',
    registeredDate: '2026-11-20',
    memo: 'AP 320대 설치 및 음영지역 측정 진행',
    progress: 61,
  },
  {
    id: 'prj-0012',
    name: '생성형 AI 기반 장애 티켓 자동분류 엔진 개발',
    code: 'R-26-A1042',
    category: '추진사업',
    department: 'AX 연구소',
    partnerName: '네이버클라우드 주식회사',
    manager: '배지민',
    status: '진행',
    isRepresentative: true,
    monitoringIncluded: false,
    isPublic: true,
    contractDate: '2026-05-15',
    contractStartDate: '2026-05-20',
    contractEndDate: '2027-03-31',
    maintenanceEndDate: '2028-03-31',
    registrar: '배지민',
    registeredDate: '2026-11-19',
    memo: 'RAG 지식베이스 v1.3 배포 완료',
    progress: 52,
  },
  {
    id: 'prj-0013',
    name: '글로벌 제조사업장 OT 보안관제 솔루션 공급',
    code: 'P-26-C0881',
    category: '제품매출',
    department: 'CTO',
    partnerName: '현대오토에버 주식회사',
    manager: '임재현',
    status: '진행',
    isRepresentative: true,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2026-03-11',
    contractStartDate: '2026-03-20',
    contractEndDate: '2026-12-31',
    maintenanceEndDate: '2028-03-31',
    registrar: '임재현',
    registeredDate: '2026-11-18',
    memo: '울산·아산 공장 연동 테스트 완료',
    progress: 79,
  },
  {
    id: 'prj-0014',
    name: '지방자치단체 CCTV 통합관제 유지보수 용역',
    code: 'S-26-I2890',
    category: '용역서비스매출',
    department: 'ICT사업본부',
    partnerName: '경기도청 정보화담당관',
    manager: '문지혜',
    status: '완료',
    isRepresentative: false,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2025-11-15',
    contractStartDate: '2025-12-01',
    contractEndDate: '2026-11-15',
    maintenanceEndDate: '2027-11-15',
    registrar: '문지혜',
    registeredDate: '2026-11-17',
    memo: '연간 SLA 99.94% 달성',
    progress: 100,
  },
  {
    id: 'prj-0015',
    name: '전사 ERP-회계 실시간 마감 자동화 프로젝트',
    code: 'G-26-K0211',
    category: '공통업무',
    department: '경영기획실',
    partnerName: '주식회사 더존비즈온',
    manager: '송하늘',
    status: '진행',
    isRepresentative: false,
    monitoringIncluded: false,
    isPublic: false,
    contractDate: '2026-06-01',
    contractStartDate: '2026-06-10',
    contractEndDate: '2026-12-28',
    maintenanceEndDate: '2027-12-28',
    registrar: '송하늘',
    registeredDate: '2026-11-16',
    memo: '—',
    progress: 66,
  },
  {
    id: 'prj-0016',
    name: '해외 지사 SD-WAN 글로벌 백본 구축 공사',
    code: 'C-26-S1520',
    category: '공사매출',
    department: '영업1본부',
    partnerName: '포스코DX 주식회사',
    manager: '장우성',
    status: '진행',
    isRepresentative: true,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2026-02-20',
    contractStartDate: '2026-03-01',
    contractEndDate: '2026-12-30',
    maintenanceEndDate: '2027-12-30',
    registrar: '장우성',
    registeredDate: '2026-11-15',
    memo: '싱가포르·도쿄 POP 개통 완료',
    progress: 83,
  },
  {
    id: 'prj-0017',
    name: '핵심 파트너사 공동 R&D 거버넌스 자문',
    code: 'R-26-Z0041',
    category: '추진사업',
    department: '자문',
    partnerName: '한국전자통신연구원(ETRI)',
    manager: '김영철',
    status: '대기/보류',
    isRepresentative: false,
    monitoringIncluded: false,
    isPublic: false,
    contractDate: '2026-08-01',
    contractStartDate: '2026-08-10',
    contractEndDate: '2027-04-30',
    maintenanceEndDate: '2027-04-30',
    registrar: '김영철',
    registeredDate: '2026-11-14',
    memo: '2차 자문위원회 일정 확정 대기',
    progress: 30,
  },
  {
    id: 'prj-0018',
    name: '2027 전사 비전 및 핵심성과지표(OKR) 체계 고도화',
    code: 'G-26-E0009',
    category: '공통업무',
    department: 'CEO',
    partnerName: '경영위원회',
    manager: '대표이사실',
    status: '진행',
    isRepresentative: true,
    monitoringIncluded: false,
    isPublic: false,
    contractDate: '2026-09-01',
    contractStartDate: '2026-09-01',
    contractEndDate: '2026-12-31',
    maintenanceEndDate: '2026-12-31',
    registrar: '김은정',
    registeredDate: '2026-11-13',
    memo: '본부별 워크숍 1차 완료',
    progress: 75,
  },
  {
    id: 'prj-0019',
    name: '하이브리드 멀티클라우드 모니터링 포털 납품',
    code: 'M-26-S2330',
    category: '상품매출',
    department: '영업2본부',
    partnerName: 'CJ올리브네트웍스',
    manager: '조민지',
    status: '완료',
    isRepresentative: false,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2025-12-10',
    contractStartDate: '2026-01-05',
    contractEndDate: '2026-10-30',
    maintenanceEndDate: '2027-10-30',
    registrar: '조민지',
    registeredDate: '2026-11-12',
    memo: '—',
    progress: 100,
  },
  {
    id: 'prj-0020',
    name: '초저지연 5G 특화망 엣지 관제 모듈 개발',
    code: 'P-26-D1499',
    category: '제품매출',
    department: 'DX 연구소',
    partnerName: '카카오엔터프라이즈',
    manager: '류승민',
    status: '진행',
    isRepresentative: true,
    monitoringIncluded: true,
    isPublic: true,
    contractDate: '2026-04-01',
    contractStartDate: '2026-04-10',
    contractEndDate: '2027-01-20',
    maintenanceEndDate: '2028-01-20',
    registrar: '류승민',
    registeredDate: '2026-11-11',
    memo: '베타 테스트 및 부하 검증 중',
    progress: 69,
  },
];

const CLIENT_ORGS = [
  '주식회사 엔큐컨설팅',
  'KT 주식회사',
  '삼성SDS 주식회사',
  'LG CNS 주식회사',
  'SK C&C 주식회사',
  '현대오토에버 주식회사',
  '한국토지주택공사',
  '한국전력공사',
  '국민건강보험공단',
  '한국철도공사',
  '네이버클라우드 주식회사',
  '포스코DX 주식회사',
  '신한DS 주식회사',
  'KB데이타시스템',
  'CJ올리브네트웍스',
  '롯데이노베이트',
  '한화시스템 주식회사',
  '한국폴리텍대학',
  '서울교통공사',
  '인천국제공항공사',
  '국방전산정보원',
  '조달청 나라장터',
  '한국도로공사',
  '한국수자원공사',
];

const SUBJECT_HEADS: Record<ProjectCategory, string[]> = {
  상품매출: [
    'L3 백본 스위치 장비 납품',
    '차세대 방화벽(NGFW) 어플라이언스 공급',
    '고성능 HCI 서버 노드 증설 납품',
    '무선 Wi-Fi 7 AP 및 컨트롤러 공급',
    '광전송장비(DWDM) 이중화 납품',
  ],
  제품매출: [
    'AION 통합관제 솔루션 라이선스 공급',
    'InfoMap DX 시각화 플랫폼 구축',
    '네트워크 자동구성(NMS) 제품 도입',
    '클라우드 통합로그 분석 솔루션 공급',
    '제로트러스트 접근제어 제품 구축',
  ],
  용역서비스매출: [
    'HCI 클러스터 기술지원 및 운영',
    '통합관제센터 상주 운영 유지보수',
    '네트워크 보안 취약점 진단 및 컨설팅',
    '전산실 인프라 이전 기술지원 용역',
    '클라우드 네이티브 전환 기술지원',
  ],
  공통업무: [
    '전사 품질경영(ISO 9001) 내부 감사',
    '사내 지식관리 포털 문서 표준화',
    '분기별 정보보안 모의훈련 및 점검',
    '임직원 DX 역량 강화 교육 프로그램',
    '사업관리 프로세스 자동화 개선',
  ],
  공사매출: [
    '광역 전용회선 광케이블 포설 공사',
    '데이터센터 전산실 상면·전원 구축 공사',
    '스마트빌딩 통합배선(UTP/광) 공사',
    '재해복구(DR) 센터 네트워크 이중화 공사',
    'CCTV 통합관제 현장 통신 인프라 공사',
  ],
  추진사업: [
    'AI 이상탐지 자율관제 선행연구 PoC',
    '국책과제 초거대 AI 운영지원 실증',
    '디지털 트윈 기반 설비 관제 파일럿',
    '차세대 양자내성암호(PQC) 연동 실증',
    '공공 클라우드 표준 플랫폼 제안 추진',
  ],
};

const SUBJECT_SUFFIXES = [
  '의 건',
  '사업',
  '고도화',
  '구축 용역',
  '1차 사업',
  '2차 증설',
  '연간 계약',
];

const MANAGERS = [
  '정성현',
  '김도현',
  '박지훈',
  '이수진',
  '최민석',
  '윤서연',
  '강태우',
  '한소희',
  '오현준',
  '서동민',
  '배지민',
  '임재현',
  '문지혜',
  '송하늘',
  '장우성',
  '조민지',
  '류승민',
  '권혁진',
  '신유진',
  '홍성민',
];

const MEMOS = [
  '—',
  '—',
  '—',
  '분기별 정기 점검 리포트 제출 대상',
  '고객사 보안 규정 준수 필수',
  '유지보수 연장 협의 진행 중',
  '핵심 거점 24x365 관제 연동 완료',
  '1차 중간 검수 승인 완료',
];

const CATEGORY_PREFIX: Record<ProjectCategory, string> = {
  상품매출: 'M',
  제품매출: 'P',
  용역서비스매출: 'S',
  공통업무: 'G',
  공사매출: 'C',
  추진사업: 'R',
};

const DEPT_CODE: Record<ProjectDepartment, string> = {
  CEO: 'E',
  경영기획실: 'K',
  경영지원실: 'M',
  'DX 연구소': 'D',
  'AX 연구소': 'A',
  전략기획본부: 'P',
  영업1본부: 'S1',
  영업2본부: 'S2',
  영업3본부: 'S3',
  ICT사업본부: 'I',
  기술본부: 'T',
  자문: 'Z',
  영업4본부: 'S4',
  CTO: 'C',
};

function generateAllProjects(totalCount = 1046): ProjectItem[] {
  const rng = createRng(20261201);
  const result: ProjectItem[] = [...CURATED_RECENT_PROJECTS];

  const remaining = totalCount - result.length;

  // Weighted category distribution for authentic enterprise portfolio
  const catWeights: ProjectCategory[] = [
    '용역서비스매출',
    '용역서비스매출',
    '용역서비스매출',
    '제품매출',
    '제품매출',
    '제품매출',
    '상품매출',
    '상품매출',
    '공사매출',
    '공사매출',
    '공통업무',
    '추진사업',
  ];

  // Weighted department distribution (all 14 departments guaranteed representation)
  const deptWeights: ProjectDepartment[] = [
    '영업1본부',
    '영업1본부',
    '영업2본부',
    '영업2본부',
    '영업3본부',
    '영업3본부',
    '영업4본부',
    'ICT사업본부',
    'ICT사업본부',
    '기술본부',
    '기술본부',
    'DX 연구소',
    'DX 연구소',
    'AX 연구소',
    '전략기획본부',
    '경영기획실',
    '경영지원실',
    'CTO',
    'CEO',
    '자문',
  ];

  const baseTimestamp = Date.UTC(2026, 10, 10); // 2026-11-10

  for (let i = 0; i < remaining; i++) {
    const num = result.length + 1;
    const category =
      i < PROJECT_CATEGORIES.length
        ? PROJECT_CATEGORIES[i]
        : catWeights[Math.floor(rng() * catWeights.length)];
    const department =
      i < PROJECT_DEPARTMENTS.length
        ? PROJECT_DEPARTMENTS[i]
        : deptWeights[Math.floor(rng() * deptWeights.length)];

    const org = CLIENT_ORGS[Math.floor(rng() * CLIENT_ORGS.length)];
    const heads = SUBJECT_HEADS[category];
    const head = heads[Math.floor(rng() * heads.length)];
    const suffix = SUBJECT_SUFFIXES[Math.floor(rng() * SUBJECT_SUFFIXES.length)];
    const shortOrg = org
      .replace('주식회사 ', '')
      .replace(' 주식회사', '')
      .trim();

    const manager = MANAGERS[Math.floor(rng() * MANAGERS.length)];
    const registrar =
      rng() > 0.35 ? manager : MANAGERS[Math.floor(rng() * MANAGERS.length)];

    // Spread registration dates strictly descending from 2026-11-10 back ~3 years
    const daysAgo = Math.floor(i * 0.95) + 1;
    const regDateObj = new Date(baseTimestamp - daysAgo * 86400 * 1000);
    const regY = regDateObj.getUTCFullYear();
    const regM = regDateObj.getUTCMonth() + 1;
    const regD = regDateObj.getUTCDate();
    const registeredDate = formatDate(regY, regM, regD);

    const contractY = Math.max(2023, regY - (rng() > 0.65 ? 1 : 0));
    const contractM = Math.floor(rng() * 12) + 1;
    const contractD = Math.floor(rng() * 25) + 1;
    const contractDate = formatDate(contractY, contractM, contractD);
    const contractStartDate = formatDate(
      contractY,
      contractM,
      Math.min(28, contractD + 3)
    );
    const durationMonths = 5 + Math.floor(rng() * 11);
    const endTotalM = contractM + durationMonths;
    const endY = contractY + Math.floor((endTotalM - 1) / 12);
    const endM = ((endTotalM - 1) % 12) + 1;
    const contractEndDate = formatDate(endY, endM, 28);
    const maintenanceEndDate = formatDate(endY + (rng() > 0.35 ? 1 : 0), endM, 28);

    const statusRoll = rng();
    let status: ProjectStatus;
    let progress: number;
    if (statusRoll < 0.61) {
      status = '진행';
      progress = 20 + Math.floor(rng() * 75);
    } else if (statusRoll < 0.93) {
      status = '완료';
      progress = 100;
    } else {
      status = '대기/보류';
      progress = Math.floor(rng() * 35);
    }

    const yrShort = String(contractY).slice(2);
    const codeSeq = String(1000 + ((num * 73) % 8999)).padStart(4, '0');
    const code = `${CATEGORY_PREFIX[category]}-${yrShort}-${DEPT_CODE[department]}${codeSeq}`;

    result.push({
      id: `prj-${String(num).padStart(4, '0')}`,
      name: `${shortOrg} ${head} ${suffix}`,
      code,
      category,
      department,
      partnerName: org,
      manager,
      status,
      isRepresentative: rng() < 0.28,
      monitoringIncluded: rng() < 0.62,
      isPublic: rng() < 0.84,
      contractDate,
      contractStartDate,
      contractEndDate,
      maintenanceEndDate,
      registrar,
      registeredDate,
      memo: MEMOS[Math.floor(rng() * MEMOS.length)],
      progress,
    });
  }

  // Assign deterministic 2~4 project admin profiles per project (independent of rank).
  // Clearly mix projects where current user (안현정) IS included vs NOT included.
  const otherCandidates = PROJECT_ADMIN_CANDIDATES.filter(
    (c) => c.id !== CURRENT_USER_PROJECT_ADMIN.id
  );
  return result.map((project, idx) => {
    if (project.projectAdmins && project.projectAdmins.length > 0) {
      return project;
    }
    const includesMe =
      idx === 0 || idx === 2 || idx === 4 || (idx >= 5 && idx % 3 === 0);
    const otherCount = includesMe ? 1 + (idx % 3) : 2 + (idx % 3);
    const chosen: ProjectAdminMember[] = includesMe
      ? [CURRENT_USER_PROJECT_ADMIN]
      : [];
    const startOffset = (idx * 3) % otherCandidates.length;
    for (let k = 0; k < otherCount; k++) {
      const candidate =
        otherCandidates[(startOffset + k * 2) % otherCandidates.length];
      if (!chosen.some((m) => m.id === candidate.id)) {
        chosen.push(candidate);
      }
    }
    return {
      ...project,
      projectAdmins: chosen,
    };
  });
}

export const INITIAL_PROJECTS: ProjectItem[] = generateAllProjects(1046);
