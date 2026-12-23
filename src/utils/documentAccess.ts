import {
  ArchiveDocument,
  DocumentVisibilityScope,
  getDocumentTypes,
  PermissionLevelId,
} from '../types/bedroom';
import {
  ORG_DEPARTMENT_TREE,
  ORG_SCOPE_MAP,
  SystemRole,
  UserItem,
} from '../data/users';

export interface DocumentViewerContext {
  userId: string;
  userName: string;
  department: string;
  team?: string;
  systemRole: SystemRole;
  permissionLevel: PermissionLevelId;
  viewScopes?: string[];
}

export interface DocumentVisibilityOption {
  id: DocumentVisibilityScope;
  title: string;
  shortLabel: string;
  description: string;
  minPermission: PermissionLevelId;
}

/**
 * Reuses the exact 4 visibility scope presets from QuickUploadRegisterModal
 * (전사 / 본부 / 팀 / 개인) so registration and post-registration management stay aligned.
 */
export const DOCUMENT_VISIBILITY_OPTIONS: DocumentVisibilityOption[] = [
  {
    id: 'company',
    title: '전사 공개',
    shortLabel: '전사',
    description: '전사 구성원이 열람할 수 있습니다.',
    minPermission: 1,
  },
  {
    id: 'division',
    title: '본부 공개',
    shortLabel: '본부',
    description: '소속 본부 구성원이 열람할 수 있습니다.',
    minPermission: 1,
  },
  {
    id: 'team',
    title: '팀/부서 공개',
    shortLabel: '팀',
    description: '소속 팀·부서 구성원이 열람할 수 있습니다.',
    minPermission: 2,
  },
  {
    id: 'personal',
    title: '개인 비공개',
    shortLabel: '개인',
    description: '작성자 본인과 추가 허용 대상만 열람할 수 있습니다.',
    minPermission: 3,
  },
];

export const DOCUMENT_VISIBILITY_MAP: Record<
  DocumentVisibilityScope,
  DocumentVisibilityOption
> = DOCUMENT_VISIBILITY_OPTIONS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<DocumentVisibilityScope, DocumentVisibilityOption>
);

export function inferDocumentVisibilityScope(
  doc: ArchiveDocument
): DocumentVisibilityScope {
  if (doc.visibilityScope) return doc.visibilityScope;
  if (doc.minPermission <= 1) return 'company';
  if (doc.minPermission <= 3) return 'division';
  if (doc.minPermission <= 5) return 'team';
  return 'personal';
}

export function isDocumentOwner(
  doc: ArchiveDocument,
  user: { id?: string; userId?: string; name?: string; userName?: string }
): boolean {
  const name = user.userName ?? user.name ?? '';
  if (name && doc.author === name) return true;
  return false;
}

/**
 * Returns true if the user cannot be blocked from the document under policy:
 * - Document owner (author)
 * - Mandatory system administrators (최고관리자 / 시스템운용자)
 */
export function isProtectedFromDocumentBlock(
  doc: ArchiveDocument,
  user: {
    id?: string;
    userId?: string;
    name?: string;
    userName?: string;
    systemRole?: SystemRole;
  }
): boolean {
  if (isDocumentOwner(doc, user)) return true;
  return (
    user.systemRole === '최고관리자' || user.systemRole === '시스템운용자'
  );
}

/**
 * Checks whether an organization scope ID (본부/실 or 팀) covers the given user.
 */
export function doesOrgScopeCoverUser(
  scopeId: string,
  user: { department: string; team?: string }
): boolean {
  const opt = ORG_SCOPE_MAP[scopeId];
  if (!opt) return false;
  if (opt.type === '본부/실') {
    return user.department === opt.department;
  }
  return user.department === opt.department && user.team === opt.team;
}

/**
 * Checks whether org scope `parentScopeId` encompasses `childScopeId`
 * (e.g., 본부 scope encompasses its child 팀 scopes, or identical scope).
 */
export function doesOrgScopeEncompassOrg(
  parentScopeId: string,
  childScopeId: string
): boolean {
  if (parentScopeId === childScopeId) return true;
  const parent = ORG_SCOPE_MAP[parentScopeId];
  const child = ORG_SCOPE_MAP[childScopeId];
  if (!parent || !child) return false;
  return parent.type === '본부/실' && child.department === parent.department;
}

/**
 * Migrates legacy `viewOrgScopes` into `allowedOrgScopes` without data loss.
 */
export function getDocumentAllowedOrgScopes(doc: ArchiveDocument): string[] {
  const merged = new Set<string>();
  for (const id of doc.allowedOrgScopes ?? []) {
    if (ORG_SCOPE_MAP[id]) merged.add(id);
  }
  for (const id of doc.viewOrgScopes ?? []) {
    if (ORG_SCOPE_MAP[id]) merged.add(id);
  }
  return Array.from(merged);
}

/**
 * Checks whether an organization scope (본부/실 or 팀) is already covered by
 * the document's default visibilityScope (BEFORE additional allow/block rules).
 */
