import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  FolderKanban,
  Layers,
  Lock,
  Plus,
  RotateCcw,
  Search,
  Shield,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ProjectDepartment, ProjectItem } from '../data/projects';
import {
  canInspectOrgScopeOption,
  canInspectUserViewScope,
  canManageUsersRole,
  makeDeptScopeId,
  makeTeamScopeId,
  ORG_DEPARTMENT_TREE,
  ORG_SCOPE_MAP,
  RANK_CONFIG_MAP,
  SYSTEM_ROLE_CONFIG_MAP,
  SYSTEM_ROLES,
  SYSTEM_ROLES_ASC,
  SystemRole,
  USER_AVATAR_URLS,
  USER_DEPARTMENTS,
  USER_RANKS,
  USER_STATUSES,
  UserItem,
  UserRank,
  UserStatus,
} from '../data/users';
import { SpinningUserOrb } from './SpinningUserOrb';
import { rgbAlpha } from '../styles/designSystem';
import {
  RankBadge,
  SystemRoleBadge,
  SystemRoleIcon,
} from './SystemRoleBadge';
import { DSDropdown } from './ui/DesignSystem';
import {
  ProjectAdminAssignModal,
  ViewScopeBadge,
  ViewScopeEditorModal,
} from './UserManagementModals';

function shelfColor(rgbCsv: string, opacity: number): string {
  const parts = rgbCsv
    .split(',')
    .map((s) => Number(s.trim())) as [number, number, number];
  return rgbAlpha(parts, opacity);
}

function inkStroke(opacity: number): string {
  return `rgb(var(--ds-ink-rgb) / ${opacity})`;
}

export function getUserManagedProjectIds(
  user: Pick<UserItem, 'id' | 'name' | 'department'>,
  projects: ProjectItem[]
): string[] {
  return projects
    .filter((p) =>
      (p.projectAdmins ?? []).some(
        (m) =>
          m.id === user.id ||
          (m.name === user.name && m.department === user.department)
      )
    )
    .map((p) => p.id);
}

interface UserHierarchyModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: UserItem[];
  projects: ProjectItem[];
  currentSystemRole: SystemRole;
  currentUserId: string;
  currentUserDepartment: ProjectDepartment;
  currentUserTeam?: string;
  onAddUser: (user: UserItem) => void;
  onUpdateUser: (
    userId: string,
    patch: Partial<Pick<UserItem, 'rank' | 'systemRole' | 'viewScopes'>>
  ) => void;
  onAssignProjectAdmin: (user: UserItem, projectIds: string[]) => void;
}

type ViewMode = 'rank' | 'department' | 'permission';
type PermissionSubMode = 'byRole' | 'byScope';

// Desktop pyramid layout: strictly 5~10 portrait orbs per tier with smooth pagination
const TIER_VISUAL_LAYOUT = [
  { widthPct: 52, maxOrbs: 5, orbSize: 42 }, // 임원
  { widthPct: 60, maxOrbs: 6, orbSize: 39 }, // 본부장
  { widthPct: 68, maxOrbs: 7, orbSize: 37 }, // 실장
  { widthPct: 76, maxOrbs: 8, orbSize: 35 }, // 팀장
  { widthPct: 84, maxOrbs: 8, orbSize: 34 }, // 책임
  { widthPct: 92, maxOrbs: 9, orbSize: 33 }, // 선임
  { widthPct: 99, maxOrbs: 10, orbSize: 32 }, // 사원
];

const ORB_SCATTER_OFFSETS = [
  { x: -110, y: -48 },
  { x: 108, y: -52 },
  { x: -132, y: 28 },
  { x: 128, y: 34 },
  { x: -68, y: -74 },
  { x: 76, y: 66 },
  { x: -145, y: -12 },
  { x: 148, y: -16 },
  { x: 14, y: -82 },
  { x: -20, y: 78 },
];


// Precomputed 72 radial tick-mark segments for the circular holographic HUD reticle
const HOLO_HUD_TICKS = Array.from({ length: 72 }, (_, idx) => {
  const angleRad = (idx * 5 * Math.PI) / 180;
  const isMajor = idx % 6 === 0;
  const rInner = isMajor ? 168 : 173;
  const rOuter = isMajor ? 182 : 178;
  const cos = Math.cos(angleRad);
  const sin = Math.sin(angleRad);
  return {
    x1: Number((220 + cos * rInner).toFixed(2)),
    y1: Number((220 + sin * rInner).toFixed(2)),
    x2: Number((220 + cos * rOuter).toFixed(2)),
    y2: Number((220 + sin * rOuter).toFixed(2)),
    isMajor,
  };
});

