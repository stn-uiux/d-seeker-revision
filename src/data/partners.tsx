import React from 'react';

export type PartnerCategory =
  | '협력사'
  | '고객사'
  | '공급사'
  | '발주처'
  | '공공기관';

export type ProjectStatus = '진행 중' | '운영 중' | '완료' | '검토 중';

export interface PartnerProject {
  id: string;
  name: string;
  status: ProjectStatus;
}

export interface PartnerItem {
  id: string;
  shortName: string;
  companyName: string;
  industry: string;
  category: PartnerCategory;
  bizNumber: string;
  ceo: string;
  note: string;
  linkedProjects: PartnerProject[];
  isUsed: boolean;
  isManaged: boolean;
  logoKey: string;
  brandColor: string;
  secondaryColor: string;
}

interface FeaturedSeed {
  shortName: string;
  companyName: string;
  industry: string;
  category: PartnerCategory;
  bizNumber: string;
  ceo: string;
  note: string;
  logoKey: string;
  brandColor: string;
  secondaryColor: string;
  isUsed: boolean;
  isManaged: boolean;
  linkedProjects: PartnerProject[];
}

const FEATURED_PARTNERS: FeaturedSeed[] = [
  {
    shortName: 'KT',
    companyName: 'KT 주식회사',
    industry: '통신 · 네트워크',
    category: '협력사',
    bizNumber: '102-81-42945',
    ceo: '김영섭',
    note: '주요 통신 인프라 사업 파트너',
    logoKey: 'kt',
    brandColor: '#111827',
    secondaryColor: '#e11d48',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-kt-1', name: 'IP-MPLS 관제 고도화', status: '진행 중' },
      { id: 'p-kt-2', name: '국가융합망 통합관제', status: '운영 중' },
      { id: 'p-kt-3', name: 'InfoMap DX 구축', status: '완료' },
      { id: 'p-kt-4', name: 'AION v2.4 UI 개선', status: '진행 중' },
      { id: 'p-kt-5', name: 'AI 이상탐지 PoC', status: '검토 중' },
    ],
  },
  {
    shortName: 'SK',
    companyName: 'SK텔레콤 주식회사',
    industry: '5G · 클라우드 통신',
    category: '고객사',
    bizNumber: '104-81-37225',
    ceo: '유영상',
    note: '백본망 연동 및 클라우드 관제 핵심 고객사',
    logoKey: 'sk',
    brandColor: '#ea002c',
    secondaryColor: '#f58220',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-sk-1', name: '5G 코어 트래픽 모니터링', status: '운영 중' },
      { id: 'p-sk-2', name: 'AI DC 네트워크 이중화', status: '진행 중' },
      { id: 'p-sk-3', name: '통합 보안 로그 수집 체계', status: '완료' },
    ],
  },
  {
    shortName: 'NEXON',
    companyName: '주식회사 넥슨코리아',
    industry: '게임 · 플랫폼 인프라',
    category: '고객사',
    bizNumber: '220-87-17483',
    ceo: '강대현',
    note: '글로벌 IDC 회선 및 장애 대응 협력',
    logoKey: 'nexon',
    brandColor: '#172554',
    secondaryColor: '#84cc16',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-nx-1', name: '글로벌 엣지 캐시 최적화', status: '진행 중' },
      { id: 'p-nx-2', name: '대규모 트래픽 부하 테스트', status: '완료' },
    ],
  },
  {
    shortName: 'IBM',
    companyName: '한국아이비엠 주식회사',
    industry: '엔터프라이즈 AI · 하이브리드 클라우드',
    category: '공급사',
    bizNumber: '120-81-01189',
    ceo: '이은주',
    note: '엔터프라이즈 서버 및 보안 미들웨어 공급',
    logoKey: 'ibm',
    brandColor: '#1d4ed8',
    secondaryColor: '#60a5fa',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-ibm-1', name: '하이브리드 클라우드 마이그레이션', status: '진행 중' },
      { id: 'p-ibm-2', name: 'AIOps 장애 예측 엔진 도입', status: '검토 중' },
    ],
  },
  {
    shortName: 'HYUNDAI',
    companyName: '현대자동차 주식회사',
    industry: '모빌리티 · 스마트팩토리',
    category: '발주처',
    bizNumber: '101-81-09147',
    ceo: '호세 무뇨스',
    note: '울산·아산 스마트팩토리 통합망 발주처',
    logoKey: 'hyundai',
    brandColor: '#002c5f',
    secondaryColor: '#3b82f6',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-hd-1', name: '스마트팩토리 OT 보안관제', status: '운영 중' },
      { id: 'p-hd-2', name: '커넥티드카 데이터 파이프라인', status: '진행 중' },
      { id: 'p-hd-3', name: '사내 협업 포털 고도화', status: '완료' },
    ],
  },
  {
    shortName: 'LH',
    companyName: '한국토지주택공사',
    industry: '공공 인프라 · 스마트시티',
    category: '공공기관',
    bizNumber: '129-82-10474',
    ceo: '이한준',
    note: '스마트시티 통합 플랫폼 및 공공 관제 사업',
    logoKey: 'lh',
    brandColor: '#1e3a8a',
    secondaryColor: '#84cc16',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-lh-1', name: '3기 신도시 통합관제센터 구축', status: '진행 중' },
      { id: 'p-lh-2', name: '공공 데이터 품질 진단', status: '완료' },
    ],
  },
  {
    shortName: 'NAVER',
    companyName: '네이버 클라우드 주식회사',
    industry: '클라우드 · 초거대 AI',
    category: '협력사',
    bizNumber: '129-86-31394',
    ceo: '김유원',
    note: '공공 클라우드 존 및 AI 검색 기술 제휴',
    logoKey: 'naver',
    brandColor: '#03c75a',
    secondaryColor: '#047857',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-nv-1', name: 'CSAP 공공 클라우드 전환', status: '운영 중' },
      { id: 'p-nv-2', name: '사내 문서 RAG 검색 연계', status: '진행 중' },
    ],
  },
  {
    shortName: 'SAMSUNG',
    companyName: '삼성전자 주식회사',
    industry: '반도체 · ICT 디바이스',
    category: '발주처',
    bizNumber: '124-81-00998',
    ceo: '전영현',
    note: '글로벌 사업장 네트워크 및 통합관제 파트너',
    logoKey: 'samsung',
    brandColor: '#1428a0',
    secondaryColor: '#38bdf8',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-ss-1', name: '평택 캠퍼스 광전송망 증설', status: '진행 중' },
      { id: 'p-ss-2', name: '글로벌 보안관제 대시보드', status: '운영 중' },
      { id: 'p-ss-3', name: '장비 자산 관리 자동화', status: '완료' },
    ],
  },
  {
    shortName: 'LG',
    companyName: 'LG전자 주식회사',
    industry: '스마트 가전 · B2B 솔루션',
    category: '고객사',
    bizNumber: '107-86-14075',
    ceo: '조주완',
    note: 'B2B 사이니지 및 사내 문서 포털 연계 고객사',
    logoKey: 'lg',
    brandColor: '#a50034',
    secondaryColor: '#6b7280',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-lg-1', name: 'B2B 원격 관제 포털 구축', status: '운영 중' },
      { id: 'p-lg-2', name: '품질 시험성적서 자동화', status: '진행 중' },
    ],
  },
  {
    shortName: 'KAKAO',
    companyName: '주식회사 카카오엔터프라이즈',
    industry: '엔터프라이즈 클라우드 · 협업',
    category: '협력사',
    bizNumber: '868-88-01604',
    ceo: '이경진',
    note: '멀티 클라우드 연계 및 워크스페이스 연동',
    logoKey: 'kakao',
    brandColor: '#18181b',
    secondaryColor: '#eab308',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-kk-1', name: '멀티 클라우드 장애 대응 체계', status: '검토 중' },
    ],
  },
  {
    shortName: 'POSCO DX',
    companyName: '주식회사 포스코DX',
    industry: '산업용 AI · 스마트 엔지니어링',
    category: '협력사',
    bizNumber: '506-81-00718',
    ceo: '심민석',
    note: '제조 현장 자동화 및 네트워크 인프라 공동 수행',
    logoKey: 'posco',
    brandColor: '#0057a6',
    secondaryColor: '#0ea5e9',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-ps-1', name: '포항 제철소 무선 백본 고도화', status: '진행 중' },
      { id: 'p-ps-2', name: '산업 안전 AI 관제 PoC', status: '검토 중' },
    ],
  },
  {
    shortName: 'HANWHA',
    companyName: '한화시스템 주식회사',
    industry: '방산 ICT · 위성 통신',
    category: '발주처',
    bizNumber: '124-81-63063',
    ceo: '손재일',
    note: '고신뢰 통신망 및 보안 아키텍처 발주처',
    logoKey: 'hanwha',
    brandColor: '#f37321',
    secondaryColor: '#fb923c',
    isUsed: true,
    isManaged: true,
    linkedProjects: [
      { id: 'p-hw-1', name: '저궤도 위성 지상국 연동 시험', status: '진행 중' },
    ],
  },
];

