import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderPlus,
  Layers,
  Plus,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { SlideItem } from '../data/slides';
import { SlideThumbnailSvg } from './SlideThumbnailSvg';
import { DSDropdown } from './ui/DesignSystem';

export interface FavoriteFolder {
  id: string;
  name: string;
}

export const UNCATEGORIZED_FOLDER_ID = 'uncategorized';

interface FavoritesSheetDockProps {
  slides: SlideItem[];
  folders: FavoriteFolder[];
  favoriteMap: Record<string, string>; // slideId -> folderId
  openFolderId: string | null;
  onChangeOpenFolderId: (folderId: string | null) => void;
  onCreateFolder: (name: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onRemoveFavorite: (slideId: string) => void;
  onMoveFavoriteToFolder: (slideId: string, targetFolderId: string) => void;
  selectedSlideIds: string[];
  onToggleSlideSelection: (slideId: string) => void;
  onSelectFolderSlides: (slideIds: string[]) => void;
  onPreviewSlide: (slide: SlideItem) => void;
  /** When in full-width Hub mode, reserve right-side space so the floating bottom-right '담은 장표' pill never overlaps */
  reserveRightCartSpace?: boolean;
}

export const FavoritesSheetDock: React.FC<FavoritesSheetDockProps> = ({
  slides,
  folders,
  favoriteMap,
  openFolderId,
  onChangeOpenFolderId,
  onCreateFolder,
  onDeleteFolder,
  onRemoveFavorite,
  onMoveFavoriteToFolder,
  selectedSlideIds,
  onToggleSlideSelection,
  onSelectFolderSlides,
  onPreviewSlide,
  reserveRightCartSpace = false,
}) => {
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [draggedSlideId, setDraggedSlideId] = useState<string | null>(null);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);

  const tabStripRef = useRef<HTMLDivElement | null>(null);
  const newFolderInputRef = useRef<HTMLInputElement | null>(null);

  const [tabScrollState, setTabScrollState] = useState({
    hasOverflow: false,
    canLeft: false,
    canRight: false,
  });

  const slideById = useMemo(
    () => new Map(slides.map((s) => [s.id, s])),
    [slides]
  );

  // Group favorited SlideItems by folderId
  const slidesByFolder = useMemo(() => {
    const map = new Map<string, SlideItem[]>();
    for (const f of folders) {
      map.set(f.id, []);
    }
    for (const [slideId, folderId] of Object.entries(favoriteMap)) {
      const slide = slideById.get(slideId);
      if (!slide) continue;
      const targetId = map.has(folderId) ? folderId : UNCATEGORIZED_FOLDER_ID;
      map.get(targetId)?.push(slide);
    }
    return map;
  }, [folders, favoriteMap, slideById]);

  const totalFavoritesCount = useMemo(
    () =>
      Array.from(slidesByFolder.values()).reduce(
        (sum, list) => sum + list.length,
        0
      ),
    [slidesByFolder]
  );

  const activeFolder = useMemo(
    () => folders.find((f) => f.id === openFolderId) ?? null,
    [folders, openFolderId]
  );

  const activeFolderSlides = useMemo(
    () => (openFolderId ? slidesByFolder.get(openFolderId) ?? [] : []),
    [openFolderId, slidesByFolder]
  );

  // Measure Excel tab strip overflow so left/right arrows appear automatically
  const updateTabScrollState = useCallback(() => {
    const el = tabStripRef.current;
    if (!el) return;
    const hasOverflow = el.scrollWidth > el.clientWidth + 2;
    const canLeft = el.scrollLeft > 2;
    const canRight = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setTabScrollState((prev) =>
      prev.hasOverflow === hasOverflow &&
      prev.canLeft === canLeft &&
      prev.canRight === canRight
        ? prev
        : { hasOverflow, canLeft, canRight }
    );
  }, []);

