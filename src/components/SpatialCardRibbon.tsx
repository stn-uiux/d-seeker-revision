import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Folder,
  GripVertical,
  Layers,
  ListFilter,
  Maximize2,
  Pencil,
  PenLine,
  Search,
  Send,
  Sparkles,
  Star,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  ArchiveDocument,
  BOARD_NOTICE_SLIDES,
  BedroomState,
  BoardCategory,
  BoardWidgetState,
  canBoardCategoryBeAnonymous,
  DASHBOARD_SIZE_META,
  DashboardWidgetSize,
  DOCUMENT_TYPES,
  DatePresetId,
  DocumentFolderKey,
  getBoardPostDisplayAuthor,
  getDocumentTypes,
  MAIN_WIDGET_REGISTRY,
  MainViewMode,
  matchesBoardPostQuery,
  PERMISSION_LEVELS,
  ROOM_COLOR_THEMES,
  RoomColorTheme,
  ScreenAnchorId,
  SearchFilterState,
  SearchScope,
} from '../types/bedroom';
import {
  canUserAccessDocument,
  DocumentViewerContext,
} from '../utils/documentAccess';
import { PartnerItem, PartnerLogoMark } from '../data/partners';
import { ProjectItem } from '../data/projects';
import { USER_AVATAR_URLS, UserItem, UserRank } from '../data/users';
import { SlideItem } from '../data/slides';
import { ReportModalLaunchMode, WorkReport } from '../data/reports';
import { Report3DGlassIcon } from './Report3DGlassIcon';
import { SpinningUserOrb } from './SpinningUserOrb';
import { buildPaginationRange } from './BoardExplorerModal';
import { SlideThumbnailSvg } from './SlideThumbnailSvg';
import { DocGenTab } from './DocAutoGenModal';
import {
  alpha,
  DOC_GRAPHIC_PALETTE,
  FOUNDATION_COLORS,
} from '../styles/designSystem';

export const CARD_RIBBON_WIDTH = 3090;

const BOARD_CATEGORIES: BoardCategory[] = ['공지', '업무', '자료', 'Q&A', '자유'];

