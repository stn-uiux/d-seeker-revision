export type ReportType = 'weekly' | 'monthly';
export type ReportStatus = '작성 중' | '작성 완료';
export type WeeklyReportTemplateId = 'kwater-fa' | 'kwater-hs' | 'knet-pm';

export type ReportModalLaunchMode =
  | { view: 'hub' }
  | { view: 'from-previous' }
  | { view: 'create'; reportType: ReportType }
  | { view: 'edit'; reportId: string };

export interface ReportAttachedFile {
  id: string;
  name: string;
  sizeLabel: string;
  kind: 'hwp' | 'excel' | 'doc';
}

export interface WorkReport {
  id: string;
  title: string;
  type: ReportType;
  period: string;
  status: ReportStatus;
  author: string;
  department: string;
  project: string;
  templateId?: WeeklyReportTemplateId;
  attachedFiles?: ReportAttachedFile[];
  updatedAt: string;
  summary: string;
  achievements: string[];
  nextPlans: string[];
  issues: string;
}

export interface WeeklyReportTemplate {
  id: WeeklyReportTemplateId;
  title: string;
  shortLabel: string;
  sourceFile: string;
  headerTitle: string;
  issuer: string;
  layoutStyle: 'fa-table' | 'hs-cover' | 'pm-grid';
}

export interface AuthorizedProject {
  id: string;
  name: string;
  code: string;
  department: string;
  client: string;
  recommendedTemplate: WeeklyReportTemplateId;
}

export const WEEKLY_REPORT_TEMPLATES: WeeklyReportTemplate[] = [
  {
    id: 'kwater-fa',
    title: 'K-water FA망 구축 주간 업무보고',
    shortLabel: 'K-water FA망 양식',
    sourceFile: '원본: (2026.02.10) 주간업무보고서.hwp',
    headerTitle: '주간 업무 보고서(차)',
    issuer: 'K-water FA망 구축사업단',
    layoutStyle: 'fa-table',
  },
  {
    id: 'kwater-hs',
    title: 'K-water 초고속정보통신망 회선사업자 주간보고',
    shortLabel: 'K-water 초고속망 양식',
    sourceFile: '원본: K-water 초고속정보통신망 주간보고.hwp',
    headerTitle: 'K-water 초고속정보통신망 회선사업자 선정 사업',
    issuer: 'KT 공공사업본부',
    layoutStyle: 'hs-cover',
  },
  {
    id: 'knet-pm',
    title: '국가정보통신망 백본전송망 주간보고 (KT PM)',
    shortLabel: '국가정보통신망 PM 양식',
    sourceFile: '원본: (20260325) 국가정보통신망 주간보고.hwp',
    headerTitle: '국가정보통신망 백본전송망 주간 진도보고',
    issuer: '국가정보통신망 KT PM단',
    layoutStyle: 'pm-grid',
  },
];

export const AUTHORIZED_PROJECTS: AuthorizedProject[] = [
  {
    id: 'prj-kwater-fa',
    name: 'K-water FA망 구축 사업',
    code: 'KW-FA-2026',
    department: '네트워크 구축팀',
    client: '한국수자원공사',
    recommendedTemplate: 'kwater-fa',
  },
  {
    id: 'prj-kwater-hs',
    name: 'K-water 초고속정보통신망 회선사업자 선정 사업',
    code: 'KW-HS-2026',
    department: '공공회선사업팀',
    client: '한국수자원공사',
    recommendedTemplate: 'kwater-hs',
  },
  {
    id: 'prj-knet-pm',
    name: '국가정보통신망 백본전송망 구축·운영 사업',
    code: 'KN-PM-2026',
    department: '국가망 PM팀',
    client: '행정안전부',
    recommendedTemplate: 'knet-pm',
  },
  {
    id: 'prj-infomap',
    name: 'InfoMap 플랫폼 고도화',
    code: 'IM-UX-2026',
    department: 'UI/UX 디자인팀',
    client: '사내 플랫폼',
    recommendedTemplate: 'kwater-fa',
  },
  {
    id: 'prj-dseeker',
    name: 'D-Seeker AI 검색 고도화',
    code: 'DS-AI-2026',
    department: '플랫폼 기획팀',
    client: '사내 플랫폼',
    recommendedTemplate: 'knet-pm',
  },
];

export const SAMPLE_WEEKLY_REFERENCE_FILES: ReportAttachedFile[] = [
  {
    id: 'sample-hwp',
    name: '(2026.12.06) 지난주_주간업무보고서.hwp',
    sizeLabel: '418 KB',
    kind: 'hwp',
  },
  {
    id: 'sample-xlsx',
    name: 'WBS_구축진행현황_12월2주.xlsx',
    sizeLabel: '1.2 MB',
    kind: 'excel',
  },
];

