/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  BellRing,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Image as ImageIcon,
  Link2,
  Moon,
  Palette,
  Pause,
  Play,
  RotateCcw,
  Search,
  Settings,
  Sparkles,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import {
  ArchiveDocument,
  BedroomState,
  BoardCategory,
  BoardPost,
  BoardWidgetState,
  canBoardCategoryBeAnonymous,
  createDefaultViewModeLayoutConfig,
  CustomFolderNode,
  DashboardWidgetSize,
  DocumentDeleteRequest,
  DocumentDeleteRequestRecord,
  DocumentFileFormat,
  DocumentFolderKey,
  INITIAL_BEDROOM_STATE,
  INITIAL_BOARD_STATE,
  INITIAL_CUSTOM_FOLDERS,
  INITIAL_DELETE_REQUESTS,
  INITIAL_SEARCH_FILTER,
  MAIN_WIDGET_REGISTRY,
  MainLayoutPreferences,
  MainViewMode,
  ROOM_COLOR_THEMES,
  SAMPLE_ARCHIVE_DOCS,
  ScreenAnchorId,
  SearchFilterState,
  ViewModeLayoutConfig,
} from './types/bedroom';
import {
  loadUserLayoutPreferences,
  saveUserLayoutPreferences,
} from './utils/layoutPreferencesStorage';
import {
  DELETE_REQUESTS_SYNC_CHANNEL,
  DeleteRequestActionResult,
  readLatestDeleteRequests,
  transitionDeleteRequest,
} from './utils/deleteRequestConcurrency';
import { AnimatePresence, motion } from 'motion/react';
import { CARD_RIBBON_WIDTH } from './components/SpatialCardRibbon';
import { TriWallRoomStage } from './components/TriWallRoomStage';
import { WidgetManagementSection } from './components/WidgetManagementSection';
import {
  DashboardIconSidebar,
  DashboardSidebarModuleId,
} from './components/DashboardIconSidebar';
import { PermissionOrb } from './components/PermissionOrb';
import {
  AgentAlertPayload,
  AIChatModal,
  AIChatViewMode,
} from './components/AIChatModal';
import { DocumentDetailModal } from './components/DocumentDetailModal';
import { RecentDocumentsModal } from './components/RecentDocumentsModal';
import { FolderBrowserModal } from './components/FolderBrowserModal';
import { PartnerGalleryModal } from './components/PartnerGalleryModal';
import { ProjectShuffleModal } from './components/ProjectShuffleModal';
import { UserHierarchyModal } from './components/UserHierarchyModal';
import { BoardExplorerModal } from './components/BoardExplorerModal';
import {
  QuickUploadRegisterModal,
  QuickUploadRegisterPayload,
} from './components/QuickUploadRegisterModal';
import { DocAutoGenModal, DocGenTab } from './components/DocAutoGenModal';
import { RegisterProposalDocInput } from './components/ProposalGeneratorTab';
import { ReportWriterModal } from './components/ReportWriterModal';
import {
  INITIAL_WORK_REPORTS,
  ReportModalLaunchMode,
  WorkReport,
} from './data/reports';
import { IntegratedSearchModal } from './components/IntegratedSearchModal';
import { LoginScreen } from './components/LoginScreen';
import {
  AccountPopover,
  ARCHIVED_DOC_HISTORY,
  DocumentHistoryModal,
  INITIAL_NOTIFICATIONS,
  NotificationItem,
  NotificationsPopover,
  WorkspaceGuideModal,
} from './components/TopBarPopovers';
import {
  MyProfileEditDrawer,
  ProfileSaveResult,
} from './components/MyProfileEditDrawer';
import { INITIAL_PARTNERS, PartnerItem, PartnerProject } from './data/partners';
import {
  CURRENT_USER_PROJECT_ADMIN,
  INITIAL_PROJECTS,
  PROJECT_ADMIN_CANDIDATES,
  ProjectAdminMember,
  ProjectItem,
} from './data/projects';
import {
  canManageUsersRole,
  INITIAL_USERS,
  isSystemRole,
  ORG_SCOPE_OPTIONS,
  RANK_CONFIG_MAP,
  SYSTEM_ROLE_CONFIG_MAP,
  SystemRole,
  USER_AVATAR_URLS,
  UserItem,
} from './data/users';
import {
  canApproveDocumentDeleteRequests,
  canUserAccessDocument,
  DocumentViewerContext,
  getDocumentManagementCapabilities,
} from './utils/documentAccess';
import { SpinningUserOrb } from './components/SpinningUserOrb';
import { SystemRoleIcon } from './components/SystemRoleBadge';
import {
  buildSlideArchiveDocuments,
  INITIAL_SLIDES,
  SlideItem,
} from './data/slides';
import {
  applyDesignThemeToRoot,
  BackgroundSelection,
  DESIGN_BG_SELECTION_STORAGE_KEY,
  DESIGN_CUSTOM_BG_STORAGE_KEY,
  DESIGN_THEME_STORAGE_KEY,
  getSpatialTheme,
  resolveBackdropConfig,
  SPATIAL_DESIGN_THEMES,
} from './styles/designSystem';

const SIDE_WALL_WIDTH = 560;

const SCREEN_ANCHORS: Array<{
  id: ScreenAnchorId;
  label: string;
  centerX: number;
}> = [
  { id: 'search', label: 'Search', centerX: 230 },
  { id: 'docs', label: 'Docs', centerX: 630 },
  { id: 'board', label: 'Board', centerX: 1030 },
  { id: 'partners', label: 'Partners', centerX: 1435 },
  { id: 'projects', label: 'Projects', centerX: 1765 },
  { id: 'users', label: 'Users', centerX: 2095 },
  { id: 'docgen', label: 'Doc Gen', centerX: 2440 },
  { id: 'reports', label: 'Reports', centerX: 2860 },
];

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

const SYSTEM_ROLE_STORAGE_KEY = 'dseeker_current_system_role_v1';
const USERS_OVERRIDES_STORAGE_KEY = 'dseeker_users_overrides_v1';
const CUSTOM_USERS_STORAGE_KEY = 'dseeker_custom_users_v1';
const PROJECT_ADMINS_STORAGE_KEY = 'dseeker_project_admins_v1';
const DOCS_OVERRIDES_STORAGE_KEY = 'dseeker_docs_overrides_v1';
const DELETE_REQUESTS_STORAGE_KEY = 'dseeker_delete_requests_v1';
const BOARD_POSTS_STORAGE_KEY = 'dseeker_board_posts_v1';

type UserOverridePatch = Partial<
  Pick<
    UserItem,
    | 'rank'
    | 'systemRole'
    | 'viewScopes'
    | 'isProjectAdmin'
    | 'managedProjectIds'
    | 'phone'
    | 'email'
  >
>;

type DocumentOverridePatch = Partial<
  Pick<
    ArchiveDocument,
    | 'title'
    | 'docType'
    | 'docTypes'
    | 'project'
    | 'visibilityScope'
    | 'minPermission'
    | 'viewOrgScopes'
    | 'allowedOrgScopes'
    | 'allowedUserIds'
    | 'blockedOrgScopes'
    | 'blockedUserIds'
    | 'linkedCustomFolderIds'
    | 'deleteRequest'
  >
>;

function readJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJsonStorage(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function loadInitialSystemRole(): SystemRole {
  try {
    const saved = localStorage.getItem(SYSTEM_ROLE_STORAGE_KEY);
    if (isSystemRole(saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return '팀원';
}

function formatCurrentTimestamp(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
    2,
    '0'
  )}-${String(now.getDate()).padStart(2, '0')} ${String(
    now.getHours()
  ).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

const SessionTimerPill: React.FC<{ isLoggedIn: boolean; hidden: boolean }> =
  React.memo(({ isLoggedIn, hidden }) => {
    const [sessionSeconds, setSessionSeconds] = useState<number>(38 * 60 + 1);
    const [sessionExtended, setSessionExtended] = useState<boolean>(false);

    useEffect(() => {
      if (!isLoggedIn) return;
      const timer = window.setInterval(() => {
        if (!document.hidden) {
          setSessionSeconds((prev) => (prev > 0 ? prev - 1 : 0));
        }
      }, 1000);
      return () => window.clearInterval(timer);
    }, [isLoggedIn]);

    const handleExtendSession = useCallback(() => {
      setSessionSeconds(60 * 60);
      setSessionExtended(true);
      window.setTimeout(() => setSessionExtended(false), 1400);
    }, []);

    return (
      <button
        type="button"
        onClick={handleExtendSession}
        aria-label="세션 남은 시간 (클릭 시 60분 연장)"
        title="클릭하여 세션 시간 60분 연장"
        className={`mr-glass-pill h-10 md:h-11 w-[86px] md:w-[94px] justify-center rounded-2xl items-center gap-1.5 text-xs md:text-[13px] font-semibold tabular-nums transition-all shrink-0 cursor-pointer hover:scale-[1.03] active:scale-95 ${
          hidden ? 'hidden' : 'flex'
        } ${
          sessionExtended
            ? 'ds-accent-badge'
            : 'text-ds-ink/85 hover:text-ds-ink'
        }`}
      >
        <Clock className="w-4 h-4 opacity-75 shrink-0" />
        <span className="inline-block w-[42px] md:w-[46px] text-center font-mono tabular-nums">
          {String(Math.floor(sessionSeconds / 60)).padStart(2, '0')}:
          {String(sessionSeconds % 60).padStart(2, '0')}
        </span>
      </button>
    );
  });

export default function App() {
  const [currentSystemRole, setCurrentSystemRole] = useState<SystemRole>(() =>
    loadInitialSystemRole()
  );

  const [state, setState] = useState<BedroomState>(() => {
    const initialRole = loadInitialSystemRole();
    const initialPermLevel =
      SYSTEM_ROLE_CONFIG_MAP[initialRole].documentClearanceLevel;
    try {
      const savedTheme = localStorage.getItem(DESIGN_THEME_STORAGE_KEY);
      if (savedTheme && SPATIAL_DESIGN_THEMES.some((t) => t.id === savedTheme)) {
        return {
          ...INITIAL_BEDROOM_STATE,
          themeId: savedTheme,
          permissionLevel: initialPermLevel,
        };
      }
    } catch {
      // ignore storage errors
    }
    return {
      ...INITIAL_BEDROOM_STATE,
      permissionLevel: initialPermLevel,
    };
  });

  const [bgSelection, setBgSelection] = useState<BackgroundSelection>(() => {
    try {
      const saved = localStorage.getItem(DESIGN_BG_SELECTION_STORAGE_KEY);
      if (
        saved === 'theme' ||
        saved === 'custom' ||
        (saved && SPATIAL_DESIGN_THEMES.some((t) => t.id === saved))
      ) {
        return saved as BackgroundSelection;
      }
    } catch {
      // ignore storage errors
    }
    return 'theme';
  });

  // Main screen view mode & Phase 2/3 user-scoped layout preferences
  const accessibleWidgetIds = useMemo<ScreenAnchorId[]>(
    () => MAIN_WIDGET_REGISTRY.map((w) => w.id),
    []
  );

  const [initialUserLayout] = useState(() =>
    loadUserLayoutPreferences(
      'current-user',
      MAIN_WIDGET_REGISTRY.map((w) => w.id)
    )
  );

  const [mainViewMode, setMainViewMode] = useState<MainViewMode>(
    initialUserLayout.viewMode
  );
  const mainViewModeRef = useRef<MainViewMode>(initialUserLayout.viewMode);
  useEffect(() => {
    mainViewModeRef.current = mainViewMode;
  }, [mainViewMode]);
  const [dashboardActiveAnchorId, setDashboardActiveAnchorId] =
    useState<ScreenAnchorId>(
      initialUserLayout.preferences.dashboard.startWidgetId
    );

  // Independent per-mode widget order, visibility, size, and start widget (instant-applied in settings)
  const [appliedLayoutPrefs, setAppliedLayoutPrefs] =
    useState<MainLayoutPreferences>(initialUserLayout.preferences);

  // Phase 3: Dashboard direct widget edit mode state & reset confirmation state
  const [isDashboardEditing, setIsDashboardEditing] = useState<boolean>(false);
  const [dashboardEditDraft, setDashboardEditDraft] =
    useState<ViewModeLayoutConfig | null>(null);
  const [resetConfirmContext, setResetConfirmContext] = useState<{
    source: 'settings' | 'dashboard-edit';
    mode: MainViewMode;
  } | null>(null);
  const [layoutStorageNotice, setLayoutStorageNotice] = useState<string | null>(
    null
  );

  const activeAppliedModeConfig =
    mainViewMode === 'dashboard' && isDashboardEditing && dashboardEditDraft
      ? dashboardEditDraft
      : appliedLayoutPrefs[mainViewMode];

  const visibleWidgetIds = useMemo<ScreenAnchorId[]>(() => {
    const accessibleSet = new Set(accessibleWidgetIds);
    const filtered = activeAppliedModeConfig.widgets
      .filter((w) => w.visible && accessibleSet.has(w.id))
      .map((w) => w.id);
    return filtered.length > 0 ? filtered : [accessibleWidgetIds[0] ?? 'search'];
  }, [activeAppliedModeConfig.widgets, accessibleWidgetIds]);

  const dashboardWidgetSizes = useMemo<
    Partial<Record<ScreenAnchorId, DashboardWidgetSize>>
  >(() => {
    const src =
      isDashboardEditing && dashboardEditDraft
        ? dashboardEditDraft
        : appliedLayoutPrefs.dashboard;
    const map: Partial<Record<ScreenAnchorId, DashboardWidgetSize>> = {};
    for (const item of src.widgets) {
      if (item.size) map[item.id] = item.size;
    }
    return map;
  }, [isDashboardEditing, dashboardEditDraft, appliedLayoutPrefs.dashboard]);

  const { dynamicAnchors, dynamicRibbonWidth } = useMemo(() => {
    const metaById = new Map(MAIN_WIDGET_REGISTRY.map((w) => [w.id, w]));
    let cursorX = 0;
    const anchors: Array<{
      id: ScreenAnchorId;
      label: string;
      centerX: number;
    }> = [];
    visibleWidgetIds.forEach((id, idx) => {
      const meta = metaById.get(id);
      const w = meta?.spatialWidth ?? 310;
      if (idx > 0) cursorX += 20;
      anchors.push({
        id,
        label: meta?.dockLabel ?? id,
        centerX: cursorX + w / 2,
      });
      cursorX += w;
    });
    return {
      dynamicAnchors: anchors,
      dynamicRibbonWidth: Math.max(300, cursorX),
    };
  }, [visibleWidgetIds]);

  const dynamicAnchorsRef = useRef(dynamicAnchors);
  const dynamicRibbonWidthRef = useRef(dynamicRibbonWidth);
  useEffect(() => {
    dynamicAnchorsRef.current = dynamicAnchors;
    dynamicRibbonWidthRef.current = dynamicRibbonWidth;
  }, [dynamicAnchors, dynamicRibbonWidth]);

  const [customBgUrl, setCustomBgUrl] = useState<string | null>(() => {
    try {
      return localStorage.getItem(DESIGN_CUSTOM_BG_STORAGE_KEY);
    } catch {
      return null;
    }
  });
  const customBgInputRef = useRef<HTMLInputElement>(null);

  const activeDesignTheme = getSpatialTheme(state.themeId);
  const backdropConfig = resolveBackdropConfig(
    activeDesignTheme,
    bgSelection,
    customBgUrl
  );

  useEffect(() => {
    applyDesignThemeToRoot(activeDesignTheme);
    try {
      localStorage.setItem(DESIGN_THEME_STORAGE_KEY, activeDesignTheme.id);
    } catch {
      // ignore storage errors
    }
  }, [activeDesignTheme]);

  useEffect(() => {
    try {
      localStorage.setItem(DESIGN_BG_SELECTION_STORAGE_KEY, bgSelection);
    } catch {
      // ignore storage errors
    }
  }, [bgSelection]);

  const handleCustomBgUpload = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setCustomBgUrl(reader.result);
          setBgSelection('custom');
          try {
            localStorage.setItem(DESIGN_CUSTOM_BG_STORAGE_KEY, reader.result);
          } catch {
            // large custom image stays active in session even if localStorage quota is exceeded
          }
        }
      };
      reader.readAsDataURL(file);
      e.target.value = '';
    },
    []
  );

  const computeFrontWidth = (w: number, h: number) => {
    if (w < 768) {
      const mobileScale = Math.min(
        1,
        Math.max(0.62, Math.min((w - 18) / 476, (h - 196) / 435))
      );
      return Math.round(w / mobileScale);
    }
    return Math.round(Math.min(900, Math.max(460, w * 0.62)));
  };

  const [frontWidth, setFrontWidth] = useState<number>(() =>
    typeof window !== 'undefined'
      ? computeFrontWidth(window.innerWidth, window.innerHeight)
      : 880
  );

  const [openPopover, setOpenPopover] = useState<
    'color' | 'notifications' | 'account' | null
  >(null);
  const topHeaderRef = useRef<HTMLElement | null>(null);

  // Close top bar popovers (notifications, settings, account) whenever clicking anywhere outside
  useEffect(() => {
    if (!openPopover) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (topHeaderRef.current?.contains(target)) return;
      if (target.closest('[data-mobile-nav-popover-trigger]')) return;
      setOpenPopover(null);
    };
    window.addEventListener('pointerdown', handleOutsidePointerDown, true);
    return () =>
      window.removeEventListener('pointerdown', handleOutsidePointerDown, true);
  }, [openPopover]);
  const [isMobileTopBarOpen, setIsMobileTopBarOpen] = useState<boolean>(false);
  const topHandleDragYRef = useRef<number | null>(null);
  const [isTopSearchHovered, setIsTopSearchHovered] = useState<boolean>(false);
  const [isTopSearchFocused, setIsTopSearchFocused] = useState<boolean>(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState<boolean>(false);
  const topSearchInputRef = useRef<HTMLInputElement>(null);
  const topSearchFormRef = useRef<HTMLFormElement>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>(
    INITIAL_NOTIFICATIONS
  );
  const [isDocHistoryOpen, setIsDocHistoryOpen] = useState<boolean>(false);
  const [isRecentDocsOpen, setIsRecentDocsOpen] = useState<boolean>(false);
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(false);
  const [isProfileEditOpen, setIsProfileEditOpen] = useState<boolean>(false);
  const [mobileSubOverlayCount, setMobileSubOverlayCount] = useState<number>(0);
  const handleMobileSubOverlayChange = useCallback((open: boolean) => {
    setMobileSubOverlayCount((prev) => Math.max(0, prev + (open ? 1 : -1)));
  }, []);
  const [profileSuccessToast, setProfileSuccessToast] = useState<string | null>(
    null
  );
  const [isIntegratedSearchOpen, setIsIntegratedSearchOpen] =
    useState<boolean>(false);
  const searchExpandTimerRef = useRef<number | null>(null);
  const [searchFilter, setSearchFilter] = useState<SearchFilterState>(
    INITIAL_SEARCH_FILTER
  );

  const [wallAngle, setWallAngle] = useState<number>(66);
  const [autoFlow, setAutoFlow] = useState<boolean>(false);
  const [reducedMotion, setReducedMotion] = useState<boolean>(false);
  const [isChatOpen, setIsChatOpen] = useState<boolean>(false);
  const [chatMode, setChatMode] = useState<AIChatViewMode>('mini');
  const [pendingOrbAlerts, setPendingOrbAlerts] = useState<AgentAlertPayload[]>(
    []
  );
  const [visibleToastAlert, setVisibleToastAlert] =
    useState<AgentAlertPayload | null>(null);
  const [deliveredChatAlert, setDeliveredChatAlert] =
    useState<AgentAlertPayload | null>(null);
  const toastAutoHideTimerRef = useRef<number | null>(null);
  const initialDemoAlertFiredRef = useRef<boolean>(false);
  const simulatedAlertIndexRef = useRef<number>(0);
  const isChatOpenLiveRef = useRef<boolean>(false);
  const [orbPos, setOrbPos] = useState<{ x: number; y: number } | null>(null);
  const [dockedOrbPos, setDockedOrbPos] = useState<{
    x: number;
    y: number;
  } | null>(() => {
    const saved = readJsonStorage<{ x: number; y: number } | null>(
      'dseeker_docked_orb_pos_v1',
      null
    );
    if (
      saved &&
      typeof saved.x === 'number' &&
      Number.isFinite(saved.x) &&
      typeof saved.y === 'number' &&
      Number.isFinite(saved.y)
    ) {
      return saved;
    }
    return null;
  });
  const [mobileDashboardOrbPos, setMobileDashboardOrbPos] = useState<{
    x: number;
    y: number;
  } | null>(() => {
    const saved = readJsonStorage<{ x: number; y: number } | null>(
      'dseeker_mobile_dashboard_orb_pos_v1',
      null
    );
    if (
      saved &&
      typeof saved.x === 'number' &&
      Number.isFinite(saved.x) &&
      typeof saved.y === 'number' &&
      Number.isFinite(saved.y)
    ) {
      return saved;
    }
    return null;
  });
  const [isDraggingOrb, setIsDraggingOrb] = useState<boolean>(false);
  const orbSuppressClickRef = useRef<boolean>(false);
  const orbDragSessionRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    startOrbX: number;
    startOrbY: number;
    moved: boolean;
  } | null>(null);
  const [deleteRequests, setDeleteRequests] = useState<
    DocumentDeleteRequestRecord[]
  >(() => {
    const saved = readJsonStorage<DocumentDeleteRequestRecord[] | null>(
      DELETE_REQUESTS_STORAGE_KEY,
      null
    );
    if (Array.isArray(saved)) return saved;
    return INITIAL_DELETE_REQUESTS;
  });

  const [documents, setDocuments] = useState<ArchiveDocument[]>(() => {
    const baseDocs = [
      ...SAMPLE_ARCHIVE_DOCS,
      ...buildSlideArchiveDocuments(INITIAL_SLIDES),
    ];
    const overrides = readJsonStorage<Record<string, DocumentOverridePatch>>(
      DOCS_OVERRIDES_STORAGE_KEY,
      {}
    );
    const savedRequests = readJsonStorage<DocumentDeleteRequestRecord[] | null>(
      DELETE_REQUESTS_STORAGE_KEY,
      null
    );
    const activeRequests = Array.isArray(savedRequests)
      ? savedRequests
      : INITIAL_DELETE_REQUESTS;

    // Map latest delete request per document so card/list badges stay synchronized on load
    const latestReqByDocId = new Map<string, DocumentDeleteRequestRecord>();
    for (const req of [...activeRequests].sort(
      (a, b) => b.requestedAtMs - a.requestedAtMs
    )) {
      if (!latestReqByDocId.has(req.docId)) {
        latestReqByDocId.set(req.docId, req);
      }
    }

    return baseDocs.map((doc) => {
      const merged = overrides[doc.id] ? { ...doc, ...overrides[doc.id] } : doc;
      if (!merged.deleteRequest) {
        const latestReq = latestReqByDocId.get(doc.id);
        if (latestReq) {
          return {
            ...merged,
            deleteRequest: {
              requestId: latestReq.id,
              reason: latestReq.reason,
              requestedBy: latestReq.requestedBy,
              requestedById: latestReq.requestedById,
              requesterDepartment: latestReq.requesterDepartment,
              requestedAt: latestReq.requestedAt,
              status: latestReq.status,
              processedAt: latestReq.processedAt,
              processedBy: latestReq.processedBy,
              processedById: latestReq.processedById,
              rejectReason: latestReq.rejectReason,
            },
          };
        }
      }
      return merged;
    });
  });
  const [customFolders, setCustomFolders] = useState<CustomFolderNode[]>(
    INITIAL_CUSTOM_FOLDERS
  );
  const [selectedDocument, setSelectedDocument] =
    useState<ArchiveDocument | null>(null);
  const [activeFolder, setActiveFolder] = useState<DocumentFolderKey | null>(
    null
  );
  const [recentUploadName, setRecentUploadName] = useState<string | null>(null);
  const [favoriteDocIds, setFavoriteDocIds] = useState<string[]>(['doc-1']);
  const [boardState, setBoardState] = useState<BoardWidgetState>(() => {
    const savedPosts = readJsonStorage<BoardPost[] | null>(
      BOARD_POSTS_STORAGE_KEY,
      null
    );
    if (Array.isArray(savedPosts) && savedPosts.length > 0) {
      return { ...INITIAL_BOARD_STATE, posts: savedPosts };
    }
    return INITIAL_BOARD_STATE;
  });
  const [isBoardExplorerOpen, setIsBoardExplorerOpen] = useState<boolean>(false);
  const [quickUploadFiles, setQuickUploadFiles] = useState<File[] | null>(null);
  const isQuickUploadModalOpen = quickUploadFiles !== null;
  const [partners, setPartners] = useState<PartnerItem[]>(INITIAL_PARTNERS);
  const [favoritePartnerIds, setFavoritePartnerIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('dseeker_favorite_partners_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_PARTNERS.slice(0, 3).map((p) => p.id);
  });
  const [isPartnerGalleryOpen, setIsPartnerGalleryOpen] =
    useState<boolean>(false);
  const [focusedPartnerId, setFocusedPartnerId] = useState<string | null>(null);
  const [projects, setProjects] = useState<ProjectItem[]>(() => {
    const savedAdmins = readJsonStorage<Record<string, ProjectAdminMember[]>>(
      PROJECT_ADMINS_STORAGE_KEY,
      {}
    );
    return INITIAL_PROJECTS.map((project) =>
      Array.isArray(savedAdmins[project.id])
        ? { ...project, projectAdmins: savedAdmins[project.id] }
        : project
    );
  });
  const [favoriteProjectIds, setFavoriteProjectIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('dseeker_favorite_projects_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_PROJECTS.slice(0, 3).map((p) => p.id);
  });
  const [isProjectShuffleOpen, setIsProjectShuffleOpen] =
    useState<boolean>(false);
  const [focusedProjectId, setFocusedProjectId] = useState<string | null>(null);
  const [users, setUsers] = useState<UserItem[]>(() => {
    const initialRole = loadInitialSystemRole();
    const customUsers = readJsonStorage<UserItem[]>(
      CUSTOM_USERS_STORAGE_KEY,
      []
    );
    const overrides = readJsonStorage<Record<string, UserOverridePatch>>(
      USERS_OVERRIDES_STORAGE_KEY,
      {}
    );
    const validCustom = Array.isArray(customUsers) ? customUsers : [];
    const merged = [...validCustom, ...INITIAL_USERS].map((u) => {
      const patched = overrides[u.id] ? { ...u, ...overrides[u.id] } : u;
      if (patched.id === 'current-user') {
        return { ...patched, systemRole: initialRole };
      }
      return patched;
    });
    return merged;
  });
  const [isUserHierarchyOpen, setIsUserHierarchyOpen] =
    useState<boolean>(false);

  const currentUserRecord = useMemo(
    () =>
      users.find((u) => u.id === 'current-user') ??
      INITIAL_USERS.find((u) => u.id === 'current-user') ??
      users[0],
    [users]
  );

  const managedProjectCount = useMemo(
    () =>
      projects.filter((p) =>
        (p.projectAdmins ?? []).some(
          (m) =>
            m.id === CURRENT_USER_PROJECT_ADMIN.id ||
            m.id === 'current-user' ||
            (m.name === currentUserRecord.name &&
              m.department === currentUserRecord.department)
        )
      ).length,
    [projects, currentUserRecord.name, currentUserRecord.department]
  );

  const isProjectAdmin = managedProjectCount > 0;

  const viewerContext: DocumentViewerContext = useMemo(
    () => ({
      userId: currentUserRecord.id,
      userName: currentUserRecord.name,
      department: currentUserRecord.department,
      team: currentUserRecord.team,
      systemRole: currentSystemRole,
      permissionLevel: state.permissionLevel,
      viewScopes: currentUserRecord.viewScopes,
    }),
    [
      currentUserRecord.id,
      currentUserRecord.name,
      currentUserRecord.department,
      currentUserRecord.team,
      currentUserRecord.viewScopes,
      currentSystemRole,
      state.permissionLevel,
    ]
  );

  // Keep open document detail modal live-synced with edits and immediately enforce revoked access
  useEffect(() => {
    if (!selectedDocument) return;
    const latest = documents.find((d) => d.id === selectedDocument.id);
    if (!latest || !canUserAccessDocument(latest, viewerContext)) {
      setSelectedDocument(null);
      return;
    }
    if (latest !== selectedDocument) {
      setSelectedDocument(latest);
    }
  }, [documents, selectedDocument, viewerContext]);

  const handleChangeSystemRole = useCallback((nextRole: SystemRole) => {
    setCurrentSystemRole(nextRole);
    try {
      localStorage.setItem(SYSTEM_ROLE_STORAGE_KEY, nextRole);
    } catch {
      // ignore storage errors
    }
    const nextLevel = SYSTEM_ROLE_CONFIG_MAP[nextRole].documentClearanceLevel;
    setState((prev) => ({ ...prev, permissionLevel: nextLevel }));
    setUsers((prev) =>
      prev.map((u) =>
        u.id === 'current-user' ? { ...u, systemRole: nextRole } : u
      )
    );
  }, []);

  const handleAddUser = useCallback(
    (newUser: UserItem) => {
      if (!canManageUsersRole(currentSystemRole)) return;
      setUsers((prev) => [newUser, ...prev]);
      const existingCustom = readJsonStorage<UserItem[]>(
        CUSTOM_USERS_STORAGE_KEY,
        []
      );
      writeJsonStorage(CUSTOM_USERS_STORAGE_KEY, [
        newUser,
        ...(Array.isArray(existingCustom) ? existingCustom : []),
      ]);
    },
    [currentSystemRole]
  );

  const handleUpdateUser = useCallback(
    (
      userId: string,
      patch: Partial<Pick<UserItem, 'rank' | 'systemRole' | 'viewScopes'>>
    ) => {
      if (!canManageUsersRole(currentSystemRole)) return;
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, ...patch } : u))
      );
      const prevOverrides = readJsonStorage<Record<string, UserOverridePatch>>(
        USERS_OVERRIDES_STORAGE_KEY,
        {}
      );
      writeJsonStorage(USERS_OVERRIDES_STORAGE_KEY, {
        ...prevOverrides,
        [userId]: { ...(prevOverrides[userId] ?? {}), ...patch },
      });
      if (userId === 'current-user' && patch.systemRole) {
        setCurrentSystemRole(patch.systemRole);
        try {
          localStorage.setItem(SYSTEM_ROLE_STORAGE_KEY, patch.systemRole);
        } catch {
          // ignore storage errors
        }
        const nextLevel =
          SYSTEM_ROLE_CONFIG_MAP[patch.systemRole].documentClearanceLevel;
        setState((prev) => ({ ...prev, permissionLevel: nextLevel }));
      }
    },
    [currentSystemRole]
  );

  // Self-only profile update (phone & email only; never alters rank/role/scopes or other users)
  const handleUpdateOwnProfile = useCallback(
    (patch: { phone: string; email: string }): ProfileSaveResult => {
      const targetId = currentUserRecord.id;
      const nextPhone = patch.phone.trim();
      const nextEmail = patch.email.trim();
      try {
        const prevOverrides = readJsonStorage<
          Record<string, UserOverridePatch>
        >(USERS_OVERRIDES_STORAGE_KEY, {});
        const nextOverrides = {
          ...prevOverrides,
          [targetId]: {
            ...(prevOverrides[targetId] ?? {}),
            phone: nextPhone,
            email: nextEmail,
          },
        };
        localStorage.setItem(
          USERS_OVERRIDES_STORAGE_KEY,
          JSON.stringify(nextOverrides)
        );
        setUsers((prev) =>
          prev.map((u) =>
            u.id === targetId
              ? { ...u, phone: nextPhone, email: nextEmail }
              : u
          )
        );
        return { ok: true };
      } catch {
        return {
          ok: false,
          errorMessage:
            '브라우저 저장 공간 오류로 정보를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.',
        };
      }
    },
    [currentUserRecord.id]
  );

  useEffect(() => {
    if (!profileSuccessToast) return;
    const t = window.setTimeout(() => setProfileSuccessToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [profileSuccessToast]);

  const handleUpdateDocument = useCallback(
    (
      docId: string,
      patch: Partial<
        Pick<
          ArchiveDocument,
          | 'title'
          | 'docType'
          | 'docTypes'
          | 'project'
          | 'visibilityScope'
          | 'minPermission'
          | 'viewOrgScopes'
          | 'allowedOrgScopes'
          | 'allowedUserIds'
          | 'blockedOrgScopes'
          | 'blockedUserIds'
        >
      >
    ) => {
      const target = documents.find((d) => d.id === docId);
      if (!target) return;
      const caps = getDocumentManagementCapabilities(target, viewerContext);
      const isInfoEdit =
        'title' in patch ||
        'docType' in patch ||
        'docTypes' in patch ||
        'project' in patch;
      const isScopeEdit =
        'visibilityScope' in patch ||
        'minPermission' in patch ||
        'viewOrgScopes' in patch ||
        'allowedOrgScopes' in patch ||
        'allowedUserIds' in patch ||
        'blockedOrgScopes' in patch ||
        'blockedUserIds' in patch;
      if (isInfoEdit && !caps.canEditInfo) return;
      if (isScopeEdit && !caps.canManageScope) return;

      setDocuments((prev) =>
        prev.map((d) => (d.id === docId ? { ...d, ...patch } : d))
      );
      const prevOverrides = readJsonStorage<
        Record<string, DocumentOverridePatch>
      >(DOCS_OVERRIDES_STORAGE_KEY, {});
      writeJsonStorage(DOCS_OVERRIDES_STORAGE_KEY, {
        ...prevOverrides,
        [docId]: { ...(prevOverrides[docId] ?? {}), ...patch },
      });
    },
    [documents, viewerContext]
  );

  const handleLinkDocumentToFolder = useCallback(
    (docId: string, targetFolderId: string) => {
      const target = documents.find((d) => d.id === docId);
      if (!target || !canUserAccessDocument(target, viewerContext)) return;
      const existing = target.linkedCustomFolderIds ?? [];
      if (existing.includes(targetFolderId)) return;
      const nextLinked = [...existing, targetFolderId];

      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId ? { ...d, linkedCustomFolderIds: nextLinked } : d
        )
      );
      const prevOverrides = readJsonStorage<
        Record<string, DocumentOverridePatch>
      >(DOCS_OVERRIDES_STORAGE_KEY, {});
      writeJsonStorage(DOCS_OVERRIDES_STORAGE_KEY, {
        ...prevOverrides,
        [docId]: {
          ...(prevOverrides[docId] ?? {}),
          linkedCustomFolderIds: nextLinked,
        },
      });
    },
    [documents, viewerContext]
  );

  const syncDocumentDeleteRequestState = useCallback(
    (docId: string, nextDeleteRequest: DocumentDeleteRequest) => {
      setDocuments((prev) =>
        prev.map((d) =>
          d.id === docId ? { ...d, deleteRequest: nextDeleteRequest } : d
        )
      );
      const prevOverrides = readJsonStorage<
        Record<string, DocumentOverridePatch>
      >(DOCS_OVERRIDES_STORAGE_KEY, {});
      writeJsonStorage(DOCS_OVERRIDES_STORAGE_KEY, {
        ...prevOverrides,
        [docId]: {
          ...(prevOverrides[docId] ?? {}),
          deleteRequest: nextDeleteRequest,
        },
      });
    },
    []
  );

  const syncDocumentsFromDeleteRequests = useCallback(
    (nextRequests: DocumentDeleteRequestRecord[]) => {
      const latestByDocId = new Map<string, DocumentDeleteRequestRecord>();
      for (const req of nextRequests) {
        const existing = latestByDocId.get(req.docId);
        if (!existing || req.requestedAtMs >= existing.requestedAtMs) {
          latestByDocId.set(req.docId, req);
        }
      }
      if (latestByDocId.size === 0) return;

      setDocuments((prev) =>
        prev.map((d) => {
          const rec = latestByDocId.get(d.id);
          if (!rec) return d;
          return {
            ...d,
            deleteRequest: {
              requestId: rec.id,
              reason: rec.reason,
              requestedBy: rec.requestedBy,
              requestedById: rec.requestedById,
              requesterDepartment: rec.requesterDepartment,
              requestedAt: rec.requestedAt,
              status: rec.status,
              rejectReason: rec.rejectReason,
              processedAt: rec.processedAt,
              processedBy: rec.processedBy,
              processedById: rec.processedById,
            },
          };
        })
      );
    },
    []
  );

  const broadcastDeleteRequestsSync = useCallback(
    (nextRequests: DocumentDeleteRequestRecord[]) => {
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const ch = new BroadcastChannel(DELETE_REQUESTS_SYNC_CHANNEL);
          ch.postMessage({ type: 'sync', requests: nextRequests });
          ch.close();
        }
      } catch {
        // Fallback relies on native `storage` event across tabs
      }
    },
    []
  );

  // Cross-tab synchronization for delete request state changes
  useEffect(() => {
    const applySyncedRequests = (incoming: DocumentDeleteRequestRecord[]) => {
      setDeleteRequests(incoming);
      syncDocumentsFromDeleteRequests(incoming);
    };

    const handleStorageEvent = (e: StorageEvent) => {
      if (e.key !== DELETE_REQUESTS_STORAGE_KEY || !e.newValue) return;
      try {
        const parsed = JSON.parse(e.newValue);
        if (Array.isArray(parsed)) {
          applySyncedRequests(parsed as DocumentDeleteRequestRecord[]);
        }
      } catch {
        // Ignore malformed storage payload
      }
    };

    window.addEventListener('storage', handleStorageEvent);

    let channel: BroadcastChannel | null = null;
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        channel = new BroadcastChannel(DELETE_REQUESTS_SYNC_CHANNEL);
        channel.onmessage = (event: MessageEvent) => {
          const payload = event.data as {
            type?: string;
            requests?: DocumentDeleteRequestRecord[];
          };
          if (payload?.type === 'sync' && Array.isArray(payload.requests)) {
            applySyncedRequests(payload.requests);
          }
        };
      }
    } catch {
      channel = null;
    }

    return () => {
      window.removeEventListener('storage', handleStorageEvent);
      channel?.close();
    };
  }, [syncDocumentsFromDeleteRequests]);

  const handleRequestDeleteDocument = useCallback(
    (docId: string, reason: string) => {
      const trimmedReason = reason.trim();
      if (!trimmedReason) return;
      const target = documents.find((d) => d.id === docId);
      if (!target) return;
      const caps = getDocumentManagementCapabilities(target, viewerContext);
      const latestRequests = readLatestDeleteRequests(
        deleteRequests,
        DELETE_REQUESTS_STORAGE_KEY
      );
      // Prevent duplicate delete requests when already pending or approved
      const hasActiveRequest =
        target.deleteRequest?.status === 'pending' ||
        target.deleteRequest?.status === 'approved' ||
        latestRequests.some(
          (r) =>
            r.docId === docId &&
            (r.status === 'pending' || r.status === 'approved')
        );
      if (!caps.canRequestDelete || hasActiveRequest) return;

      const nowTs = formatCurrentTimestamp();
      const nowMs = Date.now();
      const requestId = `delreq-${nowMs}-${Math.random().toString(36).slice(2, 7)}`;

      const newRecord: DocumentDeleteRequestRecord = {
        id: requestId,
        docId: target.id,
        docTitle: target.title,
        docFileFormat: target.fileFormat,
        docProject: target.project,
        reason: trimmedReason,
        requestedBy: currentUserRecord.name,
        requestedById: currentUserRecord.id,
        requesterDepartment: currentUserRecord.department,
        requesterTeam: currentUserRecord.team,
        requestedAt: nowTs,
        requestedAtMs: nowMs,
        status: 'pending',
      };

      const nextRequests = [newRecord, ...latestRequests];
      setDeleteRequests(nextRequests);
      writeJsonStorage(DELETE_REQUESTS_STORAGE_KEY, nextRequests);
      broadcastDeleteRequestsSync(nextRequests);

      syncDocumentDeleteRequestState(docId, {
        requestId,
        reason: trimmedReason,
        requestedBy: currentUserRecord.name,
        requestedById: currentUserRecord.id,
        requesterDepartment: currentUserRecord.department,
        requestedAt: nowTs,
        status: 'pending',
      });
    },
    [
      documents,
      deleteRequests,
      viewerContext,
      currentUserRecord.id,
      currentUserRecord.name,
      currentUserRecord.department,
      currentUserRecord.team,
      broadcastDeleteRequestsSync,
      syncDocumentDeleteRequestState,
    ]
  );

  const applyDeleteRequestTransition = useCallback(
    (
      action: 'approve' | 'reject' | 'cancel',
      requestId: string,
      rejectReason?: string
    ): DeleteRequestActionResult => {
      const processedAt = formatCurrentTimestamp();
      const result = transitionDeleteRequest({
        action,
        requestId,
        currentRequests: deleteRequests,
        storageKey: DELETE_REQUESTS_STORAGE_KEY,
        actorId: viewerContext.userId,
        actorName: viewerContext.userName,
        canApprove: canApproveDocumentDeleteRequests(viewerContext),
        processedAt,
        rejectReason,
      });

      if (!result.ok) {
        // Refresh local UI state with the latest committed requests without overwriting
        setDeleteRequests(result.latestRequests);
        syncDocumentsFromDeleteRequests(result.latestRequests);
        return result;
      }

      setDeleteRequests(result.nextRequests);
      broadcastDeleteRequestsSync(result.nextRequests);

      const rec = result.updatedRecord;
      syncDocumentDeleteRequestState(rec.docId, {
        requestId: rec.id,
        reason: rec.reason,
        requestedBy: rec.requestedBy,
        requestedById: rec.requestedById,
        requesterDepartment: rec.requesterDepartment,
        requestedAt: rec.requestedAt,
        status: rec.status,
        ...(rec.rejectReason ? { rejectReason: rec.rejectReason } : {}),
        processedAt: rec.processedAt,
        processedBy: rec.processedBy,
        processedById: rec.processedById,
      });

      return result;
    },
    [
      deleteRequests,
      viewerContext,
      broadcastDeleteRequestsSync,
      syncDocumentDeleteRequestState,
      syncDocumentsFromDeleteRequests,
    ]
  );

  const handleCancelDeleteRequest = useCallback(
    (requestId: string): DeleteRequestActionResult =>
      applyDeleteRequestTransition('cancel', requestId),
    [applyDeleteRequestTransition]
  );

  const handleApproveDeleteRequest = useCallback(
    (requestId: string): DeleteRequestActionResult =>
      applyDeleteRequestTransition('approve', requestId),
    [applyDeleteRequestTransition]
  );

  const handleRejectDeleteRequest = useCallback(
    (requestId: string, rejectReason: string): DeleteRequestActionResult =>
      applyDeleteRequestTransition('reject', requestId, rejectReason),
    [applyDeleteRequestTransition]
  );
  const [slides, setSlides] = useState<SlideItem[]>(INITIAL_SLIDES);
  const [selectedSlideIds, setSelectedSlideIds] = useState<string[]>([]);
  const [isDocAutoGenOpen, setIsDocAutoGenOpen] = useState<boolean>(false);
  const [docGenInitialTab, setDocGenInitialTab] = useState<DocGenTab>('search');
  const [docGenInitialQuery, setDocGenInitialQuery] = useState<string>('');
  const [reports, setReports] = useState<WorkReport[]>(() => {
    try {
      const saved = localStorage.getItem('dseeker_work_reports_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_WORK_REPORTS;
  });
  const [isReportWriterOpen, setIsReportWriterOpen] = useState<boolean>(false);
  const [reportLaunchMode, setReportLaunchMode] =
    useState<ReportModalLaunchMode>({ view: 'hub' });
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(true);
  const [viewport, setViewport] = useState<{ w: number; h: number }>(() =>
    typeof window !== 'undefined'
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1280, h: 720 }
  );

  const tiltUpdaterRef = useRef<((nx: number) => void) | null>(null);
  const wakeScrollLoopRef = useRef<() => void>(() => {});

  const INITIAL_SCROLL_X = 12;
  const [scrollX, setScrollX] = useState<number>(INITIAL_SCROLL_X);

  const scrollXRef = useRef<number>(INITIAL_SCROLL_X);
  const targetScrollXRef = useRef<number>(INITIAL_SCROLL_X);
  const velXRef = useRef<number>(0);
  const autoFlowRef = useRef<boolean>(false);
  const autoDirectionRef = useRef<number>(-1);
  const isDraggingRef = useRef<boolean>(false);
  const dragStartXRef = useRef<number>(0);
  const dragStartYRef = useRef<number>(0);
  const dragStartScrollRef = useRef<number>(INITIAL_SCROLL_X);
  const dragAxisRef = useRef<'none' | 'x' | 'y'>('none');
  const dragInScrollAreaRef = useRef<boolean>(false);
  const dragPointerIdRef = useRef<number | null>(null);
  const dragCapturedRef = useRef<boolean>(false);
  const frontWidthRef = useRef<number>(frontWidth);
  const viewportRef = useRef<{ w: number; h: number }>(viewport);
  const isChatOpenRef = useRef<boolean>(false);
  const isDocOpenRef = useRef<boolean>(false);
  const keyScrollDirRef = useRef<-1 | 0 | 1>(0);
  const keyHoldStartRef = useRef<number>(0);

  useEffect(() => {
    frontWidthRef.current = frontWidth;
    wakeScrollLoopRef.current();
  }, [frontWidth]);

  useEffect(() => {
    viewportRef.current = viewport;
  }, [viewport]);

  useEffect(() => {
    autoFlowRef.current = autoFlow;
    if (autoFlow) {
      wakeScrollLoopRef.current();
    }
  }, [autoFlow]);

  useEffect(() => {
    isChatOpenRef.current = isChatOpen && chatMode === 'popup';
    isChatOpenLiveRef.current = isChatOpen;
  }, [isChatOpen, chatMode]);

  useEffect(() => {
    return () => {
      if (searchExpandTimerRef.current !== null) {
        window.clearTimeout(searchExpandTimerRef.current);
      }
      if (toastAutoHideTimerRef.current !== null) {
        window.clearTimeout(toastAutoHideTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    isDocOpenRef.current = Boolean(
      !isLoggedIn ||
        openPopover !== null ||
        selectedDocument ||
        activeFolder ||
        isPartnerGalleryOpen ||
        isProjectShuffleOpen ||
        isUserHierarchyOpen ||
        isDocAutoGenOpen ||
        isReportWriterOpen ||
        isIntegratedSearchOpen ||
        isBoardExplorerOpen ||
        isQuickUploadModalOpen ||
        isDocHistoryOpen ||
        isRecentDocsOpen ||
        isGuideOpen ||
        isProfileEditOpen
    );
  }, [
    isLoggedIn,
    openPopover,
    selectedDocument,
    activeFolder,
    isPartnerGalleryOpen,
    isProjectShuffleOpen,
    isUserHierarchyOpen,
    isDocAutoGenOpen,
    isReportWriterOpen,
    isIntegratedSearchOpen,
    isBoardExplorerOpen,
    isQuickUploadModalOpen,
    isDocHistoryOpen,
    isRecentDocsOpen,
    isGuideOpen,
    isProfileEditOpen,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem('dseeker_work_reports_v1', JSON.stringify(reports));
    } catch {
      // ignore storage errors
    }
  }, [reports]);

  const handleLogout = useCallback(() => {
    if (searchExpandTimerRef.current !== null) {
      window.clearTimeout(searchExpandTimerRef.current);
      searchExpandTimerRef.current = null;
    }
    setOpenPopover(null);
    setIsMobileTopBarOpen(false);
    setIsChatOpen(false);
    setChatMode('mini');
    setVisibleToastAlert(null);
    setPendingOrbAlerts([]);
    setDeliveredChatAlert(null);
    setSelectedDocument(null);
    setActiveFolder(null);
    setIsPartnerGalleryOpen(false);
    setIsProjectShuffleOpen(false);
    setIsUserHierarchyOpen(false);
    setIsDocAutoGenOpen(false);
    setIsIntegratedSearchOpen(false);
    setIsDocHistoryOpen(false);
    setIsRecentDocsOpen(false);
    setIsGuideOpen(false);
    setIsProfileEditOpen(false);
    setAutoFlow(false);
    autoFlowRef.current = false;
    setIsDashboardEditing(false);
    setDashboardEditDraft(null);
    setResetConfirmContext(null);
    setIsLoggedIn(false);
  }, []);

  const getBounds = useCallback((fw: number) => {
    const anchors = dynamicAnchorsRef.current;
    const ribbonW = dynamicRibbonWidthRef.current;
    if (viewportRef.current.w < 768) {
      const firstCenter = anchors[0]?.centerX ?? 230;
      const lastCenter = anchors[anchors.length - 1]?.centerX ?? 2860;
      const maxScroll = Math.round(fw / 2 - firstCenter);
      const minScroll = Math.round(fw / 2 - lastCenter);
      return {
        minScroll: Math.min(minScroll, maxScroll),
        maxScroll: Math.max(minScroll, maxScroll),
      };
    }
    const maxScroll = 240;
    const minScroll = Math.min(maxScroll, -(ribbonW - fw + 240));
    return { minScroll, maxScroll };
  }, []);

  useEffect(() => {
    const syncViewport = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      viewportRef.current = { w, h };
      const nextW = computeFrontWidth(w, h);
      setFrontWidth(nextW);
      setViewport((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
    };

    syncViewport();
    window.addEventListener('resize', syncViewport);

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncViewport)
        : null;
    ro?.observe(document.documentElement);

    return () => {
      window.removeEventListener('resize', syncViewport);
      ro?.disconnect();
    };
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  // Demand-driven spring physics & optional Auto Flow (idles at 0fps / 0% CPU when settled)
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let lastEmittedSnapped = Math.round(scrollXRef.current * 2);

    const tick = (now: number) => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const { minScroll, maxScroll } = getBounds(frontWidthRef.current);

      const isKeyGliding =
        keyScrollDirRef.current !== 0 &&
        !isChatOpenRef.current &&
        !isDocOpenRef.current &&
        !isDraggingRef.current;

      const isAutoFlowing =
        autoFlowRef.current && !isDraggingRef.current && !reducedMotion;

      if (isKeyGliding) {
        if (now - keyHoldStartRef.current > 140) {
          targetScrollXRef.current -= keyScrollDirRef.current * 980 * dt;
        }
      } else if (isAutoFlowing) {
        targetScrollXRef.current += autoDirectionRef.current * 92 * dt;
        if (targetScrollXRef.current <= minScroll + 20) {
          targetScrollXRef.current = minScroll + 20;
          autoDirectionRef.current = 1;
        } else if (targetScrollXRef.current >= maxScroll - 20) {
          targetScrollXRef.current = maxScroll - 20;
          autoDirectionRef.current = -1;
        }
      }

      const clampedTarget = clamp(targetScrollXRef.current, minScroll, maxScroll);
      targetScrollXRef.current = clampedTarget;

      const stiffness = isDraggingRef.current ? 190 : 48;
      const damping = isDraggingRef.current ? 24 : 13.5;
      const diff = clampedTarget - scrollXRef.current;
      const accel = diff * stiffness - velXRef.current * damping;

      velXRef.current += accel * dt;
      scrollXRef.current += velXRef.current * dt;

      const settled =
        Math.abs(diff) < 0.08 && Math.abs(velXRef.current) < 0.08;
      if (settled) {
        scrollXRef.current = clampedTarget;
        velXRef.current = 0;
      }

      const snapped = Math.round(scrollXRef.current * 2);
      if (snapped !== lastEmittedSnapped) {
        lastEmittedSnapped = snapped;
        setScrollX(scrollXRef.current);
      }

      if (
        !settled ||
        isDraggingRef.current ||
        isKeyGliding ||
        isAutoFlowing
      ) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const wake = () => {
      if (rafId !== 0 || document.hidden) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    wakeScrollLoopRef.current = wake;
    wake();

    const onVisibility = () => {
      if (!document.hidden && (autoFlowRef.current || isDraggingRef.current)) {
        wake();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      wakeScrollLoopRef.current = () => {};
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [getBounds, reducedMotion]);

  const glideToAnchor = useCallback(
    (anchorId: ScreenAnchorId) => {
      if (mainViewModeRef.current === 'dashboard') {
        setDashboardActiveAnchorId(anchorId);
        const targetEl = document.querySelector<HTMLElement>(
          `[data-dashboard-widget="${anchorId}"]`
        );
        targetEl?.scrollIntoView({
          behavior: reducedMotion ? 'auto' : 'smooth',
          block: 'start',
        });
        return;
      }
      const anchor = dynamicAnchorsRef.current.find((a) => a.id === anchorId);
      if (!anchor) return;
      const { minScroll, maxScroll } = getBounds(frontWidthRef.current);
      const desired = frontWidthRef.current / 2 - anchor.centerX;
      setAutoFlow(false);
      autoFlowRef.current = false;
      targetScrollXRef.current = clamp(desired, minScroll, maxScroll);
      wakeScrollLoopRef.current();
    },
    [getBounds, reducedMotion]
  );

  const stepScreen = useCallback(
    (direction: -1 | 1) => {
      if (mainViewModeRef.current === 'dashboard') {
        const anchors = dynamicAnchorsRef.current;
        if (anchors.length === 0) return;
        const currentIdx = anchors.findIndex(
          (a) => a.id === dashboardActiveAnchorId
        );
        const nextIdx = clamp(
          (currentIdx < 0 ? 0 : currentIdx) + direction,
          0,
          anchors.length - 1
        );
        glideToAnchor(anchors[nextIdx].id);
        return;
      }
      // Mobile (< 768px) spatial mode: advance strictly 1 card at a time, centered cleanly
      if (viewportRef.current.w < 768) {
        const anchors = dynamicAnchorsRef.current;
        if (anchors.length === 0) return;
        const currentCenter = frontWidthRef.current / 2 - targetScrollXRef.current;
        let closestIdx = 0;
        let bestDist = Infinity;
        for (let i = 0; i < anchors.length; i++) {
          const d = Math.abs(anchors[i].centerX - currentCenter);
          if (d < bestDist) {
            bestDist = d;
            closestIdx = i;
          }
        }
        const nextIdx = clamp(closestIdx + direction, 0, anchors.length - 1);
        glideToAnchor(anchors[nextIdx].id);
        return;
      }
      const { minScroll, maxScroll } = getBounds(frontWidthRef.current);
      setAutoFlow(false);
      autoFlowRef.current = false;
      const stepPx = 300;
      targetScrollXRef.current = clamp(
        targetScrollXRef.current - direction * stepPx,
        minScroll,
        maxScroll
      );
      wakeScrollLoopRef.current();
    },
    [getBounds, dashboardActiveAnchorId, glideToAnchor]
  );

  // Focus the configured start widget on login or mode switch (without changing widget order)
  const prevLoginForStartRef = useRef(isLoggedIn);
  const prevModeForStartRef = useRef<MainViewMode>(mainViewMode);
  useEffect(() => {
    const justLoggedIn = !prevLoginForStartRef.current && isLoggedIn;
    const modeChanged = prevModeForStartRef.current !== mainViewMode;
    prevLoginForStartRef.current = isLoggedIn;
    prevModeForStartRef.current = mainViewMode;

    if (!isLoggedIn || (!justLoggedIn && !modeChanged)) return;
    if (mainViewMode !== 'spatial') return;
    const targetStartId = appliedLayoutPrefs.spatial.startWidgetId;
    const raf = window.requestAnimationFrame(() => {
      glideToAnchor(targetStartId);
    });
    return () => window.cancelAnimationFrame(raf);
  }, [isLoggedIn, mainViewMode, appliedLayoutPrefs, glideToAnchor]);

  // Instant apply: switch main view mode immediately and persist per user
  const handleSelectViewModeImmediate = useCallback(
    (nextMode: MainViewMode) => {
      if (nextMode === mainViewMode) return;
      if (nextMode === 'dashboard') {
        setAutoFlow(false);
        autoFlowRef.current = false;
      }
      setIsDashboardEditing(false);
      setDashboardEditDraft(null);
      setMainViewMode(nextMode);
      mainViewModeRef.current = nextMode;

      const saveRes = saveUserLayoutPreferences(
        currentUserRecord.id,
        nextMode,
        appliedLayoutPrefs
      );
      if (!saveRes.ok && saveRes.errorMessage) {
        setLayoutStorageNotice(saveRes.errorMessage);
      }
    },
    [mainViewMode, appliedLayoutPrefs, currentUserRecord.id]
  );

  // Instant apply: update active mode's widget order / visibility / start widget immediately
  const handleUpdateActiveModeLayoutImmediate = useCallback(
    (nextModeConfig: ViewModeLayoutConfig) => {
      const mode = mainViewMode;
      const startChanged =
        appliedLayoutPrefs[mode].startWidgetId !== nextModeConfig.startWidgetId;

      const nextPrefs: MainLayoutPreferences = {
        ...appliedLayoutPrefs,
        [mode]: {
          widgets: nextModeConfig.widgets.map((w) => ({ ...w })),
          startWidgetId: nextModeConfig.startWidgetId,
        },
      };

      setAppliedLayoutPrefs(nextPrefs);
      const saveRes = saveUserLayoutPreferences(
        currentUserRecord.id,
        mode,
        nextPrefs
      );
      if (!saveRes.ok && saveRes.errorMessage) {
        setLayoutStorageNotice(saveRes.errorMessage);
      }

      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          if (startChanged) {
            glideToAnchor(nextModeConfig.startWidgetId);
          } else if (mode === 'spatial') {
            wakeScrollLoopRef.current();
          }
        });
      });
    },
    [mainViewMode, appliedLayoutPrefs, currentUserRecord.id, glideToAnchor]
  );

  // Reload per-user layout preferences whenever active user ID changes (isolated per account)
  const loadedLayoutUserIdRef = useRef<string>('current-user');
  useEffect(() => {
    if (loadedLayoutUserIdRef.current === currentUserRecord.id) return;
    loadedLayoutUserIdRef.current = currentUserRecord.id;
    const loaded = loadUserLayoutPreferences(
      currentUserRecord.id,
      accessibleWidgetIds
    );
    setAppliedLayoutPrefs(loaded.preferences);
    setMainViewMode(loaded.viewMode);
    mainViewModeRef.current = loaded.viewMode;
    setIsDashboardEditing(false);
    setDashboardEditDraft(null);
  }, [currentUserRecord.id, accessibleWidgetIds]);

  // Auto-dismiss layout storage notice after 5s
  useEffect(() => {
    if (!layoutStorageNotice) return;
    const t = window.setTimeout(() => setLayoutStorageNotice(null), 5000);
    return () => window.clearTimeout(t);
  }, [layoutStorageNotice]);

  // Phase 3: Dashboard direct widget edit mode handlers
  const handleEnterDashboardEdit = useCallback(() => {
    setOpenPopover(null);
    setDashboardEditDraft({
      widgets: appliedLayoutPrefs.dashboard.widgets.map((w) => ({ ...w })),
      startWidgetId: appliedLayoutPrefs.dashboard.startWidgetId,
    });
    setIsDashboardEditing(true);
  }, [appliedLayoutPrefs.dashboard]);

  const handleCancelDashboardEdit = useCallback(() => {
    setDashboardEditDraft(null);
    setIsDashboardEditing(false);
    setResetConfirmContext(null);
  }, []);

  const handleCompleteDashboardEdit = useCallback(() => {
    if (!dashboardEditDraft) {
      setIsDashboardEditing(false);
      return;
    }
    const nextPrefs: MainLayoutPreferences = {
      spatial: {
        widgets: appliedLayoutPrefs.spatial.widgets.map((w) => ({ ...w })),
        startWidgetId: appliedLayoutPrefs.spatial.startWidgetId,
      },
      dashboard: {
        widgets: dashboardEditDraft.widgets.map((w) => ({ ...w })),
        startWidgetId: dashboardEditDraft.startWidgetId,
      },
    };
    setAppliedLayoutPrefs(nextPrefs);
    setDashboardEditDraft(null);
    setIsDashboardEditing(false);

    const saveRes = saveUserLayoutPreferences(
      currentUserRecord.id,
      mainViewMode,
      nextPrefs
    );
    if (!saveRes.ok && saveRes.errorMessage) {
      setLayoutStorageNotice(saveRes.errorMessage);
    }
  }, [
    dashboardEditDraft,
    appliedLayoutPrefs.spatial,
    currentUserRecord.id,
    mainViewMode,
  ]);

  const handleReorderDashboardWidgets = useCallback(
    (fromId: ScreenAnchorId, toId: ScreenAnchorId) => {
      if (fromId === toId) return;
      setDashboardEditDraft((prev) => {
        if (!prev) return prev;
        const list = [...prev.widgets];
        const fromIdx = list.findIndex((w) => w.id === fromId);
        const toIdx = list.findIndex((w) => w.id === toId);
        if (fromIdx < 0 || toIdx < 0) return prev;
        const [moved] = list.splice(fromIdx, 1);
        list.splice(toIdx, 0, moved);
        return { ...prev, widgets: list };
      });
    },
    []
  );

  const handleMoveDashboardWidget = useCallback(
    (id: ScreenAnchorId, direction: -1 | 1) => {
      setDashboardEditDraft((prev) => {
        if (!prev) return prev;
        const accessibleSet = new Set(accessibleWidgetIds);
        const visibleIndices = prev.widgets
          .map((w, idx) => (w.visible && accessibleSet.has(w.id) ? idx : -1))
          .filter((idx) => idx >= 0);
        const currentPos = visibleIndices.findIndex(
          (idx) => prev.widgets[idx].id === id
        );
        const targetPos = currentPos + direction;
        if (
          currentPos < 0 ||
          targetPos < 0 ||
          targetPos >= visibleIndices.length
        ) {
          return prev;
        }
        const fromIdx = visibleIndices[currentPos];
        const toIdx = visibleIndices[targetPos];
        const list = [...prev.widgets];
        const [moved] = list.splice(fromIdx, 1);
        list.splice(toIdx, 0, moved);
        return { ...prev, widgets: list };
      });
    },
    [accessibleWidgetIds]
  );

  const handleResizeDashboardWidget = useCallback(
    (id: ScreenAnchorId, size: DashboardWidgetSize) => {
      const meta = MAIN_WIDGET_REGISTRY.find((w) => w.id === id);
      if (meta && !meta.allowedDashboardSizes.includes(size)) return;
      setDashboardEditDraft((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          widgets: prev.widgets.map((w) =>
            w.id === id ? { ...w, size } : w
          ),
        };
      });
    },
    []
  );

  const handleToggleDashboardWidgetVisibility = useCallback(
    (id: ScreenAnchorId) => {
      const accessibleSet = new Set(accessibleWidgetIds);
      setDashboardEditDraft((prev) => {
        if (!prev) return prev;
        const target = prev.widgets.find((w) => w.id === id);
        if (!target) return prev;
        if (target.visible) {
          const visibleAccessibleCount = prev.widgets.filter(
            (w) => w.visible && accessibleSet.has(w.id)
          ).length;
          if (visibleAccessibleCount <= 1) {
            setLayoutStorageNotice('최소 1개 이상의 위젯은 표시되어야 합니다.');
            return prev;
          }
        }
        return {
          ...prev,
          widgets: prev.widgets.map((w) =>
            w.id === id ? { ...w, visible: !w.visible } : w
          ),
        };
      });
    },
    [accessibleWidgetIds]
  );

  const hiddenDashboardWidgetIds = useMemo<ScreenAnchorId[]>(() => {
    if (!isDashboardEditing || !dashboardEditDraft) return [];
    const accessibleSet = new Set(accessibleWidgetIds);
    return dashboardEditDraft.widgets
      .filter((w) => !w.visible && accessibleSet.has(w.id))
      .map((w) => w.id);
  }, [isDashboardEditing, dashboardEditDraft, accessibleWidgetIds]);

  const activeDashboardModule: DashboardSidebarModuleId = useMemo(() => {
    if (isIntegratedSearchOpen) return 'integrated-search';
    if (activeFolder) return 'docs-folder';
    if (isBoardExplorerOpen) return 'board';
    if (isProjectShuffleOpen) return 'projects';
    if (isPartnerGalleryOpen) return 'partners';
    if (isUserHierarchyOpen) return 'users';
    if (isDocAutoGenOpen) return 'doc-autogen';
    if (isReportWriterOpen) return 'report-writer';
    return 'home';
  }, [
    isIntegratedSearchOpen,
    activeFolder,
    isBoardExplorerOpen,
    isProjectShuffleOpen,
    isPartnerGalleryOpen,
    isUserHierarchyOpen,
    isDocAutoGenOpen,
    isReportWriterOpen,
  ]);

  const handleSelectDashboardModule = useCallback(
    (moduleId: DashboardSidebarModuleId) => {
      setOpenPopover(null);
      setIsDashboardEditing(false);
      setDashboardEditDraft(null);
      setSelectedDocument(null);
      setIsRecentDocsOpen(false);
      setActiveFolder(null);
      setIsIntegratedSearchOpen(false);
      setIsBoardExplorerOpen(false);
      setIsProjectShuffleOpen(false);
      setIsPartnerGalleryOpen(false);
      setIsUserHierarchyOpen(false);
      setIsDocAutoGenOpen(false);
      setIsReportWriterOpen(false);

      if (moduleId === 'integrated-search') setIsIntegratedSearchOpen(true);
      else if (moduleId === 'docs-folder') setActiveFolder('all');
      else if (moduleId === 'board') setIsBoardExplorerOpen(true);
      else if (moduleId === 'projects') setIsProjectShuffleOpen(true);
      else if (moduleId === 'partners') setIsPartnerGalleryOpen(true);
      else if (moduleId === 'users') setIsUserHierarchyOpen(true);
      else if (moduleId === 'doc-autogen') setIsDocAutoGenOpen(true);
      else if (moduleId === 'report-writer') setIsReportWriterOpen(true);
    },
    []
  );

  const handleConfirmResetLayout = useCallback(() => {
    if (!resetConfirmContext) return;
    const { source, mode } = resetConfirmContext;
    const defaultModeConfig = createDefaultViewModeLayoutConfig(mode);
    if (source === 'settings') {
      const nextPrefs: MainLayoutPreferences = {
        ...appliedLayoutPrefs,
        [mode]: defaultModeConfig,
      };
      setAppliedLayoutPrefs(nextPrefs);
      const saveRes = saveUserLayoutPreferences(
        currentUserRecord.id,
        mainViewMode,
        nextPrefs
      );
      if (!saveRes.ok && saveRes.errorMessage) {
        setLayoutStorageNotice(saveRes.errorMessage);
      }
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
          glideToAnchor(defaultModeConfig.startWidgetId);
        });
      });
    } else if (source === 'dashboard-edit') {
      // Only resets edit draft so clicking '취소' before '편집 완료' still restores pre-edit layout
      setDashboardEditDraft(defaultModeConfig);
    }
    setResetConfirmContext(null);
  }, [
    resetConfirmContext,
    appliedLayoutPrefs,
    currentUserRecord.id,
    mainViewMode,
    glideToAnchor,
  ]);

  const resetHeroCornerView = useCallback(() => {
    setAutoFlow(false);
    autoFlowRef.current = false;
    setOrbPos(null);
    if (mainViewModeRef.current === 'dashboard') {
      glideToAnchor('search');
      return;
    }
    targetScrollXRef.current = INITIAL_SCROLL_X;
    wakeScrollLoopRef.current();
  }, [INITIAL_SCROLL_X, glideToAnchor]);

  useEffect(() => {
    const onWheel = (e: WheelEvent) => {
      if (
        mainViewModeRef.current === 'dashboard' ||
        isChatOpenRef.current ||
        isDocOpenRef.current
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-chat-mini], [data-ui-chrome]')) {
        return;
      }
      const scrollArea = target?.closest('[data-scroll-area]') as HTMLElement | null;
      if (scrollArea && Math.abs(e.deltaY) >= Math.abs(e.deltaX)) {
        const hasVerticalOverflow =
          scrollArea.scrollHeight > scrollArea.clientHeight + 2;
        const canScrollInDirection =
          hasVerticalOverflow &&
          (e.deltaY > 0
            ? scrollArea.scrollTop + scrollArea.clientHeight <
              scrollArea.scrollHeight - 1
            : scrollArea.scrollTop > 1);
        if (canScrollInDirection) {
          return;
        }
      }
      const dominant =
        Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (Math.abs(dominant) < 1) return;
      e.preventDefault();
      const { minScroll, maxScroll } = getBounds(frontWidthRef.current);
      setAutoFlow(false);
      autoFlowRef.current = false;
      targetScrollXRef.current = clamp(
        targetScrollXRef.current - dominant * 1.15,
        minScroll,
        maxScroll
      );
      wakeScrollLoopRef.current();
    };

    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [getBounds]);

  useEffect(() => {
    const isEditableElement = (el: HTMLElement | null): boolean => {
      if (!el) return false;
      const tag = el.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        const inputEl = el as HTMLInputElement | HTMLTextAreaElement;
        // Allow left/right widget sliding while mini AI chat input is focused & empty
        if (inputEl.closest('[data-chat-mini]') && inputEl.value.length === 0) {
          return false;
        }
        return true;
      }
      if (tag === 'SELECT') return true;
      if (el.isContentEditable) return true;
      return Boolean(el.closest('[contenteditable="true"]'));
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      if (
        mainViewModeRef.current === 'dashboard' ||
        isChatOpenRef.current ||
        isDocOpenRef.current
      ) {
        keyScrollDirRef.current = 0;
        return;
      }
      const activeEl =
        (e.target as HTMLElement | null) ??
        (document.activeElement as HTMLElement | null);
      if (isEditableElement(activeEl)) return;

      e.preventDefault();
      const dir: -1 | 1 = e.key === 'ArrowRight' ? 1 : -1;

      if (!e.repeat || keyScrollDirRef.current !== dir) {
        keyScrollDirRef.current = dir;
        keyHoldStartRef.current = performance.now();
        stepScreen(dir);
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && keyScrollDirRef.current === 1) {
        keyScrollDirRef.current = 0;
      } else if (e.key === 'ArrowLeft' && keyScrollDirRef.current === -1) {
        keyScrollDirRef.current = 0;
      }
    };

    const onBlur = () => {
      keyScrollDirRef.current = 0;
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [stepScreen]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      mainViewModeRef.current === 'dashboard' ||
      isChatOpenRef.current ||
      isDocOpenRef.current
    ) {
      return;
    }
    if (e.pointerType !== 'touch' && e.button !== 0) return;
    const targetEl = e.target as HTMLElement;
    if (
      targetEl.closest(
        'button, input, textarea, select, label, a, form, [data-ui-chrome]'
      )
    ) {
      return;
    }
    // Blur mini chat input when interacting with the spatial stage so arrow keys work seamlessly
    const focusedEl = document.activeElement as HTMLElement | null;
    if (focusedEl?.closest('[data-chat-mini]')) {
      focusedEl.blur();
    }
    isDraggingRef.current = true;
    dragStartXRef.current = e.clientX;
    dragStartYRef.current = e.clientY;
    dragStartScrollRef.current = targetScrollXRef.current;
    dragInScrollAreaRef.current = Boolean(targetEl.closest('[data-scroll-area]'));
    dragAxisRef.current = 'none';
    dragPointerIdRef.current = e.pointerId;
    dragCapturedRef.current = false;
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (mainViewModeRef.current === 'dashboard') return;
    if (
      !reducedMotion &&
      !isDocOpenRef.current &&
      !isChatOpenRef.current &&
      e.pointerType !== 'touch' &&
      viewportRef.current.w >= 768
    ) {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      tiltUpdaterRef.current?.(nx);
    }

    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragStartXRef.current;
    const dy = e.clientY - dragStartYRef.current;

    if (dragAxisRef.current === 'none') {
      const threshold = e.pointerType === 'touch' ? 7 : 6;
      if (Math.abs(dx) < threshold && Math.abs(dy) < threshold) return;
      if (dragInScrollAreaRef.current && Math.abs(dy) > Math.abs(dx)) {
        dragAxisRef.current = 'y';
        isDraggingRef.current = false;
        return;
      }
      dragAxisRef.current = 'x';
      setAutoFlow(false);
      autoFlowRef.current = false;
      if (
        e.pointerType !== 'touch' &&
        !dragCapturedRef.current &&
        dragPointerIdRef.current === e.pointerId
      ) {
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
          dragCapturedRef.current = true;
        } catch {
          // ignore pointer capture failures
        }
      }
    }
    if (dragAxisRef.current !== 'x') return;

    const { w, h } = viewportRef.current;
    const mobileScale =
      w < 768
        ? Math.min(1, Math.max(0.62, Math.min((w - 18) / 476, (h - 196) / 435)))
        : 1;
    const gain = w < 768 ? 1.15 / mobileScale : 1.25;
    const { minScroll, maxScroll } = getBounds(frontWidthRef.current);
    targetScrollXRef.current = clamp(
      dragStartScrollRef.current + dx * gain,
      minScroll,
      maxScroll
    );
    wakeScrollLoopRef.current();
  };

  const handleStagePointerUp = () => {
    const wasHorizontalDrag = dragAxisRef.current === 'x';
    const startScroll = dragStartScrollRef.current;
    isDraggingRef.current = false;
    dragAxisRef.current = 'none';
    dragPointerIdRef.current = null;
    dragCapturedRef.current = false;

    // Mobile (< 768px) spatial mode: snap cleanly to a single centered card on swipe release
    if (
      wasHorizontalDrag &&
      mainViewModeRef.current === 'spatial' &&
      viewportRef.current.w < 768
    ) {
      const anchors = dynamicAnchorsRef.current;
      if (anchors.length === 0) return;
      const startCenter = frontWidthRef.current / 2 - startScroll;
      const currentCenter = frontWidthRef.current / 2 - targetScrollXRef.current;

      const findClosestIdx = (centerPos: number) => {
        let idx = 0;
        let best = Infinity;
        for (let i = 0; i < anchors.length; i++) {
          const d = Math.abs(anchors[i].centerX - centerPos);
          if (d < best) {
            best = d;
            idx = i;
          }
        }
        return idx;
      };

      const startIdx = findClosestIdx(startCenter);
      const nearestIdx = findClosestIdx(currentCenter);
      const deltaScroll = targetScrollXRef.current - startScroll;

      let targetIdx = nearestIdx;
      // Short decisive flick (> 48px) advances/retreats by 1 card even if not past midpoint
      if (targetIdx === startIdx && Math.abs(deltaScroll) > 48) {
        const swipeDir = deltaScroll < 0 ? 1 : -1;
        targetIdx = clamp(startIdx + swipeDir, 0, anchors.length - 1);
      }
      glideToAnchor(anchors[targetIdx].id);
    }
  };

  const updateState = useCallback((patch: Partial<BedroomState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        'dseeker_favorite_partners_v1',
        JSON.stringify(favoritePartnerIds)
      );
    } catch {
      // ignore storage errors
    }
  }, [favoritePartnerIds]);

  useEffect(() => {
    try {
      localStorage.setItem(
        'dseeker_favorite_projects_v1',
        JSON.stringify(favoriteProjectIds)
      );
    } catch {
      // ignore storage errors
    }
  }, [favoriteProjectIds]);

  const toggleFavoritePartner = useCallback((partnerId: string) => {
    setFavoritePartnerIds((prev) =>
      prev.includes(partnerId)
        ? prev.filter((id) => id !== partnerId)
        : [partnerId, ...prev]
    );
  }, []);

  const toggleFavoriteProject = useCallback((projectId: string) => {
    setFavoriteProjectIds((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [projectId, ...prev]
    );
  }, []);

  const handleCreateFolder = useCallback(
    (parentId: string, name: string, colorIndex: number): CustomFolderNode => {
      const next: CustomFolderNode = {
        id: `cf-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        name,
        parentId,
        colorIndex,
      };
      setCustomFolders((prev) => [...prev, next]);
      return next;
    },
    []
  );

  const handleUploadFiles = useCallback(
    (files: FileList, targetFolderId?: string) => {
      const today = new Date();
      const dateStr = `${today.getFullYear()}-${String(
        today.getMonth() + 1
      ).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

      const formatBytes = (bytes: number): string => {
        if (bytes >= 1024 * 1024) {
          return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
        }
        return `${Math.max(1, Math.round(bytes / 1024))} KB`;
      };

      const detectFormat = (name: string): DocumentFileFormat => {
        const ext = name.split('.').pop()?.toLowerCase() ?? '';
        if (ext === 'pptx' || ext === 'ppt') return 'PPTX';
        if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') return 'XLSX';
        if (ext === 'hwp' || ext === 'hwpx') return 'HWP';
        if (ext === 'docx' || ext === 'doc') return 'DOCX';
        return 'PDF';
      };

      const created: ArchiveDocument[] = Array.from(files).map((file, idx) => {
        const format = detectFormat(file.name);
        const cleanTitle = file.name.replace(/\.[^.]+$/, '') || file.name;
        const sizeLabel = formatBytes(file.size);
        return {
          id: `doc-up-${Date.now()}-${idx}`,
          title: cleanTitle,
          author: '사용자',
          content: `빠른 업로드로 등록된 ${format} 문서 (${sizeLabel})`,
          docType: '기타산출물',
          date: dateStr,
          minPermission: state.permissionLevel,
          fileFormat: format,
          fileSize: sizeLabel,
          fileName: file.name,
          summary: `빠른 업로드 위젯을 통해 등록된 파일「${file.name}」입니다. 현재 권한 등급(Lv.${state.permissionLevel}) 이상의 사용자에게 열람 및 AI 출처 검색이 허용됩니다.`,
          project: 'ICT 스마트 공간 고도화 프로젝트',
          department: 'ICT수행팀',
          division: 'ICT사업본부',
          docCode: `DOC-USR-${today.getFullYear()}-${String(
            Math.floor(100 + Math.random() * 899)
          )}`,
          isUserUpload: true,
          customFolderId: targetFolderId,
          previewSections: [
            {
              heading: '1. 업로드 파일 기본 정보',
              body: `파일명 ${file.name} (${sizeLabel})이 사용자 폴더에 안전하게 등록되었습니다.`,
              table: {
                headers: ['항목', '내용'],
                rows: [
                  ['원본 파일명', file.name],
                  ['파일 형식', format],
                  ['파일 크기', sizeLabel],
                  ['등록 일자', dateStr],
                  ['열람 권한', `Lv.${state.permissionLevel} 이상`],
                ],
              },
            },
          ],
        };
      });

      if (created.length === 0) return;
      setDocuments((prev) => [...created, ...prev]);
      const newNotifications: NotificationItem[] = created.map((doc) => ({
        id: `noti-${doc.id}`,
        type: 'upload',
        title: '새 문서 등록',
        fileName: doc.fileName,
        actor: '안현정',
        date: dateStr,
        unread: true,
      }));
      setNotifications((prev) => [...newNotifications, ...prev]);
      const label =
        created.length === 1
          ? `${created[0].title} 등록됨`
          : `${created.length}개 파일 등록됨`;
      setRecentUploadName(label);
      window.setTimeout(() => {
        setRecentUploadName((curr) => (curr === label ? null : curr));
      }, 3600);
    },
    [state.permissionLevel]
  );

  const handleQuickUploadDrop = useCallback((files: FileList) => {
    const arr = Array.from(files);
    if (arr.length === 0) return;
    setOpenPopover(null);
    setAutoFlow(false);
    autoFlowRef.current = false;
    setQuickUploadFiles(arr);
  }, []);

  const handleConfirmQuickUploadRegister = useCallback(
    (payload: QuickUploadRegisterPayload) => {
      if (payload.items.length === 0) return;
      const today = new Date();
      const dateStr = `${today.getFullYear()}-${String(
        today.getMonth() + 1
      ).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const ccSummary =
        [...payload.ccTeams, ...payload.ccUsers].join(', ') || '참조 없음';
      const classLabel =
        payload.classificationMode === 'auto' ? 'AI 자동 분류' : '수동 분류';

      // Align registration reference orgs/users with post-registration DocumentScopeDrawer policy
      const resolvedAllowedOrgScopes = Array.from(
        new Set(
          payload.ccTeams
            .map((orgName) => {
              const trimmed = orgName.trim();
              const matched = ORG_SCOPE_OPTIONS.find(
                (opt) =>
                  opt.label === trimmed ||
                  opt.team === trimmed ||
                  (opt.type === '본부/실' && opt.department === trimmed)
              );
              return matched?.id ?? null;
            })
            .filter((id): id is string => Boolean(id))
        )
      );
      const resolvedAllowedUserIds = Array.from(
        new Set(
          payload.ccUsers
            .map((userName) => {
              const trimmed = userName.trim();
              const matched = users.find((u) => u.name === trimmed);
              return matched?.id ?? null;
            })
            .filter((id): id is string => Boolean(id))
        )
      );

      const created: ArchiveDocument[] = payload.items.map((item, idx) => ({
        id: `doc-up-${Date.now()}-${idx}`,
        title: item.displayTitle,
        author: currentUserRecord.name,
        content: `[${payload.accessScopeLabel} · ${classLabel}] ${item.docTypes.join(', ')} (${item.sizeLabel})`,
        docType: item.docType,
        docTypes: item.docTypes,
        date: dateStr,
        visibilityScope: payload.accessScope,
        minPermission: payload.minPermission,
        allowedOrgScopes:
          payload.accessScope === 'company' ? [] : resolvedAllowedOrgScopes,
        allowedUserIds:
          payload.accessScope === 'company' ? [] : resolvedAllowedUserIds,
        blockedOrgScopes: [],
        blockedUserIds: [],
        fileFormat: item.format,
        fileSize: item.sizeLabel,
        fileName: item.fileName,
        summary: `빠른 업로드를 통해 등록된 ${item.format} 문서「${item.displayTitle}」입니다. 접근 범위는 ${payload.accessScopeLabel}(${payload.accessScopeDetail}), 분류 방식은 ${classLabel}로 지정되었습니다.`,
        project: item.project,
        department: currentUserRecord.team || currentUserRecord.department,
        division: currentUserRecord.department,
        docCode: `DOC-USR-${today.getFullYear()}-${String(
          Math.floor(100 + Math.random() * 899)
        )}`,
        isUserUpload: true,
        previewSections: [
          {
            heading: '1. 등록 문서 기본 정보',
            body: `파일명 ${item.fileName} (${item.sizeLabel})이 ${payload.accessScopeLabel}(${payload.accessScopeDetail}) 범위로 등록되었습니다.`,
            table: {
              headers: ['항목', '설정 내용'],
              rows: [
                ['문서 제목', item.displayTitle],
                ['원본 파일명', item.fileName],
                ['문서 유형', item.docTypes.join(', ')],
                ['연결 프로젝트', item.project],
                ['접근 범위', `${payload.accessScopeLabel} (${payload.accessScopeDetail})`],
                ['참조 대상', ccSummary],
                ['분류 방식', classLabel],
                ['작성자 / 귀속 본부', '안현정 (AX 연구소)'],
                ['등록 일자', dateStr],
              ],
            },
          },
        ],
      }));

      setDocuments((prev) => [...created, ...prev]);
      const newNotifications: NotificationItem[] = created.map((doc) => ({
        id: `noti-${doc.id}`,
        type: 'upload',
        title: '새 문서 등록',
        fileName: doc.fileName,
        actor: '안현정',
        date: dateStr,
        unread: true,
      }));
      setNotifications((prev) => [...newNotifications, ...prev]);
      const label =
        created.length === 1
          ? `${created[0].title} 등록됨`
          : `${created.length}개 문서 등록됨`;
      setRecentUploadName(label);
      window.setTimeout(() => {
        setRecentUploadName((curr) => (curr === label ? null : curr));
      }, 3600);
    },
    [users, currentUserRecord]
  );

  const handleRegisterProposalDoc = useCallback(
    (input: RegisterProposalDocInput) => {
      const today = new Date();
      const dateStr = `${today.getFullYear()}-${String(
        today.getMonth() + 1
      ).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
      const cleanTitle = input.title.trim() || '자동 생성 제안서';
      const safeFileName = `${cleanTitle.replace(/[\\/:*?"<>|]/g, '_')}.pptx`;
      const sizeMb = Math.max(1.2, +(input.slideCount * 0.45).toFixed(1));
      const sizeLabel = `${sizeMb} MB`;
      const docId = `doc-prop-${Date.now()}`;
      const sectionLines = input.sections
        .map(
          (s) =>
            `${String(s.order).padStart(2, '0')}. ${s.sectionTitle} — ${s.slideTitle} (${s.sourceFile})`
        )
        .join('\n');

      const newDoc: ArchiveDocument = {
        id: docId,
        title: cleanTitle,
        author: '안현정',
        content: `${input.summary}\n\n[구성 장표 ${input.slideCount}장]\n${sectionLines}`,
        docType: input.docType || '제안서',
        docTypes: Array.from(new Set([input.docType || '제안서', '제안서'])),
        date: dateStr,
        minPermission: input.minPermission,
        fileFormat: 'PPTX',
        fileSize: sizeLabel,
        fileName: safeFileName,
        summary: input.summary,
        project: input.clientName?.trim() || '자동 생성 제안서',
        department: 'AX 연구소',
        division: 'AX 연구소',
        docCode: `DOC-PRP-${today.getFullYear()}-${String(
          Math.floor(100 + Math.random() * 899)
        )}`,
        isUserUpload: true,
        previewSections: [
          {
            heading: '1. 제안서 기본 정보',
            body: input.summary,
            table: {
              headers: ['항목', '내용'],
              rows: [
                ['제안서명', cleanTitle],
                ['발주처 / 대상', input.clientName?.trim() || '자동 분석'],
                ['사업 유형', input.projectType || '제안서'],
                ['총 장표 수', `${input.slideCount}장 (PPTX)`],
                ['작성자 / 소속', '안현정 (AX 연구소)'],
                ['열람 권한', `Lv.${input.minPermission} 이상`],
                ['등록 일자', dateStr],
              ],
            },
          },
          {
            heading: `2. 최종 구성안 (${input.sections.length}개 목차 · ${input.slideCount}장)`,
            body: '제안서 생성 스튜디오에서 확정된 장표별 구성 내역과 적합도 점수입니다.',
            table: {
              headers: ['순번', '목차', '대표 장표', '참고 원본', '적합도'],
              rows: input.sections.map((sec) => [
                String(sec.order).padStart(2, '0'),
                sec.sectionTitle,
                sec.slideTitle,
                sec.sourceFile,
                sec.score.toFixed(2),
              ]),
            },
          },
        ],
      };

      setDocuments((prev) => [newDoc, ...prev]);
      const newNoti: NotificationItem = {
        id: `noti-${docId}`,
        type: 'upload',
        title: '새 문서 등록',
        fileName: safeFileName,
        actor: '안현정',
        date: dateStr,
        unread: true,
      };
      setNotifications((prev) => [newNoti, ...prev]);

      const toastLabel = `${cleanTitle} 등록됨`;
      setRecentUploadName(toastLabel);
      window.setTimeout(() => {
        setRecentUploadName((curr) => (curr === toastLabel ? null : curr));
      }, 3600);
    },
    []
  );

  const handleUpdateBoard = useCallback((patch: Partial<BoardWidgetState>) => {
    setBoardState((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleAddBoardPost = useCallback(
    (
      category: BoardCategory,
      title: string,
      content: string,
      isAnonymous?: boolean
    ) => {
      const now = new Date();
      const mm = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const effectiveAnonymous =
        canBoardCategoryBeAnonymous(category) && Boolean(isAnonymous);
      const newPost: BoardPost = {
        id: `post-${Date.now()}`,
        category,
        title,
        content,
        // Anonymous posts never store real author name in the display field
        author: effectiveAnonymous ? '익명' : currentUserRecord.name,
        authorId: currentUserRecord.id,
        isAnonymous: effectiveAnonymous,
        date: `${mm}-${dd}`,
        views: 1,
        pinned: category === '공지',
        bookmarked: false,
        comments: [],
      };
      setBoardState((prev) => {
        const nextPosts = [newPost, ...prev.posts];
        writeJsonStorage(BOARD_POSTS_STORAGE_KEY, nextPosts);
        return {
          ...prev,
          posts: nextPosts,
          currentPage: 1,
          isComposing: false,
          editingPostId: null,
          draftTitle: '',
          draftContent: '',
          draftAnonymous: false,
          selectedPostId: null,
        };
      });
    },
    [currentUserRecord.id, currentUserRecord.name]
  );

  const handleUpdateBoardPost = useCallback(
    (
      postId: string,
      category: BoardCategory,
      title: string,
      content: string,
      isAnonymous?: boolean
    ) => {
      const effectiveAnonymous =
        canBoardCategoryBeAnonymous(category) && Boolean(isAnonymous);
      setBoardState((prev) => {
        const target = prev.posts.find((p) => p.id === postId);
        if (!target) return prev;
        const isOwner =
          target.authorId === currentUserRecord.id ||
          (!target.authorId && target.author === '나');
        if (!isOwner) return prev;

        const nextPosts = prev.posts.map((p) =>
          p.id === postId
            ? {
                ...p,
                category,
                title,
                content,
                pinned: category === '공지',
                isAnonymous: effectiveAnonymous,
                author: effectiveAnonymous ? '익명' : currentUserRecord.name,
              }
            : p
        );
        writeJsonStorage(BOARD_POSTS_STORAGE_KEY, nextPosts);
        return {
          ...prev,
          posts: nextPosts,
          isComposing: false,
          editingPostId: null,
          draftTitle: '',
          draftContent: '',
          draftAnonymous: false,
          selectedPostId: postId,
        };
      });
    },
    [currentUserRecord.id, currentUserRecord.name]
  );

  const handleDeleteBoardPost = useCallback(
    (postId: string) => {
      setBoardState((prev) => {
        const target = prev.posts.find((p) => p.id === postId);
        if (!target) return prev;
        const isOwner =
          target.authorId === currentUserRecord.id ||
          (!target.authorId && target.author === '나');
        if (!isOwner) return prev;

        const nextPosts = prev.posts.filter((p) => p.id !== postId);
        writeJsonStorage(BOARD_POSTS_STORAGE_KEY, nextPosts);
        return {
          ...prev,
          posts: nextPosts,
          selectedPostId:
            prev.selectedPostId === postId ? null : prev.selectedPostId,
          isComposing:
            prev.editingPostId === postId ? false : prev.isComposing,
          editingPostId:
            prev.editingPostId === postId ? null : prev.editingPostId,
        };
      });
    },
    [currentUserRecord.id]
  );

  const handleToggleBoardBookmark = useCallback((postId: string) => {
    setBoardState((prev) => ({
      ...prev,
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, bookmarked: !p.bookmarked } : p
      ),
    }));
  }, []);

  const handleOpenBoardPost = useCallback((postId: string) => {
    setBoardState((prev) => ({
      ...prev,
      selectedPostId: postId,
      isComposing: false,
      draftComment: '',
      posts: prev.posts.map((p) =>
        p.id === postId ? { ...p, views: p.views + 1 } : p
      ),
    }));
  }, []);

  const handleAddBoardComment = useCallback((postId: string, text: string) => {
    const now = new Date();
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    setBoardState((prev) => ({
      ...prev,
      draftComment: '',
      myCommentCount: prev.myCommentCount + 1,
      posts: prev.posts.map((p) =>
        p.id === postId
          ? {
              ...p,
              comments: [
                ...p.comments,
                {
                  id: `cm-${Date.now()}`,
                  author: '나',
                  date: `${mm}-${dd}`,
                  text,
                },
              ],
            }
          : p
      ),
    }));
  }, []);

  const frontCenterInRibbon = frontWidth / 2 - scrollX;
  let activeAnchorId: ScreenAnchorId = dynamicAnchors[0]?.id ?? 'search';
  let minDist = Infinity;
  for (const anchor of dynamicAnchors) {
    const d = Math.abs(anchor.centerX - frontCenterInRibbon);
    if (d < minDist) {
      minDist = d;
      activeAnchorId = anchor.id;
    }
  }

  const isMobileViewport = viewport.w < 768;
  const isMobileSearchActive = isMobileViewport && isMobileSearchOpen;
  const isTopSearchExpanded = isMobileViewport
    ? isMobileSearchOpen
    : isTopSearchHovered || isTopSearchFocused;

  useEffect(() => {
    if (!isMobileViewport) {
      setIsMobileSearchOpen(false);
      return;
    }
    if (!isMobileSearchOpen) return;
    const handlePointerDownOutside = (e: PointerEvent) => {
      const formEl = topSearchFormRef.current;
      if (formEl && !formEl.contains(e.target as Node)) {
        setIsMobileSearchOpen(false);
        setIsTopSearchFocused(false);
        topSearchInputRef.current?.blur();
      }
    };
    document.addEventListener('pointerdown', handlePointerDownOutside, true);
    return () => {
      document.removeEventListener(
        'pointerdown',
        handlePointerDownOutside,
        true
      );
    };
  }, [isMobileViewport, isMobileSearchOpen]);

  const openIntegratedSearchModal = useCallback(() => {
    if (searchExpandTimerRef.current !== null) {
      window.clearTimeout(searchExpandTimerRef.current);
      searchExpandTimerRef.current = null;
    }
    setOpenPopover(null);
    setIsMobileSearchOpen(false);
    setActiveFolder(null);
    setSelectedDocument(null);
    setIsPartnerGalleryOpen(false);
    setIsProjectShuffleOpen(false);
    setIsUserHierarchyOpen(false);
    setIsDocAutoGenOpen(false);
    setIsChatOpen(false);
    setIsDocHistoryOpen(false);
    setIsGuideOpen(false);
    setIsMobileTopBarOpen(false);
    setAutoFlow(false);
    autoFlowRef.current = false;
    setIsIntegratedSearchOpen(true);
  }, []);

  const handleOpenLinkedProject = useCallback(
    (partner: PartnerItem, linkedProj: PartnerProject) => {
      const linkedId = `prj-linked-${linkedProj.id}`;
      const normalizedTarget = linkedProj.name.trim().toLowerCase();

      const existing =
        projects.find((p) => p.id === linkedId) ??
        projects.find((p) => p.name.trim().toLowerCase() === normalizedTarget) ??
        projects.find(
          (p) =>
            p.partnerName === partner.companyName &&
            p.name.toLowerCase().includes(normalizedTarget)
        ) ??
        projects.find((p) => p.name.toLowerCase().includes(normalizedTarget));

      let targetId = existing?.id;

      if (!targetId) {
        const mappedStatus =
          linkedProj.status === '완료'
            ? '완료'
            : linkedProj.status === '검토 중'
              ? '대기/보류'
              : '진행';
        const mappedProgress =
          linkedProj.status === '완료'
            ? 100
            : linkedProj.status === '검토 중'
              ? 25
              : 72;
        const inferredCategory =
          /공사|포설|인프라/.test(linkedProj.name)
            ? '공사매출'
            : /솔루션|공급|납품|제품/.test(linkedProj.name)
              ? '제품매출'
              : '용역서비스매출';
        const codeSuffix = linkedProj.id
          .replace(/[^a-zA-Z0-9]/g, '')
          .toUpperCase()
          .slice(-4)
          .padStart(4, '0');

        const createdProject: ProjectItem = {
          id: linkedId,
          name: linkedProj.name,
          code: `PRJ-2026-${codeSuffix}`,
          category: inferredCategory,
          department: 'ICT사업본부',
          partnerName: partner.companyName,
          manager: '김도현 팀장',
          projectAdmins: PROJECT_ADMIN_CANDIDATES.slice(0, 3),
          status: mappedStatus,
          isRepresentative: true,
          monitoringIncluded: true,
          isPublic: true,
          contractDate: '2026-03-10',
          contractStartDate: '2026-04-01',
          contractEndDate: '2026-12-31',
          maintenanceEndDate: '2027-12-31',
          registrar: '이서연 과장',
          registeredDate: '2026-03-12',
          memo: `${partner.companyName} (${partner.category}) 연결 프로젝트 · 현재 상태: ${linkedProj.status}`,
          progress: mappedProgress,
        };

        targetId = createdProject.id;
        setProjects((prev) =>
          prev.some((p) => p.id === createdProject.id)
            ? prev
            : [createdProject, ...prev]
        );
      }

      setOpenPopover(null);
      setActiveFolder(null);
      setSelectedDocument(null);
      setIsPartnerGalleryOpen(false);
      setIsUserHierarchyOpen(false);
      setIsDocAutoGenOpen(false);
      setIsReportWriterOpen(false);
      setAutoFlow(false);
      autoFlowRef.current = false;
      setFocusedProjectId(targetId);
      setIsProjectShuffleOpen(true);
    },
    [projects]
  );

  const handleOpenPartnerFromProject = useCallback(
    (partnerName: string, sourceProject: ProjectItem) => {
      const cleanName = (s: string) =>
        s
          .replace(/\(주\)|주식회사|\s+/g, '')
          .trim()
          .toLowerCase();

      const targetClean = cleanName(partnerName);
      const aliasMap: Record<string, string> = {
        kt: 'kt',
        sk텔레콤: 'sk',
        sk브로드밴드: 'sk',
        sk: 'sk',
        현대자동차: 'hyundai',
        현대오토에버: 'hyundai',
        한국토지주택공사: 'lh',
        네이버: 'naver',
        네이버클라우드: 'naver',
        삼성전자: 'samsung',
        삼성에스디에스: 'samsung',
        삼성sds: 'samsung',
        lg전자: 'lg',
        lg유플러스: 'lg',
        lgcns: 'lg',
        카카오: 'kakao',
        카카오엔터프라이즈: 'kakao',
        포스코dx: 'posco',
        한화시스템: 'hanwha',
      };
      const matchedLogoKey = aliasMap[targetClean];

      const existing =
        partners.find((p) => cleanName(p.companyName) === targetClean) ??
        partners.find((p) => cleanName(p.shortName) === targetClean) ??
        (matchedLogoKey
          ? partners.find((p) => p.logoKey === matchedLogoKey)
          : undefined) ??
        partners.find(
          (p) =>
            targetClean.length >= 2 &&
            (cleanName(p.companyName).includes(targetClean) ||
              targetClean.includes(cleanName(p.companyName)))
        );

      let targetId = existing?.id;

      if (!targetId) {
        const deterministicId = `partner-from-prj-${targetClean || 'custom'}`;
        const existingCreated = partners.find((p) => p.id === deterministicId);
        if (existingCreated) {
          targetId = existingCreated.id;
        } else {
          const relatedProjects = projects
            .filter((p) => cleanName(p.partnerName) === targetClean)
            .slice(0, 6)
            .map((p) => ({
              id: `pj-ref-${p.id}`,
              name: p.name,
              status: (p.status === '완료'
                ? '완료'
                : p.status === '대기/보류'
                  ? '검토 중'
                  : '진행 중') as PartnerProject['status'],
            }));

          const shortName =
            partnerName
              .replace(/^주식회사\s*|\(주\)\s*|\s*주식회사$/g, '')
              .trim()
              .slice(0, 8) || partnerName.slice(0, 6);

          const isPublicOrg = /공사|대학|연구원|공단|청|부|시청|병원/.test(
            partnerName
          );
          const createdPartner: PartnerItem = {
            id: deterministicId,
            shortName,
            companyName: partnerName,
            industry: isPublicOrg
              ? '공공 · 인프라 기관'
              : '엔터프라이즈 ICT · 솔루션',
            category: isPublicOrg ? '공공기관' : '고객사',
            bizNumber: `214-86-${String(
              10000 + ((targetClean.length * 7919) % 89999)
            )}`,
            ceo: sourceProject.manager.split(' ')[0] || '김도현',
            note: `${sourceProject.department} 연계 프로젝트 거래처`,
            linkedProjects:
              relatedProjects.length > 0
                ? relatedProjects
                : [
                    {
                      id: `pj-ref-${sourceProject.id}`,
                      name: sourceProject.name,
                      status:
                        sourceProject.status === '완료'
                          ? '완료'
                          : sourceProject.status === '대기/보류'
                            ? '검토 중'
                            : '진행 중',
                    },
                  ],
            isUsed: true,
            isManaged: true,
            logoKey: `gen-${partners.length % 6}`,
            brandColor: '#1d4ed8',
            secondaryColor: '#38bdf8',
          };

          targetId = createdPartner.id;
          setPartners((prev) =>
            prev.some((p) => p.id === createdPartner.id)
              ? prev
              : [createdPartner, ...prev]
          );
        }
      }

      setOpenPopover(null);
      setActiveFolder(null);
      setSelectedDocument(null);
      setIsProjectShuffleOpen(false);
      setFocusedProjectId(null);
      setIsUserHierarchyOpen(false);
      setIsDocAutoGenOpen(false);
      setIsReportWriterOpen(false);
      setAutoFlow(false);
      autoFlowRef.current = false;
      setFocusedPartnerId(targetId);
      setIsPartnerGalleryOpen(true);
    },
    [partners, projects]
  );

  const handleTopSearchSubmit = useCallback(
    (e?: React.FormEvent) => {
      e?.preventDefault();
      if (searchExpandTimerRef.current !== null) {
        window.clearTimeout(searchExpandTimerRef.current);
        searchExpandTimerRef.current = null;
      }
      setSearchFilter((prev) => ({
        ...prev,
        filterOpen: false,
        appliedCount: prev.appliedCount + 1,
      }));
      setOpenPopover(null);
      setIsMobileSearchOpen(false);
      setActiveFolder(null);
      setSelectedDocument(null);
      setIsPartnerGalleryOpen(false);
      setIsProjectShuffleOpen(false);
      setIsUserHierarchyOpen(false);
      setIsDocAutoGenOpen(false);
      setIsChatOpen(false);
      setIsDocHistoryOpen(false);
      setIsGuideOpen(false);
      setIsMobileTopBarOpen(false);
      glideToAnchor('search');
      topSearchInputRef.current?.blur();

      const searchAnchor = SCREEN_ANCHORS.find((a) => a.id === 'search');
      const currentCenter = frontWidthRef.current / 2 - scrollXRef.current;
      const alreadyCentered = searchAnchor
        ? Math.abs(currentCenter - searchAnchor.centerX) < 40
        : false;
      const delayMs = reducedMotion || alreadyCentered ? 140 : 440;

      searchExpandTimerRef.current = window.setTimeout(() => {
        searchExpandTimerRef.current = null;
        setIsIntegratedSearchOpen(true);
      }, delayMs);
    },
    [glideToAnchor, reducedMotion]
  );

  const responsiveSideWidth = viewport.w < 1024 ? 380 : SIDE_WALL_WIDTH;

  const hasOtherModalOpen = Boolean(
    selectedDocument ||
      activeFolder ||
      isPartnerGalleryOpen ||
      isProjectShuffleOpen ||
      isUserHierarchyOpen ||
      isDocAutoGenOpen ||
      isReportWriterOpen ||
      isIntegratedSearchOpen ||
      isBoardExplorerOpen ||
      isQuickUploadModalOpen ||
      isRecentDocsOpen
  );
  const hasActiveModal = Boolean(
    hasOtherModalOpen || (isChatOpen && chatMode === 'popup')
  );
  const isTopBarCollapsed = isMobileViewport && hasActiveModal && isLoggedIn;
  const showMobileTopOverlay =
    isTopBarCollapsed &&
    (isMobileTopBarOpen || openPopover !== null || isMobileSearchOpen);

  useEffect(() => {
    setIsMobileTopBarOpen(false);
    setIsMobileSearchOpen(false);
  }, [hasActiveModal, isMobileViewport]);

  const closeMobileTopOverlay = useCallback(() => {
    setIsMobileTopBarOpen(false);
    setIsMobileSearchOpen(false);
    setOpenPopover(null);
  }, []);

  const triggerProjectAdminOrbAlert = useCallback(
    (project: ProjectItem, assignedBy: string, assignedByRole?: string) => {
      const now = new Date();
      const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
        2,
        '0'
      )}-${String(now.getDate()).padStart(2, '0')}`;
      const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;
      const alertId = `orb-alert-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      const payload: AgentAlertPayload = {
        id: alertId,
        kind: 'project-admin-assigned',
        projectId: project.id,
        projectName: project.name,
        partnerName: project.partnerName,
        assignedBy,
        assignedByRole,
        projectStatus: project.status,
        createdAtLabel: timeLabel,
      };

      const actorDisplay = assignedByRole
        ? `${assignedBy} ${assignedByRole}`
        : assignedBy;

      setNotifications((prev) => [
        {
          id: `noti-${alertId}`,
          type: 'project-admin',
          title: '프로젝트 관리자 지정',
          fileName: project.name,
          actor: actorDisplay,
          date: dateStr,
          extra: project.partnerName,
          unread: true,
          projectId: project.id,
        },
        ...prev,
      ]);

      if (isChatOpenLiveRef.current) {
        setDeliveredChatAlert(payload);
        return;
      }

      setPendingOrbAlerts((prev) => [payload, ...prev]);
      setVisibleToastAlert(payload);

      if (toastAutoHideTimerRef.current !== null) {
        window.clearTimeout(toastAutoHideTimerRef.current);
      }
      toastAutoHideTimerRef.current = window.setTimeout(() => {
        setVisibleToastAlert((curr) => (curr?.id === alertId ? null : curr));
        toastAutoHideTimerRef.current = null;
      }, 9500);
    },
    []
  );

  const handleOpenOrbAlertInChat = useCallback(
    (targetAlert?: AgentAlertPayload) => {
      const chosen = targetAlert ?? pendingOrbAlerts[0];
      if (!chosen) return;

      if (toastAutoHideTimerRef.current !== null) {
        window.clearTimeout(toastAutoHideTimerRef.current);
        toastAutoHideTimerRef.current = null;
      }
      setVisibleToastAlert(null);
      setPendingOrbAlerts([]);
      setNotifications((prev) =>
        prev.map((n) =>
          n.projectId === chosen.projectId ? { ...n, unread: false } : n
        )
      );
      setOpenPopover(null);
      setDeliveredChatAlert(chosen);
      setChatMode('mini');
      setIsChatOpen(true);
    },
    [pendingOrbAlerts]
  );

  const handleNavigateToProjectFromChat = useCallback((projectId: string) => {
    setOpenPopover(null);
    setActiveFolder(null);
    setSelectedDocument(null);
    setIsPartnerGalleryOpen(false);
    setIsUserHierarchyOpen(false);
    setIsDocAutoGenOpen(false);
    setIsReportWriterOpen(false);
    setIsIntegratedSearchOpen(false);
    setIsBoardExplorerOpen(false);
    setQuickUploadFiles(null);
    setIsDocHistoryOpen(false);
    setIsGuideOpen(false);
    setAutoFlow(false);
    autoFlowRef.current = false;
    setIsChatOpen(false);
    setChatMode('mini');
    setFocusedProjectId(projectId);
    setIsProjectShuffleOpen(true);
  }, []);

  const handleNavigateToReportFromChat = useCallback(
    (reportType: 'weekly' | 'monthly') => {
      setOpenPopover(null);
      setActiveFolder(null);
      setSelectedDocument(null);
      setIsPartnerGalleryOpen(false);
      setIsProjectShuffleOpen(false);
      setIsUserHierarchyOpen(false);
      setIsDocAutoGenOpen(false);
      setIsIntegratedSearchOpen(false);
      setIsBoardExplorerOpen(false);
      setQuickUploadFiles(null);
      setIsDocHistoryOpen(false);
      setIsGuideOpen(false);
      setAutoFlow(false);
      autoFlowRef.current = false;
      setIsChatOpen(false);
      setChatMode('mini');
      setReportLaunchMode({ view: 'create', reportType });
      setIsReportWriterOpen(true);
    },
    []
  );

  const handleSimulateUrgentReportAlert = useCallback(() => {
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')}`;
    const timeLabel = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const alertId = `orb-urgent-${Date.now()}`;

    const payload: AgentAlertPayload = {
      id: alertId,
      kind: 'report-overdue',
      urgency: 'urgent',
      projectId: 'report-weekly-overdue',
      projectName: '12월 2주차 AX 연구소 주간업무보고',
      partnerName: 'AX 연구소 · 정기 보고',
      assignedBy: '보고서 마감 알림',
      deadlineLabel: '오늘 18:00',
      overdueLabel: '2시간 경과',
      reportType: 'weekly',
      createdAtLabel: timeLabel,
    };

    setNotifications((prev) => [
      {
        id: `noti-${alertId}`,
        type: 'urgent-report',
        title: '긴급 · 주간보고 마감 경과',
        fileName: payload.projectName,
        actor: '마감 18:00',
        date: dateStr,
        extra: '2시간 경과',
        unread: true,
        projectId: payload.projectId,
      },
      ...prev,
    ]);
    setOpenPopover(null);

    if (isChatOpenLiveRef.current) {
      setDeliveredChatAlert(payload);
      return;
    }

    setPendingOrbAlerts((prev) => [payload, ...prev]);
    setVisibleToastAlert(payload);

    if (toastAutoHideTimerRef.current !== null) {
      window.clearTimeout(toastAutoHideTimerRef.current);
    }
    toastAutoHideTimerRef.current = window.setTimeout(() => {
      setVisibleToastAlert((curr) => (curr?.id === alertId ? null : curr));
      toastAutoHideTimerRef.current = null;
    }, 10500);
  }, []);

  const handleSimulateProjectAdminAlert = useCallback(() => {
    const samples = [
      {
        name: '2026 차세대 AI 통합관제 플랫폼 고도화',
        partnerName: '(주)네오브릿지시스템즈',
        category: '용역서비스매출' as const,
        department: 'AX 연구소' as const,
        assigner: PROJECT_ADMIN_CANDIDATES[1], // 김도현 팀장
      },
      {
        name: '스마트 팩토리 예지보전 디지털 트윈 구축',
        partnerName: '한빛테크놀로지(주)',
        category: '제품매출' as const,
        department: 'DX 연구소' as const,
        assigner: PROJECT_ADMIN_CANDIDATES[2], // 이서연 책임
      },
      {
        name: '공공 클라우드 보안관제 자동화 사업',
        partnerName: '(주)에스지엔지니어링',
        category: '추진사업' as const,
        department: 'ICT사업본부' as const,
        assigner: PROJECT_ADMIN_CANDIDATES[6], // 최지훈 팀장
      },
    ];

    const idx = simulatedAlertIndexRef.current % samples.length;
    simulatedAlertIndexRef.current += 1;
    const sample = samples[idx];
    const now = new Date();
    const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')}`;

    const endDate = `${now.getFullYear() + 1}-${String(
      now.getMonth() + 1
    ).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

    const createdProject: ProjectItem = {
      id: `prj-assigned-${Date.now()}`,
      name: sample.name,
      code: `PRJ-${now.getFullYear()}-${String(
        Math.floor(400 + Math.random() * 599)
      )}`,
      category: sample.category,
      partnerName: sample.partnerName,
      department: sample.department,
      manager: `${sample.assigner.name} ${sample.assigner.rank}`,
      status: '진행',
      isRepresentative: true,
      monitoringIncluded: true,
      isPublic: true,
      contractDate: dateStr,
      contractStartDate: dateStr,
      contractEndDate: endDate,
      maintenanceEndDate: endDate,
      registrar: sample.assigner.name,
      registeredDate: dateStr,
      memo: `${sample.assigner.name} ${sample.assigner.rank}님이 신규 등록하며 안현정님을 프로젝트 관리자로 지정한 프로젝트입니다.`,
      progress: 18,
      projectAdmins: [
        sample.assigner,
        CURRENT_USER_PROJECT_ADMIN,
        PROJECT_ADMIN_CANDIDATES[(idx + 3) % PROJECT_ADMIN_CANDIDATES.length],
      ],
    };

    setProjects((prev) => [createdProject, ...prev]);
    setOpenPopover(null);
    triggerProjectAdminOrbAlert(
      createdProject,
      sample.assigner.name,
      sample.assigner.rank
    );
  }, [triggerProjectAdminOrbAlert]);

  // Trigger one realistic incoming project-manager assignment alert shortly after workspace entry
  useEffect(() => {
    if (!isLoggedIn || initialDemoAlertFiredRef.current) return;
    const timer = window.setTimeout(() => {
      if (initialDemoAlertFiredRef.current) return;
      const firstManaged =
        INITIAL_PROJECTS.find((p) =>
          (p.projectAdmins ?? []).some(
            (m) => m.id === CURRENT_USER_PROJECT_ADMIN.id
          )
        ) ?? INITIAL_PROJECTS[0];
      if (!firstManaged) return;
      initialDemoAlertFiredRef.current = true;
      const assigner =
        (firstManaged.projectAdmins ?? []).find(
          (m) => m.id !== CURRENT_USER_PROJECT_ADMIN.id
        ) ?? PROJECT_ADMIN_CANDIDATES[1];
      triggerProjectAdminOrbAlert(firstManaged, assigner.name, assigner.rank);
    }, 1500);
    return () => window.clearTimeout(timer);
  }, [isLoggedIn, triggerProjectAdminOrbAlert]);

  const handleAssignProjectAdmin = useCallback(
    (targetUser: UserItem, nextProjectIds: string[]) => {
      if (!canManageUsersRole(currentSystemRole)) return;
      const nextSet = new Set(nextProjectIds);
      const memberId =
        targetUser.id === 'current-user'
          ? CURRENT_USER_PROJECT_ADMIN.id
          : targetUser.id;
      const matchesTarget = (m: ProjectAdminMember) =>
        m.id === memberId ||
        m.id === targetUser.id ||
        (m.name === targetUser.name && m.department === targetUser.department);

      const newlyAddedForCurrentUser: ProjectItem[] = [];
      const nextProjects = projects.map((project) => {
        const currentAdmins = project.projectAdmins ?? [];
        const hasTarget = currentAdmins.some(matchesTarget);
        const shouldHave = nextSet.has(project.id);
        if (shouldHave && !hasTarget) {
          const updated: ProjectItem = {
            ...project,
            projectAdmins: [
              ...currentAdmins,
              {
                id: memberId,
                name: targetUser.name,
                rank: targetUser.rank,
                department: targetUser.department,
                avatarUrl: targetUser.avatarUrl,
              },
            ],
          };
          if (targetUser.id === 'current-user') {
            newlyAddedForCurrentUser.push(updated);
          }
          return updated;
        }
        if (!shouldHave && hasTarget) {
          return {
            ...project,
            projectAdmins: currentAdmins.filter((m) => !matchesTarget(m)),
          };
        }
        return project;
      });

      setProjects(nextProjects);
      const savedAdminMap: Record<string, ProjectAdminMember[]> = {};
      nextProjects.forEach((p) => {
        savedAdminMap[p.id] = p.projectAdmins ?? [];
      });
      writeJsonStorage(PROJECT_ADMINS_STORAGE_KEY, savedAdminMap);

      const isAdminNow = nextProjectIds.length > 0;
      setUsers((prev) =>
        prev.map((u) =>
          u.id === targetUser.id
            ? {
                ...u,
                isProjectAdmin: isAdminNow,
                managedProjectIds: nextProjectIds,
              }
            : u
        )
      );
      const prevOverrides = readJsonStorage<Record<string, UserOverridePatch>>(
        USERS_OVERRIDES_STORAGE_KEY,
        {}
      );
      writeJsonStorage(USERS_OVERRIDES_STORAGE_KEY, {
        ...prevOverrides,
        [targetUser.id]: {
          ...(prevOverrides[targetUser.id] ?? {}),
          isProjectAdmin: isAdminNow,
          managedProjectIds: nextProjectIds,
        },
      });

      if (newlyAddedForCurrentUser.length > 0) {
        triggerProjectAdminOrbAlert(
          newlyAddedForCurrentUser[0],
          currentUserRecord.name,
          currentUserRecord.rank
        );
      }
    },
    [
      currentSystemRole,
      projects,
      triggerProjectAdminOrbAlert,
      currentUserRecord.name,
      currentUserRecord.rank,
    ]
  );

  // Floating AI Agent Orb coordinates & clamping bounds (draggable both before and after opening chat)
  const clampOrbPos = useCallback(
    (x: number, y: number, vw: number, vh: number) => ({
      x: clamp(x, -24, Math.max(-24, vw - 108)),
      y: clamp(y, -18, Math.max(-18, vh - 100)),
    }),
    []
  );

  const hasUnreadOrbAlert = pendingOrbAlerts.length > 0;
  const hasAnyDetailModalOpen = Boolean(
    hasOtherModalOpen || isDocHistoryOpen || isGuideOpen || isProfileEditOpen
  );
  // Keep the orb persistently docked in the top-right corner while using any detail modal
  const isOrbDockedTopRight = !isChatOpen && hasAnyDetailModalOpen;

  const defaultChatOrbPos = {
    x: isProfileEditOpen
      ? Math.max(12, viewport.w - 440 - 122)
      : Math.max(8, viewport.w - (isMobileViewport ? 98 : 118)),
    y: selectedDocument
      ? isMobileViewport
        ? 62
        : 66
      : isMobileViewport
        ? -16
        : -12,
  };

  const fallbackDockedOrbPos = {
    x: defaultChatOrbPos.x,
    y: selectedDocument
      ? isMobileViewport
        ? 72
        : 108
      : isMobileViewport
        ? 4
        : 10,
  };

  const defaultDockedOrbPos = dockedOrbPos
    ? clampOrbPos(dockedOrbPos.x, dockedOrbPos.y, viewport.w, viewport.h)
    : fallbackDockedOrbPos;

  const defaultIdleOrbPos = {
    x: viewport.w / 2 - 66,
    y:
      viewport.h -
      (isMobileViewport
        ? hasUnreadOrbAlert
          ? 100
          : 94
        : hasUnreadOrbAlert
          ? 112
          : 105),
  };

  const clampMobileDashboardOrbPos = useCallback(
    (x: number, y: number, w: number, h: number) => {
      const minX = -16;
      const maxX = Math.max(minX, w - 102);
      const minY = 58;
      const maxY = Math.max(minY, h - 112);
      return {
        x: Math.max(minX, Math.min(maxX, x)),
        y: Math.max(minY, Math.min(maxY, y)),
      };
    },
    []
  );

  const snapMobileDashboardOrbPos = useCallback(
    (x: number, y: number, w: number, h: number) => {
      const clamped = clampMobileDashboardOrbPos(x, y, w, h);
      const centerX = clamped.x + 66;
      const snappedX = centerX < w / 2 ? -14 : Math.max(8, w - 104);
      return { x: snappedX, y: clamped.y };
    },
    [clampMobileDashboardOrbPos]
  );

  const isOrbInDashboardNav = mainViewMode === 'dashboard' && isLoggedIn;
  const isOrbLockedInDesktopDashboardNav =
    isOrbInDashboardNav && !isMobileViewport;
  const isOrbMobileDashboard = isOrbInDashboardNav && isMobileViewport;
  // On mobile (< 768px), lock the AI orb compactly to the bottom-left corner in Dashboard mode
  // and whenever any detail modal or chat is open; only Spatial home keeps bottom-center.
  const isOrbLockedMobileBottomLeft =
    isMobileViewport &&
    isLoggedIn &&
    (isOrbInDashboardNav || hasAnyDetailModalOpen || isChatOpen);
  const mobileBottomLeftOrbPos = {
    x: -24,
    y: Math.max(64, viewport.h - 98),
  };

  const defaultDashboardNavOrbPos = isMobileViewport
    ? mobileBottomLeftOrbPos
    : {
        x: -25,
        y: viewport.h - 108,
      };

  const defaultOrbPos = isOrbLockedMobileBottomLeft
    ? mobileBottomLeftOrbPos
    : isOrbInDashboardNav
      ? defaultDashboardNavOrbPos
      : isChatOpen
        ? defaultChatOrbPos
        : isOrbDockedTopRight
          ? defaultDockedOrbPos
          : defaultIdleOrbPos;

  const activeOrbPos = isOrbLockedMobileBottomLeft
    ? mobileBottomLeftOrbPos
    : orbPos
      ? isOrbMobileDashboard
        ? clampMobileDashboardOrbPos(orbPos.x, orbPos.y, viewport.w, viewport.h)
        : clampOrbPos(orbPos.x, orbPos.y, viewport.w, viewport.h)
      : defaultOrbPos;

  const activeOrbAnchorCenter = {
    x: activeOrbPos.x + 66,
    y: activeOrbPos.y + 58,
  };

  // Automatically glide the AI orb between the top-right detail dock and bottom-center home cradle
  const prevOrbContextRef = useRef({
    isChatOpen,
    hasAnyDetailModalOpen,
    hasUnreadOrbAlert,
  });
  useEffect(() => {
    const prev = prevOrbContextRef.current;
    const chatJustClosed = prev.isChatOpen && !isChatOpen;
    const modalJustOpened =
      !prev.hasAnyDetailModalOpen && hasAnyDetailModalOpen && !isChatOpen;
    const modalJustClosedToHome =
      prev.hasAnyDetailModalOpen && !hasAnyDetailModalOpen && !isChatOpen;
    const alertJustClearedAtHome =
      prev.hasUnreadOrbAlert &&
      !hasUnreadOrbAlert &&
      !isChatOpen &&
      !hasAnyDetailModalOpen;

    prevOrbContextRef.current = {
      isChatOpen,
      hasAnyDetailModalOpen,
      hasUnreadOrbAlert,
    };

    if (
      chatJustClosed ||
      modalJustOpened ||
      modalJustClosedToHome ||
      alertJustClearedAtHome
    ) {
      setOrbPos(null);
    }
  }, [isChatOpen, hasAnyDetailModalOpen, hasUnreadOrbAlert]);

  // If dragged while completely idle on the main screen (no chat, modal, or unread alert), gently return home after brief idle
  useEffect(() => {
    if (
      !orbPos ||
      isDraggingOrb ||
      isChatOpen ||
      hasAnyDetailModalOpen ||
      hasUnreadOrbAlert
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      setOrbPos(null);
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [
    orbPos,
    isDraggingOrb,
    isChatOpen,
    hasAnyDetailModalOpen,
    hasUnreadOrbAlert,
  ]);

  // Smooth window-level dragging for the AI agent orb (idle, alert, chat open, or mobile dashboard)
  const handleStartOrbDrag = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      e.stopPropagation();

      const startX = activeOrbPos.x;
      const startY = activeOrbPos.y;
      let latestPos = { x: startX, y: startY };
      orbSuppressClickRef.current = false;
      orbDragSessionRef.current = {
        pointerId: e.pointerId,
        startClientX: e.clientX,
        startClientY: e.clientY,
        startOrbX: startX,
        startOrbY: startY,
        moved: false,
      };

      const onPointerMove = (ev: PointerEvent) => {
        const session = orbDragSessionRef.current;
        if (!session || ev.pointerId !== session.pointerId) return;
        const dx = ev.clientX - session.startClientX;
        const dy = ev.clientY - session.startClientY;
        if (!session.moved && Math.hypot(dx, dy) >= 5) {
          session.moved = true;
          orbSuppressClickRef.current = true;
          setIsDraggingOrb(true);
        }
        if (session.moved) {
          const { w, h } = viewportRef.current;
          const nextPos = isOrbMobileDashboard
            ? clampMobileDashboardOrbPos(
                session.startOrbX + dx,
                session.startOrbY + dy,
                w,
                h
              )
            : clampOrbPos(session.startOrbX + dx, session.startOrbY + dy, w, h);
          latestPos = nextPos;
          setOrbPos(nextPos);
          if (hasAnyDetailModalOpen && !isOrbMobileDashboard) {
            setDockedOrbPos(nextPos);
            writeJsonStorage('dseeker_docked_orb_pos_v1', nextPos);
          }
        }
      };

      const endDrag = (ev: PointerEvent) => {
        const session = orbDragSessionRef.current;
        if (!session || ev.pointerId !== session.pointerId) return;
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', endDrag);
        window.removeEventListener('pointercancel', endDrag);
        orbDragSessionRef.current = null;
        setIsDraggingOrb(false);
        if (session.moved) {
          if (isOrbMobileDashboard) {
            const { w, h } = viewportRef.current;
            const snapped = snapMobileDashboardOrbPos(
              latestPos.x,
              latestPos.y,
              w,
              h
            );
            setMobileDashboardOrbPos(snapped);
            writeJsonStorage('dseeker_mobile_dashboard_orb_pos_v1', snapped);
            setOrbPos(null);
          }
          // Clear click suppression right after the synthetic click event cycle finishes
          window.setTimeout(() => {
            orbSuppressClickRef.current = false;
          }, 0);
        }
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', endDrag);
      window.addEventListener('pointercancel', endDrag);
    },
    [
      activeOrbPos.x,
      activeOrbPos.y,
      clampOrbPos,
      clampMobileDashboardOrbPos,
      snapMobileDashboardOrbPos,
      hasAnyDetailModalOpen,
      isOrbMobileDashboard,
    ]
  );

  const handleStageUpdateSearchFilter = useCallback(
    (patch: Partial<SearchFilterState>) =>
      setSearchFilter((prev) => ({ ...prev, ...patch })),
    []
  );
  const handleStageResetSearchFilter = useCallback(
    () =>
      setSearchFilter((prev) => ({
        ...INITIAL_SEARCH_FILTER,
        filterOpen: prev.filterOpen,
      })),
    []
  );
  const handleStageOpenSettings = useCallback(
    () => setOpenPopover((prev) => (prev === 'account' ? null : 'account')),
    []
  );
  const handleStageSelectDocument = useCallback((doc: ArchiveDocument) => {
    setOpenPopover(null);
    setActiveFolder(null);
    setIsRecentDocsOpen(false);
    setIsPartnerGalleryOpen(false);
    setIsProjectShuffleOpen(false);
    setIsUserHierarchyOpen(false);
    setIsDocAutoGenOpen(false);
    setIsReportWriterOpen(false);
    setAutoFlow(false);
    autoFlowRef.current = false;
    setSelectedDocument(doc);
  }, []);
  const handleStageOpenFolder = useCallback((folder: DocumentFolderKey) => {
    setOpenPopover(null);
    setIsRecentDocsOpen(false);
    setIsPartnerGalleryOpen(false);
    setIsProjectShuffleOpen(false);
    setIsUserHierarchyOpen(false);
    setIsDocAutoGenOpen(false);
    setIsReportWriterOpen(false);
    setAutoFlow(false);
    autoFlowRef.current = false;
    setActiveFolder(folder);
  }, []);
  const handleStageOpenRecentDocs = useCallback(() => {
    setOpenPopover(null);
    setActiveFolder(null);
    setSelectedDocument(null);
    setIsPartnerGalleryOpen(false);
    setIsProjectShuffleOpen(false);
    setIsUserHierarchyOpen(false);
    setIsDocAutoGenOpen(false);
    setIsReportWriterOpen(false);
    setAutoFlow(false);
    autoFlowRef.current = false;
    setIsRecentDocsOpen(true);
  }, []);
  const handleStageOpenBoardExplorer = useCallback(() => {
    setOpenPopover(null);
    setActiveFolder(null);
    setSelectedDocument(null);
    setIsPartnerGalleryOpen(false);
    setIsProjectShuffleOpen(false);
    setIsUserHierarchyOpen(false);
    setIsDocAutoGenOpen(false);
    setIsReportWriterOpen(false);
    setAutoFlow(false);
    autoFlowRef.current = false;
    setIsBoardExplorerOpen(true);
  }, []);
  const handleStageOpenPartnerGallery = useCallback(() => {
    setOpenPopover(null);
    setActiveFolder(null);
    setSelectedDocument(null);
    setIsProjectShuffleOpen(false);
    setIsUserHierarchyOpen(false);
    setIsDocAutoGenOpen(false);
    setIsReportWriterOpen(false);
    setAutoFlow(false);
    autoFlowRef.current = false;
    setFocusedPartnerId(null);
    setIsPartnerGalleryOpen(true);
  }, []);
  const handleStageOpenProjectShuffle = useCallback(() => {
    setOpenPopover(null);
    setActiveFolder(null);
    setSelectedDocument(null);
    setIsPartnerGalleryOpen(false);
    setIsUserHierarchyOpen(false);
    setIsDocAutoGenOpen(false);
    setIsReportWriterOpen(false);
    setAutoFlow(false);
    autoFlowRef.current = false;
    setFocusedProjectId(null);
    setIsProjectShuffleOpen(true);
  }, []);
  const handleStageOpenUserHierarchy = useCallback(() => {
    setOpenPopover(null);
    setActiveFolder(null);
    setSelectedDocument(null);
    setIsPartnerGalleryOpen(false);
    setIsProjectShuffleOpen(false);
    setIsDocAutoGenOpen(false);
    setIsReportWriterOpen(false);
    setAutoFlow(false);
    autoFlowRef.current = false;
    setIsUserHierarchyOpen(true);
  }, []);
  const handleStageOpenDocAutoGen = useCallback(
    (tab: Parameters<typeof setDocGenInitialTab>[0], initialQuery?: string) => {
      setOpenPopover(null);
      setActiveFolder(null);
      setSelectedDocument(null);
      setIsPartnerGalleryOpen(false);
      setIsProjectShuffleOpen(false);
      setIsUserHierarchyOpen(false);
      setIsReportWriterOpen(false);
      setAutoFlow(false);
      autoFlowRef.current = false;
      setDocGenInitialTab(tab);
      setDocGenInitialQuery(initialQuery ?? '');
      setIsDocAutoGenOpen(true);
    },
    []
  );
  const handleStageOpenReportWriter = useCallback(
    (mode: Parameters<typeof setReportLaunchMode>[0]) => {
      setOpenPopover(null);
      setActiveFolder(null);
      setSelectedDocument(null);
      setIsPartnerGalleryOpen(false);
      setIsProjectShuffleOpen(false);
      setIsUserHierarchyOpen(false);
      setIsDocAutoGenOpen(false);
      setAutoFlow(false);
      autoFlowRef.current = false;
      setReportLaunchMode(mode);
      setIsReportWriterOpen(true);
    },
    []
  );

  return (
    <div
      className="relative w-screen h-[100dvh] overflow-hidden cursor-grab active:cursor-grabbing touch-pan-y"
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerCancel={handleStagePointerUp}
      onPointerLeave={() => {
        isDraggingRef.current = false;
        dragAxisRef.current = 'none';
        tiltUpdaterRef.current?.(0);
      }}
    >
      {/* Hidden file input for independent custom background upload */}
      <input
        ref={customBgInputRef}
        type="file"
        accept="image/*"
        onChange={handleCustomBgUpload}
        className="hidden"
      />

      {/* 3D Tri-Wall Architectural Stage + Synchronized Corner-Folding UI Ribbon */}
      <TriWallRoomStage
        state={state}
        backdropSrc={backdropConfig.src}
        backdropTransformLoggedIn={backdropConfig.transformLoggedIn}
        backdropTransformLoggedOut={backdropConfig.transformLoggedOut}
        searchFilter={searchFilter}
        onUpdateSearchFilter={handleStageUpdateSearchFilter}
        onResetSearchFilter={handleStageResetSearchFilter}
        onOpenIntegratedSearch={openIntegratedSearchModal}
        onJumpToAnchor={glideToAnchor}
        scrollX={scrollX}
        frontWidth={frontWidth}
        sideWidth={responsiveSideWidth}
        viewportW={viewport.w}
        viewportH={viewport.h}
        wallAngle={wallAngle}
        tiltUpdaterRef={tiltUpdaterRef}
        onUpdate={updateState}
        onOpenSettings={handleStageOpenSettings}
        isReceded={Boolean(
          !isLoggedIn ||
            selectedDocument ||
            activeFolder ||
            isPartnerGalleryOpen ||
            isProjectShuffleOpen ||
            isUserHierarchyOpen ||
            isDocAutoGenOpen ||
            isReportWriterOpen ||
            isIntegratedSearchOpen ||
            isBoardExplorerOpen ||
            isQuickUploadModalOpen ||
            isRecentDocsOpen
        )}
        isLoggedIn={isLoggedIn}
        documents={documents}
        viewerContext={viewerContext}
        favoriteDocIds={favoriteDocIds}
        onSelectDocument={handleStageSelectDocument}
        onUploadFiles={handleQuickUploadDrop}
        onOpenFolder={handleStageOpenFolder}
        onOpenRecentDocs={handleStageOpenRecentDocs}
        recentUploadName={recentUploadName}
        boardState={boardState}
        onUpdateBoard={handleUpdateBoard}
        onAddBoardPost={handleAddBoardPost}
        onUpdateBoardPost={handleUpdateBoardPost}
        onDeleteBoardPost={handleDeleteBoardPost}
        onToggleBoardBookmark={handleToggleBoardBookmark}
        onOpenBoardPost={handleOpenBoardPost}
        onAddBoardComment={handleAddBoardComment}
        onOpenBoardExplorer={handleStageOpenBoardExplorer}
        partners={partners}
        favoritePartnerIds={favoritePartnerIds}
        onOpenPartnerGallery={handleStageOpenPartnerGallery}
        projects={projects}
        favoriteProjectIds={favoriteProjectIds}
        onOpenProjectShuffle={handleStageOpenProjectShuffle}
        users={users}
        onOpenUserHierarchy={handleStageOpenUserHierarchy}
        slides={slides}
        selectedSlideIds={selectedSlideIds}
        onOpenDocAutoGen={handleStageOpenDocAutoGen}
        reports={reports}
        onOpenReportWriter={handleStageOpenReportWriter}
        viewMode={mainViewMode}
        visibleWidgetIds={visibleWidgetIds}
        dashboardWidgetSizes={dashboardWidgetSizes}
        isDashboardEditing={isDashboardEditing}
        onEnterDashboardEdit={handleEnterDashboardEdit}
        onCancelDashboardEdit={handleCancelDashboardEdit}
        onCompleteDashboardEdit={handleCompleteDashboardEdit}
        onRequestResetDashboard={() =>
          setResetConfirmContext({ source: 'dashboard-edit', mode: 'dashboard' })
        }
        onReorderDashboardWidgets={handleReorderDashboardWidgets}
        onMoveDashboardWidget={handleMoveDashboardWidget}
        onResizeDashboardWidget={handleResizeDashboardWidget}
        hiddenDashboardWidgetIds={hiddenDashboardWidgetIds}
        onToggleDashboardWidgetVisibility={handleToggleDashboardWidgetVisibility}
        onDashboardActiveAnchorChange={setDashboardActiveAnchorId}
      />

      {/* ==================== MOBILE MODAL TOP PULL-DOWN GRABBER LINE ==================== */}
      <AnimatePresence>
        {isTopBarCollapsed &&
          mainViewMode !== 'dashboard' &&
          !showMobileTopOverlay &&
          !isDocAutoGenOpen &&
          !isReportWriterOpen &&
          !isPartnerGalleryOpen &&
          !isProjectShuffleOpen &&
          !isUserHierarchyOpen && (
          <motion.button
            key="mobile-top-grabber"
            type="button"
            data-ui-chrome
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            aria-label="상단 제어 메뉴 열기"
            onClick={() => setIsMobileTopBarOpen(true)}
            onTouchStart={(e) => {
              if (e.touches.length === 1) {
                topHandleDragYRef.current = e.touches[0].clientY;
              }
            }}
            onTouchMove={(e) => {
              if (topHandleDragYRef.current === null || e.touches.length !== 1) return;
              if (e.touches[0].clientY - topHandleDragYRef.current >= 14) {
                topHandleDragYRef.current = null;
                setIsMobileTopBarOpen(true);
              }
            }}
            onTouchEnd={() => {
              topHandleDragYRef.current = null;
            }}
            className="fixed top-0 left-1/2 -translate-x-1/2 z-[55] w-40 h-7 flex items-start justify-center pt-2 cursor-pointer focus:outline-none touch-none"
          >
            <span className="w-14 h-[4px] rounded-full bg-white/45 shadow-sm transition-all active:w-16 active:bg-white/75" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* ==================== MOBILE OVERLAY DIM BACKDROP ==================== */}
      <AnimatePresence>
        {showMobileTopOverlay && (
          <motion.div
            key="mobile-top-overlay-backdrop"
            data-ui-chrome
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={closeMobileTopOverlay}
            className="fixed inset-0 z-[48] ds-modal-scrim"
          />
        )}
      </AnimatePresence>

      {/* ==================== TOP-CENTER FLOATING SPATIAL BAR ==================== */}
      <header
        ref={topHeaderRef}
        data-ui-chrome
        onTouchStart={(e) => {
          if (showMobileTopOverlay && e.touches.length === 1) {
            topHandleDragYRef.current = e.touches[0].clientY;
          }
        }}
        onTouchMove={(e) => {
          if (
            showMobileTopOverlay &&
            topHandleDragYRef.current !== null &&
            e.touches.length === 1 &&
            topHandleDragYRef.current - e.touches[0].clientY >= 24
          ) {
            topHandleDragYRef.current = null;
            closeMobileTopOverlay();
          }
        }}
        onTouchEnd={() => {
          topHandleDragYRef.current = null;
        }}
        className={`fixed ${
          isMobileViewport && mainViewMode === 'dashboard'
            ? 'top-[58px] z-[165]'
            : 'top-3 sm:top-5 z-50'
        } left-1/2 -translate-x-1/2 flex flex-col items-center gap-2.5 sm:gap-3 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          isMobileViewport && mainViewMode === 'dashboard'
            ? openPopover
              ? 'translate-y-0 opacity-100 pointer-events-auto'
              : '-translate-y-24 opacity-0 pointer-events-none'
            : isDocAutoGenOpen ||
                isReportWriterOpen ||
                isIntegratedSearchOpen ||
                isPartnerGalleryOpen ||
                isProjectShuffleOpen ||
                isUserHierarchyOpen ||
                (isTopBarCollapsed && !showMobileTopOverlay)
              ? '-translate-y-24 opacity-0 pointer-events-none'
              : 'translate-y-0 opacity-100 pointer-events-auto'
        }`}
      >
          <div
            className={`${
              isMobileViewport && mainViewMode === 'dashboard'
                ? 'hidden'
                : 'flex'
            } flex-col items-center ${
              showMobileTopOverlay
                ? 'mr-glass-card rounded-2xl px-3 pt-2.5 pb-1.5 shadow-2xl border-ds-ink/20'
                : ''
            }`}
          >
            <div className="flex flex-nowrap items-center justify-center gap-2 max-w-[calc(100vw-16px)]">
              {/* Session Countdown Timer Pill (isolated component so 1s ticks never re-render the 3-wall stage) */}
              <SessionTimerPill
                isLoggedIn={isLoggedIn}
                hidden={isMobileSearchActive}
              />

              {/* Inline Document Search Bar (Desktop: hover/focus expand; Mobile: tap expands to full single row & outside-click closes) */}
              <form
                ref={topSearchFormRef}
                onSubmit={handleTopSearchSubmit}
                onMouseEnter={() => {
                  if (!isMobileViewport) setIsTopSearchHovered(true);
                }}
                onMouseLeave={() => {
                  if (!isMobileViewport) setIsTopSearchHovered(false);
                }}
                onClick={() => {
                  if (isMobileViewport && !isMobileSearchOpen) {
                    setOpenPopover(null);
                    setIsMobileSearchOpen(true);
                  }
                  topSearchInputRef.current?.focus();
                }}
                className={`mr-glass-pill h-10 md:h-11 rounded-2xl flex items-center overflow-hidden shrink-0 transition-[width,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-text ${
                  isMobileSearchActive
                    ? 'w-[min(340px,90vw)] ring-2 ring-ds-accent/75'
                    : isTopSearchExpanded
                      ? `w-[272px] ${
                          isTopSearchFocused ? 'ring-2 ring-ds-accent/75' : ''
                        }`
                      : 'w-10 md:w-11'
                }`}
              >
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (isMobileViewport) {
                      if (!isMobileSearchOpen) {
                        setOpenPopover(null);
                        setIsMobileSearchOpen(true);
                        topSearchInputRef.current?.focus();
                      } else if (searchFilter.query.trim()) {
                        handleTopSearchSubmit();
                      } else {
                        topSearchInputRef.current?.focus();
                      }
                      return;
                    }
                    if (isTopSearchExpanded && searchFilter.query.trim()) {
                      handleTopSearchSubmit();
                    } else {
                      topSearchInputRef.current?.focus();
                    }
                  }}
                  aria-label="자료 검색"
                  title="자료 검색 (Enter로 검색 위젯 이동)"
                  className="w-10 md:w-11 h-full flex items-center justify-center text-ds-ink/90 hover:text-ds-ink shrink-0 cursor-pointer"
                >
                  <Search className="w-[18px] h-[18px] md:w-5 md:h-5" />
                </button>
                <input
                  ref={topSearchInputRef}
                  type="text"
                  value={searchFilter.query}
                  onFocus={() => {
                    setIsTopSearchFocused(true);
                    setOpenPopover(null);
                  }}
                  onBlur={() => setIsTopSearchFocused(false)}
                  onChange={(e) =>
                    setSearchFilter((prev) => ({
                      ...prev,
                      query: e.target.value,
                    }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      setIsMobileSearchOpen(false);
                      e.currentTarget.blur();
                    }
                  }}
                  placeholder={
                    searchFilter.scope === 'title'
                      ? '제목으로 자료 검색...'
                      : searchFilter.scope === 'author'
                        ? '게시자 이름으로 검색...'
                        : '자료 검색 후 Enter...'
                  }
                  aria-label="상단 빠른 자료 검색"
                  className={`min-w-0 bg-transparent text-sm md:text-[13px] text-ds-ink placeholder:text-ds-ink/45 focus:outline-none transition-opacity duration-200 ${
                    isTopSearchExpanded
                      ? 'flex-1 opacity-100 pr-2'
                      : 'w-0 opacity-0 pointer-events-none'
                  }`}
                />
                {isTopSearchExpanded && searchFilter.query && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSearchFilter((prev) => ({ ...prev, query: '' }));
                      topSearchInputRef.current?.focus();
                    }}
                    aria-label="검색어 지우기"
                    className="w-6 h-6 mr-2 rounded-full flex items-center justify-center text-ds-ink/55 hover:text-ds-ink hover:bg-ds-ink/10 shrink-0 cursor-pointer transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>

              {/* Spatial Theme, Background & Framing Studio Switcher Button (Desktop only; moved into Account Popover on mobile) */}
              <button
                type="button"
                onClick={() =>
                  setOpenPopover((prev) => (prev === 'color' ? null : 'color'))
                }
                aria-label="공간 스타일, 배경 및 화면 설정"
                title="공간 스타일 · 배경 · 화면 설정"
                className={`hidden md:block w-11 h-11 rounded-full p-[3px] bg-white/90 shadow-lg shrink-0 transition-transform hover:scale-105 cursor-pointer ${
                  openPopover === 'color'
                    ? 'ring-2 ring-ds-accent ring-offset-2 ring-offset-ds-base'
                    : ''
                }`}
              >
                <span className="block w-full h-full rounded-full color-wheel-orb" />
              </button>

              {/* Notification Bell Button */}
              <button
                type="button"
                onClick={() =>
                  setOpenPopover((prev) =>
                    prev === 'notifications' ? null : 'notifications'
                  )
                }
                aria-label="알림"
                title="알림"
                className={`mr-glass-pill relative w-10 h-10 md:w-11 md:h-11 rounded-2xl items-center justify-center shrink-0 transition-all cursor-pointer ${
                  isMobileSearchActive ? 'hidden' : 'flex'
                } ${
                  openPopover === 'notifications'
                    ? 'ds-btn-solid'
                    : 'text-ds-ink/90 hover:text-ds-ink hover:scale-105'
                }`}
              >
                <Bell className="w-[18px] h-[18px] md:w-5 md:h-5" />
                {notifications.some((n) => n.unread) && (
                  <span
                    aria-hidden="true"
                    className="absolute top-2 right-2 w-2 h-2 rounded-full bg-ds-accent ring-2 ring-ds-base"
                  />
                )}
              </button>

              {/* My Account Profile Trigger (Portrait-in-Rank-Orb + Name + Department/HR Rank) */}
              <button
                type="button"
                onClick={() =>
                  setOpenPopover((prev) =>
                    prev === 'account' ? null : 'account'
                  )
                }
                aria-label="내 계정 및 권한 설정"
                title={`${currentUserRecord.name} · ${currentUserRecord.rank} · ${currentSystemRole}`}
                className={`mr-glass-pill w-10 h-10 p-1 rounded-full justify-center md:w-auto md:h-11 md:pl-2 md:pr-3 md:rounded-2xl items-center md:gap-2.5 shrink-0 transition-all cursor-pointer overflow-visible ${
                  isMobileSearchActive ? 'hidden' : 'flex'
                } ${
                  openPopover === 'account'
                    ? 'ring-2 ring-ds-accent/75'
                    : 'hover:scale-[1.02]'
                }`}
              >
                <span className="shrink-0 flex items-center justify-center overflow-visible">
                  <SpinningUserOrb
                    rank={currentUserRecord.rank}
                    roleCrest={currentSystemRole}
                    size={32}
                    avatarUrl={USER_AVATAR_URLS[0]}
                    userName={currentUserRecord.name}
                    showFloorGlow={false}
                    spinDurationSec={6.2}
                  />
                </span>
                <span className="hidden md:flex flex-col text-left leading-tight">
                  <span className="flex items-center gap-1.5">
                    <span className="text-[13px] font-semibold text-ds-ink whitespace-nowrap">
                      {currentUserRecord.name}
                    </span>
                    <span className="inline-flex items-center gap-1 px-1.5 py-[2px] rounded-md text-[10px] font-semibold bg-ds-ink/[0.08] border border-ds-ink/15 text-ds-ink/85 whitespace-nowrap leading-none">
                      <SystemRoleIcon
                        role={currentSystemRole}
                        className="w-2.5 h-2.5 shrink-0 text-ds-ink/75"
                      />
                      <span>{currentSystemRole}</span>
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-ds-ink/65 whitespace-nowrap mt-0.5">
                    <span>{currentUserRecord.department} ·</span>
                    <span
                      aria-hidden="true"
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{
                        backgroundColor:
                          RANK_CONFIG_MAP[currentUserRecord.rank].colorHex,
                      }}
                    />
                    <span>{currentUserRecord.rank}</span>
                  </span>
                </span>
                <ChevronDown
                  className={`hidden md:block w-3.5 h-3.5 text-ds-ink/60 transition-transform duration-200 shrink-0 ${
                    openPopover === 'account' ? 'rotate-180' : ''
                  }`}
                />
              </button>
            </div>

            {/* Bottom Tuck-Up Grabber inside Mobile Overlay */}
            {showMobileTopOverlay && (
              <button
                type="button"
                onClick={closeMobileTopOverlay}
                aria-label="상단 제어 메뉴 접기"
                className="mt-2 w-24 h-3 flex items-center justify-center cursor-pointer focus:outline-none"
              >
                <span className="w-10 h-[3.5px] rounded-full bg-ds-ink/30" />
              </button>
            )}
          </div>

        {/* Popover: Notifications */}
        {openPopover === 'notifications' && (
          <NotificationsPopover
            notifications={notifications}
            onClearAll={() => setNotifications([])}
            onSimulateProjectAdminAlert={handleSimulateProjectAdminAlert}
            onSimulateUrgentReportAlert={handleSimulateUrgentReportAlert}
            onSelectNotification={(item) => {
              setNotifications((prev) =>
                prev.map((n) =>
                  n.id === item.id ? { ...n, unread: false } : n
                )
              );
              setOpenPopover(null);
              if (item.type === 'urgent-report') {
                handleOpenOrbAlertInChat({
                  id: `noti-open-${item.id}-${Date.now()}`,
                  kind: 'report-overdue',
                  urgency: 'urgent',
                  projectId: item.projectId ?? 'report-weekly-overdue',
                  projectName: item.fileName,
                  partnerName: 'AX 연구소 · 정기 보고',
                  assignedBy: '보고서 마감 알림',
                  deadlineLabel: '오늘 18:00',
                  overdueLabel: item.extra ?? '2시간 경과',
                  reportType: 'weekly',
                  createdAtLabel: item.date,
                });
                return;
              }
              if (item.type === 'project-admin' && item.projectId) {
                const matchedProj = projects.find((p) => p.id === item.projectId);
                if (matchedProj) {
                  handleOpenOrbAlertInChat({
                    id: `noti-open-${item.id}-${Date.now()}`,
                    kind: 'project-admin-assigned',
                    projectId: matchedProj.id,
                    projectName: matchedProj.name,
                    partnerName: matchedProj.partnerName,
                    assignedBy: item.actor,
                    projectStatus: matchedProj.status,
                    createdAtLabel: item.date,
                  });
                  return;
                }
              }
              const matchedDoc = documents.find(
                (d) =>
                  d.fileName === item.fileName ||
                  item.fileName.startsWith(d.title)
              );
              if (matchedDoc && canUserAccessDocument(matchedDoc, viewerContext)) {
                setSelectedDocument(matchedDoc);
              } else {
                setActiveFolder('all');
              }
            }}
            onViewAllHistory={() => {
              setNotifications((prev) =>
                prev.map((n) => ({ ...n, unread: false }))
              );
              setOpenPopover(null);
              setIsDocHistoryOpen(true);
            }}
          />
        )}

        {/* Popover: My Account (Profile, Guide, 5-Role Permission Switcher, Logout) */}
        {openPopover === 'account' && (
          <AccountPopover
            userName={currentUserRecord.name}
            userTeam={currentUserRecord.department}
            userTitle={currentUserRecord.team ?? 'AI팀'}
            userRank={currentUserRecord.rank}
            userAvatarUrl={USER_AVATAR_URLS[0]}
            userEmail={currentUserRecord.email}
            currentSystemRole={currentSystemRole}
            isProjectAdmin={isProjectAdmin}
            managedProjectCount={managedProjectCount}
            activeThemeName={activeDesignTheme.name}
            onOpenThemeStudio={() => setOpenPopover('color')}
            onOpenProfileEdit={() => setIsProfileEditOpen(true)}
            onChangeSystemRole={handleChangeSystemRole}
            onOpenGuide={() => setIsGuideOpen(true)}
            onLogout={handleLogout}
            onClose={() => setOpenPopover(null)}
          />
        )}

        {/* Popover: 5 Spatial Design System Themes + Independent Background Switcher */}
        {openPopover === 'color' && (
          <div className="ds-modal-shell border border-ds-ink/16 shadow-2xl w-[min(368px,calc(100vw-20px))] max-h-[calc(100dvh-84px)] overflow-y-auto mr-scroll rounded-2xl p-3.5 sm:p-4 text-ds-ink flex flex-col gap-4">
            {/* Popover Header */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 ds-accent-icon shrink-0" />
                <div className="flex flex-col">
                  <span className="font-display text-sm font-semibold leading-tight">
                    공간 스타일 · 배경
                  </span>
                  <span className="text-[10.5px] text-ds-ink/55">
                    위젯 · 버튼 · 서비스 화면 전체에 일관 적용
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenPopover(null)}
                aria-label="스타일 설정 닫기"
                className="p-1 rounded-full text-ds-ink/60 hover:text-ds-ink cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Section 0: 화면 보기 방식 (공간형 모드 vs 대시보드 모드) */}
            <div className="flex flex-col gap-2 pb-3 border-b border-ds-ink/10">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-ds-ink/80">
                  화면 보기 방식
                </span>
                <span className="ds-accent-text font-medium">
                  {mainViewMode === 'spatial' ? '공간형 모드' : '대시보드 모드'}
                </span>
              </div>

              <div
                role="group"
                aria-label="화면 보기 방식 선택"
                className="grid grid-cols-2 gap-2"
              >
                {/* Option 1: 공간형 모드 */}
                <button
                  type="button"
                  aria-pressed={mainViewMode === 'spatial'}
                  onClick={() => handleSelectViewModeImmediate('spatial')}
                  className={`group relative rounded-xl p-2.5 text-left transition-all cursor-pointer flex flex-col gap-2 ${
                    mainViewMode === 'spatial'
                      ? 'ds-surface-card-active ring-1 ring-inset ring-ds-accent/55'
                      : 'ds-surface-card hover:border-ds-ink/25'
                  }`}
                >
                  {/* Mini 3-Wall Spatial Perspective Thumbnail */}
                  <div className="w-full h-[54px] rounded-lg bg-ds-ink/[0.06] border border-ds-ink/10 flex items-center justify-center overflow-hidden px-2">
                    <svg
                      viewBox="0 0 120 44"
                      className="w-full h-full"
                      aria-hidden="true"
                    >
                      {/* Left angled wall card */}
                      <polygon
                        points="6,6 28,11 28,35 6,40"
                        className={
                          mainViewMode === 'spatial'
                            ? 'fill-[var(--fd-accent)]/28 stroke-[var(--fd-accent)]'
                            : 'fill-current opacity-20 stroke-current'
                        }
                        strokeWidth="1.2"
                      />
                      {/* Center front wall card */}
                      <rect
                        x="33"
                        y="10"
                        width="54"
                        height="26"
                        rx="4"
                        className={
                          mainViewMode === 'spatial'
                            ? 'fill-[var(--fd-accent)]/42 stroke-[var(--fd-accent)]'
                            : 'fill-current opacity-30 stroke-current'
                        }
                        strokeWidth="1.4"
                      />
                      {/* Right angled wall card */}
                      <polygon
                        points="92,11 114,6 114,40 92,35"
                        className={
                          mainViewMode === 'spatial'
                            ? 'fill-[var(--fd-accent)]/28 stroke-[var(--fd-accent)]'
                            : 'fill-current opacity-20 stroke-current'
                        }
                        strokeWidth="1.2"
                      />
                    </svg>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-ds-ink truncate">
                        공간형 모드
                      </div>
                      <div className="text-[10px] text-ds-ink/55 truncate">
                        3D 공간 · 가로 슬라이딩
                      </div>
                    </div>
                    {mainViewMode === 'spatial' && (
                      <span className="w-4 h-4 rounded-full ds-btn-accent flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                </button>

                {/* Option 2: 대시보드 모드 */}
                <button
                  type="button"
                  aria-pressed={mainViewMode === 'dashboard'}
                  onClick={() => handleSelectViewModeImmediate('dashboard')}
                  className={`group relative rounded-xl p-2.5 text-left transition-all cursor-pointer flex flex-col gap-2 ${
                    mainViewMode === 'dashboard'
                      ? 'ds-surface-card-active ring-1 ring-inset ring-ds-accent/55'
                      : 'ds-surface-card hover:border-ds-ink/25'
                  }`}
                >
                  {/* Mini 12-Col Flat Dashboard Grid Thumbnail */}
                  <div className="w-full h-[54px] rounded-lg bg-ds-ink/[0.06] border border-ds-ink/10 flex items-center justify-center overflow-hidden px-2">
                    <svg
                      viewBox="0 0 120 44"
                      className="w-full h-full"
                      aria-hidden="true"
                    >
                      {/* Top wide search widget */}
                      <rect
                        x="8"
                        y="5"
                        width="104"
                        height="10"
                        rx="2.5"
                        className={
                          mainViewMode === 'dashboard'
                            ? 'fill-[var(--fd-accent)]/42 stroke-[var(--fd-accent)]'
                            : 'fill-current opacity-30 stroke-current'
                        }
                        strokeWidth="1.3"
                      />
                      {/* Row 2: 2 balanced cards */}
                      <rect
                        x="8"
                        y="18"
                        width="50"
                        height="10"
                        rx="2.5"
                        className={
                          mainViewMode === 'dashboard'
                            ? 'fill-[var(--fd-accent)]/30 stroke-[var(--fd-accent)]'
                            : 'fill-current opacity-22 stroke-current'
                        }
                        strokeWidth="1.2"
                      />
                      <rect
                        x="62"
                        y="18"
                        width="50"
                        height="10"
                        rx="2.5"
                        className={
                          mainViewMode === 'dashboard'
                            ? 'fill-[var(--fd-accent)]/30 stroke-[var(--fd-accent)]'
                            : 'fill-current opacity-22 stroke-current'
                        }
                        strokeWidth="1.2"
                      />
                      {/* Row 3: 3 balanced cards */}
                      <rect
                        x="8"
                        y="31"
                        width="32"
                        height="9"
                        rx="2"
                        className={
                          mainViewMode === 'dashboard'
                            ? 'fill-[var(--fd-accent)]/24 stroke-[var(--fd-accent)]'
                            : 'fill-current opacity-18 stroke-current'
                        }
                        strokeWidth="1.1"
                      />
                      <rect
                        x="44"
                        y="31"
                        width="32"
                        height="9"
                        rx="2"
                        className={
                          mainViewMode === 'dashboard'
                            ? 'fill-[var(--fd-accent)]/24 stroke-[var(--fd-accent)]'
                            : 'fill-current opacity-18 stroke-current'
                        }
                        strokeWidth="1.1"
                      />
                      <rect
                        x="80"
                        y="31"
                        width="32"
                        height="9"
                        rx="2"
                        className={
                          mainViewMode === 'dashboard'
                            ? 'fill-[var(--fd-accent)]/24 stroke-[var(--fd-accent)]'
                            : 'fill-current opacity-18 stroke-current'
                        }
                        strokeWidth="1.1"
                      />
                    </svg>
                  </div>

                  <div className="flex items-center justify-between gap-1">
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-ds-ink truncate">
                        대시보드 모드
                      </div>
                      <div className="text-[10px] text-ds-ink/55 truncate">
                        정면 정렬 · 반응형 그리드
                      </div>
                    </div>
                    {mainViewMode === 'dashboard' && (
                      <span className="w-4 h-4 rounded-full ds-btn-accent flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                    )}
                  </div>
                </button>
              </div>
            </div>

            {/* Section 0.5: 위젯 관리 (공간형 모드 전용 — 대시보드 모드는 '위젯 편집'에서 직접 추가·제거·이동·크기 조절) */}
            {mainViewMode === 'spatial' && (
              <WidgetManagementSection
                mode="spatial"
                config={appliedLayoutPrefs.spatial}
                accessibleWidgetIds={accessibleWidgetIds}
                onChangeConfig={handleUpdateActiveModeLayoutImmediate}
                onRequestReset={() =>
                  setResetConfirmContext({
                    source: 'settings',
                    mode: 'spatial',
                  })
                }
              />
            )}

            {/* Section 1: 5 Curated Spatial Style Themes */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-ds-ink/80">
                  공간 스타일 테마 (5가지)
                </span>
                <span className="ds-accent-text font-medium">
                  {activeDesignTheme.name} · {activeDesignTheme.subtitle}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {SPATIAL_DESIGN_THEMES.map((theme, idx) => {
                  const active = theme.id === activeDesignTheme.id;
                  return (
                    <button
                      key={theme.id}
                      type="button"
                      onClick={() =>
                        updateState({ themeId: theme.id, lightOn: true })
                      }
                      className={`group relative rounded-xl px-3 py-2.5 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                        idx === 0 ? 'col-span-2' : ''
                      } ${
                        active ? 'ds-surface-card-active' : 'ds-surface-card'
                      }`}
                    >
                      {/* 3-Tone Palette Swatch */}
                      <span
                        className="w-8 h-8 rounded-lg shrink-0 border border-ds-ink/20 shadow-inner relative overflow-hidden"
                        style={{
                          background: `linear-gradient(135deg, ${theme.previewSwatches[0]} 0%, ${theme.previewSwatches[2]} 100%)`,
                        }}
                      >
                        <span
                          className="absolute right-1 bottom-1 w-2.5 h-2.5 rounded-full shadow-sm"
                          style={{ background: theme.previewSwatches[1] }}
                        />
                      </span>

                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold text-ds-ink truncate">
                          {theme.name}
                        </div>
                        <div className="text-[10.5px] text-ds-ink/60 truncate">
                          {theme.subtitle}
                        </div>
                      </div>

                      {active && (
                        <span className="w-5 h-5 rounded-full ds-btn-accent flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="h-px bg-ds-ink/12" />

            {/* Section 2: Independent Background Switcher (Muted in Dashboard Mode) */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold text-ds-ink/80">
                  <ImageIcon className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                  <span>배경만 따로 변경</span>
                </span>
                {mainViewMode === 'dashboard' ? (
                  <span className="px-2 py-0.5 rounded-full bg-ds-ink/[0.08] text-[10px] font-medium text-ds-ink/55">
                    테마 배경색 자동 적용
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => setBgSelection('theme')}
                    className={`px-2.5 py-1 rounded-full text-[10.5px] font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                      bgSelection === 'theme' ? 'ds-btn-accent' : 'ds-btn-ghost'
                    }`}
                  >
                    <Link2 className="w-3 h-3" />
                    <span>테마 연동</span>
                  </button>
                )}
              </div>

              <div
                aria-disabled={mainViewMode === 'dashboard'}
                className={`grid grid-cols-3 gap-2 transition-opacity ${
                  mainViewMode === 'dashboard'
                    ? 'opacity-40 pointer-events-none select-none grayscale-[35%]'
                    : ''
                }`}
              >
                {SPATIAL_DESIGN_THEMES.map((theme) => {
                  const isSelectedBg = bgSelection === theme.id;
                  const isLinkedBg =
                    bgSelection === 'theme' &&
                    activeDesignTheme.id === theme.id;
                  return (
                    <button
                      key={`bg-${theme.id}`}
                      type="button"
                      onClick={() => setBgSelection(theme.id)}
                      title={`${theme.name} 배경만 적용 (스타일 유지)`}
                      className={`group relative aspect-[16/10] rounded-xl overflow-hidden border transition-all cursor-pointer ${
                        isSelectedBg
                          ? 'border-ds-accent ring-2 ring-ds-accent/70 scale-[1.02]'
                          : isLinkedBg
                            ? 'border-ds-ink/50'
                            : 'border-ds-ink/18 hover:border-ds-ink/40'
                      }`}
                    >
                      <img
                        src={theme.backgroundSrc}
                        alt={theme.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/85 via-black/45 to-transparent"
                      />
                      <span className="absolute bottom-1 left-1.5 right-1.5 text-[10px] font-semibold text-white truncate text-left">
                        {theme.name}
                      </span>
                      {(isSelectedBg || isLinkedBg) && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-full ds-btn-accent flex items-center justify-center shadow">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </button>
                  );
                })}

                {/* 6th Tile: Custom User Background Upload */}
                <button
                  type="button"
                  onClick={() => {
                    if (customBgUrl && bgSelection !== 'custom') {
                      setBgSelection('custom');
                    } else {
                      customBgInputRef.current?.click();
                    }
                  }}
                  title="내 이미지로 배경 변경"
                  className={`group relative aspect-[16/10] rounded-xl overflow-hidden border border-dashed transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                    bgSelection === 'custom' && customBgUrl
                      ? 'border-solid border-ds-accent ring-2 ring-ds-accent/70'
                      : 'border-ds-ink/28 bg-ds-ink/[0.06] hover:bg-ds-ink/[0.12] hover:border-ds-ink/50'
                  }`}
                >
                  {customBgUrl ? (
                    <>
                      <img
                        src={customBgUrl}
                        alt="사용자 배경"
                        className="w-full h-full object-cover"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-7 bg-gradient-to-t from-black/85 via-black/45 to-transparent"
                      />
                      <span className="absolute bottom-1 left-1.5 right-1.5 text-[10px] font-semibold text-white truncate text-left">
                        내 배경
                      </span>
                      {bgSelection === 'custom' && (
                        <span className="absolute top-1 right-1 w-4 h-4 rounded-full ds-btn-accent flex items-center justify-center shadow">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                        </span>
                      )}
                    </>
                  ) : (
                    <>
                      <Upload className="w-3.5 h-3.5 ds-accent-icon" />
                      <span className="text-[10px] font-semibold text-ds-ink/85">
                        내 사진
                      </span>
                    </>
                  )}
                </button>
              </div>

              {customBgUrl && (
                <div className="flex items-center justify-between text-[10.5px] text-ds-ink/60">
                  <span>현재 배경: {backdropConfig.label}</span>
                  <button
                    type="button"
                    onClick={() => customBgInputRef.current?.click()}
                    className="ds-accent-text hover:underline cursor-pointer font-medium"
                  >
                    다른 사진 불러오기
                  </button>
                </div>
              )}
            </div>

            <div className="h-px bg-ds-ink/12" />

            {/* Section 3: Ambient Lighting & Night Mode */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 font-semibold text-ds-ink/80">
                  <Sun className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                  <span>조명 · 야간 모드</span>
                </span>
                <span className="font-medium text-ds-ink/65 tabular-nums">
                  {state.sleepModeOn
                    ? '야간 저조도'
                    : state.lightOn
                      ? `밝기 ${state.lightBrightness}%`
                      : '조명 꺼짐'}
                </span>
              </div>

              <div className="ds-surface-card rounded-xl p-3 flex flex-col gap-3">
                {/* Night Routine (Low-Light Focus Mode) */}
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <Moon className="w-3.5 h-3.5 text-ds-ink/75 shrink-0" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-xs font-semibold text-ds-ink leading-tight">
                        야간 모드
                      </span>
                      <span className="text-[10.5px] text-ds-ink/55 truncate">
                        저조도 집중 화면 전환
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={state.sleepModeOn}
                    aria-label="야간 모드 전환"
                    onClick={() => {
                      const next = !state.sleepModeOn;
                      updateState({
                        sleepModeOn: next,
                        lightOn: true,
                        lightBrightness: next ? 16 : 75,
                        curtainOpenness: next ? 8 : 60,
                      });
                    }}
                    className={`relative w-10 h-5.5 rounded-full transition-colors cursor-pointer shrink-0 ${
                      state.sleepModeOn ? 'bg-ds-accent' : 'bg-ds-ink/15'
                    } border border-ds-ink/25`}
                  >
                    <span
                      className={`block w-4 h-4 rounded-full bg-ds-solid-bg shadow-sm transition-transform duration-200 ${
                        state.sleepModeOn ? 'translate-x-5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                <div className="h-px bg-ds-ink/10" />

                {/* Light On/Off + Brightness Slider */}
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <Sun className="w-3.5 h-3.5 text-ds-ink/75 shrink-0" />
                      <span className="text-xs font-semibold text-ds-ink">
                        {state.lightOn ? '화면 조명 켜짐' : '화면 조명 꺼짐'}
                      </span>
                    </div>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={state.lightOn}
                      aria-label="화면 조명 켜기/끄기"
                      onClick={() => updateState({ lightOn: !state.lightOn })}
                      className={`relative w-10 h-5.5 rounded-full transition-colors cursor-pointer shrink-0 ${
                        state.lightOn ? 'bg-ds-accent' : 'bg-ds-ink/15'
                      } border border-ds-ink/25`}
                    >
                      <span
                        className={`block w-4 h-4 rounded-full bg-ds-solid-bg shadow-sm transition-transform duration-200 ${
                          state.lightOn ? 'translate-x-5' : 'translate-x-0.5'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] text-ds-ink/60 shrink-0">
                      밝기
                    </span>
                    <div className="relative flex-1 h-6 flex items-center">
                      <div className="w-full h-1.5 rounded-full bg-ds-ink/18 border border-ds-ink/10 overflow-hidden pointer-events-none">
                        <div
                          className={`h-full rounded-full transition-[width] duration-75 ${
                            state.lightOn ? 'bg-ds-accent' : 'bg-ds-ink/15'
                          }`}
                          style={{
                            width: `${state.lightOn ? state.lightBrightness : 0}%`,
                          }}
                        />
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={state.lightOn ? state.lightBrightness : 0}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          updateState({
                            lightBrightness: val,
                            lightOn: val > 0,
                            sleepModeOn: val <= 20 ? state.sleepModeOn : false,
                          });
                        }}
                        aria-label="화면 조명 밝기"
                        className="mr-slider absolute inset-0 w-full h-full"
                      />
                    </div>
                    <span className="text-xs font-semibold tabular-nums text-ds-ink w-9 text-right shrink-0">
                      {state.lightOn ? `${state.lightBrightness}%` : '0%'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="hidden md:block h-px bg-ds-ink/12" />

            {/* Section 4: Spatial Framing Settings (Corner Fold Angle + Reset, Desktop only) */}
            <div className="hidden md:flex flex-col gap-2.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="flex items-center gap-1.5 font-semibold text-ds-ink/80">
                  <Settings className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                  <span>공간 화면 설정</span>
                </span>
                <span className="font-semibold text-ds-ink tabular-nums">
                  {wallAngle}°
                </span>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex justify-between text-[11px] text-ds-ink/65">
                  <span>Corner Fold Angle</span>
                </div>
                <div className="relative h-6 flex items-center">
                  <div className="w-full h-1.5 rounded-full bg-ds-ink/18 border border-ds-ink/10 overflow-hidden pointer-events-none">
                    <div
                      className="h-full rounded-full bg-ds-accent transition-[width] duration-75"
                      style={{
                        width: `${((wallAngle - 42) / (80 - 42)) * 100}%`,
                      }}
                    />
                  </div>
                  <input
                    type="range"
                    min={42}
                    max={80}
                    value={wallAngle}
                    onChange={(e) => setWallAngle(Number(e.target.value))}
                    aria-label="Wall corner fold angle"
                    className="mr-slider absolute inset-0 w-full h-full"
                  />
                </div>
              </div>

              <button
                type="button"
                onClick={resetHeroCornerView}
                className="w-full py-2 rounded-xl bg-ds-ink/12 hover:bg-ds-ink/20 text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Corner Bend Framing</span>
              </button>
            </div>
          </div>
        )}
      </header>

      {/* ==================== BOTTOM DEAD-CENTER ROLLING PERMISSION ORB + SYMMETRIC CONTROLS ==================== */}
      <footer
        data-ui-chrome
        className={`fixed bottom-[max(0.875rem,env(safe-area-inset-bottom))] sm:bottom-6 inset-x-0 z-40 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3.5 px-2.5 sm:px-4 pointer-events-none transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mainViewMode === 'dashboard' ||
          activeFolder ||
          isPartnerGalleryOpen ||
          isProjectShuffleOpen ||
          isUserHierarchyOpen ||
          isDocAutoGenOpen ||
          isReportWriterOpen ||
          isIntegratedSearchOpen
            ? 'translate-y-[140px] opacity-0'
            : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Left Navigation Pill */}
        <div className="justify-self-end max-w-full pointer-events-auto mr-glass-pill rounded-full px-1.5 sm:px-2 py-1.5 flex items-center gap-0.5 xl:gap-1 overflow-hidden">
          <button
            type="button"
            onClick={() => stepScreen(-1)}
            aria-label="Slide cards rightward around wall corner"
            className="w-8 h-8 rounded-full bg-ds-ink/10 hover:bg-ds-ink/20 flex items-center justify-center text-ds-ink transition-colors cursor-pointer shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            className="hidden lg:flex items-center gap-0.5 xl:gap-1 pr-0.5 overflow-x-auto mr-scroll"
            role="group"
            aria-label="Left wall panels"
          >
            {dynamicAnchors
              .slice(0, Math.ceil(dynamicAnchors.length / 2))
              .map((anchor) => {
              const active =
                (mainViewMode === 'dashboard'
                  ? dashboardActiveAnchorId
                  : activeAnchorId) === anchor.id;
              return (
                <button
                  key={anchor.id}
                  type="button"
                  onClick={() => glideToAnchor(anchor.id)}
                  className={`px-2 xl:px-2.5 py-1 rounded-full text-[11px] xl:text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'ds-btn-solid shadow-sm'
                      : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/12'
                  }`}
                >
                  {anchor.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Center Spacer Cradle for the Floating Rolling Orb (mathematically dead-center at 50vw) */}
        <div
          aria-hidden="true"
          className="justify-self-center transition-[width] duration-300 shrink-0"
          style={{
            width: isChatOpen ? '0px' : isMobileViewport ? '80px' : '96px',
            height: '46px',
          }}
        />

        {/* Right Navigation & Wall Flow Pill */}
        <div className="justify-self-start max-w-full pointer-events-auto mr-glass-pill rounded-full px-1.5 sm:px-2 py-1.5 flex items-center gap-0.5 xl:gap-1 overflow-hidden">
          <div
            className="hidden lg:flex items-center gap-0.5 xl:gap-1 pl-0.5 overflow-x-auto mr-scroll"
            role="group"
            aria-label="Right wall panels"
          >
            {dynamicAnchors
              .slice(Math.ceil(dynamicAnchors.length / 2))
              .map((anchor) => {
              const active =
                (mainViewMode === 'dashboard'
                  ? dashboardActiveAnchorId
                  : activeAnchorId) === anchor.id;
              return (
                <button
                  key={anchor.id}
                  type="button"
                  onClick={() => glideToAnchor(anchor.id)}
                  className={`px-2 xl:px-2.5 py-1 rounded-full text-[11px] xl:text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'ds-btn-solid shadow-sm'
                      : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/12'
                  }`}
                >
                  {anchor.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => stepScreen(1)}
            aria-label="Slide cards leftward around wall corner"
            className="w-8 h-8 rounded-full bg-ds-ink/10 hover:bg-ds-ink/20 flex items-center justify-center text-ds-ink transition-colors cursor-pointer shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setAutoFlow((prev) => !prev)}
            aria-label={autoFlow ? '자동 흐름 일시정지' : '자동 흐름 시작'}
            className={`w-8 h-8 sm:w-auto sm:h-auto sm:px-2.5 xl:px-3 sm:py-1 rounded-full text-[11px] xl:text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer shrink-0 ${
              autoFlow
                ? 'ds-btn-solid'
                : 'bg-ds-ink/10 text-ds-ink hover:bg-ds-ink/20'
            }`}
          >
            {autoFlow ? (
              <Pause className="w-3 h-3" />
            ) : (
              <Play className="w-3 h-3" />
            )}
            <span className="hidden sm:inline">
              {autoFlow ? 'Flowing' : 'Wall Flow'}
            </span>
          </button>
        </div>
      </footer>

      {/* ==================== DASHBOARD MODE PERSISTENT LEFT ICON SIDEBAR + MOBILE TOP NAV & DRAWER ==================== */}
      {isLoggedIn && mainViewMode === 'dashboard' && (
        <DashboardIconSidebar
          activeModule={activeDashboardModule}
          accessibleWidgetIds={accessibleWidgetIds}
          onSelectModule={handleSelectDashboardModule}
          sessionTimerSlot={
            <SessionTimerPill isLoggedIn={isLoggedIn} hidden={false} />
          }
          profileAvatarSlot={
            <SpinningUserOrb
              rank={currentUserRecord.rank}
              roleCrest={currentSystemRole}
              size={28}
              avatarUrl={USER_AVATAR_URLS[0]}
              userName={currentUserRecord.name}
              showFloorGlow={false}
              spinDurationSec={6.2}
            />
          }
          userName={currentUserRecord.name}
          userSubLabel={`${currentUserRecord.department} · ${currentUserRecord.rank}`}
          hasUnreadNotifications={notifications.some((n) => n.unread)}
          activePopover={openPopover}
          onToggleNotifications={() =>
            setOpenPopover((prev) =>
              prev === 'notifications' ? null : 'notifications'
            )
          }
          onToggleSettings={() =>
            setOpenPopover((prev) => (prev === 'color' ? null : 'color'))
          }
          onToggleAccount={() =>
            setOpenPopover((prev) => (prev === 'account' ? null : 'account'))
          }
          onOpenProfileEdit={() => {
            setOpenPopover(null);
            setIsProfileEditOpen(true);
          }}
          onOpenAIChat={() => setIsChatOpen(true)}
        />
      )}

      {/* ==================== MODULE WORKSPACE OVERLAYS (Docked beside Left Sidebar in Dashboard Mode) ==================== */}
      <div
        className={
          isLoggedIn && mainViewMode === 'dashboard'
            ? 'ds-dashboard-module-host'
            : undefined
        }
      >
      {/* ==================== 3D FANNED FOLDER CABINET OVERLAY ==================== */}
      <FolderBrowserModal
        activeFolder={activeFolder}
        onClose={() => setActiveFolder(null)}
        documents={documents}
        customFolders={customFolders}
        favoriteDocIds={favoriteDocIds}
        permissionLevel={state.permissionLevel}
        viewerContext={viewerContext}
        users={users}
        projects={projects}
        onToggleFavorite={(docId) =>
          setFavoriteDocIds((prev) =>
            prev.includes(docId)
              ? prev.filter((id) => id !== docId)
              : [...prev, docId]
          )
        }
        onSelectDocument={(doc) => {
          setSelectedDocument(doc);
        }}
        onUploadFiles={handleUploadFiles}
        onCreateFolder={handleCreateFolder}
        onUpdateDocument={handleUpdateDocument}
        onLinkDocumentToFolder={handleLinkDocumentToFolder}
        onRequestDeleteDocument={handleRequestDeleteDocument}
        deleteRequests={deleteRequests}
        onCancelDeleteRequest={handleCancelDeleteRequest}
        onApproveDeleteRequest={handleApproveDeleteRequest}
        onRejectDeleteRequest={handleRejectDeleteRequest}
        hasDocumentDetailOpen={Boolean(selectedDocument)}
        onMobileOverlayChange={handleMobileSubOverlayChange}
      />

      {/* ==================== RECENT REGISTERED DOCUMENTS PANEL ==================== */}
      <RecentDocumentsModal
        isOpen={isRecentDocsOpen}
        documents={documents}
        permissionLevel={state.permissionLevel}
        viewerContext={viewerContext}
        onSelectDocumentById={(docId) => {
          const target = documents.find(
            (doc) =>
              doc.id === docId && canUserAccessDocument(doc, viewerContext)
          );
          if (!target) return;
          setIsRecentDocsOpen(false);
          setSelectedDocument(target);
        }}
        onClose={() => setIsRecentDocsOpen(false)}
      />

      {/* ==================== TWO-PANEL SPATIAL DOCUMENT DETAIL & PREVIEW ==================== */}
      <DocumentDetailModal
        document={selectedDocument}
        slides={slides}
        elevated={isIntegratedSearchOpen || Boolean(activeFolder)}
        isFavorite={
          selectedDocument ? favoriteDocIds.includes(selectedDocument.id) : false
        }
        onToggleFavorite={(docId) =>
          setFavoriteDocIds((prev) =>
            prev.includes(docId)
              ? prev.filter((id) => id !== docId)
              : [...prev, docId]
          )
        }
        onClose={() => setSelectedDocument(null)}
      />

      {/* ==================== 3D REVOLVING PARTNER GALLERY OVERLAY ==================== */}
      <PartnerGalleryModal
        isOpen={isPartnerGalleryOpen}
        onClose={() => {
          setIsPartnerGalleryOpen(false);
          setFocusedPartnerId(null);
        }}
        partners={partners}
        favoritePartnerIds={favoritePartnerIds}
        onToggleFavoritePartner={toggleFavoritePartner}
        onAddPartner={(newPartner) =>
          setPartners((prev) => [newPartner, ...prev])
        }
        onSelectLinkedProject={handleOpenLinkedProject}
        initialPartnerId={focusedPartnerId}
        theme={
          ROOM_COLOR_THEMES.find((t) => t.id === state.themeId) ??
          ROOM_COLOR_THEMES[0]
        }
      />

      {/* ==================== 3D CARD SHUFFLE PROJECT LIST OVERLAY ==================== */}
      <ProjectShuffleModal
        isOpen={isProjectShuffleOpen}
        onClose={() => {
          setIsProjectShuffleOpen(false);
          setFocusedProjectId(null);
        }}
        projects={projects}
        favoriteProjectIds={favoriteProjectIds}
        onToggleFavoriteProject={toggleFavoriteProject}
        onAddProject={(newProject) => {
          const nextProjects = [newProject, ...projects];
          setProjects(nextProjects);
          const savedAdminMap: Record<string, ProjectAdminMember[]> = {};
          nextProjects.forEach((p) => {
            savedAdminMap[p.id] = p.projectAdmins ?? [];
          });
          writeJsonStorage(PROJECT_ADMINS_STORAGE_KEY, savedAdminMap);
          const includesMe = (newProject.projectAdmins ?? []).some(
            (m) => m.id === CURRENT_USER_PROJECT_ADMIN.id
          );
          if (includesMe) {
            const coAdmin = (newProject.projectAdmins ?? []).find(
              (m) => m.id !== CURRENT_USER_PROJECT_ADMIN.id
            );
            triggerProjectAdminOrbAlert(
              newProject,
              coAdmin?.name ?? '프로젝트 등록자',
              coAdmin?.rank
            );
          }
        }}
        onUpdateProject={(updatedProject) => {
          const prevProject = projects.find((p) => p.id === updatedProject.id);
          const wasAdmin = (prevProject?.projectAdmins ?? []).some(
            (m) => m.id === CURRENT_USER_PROJECT_ADMIN.id
          );
          const isNowAdmin = (updatedProject.projectAdmins ?? []).some(
            (m) => m.id === CURRENT_USER_PROJECT_ADMIN.id
          );
          const nextProjects = projects.map((p) =>
            p.id === updatedProject.id ? updatedProject : p
          );
          setProjects(nextProjects);
          const savedAdminMap: Record<string, ProjectAdminMember[]> = {};
          nextProjects.forEach((p) => {
            savedAdminMap[p.id] = p.projectAdmins ?? [];
          });
          writeJsonStorage(PROJECT_ADMINS_STORAGE_KEY, savedAdminMap);
          if (!wasAdmin && isNowAdmin) {
            const coAdmin = (updatedProject.projectAdmins ?? []).find(
              (m) => m.id !== CURRENT_USER_PROJECT_ADMIN.id
            );
            triggerProjectAdminOrbAlert(
              updatedProject,
              coAdmin?.name ?? '관리자',
              coAdmin?.rank
            );
          }
        }}
        onSelectPartner={handleOpenPartnerFromProject}
        isProjectAdmin={isProjectAdmin}
        initialProjectId={focusedProjectId}
        theme={
          ROOM_COLOR_THEMES.find((t) => t.id === state.themeId) ??
          ROOM_COLOR_THEMES[0]
        }
      />

      {/* ==================== LUMINOUS ORB USER HIERARCHY OVERLAY ==================== */}
      <UserHierarchyModal
        isOpen={isUserHierarchyOpen}
        onClose={() => setIsUserHierarchyOpen(false)}
        users={users}
        projects={projects}
        currentSystemRole={currentSystemRole}
        currentUserId={currentUserRecord.id}
        currentUserDepartment={currentUserRecord.department}
        currentUserTeam={currentUserRecord.team}
        onAddUser={handleAddUser}
        onUpdateUser={handleUpdateUser}
        onAssignProjectAdmin={handleAssignProjectAdmin}
      />

      {/* ==================== FULL-SCREEN BOARD EXPLORER OVERLAY ==================== */}
      <BoardExplorerModal
        isOpen={isBoardExplorerOpen}
        onClose={() => setIsBoardExplorerOpen(false)}
        boardState={boardState}
        theme={
          ROOM_COLOR_THEMES.find((t) => t.id === state.themeId) ??
          ROOM_COLOR_THEMES[0]
        }
        currentUserId={currentUserRecord.id}
        onUpdateBoard={handleUpdateBoard}
        onAddBoardPost={handleAddBoardPost}
        onUpdateBoardPost={handleUpdateBoardPost}
        onDeleteBoardPost={handleDeleteBoardPost}
        onToggleBoardBookmark={handleToggleBoardBookmark}
        onOpenBoardPost={handleOpenBoardPost}
        onAddBoardComment={handleAddBoardComment}
        isFullscreenWorkspace={mainViewMode === 'dashboard'}
      />

      {/* ==================== QUICK UPLOAD REGISTRATION SETTINGS MODAL ==================== */}
      <QuickUploadRegisterModal
        isOpen={isQuickUploadModalOpen}
        initialFiles={quickUploadFiles ?? []}
        users={users}
        projects={projects}
        defaultPermissionLevel={state.permissionLevel}
        onClose={() => setQuickUploadFiles(null)}
        onConfirmRegister={handleConfirmQuickUploadRegister}
      />

      {/* ==================== FULL-SCREEN INTEGRATED DOCUMENT SEARCH STUDIO ==================== */}
      <IntegratedSearchModal
        isOpen={isIntegratedSearchOpen}
        onClose={() => setIsIntegratedSearchOpen(false)}
        documents={documents}
        favoriteDocIds={favoriteDocIds}
        permissionLevel={state.permissionLevel}
        viewerContext={viewerContext}
        searchFilter={searchFilter}
        onUpdateSearchFilter={(patch) =>
          setSearchFilter((prev) => ({ ...prev, ...patch }))
        }
        onResetSearchFilter={() =>
          setSearchFilter((prev) => ({
            ...INITIAL_SEARCH_FILTER,
            filterOpen: prev.filterOpen,
          }))
        }
        onToggleFavorite={(docId) =>
          setFavoriteDocIds((prev) =>
            prev.includes(docId)
              ? prev.filter((id) => id !== docId)
              : [...prev, docId]
          )
        }
        onSelectDocument={(doc) => setSelectedDocument(doc)}
        hasDocumentModalOpen={Boolean(selectedDocument)}
        onMobileOverlayChange={handleMobileSubOverlayChange}
      />

      {/* ==================== DOCUMENT AUTO-GENERATION & SLIDE SEARCH STUDIO ==================== */}
      <DocAutoGenModal
        isOpen={isDocAutoGenOpen}
        onClose={() => setIsDocAutoGenOpen(false)}
        initialTab={docGenInitialTab}
        initialQuery={docGenInitialQuery}
        slides={slides}
        onAddUserSlides={(newSlides) => {
          setSlides((prev) => [...newSlides, ...prev]);
          const addedDocs = buildSlideArchiveDocuments(newSlides);
          if (addedDocs.length > 0) {
            setDocuments((prev) => {
              const existingNames = new Set(prev.map((d) => d.fileName));
              const uniqueNew = addedDocs.filter(
                (d) => !existingNames.has(d.fileName)
              );
              return uniqueNew.length > 0 ? [...uniqueNew, ...prev] : prev;
            });
          }
        }}
        selectedSlideIds={selectedSlideIds}
        onChangeSelectedSlideIds={setSelectedSlideIds}
        onRegisterProposalDoc={handleRegisterProposalDoc}
        defaultPermissionLevel={state.permissionLevel}
      />

      {/* ==================== REPORT WRITER WORKSPACE (주간보고 / 월간보고 / 이전 보고서 활용) ==================== */}
      <ReportWriterModal
        isOpen={isReportWriterOpen}
        launchMode={reportLaunchMode}
        reports={reports}
        onSaveReport={(saved) =>
          setReports((prev) => [
            saved,
            ...prev.filter((item) => item.id !== saved.id),
          ])
        }
        onDeleteReport={(reportId) =>
          setReports((prev) => prev.filter((item) => item.id !== reportId))
        }
        onClose={() => setIsReportWriterOpen(false)}
      />
      </div>

      {/* ==================== NON-DESTRUCTIVE AI CHATBOT OVERLAY (MINI FLOATING <-> EXPANDED POPUP) ==================== */}
      <AIChatModal
        isOpen={isChatOpen}
        mode={chatMode}
        onChangeMode={setChatMode}
        onClose={() => {
          setIsChatOpen(false);
          setChatMode('mini');
        }}
        state={state}
        documents={documents}
        viewerContext={viewerContext}
        userRank={currentUserRecord.rank}
        onOpenSettings={() =>
          setOpenPopover((prev) => (prev === 'account' ? null : 'account'))
        }
        hasOtherModalOpen={hasOtherModalOpen}
        anchorCenter={activeOrbAnchorCenter}
        viewport={viewport}
        isMobileViewport={isMobileViewport}
        isDraggingAnchor={isDraggingOrb}
        onHeaderDragStart={handleStartOrbDrag}
        deliveredAlert={deliveredChatAlert}
        onConsumeDeliveredAlert={(alertId) =>
          setDeliveredChatAlert((curr) => (curr?.id === alertId ? null : curr))
        }
        onNavigateToProject={handleNavigateToProjectFromChat}
        onNavigateToReport={handleNavigateToReportFromChat}
      />

      {/* ==================== DOCUMENT CHANGE HISTORY & WORKSPACE GUIDE MODALS ==================== */}
      <DocumentHistoryModal
        isOpen={isDocHistoryOpen}
        items={[...notifications, ...ARCHIVED_DOC_HISTORY]}
        onClose={() => setIsDocHistoryOpen(false)}
        onOpenFolder={() => setActiveFolder('all')}
      />
      <WorkspaceGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
      />
      <MyProfileEditDrawer
        isOpen={isProfileEditOpen}
        user={currentUserRecord}
        currentSystemRole={currentSystemRole}
        avatarUrl={USER_AVATAR_URLS[0]}
        onSaveProfile={handleUpdateOwnProfile}
        onClose={() => setIsProfileEditOpen(false)}
        onSuccessToast={(msg) => setProfileSuccessToast(msg)}
      />

      {/* Profile Save Success Toast */}
      <AnimatePresence>
        {profileSuccessToast && (
          <motion.div
            key="profile-save-toast"
            role="status"
            aria-live="polite"
            data-ui-chrome
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[450] max-w-[92vw] px-4 py-2.5 rounded-2xl ds-modal-shell border border-ds-border shadow-xl text-xs font-semibold text-ds-ink flex items-center gap-2"
          >
            <Check className="w-4 h-4 ds-accent-icon shrink-0" />
            <span>{profileSuccessToast}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== FLOATING ROLLING AI ORB + HIGHEST Z-INDEX ALERT TOAST ==================== */}
      {(() => {
        const activeOrbUrgency: 'normal' | 'urgent' = pendingOrbAlerts.some(
          (a) => a.urgency === 'urgent'
        )
          ? 'urgent'
          : 'normal';
        const useCompactAiPill = Boolean(
          isLoggedIn &&
            hasAnyDetailModalOpen &&
            !isChatOpen &&
            !isOrbLockedInDesktopDashboardNav
        );
        const isSuppressedBySubOverlay = Boolean(
          (isProfileEditOpen && isMobileViewport) ||
            (mobileSubOverlayCount > 0 && viewport.w < 1024)
        );
        const isOrbVisible =
          isLoggedIn &&
          !((isSuppressedBySubOverlay || useCompactAiPill) && !isChatOpen);
        const showDetailAiPill = Boolean(
          useCompactAiPill && !isSuppressedBySubOverlay
        );
        const showOrbToast = Boolean(
          isOrbVisible && visibleToastAlert && !isChatOpen
        );
        const isToastUrgent = visibleToastAlert?.urgency === 'urgent';
        const placeToastBeside =
          isOrbInDashboardNav || isOrbDockedTopRight || activeOrbPos.y < 140;
        const toastOnRightSide = activeOrbAnchorCenter.x < viewport.w * 0.45;

        return (
          <>
          <motion.div
            data-ui-chrome
            aria-hidden={!isOrbVisible}
            initial={false}
            onPointerDown={(e) => {
              if (
                isOrbVisible &&
                !isOrbLockedInDesktopDashboardNav &&
                !isOrbLockedMobileBottomLeft
              ) {
                handleStartOrbDrag(e);
              }
            }}
            animate={
              !isOrbVisible
                ? {
                    x: activeOrbPos.x,
                    y: !isLoggedIn ? viewport.h + 100 : activeOrbPos.y,
                    scale: !isLoggedIn ? 0.85 : 0.4,
                    opacity: 0,
                  }
                : isOrbLockedMobileBottomLeft
                  ? {
                      x: mobileBottomLeftOrbPos.x,
                      y: mobileBottomLeftOrbPos.y,
                      scale: hasUnreadOrbAlert ? 0.56 : 0.52,
                      opacity: 1,
                    }
                  : isOrbLockedInDesktopDashboardNav
                    ? {
                        x: defaultDashboardNavOrbPos.x,
                        y: defaultDashboardNavOrbPos.y,
                        scale: 0.66,
                        opacity: 1,
                      }
                    : isChatOpen
                      ? {
                          x: activeOrbPos.x,
                          y: activeOrbPos.y,
                          scale: isMobileViewport ? 0.62 : 0.72,
                          opacity: 1,
                        }
                      : isOrbDockedTopRight
                        ? {
                            x: activeOrbPos.x,
                            y: activeOrbPos.y,
                            scale: hasUnreadOrbAlert
                              ? isMobileViewport
                                ? 0.68
                                : 0.78
                              : isMobileViewport
                                ? 0.62
                                : 0.7,
                            opacity: 1,
                          }
                        : {
                            x: activeOrbPos.x,
                            y: activeOrbPos.y,
                            scale: isMobileViewport
                              ? hasUnreadOrbAlert
                                ? 0.86
                                : 0.82
                              : hasUnreadOrbAlert
                                ? 1.04
                                : 1,
                            opacity: 1,
                          }
            }
            transition={
              isDraggingOrb
                ? { duration: 0 }
                : reducedMotion
                  ? { duration: 0.15 }
                  : {
                      type: 'spring',
                      stiffness: 165,
                      damping: 22,
                      mass: 0.9,
                    }
            }
            className={`fixed top-0 left-0 touch-none ${
              isLoggedIn && isChatOpen
                ? 'z-[410]'
                : isOrbLockedMobileBottomLeft
                  ? 'z-[150]'
                  : isLoggedIn && (hasUnreadOrbAlert || isOrbDockedTopRight)
                    ? 'z-[410]'
                    : isOrbInDashboardNav
                      ? 'z-[150]'
                      : 'z-50'
            } ${isOrbVisible ? 'pointer-events-auto' : 'pointer-events-none'}`}
            style={{ width: '132px', height: '116px' }}
          >
            {/* Highest-Z-Index Toast Bubble anchored directly to the AI Agent Orb */}
            <AnimatePresence>
              {showOrbToast && visibleToastAlert && (
                <motion.div
                  key={visibleToastAlert.id}
                  role="status"
                  aria-live="polite"
                  initial={{
                    opacity: 0,
                    scale: 0.92,
                    y: placeToastBeside ? 0 : 10,
                    x: placeToastBeside ? (toastOnRightSide ? -12 : 12) : 0,
                  }}
                  animate={{ opacity: 1, scale: 1, y: 0, x: 0 }}
                  exit={{
                    opacity: 0,
                    scale: 0.94,
                    y: placeToastBeside ? 0 : 8,
                    x: placeToastBeside ? (toastOnRightSide ? -10 : 10) : 0,
                  }}
                  transition={{ type: 'spring', stiffness: 360, damping: 28 }}
                  onPointerDown={(e) => e.stopPropagation()}
                  className={`absolute z-[420] pointer-events-auto ${
                    placeToastBeside
                      ? toastOnRightSide
                        ? 'left-full ml-2 top-1/2 -translate-y-1/2 w-[min(308px,calc(100vw-116px))]'
                        : 'right-full mr-2 top-1/2 -translate-y-1/2 w-[min(308px,calc(100vw-116px))]'
                      : 'bottom-full mb-1.5 left-1/2 -translate-x-1/2 w-[min(332px,90vw)]'
                  }`}
                >
                  <div
                    onClick={() => handleOpenOrbAlertInChat(visibleToastAlert)}
                    className={`mr-glass-card relative overflow-hidden rounded-2xl border shadow-[0_20px_50px_rgba(0,0,0,0.42)] px-3.5 py-3 text-left text-ds-ink cursor-pointer transition-colors group ${
                      isToastUrgent
                        ? 'border-status-danger-border hover:border-status-danger'
                        : 'border-ds-ink/22 hover:border-ds-ink/38'
                    }`}
                  >
                    {/* Subtle optical glass top specular edge */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-x-0 top-0 h-[1.5px]"
                      style={{
                        background: isToastUrgent
                          ? 'linear-gradient(90deg, transparent 0%, var(--fd-status-danger) 50%, transparent 100%)'
                          : 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.55) 50%, transparent 100%)',
                      }}
                    />

                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span
                          className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                            isToastUrgent
                              ? 'ds-badge-danger'
                              : 'ds-accent-badge'
                          }`}
                        >
                          {isToastUrgent ? (
                            <AlertTriangle className="w-4 h-4" />
                          ) : (
                            <BellRing className="w-4 h-4" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div
                            className={`flex items-center gap-1.5 text-[11px] font-semibold ${
                              isToastUrgent
                                ? 'text-status-danger-text'
                                : 'ds-accent-text'
                            }`}
                          >
                            <span>
                              {isToastUrgent
                                ? '긴급 알림 · 주간보고 마감 경과'
                                : '프로젝트 관리자 지정 알림'}
                            </span>
                            <span
                              aria-hidden="true"
                              className="text-ds-ink/40 font-normal"
                            >
                              ·
                            </span>
                            <span className="text-[10.5px] font-normal text-ds-ink/55 tabular-nums">
                              {visibleToastAlert.createdAtLabel}
                            </span>
                          </div>
                          <p className="text-[12.5px] font-semibold text-ds-ink leading-snug mt-0.5 line-clamp-2">
                            {isToastUrgent ? (
                              <>
                                「{visibleToastAlert.projectName}」 제출 기한이{' '}
                                {visibleToastAlert.overdueLabel ?? '2시간 경과'}
                                했어요
                              </>
                            ) : (
                              <>
                                {visibleToastAlert.assignedByRole
                                  ? `${visibleToastAlert.assignedBy} ${visibleToastAlert.assignedByRole}`
                                  : visibleToastAlert.assignedBy}
                                님이 「{visibleToastAlert.projectName}」 관리자로
                                지정했어요
                              </>
                            )}
                          </p>
                          <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium ds-accent-text group-hover:underline">
                            <span>
                              {isToastUrgent
                                ? '구슬을 눌러 바로 작성 화면으로 이동하기'
                                : '구슬을 눌러 AI 채팅에서 확인하기'}
                            </span>
                            <ArrowUpRight className="w-3 h-3 shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (toastAutoHideTimerRef.current !== null) {
                            window.clearTimeout(toastAutoHideTimerRef.current);
                            toastAutoHideTimerRef.current = null;
                          }
                          setVisibleToastAlert(null);
                        }}
                        aria-label="토스트 닫기 (구슬 알림은 유지)"
                        title="토스트만 닫기"
                        className="w-6 h-6 rounded-lg hover:bg-ds-ink/12 flex items-center justify-center text-ds-ink/55 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <PermissionOrb
              permissionLevel={state.permissionLevel}
              userRank={currentUserRecord.rank}
              systemRole={currentSystemRole}
              tooltipText={isChatOpen ? '대화 닫기' : '대화 신청'}
              isTopRight={
                isChatOpen ||
                isOrbDockedTopRight ||
                isOrbInDashboardNav ||
                isOrbLockedMobileBottomLeft ||
                activeOrbPos.y < 120 ||
                activeOrbAnchorCenter.x < 140 ||
                activeOrbAnchorCenter.x > viewport.w - 140
              }
              tooltipSide={
                activeOrbAnchorCenter.x < viewport.w * 0.35 ? 'right' : 'left'
              }
              isDragging={isDraggingOrb}
              hasAlert={hasUnreadOrbAlert && !isChatOpen}
              alertUrgency={activeOrbUrgency}
              alertCount={pendingOrbAlerts.length}
              hideTooltip={showOrbToast}
              paused={!isLoggedIn || !isOrbVisible}
              onClick={() => {
                if (orbSuppressClickRef.current) return;
                if (hasUnreadOrbAlert && !isChatOpen) {
                  handleOpenOrbAlertInChat();
                  return;
                }
                setIsChatOpen((prev) => {
                  const next = !prev;
                  if (next) {
                    setOpenPopover(null);
                    setChatMode('mini');
                  } else {
                    setChatMode('mini');
                  }
                  return next;
                });
              }}
            />
          </motion.div>

          {/* Compact Right-Edge Center AI Dock Tab on Detail/Service Screens — zero top/bottom collision */}
          <AnimatePresence>
            {showDetailAiPill && (
              <motion.button
                key="detail-ai-pill"
                type="button"
                data-ui-chrome
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 20 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => {
                  if (hasUnreadOrbAlert) {
                    handleOpenOrbAlertInChat();
                    return;
                  }
                  setOpenPopover(null);
                  setChatMode('mini');
                  setIsChatOpen(true);
                }}
                aria-label="AI 에이전트 대화 열기"
                title="AI 에이전트 대화 열기"
                className="fixed right-0 top-1/2 -translate-y-1/2 z-[150] pointer-events-auto mr-glass-pill pl-2 pr-1.5 py-2.5 rounded-l-2xl rounded-r-none border-r-0 text-[10px] font-bold tracking-tight text-ds-ink/90 hover:text-ds-ink flex flex-col items-center justify-center gap-1 shadow-lg cursor-pointer transition-all hover:pl-2.5 active:scale-95"
              >
                <span className="relative flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                  {hasUnreadOrbAlert && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-1 -right-1 w-1.5 h-1.5 rounded-full bg-status-danger ring-1 ring-ds-base"
                    />
                  )}
                </span>
                <span className="leading-none">AI</span>
              </motion.button>
            )}
          </AnimatePresence>
          </>
        );
      })()}

      {/* ==================== LAYOUT RESET CONFIRMATION MODAL & STORAGE NOTICE ==================== */}
      <AnimatePresence>
        {resetConfirmContext && (
          <motion.div
            key="layout-reset-confirm"
            data-ui-chrome
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setResetConfirmContext(null)}
            className="fixed inset-0 z-[460] ds-modal-scrim flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="기본 배치로 초기화"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[390px] rounded-2xl ds-modal-shell border border-ds-border shadow-2xl p-5 text-ds-ink space-y-4"
            >
              <div className="flex items-start gap-2.5">
                <span className="w-9 h-9 rounded-xl ds-badge-warning flex items-center justify-center shrink-0">
                  <RotateCcw className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-ds-ink">
                    기본 배치로 초기화
                  </h3>
                  <p className="text-xs text-ds-ink/72 mt-1 leading-relaxed">
                    현재 모드의 위젯 순서, 크기 및 표시 설정을 기본 상태로 되돌리시겠습니까?
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setResetConfirmContext(null)}
                  className="px-3.5 py-2 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 text-xs font-semibold text-ds-ink transition-colors cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleConfirmResetLayout}
                  className="px-4 py-2 rounded-xl ds-btn-accent text-xs font-bold cursor-pointer"
                >
                  초기화
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {layoutStorageNotice && (
          <motion.div
            key="layout-storage-notice"
            role="status"
            aria-live="polite"
            data-ui-chrome
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-[450] max-w-[92vw] px-4 py-2.5 rounded-2xl ds-modal-shell border border-status-warning-border shadow-xl text-xs text-ds-ink flex items-center gap-2.5"
          >
            <AlertTriangle className="w-4 h-4 text-status-warning-text shrink-0" />
            <span>{layoutStorageNotice}</span>
            <button
              type="button"
              onClick={() => setLayoutStorageNotice(null)}
              aria-label="안내 닫기"
              className="p-0.5 rounded hover:bg-ds-ink/12 text-ds-ink/60 hover:text-ds-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== D-SEEKER SPATIAL LOGIN SCREEN (ON LOGOUT) ==================== */}
      <AnimatePresence>
        {!isLoggedIn && (
          <LoginScreen
            onLogin={() => setIsLoggedIn(true)}
            backdropSrc={backdropConfig.src}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
