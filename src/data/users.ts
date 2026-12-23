import { PROJECT_DEPARTMENTS, ProjectDepartment } from './projects';
import { PermissionLevelId } from '../types/bedroom';

export type UserRank =
  | '임원'
  | '본부장'
  | '실장'
  | '팀장'
  | '책임'
  | '선임'
  | '사원';

export type SystemRole =
  | '팀원'
  | '팀장'
  | '본부장'
  | '시스템운용자'
  | '최고관리자';

export type UserStatus = '사용 중' | '미사용' | '휴면';

export interface SystemRoleConfig {
  role: SystemRole;
  /** 0 (top: 최고관리자) .. 4 (bottom: 팀원) for hierarchy views */
  tierIndex: number;
  /** Conservative mapping to existing document minPermission (1..7) — never expands access */
  documentClearanceLevel: PermissionLevelId;
  /** Only 시스템운용자 and 최고관리자 can manage user scopes/roles/project-admin assignments */
  canManageUsers: boolean;
  colorHex: string;
  colorNameKo: string;
  glowRgb: string;
  coreHex: string;
  ringHex: string;
  coreRgb: [number, number, number];
  ribbonRgb: [number, number, number];
  accentRgb: [number, number, number];
  haloRgb: [number, number, number];
  description: string;
}

export const SYSTEM_ROLES: SystemRoleConfig[] = [
  {
    role: '최고관리자',
    tierIndex: 0,
    documentClearanceLevel: 7,
    canManageUsers: true,
    colorHex: '#f59e0b',
    colorNameKo: '골드',
    glowRgb: '245, 158, 11',
    coreHex: '#fef08a',
    ringHex: '#fdba74',
    coreRgb: [253, 224, 71],
    ribbonRgb: [245, 158, 11],
    accentRgb: [254, 240, 138],
    haloRgb: [217, 119, 6],
    description: '전체 사용자·열람 범위·프로젝트 관리자 지정 및 최상위 문서 열람',
  },
  {
    role: '시스템운용자',
    tierIndex: 1,
    documentClearanceLevel: 6,
    canManageUsers: true,
    colorHex: '#a855f7',
    colorNameKo: '바이올렛',
    glowRgb: '168, 85, 247',
    coreHex: '#e9d5ff',
    ringHex: '#d8b4fe',
    coreRgb: [216, 180, 254],
    ribbonRgb: [168, 85, 247],
    accentRgb: [233, 213, 255],
    haloRgb: [126, 34, 206],
    description: '사용자 권한·열람 범위 관리 및 프로젝트 관리자 지정 (최고 기밀 문서 미확대)',
  },
  {
    role: '본부장',
    tierIndex: 2,
    documentClearanceLevel: 6,
    canManageUsers: false,
    colorHex: '#ef4444',
    colorNameKo: '루비',
    glowRgb: '239, 68, 68',
    coreHex: '#fecaca',
    ringHex: '#fca5a5',
    coreRgb: [252, 165, 165],
    ribbonRgb: [239, 68, 68],
    accentRgb: [254, 202, 202],
    haloRgb: [185, 28, 28],
    description: '소속 본부 구성원 열람 범위 확인 및 본부 기준 문서 열람',
  },
  {
    role: '팀장',
    tierIndex: 3,
    documentClearanceLevel: 4,
    canManageUsers: false,
    colorHex: '#3b82f6',
    colorNameKo: '블루',
    glowRgb: '59, 130, 246',
    coreHex: '#bfdbfe',
    ringHex: '#93c5fd',
    coreRgb: [147, 197, 253],
    ribbonRgb: [59, 130, 246],
    accentRgb: [191, 219, 254],
    haloRgb: [29, 78, 216],
    description: '소속 팀 구성원 열람 범위 확인 및 팀 기준 문서 열람',
  },
  {
    role: '팀원',
    tierIndex: 4,
    documentClearanceLevel: 1,
    canManageUsers: false,
    colorHex: '#94a3b8',
    colorNameKo: '실버',
    glowRgb: '148, 163, 184',
    coreHex: '#f1f5f9',
    ringHex: '#cbd5e1',
    coreRgb: [226, 232, 240],
    ribbonRgb: [148, 163, 184],
    accentRgb: [248, 250, 252],
    haloRgb: [100, 116, 139],
    description: '기본 공개 문서 열람 및 본인 정보 확인 (관리 기능 제한)',
  },
];