export function getWeeklyTemplateById(
  id?: WeeklyReportTemplateId
): WeeklyReportTemplate {
  return (
    WEEKLY_REPORT_TEMPLATES.find((t) => t.id === id) ??
    WEEKLY_REPORT_TEMPLATES[0]
  );
}

export function buildWeeklyDraftContent(params: {
  project: string;
  templateId?: WeeklyReportTemplateId;
  period: string;
  files: ReportAttachedFile[];
}): {
  title: string;
  department: string;
  summary: string;
  achievements: string[];
  nextPlans: string[];
  issues: string;
} {
  const projectName = params.project.trim() || '신규 사업';
  const matchedProject = AUTHORIZED_PROJECTS.find(
    (p) => p.name === projectName
  );
  const template = getWeeklyTemplateById(params.templateId);
  const hasFiles = params.files.length > 0;
  const fileNames = params.files.map((f) => f.name).join(', ');

  const periodSuffix = params.period.trim() ? ` (${params.period.trim()})` : '';

  if (projectName.includes('FA망')) {
    return {
      title: `${projectName} 주간 업무보고${periodSuffix}`,
      department: matchedProject?.department ?? '네트워크 구축팀',
      summary: hasFiles
        ? `첨부 자료(${fileNames})를 반영하여 ${params.period} 기준 K-water FA망 현장 설비 연동 및 광전송 구간 개통 진척률을 정리했습니다. 전체 공정률은 계획 대비 100.4%로 정상 추진 중입니다.`
        : `${params.period} 기준 K-water FA망 주요 사업장 전송장비 설치 및 이중화 절체 시험을 정상 추진 중입니다.`,
      achievements: [
        '수도권·충청권 취수장 FA망 엣지 스위치 14식 설치 및 광레벨 측정 완료',
        '본사 통합관제센터(NMS) 경보 연동 및 실시간 트래픽 모니터링 검증 완료',
        hasFiles
          ? `첨부 WBS 기준 12월 2주차 마일스톤(현장 시험성적서 1차 제출) 100% 달성`
          : '발주처 감독관 합동 현장 실사 및 케이블 포설 품질 검수 완료',
      ],
      nextPlans: [
        '영남권 2차 대상 사업장(6개소) 장비 입고 및 랙 실장 착수',
        'FA망 보안 정책 반영 및 원격 제어 구간 모의 장애 절체 시험 실시',
        '주간 공정회의 자료 배포 및 월간 진도 보고서 초안 사전 취합',
      ],
      issues: hasFiles
        ? '첨부 WBS 기준 일부 산간 가압장 동절기 출입 승인 일정 2일 조정 협의 중 (전체 납기 영향 없음)'
        : '특이사항 없음 (전체 일정 정상 진행 중)',
    };
  }

  if (projectName.includes('초고속')) {
    return {
      title: `${projectName} 주간보고${periodSuffix}`,
      department: matchedProject?.department ?? '공공회선사업팀',
      summary: hasFiles
        ? `첨부 자료(${fileNames}) 기반으로 ${params.period} 회선 개통 현황과 국사별 절체 일정을 반영했습니다. 1차 대상 28개 사업장 중 26개소 개통 완료(92.8%) 상태입니다.`
        : `${params.period} 기준 K-water 초고속정보통신망 전용회선 개통 및 품질 측정 작업을 계획대로 진행 중입니다.`,
      achievements: [
        '전국 26개 주요 지사 초고속 전용회선 10G/1G 구간 개통 및 BER 품질 측정 통과',
        '회선 이중화(주·예비 경로 분리) 구성도 발주처 최종 승인 완료',
        hasFiles
          ? '첨부 진행현황 엑셀 기준 잔여 2개 지사 인입 광케이블 포설 공정 85% 완료'
          : '장애 대응 SLA 기준 및 24시간 핫라인 비상연락망 현행화 완료',
      ],
      nextPlans: [
        '잔여 2개 사업장(제주·강원권) 회선 개통 및 최종 준공 시험 완료',
        '기존 회선에서 신규 초고속망으로 야간 무중단 절체 시나리오 리허설 진행',
      ],
      issues: '제주권 인입 관로 지자체 도로점용 허가 완료 확인 후 즉시 개통 예정',
    };
  }

  if (projectName.includes('국가정보통신망')) {
    return {
      title: `${projectName} 주간보고${periodSuffix}`,
      department: matchedProject?.department ?? '국가망 PM팀',
      summary: hasFiles
        ? `첨부 자료(${fileNames})를 바탕으로 ${params.period} 백본전송망 거점 국사 구축 진도와 KT PM 주간 관리 지표를 자동 반영했습니다.`
        : `${params.period} 기준 국가정보통신망 백본전송망 거점 국사 장비 설치 및 망 연동 시험을 정상 수행 중입니다.`,
      achievements: [
        '대전·세종·광주 백본 거점 국사 1830PSS-32 광전송 장비 설치 및 전원 이중화 점검 완료',
        '국가망 운영센터 합동 50ms 이내 광경로 자동 절체(APS) 성능 검증 통과',
        hasFiles
          ? '첨부 보고서·WBS 기준 금주 PM 관리 항목 12건 중 12건 기한 내 완료'
          : '운영자 현장 교육 교안 및 장애 복구 표준 절차서(SOP) 2차 보완 완료',
      ],
      nextPlans: [
        '영남권 백본 노드 장비 반입 및 100G 코히어런트 광모듈 실장 작업 수행',
        'NMS 통합 관제 대시보드 연동 및 알람 임계치 기준 확정 회의 개최',
      ],
      issues: '야간 작업 승인 일정 발주처 담당자와 사전 협의 완료 (특이 리스크 없음)',
    };
  }

  return {
    title: `${projectName} 주간보고${periodSuffix}`,
    department: matchedProject?.department ?? 'UI/UX 디자인팀',
    summary: hasFiles
      ? `${template.shortLabel} 기준으로 첨부 자료(${fileNames})의 주요 진행 사항을 반영해 ${params.period} 주간보고 초안을 구성했습니다.`
      : `${template.shortLabel} 기준으로 ${params.period} 기간 ${projectName}의 핵심 추진 실적과 차주 계획을 정리했습니다.`,
    achievements: [
      `${projectName} 금주 핵심 마일스톤 산출물 작성 및 내부 리뷰 완료`,
      hasFiles
        ? '첨부 참고 자료 기준 진행률 점검 및 전주 대비 변동 항목 반영 완료'
        : '유관 부서 협업 인터페이스 점검 및 주요 이슈 사항 사전 해소',
    ],
    nextPlans: [
      `${projectName} 차주 예정 과업 착수 및 주간 정기 진도 점검`,
      '최종 검수 기준 확인 및 이해관계자 공유 문서 업데이트',
    ],
    issues: '특이사항 없음 (일정 정상 진행 중)',
  };
}

