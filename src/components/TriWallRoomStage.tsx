import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArchiveDocument,
  BEDROOM_SCENE_IMAGE,
  BedroomState,
  BoardCategory,
  BoardWidgetState,
  DocumentFolderKey,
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
  onAddSchedule: (time: string, title: string, location: string) => void;
  onOpenSettings: () => void;
  isReceded: boolean;
  isLoggedIn: boolean;
  documents: ArchiveDocument[];
  favoriteDocIds: string[];
  onSelectDocument: (doc: ArchiveDocument) => void;
  onUploadFiles: (files: FileList) => void;
  onOpenFolder: (folder: DocumentFolderKey) => void;
  recentUploadName: string | null;
  boardState: BoardWidgetState;
  onUpdateBoard: (patch: Partial<BoardWidgetState>) => void;
  onAddBoardPost: (
    category: BoardCategory,
    title: string,
    content: string
  ) => void;
  onToggleBoardBookmark: (postId: string) => void;
  onOpenBoardPost: (postId: string) => void;
  onAddBoardComment: (postId: string, text: string) => void;
  onOpenBoardExplorer: () => void;
  partners: PartnerItem[];
  onOpenPartnerGallery: () => void;
  projects: ProjectItem[];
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
  onAddSchedule,
  onOpenSettings,
  isReceded,
  isLoggedIn,
  documents,
  favoriteDocIds,
  onSelectDocument,
  onUploadFiles,
  onOpenFolder,
  recentUploadName,
  boardState,
  onUpdateBoard,
  onAddBoardPost,
  onToggleBoardBookmark,
  onOpenBoardPost,
  onAddBoardComment,
  onOpenBoardExplorer,
  partners,
  onOpenPartnerGallery,
  projects,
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
  const [addingSchedule, setAddingSchedule] = useState<boolean>(false);
  const [newSchTime, setNewSchTime] = useState<string>('10:30 AM');
  const [newSchTitle, setNewSchTitle] = useState<string>('');

  const leftWallRef = useRef<HTMLDivElement | null>(null);
  const frontWallRef = useRef<HTMLDivElement | null>(null);
  const rightWallRef = useRef<HTMLDivElement | null>(null);
  const tiltXRef = useRef<number>(0);
  const tiltRafRef = useRef<number>(0);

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
  const programmaticTargetRef = useRef<WeakMap<HTMLDivElement, number>>(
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
      if (node) {
        wallMap.set(wallKey, node);
        const saved = lastScrollTopRef.current.get(syncId);
        if (saved !== undefined && Math.abs(node.scrollTop - saved) > 0.5) {
          programmaticTargetRef.current.set(node, saved);
          node.scrollTop = saved;
        }
      } else {
        wallMap.delete(wallKey);
      }
    },
    []
  );

  const syncScrollArea = useCallback(
    (syncId: string, sourceEl: HTMLDivElement) => {
      const currentTop = sourceEl.scrollTop;
      const expected = programmaticTargetRef.current.get(sourceEl);
      if (expected !== undefined && Math.abs(currentTop - expected) <= 1) {
        programmaticTargetRef.current.delete(sourceEl);
        return;
      }
      programmaticTargetRef.current.delete(sourceEl);
      lastScrollTopRef.current.set(syncId, currentTop);

      const wallMap = scrollRegistryRef.current.get(syncId);
      if (!wallMap) return;
      wallMap.forEach((peer) => {
        if (peer !== sourceEl && Math.abs(peer.scrollTop - currentTop) > 0.5) {
          programmaticTargetRef.current.set(peer, currentTop);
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
    onAddSchedule,
    onOpenSettings,
    registerScrollArea,
    syncScrollArea,
    documents,
    favoriteDocIds,
    onSelectDocument,
    onUploadFiles,
    onOpenFolder,
    recentUploadName,
    boardState,
    onUpdateBoard,
    onAddBoardPost,
    onToggleBoardBookmark,
    onOpenBoardPost,
    onAddBoardComment,
    onOpenBoardExplorer,
    partners,
    onOpenPartnerGallery,
    projects,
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
    addingSchedule,
    onSetAddingSchedule: setAddingSchedule,
    newSchTime,
    onSetNewSchTime: setNewSchTime,
    newSchTitle,
    onSetNewSchTitle: setNewSchTitle,
    isPaused: isReceded,
  };

  return (
    <div className="fixed inset-0 overflow-hidden bg-ds-base">
      {/* ==================================================================== */}
      {/* LAYER 1: STEADY FULL-BLEED PHOTOREALISTIC SMART BEDROOM BACKDROP     */}
      {/* ==================================================================== */}
      <div className="absolute inset-0 w-full h-full">
        {!bedImgFailed ? (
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
        ) : (
          <div className="w-full h-full bg-ds-base" />
        )}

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
      </div>

      {/* ==================================================================== */}
      {/* LAYER 2: SEAMLESS 3-WALL BENDING SPATIAL UI RIBBON (DESKTOP/TABLET)  */}
      {/* OR RESPONSIVE SCALED TOUCH CAROUSEL (MOBILE < 768px)                 */}
      {/* ==================================================================== */}
      {(() => {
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