/** Ascending order matching the 5-role specification: 팀원 / 팀장 / 본부장 / 시스템운용자 / 최고관리자 */
export const SYSTEM_ROLES_ASC: SystemRoleConfig[] = [...SYSTEM_ROLES].reverse();

export const SYSTEM_ROLE_CONFIG_MAP: Record<SystemRole, SystemRoleConfig> =
  SYSTEM_ROLES.reduce(
    (acc, item) => {
      acc[item.role] = item;
      return acc;
    },
    {} as Record<SystemRole, SystemRoleConfig>
  );

export function canManageUsersRole(role: SystemRole): boolean {
  return SYSTEM_ROLE_CONFIG_MAP[role].canManageUsers;
}

export function isSystemRole(value: unknown): value is SystemRole {
  return (
    value === '팀원' ||
    value === '팀장' ||
    value === '본부장' ||
    value === '시스템운용자' ||
    value === '최고관리자'
  );
}

export interface RankVisualConfig {
  rank: UserRank;
  tierIndex: number; // 0 (top: 임원) .. 6 (bottom: 사원)
  colorHex: string;
  colorNameKo: string;
  glowRgb: string;
  coreHex: string;
  ringHex: string;
  shelfRgb: string;
  coreRgb: [number, number, number];
  ribbonRgb: [number, number, number];
  accentRgb: [number, number, number];
  haloRgb: [number, number, number];
  /** Legacy visual reference only — changing HR rank never alters systemRole */
  permissionLevel: number;
  targetCount: number;
}

export const USER_RANKS: RankVisualConfig[] = [
  {
    rank: '임원',
    tierIndex: 0,
    colorHex: '#f59e0b',
    colorNameKo: '골드',
    glowRgb: '245, 158, 11',
    coreHex: '#fef08a',
    ringHex: '#fdba74',
    shelfRgb: '245, 158, 11',
    coreRgb: [253, 224, 71],
    ribbonRgb: [245, 158, 11],
    accentRgb: [254, 240, 138],
    haloRgb: [217, 119, 6],
    permissionLevel: 7,
    targetCount: 12,
  },
  {
    rank: '본부장',
    tierIndex: 1,
    colorHex: '#ef4444',
    colorNameKo: '루비',
    glowRgb: '239, 68, 68',
    coreHex: '#fecaca',
    ringHex: '#fca5a5',
    shelfRgb: '239, 68, 68',
    coreRgb: [252, 165, 165],
    ribbonRgb: [239, 68, 68],
    accentRgb: [254, 202, 202],
    haloRgb: [185, 28, 28],
    permissionLevel: 6,
    targetCount: 28,
  },
  {
    rank: '실장',
    tierIndex: 2,
    colorHex: '#a855f7',
    colorNameKo: '바이올렛',
    glowRgb: '168, 85, 247',
    coreHex: '#e9d5ff',
    ringHex: '#d8b4fe',
    shelfRgb: '168, 85, 247',
    coreRgb: [216, 180, 254],
    ribbonRgb: [168, 85, 247],
    accentRgb: [233, 213, 255],
    haloRgb: [126, 34, 206],
    permissionLevel: 5,
    targetCount: 56,
  },
  {
    rank: '팀장',
    tierIndex: 3,
    colorHex: '#3b82f6',
    colorNameKo: '블루',
    glowRgb: '59, 130, 246',
    coreHex: '#bfdbfe',
    ringHex: '#93c5fd',
    shelfRgb: '59, 130, 246',
    coreRgb: [147, 197, 253],
    ribbonRgb: [59, 130, 246],
    accentRgb: [191, 219, 254],
    haloRgb: [29, 78, 216],
    permissionLevel: 4,
    targetCount: 112,
  },
  {
    rank: '책임',
    tierIndex: 4,
    colorHex: '#06b6d4',
    colorNameKo: '시안',
    glowRgb: '6, 182, 212',
    coreHex: '#a5f3fc',
    ringHex: '#67e8f9',
    shelfRgb: '6, 182, 212',
    coreRgb: [165, 243, 252],
    ribbonRgb: [6, 182, 212],
    accentRgb: [207, 250, 254],
    haloRgb: [14, 116, 144],
    permissionLevel: 3,
    targetCount: 208,
  },
  {
    rank: '선임',
    tierIndex: 5,
    colorHex: '#22c55e',
    colorNameKo: '에메랄드',
    glowRgb: '34, 197, 94',
    coreHex: '#bbf7d0',
    ringHex: '#86efac',
    shelfRgb: '34, 197, 94',
    coreRgb: [134, 239, 172],
    ribbonRgb: [34, 197, 94],
    accentRgb: [187, 247, 208],
    haloRgb: [21, 128, 61],
    permissionLevel: 2,
    targetCount: 356,
  },
  {
    rank: '사원',
    tierIndex: 6,
    colorHex: '#94a3b8',
    colorNameKo: '실버',
    glowRgb: '148, 163, 184',
    coreHex: '#f1f5f9',
    ringHex: '#cbd5e1',
    shelfRgb: '148, 163, 184',
    coreRgb: [226, 232, 240],
    ribbonRgb: [148, 163, 184],
    accentRgb: [248, 250, 252],
    haloRgb: [100, 116, 139],
    permissionLevel: 1,
    targetCount: 476,
  },
];

