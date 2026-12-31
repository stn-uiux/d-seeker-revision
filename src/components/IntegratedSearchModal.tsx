import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Building2,
  Calendar,
  Clock,
  FileText,
  FolderKanban,
  LayoutGrid,
  List,
  ListFilter,
  RotateCcw,
  Search,
  Shield,
  Star,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  ArchiveDocument,
  DatePresetId,
  DOCUMENT_TYPES,
  DocumentFileFormat,
  getDocumentTypes,
  PERMISSION_LEVELS,
  PermissionLevelId,
  SearchFilterState,
  SearchScope,
} from '../types/bedroom';
import {
  canUserAccessDocument,
  DocumentViewerContext,
} from '../utils/documentAccess';

const SEARCH_SCOPES: Array<{ id: SearchScope; label: string }> = [
  { id: 'title', label: '제목' },
  { id: 'author', label: '게시자' },
  { id: 'content', label: '내용' },
];

const DATE_PRESETS: Array<{ id: Exclude<DatePresetId, null>; label: string }> =
  [
    { id: '7d', label: '최근 7일' },
    { id: '30d', label: '최근 30일' },
    { id: '3m', label: '최근 3개월' },
    { id: 'year', label: '올해' },
  ];

interface IntegratedSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  documents: ArchiveDocument[];
  favoriteDocIds: string[];
  permissionLevel: PermissionLevelId;
  viewerContext?: DocumentViewerContext;
  searchFilter: SearchFilterState;
  onUpdateSearchFilter: (patch: Partial<SearchFilterState>) => void;
  onResetSearchFilter: () => void;
  onToggleFavorite: (docId: string) => void;
  onSelectDocument: (doc: ArchiveDocument) => void;
  hasDocumentModalOpen?: boolean;
  onMobileOverlayChange?: (open: boolean) => void;
}

type FormatFilter = 'ALL' | DocumentFileFormat;
type SortKey = 'latest' | 'title' | 'permission';

const FORMAT_OPTIONS: FormatFilter[] = [
  'ALL',
  'PPTX',
  'PDF',
  'DOCX',
  'XLSX',
  'HWP',
];
const INITIAL_RECENT_QUERIES = ['전송망', '관제', '보안', '제안서', '계약서'];