export function isOrgScopeCoveredByDefaultScope(
  doc: ArchiveDocument,
  scopeId: string
): boolean {
  const opt = ORG_SCOPE_MAP[scopeId];
  if (!opt) return false;
  const scope = inferDocumentVisibilityScope(doc);

  if (scope === 'company') return true;
  if (scope === 'personal') return false;

  if (scope === 'division') {
    return (
      opt.department === doc.division || opt.department === doc.department
    );
  }

  // 'team' scope
  if (opt.type === '팀') {
    return (
      opt.team === doc.department ||
      (opt.department === doc.division && opt.team === doc.department)
    );
  }
  // opt.type === '본부/실': only covered in 'team' mode if doc.department IS the division itself
  return opt.department === doc.department;
}

/**
 * Checks whether a user is covered by the document's default viewing scope
 * (BEFORE applying additional allow or block overrides).
 */
export function isUserCoveredByDefaultScope(
  doc: ArchiveDocument,
  user: Pick<UserItem, 'id' | 'name' | 'team' | 'systemRole' | 'permissionLevel'> & {
    department: string;
    viewScopes?: string[];
  }
): boolean {
  if (isDocumentOwner(doc, user)) return true;

  // Legacy documents without explicit visibilityScope preserve existing minPermission rule
  if (!doc.visibilityScope) {
    return doc.minPermission <= user.permissionLevel;
  }

  if (doc.visibilityScope === 'company') {
    return true;
  }

  if (doc.visibilityScope === 'personal') {
    return false;
  }

  if (
    user.systemRole === '최고관리자' ||
    user.systemRole === '시스템운용자'
  ) {
    return true;
  }

  if (doc.visibilityScope === 'division') {
    if (user.department === doc.division || user.department === doc.department) {
      return true;
    }
    return false;
  }

  // 'team' scope
  const docDeptNode = ORG_DEPARTMENT_TREE.find(
    (d) => d.department === doc.department
  );
  if (docDeptNode) {
    // Document belongs directly to a division/department level
    return user.department === doc.department;
  }
  return Boolean(user.team && user.team === doc.department);
}

/**
 * Checks whether a user is reachable by (Default Scope + Additional Allowed Orgs/Users),
 * BEFORE applying Block rules.
 */
export function isUserAllowedBeforeBlock(
  doc: ArchiveDocument,
  user: Pick<UserItem, 'id' | 'name' | 'team' | 'systemRole' | 'permissionLevel'> & {
    department: string;
    viewScopes?: string[];
  }
): boolean {
  if (isUserCoveredByDefaultScope(doc, user)) return true;
  if (doc.allowedUserIds?.includes(user.id)) return true;
  const allowedOrgs = getDocumentAllowedOrgScopes(doc);
  if (allowedOrgs.some((scopeId) => doesOrgScopeCoverUser(scopeId, user))) {
    return true;
  }
  return false;
}

/**
 * Checks whether an organization scope is reachable by (Default Scope + Additional Allowed Orgs),
 * meaning it (or its sub-teams/members) can be targeted for blocking.
 */
export function isOrgScopeReachableForBlock(
  doc: ArchiveDocument,
  scopeId: string
): boolean {
  if (isOrgScopeCoveredByDefaultScope(doc, scopeId)) return true;
  const allowedOrgs = getDocumentAllowedOrgScopes(doc);
  return allowedOrgs.some((allowedId) =>
    doesOrgScopeEncompassOrg(allowedId, scopeId)
  );
}

/**
 * Checks whether a user is blocked by explicit blockedUserIds or blockedOrgScopes.
 * Protected users (document owner & mandatory system admins) are never blocked.
 */
export function isUserBlockedFromDocument(
  doc: ArchiveDocument,
  user: {
    id: string;
    name: string;
    department: string;
    team?: string;
    systemRole?: SystemRole;
  }
): boolean {
  if (isProtectedFromDocumentBlock(doc, user)) return false;
  if (doc.blockedUserIds?.includes(user.id)) return true;
  if (
    doc.blockedOrgScopes?.some((scopeId) =>
      doesOrgScopeCoverUser(scopeId, user)
    )
  ) {
    return true;
  }
  return false;
}

/**
 * Unified document read-access check across FolderBrowserModal, IntegratedSearchModal,
 * RecentDocumentsModal, SpatialCardRibbon, AIChatModal, and DocumentDetailModal.
 *
 * Policy: Final Allowed = (Default Scope + Additional Allowed Orgs/Users) - Blocked Orgs/Users
 * - Block takes precedence over Allow when overlapping (e.g., Allow Division + Block User/Team inside it).
 * - Document author and mandatory system admins are excluded from blocking.
 */
export function canUserAccessDocument(
  doc: ArchiveDocument,
  viewer: DocumentViewerContext
): boolean {
  if (isDocumentOwner(doc, viewer)) return true;

  const userLike = {
    id: viewer.userId,
    name: viewer.userName,
    department: viewer.department,
    team: viewer.team,
    systemRole: viewer.systemRole,
    permissionLevel: viewer.permissionLevel,
    viewScopes: viewer.viewScopes,
  };

  if (!isUserAllowedBeforeBlock(doc, userLike)) {
    return false;
  }

  if (isUserBlockedFromDocument(doc, userLike)) {
    return false;
  }

  return true;
}