export const RANK_CONFIG_MAP: Record<UserRank, RankVisualConfig> =
  USER_RANKS.reduce(
    (acc, item) => {
      acc[item.rank] = item;
      return acc;
    },
    {} as Record<UserRank, RankVisualConfig>
  );

export const USER_DEPARTMENTS: ProjectDepartment[] = [...PROJECT_DEPARTMENTS];
export const USER_STATUSES: UserStatus[] = ['사용 중', '미사용', '휴면'];

export const USER_AVATAR_URLS: readonly string[] = [
  '/assets/avatars/avatar-01.png',
  '/assets/avatars/avatar-02.png',
  '/assets/avatars/avatar-03.png',
  '/assets/avatars/avatar-04.png',
  '/assets/avatars/avatar-05.png',
  '/assets/avatars/avatar-06.png',
  '/assets/avatars/avatar-07.png',
  '/assets/avatars/avatar-08.png',
  '/assets/avatars/avatar-09.png',
  '/assets/avatars/avatar-10.png',
];

export interface DepartmentTreeNode {
  department: ProjectDepartment;
  teams: string[];
}

export const ORG_DEPARTMENT_TREE: DepartmentTreeNode[] = [
  { department: 'CEO', teams: [] },
  { department: '경영기획실', teams: [] },
  { department: 'CTO', teams: [] },
  { department: '경영지원실', teams: ['인사총무팀', '재무회계팀'] },
  { department: 'DX 연구소', teams: ['클라우드팀', '데이터플랫폼팀', 'UX개발팀'] },
  { department: 'AX 연구소', teams: ['AI팀', '서비스기획팀'] },
  { department: '전략기획본부', teams: ['사업전략팀', '신사업추진팀'] },
  { department: '영업1본부', teams: ['공공영업팀', '금융영업팀'] },
  { department: '영업2본부', teams: [] },
  { department: '영업3본부', teams: ['통신영업팀', '엔터프라이즈팀'] },
  { department: '영업4본부', teams: [] },
  { department: 'ICT사업본부', teams: ['네트워크구축팀', '클라우드인프라팀', '보안관제팀'] },
  { department: '기술본부', teams: ['시스템개발팀', 'QA품질팀', '기술지원팀'] },
  { department: '자문', teams: [] },
];

export interface OrgScopeOption {
  id: string;
  label: string;
  shortLabel: string;
  type: '본부/실' | '팀';
  department: ProjectDepartment;
  team?: string;
}

