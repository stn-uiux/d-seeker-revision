import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Check, FileText, Search, SlidersHorizontal, X } from 'lucide-react';
import {
  CategorySelectionMode,
  RadialCategoryItem,
} from './RadialCategorySidebar';

interface MobileTypeFilterBarProps {
  categories: RadialCategoryItem[];
  selectionMode: CategorySelectionMode;
  selectedTypes: string[];
  matchedDocCount: number;
  onToggleType: (typeName: string) => void;
  onSelectAll: () => void;
  onSelectNone: () => void;
  onSheetOpenChange?: (open: boolean) => void;
}

export const MobileTypeFilterBar: React.FC<MobileTypeFilterBarProps> = ({
  categories,
  selectionMode,
  selectedTypes,
  matchedDocCount,
  onToggleType,
  onSelectAll,
  onSelectNone,
  onSheetOpenChange,
}) => {
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyWithDocs, setOnlyWithDocs] = useState(false);

  useEffect(() => {
    if (!isSheetOpen) return;
    onSheetOpenChange?.(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsSheetOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      onSheetOpenChange?.(false);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [isSheetOpen, onSheetOpenChange]);

  const selectedSet = useMemo(() => new Set(selectedTypes), [selectedTypes]);

  // Quick horizontal strip: prioritize selected types first, then types containing docs, then others
  const quickStripCategories = useMemo(() => {
    const selected: RadialCategoryItem[] = [];
    const withDocs: RadialCategoryItem[] = [];
    const empty: RadialCategoryItem[] = [];

    for (const item of categories) {
      if (selectionMode === 'custom' && selectedSet.has(item.name)) {
        selected.push(item);
      } else if (item.count > 0) {
        withDocs.push(item);
      } else {
        empty.push(item);
      }
    }
    return [...selected, ...withDocs, ...empty];
  }, [categories, selectionMode, selectedSet]);

  // Filtered list inside the mobile bottom sheet
  const sheetCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return categories.filter((c) => {
      if (onlyWithDocs && c.count === 0) return false;
      if (q && !c.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [categories, searchQuery, onlyWithDocs]);

  const activeCount =
    selectionMode === 'custom' ? selectedTypes.length : 0;

  return (
    <>
      {/* Compact 1-Row Mobile Type Filter Bar (leaves maximum vertical space for documents) */}
      <div className="md:hidden border-b border-ds-border-subtle px-3 py-2 flex items-center gap-1.5 shrink-0">
        <div
          className="flex-1 min-w-0 flex items-center gap-1.5 overflow-x-auto pr-5"
          style={{
            scrollbarWidth: 'none',
            maskImage:
              'linear-gradient(90deg, black 0%, black 88%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(90deg, black 0%, black 88%, transparent 100%)',
          }}
        >
          {/* 전체 quick pill */}
          <button
            type="button"
            onClick={onSelectAll}
            aria-pressed={selectionMode === 'all'}
            className={`min-h-[32px] px-3 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 flex items-center gap-1 transition-colors cursor-pointer ${
              selectionMode === 'all'
                ? 'ds-btn-accent shadow-xs'
                : 'bg-ds-ink/[0.08] text-ds-ink/75 border border-ds-border-subtle'
            }`}
          >
            <span>전체</span>
            {selectionMode === 'all' && <Check className="w-3 h-3 stroke-[3]" />}
          </button>

          {/* Horizontal swipeable type pills — only stamp checkmark on explicitly selected custom types */}
          {quickStripCategories.map((item) => {
            const isExplicitlySelected =
              selectionMode === 'custom' && selectedSet.has(item.name);
            return (
              <button
                key={item.name}
                type="button"
                onClick={() => onToggleType(item.name)}
                aria-pressed={isExplicitlySelected}
                className={`min-h-[32px] px-2.5 rounded-full text-xs whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-colors cursor-pointer ${
                  isExplicitlySelected
                    ? 'ds-accent-badge font-semibold'
                    : 'bg-ds-ink/[0.06] text-ds-ink/80 border border-ds-border-subtle font-medium'
                }`}
              >
                {isExplicitlySelected && <Check className="w-3 h-3 stroke-[2.8]" />}
                <span>{item.name}</span>
                {item.count > 0 && (
                  <span
                    className={`text-[10.5px] tabular-nums ${
                      isExplicitlySelected ? 'opacity-90' : 'text-ds-ink/50'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Pinned right trigger to open full thumb-friendly Bottom Sheet */}
        <button
          type="button"
          onClick={() => setIsSheetOpen(true)}
          aria-label="전체 문서 유형 선택 열기"
          className={`min-h-[36px] px-2.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 shrink-0 whitespace-nowrap cursor-pointer transition-colors ${
            activeCount > 0 || selectionMode === 'none'
              ? 'ds-btn-soft'
              : 'bg-ds-ink/10 text-ds-ink border border-ds-border-subtle'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>유형</span>
          {activeCount > 0 && (
            <span className="min-w-[18px] h-[18px] px-1 rounded-full ds-btn-accent text-[10px] font-bold flex items-center justify-center tabular-nums">
              {activeCount}
            </span>
          )}
        </button>
      </div>

      {/* Thumb-Friendly Mobile Bottom Sheet for Multi-Select & Search (Portaled to escape FolderBrowserModal stacking context) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {isSheetOpen && (
              <motion.div
                key="mobile-type-sheet-overlay"
                data-ui-chrome
                data-mobile-type-sheet
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                onPointerDown={(e) => e.stopPropagation()}
                className="md:hidden fixed inset-0 z-[240] pointer-events-auto flex flex-col justify-end"
              >
                {/* Tap-outside Scrim (blocks all touches to background folder cards, + 새 폴더, AI orb) */}
                <div
                  onClick={() => setIsSheetOpen(false)}
                  className="fixed inset-0 ds-modal-scrim"
                />

                {/* Slide-up Bottom Sheet */}
                <motion.section
                  role="dialog"
                  aria-modal="true"
                  aria-label="문서 유형 선택"
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', stiffness: 320, damping: 32 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative z-10 w-full max-h-[82dvh] ds-sheet-up rounded-t-3xl border-t border-ds-border shadow-2xl text-ds-ink flex flex-col overflow-hidden"
                >
                  {/* Drag Handle */}
                  <div className="pt-2.5 pb-1 flex justify-center shrink-0">
                    <span className="w-10 h-1 rounded-full bg-ds-ink/25" />
                  </div>

                  {/* Sheet Header */}
                  <div className="px-4 pb-3 flex items-center justify-between gap-2 border-b border-ds-border-subtle shrink-0">
                    <div className="flex items-baseline gap-2">
                      <h3 className="font-display text-[16px] font-semibold text-ds-ink">
                        문서 유형
                      </h3>
                      <span className="text-xs text-ds-ink/50 tabular-nums">
                        전체 {categories.length}종
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsSheetOpen(false)}
                      aria-label="유형 선택 닫기"
                      className="w-10 h-10 -mr-1.5 rounded-xl flex items-center justify-center text-ds-ink/70 hover:text-ds-ink hover:bg-ds-ink/10 cursor-pointer"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Search + 전체 선택 / 전체 미선택 + 문서 있는 유형만 */}
                  <div className="px-4 pt-3 pb-2.5 flex flex-col gap-2.5 border-b border-ds-border-subtle shrink-0">
                    <div className="relative flex items-center">
                      <Search className="w-4 h-4 text-ds-ink/45 absolute left-3 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="유형 이름 검색..."
                        aria-label="유형 이름 검색"
                        className="w-full h-10 rounded-xl bg-ds-input border border-ds-border-subtle pl-9 pr-9 text-sm text-ds-ink placeholder:text-ds-ink/42 focus:outline-none focus:border-ds-accent"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          aria-label="검색어 지우기"
                          className="absolute right-2 w-7 h-7 rounded-full flex items-center justify-center text-ds-ink/55 hover:text-ds-ink cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={onSelectAll}
                        aria-pressed={selectionMode === 'all'}
                        className={`flex-1 min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          selectionMode === 'all'
                            ? 'ds-btn-accent shadow-xs'
                            : 'bg-ds-ink/[0.07] text-ds-ink/80 border border-ds-border-subtle'
                        }`}
                      >
                        {selectionMode === 'all' && (
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        )}
                        <span>전체 선택</span>
                      </button>
                      <button
                        type="button"
                        onClick={onSelectNone}
                        aria-pressed={selectionMode === 'none'}
                        className={`flex-1 min-h-[40px] rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                          selectionMode === 'none'
                            ? 'ds-btn-solid shadow-xs'
                            : 'bg-ds-ink/[0.06] text-ds-ink/75 border border-ds-border-subtle'
                        }`}
                      >
                        <span>전체 미선택</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setOnlyWithDocs((prev) => !prev)}
                        aria-pressed={onlyWithDocs}
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                          onlyWithDocs
                            ? 'ds-btn-soft'
                            : 'bg-ds-ink/[0.06] text-ds-ink/65 border border-ds-border-subtle'
                        }`}
                      >
                        문서 있음만
                      </button>
                    </div>
                  </div>

                  {/* Scrollable 2-Column Touch Grid (44px+ touch targets) */}
                  <div
                    data-scroll-area
                    className="flex-1 min-h-0 overflow-y-auto mr-scroll p-3.5"
                  >
                    {sheetCategories.length > 0 ? (
                      <div className="grid grid-cols-2 gap-2">
                        {sheetCategories.map((item) => {
                          const isSelected =
                            selectionMode === 'all' ||
                            (selectionMode === 'custom' &&
                              selectedSet.has(item.name));
                          return (
                            <button
                              key={item.name}
                              type="button"
                              onClick={() => onToggleType(item.name)}
                              aria-pressed={isSelected}
                              className={`min-h-[46px] px-3 py-2 rounded-2xl flex items-center justify-between gap-2 text-left cursor-pointer transition-all active:scale-[0.98] border ${
                                isSelected
                                  ? 'ds-surface-card-active border-ds-accent/35'
                                  : 'bg-ds-ink/[0.05] border-ds-border-subtle'
                              }`}
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                {isSelected ? (
                                  <span className="w-5 h-5 rounded-full ds-btn-accent flex items-center justify-center shrink-0">
                                    <Check className="w-3 h-3 stroke-[3]" />
                                  </span>
                                ) : (
                                  <FileText className="w-4 h-4 text-ds-ink/45 shrink-0" />
                                )}
                                <span
                                  className={`text-[13px] truncate ${
                                    isSelected
                                      ? 'font-semibold text-ds-ink'
                                      : 'font-medium text-ds-ink/82'
                                  }`}
                                >
                                  {item.name}
                                </span>
                              </span>
                              <span
                                className={`text-[11px] tabular-nums shrink-0 ${
                                  isSelected
                                    ? 'font-semibold ds-accent-text'
                                    : item.count > 0
                                      ? 'text-ds-ink/65'
                                      : 'text-ds-ink/35'
                                }`}
                              >
                                {item.count}건
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="py-10 text-center text-xs text-ds-ink/50">
                        조건에 맞는 유형이 없습니다
                      </div>
                    )}
                  </div>

                  {/* Sticky Thumb-Zone CTA Footer (with Mobile Safe Area padding) */}
                  <div className="px-3.5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] border-t border-ds-border-subtle shrink-0">
                    <button
                      type="button"
                      onClick={() => setIsSheetOpen(false)}
                      className="w-full h-12 rounded-2xl ds-btn-solid text-sm font-semibold flex items-center justify-center gap-1.5 cursor-pointer active:scale-[0.99] transition-transform"
                    >
                      <span>적용 완료</span>
                      <span className="opacity-70">·</span>
                      <span className="tabular-nums">
                        문서 {matchedDocCount}건 보기
                      </span>
                    </button>
                  </div>
                </motion.section>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
};