function formatDateYMD(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function highlightText(text: string, query: string): React.ReactNode {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`(${escaped})`, 'gi');
  const parts = text.split(regex);
  return parts.map((part, idx) =>
    part.toLowerCase() === trimmed.toLowerCase() ? (
      <mark
        key={idx}
        className="bg-status-warning text-paper-ink rounded px-0.5 font-semibold"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

export const IntegratedSearchModal: React.FC<IntegratedSearchModalProps> = ({
  isOpen,
  onClose,
  documents,
  favoriteDocIds,
  permissionLevel,
  viewerContext,
  searchFilter,
  onUpdateSearchFilter,
  onResetSearchFilter,
  onToggleFavorite,
  onSelectDocument,
  hasDocumentModalOpen = false,
  onMobileOverlayChange,
}) => {
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('ALL');
  const [sortBy, setSortBy] = useState<SortKey>('latest');
  const [resultViewMode, setResultViewMode] = useState<'summary' | 'list'>('summary');
  const [docTypeSearch, setDocTypeSearch] = useState<string>('');
  const [mobileFilterOpen, setMobileFilterOpen] = useState<boolean>(false);
  const [recentQueries, setRecentQueries] = useState<string[]>(
    INITIAL_RECENT_QUERIES
  );
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const activePerm =
    PERMISSION_LEVELS.find((p) => p.level === permissionLevel) ??
    PERMISSION_LEVELS[4];

  // Auto-close mobile filter drawer when parent search modal closes
  useEffect(() => {
    if (!isOpen && mobileFilterOpen) {
      setMobileFilterOpen(false);
    }
  }, [isOpen, mobileFilterOpen]);

  // Notify parent App to hide mobile AI orb & alert toast while Search Filter Drawer is open
  useEffect(() => {
    if (!isOpen || !mobileFilterOpen) return;
    onMobileOverlayChange?.(true);
    return () => {
      onMobileOverlayChange?.(false);
    };
  }, [isOpen, mobileFilterOpen, onMobileOverlayChange]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !hasDocumentModalOpen) {
        if (mobileFilterOpen) {
          setMobileFilterOpen(false);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, hasDocumentModalOpen, mobileFilterOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const q = searchFilter.query.trim();
    if (q) {
      setRecentQueries((prev) =>
        [q, ...prev.filter((item) => item !== q)].slice(0, 6)
      );
    }
  }, [isOpen, searchFilter.appliedCount]);

  const accessibleDocs = useMemo(
    () =>
      documents.filter((doc) =>
        viewerContext
          ? canUserAccessDocument(doc, viewerContext)
          : doc.minPermission <= permissionLevel
      ),
    [documents, permissionLevel, viewerContext]
  );

  const filteredDocs = useMemo(() => {
    const q = searchFilter.query.trim().toLowerCase();
    const list = accessibleDocs.filter((doc) => {
      if (searchFilter.favoritesOnly && !favoriteDocIds.includes(doc.id)) return false;
      if (formatFilter !== 'ALL' && doc.fileFormat !== formatFilter) {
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
        return (
          doc.content.toLowerCase().includes(q) ||
          doc.summary.toLowerCase().includes(q) ||
          doc.title.toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'latest') {
      sorted.sort((a, b) => b.date.localeCompare(a.date));
    } else if (sortBy === 'title') {
      sorted.sort((a, b) => a.title.localeCompare(b.title, 'ko'));
    } else {
      sorted.sort((a, b) => b.minPermission - a.minPermission);
    }
    return sorted;
  }, [
    accessibleDocs,
    favoriteDocIds,
    formatFilter,
    searchFilter,
    sortBy,
  ]);

  const visibleDocTypes = useMemo(() => {
    const kw = docTypeSearch.trim().toLowerCase();
    if (!kw) return DOCUMENT_TYPES;
    return DOCUMENT_TYPES.filter((t) => t.toLowerCase().includes(kw));
  }, [docTypeSearch]);

  const previewDoc = useMemo(() => {
    if (filteredDocs.length === 0) return null;
    if (previewDocId) {
      const found = filteredDocs.find((d) => d.id === previewDocId);
      if (found) return found;
    }
    return filteredDocs[0];
  }, [filteredDocs, previewDocId]);

  const activeFilterCount =
    searchFilter.selectedDocTypes.length +
    (searchFilter.startDate || searchFilter.endDate ? 1 : 0) +
    (formatFilter !== 'ALL' ? 1 : 0) +
    (searchFilter.favoritesOnly ? 1 : 0);

  const handleResetAllFilters = () => {
    onResetSearchFilter();
    setFormatFilter('ALL');
    setDocTypeSearch('');
  };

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

  const handleSubmitSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchFilter.query.trim();
    if (q) {
      setRecentQueries((prev) =>
        [q, ...prev.filter((item) => item !== q)].slice(0, 6)
      );
    }
    onUpdateSearchFilter({
      filterOpen: false,
      appliedCount: searchFilter.appliedCount + 1,
    });
  };

  const renderFilterContent = () => (
    <div className="flex flex-col gap-5 p-5">
      {/* Permission Scope Summary */}
      <div className="flex flex-col gap-1.5 pb-4 border-b border-ds-ink/10">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1.5 font-semibold text-ds-ink/80">
            <Shield className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
            <span>열람 권한 범위</span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-ds-ink tabular-nums">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: activePerm.swatch }}
            />
            {activePerm.roleLabel}
          </span>
        </div>
        <p className="text-[11px] text-ds-ink/55 tabular-nums">
          전체 {documents.length}건 중 현재 권한으로 {accessibleDocs.length}건
          열람 가능
        </p>
      </div>

      {/* Registration Date Range */}
      <div className="flex flex-col gap-2.5 pb-4 border-b border-ds-ink/10">
        <span className="text-xs font-semibold text-ds-ink/85">등록일</span>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-1.5">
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
            className="w-full min-w-0 rounded-lg bg-ds-ink/8 border border-ds-ink/16 px-2 py-1.5 text-[11px] text-ds-ink tabular-nums focus:outline-none focus:border-ds-ink/45"
          />
          <span className="text-ds-ink/40 text-xs">~</span>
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
            className="w-full min-w-0 rounded-lg bg-ds-ink/8 border border-ds-ink/16 px-2 py-1.5 text-[11px] text-ds-ink tabular-nums focus:outline-none focus:border-ds-ink/45"
          />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          {DATE_PRESETS.map((dp) => {
            const active = searchFilter.datePreset === dp.id;
            return (
              <button
                key={dp.id}
                type="button"
                onClick={() => applyDatePreset(dp.id)}
                className={`py-1.5 px-2.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap border ${
                  active
                    ? 'ds-accent-badge border-ds-accent/40'
                    : 'bg-ds-ink/[0.05] hover:bg-ds-ink/[0.12] border-transparent text-ds-ink/80'
                }`}
              >
                {dp.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* File Format Filter — balanced 2x3 grid (6 options, zero orphan row) */}
      <div className="flex flex-col gap-2 pb-4 border-b border-ds-ink/10">
        <span className="text-xs font-semibold text-ds-ink/85">파일 형식</span>
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-ds-ink/[0.05] border border-ds-border-subtle">
          {FORMAT_OPTIONS.map((fmt) => {
            const active = formatFilter === fmt;
            return (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  active
                    ? 'ds-surface-card-active text-ds-ink shadow-xs'
                    : 'text-ds-ink/70 hover:text-ds-ink hover:bg-ds-ink/[0.06]'
                }`}
              >
                {fmt === 'ALL' ? '전체' : fmt}
              </button>
            );
          })}
        </div>
      </div>

      {/* Document Types (All 33 Types) with soft bottom scroll fade */}
      <div className="flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-ds-ink/85">
            자료 유형
          </span>
          <span className="text-[11px] text-ds-ink/60 tabular-nums">
            {searchFilter.selectedDocTypes.length > 0
              ? `${searchFilter.selectedDocTypes.length}개 선택`
              : `전체 ${DOCUMENT_TYPES.length}종`}
          </span>
        </div>

        <input
          type="text"
          value={docTypeSearch}
          onChange={(e) => setDocTypeSearch(e.target.value)}
          placeholder="자료 유형 필터..."
          aria-label="자료 유형 빠른 필터"
          className="w-full rounded-lg ds-input px-2.5 py-1.5 text-[11.5px] text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
        />

        <div
          className="flex flex-wrap gap-1.5 max-h-[250px] overflow-y-auto mr-scroll pb-5 pr-1"
          style={{
            maskImage:
              'linear-gradient(180deg, black 0%, black 85%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(180deg, black 0%, black 85%, transparent 100%)',
          }}
        >
          {visibleDocTypes.map((docType) => {
            const selected = searchFilter.selectedDocTypes.includes(docType);
            return (
              <button
                key={docType}
                type="button"
                onClick={() => toggleDocType(docType)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer whitespace-nowrap border ${
                  selected
                    ? 'ds-accent-badge border-ds-accent/40 font-semibold'
                    : 'bg-ds-ink/[0.05] border-ds-border-subtle text-ds-ink/80 hover:bg-ds-ink/[0.12] hover:text-ds-ink'
                }`}
              >
                {docType}
              </button>
            );
          })}
        </div>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={handleResetAllFilters}
          className="w-full py-2 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 text-xs font-semibold text-ds-ink flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>모든 필터 초기화</span>
        </button>
      )}
    </div>
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          data-ui-chrome
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.08 } }}
          transition={{ duration: 0.14, ease: [0.22, 1, 0.36, 1] }}
          style={{ backgroundColor: 'var(--ds-bg-base)' }}
          className="fixed inset-0 z-[55] w-screen h-[100dvh] flex flex-col overflow-hidden pointer-events-auto text-ds-ink ds-modal-shell ds-modal-shell-opaque"
        >
          {/* Subtle Top Ambient Horizon Glow (matches DocAutoGenModal) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[min(90%,920px)] h-[200px] rounded-full opacity-35 ds-horizon-glow"
          />

          {/* ==================== TOP WORKSPACE BAR (Single slim row on mobile) ==================== */}
          <header className="relative z-10 px-3 sm:px-8 py-2 sm:py-3.5 border-b border-ds-border-subtle flex items-center justify-between gap-2 sm:gap-3 shrink-0">
            <div className="flex items-center gap-2 sm:gap-5 min-w-0">
              {/* Desktop title only (mobile top navbar already displays '통합 문서 검색') */}
              <div className="hidden md:flex items-center gap-2 shrink-0">
                <Search className="w-4 h-4 ds-accent-icon shrink-0" />
                <h1 className="font-display text-base font-bold tracking-tight text-ds-ink whitespace-nowrap">
                  통합 검색
                </h1>
              </div>

              {/* Segmented Scope Selector (제목 / 게시자 / 내용) */}
              <div
                className="bg-ds-ink/[0.06] border border-ds-border-subtle p-0.5 sm:p-1 rounded-xl flex items-center gap-0.5 shrink-0"
                role="radiogroup"
                aria-label="검색 범위"
              >
                {SEARCH_SCOPES.map((sc) => {
                  const active = searchFilter.scope === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => onUpdateSearchFilter({ scope: sc.id })}
                      className={`px-2.5 sm:px-3.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        active
                          ? 'ds-surface-card-active text-ds-ink shadow-xs'
                          : 'text-ds-ink/70 hover:text-ds-ink hover:bg-ds-ink/[0.08]'
                      }`}
                    >
                      {sc.label}
                    </button>
                  );
                })}
              </div>

              <span className="hidden md:inline text-xs text-ds-ink/60 tabular-nums whitespace-nowrap">
                열람 가능 {accessibleDocs.length}건 · {activePerm.roleLabel}
              </span>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
              <button
                type="button"
                onClick={() => setMobileFilterOpen((prev) => !prev)}
                className={`lg:hidden h-8 px-2.5 sm:px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                  mobileFilterOpen || activeFilterCount > 0
                    ? 'ds-accent-badge border-ds-accent/40'
                    : 'bg-ds-ink/[0.06] border-ds-border-subtle text-ds-ink/85'
                }`}
              >
                <ListFilter className="w-3.5 h-3.5" />
                <span>
                  필터{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
                </span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="통합 검색 닫기"
                className="h-8 px-2.5 sm:px-3 rounded-xl ds-btn-ghost text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">닫기</span>
              </button>
            </div>
          </header>

          {/* ==================== PROMINENT SEARCH BAR STRIP ==================== */}
          <div className="relative z-10 px-3 sm:px-8 py-2.5 sm:py-4 border-b border-ds-border-subtle flex flex-col items-center gap-2 shrink-0">
            <form
              onSubmit={handleSubmitSearch}
              className="w-full max-w-[840px] flex items-center gap-2 p-1 sm:p-1.5 pl-3.5 sm:pl-5 rounded-full ds-search-bar"
            >
              <Search className="w-4 h-4 sm:w-5 sm:h-5 ds-accent-icon opacity-80 shrink-0" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchFilter.query}
                onChange={(e) =>
                  onUpdateSearchFilter({ query: e.target.value })
                }
                placeholder={
                  searchFilter.scope === 'title'
                    ? '제목으로 사내 문서를 검색하세요...'
                    : searchFilter.scope === 'author'
                      ? '게시자 이름으로 문서를 검색하세요...'
                      : '문서 제목·본문·요약 내용을 통합 검색하세요...'
                }
                aria-label="통합 검색어 입력"
                className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-ds-ink placeholder:text-ds-ink/50 focus:outline-none py-1.5"
              />
              {searchFilter.query && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSearchFilter({ query: '' });
                    searchInputRef.current?.focus();
                  }}
                  aria-label="검색어 지우기"
                  className="p-1.5 text-ds-ink/45 hover:text-ds-ink cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
              <button
                type="submit"
                className="px-4 sm:px-6 py-1.5 sm:py-2 rounded-full ds-btn-accent text-xs sm:text-sm font-bold active:scale-[0.98] cursor-pointer shrink-0 shadow-sm whitespace-nowrap"
              >
                검색
              </button>
            </form>

            {/* Recent Searches Row — single-line horizontal scroll on mobile */}
            <div
              className="w-full max-w-[840px] flex items-center sm:justify-center gap-1.5 overflow-x-auto sm:flex-wrap"
              style={{ scrollbarWidth: 'none' }}
            >
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ds-ink/60 mr-0.5 shrink-0">
                <Clock className="w-3 h-3 opacity-80" />
                <span className="hidden sm:inline">빠른 검색</span>
              </span>
              {recentQueries.map((term) => {
                const active =
                  searchFilter.query.trim().toLowerCase() ===
                  term.toLowerCase();
                return (
                  <button
                    key={term}
                    type="button"
                    onClick={() =>
                      onUpdateSearchFilter({
                        query: active ? '' : term,
                        appliedCount: searchFilter.appliedCount + 1,
                      })
                    }
                    className={`px-2.5 py-0.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 border ${
                      active
                        ? 'ds-accent-badge border-ds-accent/40 font-semibold'
                        : 'bg-ds-ink/[0.06] hover:bg-ds-ink/[0.14] border-transparent text-ds-ink/80 hover:text-ds-ink'
                    }`}
                  >
                    {term}
                  </button>
                );
              })}
            </div>
          </div>

          {/* ==================== EDGE-TO-EDGE SPLIT WORKSPACE ==================== */}
          <div className="relative z-10 flex-1 min-h-0 flex w-full overflow-hidden">
            {/* 1. LEFT FILTER RAIL (Desktop fixed rail, Mobile slide drawer) */}
            <aside
              data-scroll-area
              className="hidden lg:block w-[292px] xl:w-[316px] shrink-0 h-full overflow-y-auto mr-scroll border-r border-ds-ink/12"
            >
              {renderFilterContent()}
            </aside>

            {typeof document !== 'undefined' &&
              createPortal(
                <AnimatePresence>
                  {isOpen && mobileFilterOpen && (
                    <motion.div
                      key="mobile-search-filter-drawer"
                      data-ui-chrome
                      data-mobile-search-filter-drawer
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.16 }}
                      onPointerDown={(e) => e.stopPropagation()}
                      className="lg:hidden fixed inset-0 z-[240] pointer-events-auto ds-modal-scrim flex"
                    >
                      <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-label="검색 필터"
                        initial={{ x: '-100%' }}
                        animate={{ x: 0 }}
                        exit={{ x: '-100%' }}
                        transition={{ type: 'spring', stiffness: 340, damping: 34 }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-[min(320px,86vw)] h-[100dvh] ds-modal-shell border-r border-ds-ink/14 text-ds-ink flex flex-col overflow-hidden shadow-2xl"
                      >
                        <div className="flex items-center justify-between px-4 pt-[max(0.875rem,env(safe-area-inset-top))] pb-3 border-b border-ds-ink/10 shrink-0">
                          <span className="font-display text-sm font-semibold text-ds-ink">
                            검색 필터
                          </span>
                          <button
                            type="button"
                            onClick={() => setMobileFilterOpen(false)}
                            aria-label="필터 닫기"
                            className="w-9 h-9 -mr-1 rounded-xl flex items-center justify-center text-ds-ink/80 hover:text-ds-ink hover:bg-ds-ink/12 cursor-pointer transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                        <div
                          data-scroll-area
                          className="flex-1 min-h-0 overflow-y-auto mr-scroll pb-[max(1.25rem,env(safe-area-inset-bottom))]"
                        >
                          {renderFilterContent()}
                        </div>
                      </motion.div>
                      <div
                        className="flex-1"
                        onClick={() => setMobileFilterOpen(false)}
                      />
                    </motion.div>
                  )}
                </AnimatePresence>,
                document.body
              )}

            {/* 2. CENTER RESULTS LIST */}
            <main className="flex-1 min-w-0 h-full flex flex-col overflow-hidden">
              {/* Results Toolbar */}
              <div className="px-4 sm:px-6 py-3 border-b border-ds-ink/10 flex flex-wrap items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-semibold text-ds-ink tabular-nums">
                    검색 결과 {filteredDocs.length}건
                  </span>
                  {searchFilter.query.trim() && (
                    <span className="text-ds-ink/55 truncate max-w-[200px] sm:max-w-[280px]">
                      · &lsquo;{searchFilter.query.trim()}&rsquo;
                    </span>
                  )}
                  {(activeFilterCount > 0 || searchFilter.query.trim()) && (
                    <button
                      type="button"
                      onClick={handleResetAllFilters}
                      className="text-[11px] ds-accent-text hover:underline font-medium cursor-pointer ml-1"
                    >
                      초기화
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-1.5 sm:gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSearchFilter({
                        favoritesOnly: !searchFilter.favoritesOnly,
                      })
                    }
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap border ${
                      searchFilter.favoritesOnly
                        ? 'bg-status-warning/18 border-status-warning/45 text-ds-ink'
                        : 'bg-ds-ink/[0.06] hover:bg-ds-ink/[0.12] border-transparent text-ds-ink/75'
                    }`}
                  >
                    <Star
                      className={`w-3 h-3 ${
                        searchFilter.favoritesOnly
                          ? 'text-status-warning fill-status-warning'
                          : 'text-status-warning'
                      }`}
                    />
                    <span>즐겨찾기만</span>
                  </button>

                  <div className="bg-ds-ink/[0.05] border border-ds-border-subtle p-0.5 rounded-lg flex items-center gap-0.5">
                    {(
                      [
                        { id: 'latest', label: '최신순' },
                        { id: 'title', label: '제목순' },
                        { id: 'permission', label: '권한순' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSortBy(opt.id)}
                        className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          sortBy === opt.id
                            ? 'ds-surface-card-active text-ds-ink shadow-xs'
                            : 'text-ds-ink/65 hover:text-ds-ink'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>

                  {/* Summary / List View Mode Toggle */}
                  <div
                    role="group"
                    aria-label="검색 결과 보기 방식"
                    className="bg-ds-ink/[0.05] border border-ds-border-subtle p-0.5 rounded-lg flex items-center gap-0.5 shrink-0"
                  >
                    <button
                      type="button"
                      onClick={() => setResultViewMode('summary')}
                      aria-pressed={resultViewMode === 'summary'}
                      aria-label="요약 보기"
                      title="요약 보기"
                      className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                        resultViewMode === 'summary'
                          ? 'ds-surface-card-active text-ds-ink shadow-xs'
                          : 'text-ds-ink/60 hover:text-ds-ink'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setResultViewMode('list')}
                      aria-pressed={resultViewMode === 'list'}
                      aria-label="리스트 보기"
                      title="리스트 보기"
                      className={`w-6 h-6 rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                        resultViewMode === 'list'
                          ? 'ds-surface-card-active text-ds-ink shadow-xs'
                          : 'text-ds-ink/60 hover:text-ds-ink'
                      }`}
                    >
                      <List className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>

              {/* High-Density Scannable Document Rows — Summary View OR Compact List/Table View */}
              <div
                data-scroll-area
                className={`flex-1 min-h-0 overflow-y-auto mr-scroll ${
                  resultViewMode === 'list'
                    ? 'px-0 sm:px-3 py-1'
                    : 'divide-y divide-ds-border-subtle px-2.5 sm:px-6 py-1.5'
                }`}
              >
                {filteredDocs.length > 0 ? (
                  resultViewMode === 'list' ? (
                    <>
                      {/* Mobile Compact List (< md) */}
                      <div className="md:hidden divide-y divide-ds-border-subtle px-2">
                        {filteredDocs.map((doc) => {
                          const isFav = favoriteDocIds.includes(doc.id);
                          const isSelected = previewDoc?.id === doc.id;
                          const docPerm =
                            PERMISSION_LEVELS.find(
                              (p) => p.level === doc.minPermission
                            ) ?? PERMISSION_LEVELS[0];
                          return (
                            <div
                              key={doc.id}
                              onClick={() => setPreviewDocId(doc.id)}
                              onDoubleClick={() => onSelectDocument(doc)}
                              className={`py-2 px-2 rounded-lg transition-colors flex items-center gap-2 cursor-pointer ${
                                isSelected
                                  ? 'bg-ds-accent/[0.11] ring-1 ring-inset ring-ds-accent/25'
                                  : 'hover:bg-ds-ink/[0.05]'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleFavorite(doc.id);
                                }}
                                aria-label={isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                                className="p-0.5 rounded hover:bg-ds-ink/12 cursor-pointer shrink-0"
                              >
                                <Star
                                  className={`w-3.5 h-3.5 ${
                                    isFav
                                      ? 'text-status-warning fill-status-warning'
                                      : 'text-ds-ink/35'
                                  }`}
                                />
                              </button>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <span className="px-1.5 py-0.5 rounded bg-ds-ink/[0.07] text-[9.5px] font-mono font-semibold text-ds-ink/75 shrink-0 leading-none">
                                    {doc.fileFormat}
                                  </span>
                                  <span className="text-[12.5px] font-semibold text-ds-ink truncate">
                                    {highlightText(doc.title, searchFilter.query)}
                                  </span>
                                </div>
                                <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-ds-ink/58 tabular-nums truncate">
                                  <span className="truncate">{doc.docType}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="shrink-0">{doc.author}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="shrink-0">{doc.date}</span>
                                  <span aria-hidden="true">·</span>
                                  <span
                                    className="font-semibold shrink-0"
                                    style={{ color: docPerm.swatch }}
                                  >
                                    Lv.{doc.minPermission}
                                  </span>
                                </div>
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSelectDocument(doc);
                                }}
                                aria-label={`${doc.title} 열기`}
                                className="w-7 h-7 rounded-lg bg-ds-ink/[0.06] hover:bg-ds-accent/20 text-ds-ink/75 flex items-center justify-center shrink-0 cursor-pointer"
                              >
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {/* Desktop Compact Table (md+) */}
                      <div className="hidden md:block w-full overflow-x-auto mr-scroll">
                        <table className="w-full table-fixed border-collapse text-left text-xs">
                          <thead className="sticky top-0 z-20 ds-modal-shell border-b border-ds-border-subtle text-[11px] text-ds-ink/60">
                            <tr>
                              <th className="py-2 pl-2.5 pr-1 w-8 font-medium" aria-label="즐겨찾기" />
                              <th className="py-2 px-1.5 font-semibold">문서명</th>
                              <th className="py-2 px-1.5 w-[56px] font-semibold">형식</th>
                              <th className="hidden 2xl:table-cell py-2 px-1.5 w-[92px] font-semibold">문서 유형</th>
                              <th className="hidden 2xl:table-cell py-2 px-1.5 w-[64px] font-semibold">게시자</th>
                              <th className="py-2 px-1.5 w-[82px] font-semibold">등록일</th>
                              <th className="py-2 pl-1 pr-2.5 w-[58px] text-right font-semibold">권한</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-ds-border-subtle">
                            {filteredDocs.map((doc) => {
                              const isFav = favoriteDocIds.includes(doc.id);
                              const isSelected = previewDoc?.id === doc.id;
                              const docPerm =
                                PERMISSION_LEVELS.find(
                                  (p) => p.level === doc.minPermission
                                ) ?? PERMISSION_LEVELS[0];
                              return (
                                <tr
                                  key={doc.id}
                                  onClick={() => setPreviewDocId(doc.id)}
                                  onDoubleClick={() => onSelectDocument(doc)}
                                  className={`group transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-ds-accent/[0.11]'
                                      : 'hover:bg-ds-ink/[0.05]'
                                  }`}
                                >
                                  <td className="py-2 pl-2.5 pr-1">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onToggleFavorite(doc.id);
                                      }}
                                      aria-label={isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                                      className="p-0.5 rounded hover:bg-ds-ink/12 cursor-pointer"
                                    >
                                      <Star
                                        className={`w-3.5 h-3.5 transition-colors ${
                                          isFav
                                            ? 'text-status-warning fill-status-warning'
                                            : 'text-ds-ink/35 group-hover:text-ds-ink/65'
                                        }`}
                                      />
                                    </button>
                                  </td>
                                  <td className="py-2 px-1.5 min-w-0">
                                    <div className="font-semibold text-ds-ink group-hover:text-ds-accent-text truncate transition-colors">
                                      {highlightText(doc.title, searchFilter.query)}
                                    </div>
                                    <div className="2xl:hidden text-[10.5px] text-ds-ink/50 truncate mt-0.5">
                                      {doc.docType} · {doc.author}
                                    </div>
                                  </td>
                                  <td className="py-2 px-1.5 whitespace-nowrap">
                                    <span className="px-1.5 py-0.5 rounded bg-ds-ink/[0.07] text-[10px] font-mono font-semibold text-ds-ink/75">
                                      {doc.fileFormat}
                                    </span>
                                  </td>
                                  <td className="hidden 2xl:table-cell py-2 px-1.5 text-ds-ink/75 truncate">
                                    {doc.docType}
                                  </td>
                                  <td className="hidden 2xl:table-cell py-2 px-1.5 text-ds-ink/70 truncate">
                                    {highlightText(doc.author, searchFilter.query)}
                                  </td>
                                  <td className="py-2 px-1.5 text-ds-ink/65 text-[11px] tabular-nums whitespace-nowrap">
                                    {doc.date}
                                  </td>
                                  <td className="py-2 pl-1 pr-2.5 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center justify-end gap-1">
                                      <span
                                        className="text-[11px] font-semibold tabular-nums group-hover:hidden"
                                        style={{ color: docPerm.swatch }}
                                      >
                                        Lv.{doc.minPermission}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onSelectDocument(doc);
                                        }}
                                        aria-label={`${doc.title} 열기`}
                                        className="hidden group-hover:inline-flex group-focus-within:inline-flex px-1.5 py-0.5 rounded bg-ds-ink/[0.08] hover:bg-ds-accent/20 text-[10.5px] font-semibold text-ds-ink/85 items-center gap-0.5 cursor-pointer"
                                      >
                                        <span>열기</span>
                                        <ArrowUpRight className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  ) : (
                  filteredDocs.map((doc) => {
                    const isFav = favoriteDocIds.includes(doc.id);
                    const isSelected = previewDoc?.id === doc.id;
                    const docPerm =
                      PERMISSION_LEVELS.find(
                        (p) => p.level === doc.minPermission
                      ) ?? PERMISSION_LEVELS[0];

                    return (
                      <div
                        key={doc.id}
                        onClick={() => setPreviewDocId(doc.id)}
                        onDoubleClick={() => onSelectDocument(doc)}
                        className={`py-2.5 sm:py-3 px-2.5 sm:px-3 rounded-xl transition-colors flex items-start gap-2.5 cursor-pointer group ${
                          isSelected
                            ? 'bg-ds-accent/[0.11] ring-1 ring-inset ring-ds-accent/25'
                            : 'hover:bg-ds-ink/[0.05]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleFavorite(doc.id);
                          }}
                          aria-label={
                            isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'
                          }
                          className="mt-0.5 p-1 rounded-md hover:bg-ds-ink/12 cursor-pointer shrink-0"
                        >
                          <Star
                            className={`w-3.5 h-3.5 transition-colors ${
                              isFav
                                ? 'text-status-warning fill-status-warning'
                                : 'text-ds-ink/35 group-hover:text-ds-ink/65'
                            }`}
                          />
                        </button>

                        <div className="min-w-0 flex-1 flex flex-col gap-1">
                          {/* Row 1: Full-width Title + Format Badge + Desktop Permission/Date */}
                          <div className="flex items-center justify-between gap-2 min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0 flex-1">
                              <h3 className="text-[13.5px] sm:text-[14px] font-semibold text-ds-ink group-hover:text-ds-accent-text transition-colors truncate leading-snug">
                                {highlightText(doc.title, searchFilter.query)}
                              </h3>
                              <span className="px-1.5 py-0.5 rounded bg-ds-ink/[0.07] text-[10px] font-mono font-semibold text-ds-ink/70 shrink-0 leading-none">
                                {doc.fileFormat}
                              </span>
                            </div>

                            <div className="hidden sm:flex items-center gap-2 text-[11px] text-ds-ink/65 tabular-nums shrink-0">
                              <span
                                className="font-semibold"
                                style={{ color: docPerm.swatch }}
                              >
                                Lv.{doc.minPermission}
                              </span>
                              <span aria-hidden="true" className="text-ds-ink/30">·</span>
                              <span>{doc.date}</span>
                            </div>
                          </div>

                          {/* Row 2: Content Excerpt */}
                          <p className="text-xs text-ds-ink/70 line-clamp-1 leading-relaxed">
                            {highlightText(doc.content, searchFilter.query)}
                          </p>

                          {/* Row 3: Unified Scannable Metadata + Contextual Open Action */}
                          <div className="flex items-center justify-between gap-2 pt-0.5">
                            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] text-ds-ink/60 tabular-nums min-w-0">
                              <span className="font-medium text-ds-ink/75 whitespace-nowrap">
                                {doc.docType}
                              </span>
                              <span aria-hidden="true" className="text-ds-ink/30">·</span>
                              <span className="whitespace-nowrap">
                                {highlightText(doc.author, searchFilter.query)}
                              </span>
                              <span aria-hidden="true" className="text-ds-ink/30">·</span>
                              <span className="whitespace-nowrap">{doc.department}</span>
                              <span aria-hidden="true" className="hidden sm:inline text-ds-ink/30">·</span>
                              <span className="hidden sm:inline font-mono text-[10.5px] text-ds-ink/55 whitespace-nowrap">
                                {doc.docCode}
                              </span>
                              <span aria-hidden="true" className="sm:hidden text-ds-ink/30">·</span>
                              <span
                                className="sm:hidden font-semibold whitespace-nowrap"
                                style={{ color: docPerm.swatch }}
                              >
                                Lv.{doc.minPermission}
                              </span>
                              <span aria-hidden="true" className="sm:hidden text-ds-ink/30">·</span>
                              <span className="sm:hidden whitespace-nowrap">{doc.date}</span>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectDocument(doc);
                              }}
                              className={`px-2 py-0.5 rounded-md bg-ds-ink/[0.07] hover:bg-ds-accent/20 hover:text-ds-ink text-[11px] font-semibold text-ds-ink/80 inline-flex items-center gap-0.5 transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                                isSelected
                                  ? 'opacity-100'
                                  : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
                              }`}
                            >
                              <span>열기</span>
                              <ArrowUpRight className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                  )
                ) : (
                  <div className="h-full min-h-[280px] flex flex-col items-center justify-center gap-3 text-center py-12">
                    <FileText className="w-8 h-8 text-ds-ink/35" />
                    <div className="flex flex-col gap-1">
                      <p className="text-sm font-semibold text-ds-ink/80">
                        조건에 맞는 문서를 찾을 수 없습니다
                      </p>
                      <p className="text-xs text-ds-ink/55">
                        검색어를 변경하거나 적용된 필터를 초기화해 보세요.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetAllFilters}
                      className="mt-1 px-4 py-2 rounded-xl ds-btn-solid text-xs font-semibold cursor-pointer"
                    >
                      검색 조건 초기화
                    </button>
                  </div>
                )}
              </div>
            </main>

            {/* 3. RIGHT INLINE DOCUMENT PREVIEW INSPECTOR (Desktop xl+) */}
            <aside
              data-scroll-area
              className="hidden xl:flex flex-col w-[380px] 2xl:w-[420px] shrink-0 h-full overflow-y-auto mr-scroll border-l border-ds-ink/12 p-6 gap-5"
            >
              {previewDoc ? (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className="text-[11px] font-mono text-ds-ink/55 tabular-nums">
                        {previewDoc.docCode} · {previewDoc.fileFormat} ·{' '}
                        {previewDoc.fileSize}
                      </span>
                      <h2 className="font-display text-base font-bold text-ds-ink leading-snug">
                        {previewDoc.title}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(previewDoc.id)}
                      aria-label="즐겨찾기 전환"
                      className="p-2 rounded-xl bg-ds-ink/8 hover:bg-ds-ink/14 transition-colors cursor-pointer shrink-0"
                    >
                      <Star
                        className={`w-4 h-4 ${
                          favoriteDocIds.includes(previewDoc.id)
                            ? 'text-status-warning fill-status-warning'
                            : 'text-ds-ink/55'
                        }`}
                      />
                    </button>
                  </div>

                  {/* Clean Metadata Table */}
                  <div className="grid grid-cols-2 gap-x-4 gap-y-3 py-4 border-y border-ds-ink/10 text-xs">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10.5px] text-ds-ink/50 flex items-center gap-1">
                        <FileText className="w-3 h-3" /> 문서 유형
                      </span>
                      <span className="font-medium text-ds-ink">
                        {previewDoc.docType}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10.5px] text-ds-ink/50 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> 등록일
                      </span>
                      <span className="font-medium text-ds-ink tabular-nums">
                        {previewDoc.date}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10.5px] text-ds-ink/50 flex items-center gap-1">
                        <User className="w-3 h-3" /> 게시자
                      </span>
                      <span className="font-medium text-ds-ink">
                        {previewDoc.author}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[10.5px] text-ds-ink/50 flex items-center gap-1">
                        <Users className="w-3 h-3" /> 담당 부서
                      </span>
                      <span className="font-medium text-ds-ink">
                        {previewDoc.department}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 col-span-2">
                      <span className="text-[10.5px] text-ds-ink/50 flex items-center gap-1">
                        <Building2 className="w-3 h-3" /> 귀속 본부
                      </span>
                      <span className="font-medium text-ds-ink">
                        {previewDoc.division}
                      </span>
                    </div>
                    <div className="flex flex-col gap-0.5 col-span-2">
                      <span className="text-[10.5px] text-ds-ink/50 flex items-center gap-1">
                        <FolderKanban className="w-3 h-3" /> 프로젝트
                      </span>
                      <span className="font-medium text-ds-ink">
                        {previewDoc.project?.trim() ? previewDoc.project : '-'}
                      </span>
                    </div>
                  </div>

                  {/* Executive Summary */}
                  <div className="flex flex-col gap-1.5">
                    <span className="text-[11px] font-semibold text-ds-ink/70">
                      문서 요약
                    </span>
                    <p className="text-xs text-ds-ink/80 leading-relaxed">
                      {previewDoc.summary}
                    </p>
                  </div>

                  {/* First Section Excerpt */}
                  {previewDoc.previewSections[0] && (
                    <div className="flex flex-col gap-1.5 pt-3 border-t border-ds-ink/10">
                      <span className="text-[11px] font-semibold text-ds-ink/70">
                        {previewDoc.previewSections[0].heading}
                      </span>
                      <p className="text-xs text-ds-ink/70 leading-relaxed">
                        {previewDoc.previewSections[0].body}
                      </p>
                    </div>
                  )}

                  <div className="mt-auto pt-4">
                    <button
                      type="button"
                      onClick={() => onSelectDocument(previewDoc)}
                      className="ds-btn-accent w-full py-2.5 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-sm"
                    >
                      <span>문서 상세 · 원문 보기</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center text-xs text-ds-ink/50 gap-2">
                  <FileText className="w-6 h-6 opacity-50" />
                  <span>문서를 선택하면 요약 정보가 표시됩니다.</span>
                </div>
              )}
            </aside>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