const MiniPartnerOrbitWidget: React.FC<{
  partners: PartnerItem[];
  favoritePartnerIds: string[];
  favOnly: boolean;
  onToggleFavOnly: () => void;
  theme: RoomColorTheme;
  onOpen: () => void;
  stopDrag: (e: React.PointerEvent) => void;
  isPaused?: boolean;
}> = React.memo(
  ({
    partners,
    favoritePartnerIds,
    favOnly,
    onToggleFavOnly,
    onOpen,
    stopDrag,
    isPaused = false,
  }) => {
    const favoriteSet = useMemo(
      () => new Set(favoritePartnerIds),
      [favoritePartnerIds]
    );

    // Priority: favorites first -> most linked projects first
    const prioritizedPartners = useMemo(() => {
      const base = favOnly
        ? partners.filter((p) => favoriteSet.has(p.id))
        : partners;
      return [...base].sort((a, b) => {
        const aFav = favoriteSet.has(a.id) ? 1 : 0;
        const bFav = favoriteSet.has(b.id) ? 1 : 0;
        if (bFav !== aFav) return bFav - aFav;
        return b.linkedProjects.length - a.linkedProjects.length;
      });
    }, [partners, favoriteSet, favOnly]);

    const showcase = prioritizedPartners.slice(0, 7);
    const count = showcase.length;
    const rx = 98;
    const ry = 42;
    const centerY = 128;

    const stageRef = useRef<HTMLElement | null>(null);
    const nodeRefs = useRef<Array<HTMLDivElement | null>>([]);

    useEffect(() => {
      if (count === 0) return;

      const applyPositions = (clockSec: number) => {
        for (let idx = 0; idx < count; idx++) {
          const el = nodeRefs.current[idx];
          if (!el) continue;
          const theta =
            Math.PI / 2 + (idx / count) * Math.PI * 2 + clockSec * 0.42;
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);
          const depth = (sinT + 1) / 2;
          const x = cosT * rx;
          const bob = Math.sin(clockSec * 2.1 + idx * 1.05) * 6;
          const y = centerY + sinT * ry + bob;
          const scale = 0.56 + depth * 0.5;
          const opacity = 0.48 + depth * 0.52;
          const zIndex = Math.round(depth * 50);

          el.style.transform = `translate3d(${(x - 31).toFixed(1)}px, ${(y - 31).toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
          el.style.opacity = opacity.toFixed(3);
          el.style.zIndex = String(zIndex);
        }
      };

      // Place immediately at current synchronized phase
      applyPositions(performance.now() / 1000);
      if (isPaused) return;

      let rafId = 0;
      let lastEmit = 0;
      let isInView = true;
      const FRAME_MS = 50; // Smooth ~20fps direct DOM update with ZERO React re-renders

      const tick = (now: number) => {
        if (document.hidden || !isInView) {
          rafId = 0;
          return;
        }
        if (now - lastEmit >= FRAME_MS) {
          lastEmit = now;
          applyPositions(now / 1000);
        }
        rafId = window.requestAnimationFrame(tick);
      };

      const start = () => {
        if (!document.hidden && isInView && rafId === 0) {
          lastEmit = 0;
          rafId = window.requestAnimationFrame(tick);
        }
      };

      const stop = () => {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      };

      const onVisibility = () => {
        if (document.hidden) {
          stop();
        } else {
          start();
        }
      };

      let io: IntersectionObserver | null = null;
      if (typeof IntersectionObserver !== 'undefined' && stageRef.current) {
        io = new IntersectionObserver(
          (entries) => {
            isInView = entries[0]?.isIntersecting ?? true;
            if (isInView) start();
            else stop();
          },
          { threshold: 0.05 }
        );
        io.observe(stageRef.current);
      }

      start();
      document.addEventListener('visibilitychange', onVisibility);
      return () => {
        io?.disconnect();
        document.removeEventListener('visibilitychange', onVisibility);
        stop();
      };
    }, [count, isPaused, favOnly, favoritePartnerIds]);

    const P = DOC_GRAPHIC_PALETTE.porcelainSphere;
    const W = FOUNDATION_COLORS.white;
    const B = FOUNDATION_COLORS.black;
    const SLATE_900 = FOUNDATION_COLORS.slate[900];

    return (
      <section
        ref={stageRef}
        onPointerDown={stopDrag}
        className="mr-glass-card w-[310px] h-full shrink-0 rounded-3xl p-5 flex flex-col justify-between text-ds-ink"
      >
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-display text-base font-semibold tracking-tight text-ds-ink truncate">
              거래처
            </h2>
            <span className="text-[11px] text-ds-ink/55 tabular-nums shrink-0">
              {favOnly ? `${prioritizedPartners.length}개` : `${partners.length}개`}
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavOnly();
            }}
            aria-pressed={favOnly}
            title="중요 거래처만 보기"
            className={`h-6.5 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0 border whitespace-nowrap ${
              favOnly
                ? 'bg-status-warning/20 border-status-warning/55 text-ds-ink shadow-sm'
                : 'bg-ds-ink/10 hover:bg-ds-ink/18 border-ds-ink/18 text-ds-ink/80 hover:text-ds-ink'
            }`}
          >
            <Star
              className={`w-3 h-3 shrink-0 ${
                favOnly
                  ? 'text-status-warning fill-status-warning'
                  : 'text-status-warning'
              }`}
            />
            <span>중요</span>
          </button>
        </div>

        {/* Minimal Floating Logo Spheres Stage — Click to open full Partner Gallery */}
        <button
          type="button"
          onClick={onOpen}
          aria-label="거래처 갤러리 열기"
          className="relative flex-1 w-full min-h-0 flex items-center justify-center cursor-pointer group focus:outline-none"
        >
          {showcase.length > 0 ? (
            <div className="relative w-full h-full">
              {showcase.map((partner, idx) => {
                const isFav = favoriteSet.has(partner.id);
                return (
                  <div
                    key={partner.id}
                    ref={(el) => {
                      nodeRefs.current[idx] = el;
                    }}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: '0px',
                    }}
                  >
                    <div
                      className="relative w-[62px] h-[62px] rounded-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105"
                      style={{
                        background: `radial-gradient(circle at 30% 24%, ${P.stop0} 0%, ${P.stop46} 46%, ${P.stop80} 80%, ${P.stop100} 100%)`,
                        boxShadow: `0 10px 18px -6px ${alpha(B, 0.62)}, inset 0 -6px 10px ${alpha(SLATE_900, 0.22)}, inset 0 4px 8px ${alpha(W, 0.9)}`,
                      }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute top-1.5 left-2.5 w-6 h-3 rounded-full pointer-events-none"
                        style={{
                          background: `linear-gradient(180deg, ${alpha(W, 0.85)} 0%, ${alpha(W, 0)} 100%)`,
                          transform: 'rotate(-20deg)',
                        }}
                      />
                      {isFav && (
                        <span
                          aria-hidden="true"
                          className="absolute -top-0.5 -right-0.5 w-4.5 h-4.5 rounded-full bg-ds-surface-deep border border-status-warning/65 flex items-center justify-center shadow-sm z-20"
                        >
                          <Star className="w-2.5 h-2.5 text-status-warning fill-status-warning" />
                        </span>
                      )}
                      <div className="relative z-10 w-11 h-8 flex items-center justify-center">
                        <PartnerLogoMark partner={partner} size="md" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="relative z-10 flex flex-col items-center gap-1.5 text-center px-4">
              <Star className="w-5 h-5 text-status-warning/75" />
              <span className="text-xs font-medium text-ds-ink/75">
                중요 거래처가 없습니다
              </span>
              <span className="text-[10.5px] text-ds-ink/50">
                클릭해서 중요 거래처를 표시해 보세요
              </span>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={onOpen}
          className="w-full py-2 px-3.5 rounded-full ds-btn-ghost flex items-center justify-between text-xs font-medium transition-colors cursor-pointer group shrink-0"
        >
          <span>거래처 전체 보기</span>
          <ChevronRight className="w-3.5 h-3.5 text-ds-ink/75 group-hover:text-ds-ink transition-transform group-hover:translate-x-0.5" />
        </button>
      </section>
    );
  }
);

const MiniProjectShuffleWidget: React.FC<{
  projects: ProjectItem[];
  favoriteProjectIds: string[];
  favOnly: boolean;
  onToggleFavOnly: () => void;
  theme: RoomColorTheme;
  onOpen: () => void;
  stopDrag: (e: React.PointerEvent) => void;
  isPaused?: boolean;
}> = React.memo(
  ({
    projects,
    favoriteProjectIds,
    favOnly,
    onToggleFavOnly,
    onOpen,
    stopDrag,
    isPaused = false,
  }) => {
    const favoriteSet = useMemo(
      () => new Set(favoriteProjectIds),
      [favoriteProjectIds]
    );

    // Priority: favorites first -> representative projects next
    const prioritizedProjects = useMemo(() => {
      const base = favOnly
        ? projects.filter((p) => favoriteSet.has(p.id))
        : projects;
      return [...base].sort((a, b) => {
        const aFav = favoriteSet.has(a.id) ? 1 : 0;
        const bFav = favoriteSet.has(b.id) ? 1 : 0;
        if (bFav !== aFav) return bFav - aFav;
        const aRep = a.isRepresentative ? 1 : 0;
        const bRep = b.isRepresentative ? 1 : 0;
        return bRep - aRep;
      });
    }, [projects, favoriteSet, favOnly]);

    const recentFive = prioritizedProjects.slice(0, 5);
    const count = recentFive.length;
    const [hovered, setHovered] = useState(false);

    const CYCLE_MS = 2800;
    const PEEL_START_MS = 2320;

    const computePhase = (nowMs: number) => {
      const step = count > 0 ? Math.floor(nowMs / CYCLE_MS) % count : 0;
      const phaseMs = nowMs % CYCLE_MS;
      return {
        stepIndex: step,
        isPeeling: count > 1 && phaseMs >= PEEL_START_MS,
        nextDelayMs:
          phaseMs < PEEL_START_MS
            ? Math.max(20, PEEL_START_MS - phaseMs)
            : Math.max(20, CYCLE_MS - phaseMs),
      };
    };

    const [deckPhase, setDeckPhase] = useState<{
      stepIndex: number;
      isPeeling: boolean;
    }>(() => {
      const init = computePhase(
        typeof performance !== 'undefined' ? performance.now() : 0
      );
      return { stepIndex: init.stepIndex, isPeeling: init.isPeeling };
    });

    // Event-scheduled transition timer (fires only twice per 2.8s instead of 80ms polling)
    useEffect(() => {
      if (count <= 1) {
        setDeckPhase({ stepIndex: 0, isPeeling: false });
        return;
      }
      if (hovered || isPaused) return;

      let timerId = 0;

      const scheduleNext = () => {
        if (document.hidden) return;
        const { stepIndex, isPeeling, nextDelayMs } = computePhase(
          performance.now()
        );
        setDeckPhase((prev) =>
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
    }, [hovered, isPaused, count]);

    const stepIndex = count > 0 ? deckPhase.stepIndex % count : 0;
    const isPeeling = !hovered && !isPaused && count > 1 && deckPhase.isPeeling;

    return (
      <section
        onPointerDown={stopDrag}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        className="mr-glass-card w-[310px] h-full shrink-0 rounded-3xl p-5 flex flex-col justify-between text-ds-ink overflow-hidden"
      >
        {/* Header with Favorites Filter Toggle */}
        <div className="flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="font-display text-base font-semibold tracking-tight text-ds-ink/95 truncate">
              프로젝트
            </h2>
            <span className="text-[11px] font-medium text-ds-ink/55 tabular-nums shrink-0">
              {favOnly
                ? `${prioritizedProjects.length}건`
                : `${projects.length.toLocaleString()}건`}
            </span>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavOnly();
            }}
            aria-pressed={favOnly}
            title="중요 프로젝트만 보기"
            className={`h-6.5 px-2.5 rounded-full text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0 border whitespace-nowrap ${
              favOnly
                ? 'bg-status-warning/20 border-status-warning/55 text-ds-ink shadow-sm'
                : 'bg-ds-ink/10 hover:bg-ds-ink/18 border-ds-ink/18 text-ds-ink/80 hover:text-ds-ink'
            }`}
          >
            <Star
              className={`w-3 h-3 shrink-0 ${
                favOnly
                  ? 'text-status-warning fill-status-warning'
                  : 'text-status-warning'
              }`}
            />
            <span>중요</span>
          </button>
        </div>

        {/* Floating Vertical 5-Card Shuffle Deck (Front card peels out -> slides to back) */}
        <button
          type="button"
          onClick={onOpen}
          aria-label="프로젝트 리스트 카드 셔플 열기"
          className="relative flex-1 w-full my-1.5 cursor-pointer group focus:outline-none text-left"
        >
          {recentFive.length > 0 ? (
            <div className="relative w-full h-full flex items-center justify-center">
              {recentFive.map((project, rawIdx) => {
                // Compute stack position: 0 = frontmost, 1..4 = stacked behind
                const stackPos = (rawIdx - stepIndex + count) % count;
                const isFront = stackPos === 0;
                const peelingNow = isFront && isPeeling;
                const isFav = favoriteSet.has(project.id);

                // Stacked upright vertical offset (real standing dossier cards)
                const baseX = stackPos * 10 - 18;
                const baseY = -stackPos * 11 + 22;
                const baseScale = 1 - stackPos * 0.055;
                const baseOpacity = Math.max(0.42, 1 - stackPos * 0.14);
                const baseRotZ = stackPos * 1.6 - 1.5;

                const tx = peelingNow ? baseX + 108 : baseX;
                const ty = peelingNow ? baseY - 26 : baseY;
                const rotZ = peelingNow ? 11 : baseRotZ;
                const scale = peelingNow ? 0.9 : baseScale;
                const opacity = peelingNow ? 0.14 : baseOpacity;
                const zIndex = peelingNow ? 1 : count - stackPos + 10;

                return (
                  <div
                    key={project.id}
                    className="absolute w-[224px] h-[212px] rounded-xl p-4 flex flex-col justify-between"
                    style={{
                      zIndex,
                      transform: `translate3d(${tx}px, ${ty}px, 0) rotate(${rotZ}deg) scale(${scale})`,
                      opacity,
                      transition: peelingNow
                        ? 'transform 430ms cubic-bezier(0.4, 0, 0.2, 1), opacity 380ms ease-in'
                        : 'transform 520ms cubic-bezier(0.22, 1, 0.36, 1), opacity 420ms ease-out',
                      background: isFront
                        ? 'var(--ds-project-card-front)'
                        : 'var(--ds-project-card-back)',
                      border: isFront
                        ? '1px solid var(--ds-project-card-front-border)'
                        : '1px solid var(--ds-project-card-back-border)',
                      boxShadow: isFront
                        ? `0 14px 28px -12px ${alpha(FOUNDATION_COLORS.navy[925], 0.56)}, inset 0 1px 0 var(--ds-card-inset-top), inset 0 -1px 0 ${alpha(FOUNDATION_COLORS.white, 0.1)}`
                        : `0 8px 18px -10px ${alpha(FOUNDATION_COLORS.navy[925], 0.46)}, inset 0 1px 0 ${alpha(FOUNDATION_COLORS.white, 0.18)}`,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px]">
                      <span className="ds-accent-text opacity-85 truncate">
                        {project.category} · {project.status}
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {isFav && (
                          <Star className="w-3 h-3 text-status-warning fill-status-warning shrink-0" />
                        )}
                        <span className="font-mono text-ds-ink/60 tabular-nums">
                          {project.code}
                        </span>
                      </div>
                    </div>

                    <div className="my-auto py-1">
                      <div className="font-display text-[13.5px] font-semibold leading-snug text-ds-ink line-clamp-2">
                        {project.name}
                      </div>
                      <div className="mt-2 text-[11px] text-ds-ink/75 truncate">
                        {project.department} · {project.manager}
                      </div>
                      <div className="text-[10.5px] text-ds-ink/60 truncate mt-0.5">
                        {project.partnerName}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-ds-border-subtle flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[10px] text-ds-ink/70 tabular-nums">
                        <span>{project.registeredDate}</span>
                        <span className="text-ds-ink font-semibold">
                          {project.progress}%
                        </span>
                      </div>
                      <div className="h-1 w-full rounded-full bg-ds-ink/18 overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            isFront ? 'bg-ds-accent' : 'bg-ds-ink/40'
                          }`}
                          style={{
                            width: `${project.progress}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-center px-4">
              <Star className="w-5 h-5 text-status-warning/75" />
              <span className="text-xs font-medium text-ds-ink/75">
                중요 프로젝트가 없습니다
              </span>
              <span className="text-[10.5px] text-ds-ink/50">
                클릭해서 중요 프로젝트를 표시해 보세요
              </span>
            </div>
          )}
        </button>

        <button
          type="button"
          onClick={onOpen}
          className="w-full py-2 px-3.5 rounded-full ds-btn-ghost flex items-center justify-between text-xs font-medium transition-colors cursor-pointer group shrink-0"
        >
          <span>프로젝트 전체 보기</span>
          <ChevronRight className="w-3.5 h-3.5 text-ds-ink/75 group-hover:text-ds-ink transition-transform group-hover:translate-x-0.5" />
        </button>
      </section>
    );
  }
);

const MINI_ORB_SHOWCASE: Array<{
  rank: UserRank;
  spinDurationSec: number;
  ringTiltDeg: number;
}> = [
  { rank: '임원', spinDurationSec: 5.4, ringTiltDeg: -18 },
  { rank: '팀장', spinDurationSec: 6.2, ringTiltDeg: 14 },
  { rank: '실장', spinDurationSec: 5.8, ringTiltDeg: -22 },
  { rank: '선임', spinDurationSec: 6.8, ringTiltDeg: 18 },
  { rank: '책임', spinDurationSec: 6.0, ringTiltDeg: -14 },
  { rank: '사원', spinDurationSec: 5.2, ringTiltDeg: 20 },
  { rank: '본부장', spinDurationSec: 6.5, ringTiltDeg: -24 },
  { rank: '팀장', spinDurationSec: 5.6, ringTiltDeg: 12 },
  { rank: '실장', spinDurationSec: 7.0, ringTiltDeg: -16 },
  { rank: '책임', spinDurationSec: 5.9, ringTiltDeg: 22 },
  { rank: '임원', spinDurationSec: 6.3, ringTiltDeg: -20 },
  { rank: '사원', spinDurationSec: 5.5, ringTiltDeg: 16 },
  { rank: '선임', spinDurationSec: 6.7, ringTiltDeg: -12 },
  { rank: '본부장', spinDurationSec: 5.7, ringTiltDeg: 24 },
  { rank: '팀장', spinDurationSec: 6.4, ringTiltDeg: -22 },
  { rank: '실장', spinDurationSec: 5.3, ringTiltDeg: 14 },
];

const MiniUserOrbsWidget: React.FC<{
  users: UserItem[];
  onOpen: () => void;
  stopDrag: (e: React.PointerEvent) => void;
}> = ({ users, onOpen, stopDrag }) => {
  return (
    <section
      onPointerDown={stopDrag}
      className="mr-glass-card w-[310px] h-full shrink-0 rounded-3xl p-5 flex flex-col justify-between text-ds-ink overflow-hidden"
    >
      {/* Clean Title Header */}
      <div className="flex items-center justify-between shrink-0">
        <h2 className="font-display text-base font-semibold tracking-tight text-ds-ink/95">
          사용자
        </h2>
        <span className="text-[11px] font-medium text-ds-ink/60 tabular-nums">
          {users.length.toLocaleString()}명
        </span>
      </div>

      {/* 4x4 Grid of Spinning Luminous Orbs rotating smoothly in place */}
      <button
        type="button"
        onClick={onOpen}
        aria-label="사용자 구성도 열기"
        className="flex-1 w-full my-2 flex items-center justify-center cursor-pointer group focus:outline-none"
      >
        <div className="grid grid-cols-4 gap-x-4 gap-y-4 place-items-center transition-transform duration-300 group-hover:scale-[1.03]">
          {MINI_ORB_SHOWCASE.map((orb, idx) => (
            <div key={idx} className="flex items-center justify-center">
              <SpinningUserOrb
                rank={orb.rank}
                size={42}
                spinDurationSec={orb.spinDurationSec}
                ringTiltDeg={orb.ringTiltDeg}
                avatarUrl={USER_AVATAR_URLS[idx % USER_AVATAR_URLS.length]}
                showFloorGlow
              />
            </div>
          ))}
        </div>
      </button>

      <button
        type="button"
        onClick={onOpen}
        className="w-full py-2 px-3.5 rounded-full ds-btn-ghost flex items-center justify-between text-xs font-medium transition-colors cursor-pointer group shrink-0"
      >
        <span>사용자 구성도 보기</span>
        <ChevronRight className="w-3.5 h-3.5 text-ds-ink/75 group-hover:text-ds-ink transition-transform group-hover:translate-x-0.5" />
      </button>
    </section>
  );
};

const MINI_DOCGEN_QUICK_CHIPS = [
  '무중단 전환',
  'IP-MPLS',
  'NMS 연동',
  '보안 대책',
  '구축 일정',
];

const MINI_PROPOSAL_OUTLINE = [
  { step: '01', title: '회사 소개 · 사업 수행 실적' },
  { step: '02', title: 'IP-MPLS 목표 아키텍처 구성도' },
  { step: '03', title: '무중단 서비스 전환 · 이중화 방안' },
  { step: '04', title: '통합관제 NMS 연동 · 보안 · WBS' },
];

const MiniDocAutoGenWidget: React.FC<{
  slides: SlideItem[];
  selectedSlideIds: string[];
  miniTab: DocGenTab;
  onChangeMiniTab: (tab: DocGenTab) => void;
  quickQuery: string;
  onChangeQuickQuery: (q: string) => void;
  onOpen: (tab: DocGenTab, initialQuery?: string) => void;
  stopDrag: (e: React.PointerEvent) => void;
  wallKey: 'left' | 'front' | 'right';
}> = ({
  slides,
  selectedSlideIds,
  miniTab,
  onChangeMiniTab,
  quickQuery,
  onChangeQuickQuery,
  onOpen,
  stopDrag,
  wallKey,
}) => {
  const previewSlides = slides.slice(0, 4);
  const selectedSet = new Set(selectedSlideIds);

  const handleQuickSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onOpen('search', quickQuery.trim());
  };

  return (
    <section
      onPointerDown={stopDrag}
      className="mr-glass-card w-[340px] h-full shrink-0 rounded-3xl p-5 flex flex-col justify-between gap-3 text-ds-ink overflow-hidden"
    >
      {/* Top Row: Title + Selected Counter + Top-Right Slide-Over Arrow */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="font-display text-base font-semibold tracking-tight text-ds-ink/95 truncate">
            문서 자동 생성
          </h2>
          {selectedSlideIds.length > 0 && (
            <span className="ds-btn-solid px-2 py-0.5 rounded-full text-[10px] font-semibold tabular-nums shrink-0">
              {selectedSlideIds.length}장 담김
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onOpen(miniTab, quickQuery.trim() || undefined)}
          aria-label="문서 자동 생성 전체 화면 열기"
          title="전체 화면으로 열기"
          className="w-8 h-8 rounded-full bg-ds-ink/14 hover:bg-ds-solid-bg hover:text-ds-solid-text border border-ds-ink/25 flex items-center justify-center text-ds-ink transition-all cursor-pointer shrink-0 group"
        >
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>

      {/* Mode Switcher: 장표 검색 | 제안서 생성 */}
      <div
        className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-ds-surface-deep border border-ds-ink/14 shrink-0"
        role="tablist"
        aria-label="문서 자동 생성 기능 선택"
      >
        <button
          type="button"
          role="tab"
          aria-selected={miniTab === 'search'}
          onClick={() => onChangeMiniTab('search')}
          className={`py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
            miniTab === 'search'
              ? 'ds-btn-solid shadow-sm'
              : 'text-ds-ink/70 hover:text-ds-ink'
          }`}
        >
          장표 검색
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={miniTab === 'proposal'}
          onClick={() => onChangeMiniTab('proposal')}
          className={`py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
            miniTab === 'proposal'
              ? 'ds-btn-solid shadow-sm'
              : 'text-ds-ink/70 hover:text-ds-ink'
          }`}
        >
          제안서 생성
        </button>
      </div>

      {miniTab === 'search' ? (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          {/* Quick AI Slide Search Input */}
          <form
            onSubmit={handleQuickSearchSubmit}
            className="flex items-center gap-1.5 shrink-0"
          >
            <div className="relative flex-1 min-w-0 flex items-center">
              <Search className="w-3.5 h-3.5 text-ds-ink/50 absolute left-2.5 pointer-events-none" />
              <input
                id={`mini-docgen-search-${wallKey}`}
                type="text"
                value={quickQuery}
                onChange={(e) => onChangeQuickQuery(e.target.value)}
                placeholder="장표 검색 (예: 무중단 전환)"
                aria-label="장표 빠른 검색"
                className="w-full rounded-md bg-ds-ink/10 border border-ds-ink/18 pl-8 pr-2.5 py-1.5 text-[11.5px] text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-ink/55 transition-colors"
              />
            </div>
            <button
              type="submit"
              className="ds-btn-solid px-3 py-1.5 rounded-md text-[11px] font-semibold cursor-pointer shrink-0 transition-colors"
            >
              검색
            </button>
          </form>

          {/* Quick Keyword Chips */}
          <div className="flex flex-wrap gap-1 shrink-0">
            {MINI_DOCGEN_QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => onOpen('search', chip)}
                className="px-2 py-0.5 rounded-full bg-ds-ink/8 hover:bg-ds-ink/20 border border-ds-ink/14 text-[10px] font-medium text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer whitespace-nowrap"
              >
                {chip}
              </button>
            ))}
          </div>

          {/* 2x2 Miniature Slide Previews */}
          <div className="grid grid-cols-2 gap-2 flex-1 min-h-0">
            {previewSlides.map((slide) => {
              const isPicked = selectedSet.has(slide.id);
              return (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => onOpen('search', quickQuery.trim() || undefined)}
                  className={`group relative rounded-md overflow-hidden border text-left transition-all cursor-pointer flex flex-col bg-ds-surface-deep ${
                    isPicked
                      ? 'border-ds-ink ring-1 ring-ds-ink/60'
                      : 'border-ds-ink/16 hover:border-ds-ink/45'
                  }`}
                >
                  <div className="w-full aspect-[16/9] overflow-hidden bg-ds-base">
                    <SlideThumbnailSvg slide={slide} />
                  </div>
                  <div className="px-2 py-1 flex items-center justify-between gap-1 bg-ds-surface-deep">
                    <span className="text-[9.5px] font-medium text-ds-ink/85 truncate">
                      {slide.title}
                    </span>
                    {isPicked && (
                      <Check className="w-3 h-3 text-ds-ink shrink-0" />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between text-[11px] text-ds-ink/70 shrink-0">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-ds-ink/85" />
              <span>AI 제안서 자동 조립</span>
            </span>
            <span className="tabular-nums text-ds-ink/55">
              보유 장표 {slides.length}장
            </span>
          </div>

          <div className="flex flex-col gap-1.5 flex-1 justify-center">
            {MINI_PROPOSAL_OUTLINE.map((sec) => (
              <button
                key={sec.step}
                type="button"
                onClick={() => onOpen('proposal')}
                className="w-full px-3 py-2 rounded-xl bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/14 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
              >
                <span className="font-mono text-[10px] font-semibold text-ds-ink/50 tabular-nums">
                  {sec.step}
                </span>
                <span className="text-[11.5px] font-medium text-ds-ink/90 truncate">
                  {sec.title}
                </span>
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => onOpen('proposal')}
            className="ds-btn-solid w-full py-2.5 px-3.5 rounded-full flex items-center justify-between text-xs font-semibold transition-colors cursor-pointer group shrink-0 shadow-sm"
          >
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5" />
              <span>
                {selectedSlideIds.length > 0
                  ? `담은 ${selectedSlideIds.length}장으로 제안서 생성`
                  : '제안서 자동 생성 시작'}
              </span>
            </span>
            <ChevronRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      )}
    </section>
  );
};

const MiniReportWriterWidget: React.FC<{
  reports: WorkReport[];
  onOpenReportWriter: (mode: ReportModalLaunchMode) => void;
  stopDrag: (e: React.PointerEvent) => void;
}> = ({ reports, onOpenReportWriter, stopDrag }) => {
  const recentThree = reports.slice(0, 3);

  return (
    <section
      onPointerDown={stopDrag}
      className="mr-glass-card w-[460px] h-full shrink-0 rounded-3xl p-5 flex flex-col justify-between gap-3 text-ds-ink overflow-hidden"
    >
      {/* Top Prompt Header (consistent left-aligned widget header) */}
      <div className="flex items-center justify-between gap-2 shrink-0">
        <div className="min-w-0">
          <h2 className="font-display text-base font-semibold tracking-tight text-ds-ink truncate">
            보고서 작성
          </h2>
          <p className="text-[11px] text-ds-ink/55 mt-0.5 truncate">
            업무에 필요한 보고서를 쉽고 빠르게 작성하세요.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenReportWriter({ view: 'hub' })}
          aria-label="보고서 작성 전체 화면 열기"
          title="전체 화면으로 열기"
          className="h-7 px-2.5 rounded-full ds-btn-ghost text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Maximize2 className="w-3 h-3 shrink-0" />
          <span>전체 화면</span>
        </button>
      </div>

      {/* 3 Primary Report Type Action Tiles (Real-3D Animated Frosted Glass Icons) */}
      <div className="grid grid-cols-3 gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() =>
            onOpenReportWriter({ view: 'create', reportType: 'weekly' })
          }
          className="group rounded-2xl bg-ds-ink/[0.04] hover:bg-ds-ink/[0.09] border border-ds-border-subtle hover:border-ds-border-accent px-2 py-2.5 flex flex-col items-center justify-center text-center gap-1 transition-all duration-200 cursor-pointer"
        >
          <Report3DGlassIcon
            variant="weekly"
            className="w-16 h-16 transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-105"
          />
          <span className="text-xs font-bold text-ds-ink leading-tight whitespace-nowrap">
            주간보고
          </span>
        </button>

        <button
          type="button"
          disabled
          aria-disabled="true"
          title="월간보고 기능은 준비 중입니다"
          className="rounded-2xl bg-ds-ink/[0.03] border border-ds-border-subtle px-2 py-2.5 flex flex-col items-center justify-center text-center gap-0.5 opacity-55 cursor-not-allowed"
        >
          <Report3DGlassIcon variant="monthly" className="w-16 h-16" />
          <span className="text-xs font-bold text-ds-ink leading-tight whitespace-nowrap">
            월간보고
          </span>
          <span className="text-[9.5px] font-medium text-ds-ink/55 leading-none">
            준비 중
          </span>
        </button>

        <button
          type="button"
          onClick={() => onOpenReportWriter({ view: 'from-previous' })}
          className="group rounded-2xl bg-ds-ink/[0.04] hover:bg-ds-ink/[0.09] border border-ds-border-subtle hover:border-ds-border-accent px-2 py-2.5 flex flex-col items-center justify-center text-center gap-1 transition-all duration-200 cursor-pointer"
        >
          <Report3DGlassIcon
            variant="previous"
            className="w-16 h-16 transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-105"
          />
          <span className="text-xs font-bold text-ds-ink leading-tight whitespace-nowrap">
            이전 보고서 활용
          </span>
        </button>
      </div>

      {/* Recent Reports Section */}
      <div className="flex-1 min-h-0 flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2 shrink-0">
          <h3 className="text-xs font-bold text-ds-ink">최근 작성한 보고서</h3>
          <button
            type="button"
            onClick={() => onOpenReportWriter({ view: 'hub' })}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-ds-ink/65 hover:text-ds-ink transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>전체 보기</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="flex flex-col gap-1.5 flex-1 justify-between min-h-0">
          {recentThree.map((report) => {
            const isComplete = report.status === '작성 완료';
            return (
              <button
                key={report.id}
                type="button"
                onClick={() =>
                  onOpenReportWriter({ view: 'edit', reportId: report.id })
                }
                className="group w-full rounded-xl bg-ds-ink/[0.05] hover:bg-ds-ink/[0.11] border border-ds-ink/12 hover:border-ds-ink/24 px-3 py-2 flex items-center justify-between gap-2.5 text-left transition-all duration-200 cursor-pointer"
              >
                <div className="flex items-start gap-2.5 min-w-0 flex-1">
                  <FileText className="w-3.5 h-3.5 text-ds-ink/50 group-hover:text-ds-ink/85 shrink-0 mt-0.5 transition-colors" />
                  <div className="min-w-0 flex flex-col">
                    <span className="text-xs font-semibold text-ds-ink/95 group-hover:text-ds-ink truncate leading-snug">
                      {report.title}
                    </span>
                    <span className="text-[10.5px] text-ds-ink/52 tabular-nums leading-tight mt-0.5">
                      {report.period}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <span
                    className={`text-[11px] font-semibold whitespace-nowrap ${
                      isComplete
                        ? 'text-status-success-text'
                        : 'text-status-warning-text'
                    }`}
                  >
                    {report.status}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-ds-ink/40 group-hover:text-ds-ink/80 group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

interface SpatialCardRibbonProps {
  state: BedroomState;
  searchFilter: SearchFilterState;
  onUpdateSearchFilter: (patch: Partial<SearchFilterState>) => void;
  onResetSearchFilter: () => void;
  onOpenIntegratedSearch: () => void;
  onJumpToAnchor: (anchorId: ScreenAnchorId) => void;
  onUpdate: (patch: Partial<BedroomState>) => void;
  onOpenSettings: () => void;
  /** Which plane instance this is — ensures unique form input IDs across the 3 synchronized walls */
  wallKey: 'left' | 'front' | 'right';
  registerScrollArea: (
    syncId: string,
    wallKey: 'left' | 'front' | 'right',
    node: HTMLDivElement | null
  ) => void;
  syncScrollArea: (syncId: string, sourceEl: HTMLDivElement) => void;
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
  partnerWidgetFavOnly: boolean;
  onTogglePartnerWidgetFavOnly: () => void;
  onOpenPartnerGallery: () => void;
  projects: ProjectItem[];
  favoriteProjectIds: string[];
  projectWidgetFavOnly: boolean;
  onToggleProjectWidgetFavOnly: () => void;
  onOpenProjectShuffle: () => void;
  users: UserItem[];
  onOpenUserHierarchy: () => void;
  slides: SlideItem[];
  selectedSlideIds: string[];
  onOpenDocAutoGen: (tab: DocGenTab, initialQuery?: string) => void;
  reports: WorkReport[];
  onOpenReportWriter: (mode: ReportModalLaunchMode) => void;
  docGenMiniTab: DocGenTab;
  onChangeDocGenMiniTab: (tab: DocGenTab) => void;
  docGenQuickQuery: string;
  onChangeDocGenQuickQuery: (q: string) => void;
  isPaused?: boolean;
  /** 'spatial' keeps existing 3D horizontal ribbon untouched; 'dashboard' renders 12-col responsive grid */
  layoutMode?: MainViewMode;
  /** Ordered list of visible widget IDs for the active view mode */
  visibleWidgetIds?: ScreenAnchorId[];
  /** Per-widget dashboard grid size (S/M/L/XL) */
  dashboardWidgetSizes?: Partial<Record<ScreenAnchorId, DashboardWidgetSize>>;
  /** Whether dashboard direct edit mode is active */
  isDashboardEditing?: boolean;
  onReorderDashboardWidgets?: (
    fromId: ScreenAnchorId,
    toId: ScreenAnchorId
  ) => void;
  onMoveDashboardWidget?: (id: ScreenAnchorId, direction: -1 | 1) => void;
  onResizeDashboardWidget?: (
    id: ScreenAnchorId,
    size: DashboardWidgetSize
  ) => void;
  onHideDashboardWidget?: (id: ScreenAnchorId) => void;
}

function formatDateYMD(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const SEARCH_SCOPES: Array<{ id: SearchScope; label: string }> = [
  { id: 'title', label: '제목' },
  { id: 'author', label: '게시자' },
  { id: 'content', label: '내용' },
];

const DATE_PRESETS: Array<{ id: Exclude<DatePresetId, null>; label: string }> = [
  { id: '7d', label: '최근 7일' },
  { id: '30d', label: '최근 30일' },
  { id: '3m', label: '최근 3개월' },
  { id: 'year', label: '올해' },
];

export const SpatialCardRibbon: React.FC<SpatialCardRibbonProps> = React.memo(({
  state,
  searchFilter,
  onUpdateSearchFilter,
  onResetSearchFilter,
  onOpenIntegratedSearch,
  onUpdate,
  onOpenSettings,
  wallKey,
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
  onTogglePartnerWidgetFavOnly,
  onOpenPartnerGallery,
  projects,
  favoriteProjectIds,
  projectWidgetFavOnly,
  onToggleProjectWidgetFavOnly,
  onOpenProjectShuffle,
  users,
  onOpenUserHierarchy,
  slides,
  selectedSlideIds,
  onOpenDocAutoGen,
  reports,
  onOpenReportWriter,
  docGenMiniTab,
  onChangeDocGenMiniTab,
  docGenQuickQuery,
  onChangeDocGenQuickQuery,
  isPaused = false,
  layoutMode = 'spatial',
  visibleWidgetIds,
  dashboardWidgetSizes,
  isDashboardEditing = false,
  onReorderDashboardWidgets,
  onMoveDashboardWidget,
  onResizeDashboardWidget,
  onHideDashboardWidget,
}) => {
  const isDashboard = layoutMode === 'dashboard';
  const [draggingWidgetId, setDraggingWidgetId] =
    useState<ScreenAnchorId | null>(null);
  const [dragOverWidgetId, setDragOverWidgetId] =
    useState<ScreenAnchorId | null>(null);

  useEffect(() => {
    if (!isDashboardEditing) {
      setDraggingWidgetId(null);
      setDragOverWidgetId(null);
    }
  }, [isDashboardEditing]);

  const orderedWidgetIds: ScreenAnchorId[] = useMemo(() => {
    if (visibleWidgetIds && visibleWidgetIds.length > 0) {
      return visibleWidgetIds;
    }
    return MAIN_WIDGET_REGISTRY.map((w) => w.id);
  }, [visibleWidgetIds]);

  const widgetMetaById = useMemo(
    () => new Map(MAIN_WIDGET_REGISTRY.map((w) => [w.id, w])),
    []
  );

  const dynamicRibbonWidth = useMemo(() => {
    const cardsTotal = orderedWidgetIds.reduce(
      (sum, id) => sum + (widgetMetaById.get(id)?.spatialWidth ?? 310),
      0
    );
    return cardsTotal + Math.max(0, orderedWidgetIds.length - 1) * 20;
  }, [orderedWidgetIds, widgetMetaById]);

  const ALL_SIZES: DashboardWidgetSize[] = ['S', 'M', 'L', 'XL'];

  const wrapWidget = (
    anchorId: ScreenAnchorId,
    _fallbackSpanClass: string,
    node: React.ReactNode
  ) => {
    if (!isDashboard) {
      return <React.Fragment key={anchorId}>{node}</React.Fragment>;
    }

    const meta = widgetMetaById.get(anchorId);
    const allowedSizes = meta?.allowedDashboardSizes ?? ['M', 'L', 'XL'];
    const rawSize = dashboardWidgetSizes?.[anchorId];
    const resolvedSize: DashboardWidgetSize =
      rawSize && allowedSizes.includes(rawSize)
        ? rawSize
        : meta?.defaultDashboardSize ?? 'M';
    const spanClass = DASHBOARD_SIZE_META[resolvedSize].spanClass;
    const heightClass = meta?.dashboardHeightClass ?? 'h-[420px]';
    const widgetIdx = orderedWidgetIds.indexOf(anchorId);
    const isDragging = draggingWidgetId === anchorId;
    const isDropTarget =
      isDashboardEditing &&
      draggingWidgetId !== null &&
      draggingWidgetId !== anchorId &&
      dragOverWidgetId === anchorId;

    return (
      <div
        key={anchorId}
        data-dashboard-widget={anchorId}
        draggable={isDashboardEditing}
        onDragStart={(e) => {
          if (!isDashboardEditing) {
            e.preventDefault();
            return;
          }
          setDraggingWidgetId(anchorId);
          setDragOverWidgetId(null);
          e.dataTransfer.effectAllowed = 'move';
          try {
            e.dataTransfer.setData('text/plain', anchorId);
          } catch {
            // ignore dataTransfer restrictions
          }
        }}
        onDragOver={(e) => {
          if (!isDashboardEditing || !draggingWidgetId) return;
          e.preventDefault();
          e.dataTransfer.dropEffect = 'move';
          if (draggingWidgetId !== anchorId && dragOverWidgetId !== anchorId) {
            setDragOverWidgetId(anchorId);
          }
        }}
        onDragLeave={(e) => {
          if (!isDashboardEditing) return;
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setDragOverWidgetId((prev) => (prev === anchorId ? null : prev));
          }
        }}
        onDrop={(e) => {
          if (!isDashboardEditing) return;
          e.preventDefault();
          const sourceId =
            draggingWidgetId ??
            (e.dataTransfer.getData('text/plain') as ScreenAnchorId);
          if (sourceId && sourceId !== anchorId) {
            onReorderDashboardWidgets?.(sourceId, anchorId);
          }
          setDraggingWidgetId(null);
          setDragOverWidgetId(null);
        }}
        onDragEnd={() => {
          setDraggingWidgetId(null);
          setDragOverWidgetId(null);
        }}
        className={`relative min-w-0 scroll-mt-[88px] sm:scroll-mt-[100px] transition-all duration-200 ${spanClass} ${heightClass} ${
          isDashboardEditing
            ? 'rounded-[26px] border-2 border-dashed border-ds-accent/45 p-1'
            : ''
        } ${isDragging ? 'opacity-45 scale-[0.985]' : 'opacity-100'} ${
          isDropTarget ? 'ring-2 ring-ds-accent border-ds-accent' : ''
        }`}
      >
        <div className="relative w-full h-full [&>*]:!w-full [&>*]:!h-full">
          {node}

          {/* Edit Mode Interaction Shield (prevents accidental clicks inside widget) */}
          {isDashboardEditing && (
            <div
              aria-hidden="true"
              className="absolute inset-0 z-20 rounded-3xl bg-ds-base/[0.08] cursor-grab active:cursor-grabbing"
            />
          )}

          {/* Translucent Drop Preview Overlay */}
          {isDropTarget && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-25 rounded-3xl bg-ds-accent/18 border-2 border-dashed border-ds-accent flex items-center justify-center backdrop-blur-[2px]"
            >
              <span className="px-3 py-1.5 rounded-full ds-modal-shell border border-ds-accent/40 text-xs font-semibold ds-accent-text shadow-md">
                여기에 배치
              </span>
            </div>
          )}

          {/* Edit Mode Top Control Bar (Drag Handle + Keyboard/Button Move + Size Selector) */}
          {isDashboardEditing && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute top-2.5 inset-x-2.5 z-30 flex flex-wrap items-center justify-between gap-1.5 px-2.5 py-1.5 rounded-2xl ds-modal-shell border border-ds-border shadow-lg"
            >
              <div className="flex items-center gap-1.5 min-w-0">
                <button
                  type="button"
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                      e.preventDefault();
                      onMoveDashboardWidget?.(anchorId, -1);
                    } else if (
                      e.key === 'ArrowRight' ||
                      e.key === 'ArrowDown'
                    ) {
                      e.preventDefault();
                      onMoveDashboardWidget?.(anchorId, 1);
                    }
                  }}
                  aria-label={`${meta?.labelKo ?? anchorId} 드래그 핸들 (방향키로 순서 이동)`}
                  title="드래그 또는 방향키로 순서 이동"
                  className="w-6 h-6 rounded-lg bg-ds-ink/[0.08] hover:bg-ds-ink/[0.16] flex items-center justify-center text-ds-ink/80 cursor-grab active:cursor-grabbing shrink-0"
                >
                  <GripVertical className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11.5px] font-semibold text-ds-ink truncate">
                  {meta?.labelKo ?? anchorId}
                </span>

                {/* Accessible Move Left / Right Buttons */}
                <div className="inline-flex items-center gap-0.5 ml-0.5 shrink-0">
                  <button
                    type="button"
                    disabled={widgetIdx <= 0}
                    onClick={() => onMoveDashboardWidget?.(anchorId, -1)}
                    aria-label={`${meta?.labelKo ?? anchorId} 앞으로 이동`}
                    title="앞으로 이동"
                    className="w-5 h-5 rounded-md bg-ds-ink/[0.07] hover:bg-ds-ink/[0.16] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-ds-ink cursor-pointer"
                  >
                    <ChevronLeft className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    disabled={widgetIdx >= orderedWidgetIds.length - 1}
                    onClick={() => onMoveDashboardWidget?.(anchorId, 1)}
                    aria-label={`${meta?.labelKo ?? anchorId} 뒤로 이동`}
                    title="뒤로 이동"
                    className="w-5 h-5 rounded-md bg-ds-ink/[0.07] hover:bg-ds-ink/[0.16] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center text-ds-ink cursor-pointer"
                  >
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              </div>

              {/* Size Selector (S / M / L / XL) + Hide Widget (X) */}
              <div className="inline-flex items-center gap-1.5 shrink-0">
                <div
                  role="group"
                  aria-label={`${meta?.labelKo ?? anchorId} 크기 선택`}
                  className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-ds-ink/[0.07] border border-ds-ink/10 shrink-0"
                >
                  {ALL_SIZES.map((sz) => {
                    const allowed = allowedSizes.includes(sz);
                    const active = resolvedSize === sz;
                    return (
                      <button
                        key={sz}
                        type="button"
                        disabled={!allowed}
                        aria-pressed={active}
                        title={
                          allowed
                            ? `${sz} (${DASHBOARD_SIZE_META[sz].colsLabel})`
                            : '콘텐츠 잘림 방지를 위해 이 크기는 지원하지 않습니다.'
                        }
                        onClick={() => onResizeDashboardWidget?.(anchorId, sz)}
                        className={`min-w-[24px] h-5 px-1.5 rounded-md text-[10px] font-bold transition-all ${
                          active
                            ? 'ds-btn-accent shadow-sm'
                            : allowed
                              ? 'text-ds-ink/70 hover:text-ds-ink hover:bg-ds-ink/12 cursor-pointer'
                              : 'text-ds-ink/25 cursor-not-allowed line-through'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>

                {onHideDashboardWidget && (
                  <button
                    type="button"
                    disabled={orderedWidgetIds.length <= 1}
                    onClick={() => onHideDashboardWidget(anchorId)}
                    aria-label={`${meta?.labelKo ?? anchorId} 위젯 숨기기`}
                    title={
                      orderedWidgetIds.length <= 1
                        ? '최소 1개 이상의 위젯은 표시되어야 합니다.'
                        : '위젯 숨기기'
                    }
                    className="w-6 h-6 rounded-lg bg-ds-ink/[0.07] hover:bg-status-danger-soft text-ds-ink/65 hover:text-status-danger-text disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };
  const [isDragOverUpload, setIsDragOverUpload] = useState(false);

  const theme =
    ROOM_COLOR_THEMES.find((t) => t.id === state.themeId) ?? ROOM_COLOR_THEMES[0];

  // Only block drag-scroll when pointerdown begins on interactive controls; glass card surface allows smooth horizontal sliding
  const stopDrag = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement | null;
    if (
      target?.closest(
        'button, input, textarea, select, label, a, form, [contenteditable="true"]'
      )
    ) {
      e.stopPropagation();
    }
  };

  const widgetNodes: Record<ScreenAnchorId, React.ReactNode> = {
      /* ==================== 1. SEARCH & DOCUMENT FILTER WIDGET CARD (460px) ==================== */
      search: wrapWidget(
        'search',
        'md:col-span-12 h-[400px]',
        <section className="mr-glass-card w-[460px] h-full shrink-0 rounded-3xl p-5 flex flex-col gap-2.5 text-ds-ink">
        {/* Widget Header: Title + Open Full-Screen Button */}
        <div
          className="flex items-center justify-between gap-2 shrink-0"
          onPointerDown={stopDrag}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Search className="w-4 h-4 ds-accent-icon shrink-0" />
            <h2 className="font-display text-base font-semibold tracking-tight text-ds-ink truncate">
              통합 검색
            </h2>
          </div>

          <button
            type="button"
            onClick={onOpenIntegratedSearch}
            aria-label="통합 검색 전체 화면 열기"
            title="전체 화면으로 열기"
            className="h-7 px-2.5 rounded-full bg-ds-ink/10 hover:bg-ds-solid-bg hover:text-ds-solid-text border border-ds-ink/20 text-[11px] font-semibold flex items-center gap-1.5 text-ds-ink transition-all cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Maximize2 className="w-3 h-3 shrink-0" />
            <span>전체 화면</span>
          </button>
        </div>

        {/* Scope Radios (제목/게시자/내용) + 필터 Button (wraps cleanly on narrow mobile so 필터 never clips) */}
        <div
          className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5"
          onPointerDown={stopDrag}
        >
          <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="검색 범위">
            {SEARCH_SCOPES.map((sc) => {
              const active = searchFilter.scope === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onUpdateSearchFilter({ scope: sc.id })}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-ds-ink/22 border border-ds-ink/45 text-ds-ink'
                      : 'bg-ds-ink/6 border border-ds-ink/12 text-ds-ink/70 hover:text-ds-ink hover:bg-ds-ink/12'
                  }`}
                >
                  <span
                    className={`w-3 h-3 rounded-full border flex items-center justify-center ${
                      active ? 'border-ds-ink' : 'border-ds-ink/45'
                    }`}
                  >
                    {active && <span className="w-1.5 h-1.5 rounded-full bg-ds-solid-bg" />}
                  </span>
                  <span>{sc.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                onUpdateSearchFilter({
                  favoritesOnly: !searchFilter.favoritesOnly,
                  filterOpen: false,
                })
              }
              aria-pressed={searchFilter.favoritesOnly}
              title="즐겨찾기 문서 내에서만 검색"
              className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                searchFilter.favoritesOnly
                  ? 'ds-btn-solid shadow-sm'
                  : 'bg-ds-ink/10 border border-ds-ink/18 text-ds-ink/85 hover:bg-ds-ink/18 hover:text-ds-ink'
              }`}
            >
              <Star
                className={`w-3 h-3 shrink-0 ${
                  searchFilter.favoritesOnly
                    ? 'fill-current'
                    : 'text-status-warning'
                }`}
              />
              <span>즐겨찾기</span>
            </button>

            <button
              type="button"
              onClick={() =>
                onUpdateSearchFilter({ filterOpen: !searchFilter.filterOpen })
              }
              className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                searchFilter.filterOpen
                  ? 'ds-btn-solid shadow-sm'
                  : 'bg-ds-ink/12 border border-ds-ink/20 text-ds-ink hover:bg-ds-ink/20'
              }`}
            >
              <ListFilter className="w-3.5 h-3.5" />
              <span>
                필터
                {searchFilter.selectedDocTypes.length > 0 ||
                searchFilter.startDate ||
                searchFilter.endDate
                  ? ` (${searchFilter.selectedDocTypes.length + (searchFilter.startDate || searchFilter.endDate ? 1 : 0)})`
                  : ''}
              </span>
            </button>
          </div>
        </div>

        {/* Search Input + Action Button */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdateSearchFilter({
              filterOpen: false,
              appliedCount: searchFilter.appliedCount + 1,
            });
          }}
          onPointerDown={stopDrag}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1 flex items-center">
            <Search className="w-3.5 h-3.5 text-ds-ink/55 absolute left-3 pointer-events-none" />
            <input
              id={`widget-search-${wallKey}`}
              type="text"
              value={searchFilter.query}
              onChange={(e) => onUpdateSearchFilter({ query: e.target.value })}
              placeholder={
                searchFilter.scope === 'title'
                  ? '제목으로 자료 검색...'
                  : searchFilter.scope === 'author'
                    ? '게시자 이름으로 검색...'
                    : '본문 내용으로 검색...'
              }
              aria-label="자료 검색어 입력"
              className="w-full rounded-md bg-ds-ink/10 border border-ds-ink/20 pl-8.5 pr-3 py-2 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-ink/55 transition-colors"
            />
          </div>
          <button
            type="submit"
            className="ds-btn-solid px-4 py-2 rounded-md active:scale-[0.98] text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            검색
          </button>
        </form>

        {/* Expandable Filter Panel vs Live Permission-Scoped Search Results */}
        {(() => {
          const activePerm =
            PERMISSION_LEVELS.find((p) => p.level === state.permissionLevel) ??
            PERMISSION_LEVELS[4];

          const applyDatePreset = (preset: Exclude<DatePresetId, null>) => {
            const today = new Date();
            const start = new Date(today);
            if (preset === '7d') start.setDate(today.getDate() - 7);
            else if (preset === '30d') start.setDate(today.getDate() - 30);
            else if (preset === '3m') start.setMonth(today.getMonth() - 3);
            else if (preset === 'year') {
              start.setMonth(0);
              start.setDate(1);
            }
            onUpdateSearchFilter({
              datePreset: preset,
              startDate: formatDateYMD(start),
              endDate: formatDateYMD(today),
            });
          };

          const toggleDocType = (docType: string) => {
            const exists = searchFilter.selectedDocTypes.includes(docType);
            const next = exists
              ? searchFilter.selectedDocTypes.filter((t) => t !== docType)
              : [...searchFilter.selectedDocTypes, docType];
            onUpdateSearchFilter({ selectedDocTypes: next });
          };

          if (searchFilter.filterOpen) {
            return (
              <div
                onPointerDown={stopDrag}
                className="flex flex-col flex-1 min-h-0 gap-2.5 pt-1 border-t border-ds-ink/12"
              >
                {/* Header Caption */}
                <div className="flex items-center justify-between text-[11px] text-ds-ink/75">
                  <span className="truncate">
                    검색 필터 — 등록일·자료 유형으로 좁힙니다
                  </span>
                  <span
                    className="shrink-0 ml-2 font-medium"
                    style={{ color: activePerm.swatch }}
                  >
                    {activePerm.roleLabel} 범위
                  </span>
                </div>

                {/* 등록일 Row */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] font-medium text-ds-ink/75 w-12 shrink-0">
                      등록일
                    </span>
                    <input
                      type="date"
                      value={searchFilter.startDate}
                      onChange={(e) =>
                        onUpdateSearchFilter({
                          startDate: e.target.value,
                          datePreset: null,
                        })
                      }
                      aria-label="등록일 시작"
                      className="flex-1 min-w-0 rounded-lg bg-ds-ink/10 border border-ds-ink/18 px-2 py-1 text-[11px] text-ds-ink tabular-nums focus:outline-none focus:border-ds-ink/50"
                    />
                    <span className="text-ds-ink/45 text-xs">~</span>
                    <input
                      type="date"
                      value={searchFilter.endDate}
                      onChange={(e) =>
                        onUpdateSearchFilter({
                          endDate: e.target.value,
                          datePreset: null,
                        })
                      }
                      aria-label="등록일 종료"
                      className="flex-1 min-w-0 rounded-lg bg-ds-ink/10 border border-ds-ink/18 px-2 py-1 text-[11px] text-ds-ink tabular-nums focus:outline-none focus:border-ds-ink/50"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 pl-14">
                    {DATE_PRESETS.map((dp) => {
                      const active = searchFilter.datePreset === dp.id;
                      return (
                        <button
                          key={dp.id}
                          type="button"
                          onClick={() => applyDatePreset(dp.id)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            active
                              ? 'ds-btn-solid'
                              : 'bg-ds-ink/10 text-ds-ink/75 hover:bg-ds-ink/18 hover:text-ds-ink'
                          }`}
                        >
                          {dp.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 자료 유형 (All 33 Document Types) */}
                <div className="flex items-start gap-2 flex-1 min-h-0">
                  <span className="text-[11px] font-medium text-ds-ink/75 w-12 shrink-0 pt-1">
                    자료 유형
                  </span>
                  <div
                    ref={(el) =>
                      registerScrollArea('search-doc-types', wallKey, el)
                    }
                    onScroll={(e) =>
                      syncScrollArea('search-doc-types', e.currentTarget)
                    }
                    data-scroll-area
                    className="mr-scroll mr-scroll-fade flex-1 h-full overflow-y-auto py-1.5 pr-2 flex flex-wrap content-start gap-1.5"
                  >
                    {DOCUMENT_TYPES.map((docType) => {
                      const selected =
                        searchFilter.selectedDocTypes.includes(docType);
                      return (
                        <button
                          key={docType}
                          type="button"
                          onClick={() => toggleDocType(docType)}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap ${
                            selected
                              ? 'ds-btn-solid shadow-sm'
                              : 'bg-ds-ink/8 border border-ds-ink/12 text-ds-ink/80 hover:bg-ds-ink/16 hover:text-ds-ink'
                          }`}
                        >
                          {docType}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Reset / Apply Footer */}
                <div className="flex items-center justify-between pt-2 border-t border-ds-ink/12">
                  <span className="text-[11px] text-ds-ink/55 tabular-nums truncate">
                    {searchFilter.selectedDocTypes.length > 0
                      ? `자료 유형 ${searchFilter.selectedDocTypes.length}개 선택`
                      : '전체 자료 유형'}
                  </span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={onResetSearchFilter}
                      className="px-3 py-1.5 rounded-md bg-ds-ink/10 hover:bg-ds-ink/18 text-xs font-medium text-ds-ink/85 transition-colors cursor-pointer"
                    >
                      초기화
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSearchFilter({
                          filterOpen: false,
                          appliedCount: searchFilter.appliedCount + 1,
                        })
                      }
                      className="ds-btn-solid px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer"
                    >
                      적용
                    </button>
                  </div>
                </div>
              </div>
            );
          }

          // Filtered Archive Results View (respecting Lv.1~Lv.7 Permission Level + all active filters!)
          const q = searchFilter.query.trim().toLowerCase();
          const filteredDocs = documents.filter((doc) => {
            if (
              viewerContext
                ? !canUserAccessDocument(doc, viewerContext)
                : doc.minPermission > state.permissionLevel
            ) {
              return false;
            }
            if (searchFilter.favoritesOnly && !favoriteDocIds.includes(doc.id)) {
              return false;
            }
            if (
              searchFilter.selectedDocTypes.length > 0 &&
              !getDocumentTypes(doc).some((t) =>
                searchFilter.selectedDocTypes.includes(t)
              )
            ) {
              return false;
            }
            if (searchFilter.startDate && doc.date < searchFilter.startDate) {
              return false;
            }
            if (searchFilter.endDate && doc.date > searchFilter.endDate) {
              return false;
            }
            if (q) {
              if (searchFilter.scope === 'title') {
                return doc.title.toLowerCase().includes(q);
              }
              if (searchFilter.scope === 'author') {
                return doc.author.toLowerCase().includes(q);
              }
              return doc.content.toLowerCase().includes(q);
            }
            return true;
          });

          return (
            <div
              onPointerDown={stopDrag}
              className="flex flex-col flex-1 min-h-0 gap-2 pt-1 border-t border-ds-ink/12"
            >
              <div className="flex items-center justify-between text-[11px] text-ds-ink/65">
                <span className="tabular-nums">
                  {searchFilter.favoritesOnly ? '즐겨찾기 내 ' : ''}검색 결과{' '}
                  {filteredDocs.length}건 · {activePerm.roleLabel} 열람 가능
                </span>
                {(searchFilter.selectedDocTypes.length > 0 ||
                  searchFilter.startDate ||
                  searchFilter.query ||
                  searchFilter.favoritesOnly) && (
                  <button
                    type="button"
                    onClick={onResetSearchFilter}
                    className="text-ds-ink/80 hover:text-ds-ink underline cursor-pointer"
                  >
                    필터 초기화
                  </button>
                )}
              </div>

              <div
                ref={(el) => registerScrollArea('search-results', wallKey, el)}
                onScroll={(e) =>
                  syncScrollArea('search-results', e.currentTarget)
                }
                data-scroll-area
                className="mr-scroll mr-scroll-fade flex-1 overflow-y-auto divide-y divide-ds-ink/10 py-1 pr-2"
              >
                {filteredDocs.length > 0 ? (
                  filteredDocs.map((doc) => {
                    const isFav = favoriteDocIds.includes(doc.id);
                    return (
                      <button
                        key={doc.id}
                        type="button"
                        onClick={() => onSelectDocument(doc)}
                        className="w-full text-left py-2.5 px-2 -mx-1 rounded-xl hover:bg-ds-ink/12 active:scale-[0.99] transition-all flex flex-col gap-0.5 cursor-pointer group"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {isFav && (
                              <Star className="w-3 h-3 text-status-warning fill-status-warning shrink-0" />
                            )}
                            <span className="text-xs font-medium text-ds-ink group-hover:text-ds-accent-text transition-colors truncate">
                              {doc.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <span className="px-1.5 py-0.5 rounded bg-ds-ink/10 text-[9.5px] font-semibold text-ds-ink/80">
                              {doc.fileFormat}
                            </span>
                            <span className="text-[10px] text-ds-ink/60 tabular-nums">
                              {doc.date}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-ds-ink/40 group-hover:text-ds-ink/85 group-hover:translate-x-0.5 transition-all" />
                          </div>
                        </div>
                        <div className="text-[11px] text-ds-ink/55 flex items-center gap-1.5 min-w-0">
                          <span className="shrink-0 whitespace-nowrap">{doc.docType}</span>
                          <span aria-hidden="true" className="shrink-0">·</span>
                          <span className="shrink-0 whitespace-nowrap">{doc.author}</span>
                          <span aria-hidden="true" className="shrink-0">·</span>
                          <span className="min-w-0 flex-1 truncate">{doc.content}</span>
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="py-10 text-center text-xs text-ds-ink/60">
                    조건에 맞는 열람 가능 문서가 없습니다.
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </section>
      ),

      /* ==================== 7. QUICK UPLOAD + DOCUMENT FOLDER VERTICAL STACK (300px) ==================== */
      docs: wrapWidget(
        'docs',
        'md:col-span-6 h-[430px]',
        (() => {
        const accessibleDocs = documents.filter((d) =>
          viewerContext
            ? canUserAccessDocument(d, viewerContext)
            : d.minPermission <= state.permissionLevel
        );
        const favCount = accessibleDocs.filter((d) =>
          favoriteDocIds.includes(d.id)
        ).length;
        const userCount = accessibleDocs.filter(
          (d) => d.isUserUpload || (d.linkedCustomFolderIds?.length ?? 0) > 0
        ).length;
        const allCount = accessibleDocs.length;

        const folderShortcuts: Array<{
          key: DocumentFolderKey;
          label: string;
          count: number;
          accent?: string;
          isFavorite?: boolean;
        }> = [
          {
            key: 'favorites',
            label: '즐겨찾기',
            count: favCount,
            isFavorite: true,
          },
          {
            key: 'user',
            label: '사용자 폴더',
            count: userCount,
            accent: theme.accentSlider,
          },
          {
            key: 'all',
            label: '전체 문서',
            count: allCount,
          },
        ];

        return (
          <div className="w-[300px] h-full shrink-0 flex flex-col gap-5">
            {/* TOP CARD: 문서 폴더 (Spatial: Unified Folder Tab & Peeking Sheets / Dashboard: Clean Flat Card Header) */}
            <section
              onPointerDown={stopDrag}
              className={`group/docfolder relative shrink-0 flex flex-col text-ds-ink ${
                isDashboard ? 'min-h-[218px]' : 'h-[218px]'
              }`}
            >
              {/* UPWARD-PROTRUDING FOLDER TAB & PEEKING DOCUMENT SHEETS (Spatial Mode only — zero overlap in Dashboard grid) */}
              {!isDashboard && (
                <div className="pointer-events-none absolute inset-x-0 bottom-full h-[36px] z-10 overflow-hidden">
                  {/* Unified Single-SVG Die-Cut Folder Ear / Index Tab (zero overlap seam) */}
                  <button
                    type="button"
                    onClick={() => onOpenFolder('all')}
                    title="문서 폴더 전체 열기"
                    className="pointer-events-auto absolute left-0 bottom-0 w-[132px] h-[30px] pl-4 pr-7 flex items-center gap-2 cursor-pointer transition-all hover:brightness-110 z-20"
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 132 30"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                      fill="none"
                    >
                      <path
                        d="M0.5 30 L0.5 16 A15.5 15.5 0 0 1 16 0.5 L104 0.5 C113 0.5, 118 29.5, 132 29.5 L132 30 Z"
                        fill="var(--ds-surface-deep)"
                      />
                      <path
                        d="M16 1.5 L103 1.5"
                        stroke="var(--cmp-glass-card-inset-top)"
                        strokeWidth="1"
                      />
                      <path
                        d="M0.5 30 L0.5 16 A15.5 15.5 0 0 1 16 0.5 L104 0.5 C113 0.5, 118 29.5, 132 29.5"
                        stroke="var(--cmp-glass-card-border)"
                        strokeWidth="1"
                      />
                    </svg>
                    <Folder
                      className="relative z-10 w-3.5 h-3.5 shrink-0"
                      style={{
                        color: theme.accentSlider,
                        fill: `${theme.accentSlider}38`,
                      }}
                    />
                    <h2 className="relative z-10 font-display text-[13px] font-semibold tracking-tight text-ds-ink whitespace-nowrap">
                      문서 폴더
                    </h2>
                  </button>

                  {/* Subtle Back Paper Sheet peeking cleanly on the right */}
                  <div
                    aria-hidden="true"
                    className="absolute right-[54px] -bottom-[6px] w-[92px] h-[24px] rounded-t-md bg-paper-soft/75 border border-slate-900/16 shadow-sm -rotate-[2deg] transition-transform duration-200 ease-out group-hover/docfolder:-translate-y-1.5 group-hover/docfolder:-rotate-[3deg] px-2 pt-1.5 flex flex-col gap-1"
                  >
                    <span className="block w-8 h-[2px] rounded-full bg-slate-400/45" />
                    <span className="block w-12 h-[2px] rounded-full bg-slate-300/60" />
                  </div>

                  {/* Primary Dog-Eared Document Sheet peeking cleanly on the right */}
                  <div
                    aria-hidden="true"
                    className="absolute right-[18px] -bottom-[6px] w-[114px] h-[28px] rounded-tl-md bg-paper-soft border border-slate-900/20 shadow-[0_-2px_8px_rgba(15,23,42,0.16)] rotate-[1.2deg] transition-transform duration-200 ease-out group-hover/docfolder:-translate-y-2 group-hover/docfolder:rotate-[0.3deg] px-2.5 pt-1.5 flex flex-col gap-1"
                    style={{
                      clipPath:
                        'polygon(0 0, calc(100% - 9px) 0, 100% 9px, 100% 100%, 0 100%)',
                    }}
                  >
                    {/* Real folded dog-ear flap over transparent clipped corner */}
                    <span className="absolute top-0 right-0 w-[9px] h-[9px] bg-slate-200/95 border-b border-l border-slate-400/55 rounded-bl-[2px]" />
                    <span
                      className="block w-7 h-[2px] rounded-full"
                      style={{ backgroundColor: theme.accentSlider }}
                    />
                    <span className="block w-14 h-[2px] rounded-full bg-slate-400/50" />
                    <span className="block w-10 h-[2px] rounded-full bg-slate-300/65" />
                  </div>
                </div>
              )}

              {/* FRONT FOLDER BODY (Balanced top/bottom breathing room) */}
              <div
                className={`mr-glass-card relative z-20 flex-1 min-h-0 px-5 pt-4 pb-5 flex flex-col justify-between gap-3 ${
                  isDashboard
                    ? 'rounded-3xl'
                    : 'rounded-b-3xl rounded-tr-3xl rounded-tl-[4px]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                  {isDashboard ? (
                    <button
                      type="button"
                      onClick={() => onOpenFolder('all')}
                      title="문서 폴더 전체 열기"
                      className="flex items-center gap-2 min-w-0 cursor-pointer group/title"
                    >
                      <Folder
                        className="w-4 h-4 shrink-0"
                        style={{
                          color: theme.accentSlider,
                          fill: `${theme.accentSlider}38`,
                        }}
                      />
                      <h2 className="font-display text-[15px] font-semibold tracking-tight text-ds-ink whitespace-nowrap group-hover/title:opacity-85 transition-opacity">
                        문서 폴더
                      </h2>
                      <span className="text-[11px] font-medium text-ds-ink/55 tabular-nums whitespace-nowrap">
                        열람 가능 {allCount}건
                      </span>
                    </button>
                  ) : (
                    <span className="text-[11px] font-medium text-ds-ink/60 tabular-nums truncate min-w-0">
                      열람 가능 {allCount}건
                    </span>
                  )}
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={onOpenRecentDocs}
                      aria-label="최근 등록 문서 열기"
                      title="최근 등록 문서 보기"
                      className="h-[26px] px-2 rounded-full bg-ds-ink/10 hover:bg-ds-solid-bg hover:text-ds-solid-text border border-ds-ink/20 text-[10.5px] font-semibold flex items-center gap-1 text-ds-ink transition-all cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Clock className="w-3 h-3 shrink-0" />
                      <span>최근 등록 문서</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenFolder('all')}
                      aria-label="문서 폴더 전체 화면 열기"
                      title="전체 화면으로 열기"
                      className="h-[26px] px-2 rounded-full bg-ds-ink/10 hover:bg-ds-solid-bg hover:text-ds-solid-text border border-ds-ink/20 text-[10.5px] font-semibold flex items-center gap-1 text-ds-ink transition-all cursor-pointer shrink-0 whitespace-nowrap"
                    >
                      <Maximize2 className="w-3 h-3 shrink-0" />
                      <span>전체 화면</span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  {folderShortcuts.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => onOpenFolder(item.key)}
                      className="w-full rounded-xl bg-ds-ink/[0.04] hover:bg-ds-ink/[0.1] border border-ds-border-subtle hover:border-ds-border px-2.5 py-2 flex items-center justify-between gap-2 transition-all duration-200 cursor-pointer group"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`w-5.5 h-5.5 rounded-lg border flex items-center justify-center shrink-0 transition-colors duration-300 ${
                            item.isFavorite
                              ? 'bg-status-warning/18 border-status-warning/50 text-status-warning'
                              : item.accent
                                ? ''
                                : 'bg-ds-ink/10 border-ds-ink/22 text-ds-ink/80'
                          }`}
                          style={
                            !item.isFavorite && item.accent
                              ? {
                                  backgroundColor: `${item.accent}1f`,
                                  borderColor: `${item.accent}48`,
                                  color: item.accent,
                                }
                              : undefined
                          }
                        >
                          {item.isFavorite ? (
                            <Star className="w-3 h-3 fill-status-warning" />
                          ) : item.key === 'all' ? (
                            <FileText className="w-3 h-3" />
                          ) : (
                            <Folder
                              className={`w-3 h-3 ${
                                item.accent ? '' : 'fill-ds-ink/20'
                              }`}
                              style={
                                item.accent
                                  ? { fill: `${item.accent}40` }
                                  : undefined
                              }
                            />
                          )}
                        </span>
                        <span className="text-xs font-medium text-ds-ink/90 group-hover:text-ds-ink truncate">
                          {item.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-[11px] text-ds-ink/55 tabular-nums">
                          {item.count}
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 text-ds-ink/40 group-hover:text-ds-ink/85 group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* BOTTOM CARD: 빠른 업로드 */}
            <section
              onPointerDown={stopDrag}
              className="mr-glass-card flex-1 rounded-3xl px-5 py-4 flex flex-col justify-between gap-2.5 text-ds-ink min-h-0"
            >
              <div className="flex items-center justify-between gap-2 shrink-0">
                <h2 className="font-display text-base font-semibold tracking-tight text-ds-ink">
                  빠른 업로드
                </h2>
                {recentUploadName ? (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-medium truncate max-w-[130px] transition-colors duration-300"
                    style={{ color: theme.accentSlider }}
                  >
                    <Check className="w-3 h-3 shrink-0" />
                    <span className="truncate">{recentUploadName}</span>
                  </span>
                ) : (
                  <span className="text-[11px] font-medium text-ds-ink/55 tabular-nums">
                    내 문서 {userCount}건
                  </span>
                )}
              </div>

              <label
                htmlFor={`quick-upload-${wallKey}`}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  if (!isDragOverUpload) setIsDragOverUpload(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragOverUpload(false);
                }}
                onDrop={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragOverUpload(false);
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    onUploadFiles(e.dataTransfer.files);
                  }
                }}
                className={`flex-1 min-h-0 rounded-xl border border-dashed flex flex-col items-center justify-center gap-1.5 px-3 text-center transition-all duration-200 cursor-pointer group ${
                  isDragOverUpload
                    ? 'border-ds-border-accent bg-ds-accent/12 scale-[0.99]'
                    : 'border-ds-border-subtle bg-ds-ink/[0.025] hover:bg-ds-ink/[0.06] hover:border-ds-border'
                }`}
              >
                <input
                  id={`quick-upload-${wallKey}`}
                  type="file"
                  multiple
                  accept=".hwp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.pdf,.html,.htm,.png,.jpg,.jpeg,.webp,.txt"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      onUploadFiles(e.target.files);
                      e.target.value = '';
                    }
                  }}
                />
                <span className="w-8 h-8 rounded-full bg-ds-ink/[0.08] group-hover:bg-ds-ink/15 border border-ds-border-subtle group-hover:border-ds-border flex items-center justify-center text-ds-ink/85 group-hover:text-ds-ink transition-all duration-200 group-hover:scale-105">
                  <Upload className="w-3.5 h-3.5" />
                </span>
                <span className="text-[11.5px] font-medium text-ds-ink/95 leading-snug">
                  파일을 끌어다 놓거나 클릭하세요
                </span>
                <span className="text-[9.5px] text-ds-ink/50 leading-tight">
                  한글 · 워드 · 엑셀 · PPT · PDF · HTML · 이미지
                </span>
              </label>
            </section>
          </div>
        );
      })()
      ),

      /* ==================== 8. BULLETIN BOARD WIDGET CARD (460px) ==================== */
      board: wrapWidget(
        'board',
        'md:col-span-6 h-[430px]',
        (() => {
        const currentNotice =
          BOARD_NOTICE_SLIDES[
            boardState.noticeIndex % BOARD_NOTICE_SLIDES.length
          ] ?? BOARD_NOTICE_SLIDES[0];

        const bookmarkedCount = boardState.posts.filter(
          (p) => p.bookmarked
        ).length;

        const activePost = boardState.selectedPostId
          ? boardState.posts.find((p) => p.id === boardState.selectedPostId) ??
            null
          : null;

        const visiblePosts = boardState.posts
          .filter((p) => {
            if (boardState.bookmarkOnly && !p.bookmarked) return false;
            if (
              boardState.categoryFilter !== '전체' &&
              p.category !== boardState.categoryFilter
            ) {
              return false;
            }
            return matchesBoardPostQuery(p, boardState.query, false);
          })
          .sort((a, b) => {
            if (a.pinned && !b.pinned) return -1;
            if (!a.pinned && b.pinned) return 1;
            if (boardState.sortBy === 'views') return b.views - a.views;
            return 0;
          });

        const BOARD_WIDGET_PAGE_SIZE = 5;
        const totalBoardPages = Math.max(
          1,
          Math.ceil(visiblePosts.length / BOARD_WIDGET_PAGE_SIZE)
        );
        const safeBoardPage = Math.min(
          Math.max(1, boardState.currentPage || 1),
          totalBoardPages
        );
        const pagedPosts = visiblePosts.slice(
          (safeBoardPage - 1) * BOARD_WIDGET_PAGE_SIZE,
          safeBoardPage * BOARD_WIDGET_PAGE_SIZE
        );

        const cycleNotice = (dir: -1 | 1) => {
          const next =
            (boardState.noticeIndex + dir + BOARD_NOTICE_SLIDES.length) %
            BOARD_NOTICE_SLIDES.length;
          onUpdateBoard({ noticeIndex: next });
        };

        return (
          <section
            onPointerDown={stopDrag}
            className="mr-glass-card w-[460px] h-full shrink-0 rounded-3xl p-5 flex flex-col gap-2.5 text-ds-ink"
          >
            {/* Header Row */}
            <div className="flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                {(activePost || boardState.isComposing) && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBoard({
                        selectedPostId: null,
                        isComposing: false,
                      })
                    }
                    aria-label="목록으로 돌아가기"
                    className="w-7 h-7 rounded-full bg-ds-ink/10 hover:bg-ds-ink/20 border border-ds-ink/15 flex items-center justify-center text-ds-ink/85 transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                )}
                <h2 className="font-display text-base font-semibold tracking-tight text-ds-ink truncate">
                  {boardState.isComposing
                    ? '새 글 작성'
                    : activePost
                      ? '게시글 상세'
                      : '게시판'}
                </h2>
              </div>

              {!boardState.isComposing && !activePost && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={onOpenBoardExplorer}
                    aria-label="게시판 전체 화면 열기"
                    title="전체 화면으로 열기"
                    className="h-7 px-2.5 rounded-full bg-ds-ink/10 hover:bg-ds-solid-bg hover:text-ds-solid-text border border-ds-ink/20 text-[11px] font-semibold flex items-center gap-1.5 text-ds-ink transition-all cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    <Maximize2 className="w-3 h-3 shrink-0" />
                    <span>전체 화면</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBoard({
                        isComposing: true,
                        selectedPostId: null,
                      })
                    }
                    className="ds-btn-solid h-7 px-2.5 rounded-full active:scale-[0.98] text-[11px] font-semibold flex items-center gap-1 transition-all cursor-pointer shadow-sm whitespace-nowrap shrink-0"
                  >
                    <PenLine className="w-3 h-3" />
                    <span>새 글 작성</span>
                  </button>
                </div>
              )}

              {activePost && (
                <button
                  type="button"
                  onClick={() => onToggleBoardBookmark(activePost.id)}
                  aria-label="게시글 저장"
                  className="px-2.5 py-1 rounded-full bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/16 text-[11px] font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  style={
                    activePost.bookmarked
                      ? {
                          borderColor: `${theme.accentSlider}70`,
                          color: theme.accentSlider,
                          backgroundColor: `${theme.accentSlider}1c`,
                        }
                      : undefined
                  }
                >
                  <Bookmark
                    className="w-3 h-3"
                    style={
                      activePost.bookmarked
                        ? { fill: theme.accentSlider }
                        : undefined
                    }
                  />
                  <span>{activePost.bookmarked ? '저장됨' : '저장'}</span>
                </button>
              )}
            </div>

            {/* MODE A: Inline Compose Form */}
            {boardState.isComposing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const title = boardState.draftTitle.trim();
                  if (!title) return;
                  const allowAnon = canBoardCategoryBeAnonymous(
                    boardState.draftCategory
                  );
                  const isAnon = allowAnon && Boolean(boardState.draftAnonymous);
                  const content =
                    boardState.draftContent.trim() ||
                    '상세 내용이 등록되었습니다.';
                  if (boardState.editingPostId) {
                    onUpdateBoardPost(
                      boardState.editingPostId,
                      boardState.draftCategory,
                      title,
                      content,
                      isAnon
                    );
                  } else {
                    onAddBoardPost(
                      boardState.draftCategory,
                      title,
                      content,
                      isAnon
                    );
                  }
                }}
                className="flex flex-col flex-1 min-h-0 gap-2.5 pt-1"
              >
                <div className="flex items-center gap-1.5">
                  {BOARD_CATEGORIES.map((cat) => {
                    const selected = boardState.draftCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          onUpdateBoard({
                            draftCategory: cat,
                            ...(canBoardCategoryBeAnonymous(cat)
                              ? {}
                              : { draftAnonymous: false }),
                          })
                        }
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'ds-btn-solid'
                            : 'bg-ds-ink/8 text-ds-ink/70 hover:bg-ds-ink/16 hover:text-ds-ink'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                <input
                  id={`board-draft-title-${wallKey}`}
                  type="text"
                  value={boardState.draftTitle}
                  onChange={(e) =>
                    onUpdateBoard({ draftTitle: e.target.value })
                  }
                  placeholder="게시글 제목을 입력하세요"
                  aria-label="게시글 제목"
                  className="w-full rounded-md bg-ds-ink/10 border border-ds-ink/18 px-3 py-2 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-ink/55"
                />

                <textarea
                  id={`board-draft-content-${wallKey}`}
                  value={boardState.draftContent}
                  onChange={(e) =>
                    onUpdateBoard({ draftContent: e.target.value })
                  }
                  placeholder="공유할 내용을 간단히 작성해 주세요..."
                  aria-label="게시글 내용"
                  className="flex-1 min-h-0 resize-none rounded-md bg-ds-ink/10 border border-ds-ink/18 px-3 py-2.5 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-ink/55 mr-scroll"
                />

                <div className="flex flex-col gap-1.5 pt-1">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      className={`inline-flex items-center gap-1.5 text-[11.5px] font-medium select-none ${
                        canBoardCategoryBeAnonymous(boardState.draftCategory)
                          ? 'text-ds-ink/85 cursor-pointer'
                          : 'text-ds-ink/40 cursor-not-allowed'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={
                          canBoardCategoryBeAnonymous(
                            boardState.draftCategory
                          ) && Boolean(boardState.draftAnonymous)
                        }
                        disabled={
                          !canBoardCategoryBeAnonymous(boardState.draftCategory)
                        }
                        onChange={(e) =>
                          onUpdateBoard({ draftAnonymous: e.target.checked })
                        }
                        className="w-3.5 h-3.5 accent-[var(--fd-accent)] cursor-pointer disabled:cursor-not-allowed"
                      />
                      <span>익명으로 작성</span>
                    </label>

                    <div className="flex items-center justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateBoard({
                            isComposing: false,
                            editingPostId: null,
                            draftTitle: '',
                            draftContent: '',
                            draftAnonymous: false,
                          })
                        }
                        className="px-3.5 py-1.5 rounded-full bg-ds-ink/10 hover:bg-ds-ink/18 text-xs font-medium text-ds-ink/80 transition-colors cursor-pointer"
                      >
                        취소
                      </button>
                      <button
                        type="submit"
                        disabled={!boardState.draftTitle.trim()}
                        className="ds-btn-solid px-4 py-1.5 rounded-full disabled:opacity-40 text-xs font-semibold transition-all cursor-pointer"
                      >
                        {boardState.editingPostId ? '수정 저장' : '등록하기'}
                      </button>
                    </div>
                  </div>
                  {!canBoardCategoryBeAnonymous(boardState.draftCategory) ? (
                    <p className="text-[10.5px] text-ds-ink/45">
                      공지사항은 익명으로 작성할 수 없습니다.
                    </p>
                  ) : boardState.draftAnonymous ? (
                    <p className="text-[10.5px] text-ds-ink/60">
                      작성자 정보가 다른 사용자에게 표시되지 않습니다.
                    </p>
                  ) : null}
                </div>
              </form>
            ) : activePost ? (
              /* MODE B: In-Card Post Reader & Quick Comment */
              <div className="flex flex-col flex-1 min-h-0 gap-2.5 pt-1 border-t border-ds-ink/12">
                <div
                  ref={(el) => registerScrollArea('board-detail', wallKey, el)}
                  onScroll={(e) =>
                    syncScrollArea('board-detail', e.currentTarget)
                  }
                  data-scroll-area
                  className="flex-1 min-h-0 overflow-y-auto mr-scroll pr-1.5 flex flex-col gap-3"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`px-2 py-0.5 rounded-xs text-[10px] font-semibold border ${
                          activePost.category === '공지'
                            ? 'ds-accent-badge'
                            : 'bg-ds-ink/10 border-ds-ink/18 text-ds-ink/82'
                        }`}
                      >
                        {activePost.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-ds-ink/60">
                        {activePost.isAnonymous && (
                          <span
                            aria-hidden="true"
                            className="w-4 h-4 rounded-full bg-ds-ink/12 border border-ds-ink/16 inline-flex items-center justify-center text-ds-ink/65 shrink-0"
                          >
                            <User className="w-2.5 h-2.5" />
                          </span>
                        )}
                        <span>{getBoardPostDisplayAuthor(activePost)}</span>
                        <span>·</span>
                        <span>{activePost.date}</span>
                      </span>
                      <div className="ml-auto flex items-center gap-1.5">
                        {(activePost.authorId ===
                          (viewerContext?.userId ?? 'current-user') ||
                          (!activePost.authorId &&
                            activePost.author === '나')) && (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onUpdateBoard({
                                  isComposing: true,
                                  editingPostId: activePost.id,
                                  draftCategory: activePost.category,
                                  draftTitle: activePost.title,
                                  draftContent: activePost.content,
                                  draftAnonymous: Boolean(
                                    activePost.isAnonymous
                                  ),
                                })
                              }
                              title="게시글 수정"
                              className="p-1 rounded-md bg-ds-ink/8 hover:bg-ds-ink/16 text-ds-ink/75 hover:text-ds-ink cursor-pointer transition-colors"
                            >
                              <Pencil className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                if (
                                  window.confirm(
                                    '이 게시글을 삭제하시겠습니까?'
                                  )
                                ) {
                                  onDeleteBoardPost(activePost.id);
                                }
                              }}
                              title="게시글 삭제"
                              className="p-1 rounded-md ds-badge-danger hover:opacity-90 cursor-pointer transition-opacity"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </>
                        )}
                        <span className="inline-flex items-center gap-1 text-[11px] text-ds-ink/50 tabular-nums">
                          <Eye className="w-3 h-3" />
                          {activePost.views}
                        </span>
                      </div>
                    </div>
                    <h3 className="font-display text-sm font-semibold text-ds-ink leading-snug">
                      {activePost.title}
                    </h3>
                  </div>

                  <p className="text-xs text-ds-ink/82 leading-relaxed rounded-lg bg-ds-ink/[0.05] border border-ds-ink/10 p-3">
                    {activePost.content}
                  </p>

                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-medium text-ds-ink/55">
                      댓글 {activePost.comments.length}
                    </span>
                    {activePost.comments.length > 0 ? (
                      activePost.comments.map((cm) => (
                        <div
                          key={cm.id}
                          className="rounded-md bg-ds-ink/[0.06] border border-ds-ink/10 px-3 py-2 flex flex-col gap-0.5"
                        >
                          <div className="flex items-center justify-between text-[10.5px]">
                            <span className="font-medium text-ds-ink/90">
                              {cm.author}
                            </span>
                            <span className="text-ds-ink/45 tabular-nums">
                              {cm.date}
                            </span>
                          </div>
                          <p className="text-[11.5px] text-ds-ink/75 leading-snug">
                            {cm.text}
                          </p>
                        </div>
                      ))
                    ) : (
                      <div className="text-[11px] text-ds-ink/45 py-2">
                        아직 등록된 댓글이 없습니다.
                      </div>
                    )}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = boardState.draftComment.trim();
                    if (!text) return;
                    onAddBoardComment(activePost.id, text);
                  }}
                  className="flex items-center gap-1.5 pt-2 border-t border-ds-ink/12 shrink-0"
                >
                  <input
                    id={`board-comment-${wallKey}`}
                    type="text"
                    value={boardState.draftComment}
                    onChange={(e) =>
                      onUpdateBoard({ draftComment: e.target.value })
                    }
                    placeholder="댓글을 입력하세요..."
                    aria-label="댓글 입력"
                    className="flex-1 min-w-0 rounded-md bg-ds-ink/10 border border-ds-ink/18 px-3 py-1.5 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-ink/50"
                  />
                  <button
                    type="submit"
                    disabled={!boardState.draftComment.trim()}
                    aria-label="댓글 등록"
                    className="ds-btn-solid w-8 h-8 rounded-md disabled:opacity-40 flex items-center justify-center transition-all cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            ) : (
              /* MODE C: Clean Simplified Board Feed */
              <>
                {/* Top Row: Notice Banner Carousel + Compact TODAY Summary */}
                <div className="flex items-stretch gap-2.5 h-[84px] shrink-0">
                  {/* Featured Notice Banner */}
                  <div
                    className="relative flex-1 min-w-0 rounded-lg overflow-hidden border border-ds-ink/18 px-3.5 py-2.5 flex flex-col justify-between transition-all duration-500"
                    style={{
                      background: `linear-gradient(135deg, ${theme.wallPrimary}cc 0%, ${theme.wallDeep}e6 68%, ${theme.ringAccent}55 100%)`,
                      boxShadow: `inset 0 1px 0 ${alpha(FOUNDATION_COLORS.white, 0.22)}`,
                    }}
                  >
                    {/* Subtle Ambient Horizon Glow */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 pointer-events-none"
                      style={{
                        background: `radial-gradient(circle at 82% 78%, ${theme.accentSlider}4a 0%, transparent 58%)`,
                      }}
                    />

                    <div className="relative flex items-center justify-between gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-ds-ink/18 border border-ds-ink/24 text-[9.5px] font-semibold text-ds-ink/95">
                        {currentNotice.badge}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => cycleNotice(-1)}
                          aria-label="이전 공지"
                          className="w-5 h-5 rounded-full bg-ds-surface-deep hover:bg-ds-surface-deep flex items-center justify-center text-ds-ink/85 transition-colors cursor-pointer"
                        >
                          <ChevronLeft className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => cycleNotice(1)}
                          aria-label="다음 공지"
                          className="w-5 h-5 rounded-full bg-ds-surface-deep hover:bg-ds-surface-deep flex items-center justify-center text-ds-ink/85 transition-colors cursor-pointer"
                        >
                          <ChevronRight className="w-3 h-3" />
                        </button>
                      </div>
                    </div>

                    <div className="relative flex items-end justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display text-[13px] font-semibold text-ds-ink leading-tight truncate">
                          {currentNotice.title}
                        </div>
                        <div className="text-[10px] text-ds-ink/75 truncate mt-0.5 tabular-nums">
                          {currentNotice.subtitle}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 pb-0.5 shrink-0">
                        {BOARD_NOTICE_SLIDES.map((sl, idx) => (
                          <button
                            key={sl.id}
                            type="button"
                            onClick={() => onUpdateBoard({ noticeIndex: idx })}
                            aria-label={`공지 ${idx + 1}`}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              idx === boardState.noticeIndex
                                ? 'bg-ds-accent'
                                : 'bg-ds-ink/30'
                            }`}
                            style={{
                              width:
                                idx === boardState.noticeIndex ? '12px' : '5px',
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* TODAY Mini Summary */}
                  <div className="w-[126px] shrink-0 rounded-lg bg-ds-ink/[0.06] border border-ds-ink/12 px-3 py-2 flex flex-col justify-between">
                    <span
                      className="text-[9.5px] font-semibold tracking-wider uppercase transition-colors duration-300"
                      style={{ color: theme.accentSlider }}
                    >
                      TODAY
                    </span>
                    <div className="flex flex-col gap-1 text-[11px]">
                      <div className="flex items-center justify-between text-ds-ink/75">
                        <span>새 게시글</span>
                        <span className="font-semibold text-ds-ink tabular-nums">
                          {boardState.posts.length}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-ds-ink/75">
                        <span>내 댓글</span>
                        <span className="font-semibold text-ds-ink tabular-nums">
                          {boardState.myCommentCount}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateBoard({
                            bookmarkOnly: !boardState.bookmarkOnly,
                            currentPage: 1,
                          })
                        }
                        className="flex items-center justify-between text-ds-ink/75 hover:text-ds-ink transition-colors cursor-pointer text-left"
                        style={
                          boardState.bookmarkOnly
                            ? { color: theme.accentSlider }
                            : undefined
                        }
                      >
                        <span>저장한 글</span>
                        <span className="font-semibold tabular-nums">
                          {bookmarkedCount}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Compact Search + Sort + Bookmark Filter Row */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <div className="relative flex-1 flex items-center min-w-0">
                    <Search className="w-3.5 h-3.5 text-ds-ink/50 absolute left-2.5 pointer-events-none" />
                    <input
                      id={`board-search-${wallKey}`}
                      type="text"
                      value={boardState.query}
                      onChange={(e) =>
                        onUpdateBoard({
                          query: e.target.value,
                          currentPage: 1,
                        })
                      }
                      placeholder="게시판 글 검색..."
                      aria-label="게시판 글 검색"
                      className="w-full rounded-md bg-ds-ink/10 border border-ds-ink/18 pl-8 pr-2.5 py-1.5 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-ink/50 transition-colors"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBoard({
                        sortBy:
                          boardState.sortBy === 'latest' ? 'views' : 'latest',
                        currentPage: 1,
                      })
                    }
                    className="px-2.5 py-1.5 rounded-md bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/16 text-[11px] font-medium text-ds-ink/85 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {boardState.sortBy === 'latest' ? '최신순' : '조회순'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBoard({
                        bookmarkOnly: !boardState.bookmarkOnly,
                        currentPage: 1,
                      })
                    }
                    aria-pressed={boardState.bookmarkOnly}
                    title="북마크한 글만 보기"
                    className="px-2 py-1.5 rounded-md bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/16 text-[11px] font-medium text-ds-ink/85 flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    style={
                      boardState.bookmarkOnly
                        ? {
                            borderColor: `${theme.accentSlider}75`,
                            color: theme.accentSlider,
                            backgroundColor: `${theme.accentSlider}1e`,
                          }
                        : undefined
                    }
                  >
                    <Bookmark
                      className="w-3 h-3 shrink-0"
                      style={
                        boardState.bookmarkOnly
                          ? { fill: theme.accentSlider }
                          : undefined
                      }
                    />
                    <span>북마크</span>
                    {bookmarkedCount > 0 && (
                      <span className="text-[10px] opacity-80 tabular-nums">
                        {bookmarkedCount}
                      </span>
                    )}
                  </button>
                </div>

                {/* Compact Category Filter Bar */}
                <div className="flex items-center gap-1 shrink-0 overflow-x-auto no-scrollbar">
                  {(['전체', ...BOARD_CATEGORIES] as const).map((cat) => {
                    const active = boardState.categoryFilter === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          onUpdateBoard({
                            categoryFilter: cat,
                            currentPage: 1,
                          })
                        }
                        className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'ds-btn-solid'
                            : 'bg-ds-ink/[0.06] text-ds-ink/65 hover:bg-ds-ink/14 hover:text-ds-ink'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>

                {/* Paginated Post List (5 per page — no endless scroll) */}
                <div
                  ref={(el) => registerScrollArea('board-posts', wallKey, el)}
                  onScroll={(e) =>
                    syncScrollArea('board-posts', e.currentTarget)
                  }
                  data-scroll-area
                  className="mr-scroll flex-1 min-h-0 overflow-y-auto divide-y divide-ds-ink/10 pr-1"
                >
                  {pagedPosts.length > 0 ? (
                    pagedPosts.map((post) => {
                      const isNotice = post.category === '공지';
                      return (
                        <div
                          key={post.id}
                          className="py-1.5 px-1.5 -mx-1 rounded-md hover:bg-ds-ink/10 transition-colors flex items-center justify-between gap-2 group"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenBoardPost(post.id)}
                            className="flex items-center gap-2 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <span
                              className={`px-1.5 py-0.5 rounded-xs text-[9.5px] font-semibold border shrink-0 transition-colors duration-300 ${
                                isNotice
                                  ? 'ds-accent-badge'
                                  : 'bg-ds-ink/10 border-ds-ink/18 text-ds-ink/82'
                              }`}
                            >
                              {post.category}
                            </span>
                            <span className="text-xs font-medium text-ds-ink/92 group-hover:text-ds-ink truncate">
                              {post.title}
                            </span>
                          </button>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="inline-flex items-center gap-1 text-[10.5px] text-ds-ink/50 whitespace-nowrap tabular-nums">
                              {post.isAnonymous && (
                                <span
                                  aria-hidden="true"
                                  className="w-3.5 h-3.5 rounded-full bg-ds-ink/12 border border-ds-ink/16 inline-flex items-center justify-center text-ds-ink/60 shrink-0"
                                >
                                  <User className="w-2 h-2" />
                                </span>
                              )}
                              <span>
                                {getBoardPostDisplayAuthor(post)} · {post.date}
                              </span>
                            </span>
                            <span className="inline-flex items-center justify-end gap-0.5 text-[10.5px] text-ds-ink/45 tabular-nums w-9">
                              <Eye className="w-3 h-3 shrink-0" />
                              {post.views}
                            </span>
                            <button
                              type="button"
                              onClick={() => onToggleBoardBookmark(post.id)}
                              aria-label={`${post.title} 저장`}
                              className="p-1 rounded-lg hover:bg-ds-ink/12 transition-colors cursor-pointer"
                              style={
                                post.bookmarked
                                  ? { color: theme.accentSlider }
                                  : undefined
                              }
                            >
                              <Bookmark
                                className={`w-3.5 h-3.5 transition-colors ${
                                  post.bookmarked
                                    ? ''
                                    : 'text-ds-ink/35 hover:text-ds-ink/75'
                                }`}
                                style={
                                  post.bookmarked
                                    ? { fill: theme.accentSlider }
                                    : undefined
                                }
                              />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-8 text-center text-xs text-ds-ink/55">
                      {boardState.bookmarkOnly
                        ? '북마크한 게시글이 없습니다.'
                        : '검색 결과가 없습니다.'}
                    </div>
                  )}
                </div>

                {/* Compact Pagination Footer */}
                <div className="pt-1.5 border-t border-ds-ink/10 flex items-center justify-between gap-2 shrink-0">
                  <span className="text-[10.5px] text-ds-ink/50 tabular-nums">
                    총 {visiblePosts.length}건 · {safeBoardPage}/{totalBoardPages}p
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safeBoardPage <= 1}
                      onClick={() =>
                        onUpdateBoard({
                          currentPage: Math.max(1, safeBoardPage - 1),
                        })
                      }
                      aria-label="이전 페이지"
                      className="w-6 h-6 rounded-md bg-ds-ink/8 hover:bg-ds-ink/16 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-ds-ink cursor-pointer"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    {buildPaginationRange(safeBoardPage, totalBoardPages).map(
                      (item, idx) =>
                        item === 'ellipsis' ? (
                          <span
                            key={`el-${idx}`}
                            className="px-1 text-[10.5px] text-ds-ink/40"
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={item}
                            type="button"
                            onClick={() => onUpdateBoard({ currentPage: item })}
                            className={`min-w-6 h-6 px-1.5 rounded-md text-[10.5px] font-semibold tabular-nums transition-colors cursor-pointer ${
                              item === safeBoardPage
                                ? 'ds-btn-solid'
                                : 'bg-ds-ink/6 hover:bg-ds-ink/14 text-ds-ink/70'
                            }`}
                          >
                            {item}
                          </button>
                        )
                    )}
                    <button
                      type="button"
                      disabled={safeBoardPage >= totalBoardPages}
                      onClick={() =>
                        onUpdateBoard({
                          currentPage: Math.min(
                            totalBoardPages,
                            safeBoardPage + 1
                          ),
                        })
                      }
                      aria-label="다음 페이지"
                      className="w-6 h-6 rounded-md bg-ds-ink/8 hover:bg-ds-ink/16 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-ds-ink cursor-pointer"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </>
            )}
          </section>
        );
      })()
      ),

      /* ==================== 9. MINIMAL FLOATING SPHERES PARTNER WIDGET (310px) ==================== */
      partners: wrapWidget(
        'partners',
        'md:col-span-6 xl:col-span-4 h-[410px]',
        <MiniPartnerOrbitWidget
          partners={partners}
          favoritePartnerIds={favoritePartnerIds}
          favOnly={partnerWidgetFavOnly}
          onToggleFavOnly={onTogglePartnerWidgetFavOnly}
          theme={theme}
          onOpen={onOpenPartnerGallery}
          stopDrag={stopDrag}
          isPaused={isPaused}
        />
      ),

      /* ==================== 10. RECENT 5 PROJECT CARD SHUFFLE WIDGET (310px) ==================== */
      projects: wrapWidget(
        'projects',
        'md:col-span-6 xl:col-span-4 h-[410px]',
        <MiniProjectShuffleWidget
          projects={projects}
          favoriteProjectIds={favoriteProjectIds}
          favOnly={projectWidgetFavOnly}
          onToggleFavOnly={onToggleProjectWidgetFavOnly}
          theme={theme}
          onOpen={onOpenProjectShuffle}
          stopDrag={stopDrag}
          isPaused={isPaused}
        />
      ),

      /* ==================== 11. SPINNING LUMINOUS ORBS USER WIDGET (310px) ==================== */
      users: wrapWidget(
        'users',
        'md:col-span-12 xl:col-span-4 h-[410px]',
        <MiniUserOrbsWidget
          users={users}
          onOpen={onOpenUserHierarchy}
          stopDrag={stopDrag}
        />
      ),

      /* ==================== 12. DOCUMENT AUTO-GENERATION WIDGET (340px) ==================== */
      docgen: wrapWidget(
        'docgen',
        'md:col-span-6 xl:col-span-5 h-[420px]',
        <MiniDocAutoGenWidget
          slides={slides}
          selectedSlideIds={selectedSlideIds}
          miniTab={docGenMiniTab}
          onChangeMiniTab={onChangeDocGenMiniTab}
          quickQuery={docGenQuickQuery}
          onChangeQuickQuery={onChangeDocGenQuickQuery}
          onOpen={onOpenDocAutoGen}
          stopDrag={stopDrag}
          wallKey={wallKey}
        />
      ),

      /* ==================== 13. REPORT WRITER WIDGET (460px) ==================== */
      reports: wrapWidget(
        'reports',
        'md:col-span-6 xl:col-span-7 h-[420px]',
        <MiniReportWriterWidget
          reports={reports}
          onOpenReportWriter={onOpenReportWriter}
          stopDrag={stopDrag}
        />
      ),
  };

  return (
    <div
      className={
        isDashboard
          ? 'grid grid-cols-1 md:grid-cols-12 grid-flow-dense gap-4 sm:gap-5 w-full max-w-[1440px] mx-auto select-none'
          : 'flex items-stretch gap-5 select-none'
      }
      style={
        isDashboard
          ? undefined
          : { width: `${dynamicRibbonWidth}px`, height: '420px' }
      }
    >
      {orderedWidgetIds.map((id) => widgetNodes[id])}
    </div>
  );
});