const COMPANY_PREFIXES = [
  '한빛',
  '미래',
  '청송',
  '넥스트',
  '에이펙스',
  '다온',
  '솔빛',
  '코어',
  '인포',
  '유니',
  '세아',
  '대명',
  '태광',
  '신성',
  '우진',
  '동진',
  '케이원',
  '브릿지',
  '옵티마',
  '하이텍',
  '메타',
  '클라우드',
  '시큐어',
  '링크',
  '에스지',
  '지오',
  '노바',
  '스카이',
  '아크',
  '센트럴',
  '비전',
  '그린',
];

const COMPANY_SUFFIXES = [
  '네트웍스',
  '시스템즈',
  '테크놀로지',
  '솔루션',
  '정보통신',
  '엔지니어링',
  '아이씨티',
  '데이터',
  '시큐리티',
  '인프라',
  '텔레콤',
  '소프트',
  '일렉트로닉스',
  '로보틱스',
];

const INDUSTRIES = [
  '통신 · 네트워크',
  '정보보안 · 관제',
  '클라우드 · IDC',
  '광전송 · 인프라',
  '공공 SI · 데이터',
  '스마트팩토리 · IoT',
  '엔터프라이즈 SW',
  'AI · 빅데이터',
];

const CATEGORIES: PartnerCategory[] = [
  '협력사',
  '고객사',
  '공급사',
  '발주처',
  '공공기관',
];