  useEffect(() => {
    updateTabScrollState();
    const el = tabStripRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => updateTabScrollState());
    ro.observe(el);
    return () => ro.disconnect();
  }, [folders.length, isAddingFolder, reserveRightCartSpace, updateTabScrollState]);

  useEffect(() => {
    if (isAddingFolder) {
      window.setTimeout(() => newFolderInputRef.current?.focus(), 20);
    }
  }, [isAddingFolder]);

  const scrollTabs = (delta: number) => {
    const el = tabStripRef.current;
    if (!el) return;
    el.scrollBy({ left: delta, behavior: 'smooth' });
  };

  const handleSubmitNewFolder = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = newFolderName.trim();
    if (!trimmed) {
      setIsAddingFolder(false);
      return;
    }
    onCreateFolder(trimmed);
    setNewFolderName('');
    setIsAddingFolder(false);
    // Scroll newly appended tab into view
    window.setTimeout(() => {
      const el = tabStripRef.current;
      if (el) {
        el.scrollTo({ left: el.scrollWidth, behavior: 'smooth' });
        updateTabScrollState();
      }
    }, 60);
  };

  const handleTabDrop = (e: React.DragEvent, targetFolderId: string) => {
    e.preventDefault();
    const droppedId = e.dataTransfer.getData('text/plain') || draggedSlideId;
    if (droppedId) {
      onMoveFavoriteToFolder(droppedId, targetFolderId);
    }
    setDraggedSlideId(null);
    setDragOverFolderId(null);
  };

  return (
    <div className="relative z-30 shrink-0 w-full select-none">
      {/* ==================== SLIDE-UP FAVORITES SHEET PANEL (STRICTLY INSIDE LEFT SEARCH PANE) ==================== */}
      <AnimatePresence>
        {activeFolder && (
          <motion.section
            key={`fav-sheet-${activeFolder.id}`}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onDragOver={(e) => {
              e.preventDefault();
              if (draggedSlideId) setDragOverFolderId(activeFolder.id);
            }}
            onDragLeave={() => {
              if (dragOverFolderId === activeFolder.id) setDragOverFolderId(null);
            }}
            onDrop={(e) => handleTabDrop(e, activeFolder.id)}
            className="ds-sheet-up absolute left-0 right-0 bottom-full flex flex-col max-h-[54vh] text-ds-ink"
          >
            {/* Raised Sheet Header */}
            <div className="px-4 sm:px-5 py-2.5 border-b border-ds-ink/12 flex items-center justify-between gap-2 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Star className="w-3.5 h-3.5 text-status-warning fill-status-warning shrink-0" />
                <h3 className="text-xs sm:text-[13px] font-bold text-ds-ink truncate">
                  {activeFolder.name}
                </h3>
                <span className="ds-accent-badge px-1.5 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums shrink-0">
                  {activeFolderSlides.length}장
                </span>
                <span className="hidden sm:inline text-[11px] text-ds-ink/45 tabular-nums whitespace-nowrap">
                  · 전체 즐겨찾기 {totalFavoritesCount}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {activeFolderSlides.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onSelectFolderSlides(activeFolderSlides.map((s) => s.id))
                    }
                    className="ds-btn-soft px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Layers className="w-3 h-3" />
                    <span>전체 담기</span>
                  </button>
                )}

                {activeFolder.id !== UNCATEGORIZED_FOLDER_ID && (
                  <button
                    type="button"
                    onClick={() => onDeleteFolder(activeFolder.id)}
                    title="이 즐겨찾기 폴더 삭제 (장표는 미분류로 이동)"
                    className="ds-btn-danger px-2 py-1 rounded-sm text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span className="hidden sm:inline">폴더 삭제</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onChangeOpenFolderId(null)}
                  aria-label="즐겨찾기 패널 접기"
                  title="접기"
                  className="ds-btn-ghost px-2 py-1 rounded-lg text-[11px] font-medium flex items-center gap-1 cursor-pointer"
                >
                  <span>접기</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Raised Sheet Body: Favorited Slide Cards */}
            <div
              data-scroll-area
              className="mr-scroll overflow-y-auto px-4 sm:px-5 py-3.5 max-h-[300px]"
            >
              {activeFolderSlides.length === 0 ? (
                <div className="py-7 px-4 rounded-xl border border-dashed border-ds-ink/16 bg-ds-ink/[0.02] text-center flex flex-col items-center gap-1.5">
                  <p className="text-xs font-medium text-ds-ink/70">
                    비어 있음 — 썸네일을 탭으로 끌어다 놓거나 썸네일 아래 목록에서 폴더를 선택하세요.
                  </p>
                  <p className="text-[11px] text-ds-ink/45">
                    장표 카드의 별표(★)를 누르면 현재 열린 폴더(또는 미분류)에 바로 저장됩니다.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(168px,204px))] gap-2.5">
                  {activeFolderSlides.map((slide) => {
                    const isPicked = selectedSlideIds.includes(slide.id);
                    const currentFolderId =
                      favoriteMap[slide.id] || UNCATEGORIZED_FOLDER_ID;

                    return (
                      <div
                        key={slide.id}
                        draggable
                        onDragStart={(e) => {
                          setDraggedSlideId(slide.id);
                          e.dataTransfer.setData('text/plain', slide.id);
                          e.dataTransfer.effectAllowed = 'move';
                        }}
                        onDragEnd={() => {
                          setDraggedSlideId(null);
                          setDragOverFolderId(null);
                        }}
                        className={`group rounded-xl p-2 flex flex-col gap-1.5 cursor-grab active:cursor-grabbing ${
                          draggedSlideId === slide.id
                            ? 'opacity-50 ds-surface-card-active'
                            : 'ds-surface-card'
                        }`}
                      >
                        {/* Thumbnail + Remove X + Quick Pick */}
                        <div className="relative w-full aspect-[16/10] rounded-lg overflow-hidden bg-paper-bg border border-ds-ink/25">
                          <button
                            type="button"
                            onClick={() => onPreviewSlide(slide)}
                            title={`${slide.title} 크게 보기`}
                            className="w-full h-full block cursor-pointer"
                          >
                            <SlideThumbnailSvg slide={slide} />
                          </button>

                          {/* Quick 담기 badge */}
                          <button
                            type="button"
                            onClick={() => onToggleSlideSelection(slide.id)}
                            title={isPicked ? '담은 장표에서 빼기' : '담은 장표에 추가'}
                            className={`absolute top-1 left-1 px-1.5 py-0.5 rounded-xs text-[9.5px] font-bold flex items-center gap-0.5 transition-all cursor-pointer ${
                              isPicked
                                ? 'ds-btn-accent shadow'
                                : 'bg-ds-base/80 text-ds-ink opacity-0 group-hover:opacity-100 hover:bg-ds-solid-bg hover:text-ds-solid-text'
                            }`}
                          >
                            {isPicked ? (
                              <>
                                <Check className="w-2.5 h-2.5 stroke-[3]" />
                                <span>담김</span>
                              </>
                            ) : (
                              <span>+ 담기</span>
                            )}
                          </button>

                          {/* Top-Right Remove Favorite X */}
                          <button
                            type="button"
                            onClick={() => onRemoveFavorite(slide.id)}
                            aria-label={`${slide.title} 즐겨찾기 해제`}
                            title="즐겨찾기 해제"
                            className="absolute top-1 right-1 w-5 h-5 rounded-full bg-ds-base/85 hover:bg-status-danger text-ds-ink hover:text-white flex items-center justify-center shadow transition-colors cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>

                        {/* Title */}
                        <div
                          className="text-[11px] font-semibold text-ds-ink/95 truncate px-0.5"
                          title={slide.title}
                        >
                          {slide.title}
                        </div>

                        {/* Folder Selector Dropdown */}
                        <DSDropdown
                          size="xs"
                          value={currentFolderId}
                          onChange={(val) =>
                            onMoveFavoriteToFolder(slide.id, val)
                          }
                          ariaLabel={`${slide.title} 즐겨찾기 폴더 변경`}
                          options={folders.map((folder) => ({
                            value: folder.id,
                            label: folder.name,
                          }))}
                          className="w-full rounded-lg"
                        />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.section>
        )}
      </AnimatePresence>

      {/* ==================== EXCEL-STYLE BOTTOM SHEET TAB BAR ==================== */}
      <div
        className={`ds-dock-bar h-10 w-full flex items-stretch text-ds-ink overflow-hidden ${
          reserveRightCartSpace ? 'pr-[152px] sm:pr-[186px]' : ''
        }`}
      >
        {/* Excel Left/Right Overflow Scroll Arrows (auto-shown when tabs overflow) */}
        {tabScrollState.hasOverflow && (
          <div className="flex items-stretch border-r border-ds-ink/12 shrink-0 bg-ds-surface-deep">
            <button
              type="button"
              disabled={!tabScrollState.canLeft}
              onClick={() => scrollTabs(-160)}
              aria-label="이전 즐겨찾기 탭"
              title="왼쪽 탭 보기"
              className="w-7 flex items-center justify-center text-ds-ink/80 hover:text-ds-ink hover:bg-ds-ink/10 disabled:opacity-25 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              disabled={!tabScrollState.canRight}
              onClick={() => scrollTabs(160)}
              aria-label="다음 즐겨찾기 탭"
              title="오른쪽 탭 보기"
              className="w-7 flex items-center justify-center border-l border-ds-ink/10 text-ds-ink/80 hover:text-ds-ink hover:bg-ds-ink/10 disabled:opacity-25 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Scrollable Sheet Tabs Strip + Adjacent Pinned '+ 폴더' Tab */}
        <div className="flex-1 min-w-0 flex items-stretch overflow-hidden">
          <div
            ref={tabStripRef}
            onScroll={updateTabScrollState}
            onWheel={(e) => {
              if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && tabStripRef.current) {
                tabStripRef.current.scrollLeft += e.deltaY;
              }
            }}
            className="min-w-0 shrink flex items-stretch overflow-x-auto [&::-webkit-scrollbar]:hidden"
            style={{ scrollbarWidth: 'none' }}
          >
            {folders.map((folder) => {
              const count = slidesByFolder.get(folder.id)?.length ?? 0;
              const isOpen = openFolderId === folder.id;
              const isDragTarget = dragOverFolderId === folder.id;
              const isDefault = folder.id === UNCATEGORIZED_FOLDER_ID;

              return (
                <div
                  key={folder.id}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverFolderId(folder.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverFolderId === folder.id) setDragOverFolderId(null);
                  }}
                  onDrop={(e) => handleTabDrop(e, folder.id)}
                  className={`group relative flex items-center shrink-0 border-r border-ds-ink/10 transition-colors ${
                    isDragTarget
                      ? 'ds-btn-soft text-ds-ink'
                      : isOpen
                        ? 'ds-tab-active'
                        : 'bg-transparent hover:bg-ds-ink/[0.07] text-ds-ink/75 hover:text-ds-ink'
                  }`}
                >
                  {/* Excel Active Bottom Accent Line */}
                  {isOpen && (
                    <span
                      aria-hidden="true"
                      className="ds-accent-bar absolute inset-x-0 bottom-0 h-[2.5px]"
                    />
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      onChangeOpenFolderId(isOpen ? null : folder.id)
                    }
                    className="h-full pl-3 pr-2.5 flex items-center gap-1.5 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    {isDefault && (
                      <Star
                        className={`w-3 h-3 shrink-0 ${
                          isOpen || count > 0
                            ? 'text-status-warning fill-status-warning'
                            : 'text-ds-ink/50'
                        }`}
                      />
                    )}
                    <span className="max-w-[120px] truncate">{folder.name}</span>
                    <span
                      className={`px-1.5 py-[1px] rounded text-[10px] font-bold tabular-nums ${
                        isOpen
                          ? 'ds-accent-badge'
                          : count > 0
                            ? 'bg-ds-ink/12 text-ds-ink/85'
                            : 'bg-ds-ink/[0.06] text-ds-ink/45'
                      }`}
                    >
                      {count}
                    </span>
                  </button>

                  {/* Inline Delete X for Custom Folders */}
                  {!isDefault && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteFolder(folder.id);
                      }}
                      aria-label={`${folder.name} 폴더 삭제`}
                      title="폴더 삭제"
                      className="mr-1.5 w-4 h-4 rounded hover:bg-status-danger-soft text-ds-ink/40 hover:text-status-danger-text opacity-0 group-hover:opacity-100 focus:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Compact '+ 폴더' Tab right beside the folder tabs (always visible) */}
          {!isAddingFolder ? (
            <button
              type="button"
              onClick={() => setIsAddingFolder(true)}
              title="새 즐겨찾기 폴더 추가"
              className="px-3 h-full flex items-center gap-1 text-[11.5px] font-semibold ds-accent-text hover:text-ds-ink hover:bg-ds-ink/10 border-r border-ds-ink/10 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>폴더</span>
            </button>
          ) : (
            <form
              onSubmit={handleSubmitNewFolder}
              className="ds-tab-active h-full px-2 flex items-center gap-1 border-r border-ds-ink/16 shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
              <input
                ref={newFolderInputRef}
                type="text"
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setIsAddingFolder(false);
                    setNewFolderName('');
                  }
                }}
                placeholder="새 폴더 이름"
                maxLength={24}
                className="ds-input w-[108px] sm:w-[126px] h-6 rounded-md px-2 text-[11px] text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
              />
              <button
                type="submit"
                className="ds-btn-accent px-2 h-6 rounded-md text-[10.5px] font-bold cursor-pointer whitespace-nowrap"
              >
                추가
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsAddingFolder(false);
                  setNewFolderName('');
                }}
                aria-label="취소"
                className="w-5 h-6 rounded text-ds-ink/55 hover:text-ds-ink flex items-center justify-center cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
