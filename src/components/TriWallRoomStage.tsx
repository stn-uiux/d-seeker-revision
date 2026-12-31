import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Plus, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  ArchiveDocument,
  BEDROOM_SCENE_IMAGE,
  BedroomState,
  BoardCategory,
  BoardWidgetState,
  DashboardWidgetSize,
  DocumentFolderKey,
  MAIN_WIDGET_REGISTRY,
  MainViewMode,
  ROOM_COLOR_THEMES,
  ScreenAnchorId,
  SearchFilterState,
} from '../types/bedroom';
import { PartnerItem } from '../data/partners';
import { ProjectItem } from '../data/projects';
import { UserItem } from '../data/users';
import { SlideItem } from '../data/slides';
import { ReportModalLaunchMode, WorkReport } from '../data/reports';
import { DocGenTab } from './DocAutoGenModal';
import { SpatialCardRibbon } from './SpatialCardRibbon';
import { alpha, FOUNDATION_COLORS } from '../styles/designSystem';
import { DocumentViewerContext } from '../utils/documentAccess';
import dashboardWaveBackdrop from '../assets/images/dashboard-wave.webp';

interface TriWallRoomStageProps {
  state: BedroomState;
  searchFilter: SearchFilterState;
  onUpdateSearchFilter: (patch: Partial<SearchFilterState>) => void;
  onResetSearchFilter: () => void;
  onOpenIntegratedSearch: () => void;
  onJumpToAnchor: (anchorId: ScreenAnchorId) => void;
  scrollX: number;
  frontWidth: number;
  sideWidth: number;
  viewportW: number;
  viewportH: number;
  wallAngle: number;
  tiltUpdaterRef?: React.MutableRefObject<((nx: number) => void) | null>;
  onUpdate: (patch: Partial<BedroomState>) => void;
  onOpenSettings: () => void;
  isReceded: boolean;
  isLoggedIn: boolean;
  documents: ArchiveDocument[];
  viewerContext?: DocumentViewerContext;
  favoriteDocIds: string[];
  onSelectDocument: (doc: ArchiveDocument) => void;
  onUploadFiles: (files: FileList) => void;
  onOpenFolder: (folder: DocumentFolderKey) => void;
  onOpenRecentDocs: () => void;
  recentUploadName: string | null;
  boardState: BoardWidgetState;
  onUpdateBoard: (patch: Partial<BoardWidgetState>) => void;
  onAddBoardPost: (
    category: BoardCategory,
    title: string,
    content: string,
    isAnonymous?: boolean
  ) => void;
  onUpdateBoardPost: (
    postId: string,
    category: BoardCategory,
    title: string,
    content: string,
    isAnonymous?: boolean
  ) => void;
  onDeleteBoardPost: (postId: string) => void;
  onToggleBoardBookmark: (postId: string) => void;
  onOpenBoardPost: (postId: string) => void;
  onAddBoardComment: (postId: string, text: string) => void;
  onOpenBoardExplorer: () => void;
  partners: PartnerItem[];
  favoritePartnerIds: string[];
  onOpenPartnerGallery: () => void;
  projects: ProjectItem[];
  favoriteProjectIds: string[];
  onOpenProjectShuffle: () => void;
  users: UserItem[];
  onOpenUserHierarchy: () => void;
  slides: SlideItem[];
  selectedSlideIds: string[];
  onOpenDocAutoGen: (tab: DocGenTab, initialQuery?: string) => void;
  reports: WorkReport[];
  onOpenReportWriter: (mode: ReportModalLaunchMode) => void;
  backdropSrc?: string;
  backdropTransformLoggedIn?: string;
  backdropTransformLoggedOut?: string;
  /** Main view mode: 'spatial' (existing 3D ribbon) or 'dashboard' (12-col responsive grid) */
  viewMode?: MainViewMode;
  /** Ordered visible widget IDs for the active view mode */
  visibleWidgetIds?: ScreenAnchorId[];
  /** Dashboard per-widget sizes */
  dashboardWidgetSizes?: Partial<Record<ScreenAnchorId, DashboardWidgetSize>>;
  /** Dashboard direct edit mode state & handlers */
  isDashboardEditing?: boolean;
  onEnterDashboardEdit?: () => void;
  onCancelDashboardEdit?: () => void;
  onCompleteDashboardEdit?: () => void;
  onRequestResetDashboard?: () => void;
  onReorderDashboardWidgets?: (
    fromId: ScreenAnchorId,
    toId: ScreenAnchorId
  ) => void;
  onMoveDashboardWidget?: (id: ScreenAnchorId, direction: -1 | 1) => void;
  onResizeDashboardWidget?: (
    id: ScreenAnchorId,
    size: DashboardWidgetSize
  ) => void;
  hiddenDashboardWidgetIds?: ScreenAnchorId[];
  onToggleDashboardWidgetVisibility?: (id: ScreenAnchorId) => void;
  onDashboardActiveAnchorChange?: (anchorId: ScreenAnchorId) => void;
}

