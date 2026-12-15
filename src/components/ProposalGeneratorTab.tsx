import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  Eye,
  FilePlus2,
  FileStack,
  FolderOpen,
  Layers,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Server,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { SlideItem, searchAndScoreSlides } from '../data/slides';
import { PERMISSION_LEVELS, PermissionLevelId } from '../types/bedroom';
import { SlideThumbnailSvg } from './SlideThumbnailSvg';
import {
  ProposalThemeId,
  exportSlidesToPptx,
} from '../utils/pptxExporter';
import {
  DOC_GRAPHIC_PALETTE,
  FOUNDATION_COLORS,
} from '../styles/designSystem';
import { DSDropdown } from './ui/DesignSystem';

export interface RegisterProposalDocInput {
  title: string;
  clientName: string;
  projectType: string;
  docType: string;
  minPermission: PermissionLevelId;
  slideCount: number;
  sections: Array<{
    order: number;
    sectionTitle: string;
    slideTitle: string;
    sourceFile: string;
    score: number;
  }>;
  summary: string;
}

interface ProposalGeneratorTabProps {
  slides: SlideItem[];
  selectedSlideIds: string[];
  onChangeSelectedSlideIds: (next: string[]) => void;
  onAddUserSlides: (newSlides: SlideItem[]) => void;
  onPreviewSlide: (slide: SlideItem) => void;
  onNotify: (msg: string) => void;
  onRegisterProposalDoc?: (input: RegisterProposalDocInput) => void;
  defaultPermissionLevel?: PermissionLevelId;
  renderTopNav?: (compact?: boolean) => React.ReactNode;
}

const PROPOSAL_EXAMPLE_CHIPS = [
  '철도 IP-MPLS 전송장비 구축 제안서 써줘',
  '망 이중화 구성 제안서 작성',
  '정보보호 운영방안 포함한 제안서',
];

const REGION_OPTIONS = ['전국', '수도권', '충청권', '영남권', '호남권', '강원·제주'];

const PMC = DOC_GRAPHIC_PALETTE.miniCard;

/* Bespoke Frosted-Glass Illustrations matching Image 2's 4 Feature Cards */
const OutlineCardIllustration: React.FC = () => (
  <svg viewBox="0 0 180 108" className="w-full h-[90px] mx-auto" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="propOutlineBg" x1="34" y1="12" x2="146" y2="96" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={PMC.accentCornflower} stopOpacity="0.40" />
        <stop offset="100%" stopColor={PMC.accentCobalt} stopOpacity="0.12" />
      </linearGradient>
    </defs>
    <rect x="34" y="14" width="112" height="80" rx="14" fill="url(#propOutlineBg)" stroke={PMC.accentIce} strokeOpacity="0.45" />
    <circle cx="52" cy="34" r="3.5" fill={PMC.accentIce} fillOpacity="0.9" />
    <rect x="64" y="31" width="64" height="6" rx="3" fill={PMC.accentIce} fillOpacity="0.72" />
    <circle cx="52" cy="54" r="3.5" fill={PMC.accentPeriwinkle} fillOpacity="0.8" />
    <rect x="64" y="51" width="54" height="6" rx="3" fill={PMC.accentPeriwinkle} fillOpacity="0.56" />
    <circle cx="52" cy="74" r="3.5" fill={PMC.accentCornflower} fillOpacity="0.75" />
    <rect x="64" y="71" width="44" height="6" rx="3" fill={PMC.accentCornflower} fillOpacity="0.45" />
  </svg>
);

const AdvancedSettingsIllustration: React.FC = () => (
  <svg viewBox="0 0 180 108" className="w-full h-[90px] mx-auto" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="propAdvBg" x1="30" y1="12" x2="150" y2="96" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={PMC.accentCornflower} stopOpacity="0.34" />
        <stop offset="100%" stopColor={PMC.accentDeepBlue} stopOpacity="0.10" />
      </linearGradient>
    </defs>
    <rect x="30" y="12" width="120" height="84" rx="14" fill="url(#propAdvBg)" stroke={PMC.accentIce} strokeOpacity="0.42" />
    {[24, 46, 68].map((y, idx) => (
      <g key={y}>
        <rect
          x="42"
          y={y}
          width="96"
          height="16"
          rx="8"
          fill={PMC.accentRoyal}
          fillOpacity={0.26 - idx * 0.04}
          stroke={PMC.accentIce}
          strokeOpacity="0.36"
        />
        <rect x="50" y={y + 6} width={52 - idx * 8} height="4" rx="2" fill={PMC.accentIce} fillOpacity="0.72" />
        <path
          d={`M124 ${y + 6.5}L127.5 ${y + 10}L131 ${y + 6.5}`}
          stroke={PMC.accentIce}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    ))}
  </svg>
);

const AuxSearchComposeIllustration: React.FC = () => (
  <svg viewBox="0 0 180 108" className="w-full h-[90px] mx-auto" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="propDocGlass" x1="26" y1="16" x2="154" y2="94" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={PMC.accentCornflower} stopOpacity="0.38" />
        <stop offset="100%" stopColor={PMC.accentCobalt} stopOpacity="0.12" />
      </linearGradient>
    </defs>
    {/* Left Doc + Magnifier */}
    <rect x="26" y="18" width="52" height="68" rx="10" fill="url(#propDocGlass)" stroke={PMC.accentIce} strokeOpacity="0.42" />
    <rect x="35" y="31" width="32" height="4.5" rx="2.25" fill={PMC.accentIce} fillOpacity="0.6" />
    <rect x="35" y="42" width="26" height="4.5" rx="2.25" fill={PMC.accentPeriwinkle} fillOpacity="0.45" />
    <circle cx="66" cy="56" r="11" fill={FOUNDATION_COLORS.slate[900]} fillOpacity="0.45" stroke={PMC.accentSkySoft} strokeWidth="2.2" />
    <path d="M74 64L82 72" stroke={PMC.accentSkySoft} strokeWidth="2.4" strokeLinecap="round" />

    {/* Connector Arrow */}
    <path d="M88 52H100M100 52L96 48M100 52L96 56" stroke={PMC.accentCornflower} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />

    {/* Right Expanded Doc + Plus */}
    <rect x="106" y="18" width="52" height="68" rx="10" fill="url(#propDocGlass)" stroke={PMC.accentIce} strokeOpacity="0.48" />
    <rect x="115" y="31" width="32" height="4.5" rx="2.25" fill={PMC.accentIce} fillOpacity="0.68" />
    <rect x="115" y="42" width="28" height="4.5" rx="2.25" fill={PMC.accentPeriwinkle} fillOpacity="0.52" />
    <rect x="115" y="53" width="22" height="4.5" rx="2.25" fill={PMC.accentCornflower} fillOpacity="0.44" />
    <path d="M144 68V80M138 74H150" stroke={PMC.accentIce} strokeWidth="2.2" strokeLinecap="round" />
  </svg>
);

const RaidServerFolderIllustration: React.FC = () => (
  <svg viewBox="0 0 180 108" className="w-full h-[90px] mx-auto" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="propRaidFolder" x1="34" y1="16" x2="146" y2="94" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={PMC.accentCornflower} stopOpacity="0.42" />
        <stop offset="100%" stopColor={PMC.accentCobalt} stopOpacity="0.14" />
      </linearGradient>
    </defs>
    <path
      d="M34 26C34 20.477 38.477 16 44 16H74L84 26H136C141.523 26 146 30.477 146 36V82C146 87.523 141.523 92 136 92H44C38.477 92 34 87.523 34 82V26Z"
      fill="url(#propRaidFolder)"
      stroke={PMC.accentIce}
      strokeOpacity="0.48"
    />
    {[42, 57, 72].map((y) => (
      <g key={y}>
        <rect x="52" y={y} width="76" height="10" rx="4" fill={FOUNDATION_COLORS.slate[900]} fillOpacity="0.34" stroke={PMC.accentSkySoft} strokeOpacity="0.42" />
        <circle cx="59" cy={y + 5} r="2" fill={PMC.accentSkySoft} />
        <rect x="66" y={y + 3.5} width="46" height="3" rx="1.5" fill={PMC.accentIce} fillOpacity="0.65" />
      </g>
    ))}
  </svg>
);

const CLIENT_OPTIONS = [
  '전체',
  '한국철도공사',
  '한국도시철도공사',
  '대전교통공사',
  '도로교통공단',
  '한국도로공사',
  '한국교통안전공단',
  '국토교통부',
  '철도특별사법경찰대',
  '부산정보고속도로',
  '국민건강보험공단',
  '사회보장정보원',
  '고용노동부',
  '국세청',
  '기상청',
  '경기경찰청',
  '부산시청',
  '신용보증기금',
  '한국거래소',
  'IBK기업은행',
  '한국디자인진흥원',
  '한국에너지기술평가원',
  '한국수력원자력',
  'KISTI',
  '기초과학연구원',
  '한국법무보호복지공단',
  '롯데정보통신',
  '노키아',
  '수원여대',
];

const PROJECT_OPTIONS = [
  '전체',
  '고속철도 전송설비(IP-MPLS) 구매설치 사업',
  '일반철도 남부권역 전송설비(IP-MPLS) 구매설치 사업',
  '일반철도 북부권역 전송설비(IP-MPLS) 구매설치 사업',
  '5호선 디지털전송장비 계량 사업(구매 설치)',
  '롯데그룹 전송망 3기 구축',
  '부산정보고속도로 고도화 임대형민간투자사업(BTL)',
  '전송망 구성도',
  '도로교통공단 정보통신망 구축 및 전환',
  '국세통신망 구축 사업',
  '국민건강보험공단 통신망 구축 및 고도화',
  '국가융합망 전환을 위한 정보통신망 구축 사업자 선정',
  '초고속 광대역 정보통신망 구축',
  '2018년도 정보통신망 구축 사업',
  '우정사업 정보센터와 지방 우정청 간 전용회선 구성',
  '여권통신망 전용회선 구축 사업',
  '한수원 전용회선 서비스 구축',
  '국가 바이오 빅데이터 전용회선 설계 및 구축',
  '건강보험 통신회선 고도화',
  '영업점 정보통신회선 고도화 구축',
  '우정사업기반망 전용 네트워크 구축',
  '외교부 여권통신망 고도화 구축',
  '국토교통부 통신망 회선사업자 선정 사업',
  '캠퍼스 연구단 연구망 구축 사업',
  'Dell EMC PowerEdge R750 서버 표준제안서',
  'PowerEdge 16G 표준제안서 R760',
  '파생상품 야간시장시스템 인프라 도입 및 구축',
  'IT 인프라 효율적 개선을 위한 솔루션 컨설팅',
  '지능형 철도방법 영상분석 플랫폼 사업 기획 연구 용역',
];

const PROJECT_TYPES = [
  '시스템구축',
  '정보화/SI',
  '컨설팅',
  '유지보수',
  '연구용역',
] as const;

const THEME_OPTIONS: Array<{ id: ProposalThemeId; label: string }> = [
  { id: 'proposal_soft_blue', label: 'Soft Blue (기본·차분)' },
  { id: 'clean_white', label: 'Clean White (공공기관형)' },
  { id: 'modern_navy', label: 'Modern Navy (남색)' },
  { id: 'minimal_gray', label: 'Minimal Gray (문서형)' },
  { id: 'dark_tech', label: 'Dark Tech (기술형)' },
];

const EXAMPLE_REQ =
  '철도 IP-MPLS 전송장비 구축 제안서. 전송망 관제, T-SDN, RCA, 품질정보, NMS 연동, 회선정보 관리, 구축계획 자료를 활용해서 제안서 구성. OTDR 전송망 운영 및 관리 자료 같은 스타일로 만들어줘.';

interface SectionPlanItem {
  sectionId: string;
  title: string;
  query: string;
  required: boolean;
  structural: boolean;
}

const DEFAULT_SECTIONS: SectionPlanItem[] = [
  { sectionId: 'sec-1', title: '제안 개요', query: '회사 소개 제안 개요', required: true, structural: false },
  { sectionId: 'sec-2', title: '사업 이해', query: '국가정보통신망 전송장비 소개', required: true, structural: false },
  { sectionId: 'sec-3', title: '추진 목표', query: 'IP-MPLS 목표 구성도', required: false, structural: false },
  { sectionId: 'sec-4', title: '제안 범위', query: '전송망 구성도 망 이중화', required: false, structural: false },
  { sectionId: 'sec-5', title: '시스템 구성', query: 'IP-MPLS 목표 구성도 전송장비', required: true, structural: false },
  { sectionId: 'sec-6', title: '구축/수행 방안', query: '무중단 서비스 전환 구축 일정', required: true, structural: false },
  { sectionId: 'sec-7', title: '운영 및 유지보수 방안', query: 'NMS 연동 관제 유지보수 방안', required: false, structural: false },
  { sectionId: 'sec-8', title: '기대효과', query: '품질 정보 시스템 RCA 장애분석', required: false, structural: false },
  { sectionId: 'sec-9', title: '회사 역량', query: '사업 수행 실적 조직도', required: false, structural: false },
  { sectionId: 'sec-10', title: '검증 필요 항목', query: '보안 대책 시험 검증', required: false, structural: true },
];

const ADDABLE_SECTIONS: SectionPlanItem[] = [
  { sectionId: 'add-cutover', title: '무중단 서비스 전환 방안', query: '무중단 서비스 전환', required: false, structural: false },
  { sectionId: 'add-tsdn', title: 'T-SDN 기반 지능형 제어', query: 'T-SDN 대역폭 관리', required: false, structural: false },
  { sectionId: 'add-nms', title: '통합관제 NMS 연동 구성', query: '통합관제 NMS 연동', required: false, structural: false },
  { sectionId: 'add-rca', title: 'AI 기반 RCA 장애분석', query: 'RCA 장애분석', required: false, structural: false },
  { sectionId: 'add-line', title: '회선정보(선번장) 관리', query: '회선정보 관리 선번장', required: false, structural: false },
  { sectionId: 'add-dr', title: '재해복구(DR) 이중화 대책', query: '재해복구 이중화 방안', required: false, structural: false },
  { sectionId: 'add-sec', title: '정보보안 및 망분리 대책', query: '보안 대책', required: false, structural: false },
  { sectionId: 'add-wbs', title: '구축 일정 및 공정 계획(WBS)', query: '구축 일정 WBS', required: false, structural: false },
];

interface ReferenceDeckFile {
  id: string;
  fileName: string;
  scorePct: number;
  client: string;
  projectType: string;
  reason: string;
  slideQuery: string;
}

const REFERENCE_DECK_FILES: ReferenceDeckFile[] = [
  {
    id: 'ref-1',
    fileName: 'III.기술부문_2018년도 사업 참고 자료.pptx',
    scorePct: 75,
    client: '도로교통공단',
    projectType: '시스템구축',
    reason: '유형 유사(시스템구축) · 발주처 도로교통공단 · 의미유사도 75%',
    slideQuery: '무중단 서비스 전환',
  },
  {
    id: 'ref-2',
    fileName: 'Ⅳ. 사업관리 및 지원 부문(A3)_STN.pptx',
    scorePct: 75,
    client: '철도특별사법경찰대',
    projectType: '시스템구축',
    reason: '유형 유사(시스템구축) · 발주처 철도특별사법경찰대 · 의미유사도 75%',
    slideQuery: '구축 일정 유지보수',
  },
  {
    id: 'ref-3',
    fileName: 'ex)Ⅲ. 사업 수행_v0.1.pptx',
    scorePct: 72,
    client: '도로교통공단',
    projectType: '시스템구축',
    reason: '유형 유사(시스템구축) · 발주처 도로교통공단 · 의미유사도 72%',
    slideQuery: '전환 일정 수행',
  },
  {
    id: 'ref-4',
    fileName: 'III. 기술 및 기능_101P_v1.0_240426(STN)(최종)_수정.pptx',
    scorePct: 71,
    client: '신용보증기금',
    projectType: '시스템구축',
    reason: '유형 유사(시스템구축) · 발주처 신용보증기금 · 의미유사도 71%',
    slideQuery: 'IP-MPLS 구성도',
  },
  {
    id: 'ref-5',
    fileName: '[PT] 국토교통부 제안요약서(발표자료).pptx',
    scorePct: 71,
    client: '국토교통부',
    projectType: '시스템구축',
    reason: '유형 유사(시스템구축) · 발주처 국토교통부 · 의미유사도 71%',
    slideQuery: '국가정보통신망 전송장비',
  },
  {
    id: 'ref-6',
    fileName: 'Ⅲ. 기반망 구성_2. 전용회선 구성방안_0618_v2.pptx',
    scorePct: 71,
    client: '국가정보통신망',
    projectType: '시스템구축',
    reason: '유형 유사(시스템구축) · 의미유사도 71%',
    slideQuery: '회선정보 관리',
  },
  {
    id: 'ref-7',
    fileName: 'Ⅲ. 기반망 구성_2. 전용회선 구성방안_0619.pptx',
    scorePct: 71,
    client: '국가정보통신망',
    projectType: '시스템구축',
    reason: '유형 유사(시스템구축) · 의미유사도 71%',
    slideQuery: '망 이중화 구성',
  },
  {
    id: 'ref-8',
    fileName: 'Ⅲ. 기반망 구성_2. 전용회선 구성방안_나. 구성도_A3_2p_0623_stn.pptx',
    scorePct: 70,
    client: 'STN 표준',
    projectType: '시스템구축',
    reason: '유형 유사(시스템구축) · 의미유사도 70%',
    slideQuery: '아키텍처 구성도',
  },
  {
    id: 'ref-9',
    fileName: 'Ⅲ. 사업 수행_STN_v0.2.pptx',
    scorePct: 69,
    client: '도로교통공단',
    projectType: '시스템구축',
    reason: '유형 유사(시스템구축) · 발주처 도로교통공단 · 의미유사도 69%',
    slideQuery: '조직도 사업 수행',
  },
  {
    id: 'ref-10',
    fileName: '국민건강보험공단_PT_20170518_인쇄.pptx',
    scorePct: 68,
    client: '국민건강보험공단',
    projectType: '시스템구축',
    reason: '유형 유사(시스템구축) · 발주처 국민건강보험공단 · 의미유사도 68%',
    slideQuery: 'NMS 관제',
  },
  {
    id: 'ref-11',
    fileName: '국민건강보험공단_PT_20170518_발표.pptx',
    scorePct: 67,
    client: '국민건강보험공단',
    projectType: '시스템구축',
    reason: '유형 유사(시스템구축) · 발주처 국민건강보험공단 · 의미유사도 67%',
    slideQuery: '보안 대책',
  },
];

interface RaidScanFile {
  id: string;
  path: string;
  name: string;
  sizeMb: number;
  modifiedAt: string;
  indexed: boolean;
}

const INITIAL_RAID_FILES: RaidScanFile[] = [
  {
    id: 'raid-1',
    path: '/raid/stn_proposals/2025/고속철도_IP-MPLS_제출본_최종.pptx',
    name: '고속철도_IP-MPLS_제출본_최종.pptx',
    sizeMb: 28.4,
    modifiedAt: '2025-11-18',
    indexed: true,
  },
  {
    id: 'raid-2',
    path: '/raid/stn_proposals/2026/일반철도_남부권역_전송설비_v3.pptx',
    name: '일반철도_남부권역_전송설비_v3.pptx',
    sizeMb: 34.1,
    modifiedAt: '2026-02-11',
    indexed: false,
  },
  {
    id: 'raid-3',
    path: '/raid/stn_proposals/2026/OTDR_광전송망_운영관리_표준안.pptx',
    name: 'OTDR_광전송망_운영관리_표준안.pptx',
    sizeMb: 19.7,
    modifiedAt: '2026-04-02',
    indexed: false,
  },
  {
    id: 'raid-4',
    path: '/raid/stn_proposals/2026/국세청_통합관제_NMS_연동_부록.pdf',
    name: '국세청_통합관제_NMS_연동_부록.pdf',
    sizeMb: 11.2,
    modifiedAt: '2026-05-20',
    indexed: false,
  },
  {
    id: 'raid-5',
    path: '/raid/stn_proposals/2025/신용협동조합_MSPP-ROADM_마스터.pptx',
    name: '신용협동조합_MSPP-ROADM_마스터.pptx',
    sizeMb: 41.6,
    modifiedAt: '2025-09-09',
    indexed: true,
  },
];

interface AssetPlanEntry {
  sectionId: string;
  sectionTitle: string;
  query: string;
  slide: SlideItem | null;
  extraSlides: SlideItem[];
  score: number;
  matchedKeywords: string[];
  selectionSource: 'auto' | 'manual_override';
  compositionMethod: 'recompose' | 'shape_clone' | 'image_embed';
  styleRef: boolean;
  reason: string;
}

interface StudioBuildResult {
  builtAt: number;
  themeId: ProposalThemeId;
  proposalFormat: 'proposal_deck' | 'portrait_document';
  assemblyMode: 'editable_recompose' | 'image';
  includeDividers: boolean;
  maxBodySlides: number;
  truncatedSections: number;
  assetPlan: AssetPlanEntry[];
  manualOverridesCount: number;
  excludedCount: number;
  cacheHits: number;
  cacheMisses: number;
  extractionConfidence: number;
}

interface PreviewDeckItem {
  uid: string;
  slideNo: number;
  slideType: 'cover' | 'divider' | 'asset';
  sectionId?: string;
  sectionTitle: string;
  slide?: SlideItem;
  compositionMethod?: 'recompose' | 'shape_clone' | 'image_embed';
}

