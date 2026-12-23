import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { DSDropdown } from './ui/DesignSystem';
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpToLine,
  BookOpen,
  Building2,
  Calendar,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsRight,
  ChevronUp,
  Columns2,
  Download,
  File,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  GitBranch,
  Hand,
  HardDrive,
  Highlighter,
  ImagePlus,
  Info,
  LayoutGrid,
  Minus,
  MousePointer2,
  PanelBottom,
  PanelLeft,
  PenTool,
  Plus,
  Presentation,
  Printer,
  RotateCcw,
  RotateCw,
  ScanText,
  Search,
  Shield,
  ShieldAlert,
  Star,
  Trash2,
  Type,
  Undo2,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  ArchiveDocument,
  DocumentFileFormat,
  DocumentRevision,
  getDocumentTypes,
  PERMISSION_LEVELS,
} from '../types/bedroom';
import type { SlideItem } from '../data/slides';
import {
  buildPptxDeckPages,
  buildSheetPages,
  EditToolType,
  MiniPageThumb,
  PageAnnotation,
  PreviewPageItem,
  RenderedDocumentPage,
  StampPreset,
} from './DocumentPageCanvas';

interface DocumentDetailModalProps {
  document: ArchiveDocument | null;
  slides?: SlideItem[];
  isFavorite: boolean;
  onToggleFavorite: (docId: string) => void;
  onClose: () => void;
  elevated?: boolean;
}

const FORMAT_STYLE: Record<
  DocumentFileFormat,
  { label: string; badgeClass: string }
> = {
  PDF: {
    label: 'PDF',
    badgeClass: 'ds-badge-danger',
  },
  XLSX: {
    label: 'Excel (XLSX)',
    badgeClass: 'ds-badge-success',
  },
  HWP: {
    label: '한글 (HWP)',
    badgeClass: 'ds-badge-info',
  },
  DOCX: {
    label: 'Word (DOCX)',
    badgeClass: 'ds-accent-badge',
  },
  PPTX: {
    label: 'PowerPoint (PPTX)',
    badgeClass: 'ds-badge-warning',
  },
};

const SLIDE_VARIANTS = {
  enter: (direction: number) => ({
    x: direction > 0 ? '100%' : '-100%',
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? '-100%' : '100%',
    opacity: 0,
  }),
};

const EDIT_COLOR_SWATCHES = [
  { id: 'amber', label: '노랑', value: '#f59e0b' },
  { id: 'emerald', label: '초록', value: '#10b981' },
  { id: 'rose', label: '분홍', value: '#e11d48' },
  { id: 'sky', label: '파랑', value: '#0284c7' },
];

const STAMP_PRESETS: StampPreset[] = ['승인', '검토 완료', '기밀', '확인 필요'];

type ScrollMode = 'paged' | 'vertical' | 'horizontal';
type SpreadMode = 'none' | 'odd' | 'even';

function getPageSearchHaystack(page: PreviewPageItem): string {
  if (page.kind === 'slide') {
    return [
      page.label,
      page.slide.title,
      page.slide.subtitle,
      page.slide.equipment,
      page.slide.client,
      ...page.slide.bullets,
    ]
      .join(' ')
      .toLowerCase();
  }
  const tableText = page.section.table
    ? [
        ...page.section.table.headers,
        ...page.section.table.rows.flat(),
      ].join(' ')
    : '';
  return [
    page.label,
    page.section.heading,
    page.section.body,
    page.accentQuote ?? '',
    tableText,
  ]
    .join(' ')
    .toLowerCase();
}