export function makeDeptScopeId(department: ProjectDepartment): string {
  return `dept:${department}`;
}

export function makeTeamScopeId(
  department: ProjectDepartment,
  team: string
): string {
  return `team:${department}/${team}`;
}

export const ORG_SCOPE_OPTIONS: OrgScopeOption[] = ORG_DEPARTMENT_TREE.flatMap(
  (node) => {
    const deptOpt: OrgScopeOption = {
      id: makeDeptScopeId(node.department),
      label: node.department,
      shortLabel: node.department,
      type: '본부/실',
      department: node.department,
    };
    const teamOpts: OrgScopeOption[] = node.teams.map((team) => ({
      id: makeTeamScopeId(node.department, team),
      label: `${node.department} · ${team}`,
      shortLabel: team,
      type: '팀',
      department: node.department,
      team,
    }));
    return [deptOpt, ...teamOpts];
  }
);

export const ORG_SCOPE_MAP: Record<string, OrgScopeOption> =
  ORG_SCOPE_OPTIONS.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<string, OrgScopeOption>
  );

export function formatViewScopeSummary(scopeIds: string[]): {
  primaryLabel: string;
  remainingLabels: string[];
  remainingCount: number;
  allLabels: string[];
} {
  const validLabels = scopeIds
    .map((id) => ORG_SCOPE_MAP[id]?.label)
    .filter((label): label is string => Boolean(label));
  if (validLabels.length === 0) {
    return {
      primaryLabel: '미지정',
      remainingLabels: [],
      remainingCount: 0,
      allLabels: [],
    };
  }
  const [primaryLabel, ...remainingLabels] = validLabels;
  return {
    primaryLabel,
    remainingLabels,
    remainingCount: remainingLabels.length,
    allLabels: validLabels,
  };
}

export function canInspectUserViewScope(
  viewerRole: SystemRole,
  viewerDepartment: ProjectDepartment,
  viewerTeam: string | undefined,
  viewerUserId: string,
  target: Pick<UserItem, 'id' | 'department' | 'team'>
): boolean {
  if (viewerRole === '최고관리자' || viewerRole === '시스템운용자') return true;
  if (target.id === viewerUserId) return true;
  if (viewerRole === '본부장') {
    return target.department === viewerDepartment;
  }
  if (viewerRole === '팀장') {
    if (target.department !== viewerDepartment) return false;
    return !viewerTeam || target.team === viewerTeam;
  }
  return false;
}

export function canInspectOrgScopeOption(
  viewerRole: SystemRole,
  viewerDepartment: ProjectDepartment,
  viewerTeam: string | undefined,
  scopeId: string
): boolean {
  if (viewerRole === '최고관리자' || viewerRole === '시스템운용자') return true;
  const opt = ORG_SCOPE_MAP[scopeId];
  if (!opt) return false;
  if (viewerRole === '본부장') {
    return opt.department === viewerDepartment;
  }
  if (viewerRole === '팀장') {
    if (opt.department !== viewerDepartment) return false;
    if (!opt.team) return false;
    return !viewerTeam || opt.team === viewerTeam;
  }
  return false;
}

const DEPT_TEAMS_MAP: Record<ProjectDepartment, string[]> = ORG_DEPARTMENT_TREE.reduce(
  (acc, node) => {
    acc[node.department] = node.teams;
    return acc;
  },
  {} as Record<ProjectDepartment, string[]>
);

export interface UserItem {
  id: string;
  employeeNo: string;
  name: string;
  /** HR rank (인사 직급) — decoupled from systemRole */
  rank: UserRank;
  department: ProjectDepartment;
  team?: string;
  status: UserStatus;
  email: string;
  phone: string;
  /** Decoupled 5-tier system permission role (권한) */
  systemRole: SystemRole;
  /** Selected organization scope IDs from ORG_SCOPE_OPTIONS (문서 열람 범위) */
  viewScopes: string[];
  /** Legacy numeric clearance derived strictly from systemRole (not rank) */
  permissionLevel: PermissionLevelId;
  /** Separate from systemRole: true iff user is assigned to >= 1 project */
  isProjectAdmin?: boolean;
  /** IDs of projects this user is assigned to manage */
  managedProjectIds?: string[];
  projectCount: number;
  joinedDate: string;
  avatarUrl: string;
  spinDurationSec: number;
  ringTiltDeg: number;
}

function createRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const FAMILY_NAMES = [
  '김',
  '이',
  '박',
  '최',
  '정',
  '강',
  '조',
  '윤',
  '장',
  '임',
  '한',
  '오',
  '서',
  '신',
  '권',
  '황',
  '안',
  '송',
  '류',
  '홍',
];

const GIVEN_NAMES = [
  '성현',
  '도현',
  '지훈',
  '수진',
  '민석',
  '서연',
  '태우',
  '소희',
  '현준',
  '동민',
  '지민',
  '재현',
  '지혜',
  '하늘',
  '우성',
  '민지',
  '승민',
  '혁진',
  '유진',
  '성민',
  '준호',
  '채원',
  '예린',
  '건우',
  '시우',
  '다은',
  '윤호',
  '수빈',
  '정우',
  '은서',
  '민규',
  '세아',
  '태민',
  '지우',
  '현우',
  '나연',
  '준영',
  '하린',
  '동현',
  '가은',
];

const CURATED_USERS: Array<
  Omit<UserItem, 'id' | 'spinDurationSec' | 'ringTiltDeg'> & { fixedId?: string }
> = [
  {
    employeeNo: 'EMP-0001',
    name: '김태훈',
    rank: '임원',
    department: 'CEO',
    status: '사용 중',
    email: 'th.kim@aion-corp.co.kr',
    phone: '010-2104-8810',
    systemRole: '최고관리자',
    viewScopes: [
      makeDeptScopeId('CEO'),
      makeDeptScopeId('전략기획본부'),
      makeDeptScopeId('경영기획실'),
    ],
    permissionLevel: 7,
    projectCount: 18,
    joinedDate: '2014-03-02',
    avatarUrl: USER_AVATAR_URLS[9],
  },
  {
    employeeNo: 'EMP-0002',
    name: '박상철',
    rank: '임원',
    department: 'CTO',
    status: '사용 중',
    email: 'sc.park@aion-corp.co.kr',
    phone: '010-3321-4902',
    systemRole: '최고관리자',
    viewScopes: [
      makeDeptScopeId('CTO'),
      makeDeptScopeId('AX 연구소'),
      makeDeptScopeId('DX 연구소'),
    ],
    permissionLevel: 7,
    projectCount: 24,
    joinedDate: '2015-05-11',
    avatarUrl: USER_AVATAR_URLS[3],
  },
  {
    employeeNo: 'EMP-0003',
    name: '이정민',
    rank: '본부장',
    department: '영업3본부',
    team: '통신영업팀',
    status: '사용 중',
    email: 'jm.lee@aion-corp.co.kr',
    phone: '010-4820-1129',
    systemRole: '본부장',
    viewScopes: [makeDeptScopeId('영업3본부'), makeDeptScopeId('영업1본부')],
    permissionLevel: 6,
    projectCount: 32,
    joinedDate: '2016-08-01',
    avatarUrl: USER_AVATAR_URLS[1],
  },
  {
    employeeNo: 'EMP-0004',
    name: '최영준',
    rank: '본부장',
    department: 'ICT사업본부',
    team: '네트워크구축팀',
    status: '사용 중',
    email: 'yj.choi@aion-corp.co.kr',
    phone: '010-5591-7721',
    systemRole: '본부장',
    viewScopes: [makeDeptScopeId('ICT사업본부')],
    permissionLevel: 6,
    projectCount: 29,
    joinedDate: '2017-01-09',
    avatarUrl: USER_AVATAR_URLS[5],
  },
  {
    employeeNo: 'EMP-0005',
    name: '정성현',
    rank: '팀장',
    department: '영업3본부',
    team: '엔터프라이즈팀',
    status: '사용 중',
    email: 'sh.jung@aion-corp.co.kr',
    phone: '010-7742-3038',
    systemRole: '팀장',
    viewScopes: [
      makeTeamScopeId('영업3본부', '엔터프라이즈팀'),
      makeDeptScopeId('영업3본부'),
    ],
    permissionLevel: 4,
    projectCount: 19,
    joinedDate: '2019-06-03',
    avatarUrl: USER_AVATAR_URLS[7],
  },
  {
    employeeNo: 'EMP-0006',
    name: '김도현',
    rank: '실장',
    department: 'DX 연구소',
    team: '클라우드팀',
    status: '사용 중',
    email: 'dh.kim@aion-corp.co.kr',
    phone: '010-8114-2401',
    systemRole: '시스템운용자',
    viewScopes: [
      makeDeptScopeId('DX 연구소'),
      makeDeptScopeId('AX 연구소'),
      makeDeptScopeId('기술본부'),
    ],
    permissionLevel: 6,
    projectCount: 16,
    joinedDate: '2018-09-17',
    avatarUrl: USER_AVATAR_URLS[3],
  },
  {
    employeeNo: 'EMP-0007',
    name: '이수진',
    rank: '책임',
    department: 'AX 연구소',
    team: 'AI팀',
    status: '사용 중',
    email: 'sj.lee@aion-corp.co.kr',
    phone: '010-6320-9012',
    systemRole: '시스템운용자',
    viewScopes: [
      makeDeptScopeId('AX 연구소'),
      makeDeptScopeId('DX 연구소'),
      makeTeamScopeId('기술본부', '시스템개발팀'),
    ],
    permissionLevel: 6,
    projectCount: 12,
    joinedDate: '2020-04-06',
    avatarUrl: USER_AVATAR_URLS[0],
  },
  {
    employeeNo: 'EMP-0008',
    name: '윤서연',
    rank: '선임',
    department: '기술본부',
    team: '시스템개발팀',
    status: '사용 중',
    email: 'sy.yoon@aion-corp.co.kr',
    phone: '010-9023-4118',
    systemRole: '팀원',
    viewScopes: [makeTeamScopeId('기술본부', '시스템개발팀')],
    permissionLevel: 1,
    projectCount: 9,
    joinedDate: '2022-02-14',
    avatarUrl: USER_AVATAR_URLS[4],
  },
  {
    employeeNo: 'EMP-0009',
    name: '송하늘',
    rank: '사원',
    department: '경영기획실',
    status: '사용 중',
    email: 'hn.song@aion-corp.co.kr',
    phone: '010-3981-6642',
    systemRole: '팀원',
    viewScopes: [makeDeptScopeId('경영기획실')],
    permissionLevel: 1,
    projectCount: 5,
    joinedDate: '2024-07-01',
    avatarUrl: USER_AVATAR_URLS[2],
  },
  {
    fixedId: 'current-user',
    employeeNo: 'EMP-0010',
    name: '안현정',
    rank: '선임',
    department: 'AX 연구소',
    team: 'AI팀',
    status: '사용 중',
    email: 'hyunjung.ahn@d-seeker.io',
    phone: '010-4190-2735',
    systemRole: '팀원',
    viewScopes: [
      makeDeptScopeId('AX 연구소'),
      makeTeamScopeId('DX 연구소', 'UX개발팀'),
      makeTeamScopeId('기술본부', '시스템개발팀'),
    ],
    permissionLevel: 1,
    projectCount: 14,
    joinedDate: '2021-03-08',
    avatarUrl: USER_AVATAR_URLS[0],
  },
];

