import {
  ArchiveDocument,
  DocumentVisibilityScope,
  getDocumentTypes,
  PermissionLevelId,
} from '../types/bedroom';
import {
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
    description: '동일 본부 구성원 및 지정 조직이 열람할 수 있습니다.',
    minPermission: 1,
  },
  {
    id: 'team',
    title: '팀/부서 공개',
    shortLabel: '팀',
    description: '소속 부서·팀 구성원 중심으로 열람을 제한합니다.',
    minPermission: 2,
  },
  {
    id: 'personal',
    title: '개인 비공개',
    shortLabel: '개인',
    description: '작성자 본인과 개별 허용 대상만 열람할 수 있습니다.',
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
 * Checks whether a user is covered by the document's default viewing scope
 * (BEFORE applying individual allow/block overrides).
 *
 * Conservative policy:
 * - For legacy documents without an explicit `visibilityScope`, preserves the
 *   existing `doc.minPermission <= user.permissionLevel` rule without breaking
 *   existing sample data visibility.
 * - Once `visibilityScope` is explicitly saved (via upload or viewing-scope drawer),
 *   evaluates 전사 / 본부 / 팀 / 개인 + optional `viewOrgScopes` faithfully.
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

  // Highest system admin has full governance visibility unless explicitly blocked (handled in canUserAccessDocument)
  if (user.systemRole === '최고관리자') {
    return doc.visibilityScope !== 'personal' || doc.minPermission <= user.permissionLevel;
  }

  if (doc.visibilityScope === 'company') {
    return doc.minPermission <= user.permissionLevel;
  }

  if (doc.visibilityScope === 'personal') {
    return false;
  }

  // Check optional explicit org scopes selected on document
  if (doc.viewOrgScopes && doc.viewOrgScopes.length > 0) {
    const matchesOrgScope = doc.viewOrgScopes.some((scopeId) => {
      const opt = ORG_SCOPE_MAP[scopeId];
      if (!opt) return false;
      if (opt.type === '본부/실') {
        return user.department === opt.department;
      }
      return user.department === opt.department && user.team === opt.team;
    });
    if (matchesOrgScope) return true;
  }

  if (doc.visibilityScope === 'division') {
    if (
      user.department === doc.division ||
      user.department === doc.department ||
      user.systemRole === '시스템운용자'
    ) {
      return true;
    }
    // Also honor user's configured viewing scopes if they cover the document's division/department
    if (user.viewScopes && user.viewScopes.length > 0) {
      return user.viewScopes.some((scopeId) => {
        const opt = ORG_SCOPE_MAP[scopeId];
        return (
          opt &&
          (opt.department === doc.division || opt.department === doc.department)
        );
      });
    }
    return false;
  }

  // 'team' scope
  if (
    user.department === doc.department ||
    (user.team && user.team === doc.department)
  ) {
    return true;
  }
  return false;
}

/**
 * Unified document read-access check across FolderBrowserModal, IntegratedSearchModal,
 * RecentDocumentsModal, SpatialCardRibbon, AIChatModal, and DocumentDetailModal.
 *
 * Precedence:
 * 1. Document author is always allowed (cannot be blocked from own document).
 * 2. Explicit `blockedUserIds` denies access even if covered by default scope.
 * 3. Explicit `allowedUserIds` grants access even if outside default scope.
 * 4. Otherwise falls back to `isUserCoveredByDefaultScope`.
 */
export function canUserAccessDocument(
  doc: ArchiveDocument,
  viewer: DocumentViewerContext
): boolean {
  if (isDocumentOwner(doc, viewer)) return true;

  if (doc.blockedUserIds && doc.blockedUserIds.includes(viewer.userId)) {
    return false;
  }

  if (doc.allowedUserIds && doc.allowedUserIds.includes(viewer.userId)) {
    return true;
  }

  return isUserCoveredByDefaultScope(doc, {
    id: viewer.userId,
    name: viewer.userName,
    department: viewer.department,
    team: viewer.team,
    systemRole: viewer.systemRole,
    permissionLevel: viewer.permissionLevel,
    viewScopes: viewer.viewScopes,
  });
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

  if (doc.viewOrgScopes && doc.viewOrgScopes.length > 0) {
    for (const scopeId of doc.viewOrgScopes) {
      const opt = ORG_SCOPE_MAP[scopeId];
      if (opt) labels.push(opt.label);
    }
  }

  if (labels.length === 0) {
    if (scope === 'company') {
      labels.push('전사');
    } else if (scope === 'division') {
      labels.push(doc.division || '본부');
    } else if (scope === 'team') {
      labels.push(doc.department || '팀');
    } else {
      labels.push(`개인 (${doc.author})`);
    }
  }

  const allowCount = doc.allowedUserIds?.length ?? 0;
  const blockCount = doc.blockedUserIds?.length ?? 0;

  if (allowCount > 0) {
    const names = (doc.allowedUserIds ?? [])
      .map((id) => userNameById?.get(id))
      .filter((n): n is string => Boolean(n));
    labels.push(
      names.length > 0
        ? `개별 허용: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` 외 ${names.length - 3}명` : ''}`
        : `개별 허용 ${allowCount}명`
    );
  }

  if (blockCount > 0) {
    const names = (doc.blockedUserIds ?? [])
      .map((id) => userNameById?.get(id))
      .filter((n): n is string => Boolean(n));
    labels.push(
      names.length > 0
        ? `열람 차단: ${names.slice(0, 3).join(', ')}${names.length > 3 ? ` 외 ${names.length - 3}명` : ''}`
        : `열람 차단 ${blockCount}명`
    );
  }

  return {
    primaryLabel: labels[0] ?? '전사',
    remainingCount: Math.max(0, labels.length - 1),
    remainingLabels: labels.slice(1),
    allLabels: labels,
  };
}