export const DocumentDetailModal: React.FC<DocumentDetailModalProps> = ({
  document: doc,
  slides = [],
  isFavorite,
  onToggleFavorite,
  onClose,
}) => {
  // Core Reader & Edit Modes (In-place, no popups!)
  const [readerMode, setReaderMode] = useState<'normal' | 'edit'>('normal');
  const [spreadMode, setSpreadMode] = useState<SpreadMode>('even');
  const [scrollMode, setScrollMode] = useState<ScrollMode>('paged');
  const [isGridOverview, setIsGridOverview] = useState<boolean>(false);
  const [isPresentationMode, setIsPresentationMode] = useState<boolean>(false);
  const [showInfoSidebar, setShowInfoSidebar] = useState<boolean>(true);
  const [showFilmstrip, setShowFilmstrip] = useState<boolean>(true);
  const [moreMenuOpen, setMoreMenuOpen] = useState<boolean>(false);

  // Zoom, Rotation, Page Navigation, 3D Flip Animation
  const [zoom, setZoom] = useState<number>(100);
  const [zoomPreset, setZoomPreset] = useState<string>('auto');
  const [rotation, setRotation] = useState<number>(0);
  const [activePageIdx, setActivePageIdx] = useState<number>(0);
  const [pageInputValue, setPageInputValue] = useState<string>('1');
  const [flipState, setFlipState] = useState<{
    key: number;
    direction: 1 | -1;
  } | null>(null);
  const flipTimerRef = useRef<number | null>(null);

  // In-Document Find Search
  const [findOpen, setFindOpen] = useState<boolean>(false);
  const [findQuery, setFindQuery] = useState<string>('');
  const [findCursor, setFindCursor] = useState<number>(0);
  const findInputRef = useRef<HTMLInputElement>(null);

  // Edit-Mode Tools & Annotations (per pageNumber)
  const [activeTool, setActiveTool] = useState<EditToolType>('select');
  const [activeColor, setActiveColor] = useState<string>(
    EDIT_COLOR_SWATCHES[0].value
  );
  const [activeStamp, setActiveStamp] = useState<StampPreset>('승인');
  const [customStampUrl, setCustomStampUrl] = useState<string | null>(null);
  const [annotationsByPage, setAnnotationsByPage] = useState<
    Record<number, PageAnnotation[]>
  >({});
  const stampFileInputRef = useRef<HTMLInputElement>(null);

  // Hand-Tool Panning
  const previewScrollRef = useRef<HTMLDivElement>(null);
  const panStateRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    scrollLeft: number;
    scrollTop: number;
  }>({ active: false, startX: 0, startY: 0, scrollLeft: 0, scrollTop: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);

  // Thumbnail auto-scroll refs & More menu outside click
  const thumbRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const moreMenuRef = useRef<HTMLDivElement>(null);

  // Download feedback
  const [downloaded, setDownloaded] = useState<boolean>(false);

  // Revision history state (always defaults to latest = index 0)
  const [activeRevisionIdx, setActiveRevisionIdx] = useState<number>(0);
  const [revisionDropdownOpen, setRevisionDropdownOpen] =
    useState<boolean>(false);

  // Mobile single-focus fold/unfold state (default: preview collapsed, focus on 문서 정보)
  const [mobilePreviewExpanded, setMobilePreviewExpanded] =
    useState<boolean>(false);

  // Left panel slide state: 'info' (default) <-> 'extracted'
  const [leftPaneView, setLeftPaneView] = useState<'info' | 'extracted'>(
    'info'
  );
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [openEvidenceKeys, setOpenEvidenceKeys] = useState<string[]>([]);

  // Reset per-document state on doc change
  useEffect(() => {
    setReaderMode('normal');
    setSpreadMode(doc?.fileFormat === 'PPTX' ? 'none' : 'even');
    setScrollMode('paged');
    setIsGridOverview(false);
    setIsPresentationMode(false);
    setMoreMenuOpen(false);
    setZoom(100);
    setZoomPreset('auto');
    setRotation(0);
    setActivePageIdx(0);
    setPageInputValue('1');
    setFlipState(null);
    setFindOpen(false);
    setFindQuery('');
    setFindCursor(0);
    setActiveTool('select');
    setAnnotationsByPage({});
    setCustomStampUrl(null);
    setDownloaded(false);
    setActiveRevisionIdx(0);
    setRevisionDropdownOpen(false);
    setMobilePreviewExpanded(false);
    setLeftPaneView('info');
    setSlideDirection(1);
    const firstEvidenceKey = doc?.extractedInfo?.fields.find(
      (f) => f.evidence && !f.noEvidence
    )?.key;
    setOpenEvidenceKeys(firstEvidenceKey ? [firstEvidenceKey] : []);
  }, [doc?.id, doc?.fileFormat]);

  useEffect(() => {
    setActivePageIdx(0);
    setPageInputValue('1');
  }, [activeRevisionIdx]);

  // Close More Menu on outside click
  useEffect(() => {
    if (!moreMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (
        moreMenuRef.current &&
        !moreMenuRef.current.contains(e.target as Node)
      ) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown, true);
    return () =>
      document.removeEventListener('pointerdown', onPointerDown, true);
  }, [moreMenuOpen]);

  const resolvedRevisions = useMemo<DocumentRevision[]>(() => {
    if (!doc) return [];
    if (doc.revisions && doc.revisions.length > 0) {
      return doc.revisions;
    }
    return [
      {
        version: 'v1',
        fileName: doc.fileName,
        author: doc.author,
        date: doc.date,
        fileSize: doc.fileSize,
      },
    ];
  }, [doc]);

  const activeRevision =
    resolvedRevisions[activeRevisionIdx] ?? resolvedRevisions[0];
  const hasRevisionHistory = resolvedRevisions.length > 1;
  const isViewingLatest = activeRevisionIdx === 0;
  const hasExtractedInfo = Boolean(
    doc?.extractedInfo && doc.extractedInfo.fields.length > 0
  );

  const linkedSlides = useMemo<SlideItem[]>(() => {
    if (!doc || doc.fileFormat !== 'PPTX' || slides.length === 0) return [];
    const idSet = new Set(doc.sourceSlideIds ?? []);
    return slides.filter(
      (s) => idSet.has(s.id) || s.fileName === doc.fileName
    );
  }, [doc, slides]);

  const previewPages = useMemo<PreviewPageItem[]>(() => {
    if (!doc || !activeRevision) return [];
    const perm =
      PERMISSION_LEVELS.find((p) => p.level === doc.minPermission) ??
      PERMISSION_LEVELS[0];
    if (doc.fileFormat === 'PPTX') {
      return buildPptxDeckPages(doc, linkedSlides, activeRevision);
    }
    return buildSheetPages(
      doc,
      activeRevision,
      `Lv.${doc.minPermission} (${perm.colorNameKo})`
    );
  }, [doc, activeRevision, linkedSlides]);

  const totalPages = previewPages.length;
  const safePageIdx = Math.min(activePageIdx, Math.max(0, totalPages - 1));

  // Compute current 2-page spread pair (or single page)
  const visiblePair = useMemo<{
    left: PreviewPageItem | null;
    right: PreviewPageItem | null;
    isSpread: boolean;
  }>(() => {
    if (totalPages === 0) {
      return { left: null, right: null, isSpread: false };
    }
    if (spreadMode === 'none' || scrollMode !== 'paged' || totalPages === 1) {
      return {
        left: previewPages[safePageIdx] ?? null,
        right: null,
        isSpread: false,
      };
    }

    if (spreadMode === 'odd') {
      // Classic book: Page 1 alone on right, then [2,3], [4,5], ...
      if (safePageIdx === 0) {
        return { left: null, right: previewPages[0], isSpread: true };
      }
      const leftIdx = safePageIdx % 2 === 1 ? safePageIdx : safePageIdx - 1;
      return {
        left: previewPages[leftIdx] ?? null,
        right: previewPages[leftIdx + 1] ?? null,
        isSpread: true,
      };
    }

    // Even spread (default 2-page): [1,2], [3,4], [5,6]
    const leftIdx = safePageIdx % 2 === 0 ? safePageIdx : safePageIdx - 1;
    return {
      left: previewPages[leftIdx] ?? null,
      right: previewPages[leftIdx + 1] ?? null,
      isSpread: true,
    };
  }, [previewPages, safePageIdx, spreadMode, scrollMode, totalPages]);

  const stepSize =
    scrollMode === 'paged' && spreadMode !== 'none' ? 2 : 1;

  const triggerFlipNavigation = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(totalPages - 1, targetIdx));
    if (clamped === safePageIdx) return;
    const dir: 1 | -1 = clamped > safePageIdx ? 1 : -1;

    if (scrollMode === 'paged' && !isGridOverview) {
      if (flipTimerRef.current !== null) {
        window.clearTimeout(flipTimerRef.current);
      }
      setFlipState({ key: Date.now(), direction: dir });
      flipTimerRef.current = window.setTimeout(() => {
        setFlipState(null);
        flipTimerRef.current = null;
      }, 420);
    }

    setActivePageIdx(clamped);
    setPageInputValue(String(clamped + 1));
  };

  const handleNextPage = () => {
    if (spreadMode === 'odd' && scrollMode === 'paged' && safePageIdx === 0) {
      triggerFlipNavigation(1);
      return;
    }
    triggerFlipNavigation(safePageIdx + stepSize);
  };

  const handlePrevPage = () => {
    if (spreadMode === 'odd' && scrollMode === 'paged' && safePageIdx <= 2) {
      triggerFlipNavigation(0);
      return;
    }
    triggerFlipNavigation(safePageIdx - stepSize);
  };

  const canGoPrev = safePageIdx > 0;
  const canGoNext =
    visiblePair.isSpread && visiblePair.right
      ? visiblePair.right.pageNumber < totalPages
      : safePageIdx < totalPages - 1;

  // In-document Find Matches
  const findMatchedPageIndices = useMemo<number[]>(() => {
    const q = findQuery.trim().toLowerCase();
    if (!q) return [];
    const matches: number[] = [];
    previewPages.forEach((p, idx) => {
      if (getPageSearchHaystack(p).includes(q)) {
        matches.push(idx);
      }
    });
    return matches;
  }, [findQuery, previewPages]);

  useEffect(() => {
    setFindCursor(0);
    if (findMatchedPageIndices.length > 0) {
      const firstMatch = findMatchedPageIndices[0];
      setActivePageIdx(firstMatch);
      setPageInputValue(String(firstMatch + 1));
      setIsGridOverview(false);
    }
  }, [findQuery, findMatchedPageIndices]);

  const stepFindMatch = (delta: 1 | -1) => {
    if (findMatchedPageIndices.length === 0) return;
    const nextCursor =
      (findCursor + delta + findMatchedPageIndices.length) %
      findMatchedPageIndices.length;
    setFindCursor(nextCursor);
    triggerFlipNavigation(findMatchedPageIndices[nextCursor]);
  };

  // Keyboard shortcuts
  useEffect(() => {
    if (!doc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';

      if (e.key === 'Escape') {
        if (isPresentationMode) {
          setIsPresentationMode(false);
        } else if (moreMenuOpen) {
          setMoreMenuOpen(false);
        } else if (findOpen) {
          setFindOpen(false);
          setFindQuery('');
        } else if (isGridOverview) {
          setIsGridOverview(false);
        } else {
          onClose();
        }
        return;
      }

      if (isTyping) return;

      if (e.key === 'ArrowLeft' && totalPages > 1 && !isGridOverview) {
        e.preventDefault();
        handlePrevPage();
      } else if (e.key === 'ArrowRight' && totalPages > 1 && !isGridOverview) {
        e.preventDefault();
        handleNextPage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  useEffect(() => {
    setPageInputValue(String(safePageIdx + 1));
    if (scrollMode === 'paged' && previewScrollRef.current) {
      previewScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    const activeThumb = thumbRefs.current[safePageIdx];
    if (activeThumb) {
      activeThumb.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [safePageIdx, doc?.id, scrollMode]);

  // Annotation handlers
  const handleAddAnnotation = (pageNum: number, ann: PageAnnotation) => {
    setAnnotationsByPage((prev) => ({
      ...prev,
      [pageNum]: [...(prev[pageNum] ?? []), ann],
    }));
  };

  const handleUpdateAnnotation = (
    pageNum: number,
    id: string,
    patch: Partial<PageAnnotation>
  ) => {
    setAnnotationsByPage((prev) => ({
      ...prev,
      [pageNum]: (prev[pageNum] ?? []).map((item) =>
        item.id === id ? ({ ...item, ...patch } as PageAnnotation) : item
      ),
    }));
  };

  const handleDeleteAnnotation = (pageNum: number, id: string) => {
    setAnnotationsByPage((prev) => ({
      ...prev,
      [pageNum]: (prev[pageNum] ?? []).filter((item) => item.id !== id),
    }));
  };

  const activePageNumbers = useMemo<number[]>(() => {
    const nums: number[] = [];
    if (visiblePair.left) nums.push(visiblePair.left.pageNumber);
    if (visiblePair.right) nums.push(visiblePair.right.pageNumber);
    if (nums.length === 0 && previewPages[safePageIdx]) {
      nums.push(previewPages[safePageIdx].pageNumber);
    }
    return nums;
  }, [visiblePair, previewPages, safePageIdx]);

  const activeAnnotationsCount = activePageNumbers.reduce(
    (acc, n) => acc + (annotationsByPage[n]?.length ?? 0),
    0
  );

  const handleUndoLastAnnotation = () => {
    const targetPageNum = [...activePageNumbers]
      .reverse()
      .find((n) => (annotationsByPage[n]?.length ?? 0) > 0);
    if (!targetPageNum) return;
    setAnnotationsByPage((prev) => ({
      ...prev,
      [targetPageNum]: (prev[targetPageNum] ?? []).slice(0, -1),
    }));
  };

  const handleClearActivePageAnnotations = () => {
    setAnnotationsByPage((prev) => {
      const next = { ...prev };
      activePageNumbers.forEach((n) => {
        next[n] = [];
      });
      return next;
    });
  };

  const handleUploadStampImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomStampUrl(reader.result);
        setActiveTool('stamp');
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  // Hand tool panning on main viewport
  const handleViewportPointerDown = (
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (readerMode !== 'edit' || activeTool !== 'hand') return;
    const el = previewScrollRef.current;
    if (!el) return;
    panStateRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      scrollLeft: el.scrollLeft,
      scrollTop: el.scrollTop,
    };
    setIsPanning(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleViewportPointerMove = (
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if (!panStateRef.current.active) return;
    const el = previewScrollRef.current;
    if (!el) return;
    el.scrollLeft =
      panStateRef.current.scrollLeft - (e.clientX - panStateRef.current.startX);
    el.scrollTop =
      panStateRef.current.scrollTop - (e.clientY - panStateRef.current.startY);
  };

  const handleViewportPointerUp = () => {
    if (!panStateRef.current.active) return;
    panStateRef.current.active = false;
    setIsPanning(false);
  };

  const applyZoomPreset = (preset: string) => {
    setZoomPreset(preset);
    if (preset === 'auto') setZoom(100);
    else if (preset === 'fit') setZoom(92);
    else if (preset === 'width') setZoom(115);
    else {
      const num = Number(preset);
      if (!Number.isNaN(num)) setZoom(num);
    }
  };

  const goToExtractedView = () => {
    if (!hasExtractedInfo) return;
    setSlideDirection(1);
    setLeftPaneView('extracted');
  };

  const goToInfoView = () => {
    setSlideDirection(-1);
    setLeftPaneView('info');
  };

  const toggleEvidence = (key: string) => {
    setOpenEvidenceKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const handleDownload = () => {
    if (!doc || !activeRevision) return;
    const annotationSummary: string[] = [];
    Object.entries(annotationsByPage).forEach(([pageNum, list]) => {
      list.forEach((a) => {
        if (a.kind === 'text') {
          annotationSummary.push(`[${pageNum}쪽 메모] ${a.text}`);
        } else if (a.kind === 'stamp') {
          annotationSummary.push(`[${pageNum}쪽 도장] ${a.label}`);
        } else if (a.kind === 'highlight') {
          annotationSummary.push(`[${pageNum}쪽 형광펜 표시]`);
        } else if (a.kind === 'draw') {
          annotationSummary.push(`[${pageNum}쪽 펜 주석]`);
        }
      });
    });

    const lines: string[] = [
      `문서 번호: ${doc.docCode}`,
      `문서 제목: ${doc.title}`,
      `판 버전: ${activeRevision.version}${isViewingLatest ? ' (최신판)' : ' (이전판)'}`,
      `파일명: ${activeRevision.fileName} (${doc.fileFormat}, ${activeRevision.fileSize})`,
      `문서 유형: ${getDocumentTypes(doc).join(', ')}`,
      `프로젝트: ${doc.project?.trim() ? doc.project : '-'}`,
      `부서: ${doc.department}`,
      `귀속 본부: ${doc.division}`,
      `게시자: ${activeRevision.author}`,
      `등록일: ${doc.date}`,
      ...(activeRevision.date && activeRevision.date !== doc.date
        ? [`판 날짜 (${activeRevision.version}): ${activeRevision.date}`]
        : []),
      `열람 등급: Lv.${doc.minPermission} 이상`,
      '',
      '[문서 요약]',
      activeRevision.summaryOverride ?? doc.summary,
      '',
      ...doc.previewSections.flatMap((sec) => {
        const block = [`■ ${sec.heading}`, sec.body];
        if (sec.table) {
          block.push(sec.table.headers.join(' | '));
          sec.table.rows.forEach((r) => block.push(r.join(' | ')));
        }
        block.push('');
        return block;
      }),
      ...(annotationSummary.length > 0
        ? ['[편집 모드 주석 내역]', ...annotationSummary]
        : []),
    ];

    const blob = new Blob([lines.join('\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = activeRevision.fileName.replace(/\.[^.]+$/, '') + '.txt';
    window.document.body.appendChild(a);
    a.click();
    window.document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setDownloaded(true);
    window.setTimeout(() => setDownloaded(false), 2200);
  };

  return (
    <AnimatePresence>
      {doc &&
        activeRevision &&
        (() => {
          const formatStyle = FORMAT_STYLE[doc.fileFormat];
          const permConfig =
            PERMISSION_LEVELS.find((p) => p.level === doc.minPermission) ??
            PERMISSION_LEVELS[0];
          const displayedSummary =
            activeRevision.summaryOverride ?? doc.summary;
          const displayedTypes = getDocumentTypes(doc).join(' · ');
          const isEditMode = readerMode === 'edit';
          const pageUnit = doc.fileFormat === 'PPTX' ? '장' : '쪽';

          const hasDistinctRevisionDate =
            Boolean(activeRevision.date) && activeRevision.date !== doc.date;

          const metadataRows = [
            { icon: FileText, label: '문서 유형', value: displayedTypes },
            {
              icon: FolderKanban,
              label: '프로젝트',
              value: doc.project?.trim() ? doc.project : '-',
            },
            { icon: Users, label: '부서', value: doc.department },
            { icon: Building2, label: '귀속 본부', value: doc.division },
            { icon: User, label: '게시자', value: activeRevision.author },
            {
              icon: Calendar,
              label: '등록일',
              value: doc.date,
              tabular: true,
            },
            ...(hasDistinctRevisionDate
              ? [
                  {
                    icon: GitBranch,
                    label: '판 날짜',
                    value: `${activeRevision.date} (${activeRevision.version})`,
                    tabular: true,
                  },
                ]
              : []),
          ];

          const renderPageCard = (
            page: PreviewPageItem,
            side: 'left' | 'right' | 'single'
          ) => (
            <RenderedDocumentPage
              doc={doc}
              page={page}
              totalPages={totalPages}
              activeRevision={activeRevision}
              permConfig={permConfig}
              searchQuery={findQuery}
              bookSide={side}
              isEditMode={isEditMode}
              activeTool={activeTool}
              activeColor={activeColor}
              activeStamp={activeStamp}
              customStampUrl={customStampUrl}
              annotations={annotationsByPage[page.pageNumber] ?? []}
              onAddAnnotation={handleAddAnnotation}
              onUpdateAnnotation={handleUpdateAnnotation}
              onDeleteAnnotation={handleDeleteAnnotation}
            />
          );

          return (
            <motion.div
              key="doc-fullscreen-studio"
              data-ui-chrome
              role="dialog"
              aria-modal="true"
              aria-label={`${doc.title} 전체화면 문서 뷰어`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24 }}
              onPointerDown={(e) => e.stopPropagation()}
              className="fixed inset-0 z-[80] w-screen h-[100dvh] ds-modal-shell text-ds-ink flex flex-col overflow-hidden pointer-events-auto"
            >
              {/* Hidden image stamp uploader */}
              <input
                ref={stampFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadStampImage}
                className="hidden"
              />

              {/* ==================== TOP FULL-SCREEN STUDIO HEADER BAR ==================== */}
              {!isPresentationMode && (
                <header className="shrink-0 z-30 bg-ds-surface border-b border-ds-ink/12 px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 sm:gap-3">
                  {/* Left: Info Sidebar Toggle + Format Badge + Title */}
                  <div className="flex items-center gap-2 min-w-0 flex-1 lg:flex-initial lg:max-w-[34%]">
                    <button
                      type="button"
                      onClick={() => setShowInfoSidebar((prev) => !prev)}
                      title={
                        showInfoSidebar
                          ? '문서 정보 패널 숨기기'
                          : '문서 정보 패널 열기'
                      }
                      aria-pressed={showInfoSidebar}
                      className={`hidden lg:inline-flex h-9 px-2.5 rounded-xl border items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                        showInfoSidebar
                          ? 'ds-accent-badge border-ds-border-accent/40'
                          : 'bg-ds-ink/8 border-ds-ink/14 text-ds-ink/80 hover:text-ds-ink hover:bg-ds-ink/14'
                      }`}
                    >
                      <PanelLeft className="w-4 h-4 shrink-0" />
                      <span className="hidden xl:inline whitespace-nowrap">
                        문서 정보
                      </span>
                    </button>

                    <span
                      className={`hidden sm:inline-flex items-center gap-1 px-2 py-1 rounded-md text-[10.5px] font-semibold whitespace-nowrap shrink-0 ${formatStyle.badgeClass}`}
                    >
                      {doc.fileFormat === 'XLSX' ? (
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                      ) : doc.fileFormat === 'PPTX' ? (
                        <Presentation className="w-3.5 h-3.5" />
                      ) : (
                        <FileText className="w-3.5 h-3.5" />
                      )}
                      <span>{doc.fileFormat}</span>
                    </span>

                    <div className="min-w-0 flex items-center gap-1.5">
                      <h1
                        className="font-display text-[13.5px] sm:text-[15px] font-bold text-ds-ink truncate"
                        title={doc.title}
                      >
                        {doc.title}
                      </h1>
                      <span className="px-1.5 py-0.5 rounded-full bg-ds-ink/10 border border-ds-ink/12 text-[10px] font-semibold text-ds-ink/85 tabular-nums shrink-0">
                        {activeRevision.version}
                      </span>
                    </div>
                  </div>

                  {/* Center: Mode Switcher (일반 모드 | 편집 모드) + Layout Controls (1장 | 2장 | 전체 미리보기) */}
                  <div className="hidden md:flex items-center gap-2 shrink-0">
                    {/* 일반 모드 vs 편집 모드 Segmented Switch */}
                    <div
                      role="tablist"
                      aria-label="문서 보기 및 편집 모드"
                      className="ds-segment-group"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={!isEditMode}
                        onClick={() => {
                          setReaderMode('normal');
                          setActiveTool('select');
                          setMoreMenuOpen(false);
                        }}
                        className={`ds-segment-item h-8 px-3.5 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                          !isEditMode
                            ? 'ds-btn-solid shadow-xs'
                            : 'text-ds-ink/70 hover:text-ds-ink'
                        }`}
                      >
                        <BookOpen className="w-3.5 h-3.5" />
                        <span>일반 모드</span>
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isEditMode}
                        onClick={() => {
                          setReaderMode('edit');
                          setIsGridOverview(false);
                        }}
                        className={`ds-segment-item h-8 px-3.5 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                          isEditMode
                            ? 'ds-btn-accent shadow-xs'
                            : 'text-ds-ink/70 hover:text-ds-ink'
                        }`}
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>편집 모드</span>
                      </button>
                    </div>

                    {/* 1장 보기 / 2장 보기 (Book Spread) */}
                    <div className="ds-segment-group">
                      <button
                        type="button"
                        onClick={() => {
                          setSpreadMode('none');
                          setScrollMode('paged');
                          setIsGridOverview(false);
                        }}
                        title="한 장씩 보기"
                        className={`ds-segment-item h-8 px-3 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                          !isGridOverview &&
                          scrollMode === 'paged' &&
                          spreadMode === 'none'
                            ? 'bg-ds-ink/14 text-ds-ink'
                            : 'text-ds-ink/65 hover:text-ds-ink'
                        }`}
                      >
                        <File className="w-3.5 h-3.5" />
                        <span>1장</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSpreadMode('even');
                          setScrollMode('paged');
                          setIsGridOverview(false);
                        }}
                        title="두 장 책장 펼침 보기"
                        className={`ds-segment-item h-8 px-3 text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer whitespace-nowrap ${
                          !isGridOverview &&
                          scrollMode === 'paged' &&
                          spreadMode !== 'none'
                            ? 'bg-ds-ink/14 text-ds-ink'
                            : 'text-ds-ink/65 hover:text-ds-ink'
                        }`}
                      >
                        <Columns2 className="w-3.5 h-3.5" />
                        <span>2장</span>
                      </button>
                    </div>

                    {/* 전체 미리보기 (Full Document Overview Grid Toggle — Image 2) */}
                    <button
                      type="button"
                      onClick={() => setIsGridOverview((prev) => !prev)}
                      aria-pressed={isGridOverview}
                      title="문서 전체 페이지를 한눈에 미리보기"
                      className={`h-[38px] px-3.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        isGridOverview
                          ? 'ds-btn-accent border-transparent shadow-xs'
                          : 'bg-ds-ink/8 border-ds-ink/14 text-ds-ink/80 hover:text-ds-ink hover:bg-ds-ink/14'
                      }`}
                    >
                      <LayoutGrid className="w-3.5 h-3.5" />
                      <span>전체 미리보기</span>
                    </button>
                  </div>

                  {/* Right: Favorite, Download, Close */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {/* Mobile quick Mode Toggle */}
                    <button
                      type="button"
                      onClick={() => {
                        const next = isEditMode ? 'normal' : 'edit';
                        setReaderMode(next);
                        if (next === 'edit') {
                          setMobilePreviewExpanded(true);
                          setIsGridOverview(false);
                        }
                      }}
                      className={`md:hidden h-9 px-2.5 rounded-xl text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                        isEditMode ? 'ds-btn-accent' : 'ds-btn-soft'
                      }`}
                    >
                      {isEditMode ? (
                        <>
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>일반</span>
                        </>
                      ) : (
                        <>
                          <PenTool className="w-3.5 h-3.5" />
                          <span>편집</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onToggleFavorite(doc.id)}
                      aria-label={
                        isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'
                      }
                      title={isFavorite ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                      className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-all cursor-pointer shrink-0 ${
                        isFavorite
                          ? 'ds-badge-warning'
                          : 'bg-ds-ink/8 border-ds-ink/14 text-ds-ink/65 hover:text-ds-ink hover:bg-ds-ink/15'
                      }`}
                    >
                      <Star
                        className={`w-4 h-4 ${
                          isFavorite
                            ? 'fill-status-warning text-status-warning'
                            : ''
                        }`}
                      />
                    </button>

                    <button
                      type="button"
                      onClick={handleDownload}
                      className={`h-9 px-3 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap ${
                        downloaded
                          ? 'bg-status-success text-ds-base'
                          : 'ds-btn-solid shadow-xs'
                      }`}
                    >
                      {downloaded ? (
                        <>
                          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                          <span className="hidden sm:inline">완료</span>
                        </>
                      ) : (
                        <>
                          <Download className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">다운로드</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={onClose}
                      aria-label="문서 전체화면 닫기"
                      title="닫기 (Esc)"
                      className="h-9 px-2.5 sm:px-3 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/15 text-xs font-semibold text-ds-ink flex items-center gap-1 transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                      <span className="hidden sm:inline">닫기</span>
                    </button>
                  </div>
                </header>
              )}

              {/* ==================== IN-PLACE EDIT MODE MINI-ICON TOOLBAR (IMAGE 1 — SLIDES IN DIRECTLY BELOW HEADER) ==================== */}
              <AnimatePresence initial={false}>
                {isEditMode && !isPresentationMode && (
                  <motion.div
                    key="edit-mode-inline-toolbar"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="relative z-40 shrink-0 bg-ds-surface-deep border-b border-ds-ink/14 overflow-visible"
                  >
                    <div className="px-3 sm:px-5 py-1.5 flex flex-wrap items-center justify-between gap-2">
                      {/* Left Mini-Icon Group: Cursor, Hand, Filmstrip, Search, Page Stepper */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setActiveTool('select')}
                          title="텍스트 선택 도구"
                          aria-pressed={activeTool === 'select'}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                            activeTool === 'select'
                              ? 'ds-btn-accent'
                              : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                          }`}
                        >
                          <MousePointer2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveTool('hand')}
                          title="손 도구 (드래그하여 화면 이동)"
                          aria-pressed={activeTool === 'hand'}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                            activeTool === 'hand'
                              ? 'ds-btn-accent'
                              : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                          }`}
                        >
                          <Hand className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setShowFilmstrip((p) => !p)}
                          title="하단 페이지 미리보기 바 토글"
                          aria-pressed={showFilmstrip}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                            showFilmstrip
                              ? 'bg-ds-ink/14 text-ds-ink'
                              : 'text-ds-ink/70 hover:text-ds-ink hover:bg-ds-ink/10'
                          }`}
                        >
                          <PanelBottom className="w-4 h-4" />
                        </button>

                        <span
                          aria-hidden="true"
                          className="w-px h-4 bg-ds-ink/15 mx-1"
                        />

                        {/* Find in Document */}
                        <button
                          type="button"
                          onClick={() => {
                            setFindOpen((prev) => {
                              const next = !prev;
                              if (next) {
                                window.setTimeout(
                                  () => findInputRef.current?.focus(),
                                  40
                                );
                              } else {
                                setFindQuery('');
                              }
                              return next;
                            });
                          }}
                          title="문서 내 찾기"
                          aria-pressed={findOpen}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                            findOpen
                              ? 'ds-btn-accent'
                              : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                          }`}
                        >
                          <Search className="w-4 h-4" />
                        </button>

                        {/* Page Prev / Next / Editable Input */}
                        <button
                          type="button"
                          disabled={!canGoPrev}
                          onClick={handlePrevPage}
                          title="이전 페이지"
                          className="w-7 h-8 rounded-lg flex items-center justify-center text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10 disabled:opacity-30 cursor-pointer"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={!canGoNext}
                          onClick={handleNextPage}
                          title="다음 페이지"
                          className="w-7 h-8 rounded-lg flex items-center justify-center text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10 disabled:opacity-30 cursor-pointer"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            const n = Number(pageInputValue);
                            if (!Number.isNaN(n) && n >= 1 && n <= totalPages) {
                              triggerFlipNavigation(n - 1);
                            } else {
                              setPageInputValue(String(safePageIdx + 1));
                            }
                          }}
                          className="flex items-center gap-1 text-xs tabular-nums"
                        >
                          <input
                            type="text"
                            inputMode="numeric"
                            value={pageInputValue}
                            onChange={(e) => setPageInputValue(e.target.value)}
                            onBlur={() => {
                              const n = Number(pageInputValue);
                              if (
                                !Number.isNaN(n) &&
                                n >= 1 &&
                                n <= totalPages
                              ) {
                                triggerFlipNavigation(n - 1);
                              } else {
                                setPageInputValue(String(safePageIdx + 1));
                              }
                            }}
                            aria-label="페이지 번호 입력"
                            className="w-10 h-7 rounded-md bg-ds-surface border border-ds-ink/18 text-center text-xs font-semibold text-ds-ink focus:outline-none focus:border-ds-accent"
                          />
                          <span className="text-ds-ink/60">/ {totalPages}</span>
                        </form>
                      </div>

                      {/* Center Mini-Icon Group: Zoom - / + / Dropdown (자동, 페이지 맞춤, %) */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setZoomPreset('custom');
                            setZoom((z) => Math.max(60, z - 10));
                          }}
                          title="축소"
                          className="w-7 h-8 rounded-lg flex items-center justify-center text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10 cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setZoomPreset('custom');
                            setZoom((z) => Math.min(160, z + 10));
                          }}
                          title="확대"
                          className="w-7 h-8 rounded-lg flex items-center justify-center text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <DSDropdown
                          size="xs"
                          value={
                            ['auto', 'fit', 'width', '75', '100', '125', '150'].includes(
                              zoomPreset
                            )
                              ? zoomPreset
                              : String(zoom)
                          }
                          onChange={applyZoomPreset}
                          ariaLabel="확대/축소 비율"
                          options={[
                            { value: 'auto', label: `자동 (${zoom}%)` },
                            { value: 'fit', label: '페이지 맞춤' },
                            { value: 'width', label: '너비 맞춤' },
                            { value: '75', label: '75%' },
                            { value: '100', label: '100%' },
                            { value: '125', label: '125%' },
                            { value: '150', label: '150%' },
                          ]}
                          className="rounded-lg min-w-[96px]"
                        />
                      </div>

                      {/* Right Mini-Icon Group: Highlighter, Text, Pen, Image/Stamp, Undo, Print, Save, More (>>) */}
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveTool((t) =>
                              t === 'highlight' ? 'select' : 'highlight'
                            )
                          }
                          title="형광펜 (페이지 위를 드래그하여 강조)"
                          aria-pressed={activeTool === 'highlight'}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                            activeTool === 'highlight'
                              ? 'ds-btn-accent'
                              : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                          }`}
                        >
                          <Highlighter className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveTool((t) =>
                              t === 'text' ? 'select' : 'text'
                            )
                          }
                          title="텍스트 주석 추가 (페이지 클릭)"
                          aria-pressed={activeTool === 'text'}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                            activeTool === 'text'
                              ? 'ds-btn-accent'
                              : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                          }`}
                        >
                          <Type className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveTool((t) =>
                              t === 'draw' ? 'select' : 'draw'
                            )
                          }
                          title="자유 그리기 (펜 주석)"
                          aria-pressed={activeTool === 'draw'}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                            activeTool === 'draw'
                              ? 'ds-btn-accent'
                              : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                          }`}
                        >
                          <PenTool className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveTool((t) =>
                              t === 'stamp' ? 'select' : 'stamp'
                            )
                          }
                          title="도장 / 이미지 삽입 (페이지 클릭)"
                          aria-pressed={activeTool === 'stamp'}
                          className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                            activeTool === 'stamp'
                              ? 'ds-btn-accent'
                              : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                          }`}
                        >
                          <ImagePlus className="w-4 h-4" />
                        </button>

                        {/* Contextual Color Swatches / Stamp Selector when an annotation tool is active */}
                        {(activeTool === 'highlight' ||
                          activeTool === 'text' ||
                          activeTool === 'draw' ||
                          activeTool === 'stamp') && (
                          <div className="hidden xl:flex items-center gap-1 px-2 py-1 ml-0.5 rounded-lg bg-ds-surface border border-ds-ink/14">
                            {EDIT_COLOR_SWATCHES.map((sw) => (
                              <button
                                key={sw.id}
                                type="button"
                                onClick={() => setActiveColor(sw.value)}
                                title={sw.label}
                                className={`w-4 h-4 rounded-full transition-transform cursor-pointer ${
                                  activeColor === sw.value
                                    ? 'scale-120 ring-2 ring-ds-ink'
                                    : 'opacity-75 hover:opacity-100'
                                }`}
                                style={{ backgroundColor: sw.value }}
                              />
                            ))}
                            {activeTool === 'stamp' && (
                              <>
                                <span className="w-px h-3.5 bg-ds-ink/15 mx-0.5" />
                                {STAMP_PRESETS.map((st) => (
                                  <button
                                    key={st}
                                    type="button"
                                    onClick={() => {
                                      setCustomStampUrl(null);
                                      setActiveStamp(st);
                                    }}
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                                      !customStampUrl && activeStamp === st
                                        ? 'ds-btn-accent'
                                        : 'text-ds-ink/75 hover:bg-ds-ink/10'
                                    }`}
                                  >
                                    {st}
                                  </button>
                                ))}
                                <button
                                  type="button"
                                  onClick={() =>
                                    stampFileInputRef.current?.click()
                                  }
                                  className="px-1.5 py-0.5 rounded text-[10px] font-semibold ds-accent-text hover:underline cursor-pointer"
                                >
                                  이미지
                                </button>
                              </>
                            )}
                          </div>
                        )}

                        {activeAnnotationsCount > 0 && (
                          <>
                            <span
                              aria-hidden="true"
                              className="w-px h-4 bg-ds-ink/15 mx-0.5"
                            />
                            <button
                              type="button"
                              onClick={handleUndoLastAnnotation}
                              title="마지막 주석 실행 취소"
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10 cursor-pointer"
                            >
                              <Undo2 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={handleClearActivePageAnnotations}
                              title="현재 페이지 주석 모두 삭제"
                              className="w-8 h-8 rounded-lg flex items-center justify-center text-status-danger-text/80 hover:bg-status-danger-soft cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </>
                        )}

                        <span
                          aria-hidden="true"
                          className="w-px h-4 bg-ds-ink/15 mx-1"
                        />

                        <button
                          type="button"
                          onClick={() => window.print()}
                          title="인쇄"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10 cursor-pointer"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={handleDownload}
                          title="저장 / 다운로드"
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10 cursor-pointer"
                        >
                          <Download className="w-4 h-4" />
                        </button>

                        {/* More Menu (>> — Full Image 1 Dropdown!) */}
                        <div ref={moreMenuRef} className="relative">
                          <button
                            type="button"
                            onClick={() => setMoreMenuOpen((p) => !p)}
                            title="도구 더보기"
                            aria-expanded={moreMenuOpen}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
                              moreMenuOpen
                                ? 'ds-btn-accent'
                                : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                            }`}
                          >
                            <ChevronsRight className="w-4 h-4" />
                          </button>

                          <AnimatePresence>
                            {moreMenuOpen && (
                              <motion.div
                                initial={{ opacity: 0, y: -6, scale: 0.97 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: -6, scale: 0.97 }}
                                transition={{ duration: 0.15 }}
                                className="absolute right-0 top-full mt-1.5 z-50 w-56 rounded-xl mr-glass-card border border-ds-ink/16 shadow-2xl py-1.5 text-xs text-ds-ink"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsGridOverview(false);
                                    setIsPresentationMode(true);
                                    setMoreMenuOpen(false);
                                  }}
                                  className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-ds-ink/10 cursor-pointer text-left"
                                >
                                  <Presentation className="w-3.5 h-3.5 text-ds-ink/70" />
                                  <span>프레젠테이션 모드</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsGridOverview((p) => !p);
                                    setMoreMenuOpen(false);
                                  }}
                                  className="w-full px-3 py-2 flex items-center gap-2.5 hover:bg-ds-ink/10 cursor-pointer text-left"
                                >
                                  <LayoutGrid className="w-3.5 h-3.5 text-ds-ink/70" />
                                  <span>전체 페이지 미리보기</span>
                                </button>

                                <div className="my-1 h-px bg-ds-ink/12" />

                                <button
                                  type="button"
                                  disabled={safePageIdx === 0}
                                  onClick={() => {
                                    triggerFlipNavigation(0);
                                    setMoreMenuOpen(false);
                                  }}
                                  className="w-full px-3 py-1.5 flex items-center gap-2.5 hover:bg-ds-ink/10 disabled:opacity-40 cursor-pointer text-left"
                                >
                                  <ArrowUpToLine className="w-3.5 h-3.5 text-ds-ink/70" />
                                  <span>첫 페이지로 이동</span>
                                </button>
                                <button
                                  type="button"
                                  disabled={safePageIdx >= totalPages - 1}
                                  onClick={() => {
                                    triggerFlipNavigation(totalPages - 1);
                                    setMoreMenuOpen(false);
                                  }}
                                  className="w-full px-3 py-1.5 flex items-center gap-2.5 hover:bg-ds-ink/10 disabled:opacity-40 cursor-pointer text-left"
                                >
                                  <ArrowDownToLine className="w-3.5 h-3.5 text-ds-ink/70" />
                                  <span>마지막 페이지로 이동</span>
                                </button>

                                <div className="my-1 h-px bg-ds-ink/12" />

                                <button
                                  type="button"
                                  onClick={() =>
                                    setRotation((r) => (r + 90) % 360)
                                  }
                                  className="w-full px-3 py-1.5 flex items-center gap-2.5 hover:bg-ds-ink/10 cursor-pointer text-left"
                                >
                                  <RotateCw className="w-3.5 h-3.5 text-ds-ink/70" />
                                  <span>시계방향으로 회전</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRotation((r) => (r + 270) % 360)
                                  }
                                  className="w-full px-3 py-1.5 flex items-center gap-2.5 hover:bg-ds-ink/10 cursor-pointer text-left"
                                >
                                  <RotateCcw className="w-3.5 h-3.5 text-ds-ink/70" />
                                  <span>시계 반대방향으로 회전</span>
                                </button>

                                <div className="my-1 h-px bg-ds-ink/12" />

                                {(
                                  [
                                    { id: 'paged', label: '페이지 넘김 (책장)' },
                                    { id: 'vertical', label: '세로 스크롤' },
                                    { id: 'horizontal', label: '가로 스크롤' },
                                  ] as const
                                ).map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => {
                                      setScrollMode(opt.id);
                                      setIsGridOverview(false);
                                      setMoreMenuOpen(false);
                                    }}
                                    className={`w-full px-3 py-1.5 flex items-center justify-between gap-2 cursor-pointer text-left ${
                                      scrollMode === opt.id
                                        ? 'bg-ds-ink/14 font-semibold'
                                        : 'hover:bg-ds-ink/8'
                                    }`}
                                  >
                                    <span>{opt.label}</span>
                                    {scrollMode === opt.id && (
                                      <Check className="w-3.5 h-3.5 ds-accent-text" />
                                    )}
                                  </button>
                                ))}

                                <div className="my-1 h-px bg-ds-ink/12" />

                                {(
                                  [
                                    { id: 'none', label: '펼침 없음 (1장)' },
                                    { id: 'odd', label: '홀수 펼침 (책장)' },
                                    { id: 'even', label: '짝수 펼침 (2장)' },
                                  ] as const
                                ).map((opt) => (
                                  <button
                                    key={opt.id}
                                    type="button"
                                    onClick={() => {
                                      setSpreadMode(opt.id);
                                      setScrollMode('paged');
                                      setIsGridOverview(false);
                                      setMoreMenuOpen(false);
                                    }}
                                    className={`w-full px-3 py-1.5 flex items-center justify-between gap-2 cursor-pointer text-left ${
                                      spreadMode === opt.id &&
                                      scrollMode === 'paged'
                                        ? 'bg-ds-ink/14 font-semibold'
                                        : 'hover:bg-ds-ink/8'
                                    }`}
                                  >
                                    <span>{opt.label}</span>
                                    {spreadMode === opt.id &&
                                      scrollMode === 'paged' && (
                                        <Check className="w-3.5 h-3.5 ds-accent-text" />
                                      )}
                                  </button>
                                ))}

                                <div className="my-1 h-px bg-ds-ink/12" />

                                <button
                                  type="button"
                                  onClick={() => {
                                    setShowInfoSidebar(true);
                                    setMobilePreviewExpanded(false);
                                    setLeftPaneView('info');
                                    setMoreMenuOpen(false);
                                  }}
                                  className="w-full px-3 py-1.5 flex items-center gap-2.5 hover:bg-ds-ink/10 cursor-pointer text-left"
                                >
                                  <Info className="w-3.5 h-3.5 text-ds-ink/70" />
                                  <span>문서 속성...</span>
                                </button>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      </div>
                    </div>

                    {/* Inline Find-in-Document Bar (toggled from Search icon) */}
                    {findOpen && (
                      <div className="px-3 sm:px-5 py-2 border-t border-ds-ink/10 bg-ds-surface flex flex-wrap items-center gap-2 text-xs">
                        <Search className="w-3.5 h-3.5 text-ds-ink/55 shrink-0" />
                        <input
                          ref={findInputRef}
                          type="text"
                          value={findQuery}
                          onChange={(e) => setFindQuery(e.target.value)}
                          placeholder="문서 내 단어 검색..."
                          className="w-48 sm:w-64 h-7 rounded-lg bg-ds-surface-deep border border-ds-ink/16 px-2.5 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-accent"
                        />
                        <span className="text-[11px] text-ds-ink/60 tabular-nums">
                          {findQuery.trim()
                            ? findMatchedPageIndices.length > 0
                              ? `${findCursor + 1} / ${findMatchedPageIndices.length}쪽 일치`
                              : '일치 항목 없음'
                            : '검색어를 입력하세요'}
                        </span>
                        {findMatchedPageIndices.length > 0 && (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => stepFindMatch(-1)}
                              className="w-6 h-6 rounded-md bg-ds-ink/10 hover:bg-ds-ink/18 flex items-center justify-center cursor-pointer"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => stepFindMatch(1)}
                              className="w-6 h-6 rounded-md bg-ds-ink/10 hover:bg-ds-ink/18 flex items-center justify-center cursor-pointer"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setFindOpen(false);
                            setFindQuery('');
                          }}
                          className="ml-auto w-6 h-6 rounded-md hover:bg-ds-ink/12 flex items-center justify-center text-ds-ink/65 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ==================== MAIN EDGE-TO-EDGE WORKSPACE BODY ==================== */}
              <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
                {/* ==================== LEFT COLLAPSIBLE DOCUMENT INFO <-> EXTRACTED INFO PANEL ==================== */}
                {!isPresentationMode && (
                  <aside
                    className={`bg-ds-surface border-b lg:border-b-0 lg:border-r border-ds-ink/12 flex flex-col min-h-0 overflow-hidden transition-all duration-300 ${
                      showInfoSidebar ? 'lg:w-[376px] lg:shrink-0' : 'lg:hidden'
                    } ${mobilePreviewExpanded ? 'shrink-0 lg:flex-initial' : 'flex-1 lg:flex-initial'}`}
                  >
                    {/* Mobile Collapsed Bar for 문서 정보 */}
                    {mobilePreviewExpanded && (
                      <button
                        type="button"
                        onClick={() => setMobilePreviewExpanded(false)}
                        aria-expanded={false}
                        className="lg:hidden w-full px-4 py-2.5 flex items-center justify-between gap-2.5 text-left hover:bg-ds-ink/[0.06] transition-colors cursor-pointer shrink-0"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-display text-[13px] font-semibold text-ds-ink whitespace-nowrap">
                            문서 정보
                          </span>
                          <span className="text-[11.5px] text-ds-ink/55 truncate">
                            {displayedTypes}
                          </span>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl ds-btn-soft text-[11px] font-semibold whitespace-nowrap shrink-0">
                          <span>펼침</span>
                          <ChevronDown className="w-3.5 h-3.5" />
                        </span>
                      </button>
                    )}

                    {/* Horizontal Sliding Viewport: Slide 1 (문서 정보) <-> Slide 2 (추출 정보) */}
                    <div
                      className={`relative flex-1 min-h-0 overflow-hidden ${
                        mobilePreviewExpanded ? 'hidden lg:block' : 'block'
                      }`}
                    >
                      <AnimatePresence
                        initial={false}
                        custom={slideDirection}
                        mode="popLayout"
                      >
                        {leftPaneView === 'info' ? (
                          <motion.div
                            key="left-pane-info"
                            custom={slideDirection}
                            variants={SLIDE_VARIANTS}
                            initial="enter"
                            animate="center"
                            exit="exit"
                            transition={{
                              type: 'spring',
                              stiffness: 320,
                              damping: 30,
                            }}
                            data-scroll-area
                            className="absolute inset-0 overflow-y-auto mr-scroll px-4 sm:px-5 py-4 space-y-4"
                          >
                            {/* Document Title, Code, Size & Permission */}
                            <div>
                              <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-ds-ink/50 tabular-nums mb-1">
                                <span>{doc.docCode}</span>
                                <span className="inline-flex items-center gap-1">
                                  <HardDrive className="w-3 h-3" />
                                  {activeRevision.fileSize}
                                </span>
                              </div>
                              <h2 className="font-display text-[17.5px] font-semibold leading-snug text-ds-ink tracking-tight">
                                {doc.title}
                              </h2>
                              <div className="mt-2 inline-flex items-center gap-1.5 text-[11.5px] text-ds-ink/70">
                                <span
                                  className="w-2 h-2 rounded-full shrink-0"
                                  style={{
                                    backgroundColor: permConfig.swatch,
                                    boxShadow: `0 0 8px ${permConfig.swatch}`,
                                  }}
                                />
                                <Shield className="w-3.5 h-3.5 text-ds-ink/55" />
                                <span>
                                  {permConfig.roleLabel} (
                                  {permConfig.colorNameKo}) 이상 열람
                                </span>
                              </div>
                            </div>

                            {/* Extracted Info Slide Trigger */}
                            {hasExtractedInfo && doc.extractedInfo && (
                              <button
                                type="button"
                                onClick={goToExtractedView}
                                className="group w-full rounded-2xl ds-surface-card-active hover:brightness-105 px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-left transition-all cursor-pointer"
                              >
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="w-8 h-8 rounded-xl ds-btn-accent flex items-center justify-center shrink-0">
                                    <ScanText className="w-4 h-4" />
                                  </span>
                                  <div className="min-w-0">
                                    <div className="text-[12.5px] font-semibold text-ds-ink flex items-center gap-1.5">
                                      <span>추출 정보 확인</span>
                                      <span className="text-[11px] font-medium ds-accent-text tabular-nums">
                                        {doc.extractedInfo.fields.length}항목
                                      </span>
                                    </div>
                                    <div className="text-[11px] text-ds-ink/60 truncate">
                                      자동 추출 항목 및 원문 근거 보기
                                    </div>
                                  </div>
                                </div>
                                <span className="w-7 h-7 rounded-lg bg-ds-ink/10 group-hover:bg-ds-ink/18 flex items-center justify-center text-ds-ink shrink-0 transition-transform group-hover:translate-x-0.5">
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </span>
                              </button>
                            )}

                            {/* 판 이력 (Git-Style Vertical Timeline Dropdown) */}
                            {hasRevisionHistory && (
                              <div className="rounded-2xl bg-ds-surface-deep border border-ds-border-subtle overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setRevisionDropdownOpen((prev) => !prev)
                                  }
                                  aria-expanded={revisionDropdownOpen}
                                  className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 hover:bg-ds-ink/[0.05] transition-colors cursor-pointer text-left"
                                >
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span className="w-7 h-7 rounded-lg ds-accent-badge flex items-center justify-center shrink-0">
                                      <GitBranch className="w-3.5 h-3.5" />
                                    </span>
                                    <div className="min-w-0">
                                      <div className="flex items-center gap-1.5">
                                        <span className="text-[12px] font-semibold text-ds-ink">
                                          판 이력
                                        </span>
                                        <span
                                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums ${
                                            isViewingLatest
                                              ? 'ds-accent-badge'
                                              : 'ds-badge-warning'
                                          }`}
                                        >
                                          {activeRevision.version} ·{' '}
                                          {isViewingLatest
                                            ? '최신판'
                                            : '이전판'}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-ds-ink/55 truncate mt-0.5 tabular-nums">
                                        {activeRevision.fileName}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <span className="text-[11px] text-ds-ink/55 tabular-nums">
                                      {resolvedRevisions.length}개 판
                                    </span>
                                    <ChevronDown
                                      className={`w-4 h-4 text-ds-ink/60 transition-transform duration-200 ${
                                        revisionDropdownOpen ? 'rotate-180' : ''
                                      }`}
                                    />
                                  </div>
                                </button>

                                <AnimatePresence initial={false}>
                                  {revisionDropdownOpen && (
                                    <motion.div
                                      initial={{ height: 0, opacity: 0 }}
                                      animate={{ height: 'auto', opacity: 1 }}
                                      exit={{ height: 0, opacity: 0 }}
                                      transition={{ duration: 0.22 }}
                                      className="overflow-hidden border-t border-ds-border-subtle"
                                    >
                                      <div className="px-3 py-2.5 space-y-0.5">
                                        {resolvedRevisions.map((rev, idx) => {
                                          const isCurrent =
                                            idx === activeRevisionIdx;
                                          const isLatest = idx === 0;
                                          const isLast =
                                            idx ===
                                            resolvedRevisions.length - 1;
                                          return (
                                            <button
                                              key={`${rev.version}-${rev.date}`}
                                              type="button"
                                              onClick={() =>
                                                setActiveRevisionIdx(idx)
                                              }
                                              className={`group w-full flex items-stretch gap-2.5 px-2 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                                                isCurrent
                                                  ? 'bg-ds-accent-soft border border-ds-border-accent/45'
                                                  : 'hover:bg-ds-ink/[0.06] border border-transparent'
                                              }`}
                                            >
                                              <div className="relative w-5 shrink-0 flex flex-col items-center">
                                                {idx > 0 && (
                                                  <span
                                                    aria-hidden="true"
                                                    className="w-[1.5px] h-2.5 bg-ds-ink/25"
                                                  />
                                                )}
                                                <span
                                                  aria-hidden="true"
                                                  className={`relative z-10 w-3 h-3 rounded-full shrink-0 ${
                                                    idx === 0 ? 'mt-1.5' : ''
                                                  } ${
                                                    isCurrent
                                                      ? 'bg-ds-accent ring-4 ring-ds-accent/25'
                                                      : isLatest
                                                        ? 'border-2 border-ds-accent bg-ds-surface-deep'
                                                        : 'border-2 border-ds-ink/45 bg-ds-surface-deep group-hover:border-ds-accent'
                                                  }`}
                                                />
                                                {!isLast && (
                                                  <span
                                                    aria-hidden="true"
                                                    className="w-[1.5px] flex-1 min-h-[16px] bg-ds-ink/25"
                                                  />
                                                )}
                                              </div>

                                              <div className="flex-1 min-w-0 py-0.5">
                                                <div className="flex items-center justify-between gap-2">
                                                  <div className="flex items-center gap-1.5 min-w-0">
                                                    <span
                                                      className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold tabular-nums shrink-0 ${
                                                        isCurrent
                                                          ? 'ds-btn-accent'
                                                          : 'bg-ds-ink/12 text-ds-ink/75'
                                                      }`}
                                                    >
                                                      {rev.version}
                                                    </span>
                                                    <span
                                                      className={`text-[12px] truncate ${
                                                        isCurrent
                                                          ? 'font-semibold text-ds-ink'
                                                          : 'font-medium ds-accent-text group-hover:underline'
                                                      }`}
                                                      title={rev.fileName}
                                                    >
                                                      {rev.fileName}
                                                    </span>
                                                  </div>
                                                  {isCurrent && (
                                                    <span className="text-[10.5px] font-semibold text-ds-ink/65 whitespace-nowrap shrink-0">
                                                      지금 보는 판
                                                    </span>
                                                  )}
                                                </div>
                                                <div className="mt-1 flex items-center justify-between gap-2 text-[10.5px] text-ds-ink/52">
                                                  <span className="truncate">
                                                    {rev.changeNote ??
                                                      (isLatest
                                                        ? '최신 등록본'
                                                        : '이전 버전')}
                                                  </span>
                                                  <span className="tabular-nums whitespace-nowrap shrink-0">
                                                    {rev.author} · {rev.date}
                                                  </span>
                                                </div>
                                              </div>
                                            </button>
                                          );
                                        })}
                                      </div>
                                    </motion.div>
                                  )}
                                </AnimatePresence>
                              </div>
                            )}

                            {/* 문서 요약문 */}
                            <div className="rounded-xl bg-ds-ink/7 border border-ds-ink/12 p-3.5 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[11.5px] font-semibold ds-accent-text">
                                  문서 요약문
                                </span>
                                {!isViewingLatest && (
                                  <span className="text-[10.5px] font-medium text-status-warning-text">
                                    {activeRevision.version} 기준
                                  </span>
                                )}
                              </div>
                              <p className="text-[12.5px] leading-relaxed text-ds-ink/84">
                                {displayedSummary}
                              </p>
                            </div>

                            {/* 문서 정보 */}
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between">
                                <span className="text-[12px] font-semibold text-ds-ink/88">
                                  문서 정보
                                </span>
                                {hasExtractedInfo && (
                                  <button
                                    type="button"
                                    onClick={goToExtractedView}
                                    className="text-[11.5px] font-semibold ds-accent-text hover:underline flex items-center gap-1 cursor-pointer"
                                  >
                                    <span>추출 정보</span>
                                    <ArrowRight className="w-3 h-3" />
                                  </button>
                                )}
                              </div>
                              <dl className="divide-y divide-ds-ink/10 rounded-2xl bg-ds-surface-deep border border-ds-ink/10 px-3.5 py-1">
                                {metadataRows.map((row) => {
                                  const Icon = row.icon;
                                  return (
                                    <div
                                      key={row.label}
                                      className="py-2.5 flex items-center justify-between gap-3 text-[12.5px]"
                                    >
                                      <dt className="flex items-center gap-2 text-ds-ink/58 shrink-0">
                                        <Icon className="w-3.5 h-3.5 text-ds-ink/45" />
                                        <span>{row.label}</span>
                                      </dt>
                                      <dd
                                        className={`text-ds-ink/92 font-medium text-right truncate ${
                                          row.tabular ? 'tabular-nums' : ''
                                        }`}
                                        title={row.value}
                                      >
                                        {row.value}
                                      </dd>
                                    </div>
                                  );
                                })}
                              </dl>
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="left-pane-extracted"
                            custom={slideDirection}
                            variants={SLIDE_VARIANTS}
                            initial="enter"
                            animate="center"
                            exit="exit"
                            transition={{
                              type: 'spring',
                              stiffness: 320,
                              damping: 30,
                            }}
                            className="absolute inset-0 flex flex-col min-h-0"
                          >
                            <div className="px-4 py-2.5 border-b border-ds-ink/10 flex items-center justify-between gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={goToInfoView}
                                className="px-2.5 py-1.5 -ml-1 rounded-xl hover:bg-ds-ink/10 text-[12px] font-semibold text-ds-ink flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <ArrowLeft className="w-3.5 h-3.5" />
                                <span>문서 정보</span>
                              </button>
                              <span className="text-[12px] font-semibold ds-accent-text flex items-center gap-1.5">
                                <ScanText className="w-3.5 h-3.5" />
                                <span>추출 정보</span>
                              </span>
                            </div>

                            {doc.extractedInfo && (
                              <div
                                data-scroll-area
                                className="flex-1 min-h-0 overflow-y-auto mr-scroll px-5 py-4 space-y-3.5"
                              >
                                <p className="text-[11px] leading-relaxed text-ds-ink/58 tabular-nums">
                                  {doc.extractedInfo.docTypeLabel} ·{' '}
                                  {doc.extractedInfo.extractedAt} 추출 ·{' '}
                                  {doc.extractedInfo.modelName} — 자동으로 뽑은
                                  값입니다. 계약·정산에 쓰기 전에 원문을
                                  확인하세요.
                                </p>

                                <div className="rounded-2xl bg-ds-surface-deep border border-ds-border-subtle divide-y divide-ds-ink/10 overflow-hidden">
                                  {doc.extractedInfo.fields.map((field) => {
                                    const isEvidenceOpen =
                                      openEvidenceKeys.includes(field.key);
                                    return (
                                      <div
                                        key={field.key}
                                        className="px-4 py-3 space-y-1.5"
                                      >
                                        <div className="flex items-center justify-between gap-2">
                                          <span className="text-[11.5px] font-medium text-ds-ink/55">
                                            {field.label}
                                          </span>
                                          {(field.needsReview ||
                                            field.noEvidence) && (
                                            <div className="flex items-center gap-1 shrink-0">
                                              {field.needsReview && (
                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold ds-badge-warning whitespace-nowrap">
                                                  확인 필요
                                                </span>
                                              )}
                                              {field.noEvidence && (
                                                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-ds-ink/10 text-ds-ink/58 border border-ds-ink/12 whitespace-nowrap">
                                                  근거 없음
                                                </span>
                                              )}
                                            </div>
                                          )}
                                        </div>

                                        <div className="text-[13.5px] font-semibold text-ds-ink leading-snug tabular-nums">
                                          {field.value}
                                        </div>

                                        <div>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              toggleEvidence(field.key)
                                            }
                                            className="text-[11.5px] font-medium ds-accent-text hover:underline cursor-pointer"
                                          >
                                            {isEvidenceOpen
                                              ? '근거 문장 숨기기'
                                              : '근거 문장 보기'}
                                          </button>
                                        </div>

                                        <AnimatePresence initial={false}>
                                          {isEvidenceOpen && (
                                            <motion.div
                                              initial={{
                                                height: 0,
                                                opacity: 0,
                                              }}
                                              animate={{
                                                height: 'auto',
                                                opacity: 1,
                                              }}
                                              exit={{ height: 0, opacity: 0 }}
                                              transition={{ duration: 0.18 }}
                                              className="overflow-hidden"
                                            >
                                              <div className="mt-1 rounded-xl bg-ds-accent-soft border border-ds-border-accent/35 px-3 py-2 text-[12px] leading-relaxed text-ds-ink/86">
                                                {field.evidence &&
                                                !field.noEvidence ? (
                                                  field.evidence
                                                ) : (
                                                  <span className="text-ds-ink/58">
                                                    원문에서 직접 일치하는 근거
                                                    문장을 찾지 못했습니다. 우측
                                                    원문 미리보기를 확인해
                                                    주세요.
                                                  </span>
                                                )}
                                              </div>
                                            </motion.div>
                                          )}
                                        </AnimatePresence>
                                      </div>
                                    );
                                  })}
                                </div>

                                {doc.extractedInfo.hasMaskedPii && (
                                  <div className="rounded-2xl bg-ds-accent-soft border border-ds-border-accent/45 p-3.5 flex items-start gap-2.5">
                                    <ShieldAlert className="w-4 h-4 ds-accent-text shrink-0 mt-0.5" />
                                    <div className="space-y-0.5 min-w-0">
                                      <div className="text-[12px] font-semibold ds-accent-text leading-snug">
                                        개인정보가 들어 있어 색인용 텍스트에서
                                        가렸습니다.
                                      </div>
                                      <p className="text-[11px] text-ds-ink/68 leading-relaxed">
                                        원본은 그대로 보관됩니다. 검색·챗봇
                                        답변에는 개인정보가 나오지 않습니다.
                                      </p>
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </aside>
                )}

                {/* ==================== MAIN DOCUMENT READER / BOOK-FLIP / FULL OVERVIEW STAGE ==================== */}
                <section
                  className={`relative flex-1 min-h-0 flex flex-col bg-ds-surface-deep overflow-hidden ${
                    mobilePreviewExpanded ? 'flex-1' : 'shrink-0 lg:flex-1'
                  }`}
                >
                  {/* Mobile Collapsed Trigger Bar for 문서 미리보기 */}
                  {!mobilePreviewExpanded && !isPresentationMode && (
                    <button
                      type="button"
                      onClick={() => setMobilePreviewExpanded(true)}
                      aria-expanded={false}
                      className="lg:hidden w-full px-4 py-3 bg-ds-surface border-t border-ds-ink/12 flex items-center justify-between gap-2.5 text-left hover:bg-ds-ink/[0.06] transition-colors cursor-pointer shrink-0"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-display text-[13.5px] font-semibold text-ds-ink whitespace-nowrap">
                          문서 미리보기
                        </span>
                        <span className="px-1.5 py-0.5 rounded-full ds-accent-badge text-[10px] font-semibold tabular-nums shrink-0">
                          {totalPages}
                          {pageUnit}
                        </span>
                        <span className="text-[12px] text-ds-ink/55 truncate">
                          {activeRevision.fileName}
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl ds-btn-accent text-[11.5px] font-semibold whitespace-nowrap shrink-0">
                        <span>펼침</span>
                        <ChevronUp className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  )}

                  {/* Mobile Unfolded Quick Bar (Fold + Grid Overview Toggle) */}
                  {mobilePreviewExpanded && !isPresentationMode && (
                    <div className="lg:hidden px-3 py-2 bg-ds-surface border-b border-ds-ink/10 flex items-center justify-between gap-2 shrink-0">
                      <span className="text-xs font-semibold text-ds-ink tabular-nums">
                        {safePageIdx + 1} / {totalPages}
                        {pageUnit}
                      </span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setIsGridOverview((p) => !p)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                            isGridOverview ? 'ds-btn-accent' : 'ds-btn-soft'
                          }`}
                        >
                          <LayoutGrid className="w-3.5 h-3.5" />
                          <span>전체 보기</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setMobilePreviewExpanded(false)}
                          className="px-2.5 py-1 rounded-lg ds-btn-soft text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <span>접기</span>
                          <ChevronDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Presentation Mode Floating Exit Pill */}
                  {isPresentationMode && (
                    <div className="absolute top-4 right-5 z-40 flex items-center gap-2">
                      <span className="px-3 py-1.5 rounded-full mr-glass-pill text-xs font-semibold text-ds-ink tabular-nums">
                        {safePageIdx + 1} / {totalPages}
                        {pageUnit}
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsPresentationMode(false)}
                        className="px-3.5 py-1.5 rounded-full ds-btn-solid text-xs font-semibold flex items-center gap-1.5 shadow-lg cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>프레젠테이션 종료 (Esc)</span>
                      </button>
                    </div>
                  )}

                  {/* Previous Revision Viewing Notice Bar */}
                  {!isViewingLatest && !isPresentationMode && (
                    <div
                      className={`${
                        mobilePreviewExpanded ? 'flex' : 'hidden lg:flex'
                      } px-4 sm:px-5 py-2 border-b border-ds-border-subtle bg-ds-surface items-center justify-between gap-2 text-[11.5px] shrink-0`}
                    >
                      <span className="text-ds-ink/78 truncate">
                        이전 판{' '}
                        <strong className="font-semibold text-ds-ink">
                          {activeRevision.version}
                        </strong>{' '}
                        ({activeRevision.date} · {activeRevision.author})을 보고
                        있습니다.
                      </span>
                      <button
                        type="button"
                        onClick={() => setActiveRevisionIdx(0)}
                        className="inline-flex items-center gap-1 font-semibold ds-accent-text hover:underline whitespace-nowrap cursor-pointer shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>최신판({resolvedRevisions[0].version}) 보기</span>
                      </button>
                    </div>
                  )}

                  {/* ==================== ACTIVE STAGE VIEWPORT ==================== */}
                  <div
                    className={`${
                      mobilePreviewExpanded || isPresentationMode
                        ? 'flex'
                        : 'hidden lg:flex'
                    } relative flex-1 min-h-0 flex-col overflow-hidden`}
                  >
                    {isGridOverview ? (
                      /* ── FULL-DOCUMENT OVERVIEW GRID (IMAGE 2 — ALL PAGES AT A GLANCE) ── */
                      <div
                        data-scroll-area
                        className="flex-1 min-h-0 overflow-y-auto mr-scroll p-5 sm:p-8"
                      >
                        <div className="max-w-[1280px] mx-auto space-y-5">
                          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-ds-ink/12">
                            <div>
                              <h2 className="font-display text-base font-bold text-ds-ink">
                                문서 전체 미리보기
                              </h2>
                              <p className="text-xs text-ds-ink/60 mt-0.5">
                                총 {totalPages}
                                {pageUnit} · 원하는 페이지를 클릭하면 해당
                                페이지로 바로 펼쳐집니다.
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setIsGridOverview(false)}
                              className="px-3.5 py-1.5 rounded-xl ds-btn-solid text-xs font-semibold cursor-pointer"
                            >
                              읽기 화면으로 돌아가기
                            </button>
                          </div>

                          <div
                            className={`grid gap-5 ${
                              doc.fileFormat === 'PPTX'
                                ? 'grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4'
                                : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5'
                            }`}
                          >
                            {previewPages.map((page, idx) => (
                              <MiniPageThumb
                                key={`grid-p-${page.pageNumber}`}
                                doc={doc}
                                page={page}
                                isCurrent={idx === safePageIdx}
                                annotationCount={
                                  annotationsByPage[page.pageNumber]?.length ??
                                  0
                                }
                                variant="grid"
                                onClick={() => {
                                  setActivePageIdx(idx);
                                  setPageInputValue(String(idx + 1));
                                  setIsGridOverview(false);
                                }}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* ── READER / BOOK-FLIP / CONTINUOUS SCROLL VIEWPORT ── */
                      <>
                        {/* Floating Left/Right Page-Flip Arrows (Paged Mode) */}
                        {scrollMode === 'paged' && totalPages > 1 && (
                          <>
                            <button
                              type="button"
                              disabled={!canGoPrev}
                              onClick={handlePrevPage}
                              aria-label="이전 장 넘기기"
                              title="이전 장 (←)"
                              className="hidden sm:flex absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full mr-glass-pill items-center justify-center text-ds-ink hover:scale-105 active:scale-95 disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer shadow-lg"
                            >
                              <ChevronLeft className="w-5 h-5" />
                            </button>
                            <button
                              type="button"
                              disabled={!canGoNext}
                              onClick={handleNextPage}
                              aria-label="다음 장 넘기기"
                              title="다음 장 (→)"
                              className="hidden sm:flex absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full mr-glass-pill items-center justify-center text-ds-ink hover:scale-105 active:scale-95 disabled:opacity-20 disabled:pointer-events-none transition-all cursor-pointer shadow-lg"
                            >
                              <ChevronRight className="w-5 h-5" />
                            </button>
                          </>
                        )}

                        <div
                          ref={previewScrollRef}
                          data-scroll-area
                          onPointerDown={handleViewportPointerDown}
                          onPointerMove={handleViewportPointerMove}
                          onPointerUp={handleViewportPointerUp}
                          onPointerCancel={handleViewportPointerUp}
                          className={`flex-1 min-h-0 overflow-auto mr-scroll p-4 sm:px-16 sm:py-7 flex justify-center ${
                            scrollMode === 'horizontal'
                              ? 'items-center justify-start'
                              : 'items-start'
                          } ${
                            isEditMode && activeTool === 'hand'
                              ? isPanning
                                ? 'cursor-grabbing select-none'
                                : 'cursor-grab select-none'
                              : ''
                          }`}
                        >
                          {scrollMode === 'vertical' ? (
                            /* ── CONTINUOUS VERTICAL SCROLL (IMAGE 1 STYLE) ── */
                            <div
                              className="w-full max-w-[700px] flex flex-col gap-6 transition-transform duration-200 origin-top"
                              style={{
                                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                              }}
                            >
                              {previewPages.map((p) => (
                                <div key={`v-page-${p.pageNumber}`}>
                                  {renderPageCard(p, 'single')}
                                </div>
                              ))}
                            </div>
                          ) : scrollMode === 'horizontal' ? (
                            /* ── CONTINUOUS HORIZONTAL SCROLL ── */
                            <div
                              className="flex items-start gap-6 px-4 transition-transform duration-200 origin-left"
                              style={{
                                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                              }}
                            >
                              {previewPages.map((p) => (
                                <div
                                  key={`h-page-${p.pageNumber}`}
                                  className="w-[min(640px,82vw)] shrink-0"
                                >
                                  {renderPageCard(p, 'single')}
                                </div>
                              ))}
                            </div>
                          ) : visiblePair.isSpread ? (
                            /* ── REALISTIC 2-PAGE OPEN BOOK SPREAD WITH 3D PAGE-TURN LEAF (IMAGE 2!) ── */
                            <div
                              className="relative w-full max-w-[1160px] transition-transform duration-200 origin-top"
                              style={{
                                perspective: '2200px',
                                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                              }}
                            >
                              <div
                                className="relative grid grid-cols-1 md:grid-cols-2 rounded-lg overflow-visible"
                                style={{
                                  boxShadow:
                                    '0 28px 68px rgba(0,0,0,0.52), 0 4px 14px rgba(0,0,0,0.28), -5px 5px 0 rgba(241,245,249,0.55), 5px 5px 0 rgba(241,245,249,0.55)',
                                }}
                              >
                                {/* Left Page */}
                                <div className="relative min-w-0">
                                  {visiblePair.left ? (
                                    renderPageCard(visiblePair.left, 'left')
                                  ) : (
                                    <div className="hidden md:flex h-full min-h-[540px] rounded-l-md bg-ds-surface/35 border border-dashed border-ds-ink/16 items-center justify-center text-xs text-ds-ink/40">
                                      표지 앞면
                                    </div>
                                  )}

                                  {/* Tactile Bottom-Left Corner Page-Flip Trigger (Normal Mode) */}
                                  {!isEditMode && canGoPrev && (
                                    <button
                                      type="button"
                                      onClick={handlePrevPage}
                                      title="이전 장 넘기기"
                                      aria-label="이전 장 넘기기"
                                      className="hidden md:block group absolute bottom-0 left-0 z-30 w-16 h-16 cursor-pointer overflow-hidden rounded-bl-md"
                                    >
                                      <span
                                        className="block w-full h-full opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                                        style={{
                                          background:
                                            'linear-gradient(45deg, rgba(15,23,42,0.18) 0%, rgba(255,255,255,0.92) 48%, transparent 52%)',
                                        }}
                                      />
                                    </button>
                                  )}
                                </div>

                                {/* Center Spine Crease Accent */}
                                <div
                                  aria-hidden="true"
                                  className="hidden md:block pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] z-30"
                                  style={{
                                    background:
                                      'linear-gradient(90deg, rgba(15,23,42,0.28), rgba(255,255,255,0.25), rgba(15,23,42,0.32))',
                                  }}
                                />

                                {/* Right Page */}
                                <div className="relative min-w-0">
                                  {visiblePair.right ? (
                                    renderPageCard(visiblePair.right, 'right')
                                  ) : (
                                    <div className="hidden md:flex h-full min-h-[540px] rounded-r-md bg-ds-surface/35 border border-dashed border-ds-ink/16 items-center justify-center text-xs text-ds-ink/40">
                                      마지막 페이지
                                    </div>
                                  )}

                                  {/* Tactile Bottom-Right Corner Page-Flip Trigger (Normal Mode) */}
                                  {!isEditMode && canGoNext && (
                                    <button
                                      type="button"
                                      onClick={handleNextPage}
                                      title="다음 장 넘기기"
                                      aria-label="다음 장 넘기기"
                                      className="hidden md:block group absolute bottom-0 right-0 z-30 w-16 h-16 cursor-pointer overflow-hidden rounded-br-md"
                                    >
                                      <span
                                        className="block w-full h-full opacity-0 group-hover:opacity-100 transition-opacity duration-200"
                                        style={{
                                          background:
                                            'linear-gradient(315deg, rgba(15,23,42,0.18) 0%, rgba(255,255,255,0.92) 48%, transparent 52%)',
                                        }}
                                      />
                                    </button>
                                  )}
                                </div>

                                {/* 3D Physical Turning Leaf Overlay (curls across the spine on page turn!) */}
                                <AnimatePresence>
                                  {flipState && (
                                    <motion.div
                                      key={flipState.key}
                                      aria-hidden="true"
                                      initial={{
                                        rotateY:
                                          flipState.direction > 0 ? 0 : 0,
                                        opacity: 0.96,
                                      }}
                                      animate={{
                                        rotateY:
                                          flipState.direction > 0 ? -175 : 175,
                                        opacity: [0.96, 0.92, 0],
                                      }}
                                      exit={{ opacity: 0 }}
                                      transition={{
                                        duration: 0.42,
                                        ease: [0.32, 0.72, 0, 1],
                                      }}
                                      style={{
                                        transformOrigin:
                                          flipState.direction > 0
                                            ? 'left center'
                                            : 'right center',
                                        transformStyle: 'preserve-3d',
                                        background:
                                          flipState.direction > 0
                                            ? 'linear-gradient(90deg, rgba(226,232,240,0.95) 0%, rgba(255,255,255,0.98) 38%, rgba(203,213,225,0.9) 100%)'
                                            : 'linear-gradient(270deg, rgba(226,232,240,0.95) 0%, rgba(255,255,255,0.98) 38%, rgba(203,213,225,0.9) 100%)',
                                        boxShadow:
                                          '0 18px 40px rgba(15,23,42,0.38)',
                                      }}
                                      className={`hidden md:block pointer-events-none absolute inset-y-0 z-40 w-1/2 rounded-md border border-slate-300/80 ${
                                        flipState.direction > 0
                                          ? 'left-1/2'
                                          : 'left-0'
                                      }`}
                                    />
                                  )}
                                </AnimatePresence>
                              </div>
                            </div>
                          ) : (
                            /* ── SINGLE PAGE BOUND SHEET VIEW WITH 3D PAGE-TURN ENTRANCE ── */
                            <div
                              className="w-full max-w-[700px] transition-transform duration-200 origin-top"
                              style={{
                                perspective: '2000px',
                                transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                              }}
                            >
                              <AnimatePresence mode="wait" initial={false}>
                                {visiblePair.left && (
                                  <motion.div
                                    key={`single-p-${visiblePair.left.pageNumber}`}
                                    initial={{
                                      opacity: 0.35,
                                      rotateY:
                                        flipState && flipState.direction < 0
                                          ? -14
                                          : 14,
                                      x:
                                        flipState && flipState.direction < 0
                                          ? -24
                                          : 24,
                                    }}
                                    animate={{ opacity: 1, rotateY: 0, x: 0 }}
                                    exit={{
                                      opacity: 0.25,
                                      rotateY:
                                        flipState && flipState.direction < 0
                                          ? 10
                                          : -10,
                                    }}
                                    transition={{
                                      duration: 0.24,
                                      ease: [0.22, 1, 0.36, 1],
                                    }}
                                    style={{
                                      transformOrigin: 'left center',
                                    }}
                                  >
                                    {renderPageCard(visiblePair.left, 'single')}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          )}
                        </div>
                      </>
                    )}

                    {/* ==================== COLLAPSIBLE BOTTOM SLIDE / PAGE FILMSTRIP ==================== */}
                    {totalPages > 1 && !isPresentationMode && (
                      <div className="shrink-0 border-t border-ds-ink/12 bg-ds-surface">
                        {/* Filmstrip Collapse / Expand Handle Bar */}
                        <div className="px-3 sm:px-4 py-1.5 flex items-center justify-between gap-2 border-b border-ds-ink/8 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setShowFilmstrip((p) => !p)}
                            className="inline-flex items-center gap-1.5 font-semibold text-ds-ink/75 hover:text-ds-ink cursor-pointer"
                          >
                            {showFilmstrip ? (
                              <ChevronDown className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronUp className="w-3.5 h-3.5" />
                            )}
                            <span>
                              페이지 미리보기 ({safePageIdx + 1} / {totalPages}
                              {pageUnit})
                            </span>
                          </button>

                          <div className="flex items-center gap-2">
                            {!isEditMode && (
                              <span className="hidden md:inline text-[10.5px] text-ds-ink/48">
                                모서리 클릭 또는 ←/→ 키로 책장 넘기기
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setIsGridOverview((p) => !p)}
                              className="inline-flex items-center gap-1 font-semibold ds-accent-text hover:underline cursor-pointer"
                            >
                              <LayoutGrid className="w-3 h-3" />
                              <span>
                                {isGridOverview ? '읽기 화면' : '전체 펼치기'}
                              </span>
                            </button>
                          </div>
                        </div>

                        {showFilmstrip && !isGridOverview && (
                          <div className="px-3 sm:px-4 py-2 flex items-center gap-2">
                            <button
                              type="button"
                              disabled={!canGoPrev}
                              onClick={handlePrevPage}
                              aria-label="이전 장"
                              className="w-8 h-8 rounded-xl bg-ds-ink/8 hover:bg-ds-ink/15 border border-ds-ink/12 flex items-center justify-center text-ds-ink/85 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer shrink-0"
                            >
                              <ChevronLeft className="w-4 h-4" />
                            </button>

                            <div
                              data-scroll-area
                              className="flex-1 min-w-0 flex items-center gap-2.5 overflow-x-auto mr-scroll py-1 px-1"
                            >
                              {previewPages.map((page, idx) => {
                                const isInActiveSpread =
                                  visiblePair.left?.pageNumber ===
                                    page.pageNumber ||
                                  visiblePair.right?.pageNumber ===
                                    page.pageNumber;
                                return (
                                  <MiniPageThumb
                                    key={`filmstrip-${page.pageNumber}`}
                                    doc={doc}
                                    page={page}
                                    isCurrent={isInActiveSpread}
                                    annotationCount={
                                      annotationsByPage[page.pageNumber]
                                        ?.length ?? 0
                                    }
                                    variant="filmstrip"
                                    buttonRef={(el) => {
                                      thumbRefs.current[idx] = el;
                                    }}
                                    onClick={() => triggerFlipNavigation(idx)}
                                  />
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              disabled={!canGoNext}
                              onClick={handleNextPage}
                              aria-label="다음 장"
                              className="w-8 h-8 rounded-xl bg-ds-ink/8 hover:bg-ds-ink/15 border border-ds-ink/12 flex items-center justify-center text-ds-ink/85 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer shrink-0"
                            >
                              <ChevronRight className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </section>
              </div>
            </motion.div>
          );
        })()}
    </AnimatePresence>
  );
};