function buildInitialViewScopes(
  role: SystemRole,
  department: ProjectDepartment,
  team: string | undefined,
  seq: number
): string[] {
  const ownDeptScope = makeDeptScopeId(department);
  const ownTeamScope = team ? makeTeamScopeId(department, team) : ownDeptScope;

  if (role === '최고관리자') {
    const extras: ProjectDepartment[] = ['AX 연구소', 'DX 연구소', '전략기획본부', 'ICT사업본부'];
    const scopes = [ownDeptScope];
    for (const d of extras) {
      const id = makeDeptScopeId(d);
      if (!scopes.includes(id) && scopes.length < 3) scopes.push(id);
    }
    return scopes;
  }

  if (role === '시스템운용자') {
    const extras: ProjectDepartment[] = ['AX 연구소', 'DX 연구소', '기술본부', '경영지원실'];
    const scopes = [ownDeptScope];
    const pick = extras[seq % extras.length];
    if (pick !== department) scopes.push(makeDeptScopeId(pick));
    const pick2 = extras[(seq + 1) % extras.length];
    if (pick2 !== department && !scopes.includes(makeDeptScopeId(pick2))) {
      scopes.push(makeDeptScopeId(pick2));
    }
    return scopes;
  }

  if (role === '본부장') {
    if (seq % 3 === 0) {
      const partnerDept = USER_DEPARTMENTS[(seq * 5) % USER_DEPARTMENTS.length];
      if (partnerDept !== department) {
        return [ownDeptScope, makeDeptScopeId(partnerDept)];
      }
    }
    return [ownDeptScope];
  }

  if (role === '팀장') {
    if (team && seq % 2 === 0) {
      return [ownTeamScope, ownDeptScope];
    }
    return [ownTeamScope];
  }

  // 팀원: default to own team/department (single scope, no automatic expansion)
  return [ownTeamScope];
}