const CEO_LAST = ['김', '이', '박', '최', '정', '강', '조', '윤', '장', '임', '한', '오', '서', '신', '권', '황'];
const CEO_FIRST = ['도현', '서준', '지훈', '민수', '수진', '현우', '성민', '영호', '지연', '태훈', '재원', '은정', '상철', '유진', '동혁', '경민'];

const NOTES = [
  '네트워크 장비 유지보수 및 현장 지원 파트너',
  '정기 보안 점검 및 기술 지원 협약 체결',
  '광케이블 포설 및 국사 시설 공사 협력',
  '공공 사업 공동 수급 및 산출물 연계',
  '데이터센터 상면·전력 설비 공급사',
  '차세대 통합관제 UI/UX 공동 개발 협력',
  '연간 SLA 유지보수 계약 체결 거래처',
  '신규 PoC 검토 및 기술 검증 진행 대상',
];

const PROJECT_TEMPLATES = [
  '차세대 백본망 고도화',
  '통합 보안관제 시스템 구축',
  '공공 클라우드 전환 사업',
  '광전송 장비 교체 공사',
  'IDC 이중화 인프라 증설',
  '현장 설비 IoT 모니터링',
  '사내 문서 자산화 플랫폼',
  '망분리 보안 아키텍처 개선',
  'AI 기반 장애 예측 파일럿',
  '지사 전용회선 품질 고도화',
];

const PROJECT_STATUSES: ProjectStatus[] = ['진행 중', '운영 중', '완료', '검토 중'];

const BRAND_PALETTES: Array<[string, string]> = [
  ['#1d4ed8', '#38bdf8'],
  ['#0f766e', '#2dd4bf'],
  ['#4338ca', '#a78bfa'],
  ['#b45309', '#fbbf24'],
  ['#be123c', '#fb7185'],
  ['#0369a1', '#60a5fa'],
  ['#374151', '#94a3b8'],
  ['#15803d', '#4ade80'],
  ['#6d28d9', '#c084fc'],
  ['#9a3412', '#fb923c'],
];

const TOTAL_PARTNER_COUNT = 436;
const TARGET_USED_COUNT = 392; // 436 - 392 = 44 unused
const TARGET_MANAGED_COUNT = 318;