export interface DocumentManagementCapabilities {
  canEditInfo: boolean;
  canManageScope: boolean;
  canAddToUserFolder: boolean;
  canRequestDelete: boolean;
  isOwner: boolean;
  isSystemAdmin: boolean;
  deniedReason: string;
}

/**
 * Conservative RBAC + ownership check for per-document management menu (⋮).
 * Never arbitrarily expands permissions for 팀원 / 팀장 / 본부장 on others' documents.
 */
export function getDocumentManagementCapabilities(
  doc: ArchiveDocument,
  viewer: DocumentViewerContext
): DocumentManagementCapabilities {
  const isSystemAdmin =
    viewer.systemRole === '최고관리자' || viewer.systemRole === '시스템운용자';
  const isOwner = isDocumentOwner(doc, viewer);
  const canManage = isSystemAdmin || isOwner;

  return {
    canEditInfo: canManage,
    canManageScope: canManage,
    canAddToUserFolder: canUserAccessDocument(doc, viewer),
    canRequestDelete: canManage,
    isOwner,
    isSystemAdmin,
    deniedReason:
      '문서 작성자 또는 시스템운용자·최고관리자만 실행할 수 있습니다.',
  };
}

/**
 * Conservative approval policy check for Document Delete Request Approval tab.
 * Reuses existing system management authority (최고관리자 / 시스템운용자) only;
 * never arbitrarily grants approval rights to 팀원 / 팀장 / 본부장.
 */
export function canApproveDocumentDeleteRequests(
  viewer: Pick<DocumentViewerContext, 'systemRole'>
): boolean {
  return (
    viewer.systemRole === '최고관리자' || viewer.systemRole === '시스템운용자'
  );
}

export interface LabelSummary {
  primaryLabel: string;
  remainingCount: number;
  remainingLabels: string[];
  allLabels: string[];
}

export function formatDocumentTypesSummary(doc: ArchiveDocument): LabelSummary {
  const types = getDocumentTypes(doc).filter(Boolean);
  if (types.length === 0) {
    return {
      primaryLabel: '-',
      remainingCount: 0,
      remainingLabels: [],
      allLabels: [],
    };
  }
  return {
    primaryLabel: types[0],
    remainingCount: Math.max(0, types.length - 1),
    remainingLabels: types.slice(1),
    allLabels: types,
  };
}

export function formatDocumentScopeSummary(
  doc: ArchiveDocument,
  userNameById?: Map<string, string>
): LabelSummary {
  const scope = inferDocumentVisibilityScope(doc);
  const labels: string[] = [];

  if (scope === 'company') {
    labels.push('전사');
  } else if (scope === 'division') {
    labels.push(doc.division || '본부');
  } else if (scope === 'team') {
    labels.push(doc.department || '팀');
  } else {
    labels.push(`개인 (${doc.author})`);
  }

  const allowedOrgs = getDocumentAllowedOrgScopes(doc);
  const allowedUsers = doc.allowedUserIds ?? [];
  const blockedOrgs = doc.blockedOrgScopes ?? [];
  const blockedUsers = doc.blockedUserIds ?? [];

  if (allowedOrgs.length > 0 || allowedUsers.length > 0) {
    const orgLabels = allowedOrgs
      .map((id) => ORG_SCOPE_MAP[id]?.label)
      .filter((l): l is string => Boolean(l));
    const userLabels = allowedUsers
      .map((id) => userNameById?.get(id))
      .filter((n): n is string => Boolean(n));
    const combined = [...orgLabels, ...userLabels];
    labels.push(
      combined.length > 0
        ? `추가 허용: ${combined.slice(0, 3).join(', ')}${combined.length > 3 ? ` 외 ${combined.length - 3}건` : ''}`
        : `추가 허용: 조직 ${allowedOrgs.length}개 · 사용자 ${allowedUsers.length}명`
    );
  }

  if (blockedOrgs.length > 0 || blockedUsers.length > 0) {
    const orgLabels = blockedOrgs
      .map((id) => ORG_SCOPE_MAP[id]?.label)
      .filter((l): l is string => Boolean(l));
    const userLabels = blockedUsers
      .map((id) => userNameById?.get(id))
      .filter((n): n is string => Boolean(n));
    const combined = [...orgLabels, ...userLabels];
    labels.push(
      combined.length > 0
        ? `열람 차단: ${combined.slice(0, 3).join(', ')}${combined.length > 3 ? ` 외 ${combined.length - 3}건` : ''}`
        : `열람 차단: 조직 ${blockedOrgs.length}개 · 사용자 ${blockedUsers.length}명`
    );
  }

  return {
    primaryLabel: labels[0] ?? '전사',
    remainingCount: Math.max(0, labels.length - 1),
    remainingLabels: labels.slice(1),
    allLabels: labels,
  };
}