function assignInitialSystemRole(rank: UserRank, seq: number): SystemRole {
  // Decoupled initial assignment: realistic distribution across 5 roles without locking rank == role
  if (rank === '임원') {
    return seq % 3 === 0 ? '최고관리자' : '본부장';
  }
  if (rank === '본부장') {
    if (seq % 11 === 0) return '시스템운용자';
    return '본부장';
  }
  if (rank === '실장') {
    if (seq % 5 === 0) return '시스템운용자';
    if (seq % 3 === 0) return '본부장';
    return '팀장';
  }
  if (rank === '팀장') {
    if (seq % 13 === 0) return '시스템운용자';
    return '팀장';
  }
  if (rank === '책임') {
    if (seq % 29 === 0) return '시스템운용자';
    if (seq % 17 === 0) return '팀장';
    return '팀원';
  }
  return '팀원';
}

function generateUsers(): UserItem[] {
  const rng = createRng(20261209);
  const users: UserItem[] = [];

  // Exact target status totals: 1182 사용 중, 42 미사용, 24 휴면 (Total = 1248)
  const rankRemaining: Record<UserRank, number> = {
    임원: 12,
    본부장: 28,
    실장: 56,
    팀장: 112,
    책임: 208,
    선임: 356,
    사원: 476,
  };

  for (let i = 0; i < CURATED_USERS.length; i++) {
    const { fixedId, ...c } = CURATED_USERS[i];
    rankRemaining[c.rank] = Math.max(0, rankRemaining[c.rank] - 1);
    users.push({
      ...c,
      id: fixedId ?? `usr-${String(i + 1).padStart(4, '0')}`,
      permissionLevel: SYSTEM_ROLE_CONFIG_MAP[c.systemRole].documentClearanceLevel,
      spinDurationSec: Number((5.2 + (i % 5) * 0.9).toFixed(1)),
      ringTiltDeg: -22 + (i % 5) * 11,
    });
  }

  // Department weights so every department has realistic headcount
  const deptPool: ProjectDepartment[] = [
    'DX 연구소',
    'DX 연구소',
    'DX 연구소',
    'AX 연구소',
    'AX 연구소',
    'ICT사업본부',
    'ICT사업본부',
    'ICT사업본부',
    '기술본부',
    '기술본부',
    '기술본부',
    '영업1본부',
    '영업1본부',
    '영업2본부',
    '영업2본부',
    '영업3본부',
    '영업3본부',
    '영업4본부',
    '전략기획본부',
    '경영기획실',
    '경영지원실',
    'CTO',
    'CEO',
    '자문',
  ];

  let inactiveNeeded = 42;
  let dormantNeeded = 24;

  // Fill exact rank counts (total 1,248)
  for (const cfg of USER_RANKS) {
    const count = rankRemaining[cfg.rank];
    for (let j = 0; j < count; j++) {
      const seq = users.length + 1;
      const family = FAMILY_NAMES[Math.floor(rng() * FAMILY_NAMES.length)];
      const given = GIVEN_NAMES[Math.floor(rng() * GIVEN_NAMES.length)];
      const name = `${family}${given}`;

      // Guarantee CEO/CTO/자문 get executives and senior staff, others distributed naturally
      let department: ProjectDepartment;
      if (cfg.rank === '임원' && j < 4) {
        department = (['CEO', 'CTO', '전략기획본부', '자문'] as ProjectDepartment[])[
          j % 4
        ];
      } else {
        department = deptPool[Math.floor(rng() * deptPool.length)];
      }

      // Deterministic exact status allocation (1182 active / 42 inactive / 24 dormant)
      let status: UserStatus = '사용 중';
      if (cfg.tierIndex >= 3) {
        if (inactiveNeeded > 0 && seq % 27 === 0) {
          status = '미사용';
          inactiveNeeded--;
        } else if (dormantNeeded > 0 && seq % 47 === 0) {
          status = '휴면';
          dormantNeeded--;
        }
      }

      const joinYear = Math.min(
        2026,
        Math.max(2014, 2015 + cfg.tierIndex * 1 + Math.floor(rng() * 5))
      );
      const joinMonth = String(Math.floor(rng() * 12) + 1).padStart(2, '0');
      const joinDay = String(Math.floor(rng() * 27) + 1).padStart(2, '0');
      const mid = String(2000 + ((seq * 137) % 7999));
      const last = String(1000 + ((seq * 251) % 8999));

      const deptTeams = DEPT_TEAMS_MAP[department] ?? [];
      const team =
        deptTeams.length > 0
          ? deptTeams[(seq + j) % deptTeams.length]
          : undefined;
      // Rotate cleanly through all 10 diverse studio portraits with tier-aware offset so neighbors differ
      const avatarIdx = (j + cfg.tierIndex * 3) % USER_AVATAR_URLS.length;

      const systemRole = assignInitialSystemRole(cfg.rank, seq);
      const viewScopes = buildInitialViewScopes(systemRole, department, team, seq);

      users.push({
        id: `usr-${String(seq).padStart(4, '0')}`,
        employeeNo: `EMP-${String(seq).padStart(4, '0')}`,
        name,
        rank: cfg.rank,
        department,
        team,
        status,
        email: `user${seq}@aion-corp.co.kr`,
        phone: `010-${mid}-${last}`,
        systemRole,
        viewScopes,
        permissionLevel: SYSTEM_ROLE_CONFIG_MAP[systemRole].documentClearanceLevel,
        isProjectAdmin: false,
        managedProjectIds: [],
        projectCount: Math.max(1, Math.floor((8 - cfg.tierIndex) * 2.2 + rng() * 9)),
        joinedDate: `${joinYear}-${joinMonth}-${joinDay}`,
        avatarUrl: USER_AVATAR_URLS[avatarIdx],
        spinDurationSec: Number((4.8 + (seq % 7) * 0.75).toFixed(2)),
        ringTiltDeg: -26 + (seq % 9) * 6.5,
      });
    }
  }

  // Ensure exact 42 미사용 and 24 휴면 even if modulo didn't exhaust them
  for (let i = users.length - 1; i >= 0 && (inactiveNeeded > 0 || dormantNeeded > 0); i--) {
    if (users[i].status !== '사용 중') continue;
    if (inactiveNeeded > 0) {
      users[i].status = '미사용';
      inactiveNeeded--;
    } else if (dormantNeeded > 0) {
      users[i].status = '휴면';
      dormantNeeded--;
    }
  }

  return users;
}

export const INITIAL_USERS: UserItem[] = generateUsers();