export const INITIAL_WORK_REPORTS: WorkReport[] = [
  {
    id: 'rep-infomap-w50',
    title: 'InfoMap UI/UX 고도화 주간보고',
    type: 'weekly',
    period: '2026.12.07 ~ 12.13',
    status: '작성 중',
    author: '안현정',
    department: 'UI/UX 디자인팀',
    project: 'InfoMap 플랫폼 고도화',
    templateId: 'kwater-fa',
    updatedAt: '2026-12-09',
    summary:
      '3D 공간형 메인 대시보드 및 문서 뷰어 편집 모드 고도화 작업을 진행 중이며, 모바일 반응형 상단바 개선을 완료했습니다.',
    achievements: [
      '전체화면 문서 뷰어 일반/편집 모드 전환 및 책장 넘기기 인터랙션 구현',
      '제안서 결과 펼치기/접기 하단 핸들 재배치 및 4열 미리보기 레이아웃 적용',
      '모바일 상단 헤더 단일 행 정리 및 계정 팝오버 공간 스타일 변경 연동',
    ],
    nextPlans: [
      '보고서 작성 위젯 및 주간/월간 보고서 스튜디오 QA 진행',
      '디자인 시스템 세그먼트 컨트롤 토큰 전 화면 일괄 점검',
      '사용자 테스트 피드백 반영 및 최종 디자인 검수 완료',
    ],
    issues:
      '문서 편집 모드 내 형광펜·도장 주석의 PDF 내보내기 포맷 호환성 추가 확인 필요',
  },
  {
    id: 'rep-knet-w49',
    title: '국가정보통신망 구축 주간보고',
    type: 'weekly',
    period: '2026.11.30 ~ 12.06',
    status: '작성 완료',
    author: '양광석',
    department: '국가망 PM팀',
    project: '국가정보통신망 백본전송망 구축·운영 사업',
    templateId: 'knet-pm',
    updatedAt: '2026-12-06',
    summary:
      '수도권 및 충청권 주요 거점 국사 1830PSS-32 광전송 장비 설치 및 구간 개통 시험을 100% 완료했습니다.',
    achievements: [
      '대전·세종 거점 국사 1830PSS-32 이중화 장비 설치 및 광레벨 측정 완료',
      '발주처 합동 장애 절체(50ms 이내) 성능 검증 통과',
      '운영자 대상 현장 교육 자료 및 장애 대응 매뉴얼 초안 배포',
    ],
    nextPlans: [
      '영남권 2차 거점 국사 장비 입고 및 랙 실장 작업 착수',
      'NMS 통합 관제 연동 테스트 및 알람 정책 수립',
    ],
    issues: '특이사항 없음 (일정 정상 진행 중)',
  },
  {
    id: 'rep-dseeker-w49',
    title: 'D-Seeker 서비스 고도화 주간보고',
    type: 'weekly',
    period: '2026.11.30 ~ 12.06',
    status: '작성 완료',
    author: '안현정',
    department: '플랫폼 기획팀',
    project: 'D-Seeker AI 검색 고도화',
    templateId: 'knet-pm',
    updatedAt: '2026-12-06',
    summary:
      '권한 등급별 문서 출처 검증 파이프라인과 PPTX 장표 통합 색인 기능을 배포하여 검색 정확도를 개선했습니다.',
    achievements: [
      '장표 검색 PPTX 자산과 문서함 실시간 동기화 구현 완료',
      '문서 상세 판 이력 타임라인 및 추출정보 근거 문장 토글 적용',
      '사내 베타 테스트 사용자 24명 대상 사용성 피드백 수집',
    ],
    nextPlans: [
      '검색 결과 요약 응답 속도 최적화 및 캐시 정책 튜닝',
      '부서별 커스텀 폴더 권한 동기화 안정화 테스트',
    ],
    issues: '대용량 HWP 문서(100MB 이상) 미리보기 렌더링 시간 단축 검토 중',
  },
  {
    id: 'rep-sol-m11',
    title: '2026년 11월 솔루션사업본부 월간보고',
    type: 'monthly',
    period: '2026.11.01 ~ 11.30',
    status: '작성 완료',
    author: '박지훈',
    department: '솔루션사업본부',
    project: '본부 정기 월간 실적 보고',
    updatedAt: '2026-11-30',
    summary:
      '11월 신규 수주 목표 대비 112%를 달성하였으며, 주요 공공·통신사 프로젝트 4건의 마일스톤을 정상 완료했습니다.',
    achievements: [
      'KT 광전송망 증설 사업 수주 계약 체결 (공급가액 1.69억 원)',
      'D-Seeker v2.4 사내 정식 릴리즈 및 전사 배포 완료',
      '협력사 정기 기술 교류회 개최 및 파트너 풀 12개사 확대',
    ],
    nextPlans: [
      '12월 연간 실적 결산 및 2027년 1분기 수주 파이프라인 확정',
      '차세대 제안서 자동 생성 엔진 고객 파일럿 시연 준비',
    ],
    issues: '연말 납품 집중에 따른 기술지원 인력 배분 사전 조율 필요',
  },
  {
    id: 'rep-sec-w48',
    title: '통합 문서 보안 v2.4 정기 점검 주간보고',
    type: 'weekly',
    period: '2026.11.23 ~ 11.29',
    status: '작성 완료',
    author: '최민수',
    department: '정보보안팀',
    project: '문서 권한·보안 체계 점검',
    templateId: 'kwater-hs',
    updatedAt: '2026-11-29',
    summary:
      '등급별 열람 권한 정책과 개인정보 자동 마스킹 색인 필터의 월간 보안 점검을 완료했습니다.',
    achievements: [
      'Lv.1~Lv.4 권한별 문서 접근 제어 및 감사 로그 누락 여부 전수 점검',
      '견적서·계약서 내 개인정보 색인 제외 필터 오탐률 0.2% 이하 유지',
    ],
    nextPlans: [
      '외부 반출 문서 워터마크 적용 정책 12월 정기 업데이트 반영',
    ],
    issues: '특이사항 없음',
  },
];