const STEPPER_STEPS = [
  { n: 1, label: '조건 입력' },
  { n: 2, label: '관련 자료 검색' },
  { n: 3, label: '장표 자동 조립' },
  { n: 4, label: '슬라이드 교체·검토' },
  { n: 5, label: '완료 · 다운로드' },
];

export const ProposalGeneratorTab: React.FC<ProposalGeneratorTabProps> = ({
  slides,
  selectedSlideIds,
  onChangeSelectedSlideIds,
  onAddUserSlides,
  onPreviewSlide,
  onNotify,
  onRegisterProposalDoc,
  defaultPermissionLevel = 1,
  renderTopNav,
}) => {
  // Top header mode & stepper
  const [detailMode, setDetailMode] = useState<boolean>(true);
  const [activeStep, setActiveStep] = useState<number>(2);

  // Hub vs Split Results view & Tool Modal
  const [isResultsOpen, setIsResultsOpen] = useState<boolean>(false);
  const [isResultsExpanded, setIsResultsExpanded] = useState<boolean>(false);
  const [hasResultHistory, setHasResultHistory] = useState<boolean>(false);
  const [activeToolModal, setActiveToolModal] = useState<null | 'sections' | 'advanced' | 'scan'>(null);

  // Scroll-aware auto-hiding floating header inside right results pane
  const [isResultHeaderHidden, setIsResultHeaderHidden] = useState<boolean>(false);
  const resultScrollRef = useRef<HTMLDivElement | null>(null);
  const lastResultScrollTopRef = useRef<number>(0);

  // Left form fields
  const [client, setClient] = useState<string>('전체');
  const [projectName, setProjectName] = useState<string>('전체');
  const [projectType, setProjectType] = useState<string>('시스템구축');
  const [region, setRegion] = useState<string>('전국');
  const [kwInput, setKwInput] = useState<string>('');
  const [kwHint, setKwHint] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);
  const [freeText, setFreeText] = useState<string>('');

  // Section plan editor
  const [secEditorOpen, setSecEditorOpen] = useState<boolean>(false);
  const [sections, setSections] = useState<SectionPlanItem[]>(DEFAULT_SECTIONS);
  const [secDirty, setSecDirty] = useState<boolean>(false);
  const [secAddPick, setSecAddPick] = useState<string>(ADDABLE_SECTIONS[0].sectionId);

  // Advanced options & split-pane folded accordions (all folded when entering split view)
  const [condOpen, setCondOpen] = useState<boolean>(false);
  const [advOpen, setAdvOpen] = useState<boolean>(false);
  const [themeId, setThemeId] = useState<ProposalThemeId>('proposal_soft_blue');
  const [proposalFormat, setProposalFormat] = useState<'proposal_deck' | 'portrait_document'>('proposal_deck');
  const [assemblyMode, setAssemblyMode] = useState<'editable_recompose' | 'image'>('editable_recompose');
  const [includeDividers, setIncludeDividers] = useState<boolean>(true);
  const [maxBodySlides, setMaxBodySlides] = useState<number>(0);

  // Auxiliary tools
  const [auxOpen, setAuxOpen] = useState<boolean>(false);
  const [kitK, setKitK] = useState<number>(20);
  const [scanOpen, setScanOpen] = useState<boolean>(false);
  const [scanQuery, setScanQuery] = useState<string>('');
  const [raidFiles, setRaidFiles] = useState<RaidScanFile[]>([]);
  const [raidSelectedIds, setRaidSelectedIds] = useState<string[]>([]);
  const [raidMsg, setRaidMsg] = useState<string>('');

  // Right panel states: kit | generating | studio | compose
  const [viewMode, setViewMode] = useState<'kit' | 'generating' | 'studio' | 'compose'>('kit');
  const [genProgress, setGenProgress] = useState<{ pct: number; secs: number; stage: string; head: string }>({
    pct: 0,
    secs: 0,
    stage: '① 목차 구성 중',
    head: 'PPT 생성 시작',
  });

  const openProposalResults = () => {
    setIsResultsOpen(true);
    setIsResultsExpanded(false);
    setHasResultHistory(true);
    setIsResultHeaderHidden(false);
    setCondOpen(false);
    setSecEditorOpen(false);
    setAdvOpen(false);
    setAuxOpen(false);
    setScanOpen(false);
    lastResultScrollTopRef.current = 0;
    if (resultScrollRef.current) {
      resultScrollRef.current.scrollTop = 0;
    }
  };

  const [refDrawerTab, setRefDrawerTab] = useState<'decks' | 'candidates' | null>(null);

  const closeProposalResults = () => {
    setIsResultsOpen(false);
    setIsResultsExpanded(false);
    setIsResultHeaderHidden(false);
    setRefDrawerTab(null);
  };

  const handleProposalResultScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const currentTop = e.currentTarget.scrollTop;
    const prevTop = lastResultScrollTopRef.current;
    const delta = currentTop - prevTop;
    if (currentTop <= 24) {
      if (isResultHeaderHidden) setIsResultHeaderHidden(false);
    } else if (delta > 8 && currentTop > 44) {
      if (!isResultHeaderHidden) setIsResultHeaderHidden(true);
    } else if (delta < -8) {
      if (isResultHeaderHidden) setIsResultHeaderHidden(false);
    }
    lastResultScrollTopRef.current = currentTop;
  };
  const [kitSearchedAt, setKitSearchedAt] = useState<number>(Date.now());
  const [studioResult, setStudioResult] = useState<StudioBuildResult | null>(null);
  const [composeResult, setComposeResult] = useState<{
    sourceFile: string;
    baseSlides: number;
    addedSlides: number;
    slides: SlideItem[];
  } | null>(null);

  // Studio overrides / additions / exclusions
  const [overrides, setOverrides] = useState<Record<string, string>>({});
  const [excludedIds, setExcludedIds] = useState<string[]>([]);
  const [addedBySection, setAddedBySection] = useState<Record<string, string[]>>({});
  const [hasPendingStudioChanges, setHasPendingStudioChanges] = useState<boolean>(false);
  const [openCandCard, setOpenCandCard] = useState<{
    sectionId: string;
    mode: 'replace' | 'add';
  } | null>(null);
  const [showAllPreview, setShowAllPreview] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Interactive PPT Preview Viewer Modal (pvModal)
  const [pvIndex, setPvIndex] = useState<number | null>(null);
  const [pvCandMode, setPvCandMode] = useState<'replace' | 'before' | 'after' | null>(null);
  const [pvNlInput, setPvNlInput] = useState<string>('');
  const [pvNlInfo, setPvNlInfo] = useState<{ query: string; mode: 'replace' | 'after'; keywords: string[] } | null>(null);

  // Proposal Result Preview Modal (제안서 미리보기 — pure viewer)
  const [proposalPreviewOpen, setProposalPreviewOpen] = useState<boolean>(false);
  const [proposalPreviewIdx, setProposalPreviewIdx] = useState<number>(0);
  const [proposalPreviewExtraIdx, setProposalPreviewExtraIdx] = useState<number>(-1);
  const [proposalPreviewInfoOpen, setProposalPreviewInfoOpen] = useState<boolean>(false);

  // Register Generated Proposal into Archive Documents Modal (문서 등록)
  const [registerDocModalOpen, setRegisterDocModalOpen] = useState<boolean>(false);
  const [registerDocTitle, setRegisterDocTitle] = useState<string>('');
  const [registerDocType, setRegisterDocType] = useState<string>('제안서');
  const [registerDocPermission, setRegisterDocPermission] = useState<PermissionLevelId>(defaultPermissionLevel);
  const [registeredBuiltAt, setRegisteredBuiltAt] = useState<number | null>(null);

  // Source Reference Deck Preview Modal (srcView)
  const [sourceDeckPreview, setSourceDeckPreview] = useState<{
    deck: ReferenceDeckFile;
    deckSlides: SlideItem[];
    pageIdx: number;
    searchQ: string;
  } | null>(null);

  const effectiveClient =
    client.trim() === '' || client.trim() === '전체' || client.trim().toLowerCase() === 'all'
      ? ''
      : client.trim();
  const effectiveProject =
    projectName.trim() === '' ||
    projectName.trim() === '전체' ||
    projectName.trim().toLowerCase() === 'all'
      ? ''
      : projectName.trim();

  // Compute filtered Reference Proposal Files & Candidate Slides for Kit View
  const kitMatches = useMemo(() => {
    const q = [effectiveClient, effectiveProject, freeText].filter(Boolean).join(' ');
    const scoredSlides = searchAndScoreSlides(slides, {
      aiQuery: q || 'IP-MPLS 전송장비 구축',
      keyword: '',
      slideType: '전체',
      equipment: '전체',
      fileNameFilter: '',
      year: '전체',
      similarToId: null,
      sortBy: 'relevance',
    }).slice(0, Math.min(kitK, 14));

    const filteredDecks = REFERENCE_DECK_FILES.map((deck) => {
      let boost = 0;
      if (effectiveClient && deck.client.includes(effectiveClient)) boost += 14;
      if (freeText.includes('철도') && deck.client.includes('철도')) boost += 8;
      if (freeText.includes('도로') && deck.client.includes('도로')) boost += 8;
      if (freeText.includes('국세') && deck.fileName.includes('국세')) boost += 10;
      return {
        ...deck,
        scorePct: Math.min(98, deck.scorePct + boost),
      };
    })
      .sort((a, b) => b.scorePct - a.scorePct)
      .slice(0, Math.min(kitK, REFERENCE_DECK_FILES.length));

    return {
      decks: filteredDecks,
      candidateSlides: scoredSlides.slice(0, 10),
    };
  }, [slides, effectiveClient, effectiveProject, freeText, kitK, kitSearchedAt]);

  // Build flat preview slide sequence from studioResult (cover + optional dividers + asset slides)
  const previewDeckItems = useMemo<PreviewDeckItem[]>(() => {
    if (!studioResult) return [];
    const items: PreviewDeckItem[] = [];
    let no = 1;
    items.push({
      uid: 'sys-cover',
      slideNo: no++,
      slideType: 'cover',
      sectionTitle: effectiveProject || freeText.slice(0, 26) || '제안서 표지',
    });

    const divStep =
      studioResult.includeDividers && studioResult.assetPlan.length >= 4
        ? Math.max(1, Math.ceil(studioResult.assetPlan.length / 4))
        : 0;
    const romanLabels = ['Ⅰ. 제안 개요', 'Ⅱ. 시스템 구성', 'Ⅲ. 구축·운영 방안', 'Ⅳ. 역량·검증'];

    studioResult.assetPlan.forEach((entry, idx) => {
      if (divStep > 0 && idx % divStep === 0) {
        const rIdx = Math.min(romanLabels.length - 1, Math.floor(idx / divStep));
        items.push({
          uid: `sys-div-${idx}`,
          slideNo: no++,
          slideType: 'divider',
          sectionTitle: `간지 · ${romanLabels[rIdx]}`,
        });
      }
      if (entry.slide) {
        items.push({
          uid: `asset-${entry.sectionId}-main`,
          slideNo: no++,
          slideType: 'asset',
          sectionId: entry.sectionId,
          sectionTitle: entry.sectionTitle,
          slide: entry.slide,
          compositionMethod: entry.compositionMethod,
        });
      }
      entry.extraSlides.forEach((extra, eIdx) => {
        items.push({
          uid: `asset-${entry.sectionId}-extra-${eIdx}`,
          slideNo: no++,
          slideType: 'asset',
          sectionId: entry.sectionId,
          sectionTitle: `${entry.sectionTitle} (추가 ${eIdx + 1})`,
          slide: extra,
          compositionMethod: entry.compositionMethod,
        });
      });
    });

    return items;
  }, [studioResult, effectiveProject, freeText]);

  // Keyboard navigation inside PPT Preview Modal
  useEffect(() => {
    if (pvIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') {
        setPvIndex((prev) => (prev !== null && prev > 0 ? prev - 1 : prev));
        setPvCandMode(null);
      } else if (e.key === 'ArrowRight') {
        setPvIndex((prev) =>
          prev !== null && prev < previewDeckItems.length - 1 ? prev + 1 : prev
        );
        setPvCandMode(null);
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        setPvIndex(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pvIndex, previewDeckItems.length]);

  // Keyboard navigation inside Proposal Result Preview Modal
  useEffect(() => {
    if (!proposalPreviewOpen || !studioResult) return;
    const maxIdx = Math.max(0, studioResult.assetPlan.length - 1);
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        setProposalPreviewIdx((prev) => Math.max(0, prev - 1));
        setProposalPreviewExtraIdx(-1);
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        setProposalPreviewIdx((prev) => Math.min(maxIdx, prev + 1));
        setProposalPreviewExtraIdx(-1);
      } else if (e.key === 'Escape') {
        e.stopPropagation();
        if (proposalPreviewInfoOpen) {
          setProposalPreviewInfoOpen(false);
        } else {
          setProposalPreviewOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [proposalPreviewOpen, studioResult, proposalPreviewInfoOpen]);

  // Close reference bookmark drawer on Escape before modal closes
  useEffect(() => {
    if (!refDrawerTab || pvIndex !== null || sourceDeckPreview || proposalPreviewOpen || registerDocModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setRefDrawerTab(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [refDrawerTab, pvIndex, sourceDeckPreview, proposalPreviewOpen, registerDocModalOpen]);

  const handleFillExample = () => {
    setClient('한국철도공사');
    setProjectName('전송망(IP-MPLS) 구매설치');
    setProjectType('시스템구축');
    setRegion('전국');
    setFreeText(EXAMPLE_REQ);
    setKwHint(null);
    onNotify('예시 제안서 조건을 채웠습니다.');
  };

  const handleExpandPrompt = () => {
    const kw = kwInput.trim();
    if (!kw) {
      setKwHint({
        text: '키워드를 입력하세요 (예: 철도 전송망 노후교체, 관제, 무중단)',
        tone: 'err',
      });
      return;
    }
    const tokens = kw
      .split(/[,/·\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const clientPrefix = effectiveClient ? `${effectiveClient} ` : '';
    const expanded = `${clientPrefix}${tokens.join(', ')} 중심의 ${projectType} 제안서. 목표 아키텍처 구성도, 무중단 서비스 전환 및 이중화, 통합관제 NMS 연동, 보안 대책 및 구축 일정(WBS) 장표를 연계하여 OTDR 전송망 운영 및 관리 스타일로 구성해 주세요.`;
    setFreeText(expanded);
    if (!effectiveProject && tokens.length > 0) {
      setProjectName(`${tokens.slice(0, 2).join(' ')} 구축 사업`);
    }
    setKwHint({
      text: '요구사항을 자동 작성했습니다. 아래에서 다듬은 뒤 ③ 제안서 장표 만들기를 누르세요.',
      tone: 'ok',
    });
  };

  const moveSection = (idx: number, dir: -1 | 1) => {
    const nextIdx = idx + dir;
    if (nextIdx < 0 || nextIdx >= sections.length) return;
    setSections((prev) => {
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(nextIdx, 0, item);
      return copy;
    });
    setSecDirty(true);
  };

  const removeSection = (idx: number) => {
    setSections((prev) => prev.filter((_, i) => i !== idx));
    setSecDirty(true);
  };

  const addSection = () => {
    const found = ADDABLE_SECTIONS.find((s) => s.sectionId === secAddPick);
    if (!found || sections.some((s) => s.sectionId === found.sectionId)) return;
    setSections((prev) => {
      const structIdx = prev.findIndex((s) => s.structural);
      const copy = [...prev];
      if (structIdx >= 0) copy.splice(structIdx, 0, found);
      else copy.push(found);
      return copy;
    });
    setSecDirty(true);
  };

  const resetSections = () => {
    setSections(DEFAULT_SECTIONS);
    setSecDirty(false);
    onNotify('추천 표준 목차(10개 섹션)로 초기화했습니다.');
  };

  const handleRunKitSearch = () => {
    setActiveStep(2);
    setKitSearchedAt(Date.now());
    setViewMode('kit');
    openProposalResults();
    onNotify(`관련 원본 제안서 ${kitMatches.decks.length}건 및 슬라이드 후보를 검색했습니다.`);
  };

  // Build Studio Asset Plan cleanly from current conditions, overrides, added, excluded
  const buildStudioResult = (
    overrideMap: Record<string, string>,
    excludeList: string[],
    addedMap: Record<string, string[]>
  ): StudioBuildResult => {
    const limit = maxBodySlides > 0 ? Math.min(maxBodySlides, 60) : sections.length;
    const activeSections = sections.slice(0, limit);
    const truncatedSections = Math.max(0, sections.length - activeSections.length);
    const usedIds = new Set<string>(excludeList);
    const slideById = new Map(slides.map((s) => [s.id, s]));

    const plan: AssetPlanEntry[] = activeSections.map((sec, idx) => {
      const manualId = overrideMap[sec.sectionId];
      let chosen: SlideItem | null = null;
      let selectionSource: 'auto' | 'manual_override' = 'auto';
      let score = 0.92;
      let matchedKeywords: string[] = [];
      let reason = '';

      if (manualId && slideById.has(manualId) && !excludeList.includes(manualId)) {
        chosen = slideById.get(manualId)!;
        selectionSource = 'manual_override';
        score = 1.24;
        matchedKeywords = chosen.keywords.slice(0, 4);
        reason = `사용자 수동 선택 (${chosen.fileName} p.${chosen.pageNumber})`;
        usedIds.add(chosen.id);
      } else {
        const queryStr = [sec.query, effectiveClient, freeText.slice(0, 36)]
          .filter(Boolean)
          .join(' ');
        const candidates = searchAndScoreSlides(slides, {
          aiQuery: queryStr,
          keyword: '',
          slideType: '전체',
          equipment: '전체',
          fileNameFilter: '',
          year: '전체',
          similarToId: null,
          sortBy: 'relevance',
        })
          .slice(0, 12)
          .filter((c) => !excludeList.includes(c.id));

        const pick =
          candidates.find((c) => !usedIds.has(c.id)) ?? candidates[0] ?? null;

        if (pick) {
          chosen = pick;
          usedIds.add(pick.id);
          score = Number(
            Math.max(0.68, Math.min(1.42, pick.score * 1.18 - idx * 0.025)).toFixed(2)
          );
          matchedKeywords =
            pick.matchedTerms.length > 0
              ? pick.matchedTerms.slice(0, 4)
              : pick.keywords.slice(0, 4);
          reason = `요청 키워드 '${matchedKeywords.join(' / ') || sec.title}'와(과) 슬라이드 의미 매칭 · 적합도 ${score.toFixed(2)}`;
        }
      }

      const extras = (addedMap[sec.sectionId] || [])
        .map((id) => slideById.get(id))
        .filter((s): s is SlideItem => Boolean(s));

      const compMethod: 'recompose' | 'shape_clone' | 'image_embed' =
        assemblyMode === 'image'
          ? 'image_embed'
          : idx % 3 === 0
            ? 'recompose'
            : idx % 3 === 1
              ? 'shape_clone'
              : 'image_embed';

      return {
        sectionId: sec.sectionId,
        sectionTitle: sec.title,
        query: sec.query,
        slide: chosen,
        extraSlides: extras,
        score,
        matchedKeywords,
        selectionSource,
        compositionMethod: compMethod,
        styleRef: idx === 1 || idx === 4,
        reason,
      };
    });

    return {
      builtAt: Date.now(),
      themeId,
      proposalFormat,
      assemblyMode,
      includeDividers,
      maxBodySlides,
      truncatedSections,
      assetPlan: plan,
      manualOverridesCount: Object.keys(overrideMap).length,
      excludedCount: excludeList.length,
      cacheHits: Math.max(1, Math.round(plan.length * 0.72)),
      cacheMisses: Math.max(0, plan.length - Math.round(plan.length * 0.72)),
      extractionConfidence: assemblyMode === 'editable_recompose' ? 91 : 100,
    };
  };

  const runProposalGeneration = (isRegen: boolean) => {
    setActiveStep(3);
    setViewMode('generating');
    setSecDirty(false);
    setOpenCandCard(null);
    openProposalResults();

    const head = isRegen ? '선택 반영해 다시 생성 중' : 'PPT 생성 시작';
    setGenProgress({ pct: 18, secs: 1, stage: '① 목차 구성 중', head });

    const t1 = window.setTimeout(() => {
      setGenProgress({ pct: 46, secs: 2, stage: '② 장표 검색·매칭 중', head });
    }, 260);
    const t2 = window.setTimeout(() => {
      setGenProgress({ pct: 76, secs: 3, stage: '③ 장표 렌더링 중', head });
    }, 540);
    const t3 = window.setTimeout(() => {
      setGenProgress({ pct: 95, secs: 4, stage: '④ 장표 조립·정리 중', head });
    }, 820);
    const t4 = window.setTimeout(() => {
      const built = buildStudioResult(overrides, excludedIds, addedBySection);
      setStudioResult(built);
      setHasPendingStudioChanges(false);
      setActiveStep(5);
      setViewMode('studio');
      onNotify(
        isRegen
          ? '선택 사항을 반영해 제안서 장표를 다시 생성했습니다.'
          : `제안서 장표 ${built.assetPlan.length}개 섹션 생성을 완료했습니다.`
      );
    }, 1080);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  };

  const handleComposeOriginalDeck = () => {
    const topDeck = kitMatches.decks[0] ?? REFERENCE_DECK_FILES[0];
    setActiveStep(3);
    setViewMode('generating');
    openProposalResults();
    setGenProgress({
      pct: 32,
      secs: 1,
      stage: '원본 디자인 덱 복제 + 새 내용 슬라이드 조립 중',
      head: '② 원본 덱 기반 합본 만들기',
    });

    window.setTimeout(() => {
      const merged: SlideItem[] = kitMatches.candidateSlides.slice(0, 8);
      setComposeResult({
        sourceFile: topDeck.fileName,
        baseSlides: 14,
        addedSlides: merged.length,
        slides: merged,
      });
      setActiveStep(5);
      setViewMode('compose');
      onNotify('원본 덱 기반 합본 PPT 구성을 완료했습니다.');
    }, 760);
  };

  const handleRunSourceScan = () => {
    const q = scanQuery.trim().toLowerCase();
    const list = INITIAL_RAID_FILES.filter(
      (f) => !q || f.name.toLowerCase().includes(q)
    );
    setRaidFiles(list);
    setRaidSelectedIds([]);
    setRaidMsg('');
  };

  const handleIndexSelectedRaid = () => {
    if (raidSelectedIds.length === 0) {
      setRaidMsg('인덱싱할 미인덱싱 파일을 선택하세요.');
      return;
    }
    const chosen = raidFiles.filter((f) => raidSelectedIds.includes(f.id));
    const newlyIndexedSlides: SlideItem[] = chosen.map((file, idx) => ({
      id: `sl-raid-${Date.now()}-${idx}`,
      title: file.name.replace(/\.[^.]+$/, ''),
      subtitle: `RAID 저장소 스캔 인덱싱 자료 (${file.sizeMb}MB)`,
      client: effectiveClient || 'STN 저장소',
      year: 2026,
      fileName: file.name,
      pageNumber: 1,
      slideType: idx % 2 === 0 ? 'architecture_diagram' : 'process_diagram',
      equipment: 'IP-MPLS',
      keywords: ['RAID', 'IP-MPLS', '전송망', '제안서'],
      visualTemplate: idx % 2 === 0 ? 'network_arch' : 'process_flow',
      accentHex: FOUNDATION_COLORS.slate[700],
      bullets: [
        `저장소 경로: ${file.path}`,
        `수정일 ${file.modifiedAt} 기준 최신 제안서 장표 자동 인덱싱 완료`,
        '장표 검색 및 제안서 자동 생성 후보에 즉시 반영됨',
      ],
      baseScore: 0.94,
      isUserAdded: true,
    }));

    onAddUserSlides(newlyIndexedSlides);
    setRaidFiles((prev) =>
      prev.map((f) =>
        raidSelectedIds.includes(f.id) ? { ...f, indexed: true } : f
      )
    );
    setRaidSelectedIds([]);
    setRaidMsg(`완료 — 인덱싱 ${chosen.length}개, 실패 0개. 검색에 즉시 반영되었습니다.`);
    onNotify(`RAID 파일 ${chosen.length}건 인덱싱을 완료했습니다.`);
  };

  const getCandidatesForSection = (sectionTitle: string, queryText: string) => {
    return searchAndScoreSlides(slides, {
      aiQuery: queryText || sectionTitle,
      keyword: '',
      slideType: '전체',
      equipment: '전체',
      fileNameFilter: '',
      year: '전체',
      similarToId: null,
      sortBy: 'relevance',
    })
      .filter((c) => !excludedIds.includes(c.id))
      .slice(0, 8);
  };

  const handlePickCandidate = (
    sectionId: string,
    slide: SlideItem,
    mode: 'replace' | 'add'
  ) => {
    if (mode === 'replace') {
      setOverrides((prev) => ({ ...prev, [sectionId]: slide.id }));
      setExcludedIds((prev) => prev.filter((id) => id !== slide.id));
      onNotify('슬라이드 교체가 예약되었습니다. 하단 노란색 ‘선택 반영 다시 생성’ 버튼으로 반영하세요.');
    } else {
      const alreadyApplied =
        studioResult?.assetPlan
          .find((e) => e.sectionId === sectionId)
          ?.extraSlides.some((s) => s.id === slide.id) ?? false;
      if (alreadyApplied) {
        onNotify('이미 해당 섹션에 반영된 슬라이드입니다.');
        setOpenCandCard(null);
        return;
      }
      setAddedBySection((prev) => {
        const list = prev[sectionId] || [];
        if (list.includes(slide.id)) return prev;
        return { ...prev, [sectionId]: [...list, slide.id] };
      });
      onNotify('슬라이드 추가가 예약되었습니다. 하단 노란색 ‘선택 반영 다시 생성’ 버튼으로 반영하세요.');
    }
    setHasPendingStudioChanges(true);
    setActiveStep(4);
    setOpenCandCard(null);
  };

  const recomputePendingFlag = (
    nextOverrides: Record<string, string>,
    nextAdded: Record<string, string[]>,
    nextExcluded: string[]
  ) => {
    if (!studioResult) {
      setHasPendingStudioChanges(false);
      return;
    }
    const stillPending = studioResult.assetPlan.some((entry) => {
      const ov = nextOverrides[entry.sectionId];
      const hasRep = Boolean(ov && ov !== entry.slide?.id);
      const appliedIds = new Set(entry.extraSlides.map((s) => s.id));
      const hasAdd = (nextAdded[entry.sectionId] || []).some(
        (id) => !appliedIds.has(id)
      );
      const hasExcl =
        entry.slide !== null && nextExcluded.includes(entry.slide.id);
      return hasRep || hasAdd || hasExcl;
    });
    setHasPendingStudioChanges(stillPending);
  };

  const handleCancelPendingReplace = (sectionId: string) => {
    const appliedSlide =
      studioResult?.assetPlan.find((e) => e.sectionId === sectionId)?.slide ?? null;
    setOverrides((prev) => {
      const next = { ...prev };
      if (
        appliedSlide &&
        studioResult?.assetPlan.find((e) => e.sectionId === sectionId)
          ?.selectionSource === 'manual_override'
      ) {
        next[sectionId] = appliedSlide.id;
      } else {
        delete next[sectionId];
      }
      recomputePendingFlag(next, addedBySection, excludedIds);
      return next;
    });
    onNotify('예약된 슬라이드 교체를 취소했습니다.');
  };

  const handleCancelPendingAdd = (sectionId: string, slideId: string) => {
    setAddedBySection((prev) => {
      const nextList = (prev[sectionId] || []).filter((id) => id !== slideId);
      const next = { ...prev, [sectionId]: nextList };
      recomputePendingFlag(overrides, next, excludedIds);
      return next;
    });
    onNotify('예약된 슬라이드 추가를 취소했습니다.');
  };

  const pendingStudioSummary = useMemo(() => {
    if (!studioResult) return { replaceCount: 0, addCount: 0, excludeCount: 0, total: 0 };
    let replaceCount = 0;
    let addCount = 0;
    let excludeCount = 0;
    studioResult.assetPlan.forEach((entry) => {
      const ov = overrides[entry.sectionId];
      if (ov && ov !== entry.slide?.id) replaceCount += 1;
      const appliedIds = new Set(entry.extraSlides.map((s) => s.id));
      addCount += (addedBySection[entry.sectionId] || []).filter(
        (id) => !appliedIds.has(id)
      ).length;
      if (entry.slide && excludedIds.includes(entry.slide.id)) excludeCount += 1;
    });
    return {
      replaceCount,
      addCount,
      excludeCount,
      total: replaceCount + addCount + excludeCount,
    };
  }, [studioResult, overrides, addedBySection, excludedIds]);

  const handleCancelAllPending = () => {
    if (!studioResult) return;
    const restoredOverrides: Record<string, string> = {};
    const restoredAdded: Record<string, string[]> = {};
    const appliedSlideIds = new Set<string>();
    studioResult.assetPlan.forEach((entry) => {
      if (entry.slide) {
        appliedSlideIds.add(entry.slide.id);
        if (entry.selectionSource === 'manual_override') {
          restoredOverrides[entry.sectionId] = entry.slide.id;
        }
      }
      if (entry.extraSlides.length > 0) {
        restoredAdded[entry.sectionId] = entry.extraSlides.map((s) => s.id);
      }
    });
    setOverrides(restoredOverrides);
    setAddedBySection(restoredAdded);
    setExcludedIds((prev) => prev.filter((id) => !appliedSlideIds.has(id)));
    setHasPendingStudioChanges(false);
    onNotify('예약된 변경사항을 모두 취소했습니다.');
  };

  const handleExcludeSlide = (sectionId: string, slideId: string) => {
    setExcludedIds((prev) => (prev.includes(slideId) ? prev : [...prev, slideId]));
    setOverrides((prev) => {
      const next = { ...prev };
      delete next[sectionId];
      return next;
    });
    setHasPendingStudioChanges(true);
    setActiveStep(4);
    onNotify('해당 슬라이드를 제외 예약했습니다. 하단 노란색 버튼으로 다시 생성하면 반영됩니다.');
  };

  const handleExportStudioPptx = async () => {
    if (!studioResult) return;
    const exportList: SlideItem[] = [];
    studioResult.assetPlan.forEach((entry) => {
      if (entry.slide) exportList.push(entry.slide);
      entry.extraSlides.forEach((s) => exportList.push(s));
    });
    if (exportList.length === 0) {
      onNotify('내보낼 슬라이드가 없습니다.');
      return;
    }
    setIsExporting(true);
    try {
      const title =
        effectiveProject ||
        freeText.slice(0, 32) ||
        'D-Seeker 자동 생성 제안서';
      await exportSlidesToPptx(exportList, {
        deckTitle: title,
        clientName: effectiveClient || 'STN 제안서 자동 생성',
        includeCover: true,
        includeSectionDividers: studioResult.includeDividers,
        themeId: studioResult.themeId,
      });
      onNotify(`제안서 PPT (${exportList.length}장) 다운로드를 시작했습니다.`);
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenProposalPreview = () => {
    if (!studioResult || studioResult.assetPlan.length === 0) return;
    setProposalPreviewIdx(0);
    setProposalPreviewExtraIdx(-1);
    setProposalPreviewInfoOpen(false);
    setProposalPreviewOpen(true);
  };

  const handleOpenRegisterDocModal = () => {
    if (!studioResult) return;
    const defaultTitle =
      effectiveProject ||
      freeText.slice(0, 32).trim() ||
      'D-Seeker 자동 생성 제안서';
    setRegisterDocTitle(defaultTitle);
    setRegisterDocType('제안서');
    setRegisterDocPermission(defaultPermissionLevel);
    setRegisterDocModalOpen(true);
  };

  const handleConfirmRegisterDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!studioResult) return;
    const trimmedTitle = registerDocTitle.trim() || 'D-Seeker 자동 생성 제안서';
    const mappedSections = studioResult.assetPlan.map((entry, idx) => ({
      order: idx + 1,
      sectionTitle: entry.sectionTitle,
      slideTitle: entry.slide?.title ?? '미지정 슬라이드',
      sourceFile: entry.slide?.fileName ?? '-',
      score: entry.score,
    }));

    const summary = `${effectiveClient || 'STN'} 대상 ${projectType} 제안서 (${totalStudioSlides}장 · ${
      THEME_OPTIONS.find((t) => t.id === studioResult.themeId)?.label.split(' ')[0] ?? 'Soft Blue'
    } 테마)입니다. ${mappedSections
      .slice(0, 4)
      .map((s) => s.sectionTitle)
      .join(', ')} 등 총 ${mappedSections.length}개 섹션으로 구성되었습니다.`;

    onRegisterProposalDoc?.({
      title: trimmedTitle,
      clientName: effectiveClient || 'STN 통합 제안서',
      projectType,
      docType: registerDocType,
      minPermission: registerDocPermission,
      slideCount: totalStudioSlides,
      sections: mappedSections,
      summary,
    });

    setRegisteredBuiltAt(studioResult.builtAt);
    setRegisterDocModalOpen(false);
    onNotify(`「${trimmedTitle}」 제안서가 문서함에 등록되었습니다.`);
  };

  const handleSyncStudioToBasket = () => {
    if (!studioResult) return;
    const ids: string[] = [];
    studioResult.assetPlan.forEach((entry) => {
      if (entry.slide && !ids.includes(entry.slide.id)) ids.push(entry.slide.id);
      entry.extraSlides.forEach((s) => {
        if (!ids.includes(s.id)) ids.push(s.id);
      });
    });
    const merged = Array.from(new Set([...selectedSlideIds, ...ids])).slice(0, 40);
    onChangeSelectedSlideIds(merged);
    onNotify(`생성된 장표 ${ids.length}장을 하단 '담은 장표'에 반영했습니다.`);
  };

  const openSourceDeckViewer = (deck: ReferenceDeckFile) => {
    const matched = searchAndScoreSlides(slides, {
      aiQuery: deck.slideQuery,
      keyword: '',
      slideType: '전체',
      equipment: '전체',
      fileNameFilter: '',
      year: '전체',
      similarToId: null,
      sortBy: 'relevance',
    }).slice(0, 6);
    setSourceDeckPreview({
      deck,
      deckSlides: matched.length > 0 ? matched : slides.slice(0, 6),
      pageIdx: 0,
      searchQ: '',
    });
  };

  const handleDownloadSourceDeck = async (deck: ReferenceDeckFile) => {
    const matched = searchAndScoreSlides(slides, {
      aiQuery: deck.slideQuery,
      keyword: '',
      slideType: '전체',
      equipment: '전체',
      fileNameFilter: '',
      year: '전체',
      similarToId: null,
      sortBy: 'relevance',
    }).slice(0, 5);
    await exportSlidesToPptx(matched.length > 0 ? matched : slides.slice(0, 4), {
      deckTitle: deck.fileName.replace(/\.pptx$/i, ''),
      clientName: deck.client,
      includeCover: false,
      fileName: deck.fileName,
    });
    onNotify(`원본 참고 파일(${deck.fileName}) 다운로드를 시작했습니다.`);
  };

  const addableRemaining = ADDABLE_SECTIONS.filter(
    (a) => !sections.some((s) => s.sectionId === a.sectionId)
  );

  const totalStudioSlides = studioResult
    ? studioResult.assetPlan.reduce(
        (acc, e) => acc + (e.slide ? 1 : 0) + e.extraSlides.length,
        0
      )
    : 0;

  const activePvItem =
    pvIndex !== null ? previewDeckItems[pvIndex] ?? null : null;

  const currentThemeLabel =
    THEME_OPTIONS.find((t) => t.id === themeId)?.label.split(' ')[0] ?? 'Soft';

  const renderDetailToggle = () => (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none shrink-0">
      <span
        className={`text-xs font-semibold transition-colors ${
          !detailMode ? 'text-ds-ink' : 'text-ds-ink/50'
        }`}
      >
        간단
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={detailMode}
        aria-label="간단/상세 모드 전환"
        onClick={() => setDetailMode((v) => !v)}
        className={`relative w-11 h-6 rounded-full border transition-colors cursor-pointer ${
          detailMode
            ? 'ds-btn-soft border-ds-border-accent'
            : 'bg-ds-ink/10 border-ds-ink/22'
        }`}
      >
        <span
          className={`block w-4.5 h-4.5 rounded-full bg-ds-solid-bg shadow transition-transform duration-200 ${
            detailMode ? 'translate-x-5.5' : 'translate-x-0.5'
          }`}
        />
      </button>
      <span
        className={`text-xs font-semibold transition-colors ${
          detailMode ? 'text-ds-ink' : 'text-ds-ink/50'
        }`}
      >
        상세
      </span>
    </label>
  );

  return (
    <div className="flex-1 min-h-0 flex flex-col lg:flex-row w-full text-ds-ink overflow-hidden">
      {/* Shared datalists for 발주처 / 사업명 / 지역 */}
      <datalist id="proposal-client-list">
        {CLIENT_OPTIONS.map((opt) => (
          <option key={opt} value={opt} />
        ))}
      </datalist>
      <datalist id="proposal-project-list">
        {PROJECT_OPTIONS.map((opt) => (
          <option key={opt} value={opt} />
        ))}
      </datalist>
      <datalist id="proposal-region-list">
        {REGION_OPTIONS.map((opt) => (
          <option key={opt} value={opt} />
        ))}
      </datalist>

      {/* ==================== LEFT / HUB PANE (FULL WIDTH HUB ↔ TRUE 50% EDGE-TO-EDGE COLUMN) ==================== */}
      <motion.div
        layout
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
        className={`flex flex-col min-h-0 overflow-hidden ${
          isResultsOpen
            ? isResultsExpanded
              ? 'hidden'
              : 'hidden lg:flex lg:w-1/2 h-full border-r border-ds-ink/12'
            : 'flex-1 w-full h-full'
        }`}
      >
        {!isResultsOpen ? (
          /* ── MODE A: FULL-VIEWPORT IMAGE 2 HERO HUB ── */
          <>
            {renderTopNav?.(false)}
            <div
              data-scroll-area
              className="mr-scroll flex-1 min-h-0 overflow-y-auto px-5 sm:px-10 py-5 sm:py-7 pb-24"
            >
              <div className="relative w-full max-w-[1200px] mx-auto min-h-full flex flex-col justify-between gap-6">
                {/* Subtle Arched Luminous Glow behind Prompt Bar */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[120px] left-1/2 -translate-x-1/2 w-[min(94%,900px)] h-[220px] rounded-full opacity-55 ds-horizon-glow"
                />

                {/* Top Sub-Banner (Image 2: 제안서 자동 생성 + 간단/상세) */}
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-ds-ink/10">
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span className="flex items-center gap-2 font-display text-base font-bold tracking-tight text-ds-ink whitespace-nowrap">
                      <Sparkles className="w-4 h-4 ds-accent-icon shrink-0" />
                      <span>제안서 자동 생성</span>
                    </span>
                    <span aria-hidden="true" className="hidden sm:inline text-ds-ink/25">|</span>
                    <span className="text-xs text-ds-ink/60 truncate">
                      {detailMode
                        ? '자연어로 요청한 내용을 바탕으로 제안서를 자동으로 생성합니다.'
                        : '자연어로 요청만 쓰고 바로 제안서를 생성하세요.'}
                    </span>
                  </div>
                  {renderDetailToggle()}
                </div>

                {/* 4-Column Inline Conditions + Centered Prompt Pill + Example Chips */}
                <div className="relative z-10 flex flex-col gap-6">
                  {detailMode && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-0 lg:divide-x lg:divide-ds-ink/12">
                      <label className="flex flex-col gap-1.5 lg:pr-5">
                        <span className="text-[11.5px] font-semibold text-ds-ink/75">
                          발주처
                        </span>
                        <input
                          type="text"
                          list="proposal-client-list"
                          value={client}
                          onChange={(e) => setClient(e.target.value)}
                          placeholder="전체"
                          className="w-full h-10 rounded-xl ds-input px-3 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                        />
                      </label>

                      <label className="flex flex-col gap-1.5 lg:px-5">
                        <span className="text-[11.5px] font-semibold text-ds-ink/75">
                          사업명
                        </span>
                        <input
                          type="text"
                          list="proposal-project-list"
                          value={projectName}
                          onChange={(e) => setProjectName(e.target.value)}
                          placeholder="전체"
                          className="w-full h-10 rounded-xl ds-input px-3 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                        />
                      </label>

                      <div className="flex flex-col gap-1.5 lg:px-5">
                        <span className="text-[11.5px] font-semibold text-ds-ink/75">
                          사업유형
                        </span>
                        <DSDropdown
                          ariaLabel="사업유형 선택"
                          value={projectType}
                          onChange={setProjectType}
                          options={PROJECT_TYPES.map((pt) => ({
                            value: pt,
                            label: pt,
                          }))}
                          className="w-full h-10"
                        />
                      </div>

                      <label className="flex flex-col gap-1.5 lg:pl-5">
                        <span className="text-[11.5px] font-semibold text-ds-ink/75">
                          지역
                        </span>
                        <input
                          type="text"
                          list="proposal-region-list"
                          value={region}
                          onChange={(e) => setRegion(e.target.value)}
                          placeholder="전국"
                          className="w-full h-10 rounded-xl ds-input px-3 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                        />
                      </label>
                    </div>
                  )}

                  {/* Centered Pill Prompt Bar */}
                  <div className="flex flex-col items-center gap-3.5 pt-1">
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!freeText.trim()) {
                          setFreeText(EXAMPLE_REQ);
                        }
                        runProposalGeneration(false);
                      }}
                      className="w-full max-w-[820px] flex items-center gap-2 p-1.5 pl-4 sm:pl-5 rounded-full ds-search-bar"
                    >
                      <Search className="w-4 h-4 sm:w-5 sm:h-5 ds-accent-icon opacity-80 shrink-0" />
                      <input
                        type="text"
                        value={freeText}
                        onChange={(e) => setFreeText(e.target.value)}
                        placeholder="무엇을 만들까요? (자연어로 요청)"
                        className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-ds-ink placeholder:text-ds-ink/50 focus:outline-none py-2"
                      />
                      {freeText && (
                        <button
                          type="button"
                          onClick={() => setFreeText('')}
                          aria-label="요청 내용 지우기"
                          className="p-1.5 text-ds-ink/45 hover:text-ds-ink cursor-pointer shrink-0"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={viewMode === 'generating'}
                        className="px-6 sm:px-7 py-2 sm:py-2.5 rounded-full ds-btn-accent disabled:opacity-50 text-xs sm:text-sm font-bold active:scale-[0.98] cursor-pointer shrink-0 shadow-sm whitespace-nowrap"
                      >
                        자동 작성
                      </button>
                    </form>

                    {/* Example Prompt Chips Row */}
                    <div className="w-full max-w-[880px] flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleFillExample}
                        className="px-2.5 py-1 rounded-full ds-btn-soft text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                      >
                        예시
                      </button>
                      {PROPOSAL_EXAMPLE_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => {
                            setFreeText(chip);
                            runProposalGeneration(false);
                          }}
                          className="px-3 py-1 rounded-full ds-btn-ghost text-[11.5px] cursor-pointer whitespace-nowrap"
                        >
                          {chip}
                        </button>
                      ))}
                      {hasResultHistory && (
                        <button
                          type="button"
                          onClick={openProposalResults}
                          className="px-3 py-1 rounded-full ds-btn-soft text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <span>생성 결과 다시 보기</span>
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* 4-Column Feature Cards Grid (Image 2 Structure) */}
                <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch">
                  {/* Card 1: 목차/섹션 구성 */}
                  <section className="mr-glass-card rounded-xl p-5 flex flex-col justify-between gap-4 text-ds-ink">
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveToolModal('sections')}
                        className="flex items-center justify-between gap-2 text-left group cursor-pointer"
                      >
                        <span className="flex items-center gap-2 font-display text-[15px] font-bold text-ds-ink">
                          <Layers className="w-4 h-4 ds-accent-icon shrink-0" />
                          <span>목차/섹션 구성</span>
                        </span>
                        <ArrowRight className="w-4 h-4 text-ds-ink/55 group-hover:text-ds-ink group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                      <p className="text-[11.5px] text-ds-ink/65 leading-relaxed">
                        요청에 맞는 제안서 목차를 자동으로 구성하고 편집합니다.
                      </p>
                    </div>

                    <div className="my-1">
                      <OutlineCardIllustration />
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveToolModal('sections')}
                      className="w-full h-9 rounded-xl ds-btn-ghost text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Pencil className="w-3.5 h-3.5 ds-accent-icon" />
                      <span>목차 구성/편집 ({sections.length})</span>
                    </button>
                  </section>

                  {/* Card 2: 고급 설정 */}
                  <section className="mr-glass-card rounded-xl p-5 flex flex-col justify-between gap-4 text-ds-ink">
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => setActiveToolModal('advanced')}
                        className="flex items-center justify-between gap-2 text-left group cursor-pointer"
                      >
                        <span className="flex items-center gap-2 font-display text-[15px] font-bold text-ds-ink">
                          <SlidersHorizontal className="w-4 h-4 ds-accent-icon shrink-0" />
                          <span>고급 설정</span>
                        </span>
                        <ArrowRight className="w-4 h-4 text-ds-ink/55 group-hover:text-ds-ink group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                      <p className="text-[11.5px] text-ds-ink/65 leading-relaxed">
                        장표 테마, 출력 형식, 간지, 장수 제한 등 세부 조건을 설정할 수 있습니다.
                      </p>
                    </div>

                    <div className="my-1">
                      <AdvancedSettingsIllustration />
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveToolModal('advanced')}
                      className="w-full h-9 rounded-xl ds-btn-ghost text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Settings className="w-3.5 h-3.5 ds-accent-icon" />
                      <span>상세 설정 ({currentThemeLabel})</span>
                    </button>
                  </section>

                  {/* Card 3: 보조 기능 */}
                  <section className="mr-glass-card rounded-xl p-5 flex flex-col justify-between gap-4 text-ds-ink">
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={handleRunKitSearch}
                        className="flex items-center justify-between gap-2 text-left group cursor-pointer"
                      >
                        <span className="flex items-center gap-2 font-display text-[15px] font-bold text-ds-ink">
                          <FolderOpen className="w-4 h-4 ds-accent-icon shrink-0" />
                          <span>보조 기능</span>
                        </span>
                        <ArrowRight className="w-4 h-4 text-ds-ink/55 group-hover:text-ds-ink group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                      <p className="text-[11.5px] text-ds-ink/65 leading-relaxed">
                        관련 자료를 찾아 활용하거나, 원본 덱을 기반으로 내용을 확장합니다.
                      </p>
                    </div>

                    <div className="my-1">
                      <AuxSearchComposeIllustration />
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={handleRunKitSearch}
                        className="h-9 px-2 rounded-xl ds-btn-ghost text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Search className="w-3 h-3 ds-accent-icon shrink-0" />
                        <span>관련 자료 찾기</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleComposeOriginalDeck}
                        className="h-9 px-2 rounded-xl ds-btn-ghost text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <FileStack className="w-3 h-3 ds-accent-icon shrink-0" />
                        <span>원본 덱 합본</span>
                      </button>
                    </div>
                  </section>

                  {/* Card 4: 자료 저장소 스캔 */}
                  <section className="mr-glass-card rounded-xl p-5 flex flex-col justify-between gap-4 text-ds-ink">
                    <div className="flex flex-col gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveToolModal('scan');
                          if (raidFiles.length === 0) handleRunSourceScan();
                        }}
                        className="flex items-center justify-between gap-2 text-left group cursor-pointer"
                      >
                        <span className="flex items-center gap-2 font-display text-[15px] font-bold text-ds-ink">
                          <Server className="w-4 h-4 ds-accent-icon shrink-0" />
                          <span>자료 저장소 스캔</span>
                        </span>
                        <ArrowRight className="w-4 h-4 text-ds-ink/55 group-hover:text-ds-ink group-hover:translate-x-0.5 transition-all shrink-0" />
                      </button>
                      <p className="text-[11.5px] text-ds-ink/65 leading-relaxed">
                        사내/RAID 폴더에서 인덱싱 가능한 문서를 찾아 추가로 활용합니다.
                      </p>
                    </div>

                    <div className="my-1">
                      <RaidServerFolderIllustration />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setActiveToolModal('scan');
                        if (raidFiles.length === 0) handleRunSourceScan();
                      }}
                      className="w-full h-9 rounded-xl ds-btn-ghost text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Database className="w-3.5 h-3.5 ds-accent-icon" />
                      <span>RAID/서버 자료 찾기</span>
                    </button>
                  </section>
                </div>
              </div>
            </div>
          </>
        ) : (
          /* ── MODE B LEFT 50% PANE: FLAT EDITORIAL SETTINGS COLUMN (NO BOX-IN-BOX!) ── */
          <div
            data-scroll-area
            className="mr-scroll flex-1 min-h-0 overflow-y-auto px-7 sm:px-10 xl:px-14 py-6 pb-24 flex flex-col"
          >
            {/* Anchored Mode Switcher + Close right inside Left 50% */}
            {renderTopNav?.(true)}

            {/* 제안서 자동 생성 Title + 간단/상세 Toggle anchored cleanly in Left 50% */}
            <div className="py-5 border-b border-ds-ink/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 ds-accent-icon shrink-0" />
                <h1 className="font-display text-lg font-bold tracking-tight text-ds-ink">
                  제안서 자동 생성
                </h1>
              </div>
              {renderDetailToggle()}
            </div>

            {/* Active Settings Summary + Prompt + Generate CTA */}
            <div className="py-5 border-b border-ds-ink/10 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-ds-ink/75">
                  <span className="px-2.5 py-0.5 rounded-full ds-accent-badge font-medium">
                    발주처: {effectiveClient || '전체'}
                  </span>
                  <span>{projectType}</span>
                  <span aria-hidden="true" className="text-ds-ink/30">·</span>
                  <span>{region || '전국'}</span>
                  <span aria-hidden="true" className="text-ds-ink/30">·</span>
                  <span className="tabular-nums">목차 {sections.length}개</span>
                  <span aria-hidden="true" className="text-ds-ink/30">·</span>
                  <span>{currentThemeLabel}</span>
                </div>
                <button
                  type="button"
                  onClick={handleFillExample}
                  className="text-[11px] font-semibold ds-accent-text hover:underline underline-offset-2 cursor-pointer"
                >
                  예시 채우기
                </button>
              </div>

              {/* Keyword Quick Expand */}
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={kwInput}
                  onChange={(e) => setKwInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleExpandPrompt();
                    }
                  }}
                  placeholder="키워드만 입력 → 요구사항 자동 작성"
                  className="flex-1 min-w-0 h-9 rounded-xl ds-input px-3 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleExpandPrompt}
                  className="h-9 px-3.5 rounded-xl ds-btn-ghost text-xs font-semibold cursor-pointer shrink-0"
                >
                  확장
                </button>
              </div>

              {kwHint && (
                <p
                  className={`text-[11px] ${
                    kwHint.tone === 'ok' ? 'text-status-success' : 'text-status-danger-text'
                  }`}
                >
                  {kwHint.text}
                </p>
              )}

              <textarea
                rows={3}
                value={freeText}
                onChange={(e) => setFreeText(e.target.value)}
                placeholder="예) 철도 IP-MPLS 전송장비 구축 제안서..."
                className="w-full rounded-xl ds-input px-3.5 py-2.5 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none resize-y leading-relaxed"
              />

              <button
                type="button"
                disabled={viewMode === 'generating'}
                onClick={() => runProposalGeneration(false)}
                className="w-full h-10 rounded-full ds-btn-accent disabled:opacity-50 text-xs font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] cursor-pointer shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>제안서 장표 다시 만들기</span>
              </button>
            </div>

            {/* Folded Hairline Accordion 1: 기본 조건 */}
            {detailMode && (
              <div className="border-b border-ds-ink/10">
                <button
                  type="button"
                  onClick={() => setCondOpen((v) => !v)}
                  className="w-full py-4 flex items-center justify-between text-left hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span className="text-[13px] font-semibold text-ds-ink">
                    기본 조건 (발주처 · 사업명 · 지역)
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-ds-ink/50 transition-transform ${
                      condOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {condOpen && (
                  <div className="pb-5 flex flex-col gap-3">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold text-ds-ink/70">발주처</span>
                      <input
                        type="text"
                        list="proposal-client-list"
                        value={client}
                        onChange={(e) => setClient(e.target.value)}
                        placeholder="전체"
                        className="w-full h-9 rounded-xl bg-ds-ink/[0.06] border border-ds-ink/16 px-3 text-xs text-ds-ink"
                      />
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-semibold text-ds-ink/70">사업명</span>
                      <input
                        type="text"
                        list="proposal-project-list"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        placeholder="전체"
                        className="w-full h-9 rounded-xl bg-ds-ink/[0.06] border border-ds-ink/16 px-3 text-xs text-ds-ink"
                      />
                    </label>
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold text-ds-ink/70">사업유형</span>
                        <DSDropdown
                          ariaLabel="사업유형 선택"
                          value={projectType}
                          onChange={setProjectType}
                          options={PROJECT_TYPES.map((pt) => ({
                            value: pt,
                            label: pt,
                          }))}
                          className="w-full h-9"
                        />
                      </div>
                      <label className="flex flex-col gap-1">
                        <span className="text-[11px] font-semibold text-ds-ink/70">지역</span>
                        <input
                          type="text"
                          list="proposal-region-list"
                          value={region}
                          onChange={(e) => setRegion(e.target.value)}
                          className="w-full h-9 rounded-xl ds-input px-3 text-xs text-ds-ink focus:outline-none"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Folded Hairline Accordion 2: 목차 / 섹션 구성 */}
            {detailMode && (
              <div className="border-b border-ds-ink/10">
                <button
                  type="button"
                  onClick={() => setSecEditorOpen((v) => !v)}
                  className="w-full py-4 flex items-center justify-between text-left hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span className="text-[13px] font-semibold text-ds-ink flex items-center gap-2.5">
                    <Layers className="w-4 h-4 ds-accent-icon" />
                    <span>목차 / 섹션 구성 ({sections.length}개)</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-ds-ink/50 transition-transform ${
                      secEditorOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {secEditorOpen && (
                  <div className="pb-5 flex flex-col gap-2.5">
                    <div className="divide-y divide-ds-ink/8 max-h-[220px] overflow-y-auto mr-scroll pr-1">
                      {sections.map((sec, idx) => (
                        <div
                          key={sec.sectionId}
                          className="py-2 flex items-center gap-2 text-xs"
                        >
                          <span className="flex-1 min-w-0 truncate text-ds-ink/90 font-medium">
                            {idx + 1}. {sec.title}
                          </span>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSection(idx, -1)}
                            className="w-6 h-6 rounded bg-ds-ink/8 hover:bg-ds-ink/20 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === sections.length - 1}
                            onClick={() => moveSection(idx, 1)}
                            className="w-6 h-6 rounded bg-ds-ink/8 hover:bg-ds-ink/20 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          {!sec.required && !sec.structural && (
                            <button
                              type="button"
                              onClick={() => removeSection(idx)}
                              className="w-6 h-6 rounded ds-btn-danger flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    {addableRemaining.length > 0 && (
                      <div className="flex items-center gap-2 pt-1">
                        <DSDropdown
                          ariaLabel="추가할 섹션 선택"
                          value={
                            addableRemaining.some((a) => a.sectionId === secAddPick)
                              ? secAddPick
                              : addableRemaining[0].sectionId
                          }
                          onChange={setSecAddPick}
                          options={addableRemaining.map((a) => ({
                            value: a.sectionId,
                            label: a.title,
                          }))}
                          className="flex-1 min-w-0 h-9"
                        />
                        <button
                          type="button"
                          onClick={addSection}
                          className="h-9 px-3.5 rounded-xl ds-btn-ghost text-xs font-semibold cursor-pointer shrink-0"
                        >
                          추가
                        </button>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={resetSections}
                      className="self-start text-xs ds-accent-text hover:underline underline-offset-2 cursor-pointer"
                    >
                      추천 목차 초기화
                    </button>
                    {secDirty && (
                      <p className="text-[11px] text-status-warning">
                        목차가 변경되었습니다 — 다시 만들기를 눌러 반영하세요.
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Folded Hairline Accordion 3: 고급 설정 */}
            {detailMode && (
              <div className="border-b border-ds-ink/10">
                <button
                  type="button"
                  onClick={() => setAdvOpen((v) => !v)}
                  className="w-full py-4 flex items-center justify-between text-left hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span className="text-[13px] font-semibold text-ds-ink flex items-center gap-2.5">
                    <SlidersHorizontal className="w-4 h-4 ds-accent-icon" />
                    <span>고급 설정 ({currentThemeLabel})</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-ds-ink/50 transition-transform ${
                      advOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {advOpen && (
                  <div className="pb-5 flex flex-col gap-3">
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-ds-ink/65">장표 테마</span>
                      <DSDropdown
                        ariaLabel="장표 테마 선택"
                        value={themeId}
                        onChange={(val) => setThemeId(val as ProposalThemeId)}
                        options={THEME_OPTIONS.map((t) => ({
                          value: t.id,
                          label: t.label,
                        }))}
                        className="w-full h-9"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-ds-ink/65">출력 형식</span>
                      <DSDropdown
                        ariaLabel="출력 형식 선택"
                        value={proposalFormat}
                        onChange={(val) =>
                          setProposalFormat(
                            val as 'proposal_deck' | 'portrait_document'
                          )
                        }
                        options={[
                          {
                            value: 'proposal_deck',
                            label: '제안서 장표형 (OTDR 스타일·권장)',
                          },
                          {
                            value: 'portrait_document',
                            label: '세로 조립 계획서형',
                          },
                        ]}
                        className="w-full h-9"
                      />
                    </div>
                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] text-ds-ink/65">출력 방식</span>
                      <DSDropdown
                        ariaLabel="출력 방식 선택"
                        value={assemblyMode}
                        onChange={(val) =>
                          setAssemblyMode(val as 'editable_recompose' | 'image')
                        }
                        options={[
                          {
                            value: 'editable_recompose',
                            label: '편집 가능형 Beta (권장)',
                          },
                          { value: 'image', label: '빠른 이미지형' },
                        ]}
                        className="w-full h-9"
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs text-ds-ink/85 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={includeDividers}
                        onChange={(e) => setIncludeDividers(e.target.checked)}
                        className="w-4 h-4 accent-white rounded cursor-pointer"
                      />
                      <span>섹션 간지(대분류 Ⅰ~Ⅳ) 포함</span>
                    </label>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] text-ds-ink/65">최대 본문 장수 (0 = 제한 없음)</span>
                      <input
                        type="number"
                        min={0}
                        max={60}
                        value={maxBodySlides}
                        onChange={(e) =>
                          setMaxBodySlides(
                            Math.max(0, Math.min(60, Number(e.target.value) || 0))
                          )
                        }
                        className="w-full h-9 rounded-xl ds-input px-3 text-xs text-ds-ink tabular-nums focus:outline-none"
                      />
                    </label>
                  </div>
                )}
              </div>
            )}

            {/* Folded Hairline Accordion 4: 보조 기능 */}
            {detailMode && (
              <div className="border-b border-ds-ink/10">
                <button
                  type="button"
                  onClick={() => setAuxOpen((v) => !v)}
                  className="w-full py-4 flex items-center justify-between text-left hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span className="text-[13px] font-semibold text-ds-ink flex items-center gap-2.5">
                    <FolderOpen className="w-4 h-4 ds-accent-icon" />
                    <span>보조 기능 (관련 자료 · 합본)</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-ds-ink/50 transition-transform ${
                      auxOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {auxOpen && (
                  <div className="pb-5 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-ds-ink/70">참고 원본 개수</span>
                      <DSDropdown
                        size="sm"
                        ariaLabel="참고 원본 개수"
                        value={kitK}
                        onChange={setKitK}
                        options={[5, 10, 20, 30, 50].map((n) => ({
                          value: n,
                          label: `${n}개`,
                        }))}
                        className="w-24 rounded-lg"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={handleRunKitSearch}
                        className="h-9 rounded-xl ds-btn-ghost text-xs font-semibold cursor-pointer"
                      >
                        ① 관련 자료 찾기
                      </button>
                      <button
                        type="button"
                        onClick={handleComposeOriginalDeck}
                        className="h-9 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
                      >
                        ② 원본 덱 합본
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Folded Hairline Accordion 5: 자료 저장소 스캔 */}
            {detailMode && (
              <div className="border-b border-ds-ink/10">
                <button
                  type="button"
                  onClick={() => setScanOpen((v) => !v)}
                  className="w-full py-4 flex items-center justify-between text-left hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <span className="text-[13px] font-semibold text-ds-ink flex items-center gap-2.5">
                    <Database className="w-4 h-4 ds-accent-icon" />
                    <span>자료 저장소 스캔</span>
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-ds-ink/50 transition-transform ${
                      scanOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {scanOpen && (
                  <div className="pb-5 flex flex-col gap-2.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={scanQuery}
                        onChange={(e) => setScanQuery(e.target.value)}
                        placeholder="파일명 필터(선택)"
                        className="flex-1 min-w-0 h-9 rounded-xl bg-ds-ink/[0.06] border border-ds-ink/16 px-3 text-xs text-ds-ink placeholder:text-ds-ink/40"
                      />
                      <button
                        type="button"
                        onClick={handleRunSourceScan}
                        className="h-9 px-3.5 rounded-xl bg-ds-ink/14 hover:bg-ds-ink/22 border border-ds-ink/18 text-xs font-semibold cursor-pointer shrink-0"
                      >
                        스캔
                      </button>
                    </div>
                    {raidFiles.length > 0 && (
                      <div className="flex flex-col gap-2">
                        <div className="max-h-[150px] overflow-y-auto mr-scroll divide-y divide-ds-ink/8">
                          {raidFiles.map((rf) => {
                            const checked = raidSelectedIds.includes(rf.id);
                            return (
                              <label
                                key={rf.id}
                                className="flex items-center gap-2 py-2 text-xs cursor-pointer hover:bg-ds-ink/[0.04]"
                              >
                                <input
                                  type="checkbox"
                                  disabled={rf.indexed}
                                  checked={checked}
                                  onChange={() =>
                                    setRaidSelectedIds((prev) =>
                                      prev.includes(rf.id)
                                        ? prev.filter((id) => id !== rf.id)
                                        : [...prev, rf.id]
                                    )
                                  }
                                  className="w-3.5 h-3.5 accent-white shrink-0"
                                />
                                <span className="flex-1 min-w-0 truncate text-ds-ink/85">
                                  {rf.name}
                                </span>
                                <span
                                  className={`text-[10px] font-semibold shrink-0 ${
                                    rf.indexed ? 'text-status-success' : 'text-status-warning'
                                  }`}
                                >
                                  {rf.indexed ? '완료' : '미완료'}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={handleIndexSelectedRaid}
                          className="self-start px-3.5 py-1.5 rounded-full ds-btn-solid text-xs font-semibold cursor-pointer"
                        >
                          선택 파일 인덱싱
                        </button>
                      </div>
                    )}
                    {raidMsg && <p className="text-xs text-status-success">{raidMsg}</p>}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </motion.div>

      {/* ==================== RIGHT PROPOSAL RESULTS PANE (DEFAULT 50% SPLIT ↔ EXPANDED 100% FULL WIDTH) ==================== */}
      <AnimatePresence>
        {isResultsOpen && (
          <motion.section
            key="proposal-results-pane"
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-20 h-full ds-pane-results overflow-visible flex flex-col transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
              isResultsExpanded ? 'w-full' : 'w-full lg:w-1/2'
            }`}
          >
            {/* Top Mode Switcher Bar (shown when results are expanded to full width, or on mobile where left pane is hidden) */}
            <div
              className={
                isResultsExpanded ? 'block shrink-0' : 'block lg:hidden shrink-0'
              }
            >
              {renderTopNav?.(false)}
            </div>

            {/* Body Container (overflow-visible so left-edge expand handle protrudes cleanly outward over divider) */}
            <div className="relative flex-1 min-h-0 flex flex-col overflow-visible">
              {/* ==================== LEFT-EDGE BOOKMARK TABS (원본 제안서 / 슬라이드 후보) ==================== */}
              <div className="absolute left-0 top-[96px] z-30 flex flex-col items-start gap-2 pointer-events-none">
                <button
                  type="button"
                  onClick={() =>
                    setRefDrawerTab((prev) => (prev === 'decks' ? null : 'decks'))
                  }
                  title="참고된 원본 제안서 서랍 열기"
                  className={`pointer-events-auto group rounded-r-xl pl-1.5 pr-2 py-2.5 border border-l-0 transition-all cursor-pointer flex flex-col items-center gap-1.5 shadow-lg ${
                    refDrawerTab === 'decks'
                      ? 'ds-btn-accent border-transparent'
                      : 'ds-bookmark-idle'
                  }`}
                >
                  <FileStack
                    className={`w-3.5 h-3.5 shrink-0 ${
                      refDrawerTab === 'decks' ? 'opacity-90' : 'ds-accent-icon'
                    }`}
                  />
                  <span className="[writing-mode:vertical-rl] text-[10.5px] font-bold tracking-wider leading-none">
                    원본 제안서
                  </span>
                  <span
                    className={`px-1 py-0.5 rounded text-[9.5px] font-bold tabular-nums leading-none ${
                      refDrawerTab === 'decks'
                        ? 'bg-ds-ink/[0.04]'
                        : 'ds-accent-badge'
                    }`}
                  >
                    {kitMatches.decks.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setRefDrawerTab((prev) =>
                      prev === 'candidates' ? null : 'candidates'
                    )
                  }
                  title="검색된 슬라이드 후보 서랍 열기"
                  className={`pointer-events-auto group rounded-r-xl pl-1.5 pr-2 py-2.5 border border-l-0 transition-all cursor-pointer flex flex-col items-center gap-1.5 shadow-lg ${
                    refDrawerTab === 'candidates'
                      ? 'ds-btn-accent border-transparent'
                      : 'ds-bookmark-idle'
                  }`}
                >
                  <Layers
                    className={`w-3.5 h-3.5 shrink-0 ${
                      refDrawerTab === 'candidates'
                        ? 'opacity-90'
                        : 'ds-accent-icon'
                    }`}
                  />
                  <span className="[writing-mode:vertical-rl] text-[10.5px] font-bold tracking-wider leading-none">
                    슬라이드 후보
                  </span>
                  <span
                    className={`px-1 py-0.5 rounded text-[9.5px] font-bold tabular-nums leading-none ${
                      refDrawerTab === 'candidates'
                        ? 'bg-ds-ink/[0.04]'
                        : 'bg-ds-ink/14 text-ds-ink/90'
                    }`}
                  >
                    {kitMatches.candidateSlides.length}
                  </span>
                </button>
              </div>

              {/* ==================== BOTTOM-LEFT PROTRUDING RESULT EXPAND/COLLAPSE HANDLE ==================== */}
              <button
                type="button"
                onClick={() => setIsResultsExpanded((prev) => !prev)}
                aria-expanded={isResultsExpanded}
                aria-label={
                  isResultsExpanded
                    ? '결과 접기 (검색과 반반 보기)'
                    : '결과 펼치기 (결과 전체 화면)'
                }
                title={
                  isResultsExpanded
                    ? '반반 레이아웃(검색+결과)으로 돌아가기'
                    : '결과 화면 전체로 펼치기'
                }
                className={`hidden lg:flex absolute left-0 bottom-6 z-30 group transition-all duration-300 cursor-pointer flex-col items-center gap-1.5 shadow-lg ${
                  isResultsExpanded
                    ? 'translate-x-0 rounded-r-xl pl-1.5 pr-2 py-2.5 border border-l-0 ds-btn-accent border-transparent'
                    : '-translate-x-full rounded-l-xl pl-2 pr-1.5 py-2.5 border border-r-0 ds-bookmark-idle hover:brightness-110'
                }`}
              >
                {isResultsExpanded ? (
                  <ChevronRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                ) : (
                  <ChevronLeft className="w-4 h-4 ds-accent-icon shrink-0 transition-transform group-hover:-translate-x-0.5" />
                )}
                <span className="[writing-mode:vertical-rl] text-[10.5px] font-bold tracking-wider leading-none">
                  {isResultsExpanded ? '결과 접기' : '결과 펼치기'}
                </span>
              </button>

              {/* Inner Clipped Viewport (Pinned/Floating Header + Reference Drawer + Scrollable Results + Bottom Floating Bar) */}
              <div className="relative flex-1 min-h-0 overflow-hidden flex flex-col">
                {viewMode === 'studio' && studioResult ? (
                  /* Always-visible Pinned Top Action Bar for Studio Result */
                  <div className="relative z-20 shrink-0 pl-12 sm:pl-14 pr-5 sm:pr-7 py-3 ds-floating-header border-b border-ds-ink/12 flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex items-baseline gap-2 text-xs sm:text-[13.5px]">
                        <span className="font-bold text-ds-ink whitespace-nowrap">
                          생성된 제안서 ({totalStudioSlides}장)
                        </span>
                        <span className="text-ds-ink/55 truncate max-w-[180px] sm:max-w-[260px]">
                          · {effectiveProject || freeText.slice(0, 26) || '제안서 초안'}
                        </span>
                      </div>
                      <span className="text-[10.5px] text-ds-ink/50 truncate hidden sm:block">
                        아래 구성안에서 장표를 교체·추가한 뒤 하단 노란색 버튼으로 반영할 수 있습니다.
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleOpenProposalPreview}
                        className="h-8 sm:h-9 px-3 sm:px-3.5 rounded-full ds-btn-accent text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shadow-sm"
                      >
                        <Eye className="w-3.5 h-3.5 shrink-0" />
                        <span>제안서 미리보기</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenRegisterDocModal}
                        className={`h-8 sm:h-9 px-3 sm:px-3.5 rounded-full text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap ${
                          registeredBuiltAt === studioResult.builtAt
                            ? 'ds-badge-success border border-status-success/40'
                            : 'bg-ds-ink/12 hover:bg-ds-ink/20 border border-ds-ink/20 text-ds-ink'
                        }`}
                      >
                        {registeredBuiltAt === studioResult.builtAt ? (
                          <>
                            <Check className="w-3.5 h-3.5 shrink-0" />
                            <span>문서 등록 완료</span>
                          </>
                        ) : (
                          <>
                            <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
                            <span>문서 등록</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={isExporting}
                        onClick={handleExportStudioPptx}
                        className="h-8 sm:h-9 px-3.5 sm:px-4 rounded-full ds-btn-solid disabled:opacity-60 text-[11px] sm:text-xs font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shadow-md"
                      >
                        <Download className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isExporting
                            ? '생성 중...'
                            : `PPT 다운로드 (${totalStudioSlides}장)`}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleSyncStudioToBasket}
                        title="생성된 장표를 담은 장표함에 추가"
                        className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-full bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/14 text-[11px] font-semibold text-ds-ink/85 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span className="hidden sm:inline">담은 장표</span>
                      </button>

                      {/* Mobile-only back to search conditions button */}
                      <button
                        type="button"
                        onClick={closeProposalResults}
                        title="검색 조건 입력 화면으로 이동"
                        className="flex lg:hidden h-8 px-2.5 rounded-full ds-btn-ghost text-[11px] font-semibold items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>조건</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Floating Translucent Scroll-Aware Header Bar for Kit / Generating / Compose */
                  <div
                    className={`absolute top-0 inset-x-0 z-20 px-5 sm:px-7 py-3.5 ds-floating-header transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isResultHeaderHidden
                        ? '-translate-y-full opacity-0 pointer-events-none'
                        : 'translate-y-0 opacity-100'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-col gap-0.5 min-w-0">
                        <div className="flex items-baseline gap-2 text-xs sm:text-[13.5px]">
                          <span className="font-bold text-ds-ink">
                            {viewMode === 'compose'
                              ? '원본 덱 합본 결과'
                              : viewMode === 'generating'
                                ? '제안서 생성 중...'
                                : `관련 참고 자료 (${kitMatches.decks.length}건)`}
                          </span>
                          <span className="text-ds-ink/55 truncate max-w-[200px] sm:max-w-[280px]">
                            · {effectiveProject || freeText.slice(0, 26) || '제안서 초안'}
                          </span>
                        </div>
                        <span className="text-[10.5px] text-ds-ink/55 truncate">
                          {STEPPER_STEPS.find((s) => s.n === activeStep)?.label ?? '생성 결과'} · 슬라이드 교체·미리보기·PPT 다운로드 지원
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {studioResult && (
                          <button
                            type="button"
                            onClick={() => setViewMode('studio')}
                            className="px-3 py-1.5 rounded-full ds-btn-solid text-[11px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            스튜디오 보기
                          </button>
                        )}
                        {/* Mobile-only back to search conditions button */}
                        <button
                          type="button"
                          onClick={closeProposalResults}
                          title="검색 조건 입력 화면으로 이동"
                          className="flex lg:hidden px-3 py-1.5 rounded-full ds-btn-ghost text-[11px] font-semibold items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>검색 조건</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

            {/* ==================== SLIDE-OUT LEFT REFERENCE DRAWER (참고 자료 서랍) ==================== */}
            <AnimatePresence>
              {refDrawerTab && (
                <>
                  <motion.div
                    key="ref-drawer-backdrop"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={() => setRefDrawerTab(null)}
                    className="absolute inset-0 z-30 bg-ds-base/55 backdrop-blur-[2px]"
                  />

                  <motion.aside
                    key="ref-drawer-panel"
                    initial={{ x: '-100%' }}
                    animate={{ x: 0 }}
                    exit={{ x: '-100%' }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="absolute inset-y-0 left-0 z-40 w-[92%] sm:w-[480px] max-w-[94%] flex flex-col ds-drawer text-ds-ink"
                  >
                    {/* Drawer Header + Segmented Switcher */}
                    <div className="px-4 sm:px-5 pt-4 pb-3 border-b border-ds-ink/12 flex flex-col gap-3 shrink-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="w-1 h-4 rounded-full ds-accent-bar" />
                          <h3 className="font-display text-sm font-bold text-ds-ink">
                            참고 자료
                          </h3>
                        </div>
                        <button
                          type="button"
                          onClick={() => setRefDrawerTab(null)}
                          className="px-2.5 py-1 rounded-lg ds-btn-ghost text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span>서랍 접기</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-ds-ink/[0.06] border border-ds-ink/12">
                        <button
                          type="button"
                          onClick={() => setRefDrawerTab('decks')}
                          className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                            refDrawerTab === 'decks'
                              ? 'ds-btn-solid shadow-sm'
                              : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                          }`}
                        >
                          <FileStack className="w-3.5 h-3.5 shrink-0" />
                          <span>참고된 원본 제안서</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                              refDrawerTab === 'decks'
                                ? 'bg-ds-ink/[0.04]'
                                : 'bg-ds-ink/12 text-ds-ink/80'
                            }`}
                          >
                            {kitMatches.decks.length}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setRefDrawerTab('candidates')}
                          className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                            refDrawerTab === 'candidates'
                              ? 'ds-btn-solid shadow-sm'
                              : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                          }`}
                        >
                          <Layers className="w-3.5 h-3.5 shrink-0" />
                          <span>검색된 슬라이드 후보</span>
                          <span
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold tabular-nums ${
                              refDrawerTab === 'candidates'
                                ? 'bg-ds-ink/[0.04]'
                                : 'bg-ds-ink/12 text-ds-ink/80'
                            }`}
                          >
                            {kitMatches.candidateSlides.length}
                          </span>
                        </button>
                      </div>
                    </div>

                    {/* Drawer Scrollable Content */}
                    <div
                      data-scroll-area
                      className="mr-scroll flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-3.5 flex flex-col gap-2.5"
                    >
                      {refDrawerTab === 'decks' ? (
                        kitMatches.decks.map((deck) => (
                          <div
                            key={deck.id}
                            className="rounded-xl ds-surface-card px-3.5 py-3 flex flex-col gap-2"
                          >
                            <div className="flex items-start gap-2.5">
                              <span className="font-mono text-xs font-bold ds-accent-badge tabular-nums px-1.5 py-0.5 rounded shrink-0 mt-0.5">
                                {deck.scorePct}%
                              </span>
                              <div className="flex-1 min-w-0">
                                <div className="text-xs font-semibold text-ds-ink leading-snug break-all">
                                  {deck.fileName}
                                </div>
                                <div className="text-[11px] text-ds-ink/55 mt-0.5 leading-relaxed">
                                  {deck.reason}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-ds-ink/8">
                              <button
                                type="button"
                                onClick={() => openSourceDeckViewer(deck)}
                                className="px-2.5 py-1.5 rounded-lg ds-btn-ghost text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3 h-3" />
                                <span>미리보기</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadSourceDeck(deck)}
                                className="px-2.5 py-1.5 rounded-lg ds-btn-accent text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <Download className="w-3 h-3" />
                                <span>원본 열기</span>
                              </button>
                            </div>
                          </div>
                        ))
                      ) : (
                        kitMatches.candidateSlides.map((slide) => {
                          const isPicked = selectedSlideIds.includes(slide.id);
                          return (
                            <div
                              key={slide.id}
                              className="rounded-xl ds-surface-card p-3 flex flex-col gap-2"
                            >
                              <div className="flex items-start gap-2.5">
                                <button
                                  type="button"
                                  onClick={() => onPreviewSlide(slide)}
                                  className="w-[88px] aspect-[16/10] rounded-lg overflow-hidden bg-paper-bg border border-ds-ink/20 shrink-0 cursor-pointer"
                                  title="클릭하여 크게 보기"
                                >
                                  <SlideThumbnailSvg slide={slide} />
                                </button>
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs font-semibold text-ds-ink leading-snug">
                                    {slide.title}
                                  </div>
                                  <div className="text-[10.5px] text-ds-ink/55 mt-0.5 break-all">
                                    {slide.fileName} · p.{slide.pageNumber} ·{' '}
                                    <b className="text-ds-ink/80">{slide.slideType}</b>
                                  </div>
                                  <div className="flex flex-wrap gap-1 mt-1.5">
                                    {slide.keywords.slice(0, 5).map((kw) => (
                                      <span
                                        key={kw}
                                        className="px-1.5 py-0.5 rounded ds-accent-badge text-[10px]"
                                      >
                                        {kw}
                                      </span>
                                    ))}
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-ds-ink/8">
                                <span className="text-[10.5px] text-ds-ink/60 truncate">
                                  {slide.matchedTerms.length > 0
                                    ? `키워드 '${slide.matchedTerms[0]}' 일치 (유사도 ${Math.min(99, Math.round(slide.score * 100))}%)`
                                    : `요청과 의미적으로 유사합니다 (유사도 ${Math.min(99, Math.round(slide.score * 100))}%).`}
                                </span>
                                <div className="flex items-center gap-1.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onPreviewSlide(slide)}
                                    className="px-2 py-1 rounded-lg bg-ds-ink/10 hover:bg-ds-ink/20 text-[10.5px] font-medium text-ds-ink/85 cursor-pointer"
                                  >
                                    미리보기
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onChangeSelectedSlideIds(
                                        isPicked
                                          ? selectedSlideIds.filter((id) => id !== slide.id)
                                          : [...selectedSlideIds, slide.id]
                                      )
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer transition-colors ${
                                      isPicked
                                        ? 'bg-ds-ink/18 border border-ds-ink/35 text-ds-ink'
                                        : 'ds-btn-solid'
                                    }`}
                                  >
                                    {isPicked ? '담김 ✓' : '담기'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </motion.aside>
                </>
              )}
            </AnimatePresence>

            {/* Pure Full-Height Scrollable Proposal Results Viewport */}
            <div
              ref={resultScrollRef}
              data-scroll-area
              onScroll={handleProposalResultScroll}
              className={`mr-scroll flex-1 min-h-0 overflow-y-auto pl-12 sm:pl-14 pr-5 sm:pr-7 flex flex-col gap-5 ${
                viewMode === 'studio' && studioResult
                  ? 'pt-5 pb-28'
                  : 'pt-[92px] sm:pt-[80px] pb-24'
              }`}
            >

          {/* ── STATE A: GENERATING PROGRESS ── */}
          {viewMode === 'generating' && (
            <div className="rounded-2xl bg-ds-ink/[0.06] border border-ds-ink/16 p-6 flex flex-col gap-3">
              <div className="flex items-center justify-between text-sm font-semibold">
                <span className="flex items-center gap-2">
                  <RefreshCw className="w-4 h-4 animate-spin text-ds-ink" />
                  <span>{genProgress.head}</span>
                </span>
                <span className="text-xs text-ds-ink/60 tabular-nums">
                  {genProgress.secs}초
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-ds-ink/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-ds-accent transition-all duration-300"
                  style={{ width: `${genProgress.pct}%` }}
                />
              </div>
              <p className="text-xs text-ds-ink/70">
                {genProgress.stage} · 선택한 테마 및 목차 기준으로 STN 제안서 장표를 자동 조립하고 있습니다.
              </p>
            </div>
          )}

          {/* ── STATE B: KIT SEARCH RESULT (① 관련 자료 찾기 / 초기 화면) ── */}
          {viewMode === 'kit' && (
            <div className="flex flex-col gap-4">
              {/* 파악한 조건 & 추가 안내 */}
              <div className="flex flex-col gap-1.5 text-xs">
                <p className="text-ds-ink/75">
                  <b className="text-ds-ink">파악한 조건:</b>{' '}
                  {[
                    effectiveClient ? `발주처 ${effectiveClient}` : null,
                    `유형 ${projectType}`,
                    `사업명 ${effectiveProject || freeText.slice(0, 24)}`,
                    `지역 ${region || '전국'}`,
                  ]
                    .filter(Boolean)
                    .join(' / ')}
                </p>
                {!effectiveClient && (
                  <p className="text-[11.5px] text-status-warning-text">
                    <b>추가로 알려주면 더 정확:</b> 발주처
                  </p>
                )}
              </div>

              {/* 추천 목차 (표준) */}
              <div className="flex flex-col gap-2">
                <h3 className="text-xs font-bold text-ds-ink border-l-2 border-ds-ink pl-2.5">
                  추천 목차 (표준)
                </h3>
                <div className="rounded-2xl bg-ds-ink/[0.05] border border-ds-ink/12 px-4 py-2 grid grid-cols-1 sm:grid-cols-2 gap-x-6 divide-y divide-ds-ink/8 sm:divide-y-0">
                  {sections.map((sec, idx) => (
                    <div
                      key={sec.sectionId}
                      className="py-1.5 text-xs font-semibold text-ds-ink/90 border-b border-dashed border-ds-ink/10 last:border-b-0"
                    >
                      {idx + 1}. {sec.title}
                    </div>
                  ))}
                </div>
              </div>

              {/* 검색 완료 안내 배너 */}
              <div className="rounded-xl ds-badge-success px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2">
                <span>
                  검색 완료. <b className="text-ds-ink">③ 제안서 장표 만들기</b>를 누르면 아래 자료로 제안서 장표가 생성됩니다.
                </span>
                <button
                  type="button"
                  onClick={() => runProposalGeneration(false)}
                  className="px-3 py-1 rounded-full ds-btn-solid text-[11px] font-bold cursor-pointer shrink-0"
                >
                  바로 생성 →
                </button>
              </div>

              {/* Compact Reference Drawer Quick Launchers (keeps main flow crisp & uncluttered) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => setRefDrawerTab('decks')}
                  className="rounded-xl ds-surface-card px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileStack className="w-4 h-4 ds-accent-icon shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-ds-ink truncate">
                        참고된 원본 제안서 ({kitMatches.decks.length})
                      </div>
                      <div className="text-[11px] text-ds-ink/55 truncate">
                        왼쪽 책갈피 서랍에서 미리보기 · 원본 열기
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ds-ink/50 shrink-0" />
                </button>

                <button
                  type="button"
                  onClick={() => setRefDrawerTab('candidates')}
                  className="rounded-xl ds-surface-card px-4 py-3 flex items-center justify-between gap-2 text-left cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Layers className="w-4 h-4 ds-accent-icon shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-ds-ink truncate">
                        검색된 슬라이드 후보 ({kitMatches.candidateSlides.length})
                      </div>
                      <div className="text-[11px] text-ds-ink/55 truncate">
                        왼쪽 책갈피 서랍에서 후보 확인 · 담기
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-ds-ink/50 shrink-0" />
                </button>
              </div>
            </div>
          )}

          {/* ── STATE C: COMPOSE ORIGINAL DECK RESULT (② 원본 덱 기반 합본) ── */}
          {viewMode === 'compose' && composeResult && (
            <div className="flex flex-col gap-3.5">
              <div className="rounded-2xl bg-ds-ink/[0.06] border border-ds-ink/18 p-4 flex flex-col gap-2">
                <div className="text-sm font-bold text-ds-ink">
                  ② 합본 완성 (원본 디자인 + 새 내용)
                </div>
                <div className="text-xs text-ds-ink/80 font-medium">
                  {composeResult.sourceFile}
                </div>
                <p className="text-xs text-ds-ink/60">
                  원본 디자인 {composeResult.baseSlides}슬라이드 + 새 내용{' '}
                  {composeResult.addedSlides}슬라이드 = 총{' '}
                  {composeResult.baseSlides + composeResult.addedSlides}슬라이드
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={isExporting}
                    onClick={async () => {
                      setIsExporting(true);
                      try {
                        await exportSlidesToPptx(composeResult.slides, {
                          deckTitle: `${composeResult.sourceFile.replace(/\.pptx$/i, '')}_합본`,
                          clientName: effectiveClient || 'STN 합본',
                          includeCover: true,
                          themeId,
                        });
                        onNotify('합본 PPT 다운로드를 시작했습니다.');
                      } finally {
                        setIsExporting(false);
                      }
                    }}
                    className="px-4 py-2 rounded-full ds-btn-solid text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>합본 PPT 다운로드</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('kit')}
                    className="px-3.5 py-2 rounded-full bg-ds-ink/10 hover:bg-ds-ink/20 text-xs text-ds-ink cursor-pointer"
                  >
                    관련 자료 목록으로
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ── STATE D: GENERATED PROPOSAL STUDIO (③ 제안서 장표 만들기 결과) ── */}
          {viewMode === 'studio' && studioResult && (
            <div className="flex flex-col gap-4">
              {studioResult.proposalFormat === 'portrait_document' && (
                <div className="rounded-xl ds-badge-danger px-3.5 py-2.5 text-xs leading-relaxed">
                  <b>이 결과는 세로 조립 계획서형입니다.</b> 가로 제안서 장표를 원하면 왼쪽 출력 형식을 &lsquo;제안서 장표형&rsquo;으로 바꾸고 다시 생성하세요.
                </div>
              )}

              {/* 품질 상태 요약 패널 */}
              <div className="rounded-2xl bg-ds-ink/[0.06] border border-ds-ink/16 p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-ds-ink">
                    {studioResult.proposalFormat === 'proposal_deck'
                      ? '제안서 장표 생성 완료'
                      : '세로 조립 계획서 생성 완료'}
                  </span>
                  <span className="px-2.5 py-0.5 rounded-full ds-badge-success text-[11px] font-bold">
                    자동 검증 통과
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    {
                      k: '출력 형식',
                      v:
                        studioResult.proposalFormat === 'proposal_deck'
                          ? '제안서 장표형'
                          : '세로 계획서형',
                    },
                    {
                      k: '장표 테마',
                      v:
                        THEME_OPTIONS.find((t) => t.id === studioResult.themeId)
                          ?.label.split(' ')[0] ?? 'Soft Blue',
                    },
                    { k: '기준 스타일', v: 'OTDR 운영관리' },
                    {
                      k: '사용 슬라이드',
                      v: `${totalStudioSlides}장`,
                    },
                    {
                      k: '수동 교체',
                      v: `${studioResult.manualOverridesCount}건`,
                    },
                    {
                      k: '제외',
                      v: `${studioResult.excludedCount}건`,
                    },
                    {
                      k: '간지 (Ⅰ~Ⅳ)',
                      v: studioResult.includeDividers ? '포함' : '미포함',
                    },
                    {
                      k: '출력 방식',
                      v:
                        studioResult.assemblyMode === 'editable_recompose'
                          ? `편집 가능 (${studioResult.extractionConfidence}%)`
                          : '빠른 이미지형',
                    },
                  ].map((m) => (
                    <div
                      key={m.k}
                      className="rounded-xl bg-ds-surface-deep border border-ds-ink/10 px-3 py-2"
                    >
                      <div className="text-[10px] text-ds-ink/50">{m.k}</div>
                      <div className="text-xs font-bold text-ds-ink mt-0.5 truncate">
                        {m.v}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 제출 전 확인 필요 안내 */}
              <div className="rounded-xl ds-badge-warning px-3.5 py-2.5 text-[11.5px] leading-relaxed flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-status-warning shrink-0 mt-0.5" />
                <span>
                  <b>제출 전 확인 필요</b> — 기존 STN 제안서 장표 자산을 기반으로 자동 조립한 초안입니다. 원본 슬라이드에 포함된 고객명, 수치, 실적, 일정은 제출 전 반드시 사업 조건에 맞게 확인·수정하세요.
                </span>
              </div>

              {/* 생성 결과 미리보기 (기본 3열 / 결과 펼치기 시 4열) */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-ds-ink border-l-2 border-ds-ink pl-2.5">
                    생성 결과 미리보기{' '}
                    <span className="font-normal text-ds-ink/55">
                      — 클릭하면 확대 보기(←→ 이동)에서 말로 교체·추가·제외 가능
                    </span>
                  </h3>
                  {previewDeckItems.length > (isResultsExpanded ? 8 : 6) && (
                    <button
                      type="button"
                      onClick={() => setShowAllPreview((v) => !v)}
                      className="text-[11px] font-semibold text-ds-ink/75 hover:text-ds-ink underline cursor-pointer shrink-0"
                    >
                      {showAllPreview
                        ? '접기'
                        : `전체 보기 (${previewDeckItems.length}장)`}
                    </button>
                  )}
                </div>

                <div
                  className={`grid ${
                    isResultsExpanded
                      ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3'
                      : 'grid-cols-2 sm:grid-cols-3 gap-2.5'
                  }`}
                >
                  {(showAllPreview
                    ? previewDeckItems
                    : previewDeckItems.slice(0, isResultsExpanded ? 8 : 6)
                  ).map((item) => {
                    const idx = previewDeckItems.indexOf(item);
                    return (
                      <button
                        key={item.uid}
                        type="button"
                        onClick={() => {
                          setPvIndex(idx);
                          setPvCandMode(null);
                          setPvNlInfo(null);
                        }}
                        className="group rounded-xl overflow-hidden bg-ds-ink/[0.06] border border-ds-ink/16 hover:border-ds-ink/50 text-left transition-all cursor-pointer flex flex-col"
                      >
                        <div className="w-full aspect-[16/10] bg-ds-base overflow-hidden relative flex items-center justify-center">
                          {item.slide ? (
                            <SlideThumbnailSvg slide={item.slide} />
                          ) : (
                            <div className="w-full h-full ds-surface-deep p-3 flex flex-col justify-center">
                              <span className="text-[9px] font-mono text-ds-ink/50 uppercase tracking-widest">
                                {item.slideType === 'cover'
                                  ? 'COVER SLIDE'
                                  : 'SECTION DIVIDER'}
                              </span>
                              <span className="text-xs font-bold text-ds-ink mt-1 line-clamp-2">
                                {item.sectionTitle}
                              </span>
                            </div>
                          )}
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[9.5px] font-mono font-bold text-white">
                            p.{item.slideNo}
                          </span>
                        </div>
                        <div className="px-2.5 py-1.5 flex items-center justify-between gap-1">
                          <span className="text-[11px] font-medium text-ds-ink/85 truncate">
                            {item.sectionTitle}
                          </span>
                          {item.slideType === 'asset' && item.compositionMethod && (
                            <span className="px-1.5 py-0.5 rounded bg-ds-ink/12 text-[9px] text-ds-ink/75 shrink-0">
                              {item.compositionMethod === 'recompose'
                                ? '편집 가능'
                                : item.compositionMethod === 'shape_clone'
                                  ? '도형 편집'
                                  : '이미지'}
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 최종 제안서 구성안 (섹션별 슬라이드 교체/추가/제외) */}
              <div className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-ds-ink border-l-2 border-ds-ink pl-2.5">
                    최종 제안서 구성안{' '}
                    <span className="font-normal text-ds-ink/55">
                      — 섹션별 슬라이드 교체·추가·제외 가능
                    </span>
                  </h3>
                  {pendingStudioSummary.total > 0 && (
                    <span className="px-2.5 py-0.5 rounded-full ds-badge-warning border border-status-warning/45 text-[10.5px] font-bold">
                      반영 대기 {pendingStudioSummary.total}건 · 하단 노란색 버튼으로 다시 생성
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-2.5">
                  {studioResult.assetPlan.map((entry, idx) => {
                    const isLow = entry.score < 0.8;
                    const isExcluded =
                      entry.slide !== null && excludedIds.includes(entry.slide.id);
                    const stagedOverrideId = overrides[entry.sectionId];
                    const pendingReplaceSlide =
                      stagedOverrideId && stagedOverrideId !== entry.slide?.id
                        ? slides.find((s) => s.id === stagedOverrideId) ?? null
                        : null;
                    const appliedExtraIds = new Set(entry.extraSlides.map((s) => s.id));
                    const pendingAddedSlides = (addedBySection[entry.sectionId] || [])
                      .filter((id) => !appliedExtraIds.has(id))
                      .map((id) => slides.find((s) => s.id === id))
                      .filter((s): s is SlideItem => Boolean(s));
                    const hasPendingReplace = Boolean(pendingReplaceSlide);
                    const hasPendingAdd = pendingAddedSlides.length > 0;
                    const hasPendingEdit = hasPendingReplace || hasPendingAdd;

                    const candOpenHere =
                      openCandCard?.sectionId === entry.sectionId
                        ? openCandCard.mode
                        : null;
                    const sectionCands = candOpenHere
                      ? getCandidatesForSection(entry.sectionTitle, entry.query)
                      : [];

                    return (
                      <div
                        key={entry.sectionId}
                        className={`rounded-2xl p-3.5 transition-all ${
                          hasPendingEdit
                            ? 'border-2 border-status-warning bg-status-warning/[0.08] ring-2 ring-status-warning/25 shadow-[0_0_24px_-8px_rgba(251,191,36,0.45)]'
                            : isExcluded
                              ? 'border-2 border-status-danger/70 bg-status-danger/[0.08] ring-2 ring-status-danger/20'
                              : isLow
                                ? 'border bg-status-warning/10 border-status-warning/40'
                                : 'border bg-ds-ink/[0.05] border-ds-ink/14'
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-xs font-bold text-ds-ink">
                            {idx + 1}. {entry.sectionTitle}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                              entry.selectionSource === 'manual_override'
                                ? 'ds-accent-badge'
                                : 'bg-ds-ink/14 text-ds-ink/85'
                            }`}
                          >
                            {entry.selectionSource === 'manual_override'
                              ? '수동 선택'
                              : '자동 선택'}
                          </span>
                          {entry.styleRef && (
                            <span className="px-2 py-0.5 rounded-md ds-badge-info text-[10px] font-semibold">
                              스타일 참조
                            </span>
                          )}
                          <span className="px-2 py-0.5 rounded-md ds-badge-success text-[10px] font-semibold">
                            {entry.compositionMethod === 'recompose'
                              ? '템플릿 재구성'
                              : entry.compositionMethod === 'shape_clone'
                                ? '도형 복제(편집)'
                                : '원본 삽입'}
                          </span>
                          {isLow && !hasPendingEdit && (
                            <span className="px-2 py-0.5 rounded-md ds-badge-warning text-[10px] font-semibold">
                              ⚠ 확인 권장
                            </span>
                          )}
                          {isExcluded && (
                            <span className="px-2 py-0.5 rounded-md ds-badge-danger text-[10px] font-semibold">
                              제외 예정 · 다시 생성 필요
                            </span>
                          )}
                          {entry.extraSlides.length > 0 && (
                            <span className="px-2 py-0.5 rounded-md ds-btn-solid text-[10px] font-bold">
                              +{entry.extraSlides.length}장 추가됨
                            </span>
                          )}
                          {hasPendingReplace && (
                            <span className="px-2 py-0.5 rounded-md bg-status-warning text-paper-ink text-[10px] font-bold">
                              교체 예정 · 반영 대기
                            </span>
                          )}
                          {hasPendingAdd && (
                            <span className="px-2 py-0.5 rounded-md bg-status-warning text-paper-ink text-[10px] font-bold">
                              +{pendingAddedSlides.length}장 추가 예정 · 반영 대기
                            </span>
                          )}
                        </div>

                        {entry.slide ? (
                          <div className="mt-2 flex items-start gap-2.5 sm:gap-3">
                            <button
                              type="button"
                              onClick={() => onPreviewSlide(entry.slide!)}
                              className="w-[80px] sm:w-[100px] aspect-[16/10] rounded-lg overflow-hidden bg-paper-bg border border-ds-ink/20 shrink-0 cursor-pointer"
                            >
                              <SlideThumbnailSvg slide={entry.slide} />
                            </button>
                            <div className="flex-1 min-w-0 text-[11px] sm:text-[11.5px]">
                              <div className="text-ds-ink/95 font-semibold line-clamp-2 sm:truncate">
                                선택 슬라이드: {entry.slide.title}
                              </div>
                              <div className="text-ds-ink/65 mt-0.5">
                                적합도{' '}
                                <b
                                  className={
                                    isLow ? 'text-status-warning' : 'text-status-success'
                                  }
                                >
                                  {entry.score.toFixed(2)}
                                </b>
                                {entry.matchedKeywords.length > 0 && (
                                  <span>
                                    {' '}
                                    · 매칭: {entry.matchedKeywords.join(' · ')}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-ds-ink/50 mt-0.5 truncate">
                                출처: {entry.slide.fileName} p.{entry.slide.pageNumber} · 유형{' '}
                                {entry.slide.slideType}
                              </div>
                              <details className="mt-1">
                                <summary className="cursor-pointer text-[10.5px] text-ds-ink/45 hover:text-ds-ink/75">
                                  선정 사유 원문
                                </summary>
                                <p className="text-[10.5px] text-ds-ink/60 mt-0.5">
                                  {entry.reason}
                                </p>
                              </details>
                            </div>
                          </div>
                        ) : (
                          <p className="text-xs text-status-warning-text mt-1.5">
                            → 관련 자료 미발견 (다른 슬라이드 교체 필요)
                          </p>
                        )}

                        {/* Applied Extra Slides (already reflected in current build) */}
                        {entry.extraSlides.length > 0 && (
                          <div className="mt-2.5 rounded-xl border border-ds-ink/12 bg-ds-ink/[0.04] p-2.5 space-y-1.5">
                            <div className="text-[10.5px] font-semibold text-ds-ink/70">
                              반영된 추가 슬라이드 ({entry.extraSlides.length}장)
                            </div>
                            <div className="flex flex-col gap-1.5">
                              {entry.extraSlides.map((exSlide, exIdx) => (
                                <div
                                  key={`${exSlide.id}-${exIdx}`}
                                  className="flex items-center gap-2 text-[11px]"
                                >
                                  <button
                                    type="button"
                                    onClick={() => onPreviewSlide(exSlide)}
                                    className="w-[54px] aspect-[16/10] rounded-md overflow-hidden bg-paper-bg border border-ds-ink/18 shrink-0 cursor-pointer"
                                  >
                                    <SlideThumbnailSvg slide={exSlide} />
                                  </button>
                                  <div className="min-w-0 flex-1">
                                    <div className="font-semibold text-ds-ink/90 truncate">
                                      {exSlide.title}
                                    </div>
                                    <div className="text-[10px] text-ds-ink/50 truncate">
                                      {exSlide.fileName} · p.{exSlide.pageNumber}
                                    </div>
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Staged Pending Replacement Callout (applies when yellow Regenerate button is clicked) */}
                        {pendingReplaceSlide && (
                          <div className="mt-2.5 rounded-xl border border-dashed border-status-warning/80 bg-status-warning/12 p-2.5 flex items-center gap-2.5">
                            <button
                              type="button"
                              onClick={() => onPreviewSlide(pendingReplaceSlide)}
                              className="w-[64px] aspect-[16/10] rounded-lg overflow-hidden bg-paper-bg border border-status-warning/60 shrink-0 cursor-pointer"
                            >
                              <SlideThumbnailSvg slide={pendingReplaceSlide} />
                            </button>
                            <div className="flex-1 min-w-0">
                              <div className="text-[10.5px] font-bold text-status-warning-text flex items-center gap-1.5">
                                <span>교체 예정 슬라이드</span>
                                <span className="font-normal text-ds-ink/60">
                                  (하단 ‘선택 반영 다시 생성’ 클릭 시 반영)
                                </span>
                              </div>
                              <div className="text-[11.5px] font-semibold text-ds-ink truncate mt-0.5">
                                {pendingReplaceSlide.title}
                              </div>
                              <div className="text-[10px] text-ds-ink/55 truncate">
                                {pendingReplaceSlide.fileName} · p.{pendingReplaceSlide.pageNumber}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleCancelPendingReplace(entry.sectionId)}
                              className="px-2 py-1 rounded-lg bg-ds-ink/10 hover:bg-ds-ink/20 text-[10.5px] font-semibold text-ds-ink/80 cursor-pointer shrink-0"
                            >
                              취소
                            </button>
                          </div>
                        )}

                        {/* Staged Pending Additions Callout (applies when yellow Regenerate button is clicked) */}
                        {pendingAddedSlides.length > 0 && (
                          <div className="mt-2.5 rounded-xl border border-dashed border-status-warning/80 bg-status-warning/12 p-2.5 space-y-2">
                            <div className="text-[10.5px] font-bold text-status-warning-text flex flex-wrap items-center gap-1.5">
                              <span>추가 예정 슬라이드 ({pendingAddedSlides.length}장)</span>
                              <span className="font-normal text-ds-ink/60">
                                (하단 ‘선택 반영 다시 생성’ 클릭 시 반영)
                              </span>
                            </div>
                            <div className="space-y-1.5">
                              {pendingAddedSlides.map((addSlide) => (
                                <div
                                  key={addSlide.id}
                                  className="flex items-center gap-2.5"
                                >
                                  <button
                                    type="button"
                                    onClick={() => onPreviewSlide(addSlide)}
                                    className="w-[60px] aspect-[16/10] rounded-lg overflow-hidden bg-paper-bg border border-status-warning/60 shrink-0 cursor-pointer"
                                  >
                                    <SlideThumbnailSvg slide={addSlide} />
                                  </button>
                                  <div className="flex-1 min-w-0">
                                    <div className="text-[11px] font-semibold text-ds-ink truncate">
                                      {addSlide.title}
                                    </div>
                                    <div className="text-[10px] text-ds-ink/55 truncate">
                                      {addSlide.fileName} · p.{addSlide.pageNumber}
                                    </div>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleCancelPendingAdd(entry.sectionId, addSlide.id)
                                    }
                                    className="px-2 py-1 rounded-lg bg-ds-ink/10 hover:bg-ds-ink/20 text-[10.5px] font-semibold text-ds-ink/80 cursor-pointer shrink-0"
                                  >
                                    취소
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* Action Buttons */}
                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenCandCard((prev) =>
                                prev?.sectionId === entry.sectionId &&
                                prev.mode === 'replace'
                                  ? null
                                  : { sectionId: entry.sectionId, mode: 'replace' }
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                              candOpenHere === 'replace'
                                ? 'ds-btn-solid'
                                : hasPendingReplace
                                  ? 'bg-status-warning/20 border border-status-warning/60 text-status-warning-text hover:bg-status-warning/30'
                                  : 'bg-ds-ink/10 hover:bg-ds-ink/20 text-ds-ink/90'
                            }`}
                          >
                            {hasPendingReplace ? '교체 슬라이드 변경' : '슬라이드 교체'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setOpenCandCard((prev) =>
                                prev?.sectionId === entry.sectionId &&
                                prev.mode === 'add'
                                  ? null
                                  : { sectionId: entry.sectionId, mode: 'add' }
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                              candOpenHere === 'add'
                                ? 'ds-btn-solid'
                                : hasPendingAdd
                                  ? 'bg-status-warning/20 border border-status-warning/60 text-status-warning-text hover:bg-status-warning/30'
                                  : 'bg-ds-ink/10 hover:bg-ds-ink/20 text-ds-ink/90'
                            }`}
                          >
                            {hasPendingAdd
                              ? `슬라이드 추가 (+${pendingAddedSlides.length} 예정)`
                              : '슬라이드 추가'}
                          </button>
                          {entry.slide && (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  handleExcludeSlide(entry.sectionId, entry.slide!.id)
                                }
                                className="px-2.5 py-1 rounded-lg ds-btn-danger text-[11px] font-semibold cursor-pointer"
                              >
                                이 슬라이드 제외
                              </button>
                              <button
                                type="button"
                                onClick={() => onPreviewSlide(entry.slide!)}
                                className="px-2.5 py-1 rounded-lg bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/14 text-[11px] text-ds-ink/85 cursor-pointer"
                              >
                                원본 보기
                              </button>
                            </>
                          )}
                        </div>

                        {/* Inline 2-Column Candidate Drawer */}
                        {candOpenHere && (
                          <div className="mt-3 pt-3 border-t border-ds-ink/12">
                            <div className="text-[11px] font-semibold text-ds-ink/80 mb-2">
                              {candOpenHere === 'replace'
                                ? '교체 후보 슬라이드 선택'
                                : '이 섹션에 추가할 후보 슬라이드 선택'}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {sectionCands.map((cSlide) => {
                                const isCur =
                                  candOpenHere === 'replace' &&
                                  entry.slide?.id === cSlide.id;
                                const isStagedReplace =
                                  candOpenHere === 'replace' &&
                                  pendingReplaceSlide?.id === cSlide.id;
                                const isStagedAdd =
                                  candOpenHere === 'add' &&
                                  pendingAddedSlides.some((s) => s.id === cSlide.id);
                                const isAlreadyAdded =
                                  candOpenHere === 'add' &&
                                  appliedExtraIds.has(cSlide.id);
                                const disabledPick =
                                  isCur || isStagedReplace || isStagedAdd || isAlreadyAdded;
                                return (
                                  <div
                                    key={cSlide.id}
                                    className={`rounded-xl p-2 border flex flex-col gap-1.5 ${
                                      isStagedReplace || isStagedAdd
                                        ? 'bg-status-warning/12 border-status-warning/75'
                                        : isCur || isAlreadyAdded
                                          ? 'bg-status-success/10 border-status-success/45'
                                          : 'bg-ds-surface-deep border-ds-ink/12'
                                    }`}
                                  >
                                    <div className="w-full aspect-[16/10] rounded-lg overflow-hidden bg-paper-bg">
                                      <SlideThumbnailSvg slide={cSlide} />
                                    </div>
                                    <div className="text-[11.5px] font-semibold text-ds-ink truncate">
                                      {cSlide.title}
                                    </div>
                                    <div className="text-[10px] text-ds-ink/55 truncate">
                                      {cSlide.fileName} · p.{cSlide.pageNumber} · 점수{' '}
                                      {(cSlide.score * 1.1).toFixed(2)}
                                    </div>
                                    <button
                                      type="button"
                                      disabled={disabledPick}
                                      onClick={() =>
                                        handlePickCandidate(
                                          entry.sectionId,
                                          cSlide,
                                          candOpenHere
                                        )
                                      }
                                      className={`w-full py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                        isStagedReplace || isStagedAdd
                                          ? 'bg-status-warning text-paper-ink cursor-default'
                                          : isCur || isAlreadyAdded
                                            ? 'bg-ds-ink/15 text-ds-ink/55 cursor-default'
                                            : 'ds-btn-solid'
                                      }`}
                                    >
                                      {isStagedReplace
                                        ? '교체 예정됨'
                                        : isStagedAdd
                                          ? '추가 예정됨'
                                          : isCur
                                            ? '현재 선택됨'
                                            : isAlreadyAdded
                                              ? '이미 추가됨'
                                              : candOpenHere === 'add'
                                                ? '이 섹션에 추가'
                                                : '이 슬라이드 선택'}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
              </div>

              {/* Contextual Bottom Floating Amber Bar — ONLY visible when replace/add/exclude changes are pending */}
              <AnimatePresence>
                {viewMode === 'studio' &&
                  studioResult &&
                  (hasPendingStudioChanges || pendingStudioSummary.total > 0) && (
                    <motion.div
                      key="pending-studio-floating-bar"
                      initial={{ opacity: 0, y: 24, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 20, scale: 0.97 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="absolute bottom-4 inset-x-4 sm:inset-x-6 z-25 pointer-events-none flex justify-center"
                    >
                      <div className="pointer-events-auto w-full max-w-[680px] rounded-2xl ds-dock border-2 border-status-warning/85 bg-ds-surface-deep/95 backdrop-blur-xl px-4 py-2.5 shadow-[0_14px_40px_rgba(0,0,0,0.55),0_0_28px_-6px_rgba(251,191,36,0.5)] flex flex-wrap items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-2.5 h-2.5 rounded-full bg-status-warning shrink-0 shadow-[0_0_10px_rgba(251,191,36,0.9)]" />
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-ds-ink truncate">
                              {[
                                pendingStudioSummary.replaceCount > 0
                                  ? `교체 ${pendingStudioSummary.replaceCount}건`
                                  : null,
                                pendingStudioSummary.addCount > 0
                                  ? `추가 ${pendingStudioSummary.addCount}건`
                                  : null,
                                pendingStudioSummary.excludeCount > 0
                                  ? `제외 ${pendingStudioSummary.excludeCount}건`
                                  : null,
                              ]
                                .filter(Boolean)
                                .join(' · ') || '변경사항'}{' '}
                              반영 대기 중
                            </div>
                            <div className="text-[10.5px] text-ds-ink/60 truncate">
                              다시 생성을 누르면 수정한 구성안이 제안서에 반영됩니다.
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={handleCancelAllPending}
                            className="px-3 py-2 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 text-[11px] font-semibold text-ds-ink/80 cursor-pointer transition-colors whitespace-nowrap"
                          >
                            변경 취소
                          </button>
                          <button
                            type="button"
                            onClick={() => runProposalGeneration(true)}
                            className="px-4 py-2 rounded-xl bg-status-warning hover:opacity-95 text-paper-ink text-xs font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-md whitespace-nowrap"
                          >
                            <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {pendingStudioSummary.total > 0
                                ? `선택 반영 다시 생성 (${pendingStudioSummary.total}건)`
                                : '선택 반영 다시 생성'}
                            </span>
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  )}
              </AnimatePresence>
              </div>
            </div>
            </motion.section>
          )}
        </AnimatePresence>

      {/* ==================== IMAGE 2 HUB FEATURE TOOL MODAL (목차 편집 / 고급 설정 / RAID 스캔) ==================== */}
      <AnimatePresence>
        {activeToolModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setActiveToolModal(null)}
            className="fixed inset-0 z-[205] bg-black/72 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="mr-glass-card w-full max-w-[600px] max-h-[86dvh] rounded-xl p-4 sm:p-5 text-ds-ink flex flex-col gap-3.5"
            >
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-ds-ink/14">
                <h3 className="font-display text-sm sm:text-base font-bold text-ds-ink">
                  {activeToolModal === 'sections'
                    ? `목차 / 섹션 구성 (${sections.length}개)`
                    : activeToolModal === 'advanced'
                      ? '제안서 고급 설정'
                      : '자료 저장소 스캔 (RAID/서버)'}
                </h3>
                <button
                  type="button"
                  onClick={() => setActiveToolModal(null)}
                  className="text-ds-ink/60 hover:text-ds-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {activeToolModal === 'sections' && (
                <div className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto mr-scroll">
                  <div className="rounded-xl bg-ds-surface-deep border border-ds-ink/12 divide-y divide-ds-ink/8 max-h-[300px] overflow-y-auto mr-scroll px-3 py-1">
                    {sections.map((sec, idx) => (
                      <div
                        key={sec.sectionId}
                        className="py-2 flex items-center gap-2 text-xs"
                      >
                        <span className="flex-1 min-w-0 truncate text-ds-ink/90 font-medium">
                          {idx + 1}. {sec.title}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                            sec.required
                              ? 'bg-ds-ink/20 text-ds-ink'
                              : sec.structural
                                ? 'ds-badge-info'
                                : 'ds-badge-warning'
                          }`}
                        >
                          {sec.required ? '필수' : sec.structural ? '자동' : '선택'}
                        </span>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(idx, -1)}
                          className="w-6 h-6 rounded bg-ds-ink/10 hover:bg-ds-ink/20 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sections.length - 1}
                          onClick={() => moveSection(idx, 1)}
                          className="w-6 h-6 rounded bg-ds-ink/10 hover:bg-ds-ink/20 disabled:opacity-25 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        {!sec.required && !sec.structural && (
                          <button
                            type="button"
                            onClick={() => removeSection(idx)}
                            className="w-6 h-6 rounded ds-btn-danger flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>

                  {addableRemaining.length > 0 && (
                    <div className="flex items-center gap-2">
                      <DSDropdown
                        ariaLabel="추가할 섹션 선택"
                        value={
                          addableRemaining.some((a) => a.sectionId === secAddPick)
                            ? secAddPick
                            : addableRemaining[0].sectionId
                        }
                        onChange={setSecAddPick}
                        options={addableRemaining.map((a) => ({
                          value: a.sectionId,
                          label: a.title,
                        }))}
                        className="flex-1 min-w-0 h-9"
                      />
                      <button
                        type="button"
                        onClick={addSection}
                        className="px-3.5 py-2 rounded-xl ds-btn-ghost text-xs font-semibold cursor-pointer shrink-0"
                      >
                        섹션 추가
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-ds-ink/12">
                    <button
                      type="button"
                      onClick={resetSections}
                      className="px-3.5 py-2 rounded-full ds-btn-ghost text-xs font-medium cursor-pointer"
                    >
                      추천 목차 초기화
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveToolModal(null)}
                      className="px-5 py-2 rounded-full ds-btn-solid text-xs font-bold cursor-pointer"
                    >
                      적용 완료
                    </button>
                  </div>
                </div>
              )}

              {activeToolModal === 'advanced' && (
                <div className="flex flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-ds-ink/70 font-medium">장표 테마</span>
                    <DSDropdown
                      ariaLabel="장표 테마 선택"
                      value={themeId}
                      onChange={(val) => setThemeId(val as ProposalThemeId)}
                      options={THEME_OPTIONS.map((t) => ({
                        value: t.id,
                        label: t.label,
                      }))}
                      className="w-full h-9"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-ds-ink/70 font-medium">출력 형식</span>
                    <DSDropdown
                      ariaLabel="출력 형식 선택"
                      value={proposalFormat}
                      onChange={(val) =>
                        setProposalFormat(
                          val as 'proposal_deck' | 'portrait_document'
                        )
                      }
                      options={[
                        {
                          value: 'proposal_deck',
                          label: '제안서 장표형 (OTDR 스타일·권장)',
                        },
                        {
                          value: 'portrait_document',
                          label: '세로 조립 계획서형',
                        },
                      ]}
                      className="w-full h-9"
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs text-ds-ink/70 font-medium">출력 방식</span>
                    <DSDropdown
                      ariaLabel="출력 방식 선택"
                      value={assemblyMode}
                      onChange={(val) =>
                        setAssemblyMode(val as 'editable_recompose' | 'image')
                      }
                      options={[
                        {
                          value: 'editable_recompose',
                          label: '편집 가능형 Beta — 텍스트/도형 재배치 (권장)',
                        },
                        {
                          value: 'image',
                          label: '빠른 이미지형 — 원본 장표 이미지 조립',
                        },
                      ]}
                      className="w-full h-9"
                    />
                  </div>
                  <label className="flex items-center gap-2 text-xs text-ds-ink/85 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={includeDividers}
                      onChange={(e) => setIncludeDividers(e.target.checked)}
                      className="w-4 h-4 accent-white rounded cursor-pointer"
                    />
                    <span>섹션 간지(대분류 Ⅰ~Ⅳ) 포함</span>
                  </label>
                  <label className="flex flex-col gap-1">
                    <span className="text-xs text-ds-ink/70 font-medium">
                      최대 본문 장수 <span className="text-ds-ink/45">(0 = 제한 없음)</span>
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      value={maxBodySlides}
                      onChange={(e) =>
                        setMaxBodySlides(
                          Math.max(0, Math.min(60, Number(e.target.value) || 0))
                        )
                      }
                      className="w-full rounded-xl ds-input px-3 py-2 text-xs text-ds-ink tabular-nums focus:outline-none"
                    />
                  </label>
                  <div className="flex justify-end pt-2 border-t border-ds-ink/12">
                    <button
                      type="button"
                      onClick={() => setActiveToolModal(null)}
                      className="px-5 py-2 rounded-full ds-btn-solid text-xs font-bold cursor-pointer"
                    >
                      설정 저장
                    </button>
                  </div>
                </div>
              )}

              {activeToolModal === 'scan' && (
                <div className="flex flex-col gap-3">
                  <p className="text-xs text-ds-ink/60 leading-relaxed">
                    사내/RAID 폴더에서 인덱싱 가능한 PPTX/PDF/DOCX/XLSX 문서를 검색해 장표 검색과 제안서 생성에 즉시 반영합니다.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={scanQuery}
                      onChange={(e) => setScanQuery(e.target.value)}
                      placeholder="파일명 필터 (선택)"
                      className="flex-1 min-w-0 rounded-xl ds-input px-3 py-2 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleRunSourceScan}
                      className="px-4 py-2 rounded-xl ds-btn-accent text-xs font-bold cursor-pointer shrink-0"
                    >
                      RAID/서버 찾기
                    </button>
                  </div>

                  {raidFiles.length > 0 && (
                    <div className="max-h-[240px] overflow-y-auto mr-scroll rounded-xl bg-ds-surface-deep border border-ds-ink/12 divide-y divide-ds-ink/8">
                      {raidFiles.map((rf) => {
                        const checked = raidSelectedIds.includes(rf.id);
                        return (
                          <label
                            key={rf.id}
                            className="flex items-center gap-2.5 px-3 py-2.5 text-xs cursor-pointer hover:bg-ds-ink/[0.04]"
                          >
                            <input
                              type="checkbox"
                              disabled={rf.indexed}
                              checked={checked}
                              onChange={() =>
                                setRaidSelectedIds((prev) =>
                                  prev.includes(rf.id)
                                    ? prev.filter((id) => id !== rf.id)
                                    : [...prev, rf.id]
                                )
                              }
                              className="w-3.5 h-3.5 accent-white shrink-0"
                            />
                            <span className="flex-1 min-w-0 truncate text-ds-ink/90">
                              {rf.name}{' '}
                              <span className="text-ds-ink/45 tabular-nums">
                                · {rf.sizeMb}MB
                              </span>
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold shrink-0 ${
                                rf.indexed
                                  ? 'ds-badge-success'
                                  : 'ds-badge-warning'
                              }`}
                            >
                              {rf.indexed ? '인덱싱됨' : '미인덱싱'}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}

                  {raidMsg && <p className="text-xs text-status-success">{raidMsg}</p>}

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-ds-ink/12">
                    <button
                      type="button"
                      onClick={handleIndexSelectedRaid}
                      disabled={raidSelectedIds.length === 0}
                      className="px-4 py-2 rounded-full ds-btn-solid disabled:opacity-40 text-xs font-bold cursor-pointer"
                    >
                      선택 파일 인덱싱
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveToolModal(null)}
                      className="px-4 py-2 rounded-full bg-ds-ink/10 hover:bg-ds-ink/18 text-xs font-medium text-ds-ink/85 cursor-pointer"
                    >
                      닫기
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== INTERACTIVE PPT PREVIEW & NL SWAP MODAL (z-[210]) ==================== */}
      <AnimatePresence>
        {activePvItem && pvIndex !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPvIndex(null)}
            className="fixed inset-0 z-[210] bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="mr-glass-card w-full max-w-[960px] max-h-[92dvh] rounded-xl sm:rounded-2xl overflow-hidden flex flex-col text-ds-ink"
            >
              {/* Viewer Header */}
              <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-ds-ink/14 flex items-center justify-between gap-2 sm:gap-3">
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-ds-ink flex items-center gap-1.5 sm:gap-2">
                    <span className="shrink-0">
                      슬라이드 {activePvItem.slideNo} / {previewDeckItems.length}
                    </span>
                    <span className="text-[11px] sm:text-xs font-medium text-ds-ink/60 truncate">
                      {activePvItem.sectionTitle}
                    </span>
                  </div>
                  {activePvItem.slide && (
                    <div className="text-[10.5px] sm:text-[11px] text-ds-ink/50 truncate">
                      원본: {activePvItem.slide.fileName} · p.
                      {activePvItem.slide.pageNumber}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                  <span className="hidden sm:inline text-[11px] text-ds-ink/45">
                    ← → 키로 이동
                  </span>
                  <button
                    type="button"
                    onClick={() => setPvIndex(null)}
                    className="w-8 h-8 rounded-full bg-ds-ink/10 hover:bg-ds-ink/20 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Slide Stage */}
              <div className="relative bg-ds-surface-deep flex items-center justify-center px-3 sm:px-12 py-3 sm:py-4 shrink-0">
                <button
                  type="button"
                  disabled={pvIndex === 0}
                  onClick={() => {
                    setPvIndex(pvIndex - 1);
                    setPvCandMode(null);
                  }}
                  className="absolute left-1.5 sm:left-3 z-10 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-ds-base/70 sm:bg-ds-ink/14 hover:bg-ds-ink/25 border border-ds-ink/20 sm:border-transparent disabled:opacity-25 flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <div
                  className={`w-full max-w-[680px] aspect-[16/9] rounded-xl overflow-hidden border border-ds-ink/20 shadow-2xl ${
                    pvCandMode ? 'max-h-[30dvh] sm:max-h-[34vh]' : 'max-h-[44dvh] sm:max-h-[50vh]'
                  }`}
                >
                  {activePvItem.slide ? (
                    <SlideThumbnailSvg slide={activePvItem.slide} />
                  ) : (
                    <div className="w-full h-full ds-surface-deep p-4 sm:p-8 flex flex-col justify-center">
                      <span className="text-[10px] sm:text-xs font-mono tracking-widest text-ds-ink/50 uppercase">
                        {activePvItem.slideType === 'cover'
                          ? 'D-SEEKER PROPOSAL COVER'
                          : 'SECTION DIVIDER'}
                      </span>
                      <h3 className="font-display text-base sm:text-2xl font-bold text-ds-ink mt-1.5 sm:mt-2">
                        {activePvItem.sectionTitle}
                      </h3>
                      <p className="text-[11px] sm:text-xs text-ds-ink/60 mt-1.5 sm:mt-2">
                        {effectiveClient || 'STN 통합 제안서'} · {projectType}
                      </p>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  disabled={pvIndex === previewDeckItems.length - 1}
                  onClick={() => {
                    setPvIndex(pvIndex + 1);
                    setPvCandMode(null);
                  }}
                  className="absolute right-1.5 sm:right-3 z-10 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-ds-base/70 sm:bg-ds-ink/14 hover:bg-ds-ink/25 border border-ds-ink/20 sm:border-transparent disabled:opacity-25 flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              {/* 말로 찾기 (Natural-Language Slide Swap/Add Bar) */}
              {activePvItem.slideType === 'asset' && activePvItem.sectionId && (
                <div className="px-3 sm:px-4 py-2 sm:py-2.5 border-t border-ds-ink/12 bg-ds-ink/[0.04] flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <span className="text-[11px] font-semibold text-ds-ink/75 flex items-center gap-1 shrink-0">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">말로 찾기</span>
                  </span>
                  <input
                    type="text"
                    value={pvNlInput}
                    onChange={(e) => setPvNlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && pvNlInput.trim()) {
                        const isAdd = /추가|더\s*넣|붙여/.test(pvNlInput);
                        setPvCandMode(isAdd ? 'after' : 'replace');
                        setPvNlInfo({
                          query: pvNlInput.trim(),
                          mode: isAdd ? 'after' : 'replace',
                          keywords: pvNlInput.trim().split(/\s+/).slice(0, 4),
                        });
                      }
                    }}
                    placeholder="예: 망 이중화 구성도로 바꿔줘"
                    className="flex-1 min-w-0 rounded-xl bg-ds-ink/[0.08] border border-ds-ink/16 px-2.5 sm:px-3 py-1.5 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none focus:border-ds-ink/50"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!pvNlInput.trim()) return;
                      const isAdd = /추가|더\s*넣|붙여/.test(pvNlInput);
                      setPvCandMode(isAdd ? 'after' : 'replace');
                      setPvNlInfo({
                        query: pvNlInput.trim(),
                        mode: isAdd ? 'after' : 'replace',
                        keywords: pvNlInput.trim().split(/\s+/).slice(0, 4),
                      });
                    }}
                    className="px-3 sm:px-3.5 py-1.5 rounded-xl ds-btn-solid text-[11px] sm:text-xs font-bold cursor-pointer shrink-0"
                  >
                    검색
                  </button>
                </div>
              )}

              {/* Candidate Drawer inside Viewer */}
              {pvCandMode && activePvItem.sectionId && (
                <div className="px-3 sm:px-4 py-2.5 sm:py-3 border-t border-ds-ink/12 overflow-y-auto mr-scroll max-h-[26dvh]">
                  {pvNlInfo && (
                    <div className="text-[11px] text-ds-ink/75 mb-2">
                      <b>이렇게 이해했어요</b> — 검색어 &ldquo;{pvNlInfo.query}&rdquo; ·{' '}
                      <b>{pvNlInfo.mode === 'replace' ? '교체' : '추가'}</b> 모드
                    </div>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {getCandidatesForSection(
                      activePvItem.sectionTitle,
                      pvNlInfo?.query || activePvItem.sectionTitle
                    ).map((cSlide) => (
                      <div
                        key={cSlide.id}
                        className="rounded-xl bg-ds-ink/[0.06] border border-ds-ink/14 p-2 flex flex-col gap-1.5"
                      >
                        <div className="w-full aspect-[16/10] rounded overflow-hidden bg-paper-bg">
                          <SlideThumbnailSvg slide={cSlide} />
                        </div>
                        <div className="text-[10.5px] font-semibold truncate">
                          {cSlide.title}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            handlePickCandidate(
                              activePvItem.sectionId!,
                              cSlide,
                              pvCandMode === 'replace' ? 'replace' : 'add'
                            );
                            setPvCandMode(null);
                          }}
                          className="w-full py-1 rounded-lg ds-btn-solid text-[10.5px] font-bold cursor-pointer"
                        >
                          {pvCandMode === 'replace' ? '이 슬라이드로 교체' : '이 슬라이드 추가'}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Viewer Action Bar */}
              <div className="px-3 sm:px-4 py-2 sm:py-2.5 border-t border-ds-ink/12 flex flex-wrap items-center gap-1.5 shrink-0">
                {activePvItem.slideType === 'asset' && activePvItem.sectionId ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setPvNlInfo(null);
                        setPvCandMode('replace');
                      }}
                      className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-ds-ink/10 hover:bg-ds-ink/20 text-[10.5px] sm:text-[11px] font-semibold cursor-pointer"
                    >
                      슬라이드 교체
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPvNlInfo(null);
                        setPvCandMode('after');
                      }}
                      className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg bg-ds-ink/10 hover:bg-ds-ink/20 text-[10.5px] sm:text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                    >
                      <Plus className="w-3 h-3" />
                      <span>추가</span>
                    </button>
                    {activePvItem.slide && (
                      <button
                        type="button"
                        onClick={() =>
                          handleExcludeSlide(
                            activePvItem.sectionId!,
                            activePvItem.slide!.id
                          )
                        }
                        className="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg ds-btn-danger text-[10.5px] sm:text-[11px] font-semibold cursor-pointer flex items-center gap-1"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>제외</span>
                      </button>
                    )}
                  </>
                ) : (
                  <span className="text-[11px] text-ds-ink/45">
                    표지·간지 시스템 슬라이드는 교체 대상이 아닙니다.
                  </span>
                )}
                <div className="hidden sm:block sm:flex-1" />
                <button
                  type="button"
                  onClick={() => {
                    setPvIndex(null);
                    runProposalGeneration(true);
                  }}
                  className="w-full sm:w-auto px-3.5 py-1.5 rounded-full ds-btn-solid text-[11px] font-bold cursor-pointer"
                >
                  선택 반영해서 다시 생성
                </button>
              </div>

              {/* Bottom Thumbnail Strip */}
              <div className="px-4 py-2 border-t border-ds-ink/12 bg-ds-surface-deep flex items-center gap-2 overflow-x-auto mr-scroll shrink-0">
                {previewDeckItems.map((it, j) => (
                  <button
                    key={it.uid}
                    type="button"
                    onClick={() => {
                      setPvIndex(j);
                      setPvCandMode(null);
                    }}
                    className={`w-[74px] aspect-[16/10] rounded-md overflow-hidden shrink-0 border-2 cursor-pointer transition-all ${
                      j === pvIndex
                        ? 'border-ds-ink scale-105'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    {it.slide ? (
                      <SlideThumbnailSvg slide={it.slide} />
                    ) : (
                      <div className="w-full h-full ds-surface-deep flex items-center justify-center text-[9px] text-ds-ink/80 font-mono">
                        {it.slideType === 'cover' ? 'COVER' : 'DIV'}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== ORIGINAL REFERENCE DECK PREVIEW MODAL (z-[210]) ==================== */}
      <AnimatePresence>
        {sourceDeckPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSourceDeckPreview(null)}
            className="fixed inset-0 z-[210] bg-black/80 backdrop-blur-md flex items-center justify-center p-2 sm:p-4"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="mr-glass-card w-full max-w-[900px] max-h-[92dvh] rounded-xl sm:rounded-2xl overflow-hidden flex flex-col text-ds-ink"
            >
              <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-ds-ink/14 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-sm font-bold flex items-center gap-1.5 sm:gap-2">
                    <FileStack className="w-4 h-4 text-ds-ink/80 shrink-0" />
                    <span className="truncate">
                      원본 미리보기 — {sourceDeckPreview.pageIdx + 1} /{' '}
                      {sourceDeckPreview.deckSlides.length}
                    </span>
                  </div>
                  <div className="text-[10.5px] sm:text-[11px] text-ds-ink/55 truncate mt-0.5">
                    {sourceDeckPreview.deck.fileName}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const cur =
                        sourceDeckPreview.deckSlides[sourceDeckPreview.pageIdx];
                      if (!cur) return;
                      const exists = selectedSlideIds.includes(cur.id);
                      onChangeSelectedSlideIds(
                        exists
                          ? selectedSlideIds.filter((id) => id !== cur.id)
                          : [...selectedSlideIds, cur.id]
                      );
                    }}
                    className="px-2.5 sm:px-3 py-1.5 rounded-full ds-btn-solid text-[10.5px] sm:text-[11px] font-bold cursor-pointer whitespace-nowrap"
                  >
                    {selectedSlideIds.includes(
                      sourceDeckPreview.deckSlides[sourceDeckPreview.pageIdx]?.id
                    )
                      ? '담김 ✓ (빼기)'
                      : '＋ 페이지 담기'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleDownloadSourceDeck(sourceDeckPreview.deck)
                    }
                    className="px-2.5 sm:px-3 py-1.5 rounded-full bg-ds-ink/12 hover:bg-ds-ink/22 text-[10.5px] sm:text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                  >
                    ⬇ 다운로드
                  </button>
                  <button
                    type="button"
                    onClick={() => setSourceDeckPreview(null)}
                    className="w-8 h-8 rounded-full bg-ds-ink/10 hover:bg-ds-ink/20 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Search inside source file */}
              <div className="px-3.5 sm:px-4 py-2 border-b border-ds-ink/10 bg-ds-ink/[0.04] flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-ds-ink/50 shrink-0" />
                <input
                  type="text"
                  value={sourceDeckPreview.searchQ}
                  onChange={(e) => {
                    const q = e.target.value;
                    const hitIdx = sourceDeckPreview.deckSlides.findIndex(
                      (s) =>
                        s.title.toLowerCase().includes(q.toLowerCase()) ||
                        s.keywords.some((k) =>
                          k.toLowerCase().includes(q.toLowerCase())
                        )
                    );
                    setSourceDeckPreview((prev) =>
                      prev
                        ? {
                            ...prev,
                            searchQ: q,
                            pageIdx: q.trim() && hitIdx >= 0 ? hitIdx : prev.pageIdx,
                          }
                        : null
                    );
                  }}
                  placeholder="이 파일에서 찾기 (예: NMS / 관제 / 이중화)"
                  className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                />
              </div>

              <div className="relative bg-ds-surface-deep flex items-center justify-center px-3 sm:px-12 py-3 sm:py-5">
                <button
                  type="button"
                  disabled={sourceDeckPreview.pageIdx === 0}
                  onClick={() =>
                    setSourceDeckPreview((prev) =>
                      prev && prev.pageIdx > 0
                        ? { ...prev, pageIdx: prev.pageIdx - 1 }
                        : prev
                    )
                  }
                  className="absolute left-1.5 sm:left-3 z-10 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-ds-base/70 sm:bg-ds-ink/14 hover:bg-ds-ink/25 border border-ds-ink/20 sm:border-transparent disabled:opacity-25 flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>

                <div className="w-full max-w-[660px] aspect-[16/9] rounded-xl overflow-hidden bg-paper-bg border border-ds-ink/20 shadow-2xl">
                  <SlideThumbnailSvg
                    slide={sourceDeckPreview.deckSlides[sourceDeckPreview.pageIdx]}
                  />
                </div>

                <button
                  type="button"
                  disabled={
                    sourceDeckPreview.pageIdx ===
                    sourceDeckPreview.deckSlides.length - 1
                  }
                  onClick={() =>
                    setSourceDeckPreview((prev) =>
                      prev && prev.pageIdx < prev.deckSlides.length - 1
                        ? { ...prev, pageIdx: prev.pageIdx + 1 }
                        : prev
                    )
                  }
                  className="absolute right-1.5 sm:right-3 z-10 w-7 h-7 sm:w-9 sm:h-9 rounded-full bg-ds-base/70 sm:bg-ds-ink/14 hover:bg-ds-ink/25 border border-ds-ink/20 sm:border-transparent disabled:opacity-25 flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                </button>
              </div>

              <div className="px-4 py-2.5 border-t border-ds-ink/12 bg-ds-surface-deep flex items-center gap-2 overflow-x-auto mr-scroll">
                {sourceDeckPreview.deckSlides.map((s, j) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      setSourceDeckPreview((prev) =>
                        prev ? { ...prev, pageIdx: j } : null
                      )
                    }
                    className={`w-[78px] aspect-[16/10] rounded-md overflow-hidden shrink-0 border-2 cursor-pointer ${
                      j === sourceDeckPreview.pageIdx
                        ? 'border-ds-ink'
                        : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                  >
                    <SlideThumbnailSvg slide={s} />
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== PROPOSAL RESULT PREVIEW MODAL (제안서 미리보기 — 순수 열람용, z-[212]) ==================== */}
      <AnimatePresence>
        {proposalPreviewOpen && studioResult && (() => {
          const plan = studioResult.assetPlan;
          const safeIdx = Math.min(Math.max(0, proposalPreviewIdx), Math.max(0, plan.length - 1));
          const activeEntry = plan[safeIdx] ?? null;
          if (!activeEntry) return null;

          const activeDisplaySlide =
            proposalPreviewExtraIdx >= 0 && activeEntry.extraSlides[proposalPreviewExtraIdx]
              ? activeEntry.extraSlides[proposalPreviewExtraIdx]
              : activeEntry.slide;

          return (
            <motion.div
              key="proposal-result-preview-modal"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setProposalPreviewOpen(false)}
              className="fixed inset-0 z-[212] bg-black/78 backdrop-blur-md flex items-center justify-center p-2 sm:p-5"
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.96, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.96, y: 10 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                onClick={(e) => e.stopPropagation()}
                className="ds-modal-shell border border-ds-ink/18 rounded-2xl w-full max-w-[1120px] h-[min(88dvh,760px)] flex flex-col overflow-hidden text-ds-ink shadow-2xl"
              >
                {/* Top Header Bar */}
                <div className="relative px-4 sm:px-6 py-3.5 border-b border-ds-ink/12 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-ds-ink/[0.03]">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-ds-ink whitespace-nowrap">
                      제안서 생성 결과
                    </h2>
                    <span className="text-ds-ink/40 font-bold">·</span>
                    <span className="font-display text-base sm:text-lg font-bold text-ds-ink tabular-nums whitespace-nowrap">
                      {totalStudioSlides}장
                    </span>
                  </div>

                  <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
                    {/* 생성 정보 dropdown */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setProposalPreviewInfoOpen((v) => !v)}
                        className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                          proposalPreviewInfoOpen
                            ? 'bg-ds-ink/16 text-ds-ink border border-ds-ink/24'
                            : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10 border border-transparent'
                        }`}
                      >
                        <span>생성 정보</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            proposalPreviewInfoOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      {proposalPreviewInfoOpen && (
                        <div className="absolute right-0 top-full mt-2 z-30 w-[300px] sm:w-[340px] ds-dock rounded-2xl p-3.5 shadow-2xl border border-ds-ink/18">
                          <div className="text-xs font-bold text-ds-ink mb-2.5 flex items-center justify-between">
                            <span>제안서 생성 정보</span>
                            <span className="px-2 py-0.5 rounded-full ds-badge-success text-[10px] font-bold">
                              자동 검증 통과
                            </span>
                          </div>
                          <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                            {[
                              {
                                k: '출력 형식',
                                v:
                                  studioResult.proposalFormat === 'proposal_deck'
                                    ? '제안서 장표형'
                                    : '세로 계획서형',
                              },
                              {
                                k: '장표 테마',
                                v:
                                  THEME_OPTIONS.find((t) => t.id === studioResult.themeId)
                                    ?.label.split(' ')[0] ?? 'Soft Blue',
                              },
                              { k: '기준 스타일', v: 'OTDR 운영관리' },
                              { k: '사용 슬라이드', v: `${totalStudioSlides}장` },
                              { k: '수동 교체', v: `${studioResult.manualOverridesCount}건` },
                              { k: '제외', v: `${studioResult.excludedCount}건` },
                              {
                                k: '간지 (Ⅰ~Ⅳ)',
                                v: studioResult.includeDividers ? '포함' : '미포함',
                              },
                              {
                                k: '출력 방식',
                                v:
                                  studioResult.assemblyMode === 'editable_recompose'
                                    ? `편집 가능 (${studioResult.extractionConfidence}%)`
                                    : '빠른 이미지형',
                              },
                            ].map((row) => (
                              <div
                                key={row.k}
                                className="rounded-lg bg-ds-surface-deep border border-ds-ink/10 px-2.5 py-1.5"
                              >
                                <div className="text-[10px] text-ds-ink/50">{row.k}</div>
                                <div className="font-semibold text-ds-ink truncate mt-0.5">
                                  {row.v}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleOpenRegisterDocModal}
                      className={`h-9 px-3.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                        registeredBuiltAt === studioResult.builtAt
                          ? 'ds-badge-success border border-status-success/40'
                          : 'bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/18 text-ds-ink'
                      }`}
                    >
                      {registeredBuiltAt === studioResult.builtAt ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>문서 등록 완료</span>
                        </>
                      ) : (
                        <>
                          <FilePlus2 className="w-3.5 h-3.5" />
                          <span>문서 등록</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isExporting}
                      onClick={handleExportStudioPptx}
                      className="h-9 px-4 sm:px-5 rounded-xl ds-btn-accent disabled:opacity-60 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer whitespace-nowrap shadow-md"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>{isExporting ? '생성 중...' : 'PPT 다운로드'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setProposalPreviewOpen(false)}
                      aria-label="제안서 미리보기 닫기"
                      className="w-9 h-9 rounded-xl bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/12 flex items-center justify-center text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* 2-Column Pure Preview Body: Left (최종 구성안) | Right (장표 미리보기) */}
                <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[260px_1fr] divide-y lg:divide-y-0 lg:divide-x divide-ds-ink/10 overflow-hidden">
                  {/* Left Column: 최종 구성안 */}
                  <aside className="flex flex-col min-h-0 bg-ds-ink/[0.025] max-h-[180px] lg:max-h-none">
                    <div className="px-4 pt-4 pb-2.5 flex items-center justify-between shrink-0">
                      <h3 className="font-display text-sm font-bold text-ds-ink">
                        최종 구성안
                      </h3>
                      <span className="text-[11px] text-ds-ink/50 tabular-nums">
                        {plan.length}개 섹션
                      </span>
                    </div>

                    <div
                      data-scroll-area
                      className="flex-1 min-h-0 overflow-y-auto mr-scroll px-3 pb-4 space-y-1.5"
                    >
                      {plan.map((entry, idx) => {
                        const selected = idx === safeIdx;
                        const numLabel = String(idx + 1).padStart(2, '0');
                        return (
                          <button
                            key={entry.sectionId}
                            type="button"
                            onClick={() => {
                              setProposalPreviewIdx(idx);
                              setProposalPreviewExtraIdx(-1);
                            }}
                            className={`w-full text-left px-3 py-2.5 rounded-xl flex items-center justify-between gap-2 transition-all cursor-pointer ${
                              selected
                                ? 'ds-surface-card-active text-ds-ink font-bold shadow-sm'
                                : 'bg-ds-ink/[0.03] hover:bg-ds-ink/[0.08] text-ds-ink/75 hover:text-ds-ink'
                            }`}
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className={`text-xs font-mono tabular-nums shrink-0 ${
                                  selected ? 'ds-accent-text font-bold' : 'text-ds-ink/45'
                                }`}
                              >
                                {numLabel}
                              </span>
                              <span className="text-xs truncate">{entry.sectionTitle}</span>
                            </div>
                            {entry.extraSlides.length > 0 && (
                              <span className="px-1.5 py-0.5 rounded bg-ds-ink/12 text-[9.5px] font-bold text-ds-ink/85 tabular-nums shrink-0">
                                +{entry.extraSlides.length}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </aside>

                  {/* Right Main Canvas: Pure Slide Preview */}
                  <div
                    data-scroll-area
                    className="flex-1 min-h-0 overflow-y-auto mr-scroll px-5 sm:px-9 py-5 flex flex-col items-center justify-between gap-4"
                  >
                    {/* Section Heading + Optional Extra Slide Tabs */}
                    <div className="w-full flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="font-mono text-base font-bold ds-accent-text tabular-nums">
                          {String(safeIdx + 1).padStart(2, '0')}
                        </span>
                        <h3 className="font-display text-base sm:text-lg font-bold text-ds-ink truncate">
                          {activeEntry.sectionTitle}
                        </h3>
                      </div>

                      {activeEntry.extraSlides.length > 0 && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setProposalPreviewExtraIdx(-1)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              proposalPreviewExtraIdx === -1
                                ? 'ds-btn-solid'
                                : 'bg-ds-ink/8 text-ds-ink/70 hover:text-ds-ink'
                            }`}
                          >
                            기본 장표
                          </button>
                          {activeEntry.extraSlides.map((ex, eIdx) => (
                            <button
                              key={`${ex.id}-${eIdx}`}
                              type="button"
                              onClick={() => setProposalPreviewExtraIdx(eIdx)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                                proposalPreviewExtraIdx === eIdx
                                  ? 'ds-btn-solid'
                                  : 'bg-ds-ink/8 text-ds-ink/70 hover:text-ds-ink'
                              }`}
                            >
                              추가 {eIdx + 1}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Large 16:10 Slide Preview Frame */}
                    <div className="w-full max-w-[780px] flex-1 flex flex-col items-center justify-center my-auto">
                      <div className="w-full aspect-[16/10] rounded-2xl overflow-hidden border border-ds-ink/18 bg-ds-surface-deep shadow-[0_20px_54px_rgba(0,0,0,0.38)] relative flex items-center justify-center">
                        {activeDisplaySlide ? (
                          <SlideThumbnailSvg slide={activeDisplaySlide} />
                        ) : (
                          <div className="w-full h-full p-8 flex flex-col items-center justify-center text-center gap-2">
                            <span className="text-sm font-bold text-ds-ink">
                              {activeEntry.sectionTitle}
                            </span>
                            <span className="text-xs text-ds-ink/55">
                              표시할 장표가 없습니다.
                            </span>
                          </div>
                        )}
                        {activeDisplaySlide && (
                          <div className="absolute bottom-2.5 right-3 px-2.5 py-1 rounded-lg bg-black/68 text-[10.5px] text-white/90 font-medium backdrop-blur-xs max-w-[85%] truncate">
                            {activeDisplaySlide.fileName} · p.{activeDisplaySlide.pageNumber}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Minimal Slide Pager (Prev / Index / Next) */}
                    <div className="w-full flex items-center justify-center gap-3 pt-1">
                      <button
                        type="button"
                        disabled={safeIdx <= 0}
                        onClick={() => {
                          setProposalPreviewIdx((prev) => Math.max(0, prev - 1));
                          setProposalPreviewExtraIdx(-1);
                        }}
                        className="h-9 px-3.5 rounded-xl bg-ds-ink/8 hover:bg-ds-ink/16 disabled:opacity-35 disabled:pointer-events-none border border-ds-ink/12 text-xs font-semibold text-ds-ink flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                        <span>이전 장표</span>
                      </button>
                      <span className="text-xs font-mono font-semibold text-ds-ink/65 tabular-nums min-w-[64px] text-center">
                        {safeIdx + 1} / {plan.length}
                      </span>
                      <button
                        type="button"
                        disabled={safeIdx >= plan.length - 1}
                        onClick={() => {
                          setProposalPreviewIdx((prev) => Math.min(plan.length - 1, prev + 1));
                          setProposalPreviewExtraIdx(-1);
                        }}
                        className="h-9 px-3.5 rounded-xl bg-ds-ink/8 hover:bg-ds-ink/16 disabled:opacity-35 disabled:pointer-events-none border border-ds-ink/12 text-xs font-semibold text-ds-ink flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <span>다음 장표</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* ==================== REGISTER PROPOSAL TO ARCHIVE DOCUMENTS MODAL (문서 등록, z-[215]) ==================== */}
      <AnimatePresence>
        {registerDocModalOpen && studioResult && (
          <motion.div
            key="register-proposal-doc-modal"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRegisterDocModalOpen(false)}
            className="fixed inset-0 z-[215] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.form
              onSubmit={handleConfirmRegisterDoc}
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="mr-glass-card w-full max-w-[460px] rounded-2xl overflow-hidden flex flex-col text-ds-ink shadow-2xl"
            >
              <div className="px-5 py-3.5 border-b border-ds-ink/12 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <FilePlus2 className="w-4 h-4 ds-accent-icon" />
                  <h3 className="font-display text-sm font-bold text-ds-ink">
                    제안서 문서 등록
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setRegisterDocModalOpen(false)}
                  className="w-8 h-8 rounded-lg bg-ds-ink/8 hover:bg-ds-ink/16 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-ds-ink/80 block">
                    문서 제목
                  </label>
                  <input
                    type="text"
                    required
                    value={registerDocTitle}
                    onChange={(e) => setRegisterDocTitle(e.target.value)}
                    placeholder="등록할 제안서 제목을 입력하세요"
                    className="w-full rounded-xl ds-input px-3.5 py-2.5 text-xs text-ds-ink focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-ds-ink/80 block">
                      문서 유형
                    </label>
                    <select
                      value={registerDocType}
                      onChange={(e) => setRegisterDocType(e.target.value)}
                      className="w-full rounded-xl ds-input px-3 py-2 text-xs text-ds-ink focus:outline-none cursor-pointer"
                    >
                      <option value="제안서">제안서</option>
                      <option value="기술자료">기술자료</option>
                      <option value="보고서">보고서</option>
                      <option value="기타산출물">기타산출물</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-ds-ink/80 block">
                      열람 권한 등급
                    </label>
                    <select
                      value={registerDocPermission}
                      onChange={(e) =>
                        setRegisterDocPermission(
                          Number(e.target.value) as PermissionLevelId
                        )
                      }
                      className="w-full rounded-xl ds-input px-3 py-2 text-xs text-ds-ink focus:outline-none cursor-pointer"
                    >
                      {PERMISSION_LEVELS.map((p) => (
                        <option key={p.level} value={p.level}>
                          Lv.{p.level} {p.roleLabel} 이상
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Summary Box */}
                <div className="rounded-xl bg-ds-surface-deep border border-ds-ink/12 p-3 text-[11.5px] space-y-1 text-ds-ink/75">
                  <div className="flex items-center justify-between">
                    <span className="text-ds-ink/50">파일 형식 · 분량</span>
                    <span className="font-semibold text-ds-ink tabular-nums">
                      PPTX · 총 {totalStudioSlides}장 ({studioResult.assetPlan.length}개 섹션)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ds-ink/50">등록자 · 소속</span>
                    <span className="font-semibold text-ds-ink">
                      안현정 · AX 연구소
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-ds-ink/50">연동 범위</span>
                    <span className="font-semibold ds-accent-text">
                      문서함 · 통합검색 · AI 출처 검색
                    </span>
                  </div>
                </div>
              </div>

              <div className="px-5 py-3.5 border-t border-ds-ink/12 flex items-center justify-end gap-2 bg-ds-ink/[0.02]">
                <button
                  type="button"
                  onClick={() => setRegisterDocModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 text-xs font-semibold text-ds-ink/80 cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl ds-btn-accent text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <FilePlus2 className="w-3.5 h-3.5" />
                  <span>문서함에 등록</span>
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
