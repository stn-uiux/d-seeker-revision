import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Check, FileText, Search, X } from 'lucide-react';

export interface RadialCategoryItem {
  name: string;
  count: number;
}

export type CategorySelectionMode = 'all' | 'custom' | 'none';

interface RadialCategorySidebarProps {
  categories: RadialCategoryItem[];
  selectionMode: CategorySelectionMode;
  selectedTypes: string[];
  onToggleType: (typeName: string) => void;
  onSelectAll: () => void;
  onSelectNone: () => void;
  focusRequest?: { name: string; seq: number } | null;
  /** Optional footer slot pinned to the bottom of the left sidebar (e.g. 삭제 요청 관리) */
  footerSlot?: React.ReactNode;
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function modIndex(i: number, n: number): number {
  return ((i % n) + n) % n;
}

export const RadialCategorySidebar: React.FC<RadialCategorySidebarProps> = ({
  categories,
  selectionMode,
  selectedTypes,
  onToggleType,
  onSelectAll,
  onSelectNone,
  focusRequest,
  footerSlot,
}) => {
  const N = categories.length;
  const uid = useId().replace(/:/g, '');
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [stageSize, setStageSize] = useState<{ w: number; h: number }>({
    w: 358,
    h: 500,
  });

  // Type quick search
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Continuous physics state for infinite vertical rounded-rail wheel
  const [renderOffset, setRenderOffset] = useState<number>(3);
  const offsetRef = useRef<number>(3);
  const velocityRef = useRef<number>(0);
  const snapTargetRef = useRef<number | null>(3);
  const isDraggingRef = useRef<boolean>(false);
  const dragPointerIdRef = useRef<number | null>(null);
  const dragStartYRef = useRef<number>(0);
  const dragStartOffsetRef = useRef<number>(3);
  const dragTotalMoveRef = useRef<number>(0);
  const lastPointerYRef = useRef<number>(0);
  const lastPointerTimeRef = useRef<number>(0);
  const suppressClickUntilRef = useRef<number>(0);
  const rafRef = useRef<number | null>(null);
  const lastTickRef = useRef<number>(0);

  const selectedSet = useMemo(() => new Set(selectedTypes), [selectedTypes]);

  // Measure sidebar carousel stage responsively
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setStageSize((prev) =>
          Math.abs(prev.w - rect.width) < 1 &&
          Math.abs(prev.h - rect.height) < 1
            ? prev
            : { w: rect.width, h: rect.height }
        );
      }
    };
    update();
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  // Start / wake up the 60fps inertia + elastic spring-snap loop
  const wakePhysicsLoop = useCallback(() => {
    if (rafRef.current !== null) return;
    lastTickRef.current = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(
        0.05,
        Math.max(0.001, (now - lastTickRef.current) / 1000)
      );
      lastTickRef.current = now;

      if (isDraggingRef.current) {
        setRenderOffset(offsetRef.current);
        rafRef.current = window.requestAnimationFrame(tick);
        return;
      }

      if (snapTargetRef.current !== null) {
        // Elastic spring settle toward target slot (쫀득한 스냅)
        const target = snapTargetRef.current;
        const diff = target - offsetRef.current;
        const stiffness = 142;
        const damping = 18.8;
        const accel = diff * stiffness - velocityRef.current * damping;
        velocityRef.current += accel * dt;
        offsetRef.current += velocityRef.current * dt;

        setRenderOffset(offsetRef.current);

        if (
          Math.abs(diff) < 0.0015 &&
          Math.abs(velocityRef.current) < 0.008
        ) {
          offsetRef.current = target;
          velocityRef.current = 0;
          setRenderOffset(target);
          rafRef.current = null;
          return;
        }
      } else {
        // Free-spinning viscous inertia phase (촤라라락 관성 스크롤)
        offsetRef.current += velocityRef.current * dt;
        velocityRef.current *= Math.pow(0.045, dt);
        setRenderOffset(offsetRef.current);

        // Smooth handoff into spring snap once speed eases
        if (Math.abs(velocityRef.current) < 0.9) {
          const projected = offsetRef.current + velocityRef.current * 0.14;
          snapTargetRef.current = Math.round(projected);
        }
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  // Spin via shortest infinite-loop path to a specific type name
  const spinToCategory = useCallback(
    (categoryName: string) => {
      if (N === 0) return;
      const targetIdx = categories.findIndex((c) => c.name === categoryName);
      if (targetIdx < 0) return;

      const currentMod = modIndex(Math.round(offsetRef.current), N);
      let shortest = targetIdx - currentMod;
      if (shortest > N / 2) shortest -= N;
      if (shortest < -N / 2) shortest += N;

      snapTargetRef.current = Math.round(offsetRef.current) + shortest;
      wakePhysicsLoop();
    },
    [N, categories, wakePhysicsLoop]
  );

  // External focus request (e.g. clicking a selected chip in top bar)
  useEffect(() => {
    if (focusRequest?.name) {
      spinToCategory(focusRequest.name);
    }
  }, [focusRequest, spinToCategory]);

  // Native non-passive wheel handler for responsive momentum spinning
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      let delta = e.deltaY;
      if (e.deltaMode === 1) delta *= 32;
      else if (e.deltaMode === 2) delta *= 300;

      const impulse = clamp(delta * 0.036, -6.5, 6.5);
      snapTargetRef.current = null;
      velocityRef.current = clamp(
        velocityRef.current * 0.65 + impulse * 2.35,
        -24,
        24
      );
      wakePhysicsLoop();
    };

    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [wakePhysicsLoop]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    isDraggingRef.current = true;
    dragPointerIdRef.current = e.pointerId;
    dragStartYRef.current = e.clientY;
    dragStartOffsetRef.current = offsetRef.current;
    dragTotalMoveRef.current = 0;
    lastPointerYRef.current = e.clientY;
    lastPointerTimeRef.current = performance.now();
    velocityRef.current = 0;
    snapTargetRef.current = null;
    wakePhysicsLoop();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const now = performance.now();
    const dyFromStart = e.clientY - dragStartYRef.current;
    dragTotalMoveRef.current = Math.max(
      dragTotalMoveRef.current,
      Math.abs(dyFromStart)
    );

    if (
      dragTotalMoveRef.current > 6 &&
      dragPointerIdRef.current !== null &&
      !e.currentTarget.hasPointerCapture(dragPointerIdRef.current)
    ) {
      try {
        e.currentTarget.setPointerCapture(dragPointerIdRef.current);
      } catch {
        // ignore if pointer cannot be captured
      }
    }

    const nextOffset = dragStartOffsetRef.current - dyFromStart / 54;
    const dt = Math.max(0.004, (now - lastPointerTimeRef.current) / 1000);
    const instVel = -(e.clientY - lastPointerYRef.current) / 54 / dt;

    velocityRef.current = clamp(
      velocityRef.current * 0.45 + instVel * 0.55,
      -26,
      26
    );
    offsetRef.current = nextOffset;
    lastPointerYRef.current = e.clientY;
    lastPointerTimeRef.current = now;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (
      dragPointerIdRef.current !== null &&
      e.currentTarget.hasPointerCapture(dragPointerIdRef.current)
    ) {
      try {
        e.currentTarget.releasePointerCapture(dragPointerIdRef.current);
      } catch {
        // ignore
      }
    }
    dragPointerIdRef.current = null;

    if (dragTotalMoveRef.current > 6) {
      suppressClickUntilRef.current = performance.now() + 180;
    }

    if (Math.abs(velocityRef.current) < 1.1) {
      snapTargetRef.current = Math.round(offsetRef.current);
    } else {
      snapTargetRef.current = null;
    }
    wakePhysicsLoop();
  };

  const handleCapsuleClick = (categoryName: string) => {
    if (performance.now() < suppressClickUntilRef.current) return;
    onToggleType(categoryName);
  };

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (N === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      snapTargetRef.current = Math.round(offsetRef.current) + 1;
      wakePhysicsLoop();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      snapTargetRef.current = Math.round(offsetRef.current) - 1;
      wakePhysicsLoop();
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      const idx = modIndex(Math.round(offsetRef.current), N);
      const item = categories[idx];
      if (item) onToggleType(item.name);
    }
  };

  const searchMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return categories
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 7);
  }, [categories, searchQuery]);

  // ==================== ROUNDED-RECTANGLE CONVEYOR RAIL GEOMETRY ====================
  // Straight vertical column through the main viewing window, transitioning C1-smoothly
  // onto circular top-right & bottom-right corners where items gracefully curve away.
  const rimX = clamp(stageSize.w * 0.36, 118, 134);
  const cy = stageSize.h / 2;
  const totalRailH = Math.max(190, stageSize.h - 26);
  const cornerR = clamp(totalRailH * 0.22, 54, 102);
  const halfStraight = Math.max(26, totalRailH / 2 - cornerR);
  const itemPitch = 52;
  const pillWidth = clamp(stageSize.w - rimX - 18, 174, 204);
  const pillHeight = 42;

  // Render generous virtual infinite-loop window [-7..+7] so straight + corner items fill the stage
  const baseSlot = Math.round(renderOffset);
  const visibleSlots: Array<{
    slotIndex: number;
    item: RadialCategoryItem;
    delta: number;
    x: number;
    y: number;
    scale: number;
    opacity: number;
    zIndex: number;
  }> = [];

  if (N > 0) {
    const cornerQuarterArc = (Math.PI / 2) * cornerR;
    const maxVisibleS = halfStraight + cornerQuarterArc + 34;

    for (let k = -7; k <= 7; k++) {
      const slotIndex = baseSlot + k;
      const delta = slotIndex - renderOffset;
      const s = delta * itemPitch;
      const absS = Math.abs(s);
      if (absS > maxVisibleS) continue;

      let arcX = rimX;
      let arcY = cy + s;
      let cornerProgress = 0; // 0 along straight vertical track, 0..1 around circular corner, >1 past corner

      if (absS > halfStraight) {
        const sign = s > 0 ? 1 : -1;
        const arcDist = absS - halfStraight;
        const phi = arcDist / cornerR;
        cornerProgress = phi / (Math.PI / 2);

        if (phi <= Math.PI / 2) {
          arcX = rimX - cornerR + cornerR * Math.cos(phi);
          arcY = cy + sign * (halfStraight + cornerR * Math.sin(phi));
        } else {
          const extra = arcDist - cornerQuarterArc;
          arcX = rimX - cornerR - extra;
          arcY = cy + sign * (halfStraight + cornerR);
        }
      }

      const absDelta = Math.abs(delta);
      // Center focal pop + crisp readability across the entire straight track, gentle shrink on corners
      const centerBoost = Math.exp(-absDelta * absDelta * 0.85);
      const scale =
        cornerProgress <= 0
          ? clamp(0.95 + centerBoost * 0.09, 0.94, 1.04)
          : clamp(0.95 - cornerProgress * 0.16, 0.76, 0.95);

      // Keep opacity high along the straight section and early corner so more items remain readable
      const opacity =
        cornerProgress <= 0
          ? clamp(0.9 + centerBoost * 0.1, 0.9, 1)
          : clamp(0.9 - Math.pow(cornerProgress, 1.45) * 0.88, 0, 0.9);

      if (opacity <= 0.03) continue;

      const item = categories[modIndex(slotIndex, N)];
      visibleSlots.push({
        slotIndex,
        item,
        delta,
        x: arcX - 10,
        y: arcY - pillHeight / 2,
        scale,
        opacity,
        zIndex: Math.round(70 - absDelta * 8),
      });
    }
  }

  const railTopY = cy - halfStraight - cornerR;
  const railHeight = (halfStraight + cornerR) * 2;

  return (
    <aside
      className="hidden md:flex relative md:w-[344px] lg:w-[366px] h-full shrink-0 border-r border-ds-border-subtle flex-col overflow-hidden"
      style={{
        background:
          'linear-gradient(180deg, color-mix(in srgb, var(--ds-bg-base) 52%, var(--ds-surface-deep)) 0%, color-mix(in srgb, var(--ds-bg-base) 74%, var(--ds-surface-deep)) 100%)',
      }}
    >
      {/* Top Type Quick Search */}
      <div className="relative z-40 px-3.5 pt-3 pb-2.5 border-b border-ds-border-subtle shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (searchMatches.length > 0) {
              spinToCategory(searchMatches[0].name);
              setIsSearchOpen(false);
            }
          }}
          className="relative flex items-center"
        >
          <Search className="w-3.5 h-3.5 text-ds-ink/45 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onFocus={() => setIsSearchOpen(true)}
            onBlur={() => window.setTimeout(() => setIsSearchOpen(false), 160)}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setIsSearchOpen(true);
            }}
            placeholder="유형 검색으로 바로 이동..."
            aria-label="유형 빠른 검색"
            className="w-full rounded-xl bg-ds-input border border-ds-border-subtle pl-8.5 pr-8 py-2 text-xs text-ds-ink placeholder:text-ds-ink/42 focus:outline-none focus:border-ds-accent transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setIsSearchOpen(false);
              }}
              aria-label="검색어 지우기"
              className="absolute right-2 p-1 rounded-full text-ds-ink/50 hover:text-ds-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>

        {/* Search Quick-Jump Dropdown */}
        {isSearchOpen && searchQuery.trim().length > 0 && (
          <div className="absolute left-3.5 right-3.5 top-full mt-1.5 z-50 ds-dock rounded-2xl p-1.5 shadow-2xl max-h-[224px] overflow-y-auto mr-scroll flex flex-col gap-0.5">
            {searchMatches.length > 0 ? (
              searchMatches.map((match) => {
                const isSelected =
                  selectionMode === 'custom' && selectedSet.has(match.name);
                return (
                  <div
                    key={match.name}
                    className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-xl hover:bg-ds-ink/[0.08] transition-colors"
                  >
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        spinToCategory(match.name);
                        setSearchQuery('');
                        setIsSearchOpen(false);
                      }}
                      className="flex-1 min-w-0 flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="text-xs font-medium text-ds-ink truncate">
                        {match.name}
                      </span>
                      <span className="text-[10.5px] text-ds-ink/50 tabular-nums shrink-0">
                        {match.count}건
                      </span>
                    </button>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        onToggleType(match.name);
                        spinToCategory(match.name);
                      }}
                      aria-label={`${match.name} 선택 전환`}
                      className={`w-6 h-6 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                        isSelected
                          ? 'ds-btn-accent'
                          : 'bg-ds-ink/10 text-ds-ink/60 hover:bg-ds-ink/20 hover:text-ds-ink'
                      }`}
                    >
                      <Check className="w-3 h-3 stroke-[2.8]" />
                    </button>
                  </div>
                );
              })
            ) : (
              <div className="py-4 text-center text-[11.5px] text-ds-ink/50">
                일치하는 유형이 없습니다
              </div>
            )}
          </div>
        )}
      </div>

      {/* Vertical Rounded-Corner Conveyor Carousel Stage */}
      <div
        ref={stageRef}
        tabIndex={0}
        role="listbox"
        aria-label="문서 유형 목록"
        aria-multiselectable="true"
        onKeyDown={handleStageKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative flex-1 min-h-0 overflow-hidden select-none cursor-grab active:cursor-grabbing focus:outline-none"
        style={{ touchAction: 'none' }}
      >
        {/* Sculpted Rounded-Rectangle Left Rail (Straight center track + circular corner wrap-around) */}
        <svg
          aria-hidden="true"
          width={stageSize.w}
          height={stageSize.h}
          viewBox={`0 0 ${stageSize.w} ${stageSize.h}`}
          className="pointer-events-none absolute inset-0 w-full h-full"
        >
          <defs>
            {/* Subtle satin tonal fill across the left rounded-rectangle body */}
            <linearGradient
              id={`rail-fill-${uid}`}
              x1="0%"
              y1="50%"
              x2="100%"
              y2="50%"
            >
              <stop
                offset="0%"
                stopColor="var(--ds-bg-base)"
                stopOpacity="0.14"
              />
              <stop
                offset="70%"
                stopColor="var(--ds-ink)"
                stopOpacity="0.045"
              />
              <stop
                offset="100%"
                stopColor="var(--ds-ink)"
                stopOpacity="0.11"
              />
            </linearGradient>

            {/* Specular rim stroke — crisp along the straight track & corners, fading softly at far edges */}
            <linearGradient
              id={`rail-rim-${uid}`}
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="var(--ds-ink)" stopOpacity="0.04" />
              <stop offset="16%" stopColor="var(--ds-ink)" stopOpacity="0.18" />
              <stop offset="50%" stopColor="var(--ds-ink)" stopOpacity="0.34" />
              <stop offset="84%" stopColor="var(--ds-ink)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--ds-ink)" stopOpacity="0.04" />
            </linearGradient>

            {/* Quiet outer guide hairline */}
            <linearGradient
              id={`rail-halo-${uid}`}
              x1="0%"
              y1="0%"
              x2="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor="var(--ds-ink)" stopOpacity="0" />
              <stop offset="50%" stopColor="var(--ds-ink)" stopOpacity="0.08" />
              <stop offset="100%" stopColor="var(--ds-ink)" stopOpacity="0" />
            </linearGradient>
          </defs>

          {/* Left sculpted rounded-rectangle rail */}
          <rect
            x={-cornerR}
            y={railTopY}
            width={rimX + cornerR}
            height={railHeight}
            rx={cornerR}
            ry={cornerR}
            fill={`url(#rail-fill-${uid})`}
            stroke={`url(#rail-rim-${uid})`}
            strokeWidth="1.25"
          />

          {/* Subtle parallel outer hairline guide */}
          <rect
            x={-cornerR - 14}
            y={railTopY - 14}
            width={rimX + cornerR + 28}
            height={railHeight + 28}
            rx={cornerR + 14}
            ry={cornerR + 14}
            fill="none"
            stroke={`url(#rail-halo-${uid})`}
            strokeWidth="1"
          />
        </svg>

        {/* Fixed Left Editorial Header + 전체 선택 / 전체 미선택 Controls */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute left-3.5 z-30 flex flex-col items-start pointer-events-auto"
          style={{
            top: `${cy}px`,
            transform: 'translateY(-50%)',
            width: `${Math.max(88, rimX - 24)}px`,
          }}
        >
          <span className="font-display text-[17px] font-semibold tracking-tight text-ds-ink leading-tight">
            유형
          </span>
          <span className="text-[11px] text-ds-ink/50 tabular-nums mt-0.5">
            전체 {categories.length}종
          </span>

          {selectionMode === 'custom' && selectedTypes.length > 0 && (
            <span className="text-[10.5px] font-semibold ds-accent-text tabular-nums mt-1">
              {selectedTypes.length}개 선택
            </span>
          )}

          {/* 전체 선택 / 전체 미선택 Controls */}
          <div className="mt-3 flex flex-col gap-1.5 w-full">
            <button
              type="button"
              onClick={onSelectAll}
              aria-pressed={selectionMode === 'all'}
              className={`w-full px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-left transition-all cursor-pointer whitespace-nowrap flex items-center justify-between gap-1 ${
                selectionMode === 'all'
                  ? 'ds-btn-accent shadow-sm'
                  : 'bg-ds-ink/[0.07] hover:bg-ds-ink/[0.13] text-ds-ink/75 hover:text-ds-ink border border-ds-border-subtle'
              }`}
            >
              <span>전체 선택</span>
              {selectionMode === 'all' && (
                <Check className="w-3 h-3 stroke-[3] shrink-0" />
              )}
            </button>
            <button
              type="button"
              onClick={onSelectNone}
              aria-pressed={selectionMode === 'none'}
              className={`w-full px-2.5 py-1.5 rounded-lg text-[11px] font-medium text-left transition-all cursor-pointer whitespace-nowrap flex items-center justify-between gap-1 ${
                selectionMode === 'none'
                  ? 'ds-btn-solid shadow-sm'
                  : 'bg-ds-ink/[0.05] hover:bg-ds-ink/[0.12] text-ds-ink/65 hover:text-ds-ink border border-ds-border-subtle'
              }`}
            >
              <span>전체 미선택</span>
            </button>
          </div>
        </div>

        {/* Conveyor Capsule Buttons (Straight vertical track in middle, circular corners at top & bottom) */}
        {visibleSlots.map(
          ({ slotIndex, item, delta, x, y, scale, opacity, zIndex }) => {
            const isExplicitlySelected =
              selectionMode === 'custom' && selectedSet.has(item.name);
            const isCenterFocus = Math.abs(delta) < 0.44;
            const key = N >= 15 ? item.name : `${item.name}-${slotIndex}`;

            return (
              <button
                key={key}
                type="button"
                role="option"
                aria-selected={isExplicitlySelected}
                onClick={() => handleCapsuleClick(item.name)}
                className="absolute top-0 left-0 rounded-full flex items-center justify-between gap-2.5 px-3.5 text-left cursor-pointer will-change-transform transition-[border-color,background-color,box-shadow] duration-150"
                style={{
                  width: `${pillWidth}px`,
                  height: `${pillHeight}px`,
                  transform: `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`,
                  transformOrigin: 'left center',
                  opacity,
                  zIndex,
                  background: isExplicitlySelected
                    ? 'linear-gradient(135deg, color-mix(in srgb, var(--ds-accent) 20%, var(--ds-surface-tab-active)) 0%, color-mix(in srgb, var(--ds-accent) 9%, var(--ds-surface-tab-active)) 100%)'
                    : isCenterFocus
                      ? 'var(--ds-surface-tab-active)'
                      : 'color-mix(in srgb, var(--ds-surface-tab-active) 82%, var(--ds-surface-deep))',
                  border: isExplicitlySelected
                    ? '1.5px solid var(--ds-accent)'
                    : isCenterFocus
                      ? '1px solid color-mix(in srgb, var(--ds-ink) 24%, transparent)'
                      : '1px solid color-mix(in srgb, var(--ds-ink) 12%, transparent)',
                  boxShadow: isExplicitlySelected
                    ? '0 10px 24px -6px color-mix(in srgb, var(--ds-accent) 34%, transparent), inset 0 1px 0 color-mix(in srgb, var(--ds-ink) 18%, transparent)'
                    : isCenterFocus
                      ? '0 10px 26px -8px rgba(0, 0, 0, 0.22), inset 0 1px 0 color-mix(in srgb, var(--ds-ink) 16%, transparent)'
                      : '0 4px 12px -6px rgba(0, 0, 0, 0.1)',
                }}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  {isExplicitlySelected ? (
                    <span className="w-5 h-5 rounded-full ds-btn-accent flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                  ) : (
                    <FileText
                      className={`w-4 h-4 shrink-0 ${
                        isCenterFocus ? 'text-ds-ink/82' : 'text-ds-ink/55'
                      }`}
                    />
                  )}
                  <span
                    className={`truncate whitespace-nowrap ${
                      isExplicitlySelected || isCenterFocus
                        ? 'text-[13px] font-semibold text-ds-ink'
                        : 'text-[12.5px] font-medium text-ds-ink/82'
                    }`}
                  >
                    {item.name}
                  </span>
                </span>

                <span
                  className={`text-[11px] tabular-nums whitespace-nowrap shrink-0 ${
                    isExplicitlySelected
                      ? 'font-semibold ds-accent-text'
                      : item.count > 0
                        ? 'text-ds-ink/65'
                        : 'text-ds-ink/40'
                  }`}
                >
                  {item.count}건
                </span>
              </button>
            );
          }
        )}

        {/* Quiet Interaction Hint at Bottom */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-2 left-4 right-4 z-30 flex items-center justify-between text-[10px] text-ds-ink/38"
        >
          <span>휠 · 드래그 회전</span>
          <span>클릭 복수 선택</span>
        </div>
      </div>

      {footerSlot && (
        <div className="shrink-0 px-3 py-2.5 border-t border-ds-border-subtle bg-ds-ink/[0.025]">
          {footerSlot}
        </div>
      )}
    </aside>
  );
};