/** Format YYYY-MM-DD bounds to uniform YYYY.MM.DD ~ YYYY.MM.DD */
export function formatIsoRangeToDotPeriod(
  startIso: string,
  endIso: string
): string {
  if (!startIso || !endIso) return '';
  const [sy, sm, sd] = startIso.split('-');
  const [ey, em, ed] = endIso.split('-');
  if (!sy || !sm || !sd || !ey || !em || !ed) return '';
  return `${sy}.${sm}.${sd} ~ ${ey}.${em}.${ed}`;
}

/**
 * Dynamically calculates Monday–Friday business week bounds from referenceDate (default: today).
 * Safely handles month-end and year-end rollovers.
 */
export function getWeeklyBusinessRangeIso(
  offsetWeeks: 0 | -1,
  referenceDate: Date = new Date()
): { start: string; end: string } {
  const base = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const day = base.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  const monday = new Date(base);
  monday.setDate(base.getDate() + diffToMonday + offsetWeeks * 7);

  const friday = new Date(monday);
  friday.setDate(monday.getDate() + 4);

  const fmt = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
  return { start: fmt(monday), end: fmt(friday) };
}

export function getDefaultReportPeriod(type: ReportType): string {
  if (type === 'monthly') {
    return '2026.12.01 ~ 12.31';
  }
  const { start, end } = getWeeklyBusinessRangeIso(0);
  return formatIsoRangeToDotPeriod(start, end);
}