export function generateInitialPartners(): PartnerItem[] {
  const list: PartnerItem[] = [];

  for (let i = 0; i < FEATURED_PARTNERS.length; i++) {
    const f = FEATURED_PARTNERS[i];
    list.push({
      id: `partner-${i + 1}`,
      ...f,
    });
  }

  for (let i = FEATURED_PARTNERS.length; i < TOTAL_PARTNER_COUNT; i++) {
    const pIdx = (i * 7 + 3) % COMPANY_PREFIXES.length;
    const sIdx = Math.floor(i / 3) % COMPANY_SUFFIXES.length;
    const repeatBatch = Math.floor(i / (COMPANY_PREFIXES.length * 2));
    const baseName = `${COMPANY_PREFIXES[pIdx]}${COMPANY_SUFFIXES[sIdx]}`;
    const shortName =
      repeatBatch > 0 ? `${COMPANY_PREFIXES[pIdx]} ${repeatBatch + 1}` : COMPANY_PREFIXES[pIdx];
    const companyName =
      repeatBatch > 0 ? `(주)${baseName} ${repeatBatch + 1}센터` : `(주)${baseName}`;

    const part1 = String(101 + ((i * 19) % 880)).padStart(3, '0');
    const part2 = String(81 + ((i * 7) % 18)).padStart(2, '0');
    const part3 = String(10000 + ((i * 4871) % 89999)).padStart(5, '0');

    const ceo = `${CEO_LAST[(i * 5) % CEO_LAST.length]}${CEO_FIRST[(i * 3) % CEO_FIRST.length]}`;
    const category = CATEGORIES[i % CATEGORIES.length];
    const industry = INDUSTRIES[(i * 3) % INDUSTRIES.length];
    const note = NOTES[(i * 5) % NOTES.length];
    const [brandColor, secondaryColor] = BRAND_PALETTES[i % BRAND_PALETTES.length];

    // Guarantee exact counts: 392 used (44 unused) and 318 managed
    const isUsed = i < TARGET_USED_COUNT;
    const isManaged = i < TARGET_MANAGED_COUNT;

    // Give ~78% of partners 1~4 linked projects, and ~22% 0 linked projects so conditional side panel is easy to verify
    const projectCount =
      !isUsed
        ? i % 3 === 0
          ? 1
          : 0
        : i % 5 === 0
          ? 0
          : 1 + (i % 4);

    const linkedProjects: PartnerProject[] = Array.from(
      { length: projectCount },
      (_, pjIdx) => ({
        id: `pj-${i + 1}-${pjIdx + 1}`,
        name: `${PROJECT_TEMPLATES[(i + pjIdx * 3) % PROJECT_TEMPLATES.length]}`,
        status: PROJECT_STATUSES[(i + pjIdx) % PROJECT_STATUSES.length],
      })
    );

    list.push({
      id: `partner-${i + 1}`,
      shortName,
      companyName,
      industry,
      category,
      bizNumber: `${part1}-${part2}-${part3}`,
      ceo,
      note,
      linkedProjects,
      isUsed,
      isManaged,
      logoKey: `gen-${i % 6}`,
      brandColor,
      secondaryColor,
    });
  }

  return list;
}

export const INITIAL_PARTNERS: PartnerItem[] = generateInitialPartners();

interface PartnerLogoMarkProps {
  partner: PartnerItem;
  size?: 'sm' | 'md' | 'lg';
}