export const UserHierarchyModal: React.FC<UserHierarchyModalProps> = ({
  isOpen,
  onClose,
  users,
  projects,
  currentSystemRole,
  currentUserId,
  currentUserDepartment,
  currentUserTeam,
  onAddUser,
  onUpdateUser,
  onAssignProjectAdmin,
}) => {
  const canManageUsers = canManageUsersRole(currentSystemRole);

  const [viewMode, setViewMode] = useState<ViewMode>('rank');
  const [appliedViewMode, setAppliedViewMode] = useState<ViewMode>('rank');
  const [permissionSubMode, setPermissionSubMode] =
    useState<PermissionSubMode>('byRole');
  const [selectedRoleBucket, setSelectedRoleBucket] =
    useState<SystemRole>(currentSystemRole);
  const [selectedScopeBucket, setSelectedScopeBucket] = useState<string>(
    makeDeptScopeId(currentUserDepartment)
  );
  const [permissionListLimit, setPermissionListLimit] = useState<number>(60);

  // Filter controls
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<
    '전체' | ProjectDepartment
  >('전체');
  const [rankFilter, setRankFilter] = useState<'전체' | UserRank>('전체');
  const [roleFilter, setRoleFilter] = useState<'전체' | SystemRole>('전체');
  const [statusFilter, setStatusFilter] = useState<'전체' | UserStatus>(
    '사용 중'
  );

  // Committed filters applied at scatter peak
  const [appliedDept, setAppliedDept] = useState<'전체' | ProjectDepartment>(
    '전체'
  );
  const [appliedRank, setAppliedRank] = useState<'전체' | UserRank>('전체');
  const [appliedRole, setAppliedRole] = useState<'전체' | SystemRole>('전체');
  const [appliedStatus, setAppliedStatus] = useState<'전체' | UserStatus>(
    '사용 중'
  );

  // Per-rank tier pagination (1-indexed) so each tier displays 5~10 orbs with prev/next paging
  const [tierPages, setTierPages] = useState<Partial<Record<UserRank, number>>>(
    {}
  );

  // Scatter & Reassemble choreography state
  const [scatterPhase, setScatterPhase] = useState<
    'idle' | 'scatter' | 'reassemble'
  >('idle');
  const [scatterSeed, setScatterSeed] = useState(0);

  // Hovered & pinned user inspector (default to currently logged-in user)
  const [hoveredUserId, setHoveredUserId] = useState<string | null>(null);
  const [pinnedUserId, setPinnedUserId] = useState<string | null>(
    currentUserId
  );
  // Mobile (< 768px) user detail bottom sheet — opens only when user taps a member
  const [mobileDetailSheetOpen, setMobileDetailSheetOpen] =
    useState<boolean>(false);

  const handleSelectMember = (userId: string) => {
    setPinnedUserId(userId);
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setMobileDetailSheetOpen(true);
    }
  };

  // Selected department & optional sub-team in Department Organization Tree View
  const [projectedDept, setProjectedDept] =
    useState<ProjectDepartment>(currentUserDepartment);
  const [projectedTeam, setProjectedTeam] = useState<string | null>(null);
  const [expandedDepts, setExpandedDepts] = useState<Record<string, boolean>>({
    [currentUserDepartment]: true,
    'AX 연구소': true,
    기술본부: true,
  });

  // Inline "+ 사용자 등록" modal state (rank and systemRole strictly decoupled)
  const [isAddingUser, setIsAddingUser] = useState(false);
  const [formName, setFormName] = useState('');
  const [formRank, setFormRank] = useState<UserRank>('선임');
  const [formRole, setFormRole] = useState<SystemRole>('팀원');
  const [formDept, setFormDept] = useState<ProjectDepartment>('DX 연구소');
  const [formStatus, setFormStatus] = useState<UserStatus>('사용 중');
  const [formEmail, setFormEmail] = useState('');
  const [formPhone, setFormPhone] = useState('');

  // Admin-only sub-modals (ViewScope Editor & 2-step Project Admin Assignment)
  const [editingScopeUserId, setEditingScopeUserId] = useState<string | null>(
    null
  );
  const [assigningProjectAdminUserId, setAssigningProjectAdminUserId] =
    useState<string | null>(null);

  const scatterTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);

  // Track viewport width so pyramid tiers scale cleanly on mobile/tablet/desktop
  const [viewportW, setViewportW] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const responsiveTierLayout = useMemo(() => {
    if (viewportW < 640) {
      return [
        { widthPct: 58, maxOrbs: 4, orbSize: 26 }, // 임원
        { widthPct: 65, maxOrbs: 4, orbSize: 25 }, // 본부장
        { widthPct: 72, maxOrbs: 5, orbSize: 24 }, // 실장
        { widthPct: 79, maxOrbs: 5, orbSize: 23 }, // 팀장
        { widthPct: 86, maxOrbs: 5, orbSize: 22 }, // 책임
        { widthPct: 93, maxOrbs: 6, orbSize: 21 }, // 선임
        { widthPct: 100, maxOrbs: 6, orbSize: 20 }, // 사원
      ];
    }
    if (viewportW < 1024) {
      return [
        { widthPct: 52, maxOrbs: 5, orbSize: 33 }, // 임원
        { widthPct: 60, maxOrbs: 5, orbSize: 31 }, // 본부장
        { widthPct: 68, maxOrbs: 6, orbSize: 29 }, // 실장
        { widthPct: 76, maxOrbs: 6, orbSize: 28 }, // 팀장
        { widthPct: 84, maxOrbs: 7, orbSize: 27 }, // 책임
        { widthPct: 92, maxOrbs: 7, orbSize: 26 }, // 선임
        { widthPct: 100, maxOrbs: 8, orbSize: 25 }, // 사원
      ];
    }
    return TIER_VISUAL_LAYOUT;
  }, [viewportW]);

  const clearTimers = () => {
    if (scatterTimerRef.current !== null) {
      window.clearTimeout(scatterTimerRef.current);
      scatterTimerRef.current = null;
    }
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  };

  useEffect(() => () => clearTimers(), []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (editingScopeUserId) setEditingScopeUserId(null);
        else if (assigningProjectAdminUserId)
          setAssigningProjectAdminUserId(null);
        else if (isAddingUser) setIsAddingUser(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isOpen,
    isAddingUser,
    editingScopeUserId,
    assigningProjectAdminUserId,
    onClose,
  ]);

  // Close admin-only modals immediately if role is downgraded to non-admin
  useEffect(() => {
    if (!canManageUsers) {
      setEditingScopeUserId(null);
      setAssigningProjectAdminUserId(null);
      setIsAddingUser(false);
    }
  }, [canManageUsers]);

  // Whenever the modal opens or logged-in user changes, focus self first across all views
  useEffect(() => {
    if (!isOpen) {
      setMobileDetailSheetOpen(false);
      return;
    }
    setMobileDetailSheetOpen(false);
    setHoveredUserId(null);
    setPinnedUserId(currentUserId);
    setProjectedDept(currentUserDepartment);
    setProjectedTeam(null);
    setExpandedDepts((prev) => ({
      ...prev,
      [currentUserDepartment]: true,
    }));
    setSelectedRoleBucket(currentSystemRole);
    setSelectedScopeBucket(makeDeptScopeId(currentUserDepartment));
  }, [isOpen, currentUserId, currentUserDepartment, currentSystemRole]);

  const triggerOrbScatter = (next: {
    mode?: ViewMode;
    dept?: '전체' | ProjectDepartment;
    rank?: '전체' | UserRank;
    role?: '전체' | SystemRole;
    status?: '전체' | UserStatus;
  }) => {
    const nextMode = next.mode ?? viewMode;
    const nextDept = next.dept ?? departmentFilter;
    const nextRank = next.rank ?? rankFilter;
    const nextRole = next.role ?? roleFilter;
    const nextStatus = next.status ?? statusFilter;

    setViewMode(nextMode);
    setDepartmentFilter(nextDept);
    setRankFilter(nextRank);
    setRoleFilter(nextRole);
    setStatusFilter(nextStatus);
    setHoveredUserId(null);
    setTierPages({});
    setPermissionListLimit(60);

    clearTimers();
    setScatterPhase('scatter');
    setScatterSeed((s) => s + 1);

    scatterTimerRef.current = window.setTimeout(() => {
      setAppliedViewMode(nextMode);
      setAppliedDept(nextDept);
      setAppliedRank(nextRank);
      setAppliedRole(nextRole);
      setAppliedStatus(nextStatus);
      if (next.mode && next.mode !== appliedViewMode) {
        setPinnedUserId(currentUserId);
        if (nextMode === 'department' && nextDept === '전체') {
          setProjectedDept(currentUserDepartment);
          setProjectedTeam(null);
          setExpandedDepts((prev) => ({
            ...prev,
            [currentUserDepartment]: true,
          }));
        }
        if (nextMode === 'permission' && nextRole === '전체') {
          setSelectedRoleBucket(currentSystemRole);
          setSelectedScopeBucket(makeDeptScopeId(currentUserDepartment));
        }
      }
      if (nextDept !== '전체') {
        setProjectedDept(nextDept);
        setProjectedTeam(null);
        setExpandedDepts((prev) => ({ ...prev, [nextDept]: true }));
      }
      if (nextRole !== '전체') {
        setSelectedRoleBucket(nextRole);
      }
      setScatterPhase('reassemble');

      settleTimerRef.current = window.setTimeout(() => {
        setScatterPhase('idle');
      }, 320);
    }, 200);
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setPinnedUserId(null);
    setProjectedTeam(null);
    setTierPages({});
    setPermissionListLimit(60);
    triggerOrbScatter({
      dept: '전체',
      rank: '전체',
      role: '전체',
      status: '사용 중',
    });
  };

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    departmentFilter !== '전체' ||
    rankFilter !== '전체' ||
    roleFilter !== '전체' ||
    statusFilter !== '사용 중';

  const hasPagedTiers = Object.values(tierPages).some((p) => (p ?? 1) > 1);

  // Global summary metrics across ALL users
  const summaryStats = useMemo(() => {
    let active = 0;
    let inactive = 0;
    let dormant = 0;
    for (const u of users) {
      if (u.status === '사용 중') active++;
      else if (u.status === '미사용') inactive++;
      else dormant++;
    }
    return { total: users.length, active, inactive, dormant };
  }, [users]);

  const matchesSearchQuery = (u: UserItem, q: string) =>
    u.name.toLowerCase().includes(q) ||
    u.employeeNo.toLowerCase().includes(q) ||
    u.department.toLowerCase().includes(q) ||
    (u.team ? u.team.toLowerCase().includes(q) : false) ||
    u.rank.toLowerCase().includes(q) ||
    u.systemRole.toLowerCase().includes(q) ||
    u.email.toLowerCase().includes(q);

  // Cross-filtered live counts for dropdowns
  const departmentCounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map: Record<string, number> = { 전체: 0 };
    for (const d of USER_DEPARTMENTS) map[d] = 0;

    for (const u of users) {
      if (rankFilter !== '전체' && u.rank !== rankFilter) continue;
      if (roleFilter !== '전체' && u.systemRole !== roleFilter) continue;
      if (statusFilter !== '전체' && u.status !== statusFilter) continue;
      if (q && !matchesSearchQuery(u, q)) continue;
      map['전체']++;
      map[u.department] = (map[u.department] ?? 0) + 1;
    }
    return map;
  }, [users, rankFilter, roleFilter, statusFilter, searchQuery]);

  const rankCounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map: Record<string, number> = { 전체: 0 };
    for (const r of USER_RANKS) map[r.rank] = 0;

    for (const u of users) {
      if (departmentFilter !== '전체' && u.department !== departmentFilter)
        continue;
      if (roleFilter !== '전체' && u.systemRole !== roleFilter) continue;
      if (statusFilter !== '전체' && u.status !== statusFilter) continue;
      if (q && !matchesSearchQuery(u, q)) continue;
      map['전체']++;
      map[u.rank] = (map[u.rank] ?? 0) + 1;
    }
    return map;
  }, [users, departmentFilter, roleFilter, statusFilter, searchQuery]);

  const roleCounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map: Record<string, number> = { 전체: 0 };
    for (const r of SYSTEM_ROLES) map[r.role] = 0;

    for (const u of users) {
      if (departmentFilter !== '전체' && u.department !== departmentFilter)
        continue;
      if (rankFilter !== '전체' && u.rank !== rankFilter) continue;
      if (statusFilter !== '전체' && u.status !== statusFilter) continue;
      if (q && !matchesSearchQuery(u, q)) continue;
      map['전체']++;
      map[u.systemRole] = (map[u.systemRole] ?? 0) + 1;
    }
    return map;
  }, [users, departmentFilter, rankFilter, statusFilter, searchQuery]);

  const statusCounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map: Record<string, number> = { 전체: 0 };
    for (const st of USER_STATUSES) map[st] = 0;

    for (const u of users) {
      if (departmentFilter !== '전체' && u.department !== departmentFilter)
        continue;
      if (rankFilter !== '전체' && u.rank !== rankFilter) continue;
      if (roleFilter !== '전체' && u.systemRole !== roleFilter) continue;
      if (q && !matchesSearchQuery(u, q)) continue;
      map['전체']++;
      map[u.status] = (map[u.status] ?? 0) + 1;
    }
    return map;
  }, [users, departmentFilter, rankFilter, roleFilter, searchQuery]);

  // Filtered users (commits at scatter peak)
  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (appliedDept !== '전체' && u.department !== appliedDept) return false;
      if (appliedRank !== '전체' && u.rank !== appliedRank) return false;
      if (appliedRole !== '전체' && u.systemRole !== appliedRole) return false;
      if (appliedStatus !== '전체' && u.status !== appliedStatus) return false;
      if (q && !matchesSearchQuery(u, q)) return false;
      return true;
    });
  }, [
    users,
    appliedDept,
    appliedRank,
    appliedRole,
    appliedStatus,
    searchQuery,
  ]);

  // Grouped by 7 Ranks for View 1 (직급 계층도)
  const usersByRank = useMemo(() => {
    const map: Record<UserRank, UserItem[]> = {
      임원: [],
      본부장: [],
      실장: [],
      팀장: [],
      책임: [],
      선임: [],
      사원: [],
    };
    for (const u of filteredUsers) {
      map[u.rank].push(u);
    }
    return map;
  }, [filteredUsers]);

  // Grouped by 5 System Roles for View 3 (권한 계층도 - 권한별)
  const usersBySystemRole = useMemo(() => {
    const map: Record<SystemRole, UserItem[]> = {
      최고관리자: [],
      시스템운용자: [],
      본부장: [],
      팀장: [],
      팀원: [],
    };
    const q = searchQuery.trim().toLowerCase();
    for (const u of users) {
      if (appliedDept !== '전체' && u.department !== appliedDept) continue;
      if (appliedRank !== '전체' && u.rank !== appliedRank) continue;
      if (appliedStatus !== '전체' && u.status !== appliedStatus) continue;
      if (q && !matchesSearchQuery(u, q)) continue;
      map[u.systemRole].push(u);
    }
    for (const r of SYSTEM_ROLES) {
      map[r.role].sort(
        (a, b) =>
          RANK_CONFIG_MAP[a.rank].tierIndex - RANK_CONFIG_MAP[b.rank].tierIndex
      );
    }
    return map;
  }, [users, appliedDept, appliedRank, appliedStatus, searchQuery]);

  // Grouped by Viewing Scope for View 3 (권한 계층도 - 열람 범위별, 열람 권한 기준)
  const usersByViewScope = useMemo(() => {
    const map = new Map<string, UserItem[]>();
    for (const node of ORG_DEPARTMENT_TREE) {
      map.set(makeDeptScopeId(node.department), []);
      for (const team of node.teams) {
        map.set(makeTeamScopeId(node.department, team), []);
      }
    }
    for (const u of filteredUsers) {
      const canSee = canInspectUserViewScope(
        currentSystemRole,
        currentUserDepartment,
        currentUserTeam,
        currentUserId,
        u
      );
      if (!canSee) continue;
      for (const scopeId of u.viewScopes) {
        const list = map.get(scopeId);
        if (list) list.push(u);
      }
    }
    return map;
  }, [
    filteredUsers,
    currentSystemRole,
    currentUserDepartment,
    currentUserTeam,
    currentUserId,
  ]);

  // Map userId -> assigned project IDs from actual projects state
  const managedProjectsByUserId = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const u of users) {
      const ids = getUserManagedProjectIds(u, projects);
      if (ids.length > 0) map.set(u.id, ids);
    }
    return map;
  }, [users, projects]);

  const projectById = useMemo(
    () => new Map(projects.map((p) => [p.id, p])),
    [projects]
  );

  const [managedTooltipOpen, setManagedTooltipOpen] = useState(false);

  // Full 14-department + sub-team tree overview (always keeps complete org hierarchy visible in View 2)
  const departmentTreeOverview = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const deptMap = new Map<ProjectDepartment, UserItem[]>();
    for (const node of ORG_DEPARTMENT_TREE) deptMap.set(node.department, []);

    for (const u of users) {
      if (appliedRank !== '전체' && u.rank !== appliedRank) continue;
      if (appliedRole !== '전체' && u.systemRole !== appliedRole) continue;
      if (appliedStatus !== '전체' && u.status !== appliedStatus) continue;
      if (q && !matchesSearchQuery(u, q)) continue;
      const list = deptMap.get(u.department);
      if (list) list.push(u);
    }

    return ORG_DEPARTMENT_TREE.map((node) => {
      const members = (deptMap.get(node.department) ?? []).sort(
        (a, b) =>
          RANK_CONFIG_MAP[a.rank].tierIndex - RANK_CONFIG_MAP[b.rank].tierIndex
      );
      const teams = node.teams.map((teamName) => ({
        name: teamName,
        members: members.filter((m) => m.team === teamName),
      }));
      return {
        department: node.department,
        members,
        teams,
      };
    });
  }, [users, appliedRank, appliedRole, appliedStatus, searchQuery]);

  const expandableDeptNames = useMemo(
    () =>
      ORG_DEPARTMENT_TREE.filter((n) => n.teams.length > 0).map(
        (n) => n.department
      ),
    []
  );

  const areAllDeptsExpanded = useMemo(
    () => expandableDeptNames.every((d) => Boolean(expandedDepts[d])),
    [expandableDeptNames, expandedDepts]
  );

  const toggleExpandAllDepts = () => {
    const nextState = !areAllDeptsExpanded;
    const map: Record<string, boolean> = {};
    for (const d of expandableDeptNames) map[d] = nextState;
    setExpandedDepts(map);
  };

  const toggleDeptExpanded = (dept: ProjectDepartment) => {
    setExpandedDepts((prev) => ({ ...prev, [dept]: !prev[dept] }));
  };

  const projectedMembers = useMemo(() => {
    const found = departmentTreeOverview.find(
      (d) => d.department === projectedDept
    );
    if (!found) return [];
    if (projectedTeam) {
      const teamFound = found.teams.find((t) => t.name === projectedTeam);
      return teamFound ? teamFound.members : [];
    }
    return found.members;
  }, [departmentTreeOverview, projectedDept, projectedTeam]);

  const handleSelectTreeDepartment = (
    dept: ProjectDepartment,
    hasTeams: boolean
  ) => {
    setProjectedDept(dept);
    setProjectedTeam(null);
    setHoveredUserId(null);
    if (hasTeams) {
      setExpandedDepts((prev) => ({ ...prev, [dept]: true }));
    }
  };

  const handleSelectTreeTeam = (dept: ProjectDepartment, team: string) => {
    setProjectedDept(dept);
    setProjectedTeam(team);
    setHoveredUserId(null);
    setExpandedDepts((prev) => ({ ...prev, [dept]: true }));
  };

  const stepTierPage = (rank: UserRank, delta: number, totalPages: number) => {
    setTierPages((prev) => {
      const curr = Math.min(prev[rank] ?? 1, totalPages);
      const next = Math.max(1, Math.min(totalPages, curr + delta));
      return { ...prev, [rank]: next };
    });
  };

  const activePermissionMembers = useMemo(() => {
    if (permissionSubMode === 'byRole') {
      return usersBySystemRole[selectedRoleBucket] ?? [];
    }
    if (
      !canInspectOrgScopeOption(
        currentSystemRole,
        currentUserDepartment,
        currentUserTeam,
        selectedScopeBucket
      )
    ) {
      return [];
    }
    return usersByViewScope.get(selectedScopeBucket) ?? [];
  }, [
    permissionSubMode,
    usersBySystemRole,
    selectedRoleBucket,
    usersByViewScope,
    selectedScopeBucket,
    currentSystemRole,
    currentUserDepartment,
    currentUserTeam,
  ]);

  const activeNavigationPool: UserItem[] = useMemo(() => {
    if (appliedViewMode === 'department') {
      return projectedMembers;
    }
    if (appliedViewMode === 'permission') {
      return activePermissionMembers;
    }
    return filteredUsers;
  }, [
    appliedViewMode,
    projectedMembers,
    activePermissionMembers,
    filteredUsers,
  ]);

  const inspectedUser: UserItem | null = useMemo(() => {
    if (hoveredUserId) {
      const found = activeNavigationPool.find((u) => u.id === hoveredUserId);
      if (found) return found;
    }
    if (pinnedUserId) {
      const found = activeNavigationPool.find((u) => u.id === pinnedUserId);
      if (found) return found;
    }
    const selfInPool = activeNavigationPool.find((u) => u.id === currentUserId);
    if (selfInPool) return selfInPool;
    return activeNavigationPool[0] ?? filteredUsers[0] ?? users[0] ?? null;
  }, [
    hoveredUserId,
    pinnedUserId,
    currentUserId,
    activeNavigationPool,
    filteredUsers,
    users,
  ]);

  const inspectedUserIndex = useMemo(() => {
    if (!inspectedUser) return -1;
    return activeNavigationPool.findIndex((u) => u.id === inspectedUser.id);
  }, [inspectedUser, activeNavigationPool]);

  const stepInspectedUser = (delta: number) => {
    if (activeNavigationPool.length <= 1 || inspectedUserIndex < 0) return;
    const nextIdx =
      (inspectedUserIndex + delta + activeNavigationPool.length) %
      activeNavigationPool.length;
    setHoveredUserId(null);
    setPinnedUserId(activeNavigationPool[nextIdx].id);
  };

  const editingScopeUser = useMemo(
    () =>
      editingScopeUserId
        ? users.find((u) => u.id === editingScopeUserId) ?? null
        : null,
    [editingScopeUserId, users]
  );

  const assigningProjectAdminUser = useMemo(
    () =>
      assigningProjectAdminUserId
        ? users.find((u) => u.id === assigningProjectAdminUserId) ?? null
        : null,
    [assigningProjectAdminUserId, users]
  );

  const handleSubmitNewUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canManageUsers) return;
    const cleaned = formName.trim();
    if (!cleaned) return;
    const seq = users.length + 1;
    const today = new Date();
    const joinedDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(today.getDate()).padStart(2, '0')}`;

    const deptTreeMatch = ORG_DEPARTMENT_TREE.find(
      (n) => n.department === formDept
    );
    const defaultTeam = deptTreeMatch?.teams[0];
    const defaultScopeId = defaultTeam
      ? makeTeamScopeId(formDept, defaultTeam)
      : makeDeptScopeId(formDept);

    const created: UserItem = {
      id: `usr-custom-${Date.now()}`,
      employeeNo: `EMP-${String(seq).padStart(4, '0')}`,
      name: cleaned,
      rank: formRank,
      department: formDept,
      team: defaultTeam,
      status: formStatus,
      email: formEmail.trim() || `member${seq}@aion-corp.co.kr`,
      phone: formPhone.trim() || '010-5000-0100',
      systemRole: formRole,
      viewScopes: [defaultScopeId],
      permissionLevel:
        SYSTEM_ROLE_CONFIG_MAP[formRole].documentClearanceLevel,
      isProjectAdmin: false,
      managedProjectIds: [],
      projectCount: 0,
      joinedDate,
      avatarUrl: USER_AVATAR_URLS[seq % USER_AVATAR_URLS.length],
      spinDurationSec: 5.8,
      ringTiltDeg: -16,
    };

    onAddUser(created);
    setIsAddingUser(false);
    setFormName('');
    setFormRole('팀원');
    setFormEmail('');
    setFormPhone('');
    setPinnedUserId(created.id);
    setSearchQuery('');
    triggerOrbScatter({
      dept: '전체',
      rank: '전체',
      role: '전체',
      status:
        statusFilter === '전체' || statusFilter === formStatus
          ? statusFilter
          : '전체',
    });
  };

  const renderInspectorStrip = (
    variant: 'full' | 'pane',
    isMobileSheet = false
  ) => {
    if (!inspectedUser) return null;
    const roleCfg = SYSTEM_ROLE_CONFIG_MAP[inspectedUser.systemRole];
    const canInspectScope = canInspectUserViewScope(
      currentSystemRole,
      currentUserDepartment,
      currentUserTeam,
      currentUserId,
      inspectedUser
    );
    const managedIds = managedProjectsByUserId.get(inspectedUser.id) ?? [];
    const managedProjects = managedIds
      .map((id) => projectById.get(id))
      .filter((p): p is ProjectItem => Boolean(p));
    const managedCount = managedProjects.length;
    const primaryManagedProject = managedProjects[0] ?? null;
    const extraManagedCount = Math.max(0, managedCount - 1);
    const isFull = variant === 'full';

    return (
      <motion.section
        key={inspectedUser.id}
        initial={{ opacity: 0.72, y: 3 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        className={`${
          isMobileSheet
            ? 'flex flex-col gap-3 px-4 py-3 text-ds-ink'
            : 'hidden md:flex ds-surface-card rounded-2xl px-4 sm:px-5 py-3 text-ds-ink shrink-0 flex-col gap-3'
        }`}
      >
        {/* Row 1: Identity (left) + Managed Project Badge & Prev/Next (right) */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
          {/* Identity block */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className="shrink-0 overflow-visible pt-0.5">
              <SpinningUserOrb
                rank={inspectedUser.rank}
                roleCrest={inspectedUser.systemRole}
                size={44}
                spinDurationSec={inspectedUser.spinDurationSec}
                ringTiltDeg={inspectedUser.ringTiltDeg}
                avatarUrl={inspectedUser.avatarUrl}
                userName={inspectedUser.name}
                isHighlighted
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h2 className="font-display text-sm sm:text-base font-bold text-ds-ink truncate">
                  {inspectedUser.name}
                </h2>
                <RankBadge rank={inspectedUser.rank} size="xs" />
              </div>
              <div className="text-[11px] text-ds-ink/55 truncate mt-0.5 leading-snug">
                {inspectedUser.team
                  ? `${inspectedUser.department} · ${inspectedUser.team}`
                  : `${inspectedUser.department} · ${inspectedUser.status}`}
              </div>
              <div className="text-[10px] font-mono text-ds-ink/45 tabular-nums truncate leading-snug">
                {inspectedUser.employeeNo} · {inspectedUser.status}
              </div>
            </div>
          </div>

          {/* Right actions: Managed Project + Prev/Next */}
          <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
            <div
              className="relative inline-flex shrink-0"
              onMouseEnter={() => managedCount > 0 && setManagedTooltipOpen(true)}
              onMouseLeave={() => setManagedTooltipOpen(false)}
              onFocus={() => managedCount > 0 && setManagedTooltipOpen(true)}
              onBlur={() => setManagedTooltipOpen(false)}
            >
              {canManageUsers ? (
                <button
                  type="button"
                  onClick={() => {
                    setManagedTooltipOpen(false);
                    setAssigningProjectAdminUserId(inspectedUser.id);
                  }}
                  aria-label={
                    managedCount > 0
                      ? `담당 프로젝트 ${managedCount}건 관리 (${managedProjects.map((p) => p.name).join(', ')})`
                      : '프로젝트 관리자 지정'
                  }
                  className={`h-8 px-2.5 rounded-xl text-[11px] font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer border ${
                    managedCount > 0
                      ? 'bg-ds-accent/18 border-ds-accent/55 text-ds-ink shadow-sm hover:bg-ds-accent/26'
                      : 'bg-ds-ink/[0.06] hover:bg-ds-ink/14 border-ds-ink/16 text-ds-ink/80 hover:text-ds-ink'
                  }`}
                >
                  <ShieldCheck
                    className={`w-3.5 h-3.5 shrink-0 ${
                      managedCount > 0 ? 'ds-accent-icon' : 'text-ds-ink/50'
                    }`}
                  />
                  {primaryManagedProject ? (
                    <>
                      <span className="max-w-[140px] sm:max-w-[170px] truncate">
                        {primaryManagedProject.name}
                      </span>
                      {extraManagedCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-md bg-ds-accent/22 border border-ds-accent/35 text-[10px] font-bold ds-accent-text tabular-nums leading-none shrink-0">
                          +{extraManagedCount}
                        </span>
                      )}
                    </>
                  ) : (
                    <span>프로젝트 관리자 지정</span>
                  )}
                </button>
              ) : (
                <span
                  tabIndex={managedCount > 0 ? 0 : undefined}
                  aria-label={
                    managedCount > 0
                      ? `담당 프로젝트 ${managedCount}건: ${managedProjects.map((p) => p.name).join(', ')}`
                      : '프로젝트 관리자 미지정'
                  }
                  title={
                    managedCount === 0
                      ? '프로젝트 관리자 지정은 시스템운용자 또는 최고관리자 권한이 필요합니다.'
                      : undefined
                  }
                  className={`h-8 px-2.5 rounded-xl text-[11px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap border ${
                    managedCount > 0
                      ? 'bg-ds-accent/12 border-ds-accent/35 text-ds-ink/90 cursor-default'
                      : 'bg-ds-ink/[0.04] border-ds-ink/10 text-ds-ink/50'
                  }`}
                >
                  {managedCount > 0 ? (
                    <ShieldCheck className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                  ) : (
                    <Lock className="w-3 h-3 text-ds-ink/40 shrink-0" />
                  )}
                  {primaryManagedProject ? (
                    <>
                      <span className="max-w-[140px] sm:max-w-[170px] truncate">
                        {primaryManagedProject.name}
                      </span>
                      {extraManagedCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-md bg-ds-accent/18 border border-ds-accent/30 text-[10px] font-bold ds-accent-text tabular-nums leading-none shrink-0">
                          +{extraManagedCount}
                        </span>
                      )}
                    </>
                  ) : (
                    <span>프로젝트 관리자 미지정</span>
                  )}
                </span>
              )}

              {managedTooltipOpen && managedCount > 0 && (
                <div
                  role="tooltip"
                  className="absolute bottom-full right-0 mb-2 z-[120] min-w-[230px] max-w-[300px] rounded-xl ds-modal-shell border border-ds-ink/18 shadow-2xl p-2.5 text-left text-ds-ink pointer-events-none"
                >
                  <div className="text-[10px] font-semibold text-ds-ink/55 mb-1.5 pb-1 border-b border-ds-ink/10 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-1">
                      <ShieldCheck className="w-3 h-3 ds-accent-icon shrink-0" />
                      담당 프로젝트 관리자
                    </span>
                    <span className="tabular-nums">{managedCount}건</span>
                  </div>
                  <ul className="flex flex-col gap-1.5 max-h-[168px] overflow-y-auto mr-scroll">
                    {managedProjects.map((project) => (
                      <li
                        key={project.id}
                        className="flex items-start gap-1.5 text-[11px] leading-snug"
                      >
                        <FolderKanban className="w-3 h-3 text-ds-ink/45 shrink-0 mt-0.5" />
                        <div className="min-w-0 flex-1">
                          <div className="font-medium text-ds-ink/90 truncate">
                            {project.name}
                          </div>
                          <div className="text-[10px] font-mono text-ds-ink/45 tabular-nums truncate">
                            {project.code}
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {canManageUsers && (
                    <div className="mt-2 pt-1.5 border-t border-ds-ink/10 text-[10px] text-ds-ink/45">
                      클릭하여 프로젝트 관리자 지정·해제
                    </div>
                  )}
                </div>
              )}
            </div>

            {activeNavigationPool.length > 1 && inspectedUserIndex >= 0 && (
              <div className="flex items-center gap-1 shrink-0 border-l border-ds-ink/10 pl-2">
                <button
                  type="button"
                  onClick={() => stepInspectedUser(-1)}
                  aria-label="이전 구성원"
                  className="w-7 h-7 rounded-full ds-btn-ghost flex items-center justify-center cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => stepInspectedUser(1)}
                  aria-label="다음 구성원"
                  className="w-7 h-7 rounded-full ds-btn-ghost flex items-center justify-center cursor-pointer"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Metadata (Rank, System Role, Viewing Scope, Email) — flex-wrap prevents any overlap */}
        <dl className="flex flex-wrap items-start gap-x-6 gap-y-2.5 text-[11px] pt-2.5 border-t border-ds-ink/10 min-w-0">
          {/* HR Rank (인사 정보, independent of systemRole) */}
          <div className="shrink-0">
            <dt className="text-[11px] font-medium text-ds-ink/50 mb-1.5 leading-none">
              직급 (인사)
            </dt>
            <dd className="min-h-[34px] flex items-center">
              {canManageUsers ? (
                <DSDropdown
                  size="sm"
                  ariaLabel={`${inspectedUser.name} 직급 변경`}
                  value={inspectedUser.rank}
                  onChange={(val) =>
                    onUpdateUser(inspectedUser.id, { rank: val as UserRank })
                  }
                  options={USER_RANKS.map((r) => ({
                    value: r.rank,
                    label: r.rank,
                  }))}
                  className="w-[96px]"
                />
              ) : (
                <RankBadge rank={inspectedUser.rank} size="xs" />
              )}
            </dd>
          </div>

          {/* Decoupled System Permission (5 Roles — Icon + Neutral Glass) */}
          <div className="shrink-0">
            <dt className="text-[11px] font-medium text-ds-ink/50 mb-1.5 leading-none">
              권한
            </dt>
            <dd className="min-h-[34px] flex items-center">
              {canManageUsers ? (
                <div className="flex items-center gap-1.5">
                  {inspectedUser.systemRole !== '팀원' && (
                    <span
                      className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-ds-ink/[0.07] border border-ds-ink/15 shrink-0"
                      title={inspectedUser.systemRole}
                    >
                      <SystemRoleIcon
                        role={inspectedUser.systemRole}
                        className="w-3.5 h-3.5 text-ds-ink/75"
                      />
                    </span>
                  )}
                  <DSDropdown
                    size="sm"
                    ariaLabel={`${inspectedUser.name} 시스템 권한 변경`}
                    value={inspectedUser.systemRole}
                    onChange={(val) =>
                      onUpdateUser(inspectedUser.id, {
                        systemRole: val as SystemRole,
                      })
                    }
                    options={SYSTEM_ROLES_ASC.map((r) => ({
                      value: r.role,
                      label: r.role,
                    }))}
                    className="w-[124px] shrink-0"
                  />
                </div>
              ) : (
                <SystemRoleBadge role={inspectedUser.systemRole} size="xs" />
              )}
            </dd>
          </div>

          {/* Document Viewing Scope (Primary Org +N tooltip + Admin Pencil) */}
          <div className="min-w-[140px] flex-1">
            <dt className="text-[11px] font-medium text-ds-ink/50 mb-1.5 leading-none">
              열람 범위
            </dt>
            <dd className="min-h-[34px] flex items-center min-w-0">
              <ViewScopeBadge
                scopeIds={inspectedUser.viewScopes}
                canInspect={canInspectScope}
                canEdit={canManageUsers}
                onEdit={() => setEditingScopeUserId(inspectedUser.id)}
              />
            </dd>
          </div>

          {/* Email / Contact */}
          {isFull && (
            <div className="min-w-[160px] max-w-[260px]">
              <dt className="text-[11px] font-medium text-ds-ink/50 mb-1.5 leading-none">
                이메일
              </dt>
              <dd
                className="min-h-[34px] flex items-center text-ds-ink/85 min-w-0"
                title={inspectedUser.email}
              >
                <span className="truncate">{inspectedUser.email}</span>
              </dd>
            </div>
          )}
        </dl>
      </motion.section>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          data-ui-chrome
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[55] w-screen h-[100dvh] flex flex-col overflow-hidden pointer-events-auto text-ds-ink ds-modal-shell"
        >
          {/* ==================== FULL-WIDTH TOP BAR (MATCHES DOC AUTOGEN / PARTNER / PROJECT) ==================== */}
          <header className="px-3 sm:px-10 py-2.5 sm:py-4 border-b border-ds-ink/10 flex items-center justify-between gap-2 sm:gap-4 shrink-0">
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="bg-ds-ink/[0.06] border border-ds-ink/14 p-1 rounded-xl flex items-center gap-0.5 max-w-full overflow-x-auto"
                style={{ scrollbarWidth: 'none' }}
              >
                <button
                  type="button"
                  onClick={() => {
                    if (viewMode !== 'rank') triggerOrbScatter({ mode: 'rank' });
                  }}
                  className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    viewMode === 'rank'
                      ? 'ds-btn-solid shadow-sm'
                      : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">직급</span>
                  <span className="hidden sm:inline">직급 계층도</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (viewMode !== 'department')
                      triggerOrbScatter({ mode: 'department' });
                  }}
                  className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    viewMode === 'department'
                      ? 'ds-btn-solid shadow-sm'
                      : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                  }`}
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">부서</span>
                  <span className="hidden sm:inline">부서 구성도</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (viewMode !== 'permission')
                      triggerOrbScatter({ mode: 'permission' });
                  }}
                  className={`px-2.5 sm:px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 sm:gap-1.5 whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    viewMode === 'permission'
                      ? 'ds-btn-solid shadow-sm'
                      : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                  }`}
                >
                  <Shield className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">권한</span>
                  <span className="hidden sm:inline">권한 계층도</span>
                </button>
              </div>

              <div className="hidden lg:flex items-center gap-2 text-xs text-ds-ink/50 tabular-nums whitespace-nowrap truncate">
                <span className="text-ds-ink/85 font-medium">
                  전체 {summaryStats.total.toLocaleString()}명
                </span>
                <span aria-hidden="true" className="text-ds-ink/25">·</span>
                <span>사용 중 {summaryStats.active.toLocaleString()}명</span>
                <span aria-hidden="true" className="text-ds-ink/25">·</span>
                <span>미사용 {summaryStats.inactive.toLocaleString()}명</span>
                <span aria-hidden="true" className="text-ds-ink/25">·</span>
                <span>휴면 {summaryStats.dormant.toLocaleString()}명</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {canManageUsers && (
                <button
                  type="button"
                  onClick={() => setIsAddingUser(true)}
                  className="h-8 px-2.5 sm:px-3.5 rounded-xl ds-btn-accent active:scale-[0.98] text-xs font-semibold flex items-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3.5 h-3.5 shrink-0" />
                  <span className="sm:hidden">등록</span>
                  <span className="hidden sm:inline">사용자 등록</span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="사용자 구성도 닫기"
                className="h-8 w-8 sm:w-auto sm:px-3 rounded-xl bg-ds-ink/[0.07] hover:bg-ds-ink/[0.15] border border-ds-ink/14 text-xs font-medium text-ds-ink/85 hover:text-ds-ink flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">닫기</span>
              </button>
            </div>
          </header>

          {/* ==================== MAIN FULL-SCREEN WORKSPACE BODY ==================== */}
          <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Subtle Arched Luminous Horizon Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[min(92%,880px)] h-[220px] rounded-full opacity-45 ds-horizon-glow"
            />

            <div className="relative z-10 w-full max-w-[1200px] mx-auto px-3 sm:px-5 md:px-10 pt-2.5 md:pt-6 pb-2 md:pb-3 flex-1 min-h-0 flex flex-col gap-2.5 md:gap-4">
              {/* ==================== HERO SEARCH & UNIFIED FILTER DROPDOWN STRIP ==================== */}
              <div className="flex flex-col items-center gap-2 md:gap-3 shrink-0">
                <div className="hidden md:flex flex-col items-center gap-1 text-center">
                  <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ds-ink">
                    사용자 구성도
                  </h1>
                  <p className="lg:hidden text-[11px] text-ds-ink/50 tabular-nums">
                    전체 {summaryStats.total.toLocaleString()}명 · 사용 중 {summaryStats.active.toLocaleString()}명 · 미사용 {summaryStats.inactive.toLocaleString()}명
                  </p>
                </div>

                {/* Centered Pill Search Bar */}
                <div className="w-full max-w-[680px] flex items-center gap-2 p-1 md:p-1.5 pl-3.5 sm:pl-5 rounded-full ds-search-bar">
                  <Search className="w-4 h-4 ds-accent-icon opacity-80 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setTierPages({});
                      setPermissionListLimit(60);
                    }}
                    placeholder="이름, 사번, 부서, 직급, 권한, 이메일 검색"
                    aria-label="사용자 검색"
                    className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-ds-ink placeholder:text-ds-ink/45 focus:outline-none py-1 md:py-1.5"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setTierPages({});
                        setPermissionListLimit(60);
                      }}
                      aria-label="검색어 지우기"
                      className="p-1.5 text-ds-ink/45 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Unified Design System Filter Dropdowns (1-row swipeable on mobile, centered wrap on desktop) */}
                <div
                  className="w-full flex flex-nowrap md:flex-wrap items-center justify-start md:justify-center gap-1.5 md:gap-2 overflow-x-auto pb-0.5 md:pb-0"
                  style={{ scrollbarWidth: 'none' }}
                >
                  <DSDropdown
                    pill
                    size="sm"
                    ariaLabel="부서 필터"
                    value={departmentFilter}
                    onChange={(val) =>
                      triggerOrbScatter({
                        dept: val as '전체' | ProjectDepartment,
                      })
                    }
                    options={[
                      {
                        value: '전체',
                        label: `부서 · 전체 (${(departmentCounts['전체'] ?? 0).toLocaleString()})`,
                      },
                      ...USER_DEPARTMENTS.map((d) => ({
                        value: d,
                        label: `${d} (${(departmentCounts[d] ?? 0).toLocaleString()})`,
                      })),
                    ]}
                    className="min-w-[146px]"
                  />

                  <DSDropdown
                    pill
                    size="sm"
                    ariaLabel="직급 필터"
                    value={rankFilter}
                    onChange={(val) =>
                      triggerOrbScatter({
                        rank: val as '전체' | UserRank,
                      })
                    }
                    options={[
                      {
                        value: '전체',
                        label: `직급 · 전체 (${(rankCounts['전체'] ?? 0).toLocaleString()})`,
                      },
                      ...USER_RANKS.map((r) => ({
                        value: r.rank,
                        label: `${r.rank} (${(rankCounts[r.rank] ?? 0).toLocaleString()})`,
                      })),
                    ]}
                    className="min-w-[132px]"
                  />

                  <DSDropdown
                    pill
                    size="sm"
                    ariaLabel="권한 필터"
                    value={roleFilter}
                    onChange={(val) =>
                      triggerOrbScatter({
                        role: val as '전체' | SystemRole,
                      })
                    }
                    options={[
                      {
                        value: '전체',
                        label: `권한 · 전체 (${(roleCounts['전체'] ?? 0).toLocaleString()})`,
                      },
                      ...SYSTEM_ROLES_ASC.map((r) => ({
                        value: r.role,
                        label: `${r.role} (${(roleCounts[r.role] ?? 0).toLocaleString()})`,
                      })),
                    ]}
                    className="min-w-[144px]"
                  />

                  <DSDropdown
                    pill
                    size="sm"
                    ariaLabel="사용 상태 필터"
                    value={statusFilter}
                    onChange={(val) =>
                      triggerOrbScatter({
                        status: val as '전체' | UserStatus,
                      })
                    }
                    options={[
                      {
                        value: '전체',
                        label: `상태 · 전체 (${(statusCounts['전체'] ?? 0).toLocaleString()})`,
                      },
                      ...USER_STATUSES.map((st) => ({
                        value: st,
                        label: `상태 · ${st} (${(statusCounts[st] ?? 0).toLocaleString()})`,
                      })),
                    ]}
                    className="min-w-[138px]"
                  />

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="h-8 px-3 rounded-full ds-btn-ghost text-[11.5px] font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>초기화</span>
                    </button>
                  )}
                </div>
              </div>

              {/* ==================== CENTERED SYMMETRICAL MAIN STAGE ==================== */}
              <div
                data-scroll-area
                className="flex-1 min-h-0 flex flex-col gap-3 overflow-y-auto lg:overflow-hidden mr-scroll pr-0.5"
              >
                {appliedViewMode === 'rank' ? (
                  /* ==================== VIEW 1: SYMMETRICAL 7-TIER LUMINOUS PYRAMID (5~10 ORBS PER TIER) ==================== */
                  <main className="relative isolate z-10 flex-1 min-h-[360px] lg:min-h-0 flex flex-col justify-between gap-1.5 sm:gap-1 py-2 select-none">
                    {USER_RANKS.map((cfg, tierIdx) => {
                      const tierUsers = usersByRank[cfg.rank];
                      const layout = responsiveTierLayout[tierIdx];
                      const totalPages = Math.max(
                        1,
                        Math.ceil(tierUsers.length / layout.maxOrbs)
                      );
                      const currentPage = Math.min(
                        tierPages[cfg.rank] ?? 1,
                        totalPages
                      );
                      const startIdx = (currentPage - 1) * layout.maxOrbs;
                      const visibleUsers = tierUsers.slice(
                        startIdx,
                        startIdx + layout.maxOrbs
                      );
                      const isTierSelected = rankFilter === cfg.rank;
                      const isEmpty = tierUsers.length === 0;

                      return (
                        <div
                          key={cfg.rank}
                          className="relative flex items-center gap-2 sm:gap-4 flex-1 min-h-[46px] sm:min-h-[54px]"
                          style={{
                            opacity: isEmpty ? 0.28 : 1,
                            transition: 'opacity 260ms ease',
                          }}
                        >
                          {/* Left Symmetric Rank Label + Total Count */}
                          <button
                            type="button"
                            onClick={() =>
                              triggerOrbScatter({
                                rank: rankFilter === cfg.rank ? '전체' : cfg.rank,
                              })
                            }
                            className={`w-[86px] sm:w-[124px] shrink-0 px-2.5 sm:px-3.5 py-1.5 rounded-full text-[11px] sm:text-xs flex items-center justify-between gap-1.5 transition-all cursor-pointer ${
                              isTierSelected
                                ? 'ds-btn-solid font-semibold shadow-sm'
                                : 'bg-ds-ink/[0.06] hover:bg-ds-ink/[0.14] text-ds-ink border border-ds-ink/14'
                            }`}
                          >
                            <span className="flex items-center gap-1.5 min-w-0">
                              <span
                                aria-hidden="true"
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{
                                  backgroundColor: cfg.coreHex,
                                  boxShadow: `0 0 8px ${shelfColor(cfg.shelfRgb, 0.85)}`,
                                }}
                              />
                              <span className="truncate font-medium">{cfg.rank}</span>
                            </span>
                            <span
                              className={`text-[10.5px] sm:text-[11px] tabular-nums shrink-0 ${
                                isTierSelected ? 'opacity-75' : 'text-ds-ink/55'
                              }`}
                            >
                              {tierUsers.length.toLocaleString()}
                            </span>
                          </button>

                          {/* Centered Trapezoidal Luminous 7-Rank Glass Shelf + 5~10 Paginated Orbs */}
                          <div className="flex-1 min-w-0 relative h-full flex items-center justify-center">
                            {/* Glowing 3D Perspective Glass Shelf */}
                            <div
                              aria-hidden="true"
                              className="absolute bottom-0.5 sm:bottom-1 left-1/2 -translate-x-1/2 h-[22px] sm:h-[28px] pointer-events-none transition-all duration-300"
                              style={{
                                width: `${layout.widthPct}%`,
                                clipPath:
                                  'polygon(4% 0%, 96% 0%, 100% 100%, 0% 100%)',
                                background: `linear-gradient(180deg, ${shelfColor(cfg.shelfRgb, 0.08)} 0%, ${shelfColor(cfg.shelfRgb, 0.24)} 100%)`,
                                borderBottom: `1.5px solid ${shelfColor(cfg.shelfRgb, 0.78)}`,
                                boxShadow: `0 10px 24px -10px ${shelfColor(cfg.shelfRgb, 0.45)}`,
                              }}
                            />

                            {/* Paginated Row of Luminous Portrait Orbs — optically dead-center over the trapezoid shelf */}
                            <div
                              className="relative z-10 flex items-center justify-center pb-1 sm:pb-1.5"
                              style={{ width: `${layout.widthPct}%` }}
                            >
                              <div className="relative inline-flex items-center justify-center gap-2 sm:gap-3.5 md:gap-4">
                              {startIdx > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    stepTierPage(cfg.rank, -1, totalPages)
                                  }
                                  title={`${cfg.rank} 이전 ${startIdx.toLocaleString()}명 더 보기`}
                                  aria-label={`${cfg.rank} 이전 ${startIdx}명 보기`}
                                  className="group/more hidden sm:flex absolute right-full mr-1.5 top-1/2 -translate-y-1/2 items-center gap-1.5 px-1.5 py-1 rounded-full hover:bg-ds-ink/10 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                >
                                  <span className="text-[10px] sm:text-[10.5px] font-medium text-ds-ink/55 group-hover/more:text-ds-ink tabular-nums">
                                    +{startIdx.toLocaleString()}
                                  </span>
                                  <span
                                    aria-hidden="true"
                                    className="flex items-center gap-[3px]"
                                  >
                                    <span
                                      className="w-1 h-1 rounded-full"
                                      style={{
                                        backgroundColor: cfg.coreHex,
                                        opacity: 0.28,
                                      }}
                                    />
                                    <span
                                      className="w-1.5 h-1.5 rounded-full"
                                      style={{
                                        backgroundColor: cfg.coreHex,
                                        opacity: 0.55,
                                      }}
                                    />
                                    <span
                                      className="w-1.5 h-1.5 rounded-full"
                                      style={{
                                        backgroundColor: cfg.coreHex,
                                        opacity: 0.85,
                                        boxShadow: `0 0 6px ${shelfColor(cfg.shelfRgb, 0.7)}`,
                                      }}
                                    />
                                  </span>
                                </button>
                              )}

                              {visibleUsers.map((user, idx) => {
                                const isHovered = hoveredUserId === user.id;
                                const isPinned = pinnedUserId === user.id;
                                const isActive = isHovered || isPinned;
                                const vec =
                                  ORB_SCATTER_OFFSETS[
                                    (idx + tierIdx * 3 + scatterSeed) %
                                      ORB_SCATTER_OFFSETS.length
                                  ];

                                let tx = 0;
                                let ty = isActive ? -5 : 0;
                                let sc = 1;
                                let op = 1;

                                if (scatterPhase === 'scatter') {
                                  tx = vec.x;
                                  ty = vec.y;
                                  sc = 0.65;
                                  op = 0.14;
                                } else if (scatterPhase === 'reassemble') {
                                  tx = vec.x * 0.14;
                                  ty = vec.y * 0.14;
                                  sc = 0.94;
                                  op = 0.9;
                                }

                                return (
                                  <button
                                    key={user.id}
                                    type="button"
                                    onMouseEnter={() => setHoveredUserId(user.id)}
                                    onMouseLeave={() =>
                                      setHoveredUserId((curr) =>
                                        curr === user.id ? null : curr
                                      )
                                    }
                                    onClick={() => handleSelectMember(user.id)}
                                    title={`${user.name} (${user.rank} · 권한 ${user.systemRole} · ${user.department})`}
                                    aria-label={`${user.name} ${user.rank} ${user.systemRole} ${user.department} 상세 보기`}
                                    className="group relative flex flex-col items-center justify-center cursor-pointer focus:outline-none"
                                    style={{
                                      transform: `translate3d(${tx}px, ${ty}px, 0) scale(${sc})`,
                                      opacity: op,
                                      transition:
                                        scatterPhase === 'scatter'
                                          ? 'transform 200ms cubic-bezier(0.4,0,1,1), opacity 180ms ease-in'
                                          : 'transform 340ms cubic-bezier(0.22,1,0.36,1), opacity 280ms ease-out',
                                    }}
                                  >
                                    <SpinningUserOrb
                                      rank={user.rank}
                                      size={layout.orbSize}
                                      spinDurationSec={user.spinDurationSec}
                                      ringTiltDeg={user.ringTiltDeg}
                                      avatarUrl={user.avatarUrl}
                                      userName={user.name}
                                      isHighlighted={isActive}
                                      showFloorGlow
                                    />
                                    {isHovered && (
                                      <span className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full ds-modal-shell border border-ds-ink/18 text-[10.5px] font-medium text-ds-ink whitespace-nowrap shadow-lg z-40 inline-flex items-center gap-1">
                                        <span>{user.name}</span>
                                        <span className="opacity-45">·</span>
                                        <SystemRoleIcon
                                          role={user.systemRole}
                                          className="w-2.5 h-2.5 shrink-0 text-ds-ink/75"
                                        />
                                        <span>{user.systemRole}</span>
                                      </span>
                                    )}
                                  </button>
                                );
                              })}

                              {tierUsers.length - (startIdx + visibleUsers.length) > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    stepTierPage(cfg.rank, 1, totalPages)
                                  }
                                  title={`${cfg.rank} ${(tierUsers.length - (startIdx + visibleUsers.length)).toLocaleString()}명 더 보기`}
                                  aria-label={`${cfg.rank} 다음 ${(tierUsers.length - (startIdx + visibleUsers.length)).toLocaleString()}명 더 보기`}
                                  className="group/more hidden sm:flex absolute left-full ml-1.5 top-1/2 -translate-y-1/2 items-center gap-1.5 px-1.5 py-1 rounded-full hover:bg-ds-ink/10 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="flex items-center gap-[3px]"
                                  >
                                    <span
                                      className="w-1.5 h-1.5 rounded-full"
                                      style={{
                                        backgroundColor: cfg.coreHex,
                                        opacity: 0.85,
                                        boxShadow: `0 0 6px ${shelfColor(cfg.shelfRgb, 0.7)}`,
                                      }}
                                    />
                                    <span
                                      className="w-1.5 h-1.5 rounded-full"
                                      style={{
                                        backgroundColor: cfg.coreHex,
                                        opacity: 0.55,
                                      }}
                                    />
                                    <span
                                      className="w-1 h-1 rounded-full"
                                      style={{
                                        backgroundColor: cfg.coreHex,
                                        opacity: 0.28,
                                      }}
                                    />
                                  </span>
                                  <span className="text-[10px] sm:text-[10.5px] font-medium text-ds-ink/60 group-hover/more:text-ds-ink tabular-nums">
                                    +
                                    {(
                                      tierUsers.length -
                                      (startIdx + visibleUsers.length)
                                    ).toLocaleString()}
                                  </span>
                                </button>
                              )}
                              </div>
                            </div>
                          </div>

                          {/* Right Symmetric Per-Tier Pager (Prev / Page / Next) */}
                          <div className="w-[86px] sm:w-[124px] shrink-0 flex items-center justify-end gap-1">
                            {totalPages > 1 ? (
                              <>
                                <button
                                  type="button"
                                  disabled={currentPage <= 1}
                                  onClick={() =>
                                    stepTierPage(cfg.rank, -1, totalPages)
                                  }
                                  aria-label={`${cfg.rank} 이전 구슬 보기`}
                                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full ds-btn-ghost flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                >
                                  <ChevronLeft className="w-3.5 h-3.5" />
                                </button>
                                <span className="min-w-[30px] sm:min-w-[36px] text-center text-[10.5px] sm:text-[11px] font-medium text-ds-ink/65 tabular-nums">
                                  {currentPage}/{totalPages}
                                </span>
                                <button
                                  type="button"
                                  disabled={currentPage >= totalPages}
                                  onClick={() =>
                                    stepTierPage(cfg.rank, 1, totalPages)
                                  }
                                  aria-label={`${cfg.rank} 다음 구슬 보기`}
                                  className="w-6 h-6 sm:w-7 sm:h-7 rounded-full ds-btn-ghost flex items-center justify-center disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-colors"
                                >
                                  <ChevronRight className="w-3.5 h-3.5" />
                                </button>
                              </>
                            ) : tierUsers.length > 0 ? (
                              <span className="text-[10.5px] text-ds-ink/35 tabular-nums pr-1.5">
                                1/1
                              </span>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </main>
                ) : appliedViewMode === 'department' ? (
                  /* ==================== VIEW 2: 1/3 LEFT DEPARTMENT HIERARCHY TREE + 2/3 RIGHT MEMBER STAGE & DETAIL ==================== */
                  <div className="relative flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 select-none">
                    {/* LEFT 1/3 (4 COLS): VERTICAL HIERARCHICAL DEPARTMENT TREE */}
                    <aside className="lg:col-span-4 min-h-0 max-h-[240px] lg:max-h-none ds-surface-card rounded-2xl flex flex-col overflow-hidden text-ds-ink">
                      <div className="px-4 py-3 border-b border-ds-ink/10 flex items-center justify-between gap-2 shrink-0">
                        <div className="flex items-baseline gap-2 min-w-0">
                          <h2 className="font-display text-xs sm:text-sm font-semibold text-ds-ink truncate">
                            조직 계층도
                          </h2>
                          <span className="text-[11px] text-ds-ink/45 tabular-nums shrink-0">
                            {ORG_DEPARTMENT_TREE.length}개 부서
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={toggleExpandAllDepts}
                          className="text-[11px] font-medium text-ds-ink/60 hover:text-ds-ink transition-colors cursor-pointer whitespace-nowrap shrink-0"
                        >
                          {areAllDeptsExpanded ? '모두 접기' : '모두 펼치기'}
                        </button>
                      </div>

                      <nav
                        aria-label="부서 계층 트리"
                        className="flex-1 min-h-0 overflow-y-auto mr-scroll px-3 py-2.5"
                      >
                        <ul className="relative border-l border-ds-ink/16 ml-2 pl-2.5 flex flex-col gap-0.5">
                          {departmentTreeOverview.map(
                            ({ department, members, teams }) => {
                              const hasTeams = teams.length > 0;
                              const isExpanded = Boolean(expandedDepts[department]);
                              const isDeptActive =
                                projectedDept === department &&
                                projectedTeam === null;
                              const isParentOfActive =
                                projectedDept === department &&
                                projectedTeam !== null;

                              return (
                                <li key={department} className="relative">
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -left-2.5 top-[17px] w-2.5 h-px bg-ds-ink/16"
                                  />

                                  <div className="flex items-center gap-0.5">
                                    {hasTeams ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          toggleDeptExpanded(department)
                                        }
                                        aria-label={`${department} 하위 팀 ${isExpanded ? '접기' : '펼치기'}`}
                                        className="w-6 h-7 rounded-md flex items-center justify-center text-ds-ink/55 hover:text-ds-ink hover:bg-ds-ink/10 transition-colors cursor-pointer shrink-0"
                                      >
                                        {isExpanded ? (
                                          <ChevronDown className="w-3.5 h-3.5" />
                                        ) : (
                                          <ChevronRight className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                    ) : (
                                      <span
                                        aria-hidden="true"
                                        className="w-6 h-7 flex items-center justify-center shrink-0"
                                      >
                                        <span className="w-1.5 h-1.5 rounded-full bg-ds-ink/25" />
                                      </span>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSelectTreeDepartment(
                                          department,
                                          hasTeams
                                        )
                                      }
                                      className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                        isDeptActive
                                          ? 'ds-btn-solid font-semibold shadow-sm'
                                          : isParentOfActive
                                            ? 'bg-ds-ink/[0.08] text-ds-ink font-semibold'
                                            : 'text-ds-ink/85 hover:bg-ds-ink/[0.08] hover:text-ds-ink'
                                      }`}
                                    >
                                      <span className="text-xs truncate">
                                        {department}
                                      </span>
                                      <span
                                        className={`text-[11px] tabular-nums shrink-0 ${
                                          isDeptActive
                                            ? 'opacity-80'
                                            : 'text-ds-ink/45'
                                        }`}
                                      >
                                        ({members.length})
                                      </span>
                                    </button>
                                  </div>

                                  {hasTeams && isExpanded && (
                                    <ul className="relative ml-[11px] pl-3.5 mt-0.5 mb-1 border-l border-ds-ink/16 flex flex-col gap-0.5">
                                      {teams.map((team) => {
                                        const isTeamActive =
                                          projectedDept === department &&
                                          projectedTeam === team.name;

                                        return (
                                          <li
                                            key={team.name}
                                            className="relative"
                                          >
                                            <span
                                              aria-hidden="true"
                                              className="pointer-events-none absolute -left-3.5 top-[15px] w-3 h-px bg-ds-ink/16"
                                            />
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleSelectTreeTeam(
                                                  department,
                                                  team.name
                                                )
                                              }
                                              className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                                isTeamActive
                                                  ? 'ds-btn-solid font-semibold shadow-sm'
                                                  : 'text-ds-ink/75 hover:bg-ds-ink/[0.08] hover:text-ds-ink'
                                              }`}
                                            >
                                              <span className="text-[11.5px] truncate">
                                                {team.name}
                                              </span>
                                              <span
                                                className={`text-[10.5px] tabular-nums shrink-0 ${
                                                  isTeamActive
                                                    ? 'opacity-80'
                                                    : 'text-ds-ink/45'
                                                }`}
                                              >
                                                ({team.members.length})
                                              </span>
                                            </button>
                                          </li>
                                        );
                                      })}
                                    </ul>
                                  )}
                                </li>
                              );
                            }
                          )}
                        </ul>
                      </nav>
                    </aside>

                    {/* RIGHT 2/3 (8 COLS): MEMBER ORB STAGE + DIRECT BOTTOM MEMBER DETAIL BAR */}
                    <div className="lg:col-span-8 min-h-0 flex flex-col justify-between gap-3">
                      <div className="relative flex-1 min-h-[280px] lg:min-h-0 flex flex-col">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 flex items-center justify-center holo-float opacity-55 overflow-hidden rounded-2xl"
                        >
                          <div
                            className="relative flex items-center justify-center"
                            style={{
                              width: 'min(380px, 82%)',
                              aspectRatio: '1 / 1',
                              maxHeight: '100%',
                            }}
                          >
                            <svg
                              viewBox="0 0 440 440"
                              className="absolute inset-0 w-full h-full holo-wire-rotate overflow-visible"
                            >
                              <circle
                                cx="220"
                                cy="220"
                                r="204"
                                fill="none"
                                stroke={inkStroke(0.08)}
                                strokeWidth="20"
                                strokeDasharray="62 48 28 74 90 52 44 110"
                              />
                              <circle
                                cx="220"
                                cy="220"
                                r="192"
                                fill="none"
                                stroke={inkStroke(0.2)}
                                strokeWidth="10"
                                strokeDasharray="135 64 42 86 96 120"
                                strokeLinecap="butt"
                              />
                              <circle
                                cx="220"
                                cy="220"
                                r="185"
                                fill="none"
                                stroke={inkStroke(0.36)}
                                strokeWidth="1.6"
                                strokeDasharray="110 140 70 190"
                              />
                            </svg>
                            <svg
                              viewBox="0 0 440 440"
                              className="absolute inset-0 w-full h-full holo-wire-rotate-reverse overflow-visible"
                            >
                              <circle
                                cx="220"
                                cy="220"
                                r="176"
                                fill="none"
                                stroke={inkStroke(0.22)}
                                strokeWidth="1.1"
                              />
                              {HOLO_HUD_TICKS.map((t, idx) => (
                                <line
                                  key={idx}
                                  x1={t.x1}
                                  y1={t.y1}
                                  x2={t.x2}
                                  y2={t.y2}
                                  stroke={
                                    t.isMajor ? inkStroke(0.48) : inkStroke(0.2)
                                  }
                                  strokeWidth={t.isMajor ? 1.4 : 0.85}
                                />
                              ))}
                              <circle
                                cx="220"
                                cy="220"
                                r="158"
                                fill={inkStroke(0.02)}
                                stroke={inkStroke(0.24)}
                                strokeWidth="1.2"
                                strokeDasharray="5 5"
                              />
                            </svg>
                          </div>
                        </div>

                        <AnimatePresence mode="wait">
                          <motion.section
                            key={`org-${projectedDept}-${projectedTeam ?? 'all'}`}
                            initial={{ opacity: 0, y: 6 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 4 }}
                            transition={{
                              duration: 0.2,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="relative z-10 w-full h-full min-h-0 ds-surface-card rounded-2xl border border-dashed border-ds-ink/25 px-5 sm:px-6 py-4 flex flex-col gap-3 text-ds-ink shadow-xl overflow-hidden"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-ds-ink/12 shrink-0">
                              <div className="flex flex-wrap items-baseline gap-2 min-w-0">
                                {projectedTeam ? (
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <button
                                      type="button"
                                      onClick={() => setProjectedTeam(null)}
                                      className="text-xs sm:text-sm font-medium text-ds-ink/60 hover:text-ds-ink transition-colors cursor-pointer truncate"
                                    >
                                      {projectedDept}
                                    </button>
                                    <ChevronRight className="w-3.5 h-3.5 text-ds-ink/35 shrink-0" />
                                    <h2 className="font-display text-sm sm:text-base font-bold text-ds-ink truncate">
                                      {projectedTeam}
                                    </h2>
                                  </div>
                                ) : (
                                  <h2 className="font-display text-sm sm:text-base font-bold text-ds-ink">
                                    {projectedDept}
                                  </h2>
                                )}

                                <span className="text-xs font-semibold ds-accent-text tabular-nums">
                                  {projectedMembers.length.toLocaleString()}명
                                </span>

                                <span className="text-[11px] text-ds-ink/50 hidden sm:inline truncate">
                                  {USER_RANKS.map((r) => {
                                    const cnt = projectedMembers.filter(
                                      (m) => m.rank === r.rank
                                    ).length;
                                    return cnt > 0 ? `${r.rank} ${cnt}` : null;
                                  })
                                    .filter(Boolean)
                                    .join(' · ')}
                                </span>
                              </div>

                              {projectedTeam && (
                                <button
                                  type="button"
                                  onClick={() => setProjectedTeam(null)}
                                  className="px-2.5 py-1 rounded-full ds-btn-ghost text-[11px] font-medium cursor-pointer shrink-0"
                                >
                                  부서 전체 보기
                                </button>
                              )}
                            </div>

                            {projectedMembers.length > 0 ? (
                              <div className="flex-1 min-h-0 overflow-y-auto mr-scroll pr-1">
                                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2.5 py-1">
                                  {projectedMembers.map((user) => {
                                    const isActive =
                                      hoveredUserId === user.id ||
                                      pinnedUserId === user.id ||
                                      inspectedUser?.id === user.id;

                                    return (
                                      <button
                                        key={user.id}
                                        type="button"
                                        onMouseEnter={() =>
                                          setHoveredUserId(user.id)
                                        }
                                        onMouseLeave={() =>
                                          setHoveredUserId((curr) =>
                                            curr === user.id ? null : curr
                                          )
                                        }
                                        onClick={() => handleSelectMember(user.id)}
                                        className={`flex flex-col items-center gap-2 rounded-xl py-2.5 px-2 transition-colors cursor-pointer focus:outline-none ${
                                          isActive
                                            ? 'bg-ds-ink/14 border border-ds-ink/25 shadow-sm'
                                            : 'hover:bg-ds-ink/[0.07] border border-transparent'
                                        }`}
                                      >
                                        <SpinningUserOrb
                                          rank={user.rank}
                                          size={44}
                                          spinDurationSec={user.spinDurationSec}
                                          ringTiltDeg={user.ringTiltDeg}
                                          avatarUrl={user.avatarUrl}
                                          userName={user.name}
                                          isHighlighted={isActive}
                                          showFloorGlow
                                        />
                                        <div className="w-full text-center leading-tight flex flex-col items-center gap-0.5">
                                          <div className="text-xs font-medium text-ds-ink truncate max-w-full">
                                            {user.name}{' '}
                                            <span className="text-[10.5px] font-normal text-ds-ink/60">
                                              {user.rank}
                                            </span>
                                          </div>
                                          <SystemRoleBadge
                                            role={user.systemRole}
                                            size="xs"
                                          />
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ) : (
                              <div className="flex-1 py-12 flex items-center justify-center text-xs text-ds-ink/55">
                                현재 조건에 해당하는{' '}
                                {projectedTeam ?? projectedDept} 구성원이
                                없습니다.
                              </div>
                            )}
                          </motion.section>
                        </AnimatePresence>
                      </div>

                      {renderInspectorStrip('pane')}
                    </div>
                  </div>
                ) : (
                  /* ==================== VIEW 3: 권한 계층도 (권한별 / 열람 범위별 리스트) ==================== */
                  <div className="relative flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
                    {/* LEFT 1/3: Sub-mode Toggle + 5 Role Buckets OR Org Viewing-Scope Tree */}
                    <aside className="lg:col-span-4 min-h-0 max-h-[260px] lg:max-h-none ds-surface-card rounded-2xl flex flex-col overflow-hidden text-ds-ink">
                      <div className="p-3 border-b border-ds-ink/10 flex flex-col gap-2 shrink-0">
                        <div className="bg-ds-ink/[0.06] border border-ds-ink/12 p-1 rounded-xl grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setPermissionSubMode('byRole');
                              setPermissionListLimit(60);
                              setHoveredUserId(null);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              permissionSubMode === 'byRole'
                                ? 'ds-btn-solid shadow-sm'
                                : 'text-ds-ink/70 hover:text-ds-ink'
                            }`}
                          >
                            <Shield className="w-3.5 h-3.5 shrink-0" />
                            <span>권한별</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setPermissionSubMode('byScope');
                              setPermissionListLimit(60);
                              setHoveredUserId(null);
                            }}
                            className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                              permissionSubMode === 'byScope'
                                ? 'ds-btn-solid shadow-sm'
                                : 'text-ds-ink/70 hover:text-ds-ink'
                            }`}
                          >
                            <Eye className="w-3.5 h-3.5 shrink-0" />
                            <span>열람 범위별</span>
                          </button>
                        </div>

                        <p className="text-[10.5px] text-ds-ink/55 leading-snug px-0.5">
                          {permissionSubMode === 'byRole'
                            ? '직급과 분리된 5단계 시스템 권한 기준으로 구성원을 조회합니다.'
                            : '소속 부서가 아닌, 해당 조직 문서를 열람할 수 있는 사용자 기준으로 집계합니다.'}
                        </p>
                      </div>

                      {permissionSubMode === 'byRole' ? (
                        <nav
                          aria-label="시스템 권한 계층 목록"
                          className="flex-1 min-h-0 overflow-y-auto mr-scroll p-2.5 flex flex-col gap-1.5"
                        >
                          {SYSTEM_ROLES.map((cfg) => {
                            const count = usersBySystemRole[cfg.role].length;
                            const isActive = selectedRoleBucket === cfg.role;
                            return (
                              <button
                                key={cfg.role}
                                type="button"
                                onClick={() => {
                                  setSelectedRoleBucket(cfg.role);
                                  setPermissionListLimit(60);
                                  setHoveredUserId(null);
                                }}
                                className={`w-full px-3 py-2.5 rounded-xl text-left transition-all cursor-pointer border flex flex-col gap-1 ${
                                  isActive
                                    ? 'ds-btn-solid border-transparent shadow-sm'
                                    : 'bg-ds-ink/[0.03] hover:bg-ds-ink/[0.08] border-ds-ink/10 text-ds-ink'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="flex items-center gap-1.5 min-w-0">
                                    <SystemRoleIcon
                                      role={cfg.role}
                                      className={`w-3.5 h-3.5 shrink-0 ${
                                        isActive
                                          ? 'text-current'
                                          : 'text-ds-ink/70'
                                      }`}
                                    />
                                    <span className="text-xs font-semibold truncate">
                                      {cfg.role}
                                    </span>
                                  </span>
                                  <span
                                    className={`text-[11px] font-semibold tabular-nums shrink-0 ${
                                      isActive ? 'opacity-85' : 'ds-accent-text'
                                    }`}
                                  >
                                    {count.toLocaleString()}명
                                  </span>
                                </div>
                                <span
                                  className={`text-[10.5px] leading-snug truncate ${
                                    isActive ? 'opacity-80' : 'text-ds-ink/55'
                                  }`}
                                >
                                  {cfg.description}
                                </span>
                              </button>
                            );
                          })}
                        </nav>
                      ) : (
                        <nav
                          aria-label="열람 범위별 조직 트리"
                          className="flex-1 min-h-0 overflow-y-auto mr-scroll px-3 py-2.5"
                        >
                          <div className="flex items-center justify-between mb-2 px-1">
                            <span className="text-[11px] font-medium text-ds-ink/60">
                              조직별 열람 가능 인원
                            </span>
                            <button
                              type="button"
                              onClick={toggleExpandAllDepts}
                              className="text-[10.5px] text-ds-ink/55 hover:text-ds-ink cursor-pointer"
                            >
                              {areAllDeptsExpanded ? '모두 접기' : '모두 펼치기'}
                            </button>
                          </div>
                          <ul className="relative border-l border-ds-ink/16 ml-2 pl-2.5 flex flex-col gap-0.5">
                            {ORG_DEPARTMENT_TREE.map((node) => {
                              const deptId = makeDeptScopeId(node.department);
                              const hasTeams = node.teams.length > 0;
                              const isExpanded = Boolean(
                                expandedDepts[node.department]
                              );
                              const canSeeDept = canInspectOrgScopeOption(
                                currentSystemRole,
                                currentUserDepartment,
                                currentUserTeam,
                                deptId
                              );
                              const deptCount =
                                usersByViewScope.get(deptId)?.length ?? 0;
                              const isDeptActive =
                                selectedScopeBucket === deptId;

                              return (
                                <li key={node.department} className="relative">
                                  <span
                                    aria-hidden="true"
                                    className="pointer-events-none absolute -left-2.5 top-[17px] w-2.5 h-px bg-ds-ink/16"
                                  />
                                  <div className="flex items-center gap-0.5">
                                    {hasTeams ? (
                                      <button
                                        type="button"
                                        onClick={() =>
                                          toggleDeptExpanded(node.department)
                                        }
                                        aria-label={`${node.department} 하위 팀 ${isExpanded ? '접기' : '펼치기'}`}
                                        className="w-6 h-7 rounded-md flex items-center justify-center text-ds-ink/55 hover:text-ds-ink hover:bg-ds-ink/10 cursor-pointer shrink-0"
                                      >
                                        {isExpanded ? (
                                          <ChevronDown className="w-3.5 h-3.5" />
                                        ) : (
                                          <ChevronRight className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                    ) : (
                                      <span className="w-6 h-7 flex items-center justify-center shrink-0">
                                        <span className="w-1.5 h-1.5 rounded-full bg-ds-ink/25" />
                                      </span>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedScopeBucket(deptId);
                                        setPermissionListLimit(60);
                                        setHoveredUserId(null);
                                        if (hasTeams) {
                                          setExpandedDepts((prev) => ({
                                            ...prev,
                                            [node.department]: true,
                                          }));
                                        }
                                      }}
                                      className={`flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                        isDeptActive
                                          ? 'ds-btn-solid font-semibold shadow-sm'
                                          : 'text-ds-ink/85 hover:bg-ds-ink/[0.08] hover:text-ds-ink'
                                      }`}
                                    >
                                      <span className="text-xs truncate">
                                        {node.department}
                                      </span>
                                      {canSeeDept ? (
                                        <span
                                          className={`text-[11px] tabular-nums shrink-0 ${
                                            isDeptActive
                                              ? 'opacity-80'
                                              : 'text-ds-ink/50'
                                          }`}
                                        >
                                          ({deptCount})
                                        </span>
                                      ) : (
                                        <Lock className="w-3 h-3 opacity-45 shrink-0" />
                                      )}
                                    </button>
                                  </div>

                                  {hasTeams && isExpanded && (
                                    <ul className="relative ml-[11px] pl-3.5 mt-0.5 mb-1 border-l border-ds-ink/16 flex flex-col gap-0.5">
                                      {node.teams.map((team) => {
                                        const teamId = makeTeamScopeId(
                                          node.department,
                                          team
                                        );
                                        const canSeeTeam =
                                          canInspectOrgScopeOption(
                                            currentSystemRole,
                                            currentUserDepartment,
                                            currentUserTeam,
                                            teamId
                                          );
                                        const teamCount =
                                          usersByViewScope.get(teamId)?.length ??
                                          0;
                                        const isTeamActive =
                                          selectedScopeBucket === teamId;

                                        return (
                                          <li key={teamId} className="relative">
                                            <span
                                              aria-hidden="true"
                                              className="pointer-events-none absolute -left-3.5 top-[15px] w-3 h-px bg-ds-ink/16"
                                            />
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setSelectedScopeBucket(teamId);
                                                setPermissionListLimit(60);
                                                setHoveredUserId(null);
                                              }}
                                              className={`w-full px-2.5 py-1.5 rounded-lg text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                                isTeamActive
                                                  ? 'ds-btn-solid font-semibold shadow-sm'
                                                  : 'text-ds-ink/75 hover:bg-ds-ink/[0.08] hover:text-ds-ink'
                                              }`}
                                            >
                                              <span className="text-[11.5px] truncate">
                                                {team}
                                              </span>
                                              {canSeeTeam ? (
                                                <span
                                                  className={`text-[10.5px] tabular-nums shrink-0 ${
                                                    isTeamActive
                                                      ? 'opacity-80'
                                                      : 'text-ds-ink/45'
                                                  }`}
                                                >
                                                  ({teamCount})
                                                </span>
                                              ) : (
                                                <Lock className="w-3 h-3 opacity-45 shrink-0" />
                                              )}
                                            </button>
                                          </li>
                                        );
                                      })}
                                    </ul>
                                  )}
                                </li>
                              );
                            })}
                          </ul>
                        </nav>
                      )}
                    </aside>

                    {/* RIGHT 2/3: Scrollable Member List + Bottom Inspector Strip */}
                    <div className="lg:col-span-8 min-h-0 flex flex-col justify-between gap-3">
                      <section className="flex-1 min-h-[280px] lg:min-h-0 ds-surface-card rounded-2xl border border-ds-ink/14 px-4 sm:px-5 py-4 flex flex-col gap-3 overflow-hidden">
                        {/* List Header */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-ds-ink/10 shrink-0">
                          <div className="flex items-center gap-2 min-w-0">
                            {permissionSubMode === 'byRole' ? (
                              <>
                                <SystemRoleIcon
                                  role={selectedRoleBucket}
                                  className="w-4 h-4 shrink-0 text-ds-ink/75"
                                />
                                <h2 className="font-display text-sm sm:text-base font-bold text-ds-ink truncate">
                                  {selectedRoleBucket}
                                </h2>
                                <span className="text-xs font-semibold ds-accent-text tabular-nums shrink-0">
                                  {activePermissionMembers.length.toLocaleString()}명
                                </span>
                              </>
                            ) : (
                              <>
                                <Eye className="w-4 h-4 ds-accent-icon shrink-0" />
                                <h2 className="font-display text-sm sm:text-base font-bold text-ds-ink truncate">
                                  {ORG_SCOPE_MAP[selectedScopeBucket]?.label ??
                                    selectedScopeBucket}
                                </h2>
                                <span className="text-xs font-semibold ds-accent-text tabular-nums shrink-0">
                                  열람 가능{' '}
                                  {activePermissionMembers.length.toLocaleString()}명
                                </span>
                              </>
                            )}
                          </div>
                          <span className="text-[11px] text-ds-ink/50">
                            항목을 클릭하면 하단 상세 패널에서 확인·편집할 수 있습니다
                          </span>
                        </div>

                        {/* List Content */}
                        {permissionSubMode === 'byScope' &&
                        !canInspectOrgScopeOption(
                          currentSystemRole,
                          currentUserDepartment,
                          currentUserTeam,
                          selectedScopeBucket
                        ) ? (
                          <div className="flex-1 flex flex-col items-center justify-center gap-2 py-10 text-center px-4">
                            <Lock className="w-6 h-6 text-ds-ink/35" />
                            <p className="text-xs font-semibold text-ds-ink/75">
                              현재 권한({currentSystemRole})으로는 해당 조직의 열람 범위 현황을 조회할 수 없습니다.
                            </p>
                            <p className="text-[11px] text-ds-ink/50">
                              소속 조직의 범위만 조회 가능하며, 전체 조직 조회는 시스템운용자 이상 권한이 필요합니다.
                            </p>
                          </div>
                        ) : activePermissionMembers.length === 0 ? (
                          <div className="flex-1 flex items-center justify-center py-10 text-xs text-ds-ink/50">
                            현재 필터 조건에 해당하는 구성원이 없습니다.
                          </div>
                        ) : (
                          <div className="flex-1 min-h-0 overflow-y-auto mr-scroll pr-1">
                            <div className="flex flex-col gap-1.5">
                              {activePermissionMembers
                                .slice(0, permissionListLimit)
                                .map((user) => {
                                  const isSelected =
                                    inspectedUser?.id === user.id;
                                  const uManagedCount =
                                    managedProjectsByUserId.get(user.id)
                                      ?.length ?? 0;
                                  const canSeeRowScope =
                                    canInspectUserViewScope(
                                      currentSystemRole,
                                      currentUserDepartment,
                                      currentUserTeam,
                                      currentUserId,
                                      user
                                    );

                                  return (
                                    <div
                                      key={user.id}
                                      role="button"
                                      tabIndex={0}
                                      onClick={() => handleSelectMember(user.id)}
                                      onKeyDown={(e) => {
                                        if (
                                          e.key === 'Enter' ||
                                          e.key === ' '
                                        ) {
                                          e.preventDefault();
                                          setPinnedUserId(user.id);
                                        }
                                      }}
                                      className={`w-full rounded-xl px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2.5 transition-colors cursor-pointer border ${
                                        isSelected
                                          ? 'bg-ds-ink/12 border-ds-ink/25 shadow-xs'
                                          : 'bg-ds-ink/[0.025] hover:bg-ds-ink/[0.07] border-transparent'
                                      }`}
                                    >
                                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                        <div className="shrink-0 overflow-visible pt-1">
                                          <SpinningUserOrb
                                            rank={user.rank}
                                            roleCrest={user.systemRole}
                                            size={32}
                                            spinDurationSec={user.spinDurationSec}
                                            ringTiltDeg={user.ringTiltDeg}
                                            avatarUrl={user.avatarUrl}
                                            userName={user.name}
                                            isHighlighted={isSelected}
                                          />
                                        </div>
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-1.5 flex-wrap">
                                            <span className="text-xs font-semibold text-ds-ink truncate">
                                              {user.name}
                                            </span>
                                            <RankBadge
                                              rank={user.rank}
                                              size="xs"
                                            />
                                            <span className="text-[10px] font-mono text-ds-ink/40 hidden sm:inline tabular-nums shrink-0">
                                              {user.employeeNo}
                                            </span>
                                          </div>
                                          <div className="text-[10.5px] text-ds-ink/55 truncate mt-0.5">
                                            {user.department}
                                            {user.team ? ` · ${user.team}` : ''}
                                          </div>
                                        </div>
                                      </div>

                                      <div className="flex items-center gap-2.5 shrink-0 flex-wrap justify-end">
                                        <SystemRoleBadge
                                          role={user.systemRole}
                                          size="xs"
                                        />

                                        <div className="max-w-[165px] min-w-[96px]">
                                          <ViewScopeBadge
                                            compact
                                            scopeIds={user.viewScopes}
                                            canInspect={canSeeRowScope}
                                          />
                                        </div>

                                        {uManagedCount > 0 && (
                                          <span
                                            className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-ds-accent/14 ds-accent-text text-[10px] font-semibold tabular-nums shrink-0"
                                            title={`담당 프로젝트 관리자 ${uManagedCount}건`}
                                          >
                                            <FolderKanban className="w-2.5 h-2.5" />
                                            <span>{uManagedCount}</span>
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}

                              {activePermissionMembers.length >
                                permissionListLimit && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPermissionListLimit((prev) => prev + 60)
                                  }
                                  className="mt-1.5 h-8 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
                                >
                                  더 보기 (
                                  {(
                                    activePermissionMembers.length -
                                    permissionListLimit
                                  ).toLocaleString()}
                                  명 남음)
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </section>

                      {renderInspectorStrip('pane')}
                    </div>
                  </div>
                )}

                {/* ==================== FULL-WIDTH HORIZONTAL SELECTED MEMBER DETAIL STRIP (FOR RANK PYRAMID VIEW) ==================== */}
                {appliedViewMode === 'rank' && renderInspectorStrip('full')}
              </div>
            </div>
          </div>

          {/* ==================== INLINE USER REGISTRATION MODAL (z-[200], ADMIN ONLY) ==================== */}
          <AnimatePresence>
            {isAddingUser && canManageUsers && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[200] ds-modal-scrim flex items-center justify-center p-4"
                onClick={() => setIsAddingUser(false)}
              >
                <motion.form
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={handleSubmitNewUser}
                  className="ds-modal-shell border border-ds-ink/14 shadow-2xl w-full max-w-[460px] max-h-[86dvh] overflow-y-auto mr-scroll rounded-2xl p-5 sm:p-6 text-ds-ink flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-ds-ink/10">
                    <h2 className="font-display text-base font-bold">
                      신규 사용자 등록
                    </h2>
                    <button
                      type="button"
                      onClick={() => setIsAddingUser(false)}
                      aria-label="등록 창 닫기"
                      className="w-7 h-7 rounded-lg ds-btn-ghost flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="sm:col-span-2 flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">이름 *</span>
                      <input
                        type="text"
                        required
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="예: 홍길동"
                        className="ds-input h-9 px-3 text-xs"
                      />
                    </label>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">
                        직급 (인사 정보)
                      </span>
                      <DSDropdown
                        ariaLabel="직급 선택"
                        value={formRank}
                        onChange={(val) => setFormRank(val as UserRank)}
                        options={USER_RANKS.map((r) => ({
                          value: r.rank,
                          label: r.rank,
                        }))}
                        className="w-full h-9"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">
                        권한 (시스템)
                      </span>
                      <DSDropdown
                        ariaLabel="시스템 권한 선택"
                        value={formRole}
                        onChange={(val) => setFormRole(val as SystemRole)}
                        options={SYSTEM_ROLES_ASC.map((r) => ({
                          value: r.role,
                          label: r.role,
                        }))}
                        className="w-full h-9"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">부서</span>
                      <DSDropdown
                        ariaLabel="부서 선택"
                        value={formDept}
                        onChange={(val) =>
                          setFormDept(val as ProjectDepartment)
                        }
                        options={USER_DEPARTMENTS.map((d) => ({
                          value: d,
                          label: d,
                        }))}
                        className="w-full h-9"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">
                        사용 상태
                      </span>
                      <DSDropdown
                        ariaLabel="사용 상태 선택"
                        value={formStatus}
                        onChange={(val) => setFormStatus(val as UserStatus)}
                        options={USER_STATUSES.map((s) => ({
                          value: s,
                          label: s,
                        }))}
                        className="w-full h-9"
                      />
                    </div>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">연락처</span>
                      <input
                        type="text"
                        value={formPhone}
                        onChange={(e) => setFormPhone(e.target.value)}
                        placeholder="010-1234-5678"
                        className="ds-input h-9 px-3 text-xs"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">이메일</span>
                      <input
                        type="email"
                        value={formEmail}
                        onChange={(e) => setFormEmail(e.target.value)}
                        placeholder="name@aion-corp.co.kr"
                        className="ds-input h-9 px-3 text-xs"
                      />
                    </label>

                    <p className="sm:col-span-2 text-[10.5px] text-ds-ink/50">
                      ※ 직급과 시스템 권한은 서로 독립적이며, 직급 변경 시 권한이 자동으로 바뀌지 않습니다.
                    </p>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-ds-ink/10">
                    <button
                      type="button"
                      onClick={() => setIsAddingUser(false)}
                      className="h-9 px-4 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      className="h-9 px-5 rounded-xl ds-btn-accent text-xs font-semibold cursor-pointer"
                    >
                      등록 완료
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ==================== ADMIN-ONLY VIEW SCOPE EDITOR MODAL (z-[210]) ==================== */}
          <ViewScopeEditorModal
            user={canManageUsers ? editingScopeUser : null}
            onClose={() => setEditingScopeUserId(null)}
            onSave={(userId, nextScopes) => {
              onUpdateUser(userId, { viewScopes: nextScopes });
              setEditingScopeUserId(null);
            }}
          />

          {/* ==================== ADMIN-ONLY 2-STEP PROJECT ADMIN ASSIGNMENT MODAL (z-[210]) ==================== */}
          <ProjectAdminAssignModal
            user={canManageUsers ? assigningProjectAdminUser : null}
            projects={projects}
            initialAssignedIds={
              assigningProjectAdminUser
                ? managedProjectsByUserId.get(assigningProjectAdminUser.id) ??
                  []
                : []
            }
            onClose={() => setAssigningProjectAdminUserId(null)}
            onConfirm={(targetUser, nextProjectIds) => {
              onAssignProjectAdmin(targetUser, nextProjectIds);
              setAssigningProjectAdminUserId(null);
            }}
          />
          {/* ==================== MOBILE (< 768px) USER DETAIL BOTTOM SHEET (PORTALED) ==================== */}
          {typeof document !== 'undefined' &&
            createPortal(
              <AnimatePresence>
                {mobileDetailSheetOpen &&
                  inspectedUser &&
                  !editingScopeUserId &&
                  !assigningProjectAdminUserId && (
                    <motion.div
                      key="mobile-user-detail-sheet"
                      data-ui-chrome
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={() => setMobileDetailSheetOpen(false)}
                      className="md:hidden fixed inset-0 z-[240] pointer-events-auto ds-modal-scrim flex items-end"
                    >
                      <motion.section
                        role="dialog"
                        aria-modal="true"
                        aria-label={`${inspectedUser.name} 상세 정보`}
                        initial={{ y: '100%' }}
                        animate={{ y: 0 }}
                        exit={{ y: '100%' }}
                        transition={{ type: 'spring', stiffness: 340, damping: 34 }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-h-[82dvh] rounded-t-3xl ds-sheet-up border-t border-ds-border shadow-2xl text-ds-ink flex flex-col overflow-hidden"
                      >
                        <div className="pt-2.5 pb-2 px-4 border-b border-ds-ink/10 flex flex-col gap-1.5 shrink-0">
                          <span
                            aria-hidden="true"
                            className="w-10 h-1 rounded-full bg-ds-ink/20 mx-auto"
                          />
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-xs font-semibold text-ds-ink/70">
                              구성원 상세 정보
                            </span>
                            <button
                              type="button"
                              onClick={() => setMobileDetailSheetOpen(false)}
                              aria-label="상세 정보 닫기"
                              className="w-8 h-8 -mr-1 rounded-xl ds-btn-ghost flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        <div
                          data-scroll-area
                          className="flex-1 min-h-0 overflow-y-auto mr-scroll pb-[max(1rem,env(safe-area-inset-bottom))]"
                        >
                          {renderInspectorStrip('full', true)}
                        </div>
                      </motion.section>
                    </motion.div>
                  )}
              </AnimatePresence>,
              document.body
            )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