export const TriWallRoomStage: React.FC<TriWallRoomStageProps> = React.memo(({
  state,
  searchFilter,
  onUpdateSearchFilter,
  onResetSearchFilter,
  onOpenIntegratedSearch,
  onJumpToAnchor,
  scrollX,
  frontWidth,
  sideWidth,
  viewportW,
  viewportH,
  wallAngle,
  tiltUpdaterRef,
  onUpdate,
  onOpenSettings,
  isReceded,
  isLoggedIn,
  documents,
  viewerContext,
  favoriteDocIds,
  onSelectDocument,
  onUploadFiles,
  onOpenFolder,
  onOpenRecentDocs,
  recentUploadName,
  boardState,
  onUpdateBoard,
  onAddBoardPost,
  onUpdateBoardPost,
  onDeleteBoardPost,
  onToggleBoardBookmark,
  onOpenBoardPost,
  onAddBoardComment,
  onOpenBoardExplorer,
  partners,
  favoritePartnerIds,
  onOpenPartnerGallery,
  projects,
  favoriteProjectIds,
  onOpenProjectShuffle,
  users,
  onOpenUserHierarchy,
  slides,
  selectedSlideIds,
  onOpenDocAutoGen,
  reports,
  onOpenReportWriter,
  backdropSrc,
  backdropTransformLoggedIn = 'translateY(-5%) scale(1.14)',
  backdropTransformLoggedOut = 'translateY(-5%) scale(1.12)',
  viewMode = 'spatial',
  visibleWidgetIds,
  dashboardWidgetSizes,
  isDashboardEditing = false,
  onEnterDashboardEdit,
  onCancelDashboardEdit,
  onCompleteDashboardEdit,
  onRequestResetDashboard,
  onReorderDashboardWidgets,
  onMoveDashboardWidget,
  onResizeDashboardWidget,
  hiddenDashboardWidgetIds = [],
  onToggleDashboardWidgetVisibility,
  onDashboardActiveAnchorChange,
}) => {
  const [bedImgFailed, setBedImgFailed] = useState(false);
  const [isDepthAnimating, setIsDepthAnimating] = useState(false);
  const prevRecededRef = useRef(isReceded);

  const resolvedBackdropSrc = backdropSrc || BEDROOM_SCENE_IMAGE;

  useEffect(() => {
    setBedImgFailed(false);
  }, [resolvedBackdropSrc]);

  // Shared across Left / Front / Right wall planes so cards bending over corners never desync
  const [docGenMiniTab, setDocGenMiniTab] = useState<DocGenTab>('search');
  const [docGenQuickQuery, setDocGenQuickQuery] = useState<string>('');
  const [partnerWidgetFavOnly, setPartnerWidgetFavOnly] =
    useState<boolean>(false);
  const [projectWidgetFavOnly, setProjectWidgetFavOnly] =
    useState<boolean>(false);
  const [isDragOverUpload, setIsDragOverUpload] = useState<boolean>(false);

  // Shared Project Shuffle deck hover + single synchronized phase timer across all 3 walls
  const [projectWidgetHovered, setProjectWidgetHovered] =
    useState<boolean>(false);
  const hoveredProjectWallsRef = useRef<Set<'left' | 'front' | 'right'>>(
    new Set()
  );
  const projectHoverLeaveTimerRef = useRef<number | null>(null);

  const handleProjectWidgetHoverChange = useCallback(
    (wallKey: 'left' | 'front' | 'right', isHovered: boolean) => {
      if (projectHoverLeaveTimerRef.current !== null) {
        window.clearTimeout(projectHoverLeaveTimerRef.current);
        projectHoverLeaveTimerRef.current = null;
      }
      if (isHovered) {
        hoveredProjectWallsRef.current.add(wallKey);
        setProjectWidgetHovered(true);
      } else {
        hoveredProjectWallsRef.current.delete(wallKey);
        if (hoveredProjectWallsRef.current.size === 0) {
          // Tiny 45ms grace window so crossing the 1px fold seam never flickers or peels
          projectHoverLeaveTimerRef.current = window.setTimeout(() => {
            projectHoverLeaveTimerRef.current = null;
            if (hoveredProjectWallsRef.current.size === 0) {
              setProjectWidgetHovered(false);
            }
          }, 45);
        }
      }
    },
    []
  );

  const projectDeckCount = Math.min(
    5,
    projectWidgetFavOnly
      ? projects.filter((p) => favoriteProjectIds.includes(p.id)).length
      : projects.length
  );

  const [projectDeckPhase, setProjectDeckPhase] = useState<{
    stepIndex: number;
    isPeeling: boolean;
  }>({ stepIndex: 0, isPeeling: false });

  useEffect(() => {
    if (projectDeckCount <= 1) {
      setProjectDeckPhase({ stepIndex: 0, isPeeling: false });
      return;
    }
    if (projectWidgetHovered || isReceded) {
      // Snap any mid-peel card upright uniformly across all 3 walls while hovered/paused
      setProjectDeckPhase((prev) =>
        prev.isPeeling ? { ...prev, isPeeling: false } : prev
      );
      return;
    }

    const CYCLE_MS = 2800;
    const PEEL_START_MS = 2320;
    let timerId = 0;

    const computePhase = (nowMs: number) => {
      const step = Math.floor(nowMs / CYCLE_MS) % projectDeckCount;
      const phaseMs = nowMs % CYCLE_MS;
      return {
        stepIndex: step,
        isPeeling: phaseMs >= PEEL_START_MS,
        nextDelayMs:
          phaseMs < PEEL_START_MS
            ? Math.max(20, PEEL_START_MS - phaseMs)
            : Math.max(20, CYCLE_MS - phaseMs),
      };
    };

    const scheduleNext = () => {
      if (document.hidden) return;
      const { stepIndex, isPeeling, nextDelayMs } = computePhase(
        performance.now()
      );
      setProjectDeckPhase((prev) =>
        prev.stepIndex === stepIndex && prev.isPeeling === isPeeling
          ? prev
          : { stepIndex, isPeeling }
      );
      timerId = window.setTimeout(scheduleNext, nextDelayMs + 8);
    };

    const onVisibility = () => {
      window.clearTimeout(timerId);
      if (!document.hidden) {
        scheduleNext();
      }
    };

    scheduleNext();
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearTimeout(timerId);
    };
  }, [projectDeckCount, projectWidgetHovered, isReceded]);

  useEffect(() => {
    return () => {
      if (projectHoverLeaveTimerRef.current !== null) {
        window.clearTimeout(projectHoverLeaveTimerRef.current);
      }
    };
  }, []);

  const leftWallRef = useRef<HTMLDivElement | null>(null);
  const frontWallRef = useRef<HTMLDivElement | null>(null);
  const rightWallRef = useRef<HTMLDivElement | null>(null);
  const leftRibbonRef = useRef<HTMLDivElement | null>(null);
  const frontRibbonRef = useRef<HTMLDivElement | null>(null);
  const rightRibbonRef = useRef<HTMLDivElement | null>(null);
  const mirroredHoverElsRef = useRef<Set<Element>>(new Set());
  const tiltXRef = useRef<number>(0);
  const tiltRafRef = useRef<number>(0);

  const clearMirroredHover = useCallback(() => {
    if (mirroredHoverElsRef.current.size === 0) return;
    mirroredHoverElsRef.current.forEach((el) => {
      el.removeAttribute('data-wall-hover');
    });
    mirroredHoverElsRef.current.clear();
  }, []);

  // Mirror CSS :hover & group-hover across the 3 structurally identical wall ribbons with ZERO React re-renders
  const syncMirroredHover = useCallback(
    (sourceWall: 'left' | 'front' | 'right', target: EventTarget | null) => {
      const roots: Record<'left' | 'front' | 'right', HTMLDivElement | null> = {
        left: leftRibbonRef.current,
        front: frontRibbonRef.current,
        right: rightRibbonRef.current,
      };
      const sourceRoot = roots[sourceWall];
      if (!sourceRoot || !(target instanceof Element) || !sourceRoot.contains(target)) {
        clearMirroredHover();
        return;
      }

      const path: number[] = [];
      let curr: Element | null = target;
      while (curr && curr !== sourceRoot) {
        const parent: HTMLElement | null = curr.parentElement;
        if (!parent) break;
        const idx = Array.prototype.indexOf.call(parent.children, curr);
        if (idx < 0) break;
        path.push(idx);
        curr = parent;
      }
      path.reverse();

      const nextMirrored = new Set<Element>();
      const peerWalls: Array<'left' | 'front' | 'right'> = [
        'left',
        'front',
        'right',
      ];
      for (const peerKey of peerWalls) {
        if (peerKey === sourceWall) continue;
        let node: Element | null = roots[peerKey];
        if (!node) continue;
        for (let i = 0; i < path.length; i++) {
          if (!node) break;
          const nextChild: Element | undefined = node.children[path[i]];
          if (!nextChild) break;
          nextMirrored.add(nextChild);
          node = nextChild;
        }
      }

      mirroredHoverElsRef.current.forEach((prevEl) => {
        if (!nextMirrored.has(prevEl)) {
          prevEl.removeAttribute('data-wall-hover');
        }
      });
      nextMirrored.forEach((nextEl) => {
        if (!mirroredHoverElsRef.current.has(nextEl)) {
          nextEl.setAttribute('data-wall-hover', 'true');
        }
      });
      mirroredHoverElsRef.current = nextMirrored;
    },
    [clearMirroredHover]
  );

  const handleWallPointerLeave = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const rel = e.relatedTarget;
      if (
        rel instanceof Node &&
        (leftRibbonRef.current?.contains(rel) ||
          frontRibbonRef.current?.contains(rel) ||
          rightRibbonRef.current?.contains(rel))
      ) {
        return;
      }
      clearMirroredHover();
    },
    [clearMirroredHover]
  );

  useEffect(() => {
    if (isReceded) {
      clearMirroredHover();
      hoveredProjectWallsRef.current.clear();
      setProjectWidgetHovered(false);
    }
  }, [isReceded, clearMirroredHover]);

  useEffect(() => {
    const onBlur = () => {
      clearMirroredHover();
      hoveredProjectWallsRef.current.clear();
      setProjectWidgetHovered(false);
    };
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('blur', onBlur);
      clearMirroredHover();
    };
  }, [clearMirroredHover]);

  useEffect(() => {
    if (prevRecededRef.current !== isReceded) {
      prevRecededRef.current = isReceded;
      setIsDepthAnimating(true);
      const timer = window.setTimeout(() => setIsDepthAnimating(false), 660);
      return () => window.clearTimeout(timer);
    }
  }, [isReceded]);

  // Direct GPU transform updater for subtle mouse parallax — ZERO React re-renders on pointermove
  const applyWallTransforms = useCallback(() => {
    const baseZ = isReceded ? -760 : -90;
    const tiltDeg = isReceded ? 0 : tiltXRef.current * 1.2;
    const tiltRad = (tiltDeg * Math.PI) / 180;
    const halfW = frontWidth / 2;
    const edgeDx = halfW * (1 - Math.cos(tiltRad));
    const edgeDz = halfW * Math.sin(tiltRad);

    if (leftWallRef.current) {
      leftWallRef.current.style.transform = `translate3d(${edgeDx.toFixed(2)}px, 0px, ${(baseZ + edgeDz).toFixed(2)}px) rotateY(${(tiltDeg + wallAngle).toFixed(2)}deg)`;
    }
    if (frontWallRef.current) {
      frontWallRef.current.style.transform = `translate3d(0px, 0px, ${baseZ}px) rotateY(${tiltDeg.toFixed(2)}deg)`;
    }
    if (rightWallRef.current) {
      rightWallRef.current.style.transform = `translate3d(${(-edgeDx).toFixed(2)}px, 0px, ${(baseZ - edgeDz).toFixed(2)}px) rotateY(${(tiltDeg - wallAngle).toFixed(2)}deg)`;
    }
  }, [frontWidth, isReceded, wallAngle]);

  useEffect(() => {
    if (!tiltUpdaterRef) return;
    tiltUpdaterRef.current = (nx: number) => {
      if (Math.abs(tiltXRef.current - nx) < 0.012) return;
      tiltXRef.current = nx;
      if (tiltRafRef.current === 0) {
        tiltRafRef.current = window.requestAnimationFrame(() => {
          tiltRafRef.current = 0;
          applyWallTransforms();
        });
      }
    };
    return () => {
      tiltUpdaterRef.current = null;
      if (tiltRafRef.current !== 0) {
        window.cancelAnimationFrame(tiltRafRef.current);
        tiltRafRef.current = 0;
      }
    };
  }, [tiltUpdaterRef, applyWallTransforms]);

  // Synchronize internal scrollTop across Left, Front, and Right mirrored wall planes
  const scrollRegistryRef = useRef<
    Map<string, Map<'left' | 'front' | 'right', HTMLDivElement>>
  >(new Map());
  const lastScrollTopRef = useRef<Map<string, number>>(new Map());
  const activeScrollSourceRef = useRef<
    Map<string, { el: HTMLDivElement; ts: number }>
  >(new Map());
  const wheelCleanupRef = useRef<WeakMap<HTMLDivElement, () => void>>(
    new WeakMap()
  );

  const registerScrollArea = useCallback(
    (
      syncId: string,
      wallKey: 'left' | 'front' | 'right',
      node: HTMLDivElement | null
    ) => {
      let wallMap = scrollRegistryRef.current.get(syncId);
      if (!wallMap) {
        wallMap = new Map();
        scrollRegistryRef.current.set(syncId, wallMap);
      }

      const prevNode = wallMap.get(wallKey);
      if (prevNode && prevNode !== node) {
        wheelCleanupRef.current.get(prevNode)?.();
        wheelCleanupRef.current.delete(prevNode);
      }

      if (node) {
        wallMap.set(wallKey, node);
        const saved = lastScrollTopRef.current.get(syncId);
        if (saved !== undefined && Math.abs(node.scrollTop - saved) > 0.5) {
          node.scrollTop = saved;
        }

        // Synchronous wheel handler: updates all mirrored walls in the exact same paint frame
        // so corner-folded widgets never split or lag behind each other during wheel scrolling.
        if (!wheelCleanupRef.current.has(node)) {
          const handleWheel = (e: WheelEvent) => {
            if (Math.abs(e.deltaY) < Math.abs(e.deltaX) || e.deltaY === 0) {
              return;
            }
            const maxScroll = node.scrollHeight - node.clientHeight;
            if (maxScroll <= 1) return;

            const lineScale =
              e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? node.clientHeight : 1;
            const deltaPx = e.deltaY * lineScale;
            const nextTop = Math.max(
              0,
              Math.min(maxScroll, node.scrollTop + deltaPx)
            );

            // Prevent single-wall compositor scroll so both sides of the corner crease move in lockstep
            e.preventDefault();
            e.stopPropagation();

            const now = performance.now();
            activeScrollSourceRef.current.set(syncId, { el: node, ts: now });
            lastScrollTopRef.current.set(syncId, nextTop);

            const peers = scrollRegistryRef.current.get(syncId);
            if (peers) {
              peers.forEach((peer) => {
                peer.scrollTop = nextTop;
              });
            } else {
              node.scrollTop = nextTop;
            }
          };

          node.addEventListener('wheel', handleWheel, { passive: false });
          wheelCleanupRef.current.set(node, () => {
            node.removeEventListener('wheel', handleWheel);
          });
        }
      } else {
        wallMap.delete(wallKey);
      }
    },
    []
  );

  const syncScrollArea = useCallback(
    (syncId: string, sourceEl: HTMLDivElement) => {
      const now = performance.now();
      const active = activeScrollSourceRef.current.get(syncId);
      // Ignore echo scroll events from mirrored peers while another wall is the active scroll source
      if (active && active.el !== sourceEl && now - active.ts < 140) {
        return;
      }

      const currentTop = sourceEl.scrollTop;
      activeScrollSourceRef.current.set(syncId, { el: sourceEl, ts: now });
      lastScrollTopRef.current.set(syncId, currentTop);

      const wallMap = scrollRegistryRef.current.get(syncId);
      if (!wallMap) return;
      wallMap.forEach((peer) => {
        if (peer !== sourceEl && Math.abs(peer.scrollTop - currentTop) > 0.5) {
          peer.scrollTop = currentTop;
        }
      });
    },
    []
  );

  const theme =
    ROOM_COLOR_THEMES.find((t) => t.id === state.themeId) ?? ROOM_COLOR_THEMES[0];

  // Recalibrated lighting range: 0% is deeply dimmed (0.22), 100% matches the previous 60% level (1.09)
  const lightLevel = state.lightOn ? state.lightBrightness / 100 : 0;
  const roomBrightness = Math.min(
    1.09,
    Math.max(0.22, 0.22 + lightLevel * 0.87)
  );

  const handleTogglePartnerWidgetFavOnly = useCallback(
    () => setPartnerWidgetFavOnly((prev) => !prev),
    []
  );
  const handleToggleProjectWidgetFavOnly = useCallback(
    () => setProjectWidgetFavOnly((prev) => !prev),
    []
  );

  // Keep exact half-pixel aligned scroll offset so Left, Front, and Right planes align cleanly
  const snappedScrollX = Math.round(scrollX * 2) / 2;

  const ribbonProps = {
    state,
    searchFilter,
    onUpdateSearchFilter,
    onResetSearchFilter,
    onOpenIntegratedSearch,
    onJumpToAnchor,
    onUpdate,
    onOpenSettings,
    registerScrollArea,
    syncScrollArea,
    documents,
    viewerContext,
    favoriteDocIds,
    onSelectDocument,
    onUploadFiles,
    onOpenFolder,
    onOpenRecentDocs,
    recentUploadName,
    boardState,
    onUpdateBoard,
    onAddBoardPost,
    onUpdateBoardPost,
    onDeleteBoardPost,
    onToggleBoardBookmark,
    onOpenBoardPost,
    onAddBoardComment,
    onOpenBoardExplorer,
    partners,
    favoritePartnerIds,
    partnerWidgetFavOnly,
    onTogglePartnerWidgetFavOnly: handleTogglePartnerWidgetFavOnly,
    onOpenPartnerGallery,
    projects,
    favoriteProjectIds,
    projectWidgetFavOnly,
    onToggleProjectWidgetFavOnly: handleToggleProjectWidgetFavOnly,
    projectDeckPhase,
    projectWidgetHovered,
    onProjectWidgetHoverChange: handleProjectWidgetHoverChange,
    isDragOverUpload,
    onChangeDragOverUpload: setIsDragOverUpload,
    onOpenProjectShuffle,
    users,
    onOpenUserHierarchy,
    slides,
    selectedSlideIds,
    onOpenDocAutoGen,
    reports,
    onOpenReportWriter,
    docGenMiniTab,
    onChangeDocGenMiniTab: setDocGenMiniTab,
    docGenQuickQuery,
    onChangeDocGenQuickQuery: setDocGenQuickQuery,
    isPaused: isReceded,
    visibleWidgetIds,
    dashboardWidgetSizes,
    isDashboardEditing,
    onReorderDashboardWidgets,
    onMoveDashboardWidget,
    onResizeDashboardWidget,
    onHideDashboardWidget: onToggleDashboardWidgetVisibility,
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-ds-base">
      {/* ==================================================================== */}
      {/* LAYER 1: SPATIAL PHOTO BACKDROP (Spatial) OR CLEAN THEME SURFACE (Dashboard) */}
      {/* ==================================================================== */}
      <div className="absolute inset-0 w-full h-full">
        {viewMode === 'dashboard' ? (
          <div aria-hidden="true" className="ds-dashboard-backdrop">
            <div
              className="ds-dashboard-backdrop-wave"
              style={
                {
                  '--ds-dashboard-wave-image': `url(${dashboardWaveBackdrop})`,
                } as React.CSSProperties
              }
            />
          </div>
        ) : !bedImgFailed ? (
          <>
            <img
              src={resolvedBackdropSrc}
              alt="Spatial workspace architectural room backdrop"
              referrerPolicy="no-referrer"
              onError={() => setBedImgFailed(true)}
              className="w-full h-full object-cover object-center will-change-transform"
              style={{
                transformOrigin: '50% 50%',
                transform: isLoggedIn
                  ? backdropTransformLoggedIn
                  : backdropTransformLoggedOut,
                transition:
                  'filter 500ms ease-out, transform 920ms cubic-bezier(0.22, 1, 0.36, 1)',
                filter: `brightness(${roomBrightness.toFixed(2)}) contrast(1.04) saturate(1.02)`,
              }}
            />
            {/* Subtle ambient color mood wash driven by the top Color Wheel & Light Brightness */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none transition-opacity duration-500"
              style={{
                background: `radial-gradient(ellipse 80% 60% at 50% 25%, ${theme.wallPrimary}55 0%, transparent 75%)`,
                opacity: state.lightOn ? 0.2 + lightLevel * 0.4 : 0.1,
                mixBlendMode: 'soft-light',
              }}
            />
            {/* Whisper-light neutral edge vignette only so bright server room stays crisp & clear */}
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none"
              style={{
                background: `radial-gradient(circle at 50% 48%, ${alpha(FOUNDATION_COLORS.black, 0)} 0%, ${alpha(FOUNDATION_COLORS.black, 0.08)} 68%, ${alpha(FOUNDATION_COLORS.black, 0.28)} 100%)`,
              }}
            />
          </>
        ) : (
          <div className="w-full h-full bg-ds-base" />
        )}
      </div>

      {/* ==================================================================== */}
      {/* LAYER 2: SEAMLESS 3-WALL BENDING SPATIAL UI RIBBON (DESKTOP/TABLET)  */}
      {/* OR RESPONSIVE SCALED TOUCH CAROUSEL (MOBILE < 768px)                 */}
      {/* OR 12-COLUMN RESPONSIVE DASHBOARD GRID (viewMode === 'dashboard')    */}
      {/* ==================================================================== */}
      {(() => {
        if (viewMode === 'dashboard') {
          const handleDashboardScroll = (
            e: React.UIEvent<HTMLDivElement>
          ) => {
            if (!onDashboardActiveAnchorChange) return;
            const container = e.currentTarget;
            const containerTop = container.getBoundingClientRect().top + 110;
            const nodes = container.querySelectorAll<HTMLElement>(
              '[data-dashboard-widget]'
            );
            let bestId: ScreenAnchorId | null = null;
            let bestDist = Infinity;
            nodes.forEach((node) => {
              const id = node.dataset.dashboardWidget as
                | ScreenAnchorId
                | undefined;
              if (!id) return;
              const dist = Math.abs(
                node.getBoundingClientRect().top - containerTop
              );
              if (dist < bestDist) {
                bestDist = dist;
                bestId = id;
              }
            });
            if (bestId) {
              onDashboardActiveAnchorChange(bestId);
            }
          };

          const handleDashboardDragOver = (
            e: React.DragEvent<HTMLDivElement>
          ) => {
            if (!isDashboardEditing) return;
            const container = e.currentTarget;
            const rect = container.getBoundingClientRect();
            const edgeThreshold = 120;
            if (e.clientY > rect.bottom - edgeThreshold) {
              container.scrollBy({ top: 22, behavior: 'auto' });
            } else if (e.clientY < rect.top + edgeThreshold) {
              container.scrollBy({ top: -22, behavior: 'auto' });
            }
          };

          return (
            <div
              data-dashboard-scroll-container
              data-scroll-area
              onScroll={handleDashboardScroll}
              onDragOver={handleDashboardDragOver}
              className={`relative z-10 w-full h-full overflow-y-auto mr-scroll transition-all duration-300 ${
                isLoggedIn ? 'md:pl-[82px]' : ''
              } ${
                isReceded
                  ? 'pointer-events-none opacity-25 scale-[0.985]'
                  : 'pointer-events-auto opacity-100 scale-100'
              }`}
            >
              {/* Desktop Top Floating-Bar Backdrop Guard: prevents scrolled widget content from visually clashing behind the floating top pills */}
              <div
                aria-hidden="true"
                className="hidden md:block sticky top-0 z-30 h-[78px] -mb-[78px] pointer-events-none"
                style={{
                  background:
                    'linear-gradient(180deg, color-mix(in srgb, var(--ds-bg-base) 92%, transparent) 0%, color-mix(in srgb, var(--ds-bg-base) 74%, transparent) 64%, transparent 100%)',
                  backdropFilter: 'blur(14px)',
                  WebkitBackdropFilter: 'blur(14px)',
                  maskImage: 'linear-gradient(180deg, black 62%, transparent 100%)',
                  WebkitMaskImage:
                    'linear-gradient(180deg, black 62%, transparent 100%)',
                }}
              />

              <div className="pt-[66px] md:pt-[90px] pb-[132px] md:pb-[156px] px-3 sm:px-6 lg:px-8">
                {/* Dashboard Mode Top Toolbar (위젯 편집 / 편집 중 액션 바) */}
                <div className="w-full max-w-[1440px] mx-auto mb-3 sm:mb-4 flex flex-wrap items-center justify-between gap-2">
                  {isDashboardEditing ? (
                    <>
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mr-glass-pill text-xs text-ds-ink/85">
                        <SlidersHorizontal className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                        <span>
                          위젯 편집 모드 · 드래그 또는 이동/크기 버튼으로 배치를 조정하세요
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 ml-auto">
                        <button
                          type="button"
                          onClick={onRequestResetDashboard}
                          className="px-3 py-1.5 rounded-full mr-glass-pill hover:bg-ds-ink/15 text-xs font-medium text-ds-ink/85 hover:text-ds-ink inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>기본 배치로 초기화</span>
                        </button>
                        <button
                          type="button"
                          onClick={onCancelDashboardEdit}
                          className="px-3.5 py-1.5 rounded-full mr-glass-pill hover:bg-ds-ink/15 text-xs font-semibold text-ds-ink/85 hover:text-ds-ink inline-flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>취소</span>
                        </button>
                        <button
                          type="button"
                          onClick={onCompleteDashboardEdit}
                          className="px-4 py-1.5 rounded-full ds-btn-accent text-xs font-bold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>편집 완료</span>
                        </button>
                      </div>
                    </>
                  ) : (
                    <div className="ml-auto">
                      <button
                        type="button"
                        onClick={onEnterDashboardEdit}
                        className="px-3.5 py-1.5 rounded-full mr-glass-pill hover:bg-ds-ink/15 text-xs font-semibold text-ds-ink/85 hover:text-ds-ink inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5 ds-accent-icon" />
                        <span>위젯 편집</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Hidden Widgets Quick-Restore Bar in Dashboard Edit Mode */}
                {isDashboardEditing && hiddenDashboardWidgetIds.length > 0 && (
                  <div className="w-full max-w-[1440px] mx-auto mb-3 sm:mb-4 px-3.5 py-2.5 rounded-2xl mr-glass-card border border-dashed border-ds-border flex flex-wrap items-center gap-2">
                    <span className="text-[11.5px] font-semibold text-ds-ink/70 mr-1 shrink-0">
                      숨긴 위젯 추가 ({hiddenDashboardWidgetIds.length})
                    </span>
                    {hiddenDashboardWidgetIds.map((widgetId) => {
                      const meta = MAIN_WIDGET_REGISTRY.find(
                        (w) => w.id === widgetId
                      );
                      return (
                        <button
                          key={widgetId}
                          type="button"
                          onClick={() =>
                            onToggleDashboardWidgetVisibility?.(widgetId)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-ds-ink/[0.08] hover:bg-ds-accent/20 border border-ds-ink/14 hover:border-ds-accent/45 text-[11.5px] font-semibold text-ds-ink transition-colors cursor-pointer"
                        >
                          <Plus className="w-3 h-3 ds-accent-icon" />
                          <span>{meta?.labelKo ?? widgetId}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                <SpatialCardRibbon
                  {...ribbonProps}
                  wallKey="front"
                  layoutMode="dashboard"
                />
              </div>

              {/* Mobile Bottom Orb Clearance Scrim: softly fades scrolled card edges behind the fixed bottom-left AI orb */}
              <div
                aria-hidden="true"
                className="md:hidden fixed bottom-0 inset-x-0 z-[125] h-[84px] pointer-events-none"
                style={{
                  background:
                    'linear-gradient(0deg, color-mix(in srgb, var(--ds-bg-base) 92%, transparent) 0%, color-mix(in srgb, var(--ds-bg-base) 56%, transparent) 52%, transparent 100%)',
                }}
              />
            </div>
          );
        }

        const isMobile = viewportW < 768;
        if (isMobile) {
          const mobileScale = Math.min(
            1,
            Math.max(
              0.62,
              Math.min((viewportW - 18) / 476, (viewportH - 196) / 435)
            )
          );
          const scaledHeight = Math.round(420 * mobileScale);
          const shadowOffsetY = Math.round(scaledHeight / 2 + 16);

          return (
            <div className="relative z-10 w-full h-full flex items-center justify-center pointer-events-none">
              {/* Grounded Floor Cast Shadow scaled for mobile */}
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-1/2 pointer-events-none transition-all duration-500 ease-out"
                style={{
                  transform: `translate(-50%, ${shadowOffsetY}px) scale(${isReceded ? 0.65 : 1})`,
                  opacity: isReceded ? 0.14 : 0.88,
                  width: '86vw',
                  height: '44px',
                }}
              >
                <div
                  className="w-full h-full rounded-full"
                  style={{
                    background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(FOUNDATION_COLORS.navy[950], 0.58)} 0%, ${alpha(FOUNDATION_COLORS.navy[950], 0.24)} 48%, transparent 100%)`,
                  }}
                />
              </div>

              {/* Touch-Friendly Scaled Spatial Ribbon */}
              <div
                className={`relative w-full overflow-hidden transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  isReceded
                    ? 'mr-stage-receded pointer-events-none opacity-25 scale-90'
                    : 'pointer-events-auto opacity-100'
                }`}
                style={{ height: `${scaledHeight}px` }}
              >
                <div
                  style={{
                    width: `${frontWidth}px`,
                    height: '420px',
                    transformOrigin: 'top left',
                    transform: `scale(${mobileScale})`,
                  }}
                >
                  <div
                    style={{
                      transform: `translate3d(${snappedScrollX}px, 0px, 0px)`,
                      willChange: 'transform',
                    }}
                  >
                    <SpatialCardRibbon {...ribbonProps} wallKey="front" />
                  </div>
                </div>
              </div>
            </div>
          );
        }

        const baseZ = isReceded ? -760 : -90;
        const tiltDeg = isReceded ? 0 : tiltXRef.current * 1.2;
        const tiltRad = (tiltDeg * Math.PI) / 180;
        const halfW = frontWidth / 2;
        const edgeDx = halfW * (1 - Math.cos(tiltRad));
        const edgeDz = halfW * Math.sin(tiltRad);
        const depthTransition = isDepthAnimating
          ? 'transform 620ms cubic-bezier(0.22, 1, 0.36, 1)'
          : undefined;

        return (
          <div className="relative z-10 w-full h-full flex items-center justify-center pointer-events-none">
            {/* Grounded Floor Cast Shadow beneath the levitating 3-wall widget ribbon */}
            <div
              aria-hidden="true"
              className="absolute left-1/2 top-1/2 pointer-events-none transition-all duration-500 ease-out"
              style={{
                transform: `translate(-50%, 232px) scale(${isReceded ? 0.62 : 1})`,
                opacity: isReceded ? 0.16 : 0.92,
                width: `${Math.round(frontWidth + sideWidth * 0.95)}px`,
                maxWidth: '94vw',
                height: '62px',
              }}
            >
              {/* Wide ambient shadow across reflective floor (zero GPU blur cost) */}
              <div
                className="w-full h-full rounded-full"
                style={{
                  background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(FOUNDATION_COLORS.navy[950], 0.62)} 0%, ${alpha(FOUNDATION_COLORS.navy[950], 0.3)} 46%, ${alpha(FOUNDATION_COLORS.navy[950], 0.08)} 74%, transparent 100%)`,
                }}
              />
              {/* Tighter core cast shadow directly under the center floating cards */}
              <div
                className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[72%] h-[28px] rounded-full"
                style={{
                  background: `radial-gradient(ellipse 50% 50% at 50% 50%, ${alpha(FOUNDATION_COLORS.navy[950], 0.7)} 0%, ${alpha(FOUNDATION_COLORS.navy[950], 0.28)} 56%, transparent 100%)`,
                }}
              />
            </div>

            <div
              className={`relative h-full pointer-events-none ${
                isReceded ? 'mr-stage-receded' : ''
              }`}
              style={{
                width: `${frontWidth}px`,
                perspective: '980px',
                perspectiveOrigin: '50% 48%',
              }}
            >
              {/* 2A. LEFT WALL UI PLANE */}
              <div
                ref={leftWallRef}
                onPointerOver={(e) => {
                  if (e.pointerType !== 'touch') {
                    syncMirroredHover('left', e.target);
                  }
                }}
                onPointerLeave={handleWallPointerLeave}
                className={`mr-side-wall absolute right-full top-1/2 -mt-[250px] pt-[40px] overflow-hidden ${
                  isReceded ? 'pointer-events-none' : 'pointer-events-auto'
                }`}
                style={{
                  width: `${sideWidth}px`,
                  height: '460px',
                  transformOrigin: 'right 250px',
                  transform: `translate3d(${edgeDx.toFixed(2)}px, 0px, ${(baseZ + edgeDz).toFixed(2)}px) rotateY(${(tiltDeg + wallAngle).toFixed(2)}deg)`,
                  transition: depthTransition,
                  backfaceVisibility: 'hidden',
                }}
              >
                <div
                  ref={leftRibbonRef}
                  style={{
                    transform: `translate3d(${snappedScrollX + sideWidth}px, 0px, 0px)`,
                    willChange: 'transform',
                  }}
                >
                  <SpatialCardRibbon {...ribbonProps} wallKey="left" />
                </div>
              </div>

              {/* 2B. FRONT WALL UI PLANE */}
              <div
                ref={frontWallRef}
                onPointerOver={(e) => {
                  if (e.pointerType !== 'touch') {
                    syncMirroredHover('front', e.target);
                  }
                }}
                onPointerLeave={handleWallPointerLeave}
                className={`absolute left-0 top-1/2 -mt-[250px] pt-[40px] overflow-hidden ${
                  isReceded ? 'pointer-events-none' : 'pointer-events-auto'
                }`}
                style={{
                  width: `${frontWidth}px`,
                  height: '460px',
                  transformOrigin: 'center 250px',
                  transform: `translate3d(0px, 0px, ${baseZ}px) rotateY(${tiltDeg.toFixed(2)}deg)`,
                  transition: depthTransition,
                  backfaceVisibility: 'hidden',
                }}
              >
                <div
                  ref={frontRibbonRef}
                  style={{
                    transform: `translate3d(${snappedScrollX}px, 0px, 0px)`,
                    willChange: 'transform',
                  }}
                >
                  <SpatialCardRibbon {...ribbonProps} wallKey="front" />
                </div>
              </div>

              {/* 2C. RIGHT WALL UI PLANE */}
              <div
                ref={rightWallRef}
                onPointerOver={(e) => {
                  if (e.pointerType !== 'touch') {
                    syncMirroredHover('right', e.target);
                  }
                }}
                onPointerLeave={handleWallPointerLeave}
                className={`mr-side-wall absolute left-full top-1/2 -mt-[250px] pt-[40px] overflow-hidden ${
                  isReceded ? 'pointer-events-none' : 'pointer-events-auto'
                }`}
                style={{
                  width: `${sideWidth}px`,
                  height: '460px',
                  transformOrigin: 'left 250px',
                  transform: `translate3d(${(-edgeDx).toFixed(2)}px, 0px, ${(baseZ - edgeDz).toFixed(2)}px) rotateY(${(tiltDeg - wallAngle).toFixed(2)}deg)`,
                  transition: depthTransition,
                  backfaceVisibility: 'hidden',
                }}
              >
                <div
                  ref={rightRibbonRef}
                  style={{
                    transform: `translate3d(${snappedScrollX - frontWidth}px, 0px, 0px)`,
                    willChange: 'transform',
                  }}
                >
                  <SpatialCardRibbon {...ribbonProps} wallKey="right" />
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
});