/** Crisp vector logo renderer for major enterprise partners + custom geometric emblems for all 436 partners */
export const PartnerLogoMark: React.FC<PartnerLogoMarkProps> = ({
  partner,
  size = 'md',
}) => {
  const scaleClass =
    size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-14 h-14' : 'w-11 h-11';

  switch (partner.logoKey) {
    case 'kt':
      return (
        <svg viewBox="0 0 80 48" className={`${scaleClass} select-none`} aria-hidden="true">
          <path
            d="M16 10h6.5v13.2L33.2 10h8.2L29.5 23.6 42.2 38h-8.5L22.5 25.4V38H16V10z"
            fill="#111827"
          />
          <path
            d="M46.5 11.5h6.5v20.2c0 1.4.8 2 2.4 2h3.4V38h-4.9c-4.9 0-7.4-2.3-7.4-6.8V11.5z"
            fill="#111827"
          />
          <path
            d="M42 18.2c6.8-3.8 14.8-3.2 21.8-6.4-2.2 5.4-8.8 7.5-15.6 8.3-3.1.4-4.8 1-6.2 1.8v-3.7z"
            fill="#e11d48"
          />
        </svg>
      );

    case 'samsung':
      return (
        <svg viewBox="0 0 92 40" className={`${scaleClass} select-none`} aria-hidden="true">
          <ellipse
            cx="46"
            cy="20"
            rx="42"
            ry="13.5"
            transform="rotate(-9 46 20)"
            fill="#1428a0"
          />
          <text
            x="46"
            y="24"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="12.5"
            fontWeight="800"
            letterSpacing="0.8"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            SAMSUNG
          </text>
        </svg>
      );

    case 'lg':
      return (
        <svg viewBox="0 0 88 44" className={`${scaleClass} select-none`} aria-hidden="true">
          <circle cx="24" cy="22" r="14" fill="#a50034" />
          <path
            d="M24 12a10 10 0 1 0 10 10h-7v-2.4h9.4A12 12 0 1 1 24 10v2z"
            fill="#ffffff"
          />
          <circle cx="19.5" cy="18.2" r="1.7" fill="#ffffff" />
          <path d="M23.5 15v9h4.2" stroke="#ffffff" strokeWidth="2.1" fill="none" strokeLinecap="round" />
          <text
            x="61"
            y="28.5"
            textAnchor="middle"
            fill="#4b5563"
            fontSize="20"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            LG
          </text>
        </svg>
      );

    case 'sk':
      return (
        <svg viewBox="0 0 84 48" className={`${scaleClass} select-none`} aria-hidden="true">
          <path
            d="M44 17c4-7 12-9 17-7-3 5-6 9-12 11 4 2 8 2 13 0-4 6-12 7-17 4-2-1-2-5-1-8z"
            fill="#f58220"
          />
          <path
            d="M44 17c-3-4-8-6-12-5 2 4 6 6 10 7"
            fill="#ea002c"
          />
          <text
            x="33"
            y="37"
            textAnchor="middle"
            fill="#ea002c"
            fontSize="21"
            fontWeight="900"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            SK
          </text>
        </svg>
      );

    case 'nexon':
      return (
        <svg viewBox="0 0 92 44" className={`${scaleClass} select-none`} aria-hidden="true">
          <polygon points="10,16 20,11 26,15 16,20" fill="#0ea5e9" />
          <polygon points="10,16 16,20 16,31 10,27" fill="#172554" />
          <polygon points="16,20 26,15 26,26 16,31" fill="#84cc16" />
          <text
            x="58"
            y="26.5"
            textAnchor="middle"
            fill="#172554"
            fontSize="13.5"
            fontWeight="800"
            letterSpacing="0.4"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            NEXON
          </text>
        </svg>
      );

    case 'naver':
      return (
        <svg viewBox="0 0 90 40" className={`${scaleClass} select-none`} aria-hidden="true">
          <text
            x="45"
            y="26"
            textAnchor="middle"
            fill="#03c75a"
            fontSize="16.5"
            fontWeight="900"
            letterSpacing="0.5"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            NAVER
          </text>
        </svg>
      );

    case 'lh':
      return (
        <svg viewBox="0 0 80 46" className={`${scaleClass} select-none`} aria-hidden="true">
          <circle cx="52" cy="14" r="6" fill="#84cc16" />
          <circle cx="44" cy="18" r="4" fill="#38bdf8" opacity="0.85" />
          <text
            x="35"
            y="35"
            textAnchor="middle"
            fill="#1e3a8a"
            fontSize="22"
            fontWeight="900"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            LH
          </text>
        </svg>
      );

    case 'hyundai':
      return (
        <svg viewBox="0 0 88 48" className={`${scaleClass} select-none`} aria-hidden="true">
          <ellipse
            cx="44"
            cy="19"
            rx="22"
            ry="11"
            fill="none"
            stroke="#002c5f"
            strokeWidth="3.2"
          />
          <path
            d="M35 26l6-14h3.5l-2.6 6.2 7.2-6.2H53l-6 14h-3.5l2.6-6.2-7.2 6.2H35z"
            fill="#002c5f"
          />
          <text
            x="44"
            y="41"
            textAnchor="middle"
            fill="#002c5f"
            fontSize="10"
            fontWeight="800"
            letterSpacing="1"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            HYUNDAI
          </text>
        </svg>
      );

    case 'ibm':
      return (
        <svg viewBox="0 0 84 44" className={`${scaleClass} select-none`} aria-hidden="true">
          <text
            x="42"
            y="29.5"
            textAnchor="middle"
            fill="#1d4ed8"
            fontSize="23"
            fontWeight="900"
            letterSpacing="2"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            IBM
          </text>
          <g stroke="#ffffff" strokeWidth="1.5">
            <line x1="12" y1="15" x2="72" y2="15" />
            <line x1="12" y1="19.5" x2="72" y2="19.5" />
            <line x1="12" y1="24" x2="72" y2="24" />
          </g>
        </svg>
      );

    case 'kakao':
      return (
        <svg viewBox="0 0 88 44" className={`${scaleClass} select-none`} aria-hidden="true">
          <rect x="10" y="10" width="68" height="24" rx="12" fill="#facc15" />
          <text
            x="44"
            y="26"
            textAnchor="middle"
            fill="#18181b"
            fontSize="12.5"
            fontWeight="900"
            letterSpacing="0.4"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            kakao
          </text>
        </svg>
      );

    case 'posco':
      return (
        <svg viewBox="0 0 90 44" className={`${scaleClass} select-none`} aria-hidden="true">
          <text
            x="45"
            y="25"
            textAnchor="middle"
            fill="#0057a6"
            fontSize="14"
            fontWeight="900"
            letterSpacing="0.4"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            POSCO
          </text>
          <text
            x="45"
            y="36"
            textAnchor="middle"
            fill="#0ea5e9"
            fontSize="9"
            fontWeight="800"
            letterSpacing="1.6"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            DX
          </text>
        </svg>
      );

    case 'hanwha':
      return (
        <svg viewBox="0 0 88 46" className={`${scaleClass} select-none`} aria-hidden="true">
          <circle cx="34" cy="16" r="4.8" fill="none" stroke="#f37321" strokeWidth="2.4" />
          <circle cx="44" cy="14" r="5.5" fill="none" stroke="#f37321" strokeWidth="2.4" />
          <circle cx="54" cy="16" r="4.8" fill="none" stroke="#f37321" strokeWidth="2.4" />
          <text
            x="44"
            y="36"
            textAnchor="middle"
            fill="#1f2937"
            fontSize="10.5"
            fontWeight="800"
            letterSpacing="0.8"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            HANWHA
          </text>
        </svg>
      );

    default: {
      // Deterministic crisp vector geometric brand emblem + short Korean label for all 436 partners
      const variant = Number(partner.logoKey.replace('gen-', '')) || 0;
      const badgeLabel = partner.shortName.slice(0, 4);

      return (
        <svg viewBox="0 0 84 54" className={`${scaleClass} select-none`} aria-hidden="true">
          {variant === 0 && (
            <g>
              <polygon
                points="42,5 54,12 54,24 42,31 30,24 30,12"
                fill={`${partner.brandColor}1c`}
                stroke={partner.brandColor}
                strokeWidth="2.4"
              />
              <circle cx="42" cy="18" r="4.2" fill={partner.secondaryColor} />
            </g>
          )}
          {variant === 1 && (
            <g>
              <circle
                cx="37"
                cy="18"
                r="8.5"
                fill="none"
                stroke={partner.brandColor}
                strokeWidth="2.6"
              />
              <circle
                cx="47"
                cy="18"
                r="8.5"
                fill="none"
                stroke={partner.secondaryColor}
                strokeWidth="2.6"
              />
            </g>
          )}
          {variant === 2 && (
            <g>
              <rect x="29" y="10" width="9" height="17" rx="3" fill={partner.brandColor} />
              <rect x="41" y="6" width="9" height="21" rx="3" fill={partner.secondaryColor} />
              <rect x="53" y="14" width="6" height="13" rx="2.5" fill={partner.brandColor} opacity="0.7" />
            </g>
          )}
          {variant === 3 && (
            <g>
              <path
                d="M27 25 L42 8 L57 25"
                fill="none"
                stroke={partner.brandColor}
                strokeWidth="3.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M34 26 L42 16 L50 26"
                fill="none"
                stroke={partner.secondaryColor}
                strokeWidth="2.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}
          {variant === 4 && (
            <g>
              <rect
                x="32"
                y="8"
                width="20"
                height="20"
                rx="5"
                transform="rotate(45 42 18)"
                fill={`${partner.brandColor}22`}
                stroke={partner.brandColor}
                strokeWidth="2.5"
              />
              <circle cx="42" cy="18" r="3.6" fill={partner.secondaryColor} />
            </g>
          )}
          {variant === 5 && (
            <g>
              <circle cx="33" cy="21" r="3.5" fill={partner.brandColor} />
              <circle cx="42" cy="11" r="3.5" fill={partner.secondaryColor} />
              <circle cx="51" cy="21" r="3.5" fill={partner.brandColor} />
              <path
                d="M33 21 L42 11 L51 21 Z"
                fill="none"
                stroke={partner.brandColor}
                strokeWidth="1.9"
                opacity="0.7"
              />
            </g>
          )}
          <text
            x="42"
            y="45"
            textAnchor="middle"
            fill={partner.brandColor}
            fontSize="11.5"
            fontWeight="800"
            fontFamily="Plus Jakarta Sans, sans-serif"
          >
            {badgeLabel}
          </text>
        </svg>
      );
    }
  }
};
