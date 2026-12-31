import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ArrowUpDown,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  File,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  FolderOpen,
  FolderPlus,
  LayoutGrid,
  List,
  Maximize,
  Minimize,
  Plus,
  Presentation,
  RotateCcw,
  Search,
  Shield,
  Star,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  ArchiveDocument,
  CustomFolderNode,
  DOCUMENT_TYPES,
  DocumentDeleteRequestRecord,
  DocumentFileFormat,
  DocumentFolderKey,
  DocumentVisibilityScope,
  getDocumentTypes,
  PERMISSION_LEVELS,
  PermissionLevelId,
} from '../types/bedroom';
import {
  alpha,
  DOC_GRAPHIC_PALETTE,
  FOUNDATION_COLORS,
} from '../styles/designSystem';
import {
  CategorySelectionMode,
  RadialCategoryItem,
  RadialCategorySidebar,
} from './RadialCategorySidebar';
import { MobileTypeFilterBar } from './MobileTypeFilterBar';
import { matchesProjectQuery, ProjectItem } from '../data/projects';
import { UserItem } from '../data/users';
import {
  canUserAccessDocument,
  DocumentViewerContext,
  formatDocumentScopeSummary,
  formatDocumentTypesSummary,
} from '../utils/documentAccess';
import {
  AddToUserFolderModal,
  DeleteRequestModal,
  DocumentActionMenu,
  DocumentInfoEditDrawer,
  DocumentInlineActions,
  DocumentScopeDrawer,
} from './DocumentManagementDrawers';
import { DeleteRequestManagementPanel } from './DeleteRequestManagementPanel';
import { DeleteRequestActionResult } from '../utils/deleteRequestConcurrency';

const DOCS_VIEW_MODE_STORAGE_KEY = 'dseeker_docs_view_mode_v1';
const UNASSIGNED_PROJECT_FOLDER_ID = 'project::__unassigned__';

function isUnassignedProjectName(project: string | undefined): boolean {
  const trimmed = (project ?? '').trim();
  return trimmed.length === 0 || trimmed === '-';
}

type DocsViewMode = 'card' | 'list';
type DocsSortKey =
  | 'date'
  | 'title'
  | 'docType'
  | 'project'
  | 'author'
  | 'department'
  | 'scope';
type DocsSortDir = 'asc' | 'desc';

function renderFileFormatIcon(format: DocumentFileFormat, className = 'w-4 h-4') {
  switch (format) {
    case 'XLSX':
      return <FileSpreadsheet className={className} />;
    case 'PPTX':
      return <Presentation className={className} />;
    case 'PDF':
    case 'HWP':
    case 'DOCX':
      return <FileText className={className} />;
    default:
      return <File className={className} />;
  }
}

function getFileFormatBadgeClass(format: DocumentFileFormat): string {
  switch (format) {
    case 'PDF':
      return 'ds-badge-danger';
    case 'XLSX':
      return 'ds-badge-success';
    case 'HWP':
      return 'ds-badge-info';
    case 'PPTX':
      return 'ds-badge-warning';
    default:
      return 'ds-accent-badge';
  }
}

interface FolderBrowserModalProps {
  activeFolder: DocumentFolderKey | null;
  onClose: () => void;
  documents: ArchiveDocument[];
  customFolders: CustomFolderNode[];
  favoriteDocIds: string[];
  permissionLevel: PermissionLevelId;
  viewerContext: DocumentViewerContext;
  users: UserItem[];
  projects: ProjectItem[];
  onToggleFavorite: (docId: string) => void;
  onSelectDocument: (doc: ArchiveDocument) => void;
  onUploadFiles: (files: FileList, targetFolderId?: string) => void;
  onCreateFolder: (
    parentId: string,
    name: string,
    colorIndex: number
  ) => CustomFolderNode;
  onUpdateDocument: (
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
  ) => void;
  onLinkDocumentToFolder: (docId: string, targetFolderId: string) => void;
  onRequestDeleteDocument: (docId: string, reason: string) => void;
  deleteRequests: DocumentDeleteRequestRecord[];
  onCancelDeleteRequest: (requestId: string) => DeleteRequestActionResult;
  onApproveDeleteRequest: (requestId: string) => DeleteRequestActionResult;
  onRejectDeleteRequest: (
    requestId: string,
    rejectReason: string
  ) => DeleteRequestActionResult;
  hasDocumentDetailOpen?: boolean;
  onMobileOverlayChange?: (open: boolean) => void;
}

interface ResolvedFolder {
  id: string;
  name: string;
  subtitle?: string;
  colorIndex: number;
  hasSubfolders: boolean;
  canHaveSubfolders: boolean;
  docCount: number;
  subfolderCount: number;
  isCustom?: boolean;
}

const FOLDER_PALETTES = DOC_GRAPHIC_PALETTE.archivalFolders;

export const FolderBrowserModal: React.FC<FolderBrowserModalProps> = ({
  activeFolder,
  onClose,
  documents,
  customFolders,
  favoriteDocIds,
  permissionLevel,
  viewerContext,
  users,
  projects,
  onToggleFavorite,
  onSelectDocument,
  onUploadFiles,
  onCreateFolder,
  onUpdateDocument,
  onLinkDocumentToFolder,
  onRequestDeleteDocument,
  deleteRequests,
  onCancelDeleteRequest,
  onApproveDeleteRequest,
  onRejectDeleteRequest,
  hasDocumentDetailOpen = false,
  onMobileOverlayChange,
}) => {
  // Stack of entered parent folder IDs (empty [] = at root level)
  const [enteredPath, setEnteredPath] = useState<string[]>([]);
  // Currently highlighted/selected folder ID within the active horizontal level (stays locked elevated)
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  // Track active Design System tone (dark vs '휴양지' light) for tone-specific folder palettes
  const [isLightTone, setIsLightTone] = useState<boolean>(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.dataset.dsTone === 'light'
  );
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const syncTone = () =>
      setIsLightTone(document.documentElement.dataset.dsTone === 'light');
    syncTone();
    const observer = new MutationObserver(syncTone);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-ds-tone'],
    });
    return () => observer.disconnect();
  }, []);

  const activeFolderPalettes = isLightTone
    ? DOC_GRAPHIC_PALETTE.archivalFoldersLight
    : DOC_GRAPHIC_PALETTE.archivalFolders;

  // Fullscreen expansion toggle (defaults to fullscreen; user can shrink to floating popup)
  const [isFullscreen, setIsFullscreen] = useState(true);

  // Right-pane mode: standard document list vs. 삭제 요청 관리
  const [isDeleteRequestsView, setIsDeleteRequestsView] = useState(false);

  const myPendingDeleteCount = useMemo(
    () =>
      deleteRequests.filter(
        (req) =>
          req.status === 'pending' &&
          (req.requestedById === viewerContext.userId ||
            (!req.requestedById && req.requestedBy === viewerContext.userName))
      ).length,
    [deleteRequests, viewerContext.userId, viewerContext.userName]
  );

  const projectCodeByName = useMemo(() => {
    const map = new Map<string, string>();
    projects.forEach((p) => {
      if (p.name && p.code) {
        map.set(p.name.trim(), p.code);
      }
    });
    return map;
  }, [projects]);

  // Card View / List View mode (default: 'card', persisted in localStorage)
  const [viewMode, setViewMode] = useState<DocsViewMode>(() => {
    try {
      const saved = localStorage.getItem(DOCS_VIEW_MODE_STORAGE_KEY);
      if (saved === 'list' || saved === 'card') return saved;
    } catch {
      // ignore storage errors
    }
    return 'card';
  });

  // Preserved search query & column sort across view switches
  const [folderSearchQuery, setFolderSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<DocsSortKey>('date');
  const [sortDir, setSortDir] = useState<DocsSortDir>('desc');

  // Multi-select faceted filters (OR within each facet, AND across facets)
  const [selectedProjectFilters, setSelectedProjectFilters] = useState<string[]>([]);
  const [selectedDeptFilters, setSelectedDeptFilters] = useState<string[]>([]);
  const [selectedAuthorFilters, setSelectedAuthorFilters] = useState<string[]>([]);
  const [selectedFormatFilters, setSelectedFormatFilters] = useState<string[]>([]);
  const [openMultiFilter, setOpenMultiFilter] = useState<
    'project' | 'dept' | 'author' | 'format' | null
  >(null);
  const [multiFilterSearch, setMultiFilterSearch] = useState('');
  const multiFilterBarRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!openMultiFilter) return;
    onMobileOverlayChange?.(true);
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (multiFilterBarRef.current?.contains(target)) return;
      if (target.closest('[data-mobile-filter-sheet]')) return;
      setOpenMultiFilter(null);
    };
    window.addEventListener('pointerdown', handleOutside, true);
    return () => {
      onMobileOverlayChange?.(false);
      window.removeEventListener('pointerdown', handleOutside, true);
    };
  }, [openMultiFilter, onMobileOverlayChange]);

  // Per-document management drawer / modal target document IDs
  const [editingInfoDocId, setEditingInfoDocId] = useState<string | null>(null);
  const [managingScopeDocId, setManagingScopeDocId] = useState<string | null>(
    null
  );
  const [addingFolderDocId, setAddingFolderDocId] = useState<string | null>(
    null
  );
  const [deleteRequestDocId, setDeleteRequestDocId] = useState<string | null>(
    null
  );
  const [actionToast, setActionToast] = useState<string | null>(null);
  const actionToastTimerRef = useRef<number | null>(null);

  // Add-folder popover state
  const [addingFolder, setAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderColor, setNewFolderColor] = useState(1);

  // Multi-select type filter state (defaults to 'all' = 전체 선택)
  const [typeSelectionMode, setTypeSelectionMode] =
    useState<CategorySelectionMode>('all');
  const [selectedCategoryTypes, setSelectedCategoryTypes] = useState<string[]>(
    []
  );
  const [radialFocusRequest, setRadialFocusRequest] = useState<{
    name: string;
    seq: number;
  } | null>(null);

  const deckScrollRef = useRef<HTMLDivElement | null>(null);
  const addInputRef = useRef<HTMLInputElement | null>(null);

  const showActionFeedback = (message: string) => {
    setActionToast(message);
    if (actionToastTimerRef.current !== null) {
      window.clearTimeout(actionToastTimerRef.current);
    }
    actionToastTimerRef.current = window.setTimeout(() => {
      setActionToast(null);
      actionToastTimerRef.current = null;
    }, 2400);
  };

  const handleDownloadDocument = (target: ArchiveDocument) => {
    const content = [
      `문서명: ${target.title}`,
      `파일명: ${target.fileName}`,
      `문서코드: ${target.docCode}`,
      `프로젝트: ${target.project}`,
      `게시자: ${target.author} (${target.department})`,
      `등록일: ${target.date}`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = target.fileName || `${target.title}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showActionFeedback(`"${target.fileName}" 다운로드를 시작합니다.`);
  };

  useEffect(() => {
    return () => {
      if (actionToastTimerRef.current !== null) {
        window.clearTimeout(actionToastTimerRef.current);
      }
    };
  }, []);

  const handleChangeViewMode = (nextMode: DocsViewMode) => {
    setViewMode(nextMode);
    try {
      localStorage.setItem(DOCS_VIEW_MODE_STORAGE_KEY, nextMode);
    } catch {
      // ignore storage errors
    }
  };

  const handleToggleSort = (key: DocsSortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'date' ? 'desc' : 'asc');
    }
  };

  // Sync initial path whenever user opens the folder explorer from the main widget
  useEffect(() => {
    if (!activeFolder) return;
    // Open fullscreen by default across all viewports; user can shrink to popup via toggle button
    setIsFullscreen(true);
    setIsDeleteRequestsView(false);
    setAddingFolder(false);
    setNewFolderName('');
    setHoveredId(null);
    setTypeSelectionMode('all');
    setSelectedCategoryTypes([]);
    setFolderSearchQuery('');
    setEditingInfoDocId(null);
    setManagingScopeDocId(null);
    setAddingFolderDocId(null);
    setDeleteRequestDocId(null);

    if (activeFolder === 'favorites') {
      // Stay at root with 즐겨찾기 locked elevated
      setEnteredPath([]);
      setSelectedId('favorites');
    } else if (activeFolder === 'user') {
      // Enter 사용자 폴더 so root shrinks to left mini stack with 사용자 폴더 elevated
      setEnteredPath(['user']);
      setSelectedId(null);
    } else {
      // Enter 전체 폴더 so root shrinks to left mini stack with 전체 폴더 elevated
      setEnteredPath(['all']);
      setSelectedId(null);
    }
  }, [activeFolder]);

  const hasSubOverlayOpen = Boolean(
    editingInfoDocId ||
      managingScopeDocId ||
      addingFolderDocId ||
      deleteRequestDocId
  );

  // Escape key closes add-popover first, otherwise exits folder explorer (unless document detail or management drawer is on top)
  useEffect(() => {
    if (!activeFolder || hasDocumentDetailOpen || hasSubOverlayOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (addingFolder) {
          setAddingFolder(false);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeFolder,
    hasDocumentDetailOpen,
    hasSubOverlayOpen,
    addingFolder,
    onClose,
  ]);

  useEffect(() => {
    if (addingFolder) {
      window.setTimeout(() => addInputRef.current?.focus(), 40);
    }
  }, [addingFolder]);

  const userNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const u of users) map.set(u.id, u.name);
    return map;
  }, [users]);

  const accessibleDocs = useMemo(
    () => documents.filter((d) => canUserAccessDocument(d, viewerContext)),
    [documents, viewerContext]
  );

  // Unified project directory synced with Project Management (projects prop) + accessibleDocs
  // Prioritizes projects with accessible documents first, and includes unassigned documents entry
  const projectDirectoryEntries = useMemo(() => {
    const docCountByProject = new Map<string, number>();
    let unassignedCount = 0;

    for (const d of accessibleDocs) {
      if (isUnassignedProjectName(d.project)) {
        unassignedCount += 1;
      } else {
        const key = d.project.trim();
        docCountByProject.set(key, (docCountByProject.get(key) ?? 0) + 1);
      }
    }

    const entryMap = new Map<
      string,
      {
        folderId: string;
        name: string;
        code?: string;
        docCount: number;
        isUnassigned?: boolean;
      }
    >();

    // 1. Register all projects from Project Management (same source as DocumentInfoEditDrawer)
    for (const p of projects) {
      const name = p.name.trim();
      if (!name || entryMap.has(name)) continue;
      entryMap.set(name, {
        folderId: `project::${name}`,
        name,
        code: p.code,
        docCount: docCountByProject.get(name) ?? 0,
      });
    }

    // 2. Include any legacy/custom project names referenced on accessible docs
    for (const [name, count] of docCountByProject.entries()) {
      if (!entryMap.has(name)) {
        entryMap.set(name, {
          folderId: `project::${name}`,
          name,
          code: projectCodeByName.get(name),
          docCount: count,
        });
      }
    }

    const sortedProjects = Array.from(entryMap.values()).sort((a, b) => {
      const aHas = a.docCount > 0 ? 1 : 0;
      const bHas = b.docCount > 0 ? 1 : 0;
      if (aHas !== bHas) return bHas - aHas;
      if (a.docCount !== b.docCount) return b.docCount - a.docCount;
      return a.name.localeCompare(b.name, 'ko');
    });

    // Insert "프로젝트 미지정" right after projects with accessible docs so it's always easy to find
    const firstZeroIdx = sortedProjects.findIndex((p) => p.docCount === 0);
    const unassignedEntry = {
      folderId: UNASSIGNED_PROJECT_FOLDER_ID,
      name: '프로젝트 미지정',
      code: undefined,
      docCount: unassignedCount,
      isUnassigned: true,
    };

    if (firstZeroIdx === -1) {
      return [...sortedProjects, unassignedEntry];
    }
    return [
      ...sortedProjects.slice(0, firstZeroIdx),
      unassignedEntry,
      ...sortedProjects.slice(firstZeroIdx),
    ];
  }, [projects, accessibleDocs, projectCodeByName]);

  const deptFilterOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of accessibleDocs) {
      const dept = (d.department ?? '').trim();
      if (!dept) continue;
      counts.set(dept, (counts.get(dept) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, docCount]) => ({ name, docCount }))
      .sort(
        (a, b) =>
          b.docCount - a.docCount || a.name.localeCompare(b.name, 'ko')
      );
  }, [accessibleDocs]);

  const authorFilterOptions = useMemo(() => {
    const counts = new Map<string, number>();
    for (const d of accessibleDocs) {
      const author = (d.author ?? '').trim();
      if (!author) continue;
      counts.set(author, (counts.get(author) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, docCount]) => ({ name, docCount }))
      .sort(
        (a, b) =>
          b.docCount - a.docCount || a.name.localeCompare(b.name, 'ko')
      );
  }, [accessibleDocs]);

  const normalizeFormatBucket = (rawFormat: string): string => {
    const upper = (rawFormat ?? '').trim().toUpperCase();
    if (upper === 'PPT' || upper === 'PPTX') return 'PPTX';
    if (upper === 'XLS' || upper === 'XLSX') return 'XLSX';
    if (upper === 'DOC' || upper === 'DOCX') return 'DOCX';
    if (upper === 'HWP' || upper === 'HWPX') return 'HWP';
    if (
      upper === 'IMG' ||
      upper === 'PNG' ||
      upper === 'JPG' ||
      upper === 'JPEG' ||
      upper === 'WEBP' ||
      upper === 'GIF' ||
      upper === 'SVG'
    ) {
      return 'IMG';
    }
    return upper || '기타';
  };

  const formatDirectoryEntries = useMemo(() => {
    const FORMAT_META: Array<{ id: string; label: string }> = [
      { id: 'PPTX', label: 'PPT (프레젠테이션)' },
      { id: 'PDF', label: 'PDF (문서)' },
      { id: 'XLSX', label: 'EXCEL (엑셀)' },
      { id: 'DOCX', label: 'WORD (워드)' },
      { id: 'HWP', label: 'HWP (한글)' },
      { id: 'IMG', label: 'IMG (이미지)' },
    ];
    const counts = new Map<string, number>();
    for (const doc of accessibleDocs) {
      const bucket = normalizeFormatBucket(doc.fileFormat);
      counts.set(bucket, (counts.get(bucket) ?? 0) + 1);
    }
    const base = FORMAT_META.map((m) => ({
      id: m.id,
      label: m.label,
      docCount: counts.get(m.id) ?? 0,
    }));
    const knownIds = new Set(FORMAT_META.map((m) => m.id));
    for (const [id, docCount] of counts.entries()) {
      if (!knownIds.has(id)) {
        base.push({ id, label: id, docCount });
      }
    }
    return base;
  }, [accessibleDocs]);

  const hasMultiFilters =
    selectedProjectFilters.length > 0 ||
    selectedDeptFilters.length > 0 ||
    selectedAuthorFilters.length > 0 ||
    selectedFormatFilters.length > 0;

  const toggleProjectFilter = (key: string) => {
    setSelectedProjectFilters((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };
  const toggleDeptFilter = (dept: string) => {
    setSelectedDeptFilters((prev) =>
      prev.includes(dept) ? prev.filter((k) => k !== dept) : [...prev, dept]
    );
  };
  const toggleAuthorFilter = (author: string) => {
    setSelectedAuthorFilters((prev) =>
      prev.includes(author)
        ? prev.filter((k) => k !== author)
        : [...prev, author]
    );
  };
  const toggleFormatFilter = (formatId: string) => {
    setSelectedFormatFilters((prev) =>
      prev.includes(formatId)
        ? prev.filter((k) => k !== formatId)
        : [...prev, formatId]
    );
  };
  const resetAllMultiFilters = () => {
    setSelectedProjectFilters([]);
    setSelectedDeptFilters([]);
    setSelectedAuthorFilters([]);
    setSelectedFormatFilters([]);
    setOpenMultiFilter(null);
    setMultiFilterSearch('');
  };

  const activePerm =
    PERMISSION_LEVELS.find((p) => p.level === permissionLevel) ??
    PERMISSION_LEVELS[0];

  const customFolderById = useMemo(() => {
    const map = new Map<string, CustomFolderNode>();
    for (const f of customFolders) map.set(f.id, f);
    return map;
  }, [customFolders]);

  // Collect all descendant custom folder IDs so parent folders reflect nested files too
  const getDescendantCustomFolderIds = (rootCustomId: string): Set<string> => {
    const visited = new Set<string>([rootCustomId]);
    const queue = [rootCustomId];
    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (const f of customFolders) {
        if (f.parentId === curr && !visited.has(f.id)) {
          visited.add(f.id);
          queue.push(f.id);
        }
      }
    }
    return visited;
  };

  // Resolve documents displayed when inspecting a given folder ID
  const getDocsForFolder = (folderId: string): ArchiveDocument[] => {
    if (folderId === 'root' || folderId === 'all') return accessibleDocs;
    if (folderId === 'favorites') {
      return accessibleDocs.filter((d) => favoriteDocIds.includes(d.id));
    }
    if (folderId === 'user') {
      return accessibleDocs.filter(
        (d) =>
          d.isUserUpload ||
          (d.linkedCustomFolderIds && d.linkedCustomFolderIds.length > 0)
      );
    }
    if (
      folderId === 'all-type' ||
      folderId === 'all-project' ||
      folderId === 'all-dept' ||
      folderId === 'all-author'
    ) {
      return accessibleDocs;
    }
    if (folderId.startsWith('type::')) {
      const target = folderId.slice('type::'.length);
      return accessibleDocs.filter((d) => getDocumentTypes(d).includes(target));
    }
    if (folderId === UNASSIGNED_PROJECT_FOLDER_ID) {
      return accessibleDocs.filter((d) => isUnassignedProjectName(d.project));
    }
    if (folderId.startsWith('project::')) {
      const target = folderId.slice('project::'.length);
      return accessibleDocs.filter((d) => (d.project ?? '').trim() === target);
    }
    if (folderId.startsWith('dept::')) {
      const target = folderId.slice('dept::'.length);
      return accessibleDocs.filter((d) => d.department === target);
    }
    if (folderId.startsWith('author::')) {
      const target = folderId.slice('author::'.length);
      return accessibleDocs.filter((d) => d.author === target);
    }
    if (customFolderById.has(folderId)) {
      const ids = getDescendantCustomFolderIds(folderId);
      return accessibleDocs.filter(
        (d) =>
          (d.customFolderId && ids.has(d.customFolderId)) ||
          (d.linkedCustomFolderIds &&
            d.linkedCustomFolderIds.some((lid) => ids.has(lid)))
      );
    }
    return [];
  };

  const getFolderLabel = (folderId: string): string => {
    if (folderId === 'root') return '문서함';
    if (folderId === 'favorites') return '즐겨찾기';
    if (folderId === 'user') return '사용자 폴더';
    if (folderId === 'all') return '전체 폴더';
    if (folderId === 'all-type') return '문서 유형별';
    if (folderId === 'all-project') return '프로젝트별';
    if (folderId === 'all-dept') return '부서별';
    if (folderId === 'all-author') return '게시자별';
    if (folderId.startsWith('type::')) return folderId.slice('type::'.length);
    if (folderId === UNASSIGNED_PROJECT_FOLDER_ID) return '프로젝트 미지정';
    if (folderId.startsWith('project::')) return folderId.slice('project::'.length);
    if (folderId.startsWith('dept::')) return folderId.slice('dept::'.length);
    if (folderId.startsWith('author::')) return folderId.slice('author::'.length);
    return customFolderById.get(folderId)?.name ?? '폴더';
  };

  // Resolve child folders for any parent ID (recursive!)
  const getChildFolders = (parentId: string): ResolvedFolder[] => {
    const customChildren = customFolders
      .filter((f) => f.parentId === parentId)
      .map((f): ResolvedFolder => {
        const subCount = customFolders.filter((c) => c.parentId === f.id).length;
        const docs = getDocsForFolder(f.id);
        return {
          id: f.id,
          name: f.name,
          subtitle: subCount > 0 ? `하위 폴더 ${subCount}` : '사용자 폴더',
          colorIndex: f.colorIndex % FOLDER_PALETTES.length,
          hasSubfolders: subCount > 0,
          canHaveSubfolders: true,
          docCount: docs.length,
          subfolderCount: subCount,
          isCustom: true,
        };
      });

    if (parentId === 'root') {
      const favDocs = getDocsForFolder('favorites');
      const userDocs = getDocsForFolder('user');
      const userSubs = customFolders.filter((f) => f.parentId === 'user').length;
      return [
        {
          id: 'favorites',
          name: '즐겨찾기',
          subtitle: '별표시 문서 모음',
          colorIndex: 4,
          hasSubfolders: false,
          canHaveSubfolders: false,
          docCount: favDocs.length,
          subfolderCount: 0,
        },
        {
          id: 'user',
          name: '사용자 폴더',
          subtitle: '폴더·파일 자유 추가',
          colorIndex: 1,
          hasSubfolders: true,
          canHaveSubfolders: true,
          docCount: userDocs.length,
          subfolderCount: userSubs,
        },
        {
          id: 'all',
          name: '전체 폴더',
          subtitle: '프로젝트·부서·게시자',
          colorIndex: 0,
          hasSubfolders: true,
          canHaveSubfolders: true,
          docCount: accessibleDocs.length,
          subfolderCount: 3,
        },
        ...customChildren,
      ];
    }

    if (parentId === 'all') {
      const projects = Array.from(new Set(accessibleDocs.map((d) => d.project)));
      const depts = Array.from(new Set(accessibleDocs.map((d) => d.department)));
      const authors = Array.from(new Set(accessibleDocs.map((d) => d.author)));
      return [
        {
          id: 'all-project',
          name: '프로젝트별',
          subtitle: `${projects.length}개 프로젝트`,
          colorIndex: 1,
          hasSubfolders: true,
          canHaveSubfolders: true,
          docCount: accessibleDocs.length,
          subfolderCount: projects.length,
        },
        {
          id: 'all-dept',
          name: '부서별',
          subtitle: `${depts.length}개 부서`,
          colorIndex: 2,
          hasSubfolders: true,
          canHaveSubfolders: true,
          docCount: accessibleDocs.length,
          subfolderCount: depts.length,
        },
        {
          id: 'all-author',
          name: '게시자별',
          subtitle: `${authors.length}명 게시자`,
          colorIndex: 5,
          hasSubfolders: true,
          canHaveSubfolders: true,
          docCount: accessibleDocs.length,
          subfolderCount: authors.length,
        },
        ...customChildren,
      ];
    }

    if (parentId === 'all-type') {
      const typeFolders: ResolvedFolder[] = DOCUMENT_TYPES.map((dt, idx) => {
        const id = `type::${dt}`;
        const subCount = customFolders.filter((c) => c.parentId === id).length;
        const docs = accessibleDocs.filter((d) => d.docType === dt);
        return {
          id,
          name: dt,
          subtitle: docs.length > 0 ? `문서 ${docs.length}건` : '비어 있음',
          colorIndex: idx % FOLDER_PALETTES.length,
          hasSubfolders: subCount > 0,
          canHaveSubfolders: true,
          docCount: docs.length,
          subfolderCount: subCount,
        };
      });
      return [...typeFolders, ...customChildren];
    }

    if (parentId === 'all-project') {
      const filteredEntries = folderSearchQuery.trim()
        ? projectDirectoryEntries.filter((entry) =>
            matchesProjectQuery(entry.name, entry.code, folderSearchQuery)
          )
        : projectDirectoryEntries;
      return [
        ...filteredEntries.map((entry, idx): ResolvedFolder => {
          const subCount = customFolders.filter(
            (c) => c.parentId === entry.folderId
          ).length;
          return {
            id: entry.folderId,
            name: entry.name,
            subtitle: entry.code
              ? `${entry.code} · 문서 ${entry.docCount}건`
              : `문서 ${entry.docCount}건`,
            colorIndex: entry.isUnassigned
              ? 4
              : (idx + 1) % FOLDER_PALETTES.length,
            hasSubfolders: subCount > 0,
            canHaveSubfolders: !entry.isUnassigned,
            docCount: entry.docCount,
            subfolderCount: subCount,
          };
        }),
        ...customChildren,
      ];
    }

    if (parentId === 'all-dept') {
      const depts = Array.from(new Set(accessibleDocs.map((d) => d.department)));
      return [
        ...depts.map((dept, idx): ResolvedFolder => {
          const id = `dept::${dept}`;
          const subCount = customFolders.filter((c) => c.parentId === id).length;
          const docs = accessibleDocs.filter((d) => d.department === dept);
          return {
            id,
            name: dept,
            subtitle: `문서 ${docs.length}건`,
            colorIndex: (idx + 2) % FOLDER_PALETTES.length,
            hasSubfolders: subCount > 0,
            canHaveSubfolders: true,
            docCount: docs.length,
            subfolderCount: subCount,
          };
        }),
        ...customChildren,
      ];
    }

    if (parentId === 'all-author') {
      const authors = Array.from(new Set(accessibleDocs.map((d) => d.author)));
      return [
        ...authors.map((author, idx): ResolvedFolder => {
          const id = `author::${author}`;
          const subCount = customFolders.filter((c) => c.parentId === id).length;
          const docs = accessibleDocs.filter((d) => d.author === author);
          return {
            id,
            name: author,
            subtitle: `문서 ${docs.length}건`,
            colorIndex: (idx + 4) % FOLDER_PALETTES.length,
            hasSubfolders: subCount > 0,
            canHaveSubfolders: true,
            docCount: docs.length,
            subfolderCount: subCount,
          };
        }),
        ...customChildren,
      ];
    }

    // For 'user' or any custom folder ID (infinite recursive nesting!)
    return customChildren;
  };

  // Current parent container whose children are shown in the active horizontal full-size deck
  const currentParentId =
    enteredPath.length > 0 ? enteredPath[enteredPath.length - 1] : 'root';

  const activeDeckFolders = getChildFolders(currentParentId);

  // What folder's documents are displayed in the upper stage
  const viewingFolderId = selectedId ?? currentParentId;

  const baseFolderDocs = useMemo(
    () => getDocsForFolder(viewingFolderId),
    [accessibleDocs, viewingFolderId, favoriteDocIds, customFolders]
  );

  // Category counts reflect the currently viewed folder's documents
  const radialCategories = useMemo<RadialCategoryItem[]>(() => {
    return DOCUMENT_TYPES.map((dt) => ({
      name: dt,
      count: baseFolderDocs.filter((d) => getDocumentTypes(d).includes(dt))
        .length,
    }));
  }, [baseFolderDocs]);

  const handleSelectAllTypes = () => {
    setTypeSelectionMode('all');
    setSelectedCategoryTypes([]);
  };

  const handleSelectNoTypes = () => {
    setTypeSelectionMode('none');
    setSelectedCategoryTypes([]);
  };

  const handleToggleCategoryType = (typeName: string) => {
    // From 'all' (default) or 'none', clicking any type switches to custom multi-select with that type only
    if (typeSelectionMode !== 'custom') {
      setTypeSelectionMode('custom');
      setSelectedCategoryTypes([typeName]);
      return;
    }

    setSelectedCategoryTypes((prev) => {
      if (prev.includes(typeName)) {
        const next = prev.filter((t) => t !== typeName);
        if (next.length === 0) {
          setTypeSelectionMode('all');
        }
        return next;
      }
      return [...prev, typeName];
    });
  };

  // Deduplicated multi-select filtering + search + column sorting shared across Card & List views
  const viewingDocs = useMemo(() => {
    let list: ArchiveDocument[];
    if (typeSelectionMode === 'none') {
      list = [];
    } else if (
      typeSelectionMode === 'custom' &&
      selectedCategoryTypes.length > 0
    ) {
      const selectedSet = new Set(selectedCategoryTypes);
      const seenIds = new Set<string>();
      list = [];
      for (const doc of baseFolderDocs) {
        if (seenIds.has(doc.id)) continue;
        if (getDocumentTypes(doc).some((t) => selectedSet.has(t))) {
          seenIds.add(doc.id);
          list.push(doc);
        }
      }
    } else {
      list = baseFolderDocs;
    }

    // Apply multi-select faceted filters (OR within each facet, AND across facets)
    if (selectedProjectFilters.length > 0) {
      const projSet = new Set(selectedProjectFilters);
      list = list.filter((doc) =>
        isUnassignedProjectName(doc.project)
          ? projSet.has('__unassigned__')
          : projSet.has(doc.project.trim())
      );
    }
    if (selectedDeptFilters.length > 0) {
      const deptSet = new Set(selectedDeptFilters);
      list = list.filter((doc) => deptSet.has((doc.department ?? '').trim()));
    }
    if (selectedAuthorFilters.length > 0) {
      const authorSet = new Set(selectedAuthorFilters);
      list = list.filter((doc) => authorSet.has((doc.author ?? '').trim()));
    }
    if (selectedFormatFilters.length > 0) {
      const formatSet = new Set(selectedFormatFilters);
      list = list.filter((doc) =>
        formatSet.has(normalizeFormatBucket(doc.fileFormat))
      );
    }

    const q = folderSearchQuery.trim().toLowerCase();
    if (q) {
      // If user explicitly picked a project folder via project search, keep all docs of that project
      const selectedProjectEntry = viewingFolderId.startsWith('project::')
        ? projectDirectoryEntries.find((e) => e.folderId === viewingFolderId)
        : null;
      const queryMatchesSelectedProject = Boolean(
        selectedProjectEntry &&
          matchesProjectQuery(
            selectedProjectEntry.name,
            selectedProjectEntry.code,
            folderSearchQuery
          )
      );

      if (!queryMatchesSelectedProject) {
        list = list.filter((doc) => {
          const types = getDocumentTypes(doc).join(' ').toLowerCase();
          const scopeText = formatDocumentScopeSummary(doc, userNameById)
            .allLabels.join(' ')
            .toLowerCase();
          const trimmedProj = (doc.project ?? '').trim();
          const projectCode = projectCodeByName.get(trimmedProj);
          const projDisplayName = isUnassignedProjectName(doc.project)
            ? '프로젝트 미지정'
            : trimmedProj;
          return (
            doc.title.toLowerCase().includes(q) ||
            doc.author.toLowerCase().includes(q) ||
            doc.department.toLowerCase().includes(q) ||
            matchesProjectQuery(projDisplayName, projectCode, folderSearchQuery) ||
            types.includes(q) ||
            scopeText.includes(q)
          );
        });
      }
    }

    const sorted = [...list];
    const dir = sortDir === 'asc' ? 1 : -1;
    sorted.sort((a, b) => {
      switch (sortKey) {
        case 'title':
          return a.title.localeCompare(b.title, 'ko') * dir;
        case 'docType':
          return (
            formatDocumentTypesSummary(a).primaryLabel.localeCompare(
              formatDocumentTypesSummary(b).primaryLabel,
              'ko'
            ) * dir
          );
        case 'project':
          return (a.project || '-').localeCompare(b.project || '-', 'ko') * dir;
        case 'author':
          return a.author.localeCompare(b.author, 'ko') * dir;
        case 'department':
          return a.department.localeCompare(b.department, 'ko') * dir;
        case 'scope':
          return (
            formatDocumentScopeSummary(a, userNameById).primaryLabel.localeCompare(
              formatDocumentScopeSummary(b, userNameById).primaryLabel,
              'ko'
            ) * dir
          );
        case 'date':
        default:
          return a.date.localeCompare(b.date) * dir;
      }
    });
    return sorted;
  }, [
    baseFolderDocs,
    viewingFolderId,
    projectDirectoryEntries,
    selectedProjectFilters,
    selectedDeptFilters,
    selectedAuthorFilters,
    selectedFormatFilters,
    typeSelectionMode,
    selectedCategoryTypes,
    folderSearchQuery,
    sortKey,
    sortDir,
    userNameById,
  ]);

  const editingInfoDoc = useMemo(
    () =>
      editingInfoDocId
        ? documents.find((d) => d.id === editingInfoDocId) ?? null
        : null,
    [editingInfoDocId, documents]
  );
  const managingScopeDoc = useMemo(
    () =>
      managingScopeDocId
        ? documents.find((d) => d.id === managingScopeDocId) ?? null
        : null,
    [managingScopeDocId, documents]
  );
  const addingFolderDoc = useMemo(
    () =>
      addingFolderDocId
        ? documents.find((d) => d.id === addingFolderDocId) ?? null
        : null,
    [addingFolderDocId, documents]
  );
  const deleteRequestDoc = useMemo(
    () =>
      deleteRequestDocId
        ? documents.find((d) => d.id === deleteRequestDocId) ?? null
        : null,
    [deleteRequestDocId, documents]
  );

  const viewingTitle = getFolderLabel(viewingFolderId);
  const isProjectExplorationView =
    currentParentId === 'all-project' || viewingFolderId === 'all-project';

  // Ancestor mini-stacks on the left: one compact stack for each level we drilled down from!
  const ancestorLevels = enteredPath.map((enteredId, idx) => {
    const levelParentId = idx === 0 ? 'root' : enteredPath[idx - 1];
    return {
      depth: idx,
      parentId: levelParentId,
      parentLabel: getFolderLabel(levelParentId),
      elevatedId: enteredId,
      siblings: getChildFolders(levelParentId),
    };
  });

  // Handle clicking a folder in the active horizontal deck
  const handleFolderClick = (folder: ResolvedFolder) => {
    setIsDeleteRequestsView(false);
    setAddingFolder(false);

    // If this folder has subfolders (like 사용자 폴더, 전체 폴더, 문서 유형별, 개인 업무 자료...)
    // OR if the user clicks an already-selected folder that can hold subfolders -> drill inside!
    if (
      folder.hasSubfolders ||
      (selectedId === folder.id && folder.canHaveSubfolders)
    ) {
      setEnteredPath((prev) => [...prev, folder.id]);
      setSelectedId(null);
      setHoveredId(null);
      if (deckScrollRef.current) {
        deckScrollRef.current.scrollTo({ left: 0, behavior: 'smooth' });
      }
      return;
    }

    // Otherwise lock this folder in its elevated hover height while browsing its documents
    setSelectedId(folder.id);
  };

  // Click on an ancestor mini stack on the left -> return to that level (mini folders grow back to full size!)
  const handleReturnToAncestorDepth = (depth: number, selectFolderId?: string) => {
    setAddingFolder(false);
    setEnteredPath((prev) => prev.slice(0, depth));
    setSelectedId(selectFolderId ?? null);
    setHoveredId(null);
  };

  const handleGoUpOneLevel = () => {
    if (enteredPath.length === 0) return;
    const exitedId = enteredPath[enteredPath.length - 1];
    setEnteredPath((prev) => prev.slice(0, -1));
    setSelectedId(exitedId);
    setAddingFolder(false);
  };

  const handleCreateNewFolder = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newFolderName.trim();
    if (!cleaned) return;
    // If a custom/container folder is currently selected in the active deck, allow creating inside currentParentId
    const targetParent =
      currentParentId === 'root' ? 'user' : currentParentId;

    const created = onCreateFolder(targetParent, cleaned, newFolderColor);
    if (currentParentId === 'root') {
      // Automatically enter 사용자 폴더 so user immediately sees their brand new folder!
      setEnteredPath(['user']);
    }
    setSelectedId(created.id);
    setNewFolderName('');
    setAddingFolder(false);
  };

  // Horizontal wheel scrolling for the long fanned folder deck (especially 30+ document types!)
  const handleDeckWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = deckScrollRef.current;
    if (!el) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) > 0.5) {
      el.scrollLeft += delta;
    }
  };

  const nudgeDeck = (dir: -1 | 1) => {
    deckScrollRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const isDenseDeck = activeDeckFolders.length > 6;

  // Determine upload target customFolderId if currently inside/selecting a custom folder
  const uploadTargetCustomId = customFolderById.has(viewingFolderId)
    ? viewingFolderId
    : undefined;

  return (
    <AnimatePresence>
      {activeFolder && (
        <motion.div
          key="spatial-folder-explorer"
          data-ui-chrome
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.08 } }}
          transition={{ duration: 0.14 }}
          onPointerDown={(e) => e.stopPropagation()}
          style={
            isFullscreen
              ? { backgroundColor: 'var(--ds-bg-base)' }
              : undefined
          }
          className={`fixed inset-0 h-[100dvh] flex flex-col justify-between pointer-events-none transition-[padding] duration-200 ${
            isFullscreen
              ? 'z-[55] p-0 ds-modal-shell ds-modal-shell-opaque'
              : 'z-35 pt-7 md:pt-20 pb-2.5 sm:pb-4 px-2.5 sm:px-6'
          }`}
        >
          {/* Shared SVG clipPath for seamless unified folder backplate + integrated index tab */}
          <svg
            width="0"
            height="0"
            aria-hidden="true"
            className="absolute pointer-events-none"
          >
            <defs>
              <clipPath
                id="ds-folder-backplate-clip"
                clipPathUnits="objectBoundingBox"
              >
                <path d="M 0.0709 0.0035 L 0.5135 0.0035 C 0.5946 0.0035 0.6216 0.1094 0.7095 0.1094 L 0.9291 0.1094 Q 0.996 0.1094 0.996 0.1676 L 0.996 0.9382 Q 0.996 0.9965 0.9291 0.9965 L 0.0709 0.9965 Q 0.004 0.9965 0.004 0.9382 L 0.004 0.0618 Q 0.004 0.0035 0.0709 0.0035 Z" />
              </clipPath>
            </defs>
          </svg>

          {/* Subtle click-outside backdrop */}
          {!isFullscreen && (
            <div
              onClick={onClose}
              className="fixed inset-0 bg-ds-base/45 pointer-events-auto"
            />
          )}

          {/* ==================== UPPER STAGE: ACTIVE FOLDER CONTENTS ==================== */}
          <motion.section
            role="dialog"
            aria-modal="true"
            aria-label={`${viewingTitle} 문서 탐색기`}
            initial={isFullscreen ? false : { opacity: 0, y: -14, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              isFullscreen
                ? { opacity: 0, transition: { duration: 0.08 } }
                : { opacity: 0, y: -10, scale: 0.97 }
            }
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className={`relative z-10 pointer-events-auto w-full mx-auto flex-1 min-h-0 text-ds-ink flex flex-col overflow-hidden transition-[border-radius,max-width] duration-200 ${
              isFullscreen
                ? 'max-w-none mb-0 rounded-none border-0 border-b border-ds-border-subtle shadow-none bg-transparent'
                : 'max-w-[1280px] mb-2 sm:mb-2.5 ds-modal-shell border border-ds-border shadow-2xl rounded-2xl sm:rounded-3xl'
            }`}
          >
            {/* Top Bar: Breadcrumb + Title + Upload + Close */}
            <div className="px-3.5 sm:px-5 py-2 sm:py-3.5 border-b border-ds-ink/10 flex flex-wrap items-center justify-between gap-2 sm:gap-3 shrink-0">
              <div className="flex items-center gap-2.5 min-w-[200px] flex-1">
                {enteredPath.length > 0 && (
                  <button
                    type="button"
                    onClick={handleGoUpOneLevel}
                    aria-label="상위 폴더로 이동"
                    className="w-8 h-8 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/14 flex items-center justify-center text-ds-ink transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}

                <div className="min-w-0 flex-1">
                  {/* Breadcrumb Trail */}
                  <div className="flex items-center gap-1 text-[11px] text-ds-ink/52 whitespace-nowrap overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleReturnToAncestorDepth(0)}
                      className="hover:text-ds-ink transition-colors cursor-pointer shrink-0"
                    >
                      문서함
                    </button>
                    {enteredPath.map((id, idx) => (
                      <React.Fragment key={id}>
                        <ChevronRight className="w-3 h-3 text-ds-ink/35 shrink-0" />
                        <button
                          type="button"
                          onClick={() => handleReturnToAncestorDepth(idx + 1)}
                          className="hover:text-ds-ink transition-colors cursor-pointer truncate max-w-[140px]"
                        >
                          {getFolderLabel(id)}
                        </button>
                      </React.Fragment>
                    ))}
                    {selectedId && selectedId !== currentParentId && (
                      <>
                        <ChevronRight className="w-3 h-3 text-ds-ink/35 shrink-0" />
                        <span className="ds-accent-text font-medium truncate max-w-[160px]">
                          {getFolderLabel(selectedId)}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Active Folder Title + Permission Scope */}
                  <div className="flex items-center gap-2 sm:gap-2.5 mt-0.5 min-w-0">
                    <h2 className="font-display text-[15px] sm:text-[17px] font-semibold text-ds-ink tracking-tight truncate">
                      {isDeleteRequestsView ? '삭제 요청 관리' : viewingTitle}
                    </h2>
                    {!isDeleteRequestsView && (
                      <span className="text-[11px] sm:text-[11.5px] text-ds-ink/60 tabular-nums whitespace-nowrap shrink-0">
                        문서 {viewingDocs.length}건
                      </span>
                    )}
                    <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] text-ds-ink/62 whitespace-nowrap shrink-0">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{
                          backgroundColor: activePerm.swatch,
                          boxShadow: `0 0 8px ${activePerm.swatch}`,
                        }}
                      />
                      <Shield className="w-3 h-3 text-ds-ink/50" />
                      <span>
                        {activePerm.roleLabel} ({activePerm.colorNameKo})
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
                {/* Mobile shortcut to 삭제 요청 관리 (desktop uses left sidebar footer menu) */}
                <button
                  type="button"
                  onClick={() => setIsDeleteRequestsView((prev) => !prev)}
                  aria-pressed={isDeleteRequestsView}
                  title="삭제 요청 관리"
                  className={`md:hidden relative w-8 h-8 rounded-xl border flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                    isDeleteRequestsView
                      ? 'ds-accent-badge border-ds-accent'
                      : 'bg-ds-ink/10 hover:bg-ds-ink/20 border-ds-ink/14 text-ds-ink/85'
                  }`}
                >
                  <Trash2 className="w-4 h-4" />
                  {myPendingDeleteCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full ds-badge-warning text-[9.5px] font-bold tabular-nums flex items-center justify-center">
                      {myPendingDeleteCount}
                    </span>
                  )}
                </button>

                {/* Inline Folder Search Input (preserved across Card/List switches) */}
                <div className="hidden lg:flex items-center gap-1.5 px-2.5 h-8 sm:h-9 w-[200px] xl:w-[230px] rounded-xl ds-input">
                  <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                  <input
                    type="text"
                    value={folderSearchQuery}
                    onChange={(e) => setFolderSearchQuery(e.target.value)}
                    placeholder={
                      isProjectExplorationView
                        ? '프로젝트명 또는 프로젝트 코드 검색'
                        : '문서명, 프로젝트, 게시자 검색'
                    }
                    aria-label={
                      isProjectExplorationView
                        ? '프로젝트명 또는 프로젝트 코드 검색'
                        : '현재 폴더 문서 검색'
                    }
                    className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                  />
                  {folderSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setFolderSearchQuery('')}
                      aria-label="검색어 지우기"
                      className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Card View / List View Segmented Icon Toggle */}
                <div
                  role="group"
                  aria-label="문서 보기 방식 전환"
                  className="bg-ds-ink/[0.08] border border-ds-ink/14 p-0.5 rounded-xl flex items-center gap-0.5 shrink-0"
                >
                  <button
                    type="button"
                    onClick={() => handleChangeViewMode('card')}
                    aria-pressed={viewMode === 'card'}
                    aria-label="카드 보기"
                    title="카드 보기"
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                      viewMode === 'card'
                        ? 'ds-btn-solid shadow-sm'
                        : 'text-ds-ink/60 hover:text-ds-ink hover:bg-ds-ink/10'
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleChangeViewMode('list')}
                    aria-pressed={viewMode === 'list'}
                    aria-label="리스트 보기"
                    title="리스트 보기"
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                      viewMode === 'list'
                        ? 'ds-btn-solid shadow-sm'
                        : 'text-ds-ink/60 hover:text-ds-ink hover:bg-ds-ink/10'
                    }`}
                  >
                    <List className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  </button>
                </div>

                {/* Drill into selected leaf folder to create nested subfolders inside it */}
                {selectedId &&
                  selectedId !== 'favorites' &&
                  selectedId !== currentParentId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEnteredPath((prev) => [...prev, selectedId]);
                        setSelectedId(null);
                      }}
                      className="px-2.5 sm:px-3 py-1.5 rounded-xl ds-btn-soft text-[11px] sm:text-xs font-medium flex items-center gap-1 sm:gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span className="sm:hidden">열기</span>
                      <span className="hidden sm:inline">폴더 안으로</span>
                    </button>
                  )}

                {/* Quick File Upload into Current Folder */}
                <label className="px-2.5 sm:px-3 py-1.5 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/14 text-[11px] sm:text-xs font-medium text-ds-ink flex items-center gap-1 sm:gap-1.5 cursor-pointer transition-colors whitespace-nowrap">
                  <Upload className="w-3.5 h-3.5 ds-accent-icon" />
                  <span className="sm:hidden">추가</span>
                  <span className="hidden sm:inline">파일 추가</span>
                  <input
                    type="file"
                    multiple
                    accept=".hwp,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.pdf,.html,.htm,.png,.jpg,.jpeg,.webp,.txt"
                    className="hidden"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        onUploadFiles(e.target.files, uploadTargetCustomId);
                        e.target.value = '';
                      }
                    }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setIsFullscreen((prev) => !prev)}
                  title={isFullscreen ? '원래 크기로 축소' : '전체 화면'}
                  aria-label={isFullscreen ? '원래 크기로 축소' : '전체 화면으로 확대'}
                  aria-pressed={isFullscreen}
                  className="hidden md:flex w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/20 border border-ds-ink/14 items-center justify-center text-ds-ink/85 hover:text-ds-ink transition-colors cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                  ) : (
                    <Maximize className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="문서 폴더 닫기"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/20 border border-ds-ink/14 flex items-center justify-center text-ds-ink/85 hover:text-ds-ink transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                </button>
              </div>
            </div>

            {/* Main Content Body: Desktop Rounded-Rail Sidebar + Mobile Quick Filter Strip + Document List */}
            <div className="flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
              <RadialCategorySidebar
                categories={radialCategories}
                selectionMode={typeSelectionMode}
                selectedTypes={selectedCategoryTypes}
                onToggleType={(typeName) => {
                  setIsDeleteRequestsView(false);
                  handleToggleCategoryType(typeName);
                }}
                onSelectAll={() => {
                  setIsDeleteRequestsView(false);
                  handleSelectAllTypes();
                }}
                onSelectNone={() => {
                  setIsDeleteRequestsView(false);
                  handleSelectNoTypes();
                }}
                focusRequest={radialFocusRequest}
                footerSlot={
                  <button
                    type="button"
                    onClick={() => setIsDeleteRequestsView((prev) => !prev)}
                    aria-pressed={isDeleteRequestsView}
                    className={`w-full px-3 py-2.5 rounded-xl border text-left text-xs font-semibold flex items-center justify-between gap-2 transition-all cursor-pointer ${
                      isDeleteRequestsView
                        ? 'ds-accent-badge border-ds-accent shadow-sm'
                        : 'bg-ds-ink/[0.04] hover:bg-ds-ink/[0.1] border-ds-border-subtle text-ds-ink/85 hover:text-ds-ink'
                    }`}
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <Trash2 className="w-4 h-4 shrink-0" />
                      <span className="truncate">삭제 요청 관리</span>
                    </span>
                    {myPendingDeleteCount > 0 && (
                      <span
                        aria-label={`승인 대기 ${myPendingDeleteCount}건`}
                        className="min-w-[20px] h-5 px-1.5 rounded-full ds-badge-warning text-[10.5px] font-bold tabular-nums inline-flex items-center justify-center shrink-0"
                      >
                        {myPendingDeleteCount}
                      </span>
                    )}
                  </button>
                }
              />

              {isDeleteRequestsView ? (
                <DeleteRequestManagementPanel
                  requests={deleteRequests}
                  documents={documents}
                  viewerContext={viewerContext}
                  onCancelRequest={onCancelDeleteRequest}
                  onApproveRequest={onApproveDeleteRequest}
                  onRejectRequest={onRejectDeleteRequest}
                  onBackToDocs={() => setIsDeleteRequestsView(false)}
                  onActionFeedback={showActionFeedback}
                />
              ) : (
              <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
                {/* Mobile-only 1-row Quick Type Filter Strip + Bottom Sheet */}
                <MobileTypeFilterBar
                  categories={radialCategories}
                  selectionMode={typeSelectionMode}
                  selectedTypes={selectedCategoryTypes}
                  matchedDocCount={viewingDocs.length}
                  onToggleType={handleToggleCategoryType}
                  onSelectAll={handleSelectAllTypes}
                  onSelectNone={handleSelectNoTypes}
                  onSheetOpenChange={onMobileOverlayChange}
                />

                {/* Compact Mobile/Tablet Search Input */}
                <div className="lg:hidden px-3.5 pt-2 shrink-0">
                  <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-xl ds-input">
                    <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                    <input
                      type="text"
                      value={folderSearchQuery}
                      onChange={(e) => setFolderSearchQuery(e.target.value)}
                      placeholder="문서명, 프로젝트, 게시자 검색"
                      aria-label="현재 폴더 문서 검색"
                      className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                    />
                    {folderSearchQuery && (
                      <button
                        type="button"
                        onClick={() => setFolderSearchQuery('')}
                        aria-label="검색어 지우기"
                        className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Selected Type Chips Bar (shown only when custom/none types are active or an action toast is visible) */}
                {(typeSelectionMode !== 'all' || Boolean(actionToast)) && (
                <div
                  className="flex px-3.5 sm:px-5 py-2 sm:py-2.5 border-b border-ds-border-subtle flex-wrap items-center justify-between gap-2 shrink-0 min-h-[40px] sm:min-h-[44px]"
                >
                  {typeSelectionMode === 'custom' &&
                  selectedCategoryTypes.length > 0 ? (
                    <>
                      <div className="flex flex-wrap items-center gap-1.5 flex-1 min-w-0">
                        {selectedCategoryTypes.map((cat) => (
                          <span
                            key={cat}
                            className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-full ds-accent-badge text-[11.5px] font-semibold whitespace-nowrap"
                          >
                            <button
                              type="button"
                              onClick={() =>
                                setRadialFocusRequest({
                                  name: cat,
                                  seq: Date.now(),
                                })
                              }
                              title="해당 유형으로 목록 이동"
                              className="hover:underline cursor-pointer"
                            >
                              {cat}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleCategoryType(cat)}
                              aria-label={`${cat} 선택 해제`}
                              className="w-4 h-4 rounded-full hover:bg-ds-ink/15 flex items-center justify-center cursor-pointer transition-colors"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        ))}
                      </div>
                      <button
                        type="button"
                        onClick={handleSelectAllTypes}
                        className="text-[11.5px] font-semibold text-ds-ink/65 hover:text-ds-ink underline cursor-pointer whitespace-nowrap shrink-0"
                      >
                        전체 선택으로 돌아가기
                      </button>
                    </>
                  ) : typeSelectionMode === 'none' ? (
                    <div className="flex items-center justify-between w-full gap-2 text-[11.5px] text-ds-ink/58">
                      <span>
                        유형이 선택되지 않았습니다. 왼쪽에서 원하는 유형을
                        선택해 보세요.
                      </span>
                      <button
                        type="button"
                        onClick={handleSelectAllTypes}
                        className="text-[11.5px] font-semibold ds-accent-text hover:underline cursor-pointer whitespace-nowrap shrink-0"
                      >
                        전체 선택
                      </button>
                    </div>
                  ) : actionToast ? (
                    <div className="flex items-center w-full gap-2 text-[11.5px]">
                      <span className="inline-flex items-center gap-1.5 font-semibold ds-accent-text">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{actionToast}</span>
                      </span>
                    </div>
                  ) : null}
                </div>
                )}

                {/* Multi-Select Faceted Filter Bar (프로젝트 · 부서 · 게시자 · 문서 형식 — OR within, AND across) */}
                <div
                  ref={multiFilterBarRef}
                  className="relative z-40 px-3.5 sm:px-5 py-2 border-b border-ds-border-subtle flex flex-col gap-2 shrink-0 bg-ds-ink/[0.015]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {/* 1. 프로젝트 다중 필터 */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => {
                            setMultiFilterSearch('');
                            setOpenMultiFilter((prev) =>
                              prev === 'project' ? null : 'project'
                            );
                          }}
                          className={`h-7 px-2.5 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            selectedProjectFilters.length > 0 ||
                            openMultiFilter === 'project'
                              ? 'ds-accent-badge border-ds-accent font-semibold'
                              : 'bg-ds-ink/[0.05] hover:bg-ds-ink/[0.1] border-ds-ink/12 text-ds-ink/80'
                          }`}
                        >
                          <FolderKanban className="w-3.5 h-3.5 shrink-0" />
                          <span>프로젝트</span>
                          {selectedProjectFilters.length > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-ds-accent/25 text-[10px] font-bold tabular-nums">
                              {selectedProjectFilters.length}
                            </span>
                          )}
                          <ChevronDown className="w-3 h-3 opacity-65 shrink-0" />
                        </button>

                        {openMultiFilter === 'project' && (
                          <div className="hidden md:flex absolute left-0 top-full mt-1.5 z-50 w-[270px] sm:w-[300px] rounded-2xl ds-modal-shell border border-ds-ink/18 shadow-2xl p-2 flex-col gap-1.5">
                            <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-xl ds-input">
                              <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                              <input
                                type="text"
                                autoFocus
                                value={multiFilterSearch}
                                onChange={(e) =>
                                  setMultiFilterSearch(e.target.value)
                                }
                                placeholder="프로젝트명 또는 프로젝트 코드 검색"
                                className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                              />
                              {multiFilterSearch && (
                                <button
                                  type="button"
                                  onClick={() => setMultiFilterSearch('')}
                                  className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                            <div className="max-h-[210px] overflow-y-auto mr-scroll flex flex-col gap-0.5 pr-0.5">
                              {(() => {
                                const matched = projectDirectoryEntries.filter(
                                  (entry) =>
                                    matchesProjectQuery(
                                      entry.name,
                                      entry.code,
                                      multiFilterSearch
                                    )
                                );
                                if (matched.length === 0) {
                                  return (
                                    <div className="py-5 text-center text-[11px] text-ds-ink/45">
                                      검색 결과가 없습니다.
                                    </div>
                                  );
                                }
                                return matched.map((entry) => {
                                  const key = entry.isUnassigned
                                    ? '__unassigned__'
                                    : entry.name;
                                  const checked =
                                    selectedProjectFilters.includes(key);
                                  return (
                                    <label
                                      key={entry.folderId}
                                      className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                                        checked
                                          ? 'bg-ds-accent/14'
                                          : 'hover:bg-ds-ink/[0.06]'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2 min-w-0">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() =>
                                            toggleProjectFilter(key)
                                          }
                                          className="w-3.5 h-3.5 accent-[var(--fd-accent)] cursor-pointer shrink-0"
                                        />
                                        <span className="min-w-0 flex flex-col">
                                          <span className="text-xs font-medium text-ds-ink truncate">
                                            {entry.name}
                                          </span>
                                          {entry.code && (
                                            <span className="text-[10px] font-mono text-ds-ink/50 tabular-nums truncate">
                                              {entry.code}
                                            </span>
                                          )}
                                        </span>
                                      </span>
                                      <span className="text-[10px] text-ds-ink/55 tabular-nums shrink-0">
                                        {entry.docCount}건
                                      </span>
                                    </label>
                                  );
                                });
                              })()}
                            </div>
                            {selectedProjectFilters.length > 0 && (
                              <div className="pt-1.5 border-t border-ds-ink/10 flex items-center justify-between px-1 text-[10.5px]">
                                <span className="text-ds-ink/55">
                                  {selectedProjectFilters.length}개 선택됨
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedProjectFilters([])}
                                  className="ds-accent-text hover:underline font-semibold cursor-pointer"
                                >
                                  선택 해제
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* 2. 부서 다중 필터 */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => {
                            setMultiFilterSearch('');
                            setOpenMultiFilter((prev) =>
                              prev === 'dept' ? null : 'dept'
                            );
                          }}
                          className={`h-7 px-2.5 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            selectedDeptFilters.length > 0 ||
                            openMultiFilter === 'dept'
                              ? 'ds-accent-badge border-ds-accent font-semibold'
                              : 'bg-ds-ink/[0.05] hover:bg-ds-ink/[0.1] border-ds-ink/12 text-ds-ink/80'
                          }`}
                        >
                          <Building2 className="w-3.5 h-3.5 shrink-0" />
                          <span>부서</span>
                          {selectedDeptFilters.length > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-ds-accent/25 text-[10px] font-bold tabular-nums">
                              {selectedDeptFilters.length}
                            </span>
                          )}
                          <ChevronDown className="w-3 h-3 opacity-65 shrink-0" />
                        </button>

                        {openMultiFilter === 'dept' && (
                          <div className="hidden md:flex absolute left-0 top-full mt-1.5 z-50 w-[230px] rounded-2xl ds-modal-shell border border-ds-ink/18 shadow-2xl p-2 flex-col gap-1.5">
                            <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-xl ds-input">
                              <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                              <input
                                type="text"
                                autoFocus
                                value={multiFilterSearch}
                                onChange={(e) =>
                                  setMultiFilterSearch(e.target.value)
                                }
                                placeholder="부서명 검색"
                                className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                              />
                            </div>
                            <div className="max-h-[190px] overflow-y-auto mr-scroll flex flex-col gap-0.5 pr-0.5">
                              {(() => {
                                const q = multiFilterSearch.trim().toLowerCase();
                                const matched = q
                                  ? deptFilterOptions.filter((d) =>
                                      d.name.toLowerCase().includes(q)
                                    )
                                  : deptFilterOptions;
                                if (matched.length === 0) {
                                  return (
                                    <div className="py-4 text-center text-[11px] text-ds-ink/45">
                                      검색 결과가 없습니다.
                                    </div>
                                  );
                                }
                                return matched.map((d) => {
                                  const checked = selectedDeptFilters.includes(
                                    d.name
                                  );
                                  return (
                                    <label
                                      key={d.name}
                                      className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                                        checked
                                          ? 'bg-ds-accent/14'
                                          : 'hover:bg-ds-ink/[0.06]'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2 min-w-0">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() =>
                                            toggleDeptFilter(d.name)
                                          }
                                          className="w-3.5 h-3.5 accent-[var(--fd-accent)] cursor-pointer shrink-0"
                                        />
                                        <span className="text-xs font-medium text-ds-ink truncate">
                                          {d.name}
                                        </span>
                                      </span>
                                      <span className="text-[10px] text-ds-ink/55 tabular-nums shrink-0">
                                        {d.docCount}건
                                      </span>
                                    </label>
                                  );
                                });
                              })()}
                            </div>
                            {selectedDeptFilters.length > 0 && (
                              <div className="pt-1.5 border-t border-ds-ink/10 flex items-center justify-between px-1 text-[10.5px]">
                                <span className="text-ds-ink/55">
                                  {selectedDeptFilters.length}개 선택됨
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedDeptFilters([])}
                                  className="ds-accent-text hover:underline font-semibold cursor-pointer"
                                >
                                  선택 해제
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* 3. 게시자 다중 필터 */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => {
                            setMultiFilterSearch('');
                            setOpenMultiFilter((prev) =>
                              prev === 'author' ? null : 'author'
                            );
                          }}
                          className={`h-7 px-2.5 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            selectedAuthorFilters.length > 0 ||
                            openMultiFilter === 'author'
                              ? 'ds-accent-badge border-ds-accent font-semibold'
                              : 'bg-ds-ink/[0.05] hover:bg-ds-ink/[0.1] border-ds-ink/12 text-ds-ink/80'
                          }`}
                        >
                          <User className="w-3.5 h-3.5 shrink-0" />
                          <span>게시자</span>
                          {selectedAuthorFilters.length > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-ds-accent/25 text-[10px] font-bold tabular-nums">
                              {selectedAuthorFilters.length}
                            </span>
                          )}
                          <ChevronDown className="w-3 h-3 opacity-65 shrink-0" />
                        </button>

                        {openMultiFilter === 'author' && (
                          <div className="hidden md:flex absolute left-0 top-full mt-1.5 z-50 w-[220px] rounded-2xl ds-modal-shell border border-ds-ink/18 shadow-2xl p-2 flex-col gap-1.5">
                            <div className="flex items-center gap-1.5 px-2.5 h-8 rounded-xl ds-input">
                              <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                              <input
                                type="text"
                                autoFocus
                                value={multiFilterSearch}
                                onChange={(e) =>
                                  setMultiFilterSearch(e.target.value)
                                }
                                placeholder="게시자명 검색"
                                className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                              />
                            </div>
                            <div className="max-h-[190px] overflow-y-auto mr-scroll flex flex-col gap-0.5 pr-0.5">
                              {(() => {
                                const q = multiFilterSearch.trim().toLowerCase();
                                const matched = q
                                  ? authorFilterOptions.filter((a) =>
                                      a.name.toLowerCase().includes(q)
                                    )
                                  : authorFilterOptions;
                                if (matched.length === 0) {
                                  return (
                                    <div className="py-4 text-center text-[11px] text-ds-ink/45">
                                      검색 결과가 없습니다.
                                    </div>
                                  );
                                }
                                return matched.map((a) => {
                                  const checked =
                                    selectedAuthorFilters.includes(a.name);
                                  return (
                                    <label
                                      key={a.name}
                                      className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                                        checked
                                          ? 'bg-ds-accent/14'
                                          : 'hover:bg-ds-ink/[0.06]'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2 min-w-0">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          onChange={() =>
                                            toggleAuthorFilter(a.name)
                                          }
                                          className="w-3.5 h-3.5 accent-[var(--fd-accent)] cursor-pointer shrink-0"
                                        />
                                        <span className="text-xs font-medium text-ds-ink truncate">
                                          {a.name}
                                        </span>
                                      </span>
                                      <span className="text-[10px] text-ds-ink/55 tabular-nums shrink-0">
                                        {a.docCount}건
                                      </span>
                                    </label>
                                  );
                                });
                              })()}
                            </div>
                            {selectedAuthorFilters.length > 0 && (
                              <div className="pt-1.5 border-t border-ds-ink/10 flex items-center justify-between px-1 text-[10.5px]">
                                <span className="text-ds-ink/55">
                                  {selectedAuthorFilters.length}명 선택됨
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedAuthorFilters([])}
                                  className="ds-accent-text hover:underline font-semibold cursor-pointer"
                                >
                                  선택 해제
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* 4. 문서 형식 다중 필터 (PPT · PDF · EXCEL · WORD · HWP · IMG) */}
                      <div className="relative">
                        <button
                          type="button"
                          onClick={() => {
                            setMultiFilterSearch('');
                            setOpenMultiFilter((prev) =>
                              prev === 'format' ? null : 'format'
                            );
                          }}
                          className={`h-7 px-2.5 rounded-lg text-[11.5px] font-medium inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                            selectedFormatFilters.length > 0 ||
                            openMultiFilter === 'format'
                              ? 'ds-accent-badge border-ds-accent font-semibold'
                              : 'bg-ds-ink/[0.05] hover:bg-ds-ink/[0.1] border-ds-ink/12 text-ds-ink/80'
                          }`}
                        >
                          <FileText className="w-3.5 h-3.5 shrink-0" />
                          <span>문서 형식</span>
                          {selectedFormatFilters.length > 0 && (
                            <span className="px-1.5 py-0.2 rounded-full bg-ds-accent/25 text-[10px] font-bold tabular-nums">
                              {selectedFormatFilters.length}
                            </span>
                          )}
                          <ChevronDown className="w-3 h-3 opacity-65 shrink-0" />
                        </button>

                        {openMultiFilter === 'format' && (
                          <div className="hidden md:flex absolute left-0 top-full mt-1.5 z-50 w-[230px] rounded-2xl ds-modal-shell border border-ds-ink/18 shadow-2xl p-2 flex-col gap-1.5">
                            <div className="max-h-[240px] overflow-y-auto mr-scroll flex flex-col gap-0.5 pr-0.5">
                              {formatDirectoryEntries.map((fmt) => {
                                const checked = selectedFormatFilters.includes(
                                  fmt.id
                                );
                                return (
                                  <label
                                    key={fmt.id}
                                    className={`flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg cursor-pointer transition-colors ${
                                      checked
                                        ? 'bg-ds-accent/14'
                                        : 'hover:bg-ds-ink/[0.06]'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2 min-w-0">
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={() =>
                                          toggleFormatFilter(fmt.id)
                                        }
                                        className="w-3.5 h-3.5 accent-[var(--fd-accent)] cursor-pointer shrink-0"
                                      />
                                      <span className="text-xs font-medium text-ds-ink truncate">
                                        {fmt.label}
                                      </span>
                                    </span>
                                    <span className="text-[10px] text-ds-ink/55 tabular-nums shrink-0">
                                      {fmt.docCount}건
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                            {selectedFormatFilters.length > 0 && (
                              <div className="pt-1.5 border-t border-ds-ink/10 flex items-center justify-between px-1 text-[10.5px]">
                                <span className="text-ds-ink/55">
                                  {selectedFormatFilters.length}개 형식 선택됨
                                </span>
                                <button
                                  type="button"
                                  onClick={() => setSelectedFormatFilters([])}
                                  className="ds-accent-text hover:underline font-semibold cursor-pointer"
                                >
                                  선택 해제
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {hasMultiFilters && (
                      <button
                        type="button"
                        onClick={resetAllMultiFilters}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-ds-ink/65 hover:text-ds-ink hover:bg-ds-ink/[0.08] transition-colors cursor-pointer shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>필터 초기화</span>
                      </button>
                    )}
                  </div>

                  {/* Active Filter Chips (single horizontal scroll row on mobile, wraps on desktop) */}
                  {hasMultiFilters && (
                    <div className="flex flex-nowrap overflow-x-auto md:flex-wrap items-center gap-1.5 mr-scroll pb-0.5">
                      {selectedProjectFilters.map((key) => {
                        const label =
                          key === '__unassigned__' ? '프로젝트 미지정' : key;
                        const code =
                          key === '__unassigned__'
                            ? undefined
                            : projectCodeByName.get(key);
                        return (
                          <span
                            key={`chip-proj-${key}`}
                            className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg ds-accent-badge border border-ds-accent/40 text-[11px]"
                          >
                            <FolderKanban className="w-3 h-3 shrink-0 opacity-80" />
                            <span className="font-medium truncate max-w-[160px]">
                              {label}
                            </span>
                            {code && (
                              <span className="text-[10px] font-mono opacity-75">
                                {code}
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleProjectFilter(key)}
                              aria-label={`${label} 필터 해제`}
                              className="w-4 h-4 rounded hover:bg-ds-ink/15 flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-2.5 h-2.5" />
                            </button>
                          </span>
                        );
                      })}
                      {selectedDeptFilters.map((dept) => (
                        <span
                          key={`chip-dept-${dept}`}
                          className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg bg-ds-ink/[0.08] border border-ds-ink/16 text-[11px] text-ds-ink"
                        >
                          <Building2 className="w-3 h-3 shrink-0 opacity-65" />
                          <span className="font-medium">{dept}</span>
                          <button
                            type="button"
                            onClick={() => toggleDeptFilter(dept)}
                            aria-label={`${dept} 필터 해제`}
                            className="w-4 h-4 rounded hover:bg-ds-ink/15 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      ))}
                      {selectedAuthorFilters.map((author) => (
                        <span
                          key={`chip-author-${author}`}
                          className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg bg-ds-ink/[0.08] border border-ds-ink/16 text-[11px] text-ds-ink"
                        >
                          <User className="w-3 h-3 shrink-0 opacity-65" />
                          <span className="font-medium">{author}</span>
                          <button
                            type="button"
                            onClick={() => toggleAuthorFilter(author)}
                            aria-label={`${author} 필터 해제`}
                            className="w-4 h-4 rounded hover:bg-ds-ink/15 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      ))}
                      {selectedFormatFilters.map((fmtId) => (
                        <span
                          key={`chip-format-${fmtId}`}
                          className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg bg-ds-ink/[0.08] border border-ds-ink/16 text-[11px] text-ds-ink"
                        >
                          <FileText className="w-3 h-3 shrink-0 opacity-65" />
                          <span className="font-mono font-semibold">{fmtId}</span>
                          <button
                            type="button"
                            onClick={() => toggleFormatFilter(fmtId)}
                            aria-label={`${fmtId} 형식 필터 해제`}
                            className="w-4 h-4 rounded hover:bg-ds-ink/15 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Selected Project Active Banner & Project Search Results Strip inside 프로젝트별 */}
                {isProjectExplorationView &&
                  (folderSearchQuery.trim() ||
                    viewingFolderId.startsWith('project::')) && (
                    <div className="px-3.5 sm:px-5 py-2.5 border-b border-ds-border-subtle bg-ds-ink/[0.025] shrink-0 flex flex-col gap-2">
                      {viewingFolderId.startsWith('project::') && (() => {
                        const activeEntry = projectDirectoryEntries.find(
                          (e) => e.folderId === viewingFolderId
                        );
                        if (!activeEntry) return null;
                        return (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[11px] font-semibold text-ds-ink/55 shrink-0">
                                선택된 프로젝트
                              </span>
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg ds-accent-badge border border-ds-accent text-[11.5px] font-semibold min-w-0">
                                <span className="truncate max-w-[240px]">
                                  {activeEntry.name}
                                </span>
                                {activeEntry.code && (
                                  <span className="text-[10.5px] font-mono opacity-80 tabular-nums shrink-0">
                                    {activeEntry.code}
                                  </span>
                                )}
                                <span className="text-[10.5px] tabular-nums opacity-85 shrink-0">
                                  ({activeEntry.docCount}건)
                                </span>
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedId(null);
                                if (currentParentId !== 'all-project') {
                                  setEnteredPath(['all', 'all-project']);
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-ds-ink/[0.07] hover:bg-ds-ink/[0.14] border border-ds-ink/14 text-[11px] font-semibold text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
                            >
                              <X className="w-3 h-3" />
                              <span>전체 프로젝트 보기</span>
                            </button>
                          </div>
                        );
                      })()}

                      {folderSearchQuery.trim() && (() => {
                        const matchedEntries = projectDirectoryEntries.filter(
                          (entry) =>
                            matchesProjectQuery(
                              entry.name,
                              entry.code,
                              folderSearchQuery
                            )
                        );
                        return matchedEntries.length > 0 ? (
                          <div className="flex items-center gap-1.5 flex-wrap max-h-[116px] overflow-y-auto mr-scroll pr-0.5">
                            <span className="text-[11px] font-semibold text-ds-ink/60 mr-1 shrink-0">
                              프로젝트 검색 결과 ({matchedEntries.length})
                            </span>
                            {matchedEntries.map((entry) => {
                              const isPicked =
                                viewingFolderId === entry.folderId;
                              return (
                                <button
                                  key={entry.folderId}
                                  type="button"
                                  onClick={() => {
                                    if (currentParentId !== 'all-project') {
                                      setEnteredPath(['all', 'all-project']);
                                    }
                                    setSelectedId(
                                      isPicked ? null : entry.folderId
                                    );
                                  }}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-[11.5px] border transition-colors cursor-pointer ${
                                    isPicked
                                      ? 'ds-accent-badge border-ds-accent font-semibold'
                                      : entry.docCount > 0
                                        ? 'bg-ds-ink/[0.06] hover:bg-ds-ink/[0.12] border-ds-ink/12 text-ds-ink/90'
                                        : 'bg-ds-ink/[0.03] hover:bg-ds-ink/[0.08] border-ds-ink/10 text-ds-ink/55'
                                  }`}
                                >
                                  <span className="truncate max-w-[200px]">
                                    {entry.name}
                                  </span>
                                  {entry.code && (
                                    <span className="text-[10.5px] font-mono text-ds-ink/55 tabular-nums shrink-0">
                                      {entry.code}
                                    </span>
                                  )}
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-ds-ink/10 text-ds-ink/70 tabular-nums shrink-0">
                                    {entry.docCount}건
                                  </span>
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-[11.5px] text-ds-ink/55">
                            검색 결과가 없습니다.
                          </div>
                        );
                      })()}
                    </div>
                  )}

                {/* Action Toast on Mobile/Custom Filter states */}
                {actionToast && typeSelectionMode !== 'all' && (
                  <div className="px-4 py-1.5 bg-ds-accent/12 border-b border-ds-accent/25 text-[11.5px] font-semibold ds-accent-text flex items-center gap-1.5 shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{actionToast}</span>
                  </div>
                )}

                {/* Document Stage: Card View (default) OR Sortable Sticky-Header Table List View */}
                <div
                  data-scroll-area
                  className={`flex-1 min-h-0 overflow-y-auto mr-scroll ${
                    viewMode === 'list' ? 'p-0' : 'p-3 sm:p-5'
                  }`}
                >
                  {viewingDocs.length > 0 ? (
                    viewMode === 'card' ? (
                      <div
                        className={`grid grid-cols-1 lg:grid-cols-2 ${
                          isFullscreen ? 'xl:grid-cols-3' : ''
                        } gap-2.5`}
                      >
                        {viewingDocs.map((doc) => {
                          const isFav = favoriteDocIds.includes(doc.id);
                          const typeSummary = formatDocumentTypesSummary(doc);
                          const scopeSummary = formatDocumentScopeSummary(
                            doc,
                            userNameById
                          );
                          const isPendingDelete =
                            doc.deleteRequest?.status === 'pending';
                          const isApprovedDelete =
                            doc.deleteRequest?.status === 'approved';

                          return (
                            <div
                              key={doc.id}
                              className="group rounded-2xl bg-ds-ink/6 hover:bg-ds-ink/13 border border-ds-ink/11 hover:border-ds-ink/25 p-3.5 flex flex-col justify-between gap-2.5 transition-all"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => onSelectDocument(doc)}
                                  className="flex items-start gap-2.5 text-left min-w-0 flex-1 cursor-pointer"
                                >
                                  <div
                                    className={`w-8 h-8 rounded-xl ${getFileFormatBadgeClass(
                                      doc.fileFormat
                                    )} flex items-center justify-center shrink-0 mt-0.5`}
                                  >
                                    {renderFileFormatIcon(doc.fileFormat)}
                                  </div>
                                  <div className="min-w-0">
                                    <div
                                      title={doc.title}
                                      className="text-[13px] font-semibold text-ds-ink group-hover:text-ds-accent-text transition-colors line-clamp-2 leading-snug"
                                    >
                                      {doc.title}
                                    </div>
                                    <div className="text-[11px] text-ds-ink/55 mt-1 truncate">
                                      {typeSummary.allLabels.join(' · ')} ·{' '}
                                      {doc.department} · {doc.author}
                                    </div>
                                    <div className="flex items-center gap-1.5 mt-1 flex-wrap text-[10.5px] text-ds-ink/50">
                                      <span
                                        className="truncate max-w-[165px]"
                                        title={doc.project || '-'}
                                      >
                                        {doc.project || '프로젝트 미지정'}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span
                                        className="truncate max-w-[130px]"
                                        title={scopeSummary.allLabels.join(' / ')}
                                      >
                                        {scopeSummary.primaryLabel}
                                        {scopeSummary.remainingCount > 0
                                          ? ` +${scopeSummary.remainingCount}`
                                          : ''}
                                      </span>
                                      {isPendingDelete && (
                                        <span className="px-1.5 py-0.5 rounded bg-status-danger-soft text-status-danger-text text-[9.5px] font-semibold">
                                          삭제 요청됨
                                        </span>
                                      )}
                                      {isApprovedDelete && (
                                        <span className="px-1.5 py-0.5 rounded ds-badge-success text-[9.5px] font-semibold">
                                          삭제 승인됨
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </button>

                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => onToggleFavorite(doc.id)}
                                    aria-label={
                                      isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'
                                    }
                                    className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                                      isFav
                                        ? 'ds-badge-warning'
                                        : 'text-ds-ink/40 hover:text-ds-ink hover:bg-ds-ink/10'
                                    }`}
                                  >
                                    <Star
                                      className={`w-3.5 h-3.5 ${
                                        isFav
                                          ? 'text-status-warning fill-status-warning'
                                          : ''
                                      }`}
                                    />
                                  </button>

                                  <DocumentActionMenu
                                    doc={doc}
                                    viewer={viewerContext}
                                    onDownload={handleDownloadDocument}
                                    onEditInfo={(target) =>
                                      setEditingInfoDocId(target.id)
                                    }
                                    onManageScope={(target) =>
                                      setManagingScopeDocId(target.id)
                                    }
                                    onAddToUserFolder={(target) =>
                                      setAddingFolderDocId(target.id)
                                    }
                                    onRequestDelete={(target) =>
                                      setDeleteRequestDocId(target.id)
                                    }
                                  />
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={() => onSelectDocument(doc)}
                                className="pt-2 border-t border-ds-ink/8 flex items-center justify-between text-[11px] text-ds-ink/55 hover:text-ds-ink/90 transition-colors cursor-pointer"
                              >
                                <span className="inline-flex items-center gap-1.5">
                                  <span className="px-1.5 py-0.5 rounded bg-ds-ink/10 text-[10px] font-semibold text-ds-ink/85">
                                    {doc.fileFormat}
                                  </span>
                                  <span className="tabular-nums">
                                    {doc.fileSize}
                                  </span>
                                </span>
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <span>{doc.date}</span>
                                  <ChevronRight className="w-3.5 h-3.5 text-ds-ink/45 group-hover:translate-x-0.5 transition-transform" />
                                </span>
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      /* ==================== LIST VIEW: MOBILE COMPACT LIST + DESKTOP 8-COLUMN TABLE ==================== */
                      <>
                        {/* Mobile Compact List (< md) — no horizontal scroll, all key info in 1 compact row */}
                        <div className="md:hidden divide-y divide-ds-ink/10">
                          {viewingDocs.map((doc) => {
                            const isFav = favoriteDocIds.includes(doc.id);
                            const typeSummary =
                              formatDocumentTypesSummary(doc);
                            const scopeSummary = formatDocumentScopeSummary(
                              doc,
                              userNameById
                            );
                            const isPendingDelete =
                              doc.deleteRequest?.status === 'pending';
                            const isApprovedDelete =
                              doc.deleteRequest?.status === 'approved';

                            return (
                              <div
                                key={doc.id}
                                className="px-3 py-2.5 flex items-center gap-2 hover:bg-ds-ink/[0.06] transition-colors"
                              >
                                <button
                                  type="button"
                                  onClick={() => onToggleFavorite(doc.id)}
                                  aria-label={
                                    isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'
                                  }
                                  className="w-6 h-6 rounded flex items-center justify-center text-ds-ink/35 hover:text-ds-ink cursor-pointer shrink-0"
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 ${
                                      isFav
                                        ? 'text-status-warning fill-status-warning'
                                        : ''
                                    }`}
                                  />
                                </button>

                                <button
                                  type="button"
                                  onClick={() => onSelectDocument(doc)}
                                  className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                                >
                                  <span
                                    title={doc.fileFormat}
                                    className={`w-7 h-7 rounded-lg ${getFileFormatBadgeClass(
                                      doc.fileFormat
                                    )} flex items-center justify-center shrink-0`}
                                  >
                                    {renderFileFormatIcon(
                                      doc.fileFormat,
                                      'w-3.5 h-3.5'
                                    )}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <span className="text-[12.5px] font-semibold text-ds-ink truncate">
                                        {doc.title}
                                      </span>
                                      {isPendingDelete && (
                                        <span className="px-1.5 py-0.5 rounded bg-status-danger-soft text-status-danger-text text-[9px] font-semibold shrink-0">
                                          삭제 요청
                                        </span>
                                      )}
                                      {isApprovedDelete && (
                                        <span className="px-1.5 py-0.5 rounded ds-badge-success text-[9px] font-semibold shrink-0">
                                          삭제 승인
                                        </span>
                                      )}
                                    </div>
                                    <div className="mt-0.5 flex items-center gap-1 text-[10.5px] text-ds-ink/60 truncate">
                                      <span className="truncate">
                                        {typeSummary.primaryLabel}
                                        {typeSummary.remainingCount > 0
                                          ? ` +${typeSummary.remainingCount}`
                                          : ''}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span className="shrink-0">
                                        {doc.author}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span className="shrink-0 tabular-nums">
                                        {doc.date}
                                      </span>
                                      <span aria-hidden="true">·</span>
                                      <span className="shrink-0 ds-accent-text">
                                        {scopeSummary.primaryLabel}
                                        {scopeSummary.remainingCount > 0
                                          ? ` +${scopeSummary.remainingCount}`
                                          : ''}
                                      </span>
                                    </div>
                                  </div>
                                </button>

                                <div className="shrink-0">
                                  <DocumentActionMenu
                                    doc={doc}
                                    viewer={viewerContext}
                                    onDownload={handleDownloadDocument}
                                    onEditInfo={(target) =>
                                      setEditingInfoDocId(target.id)
                                    }
                                    onManageScope={(target) =>
                                      setManagingScopeDocId(target.id)
                                    }
                                    onAddToUserFolder={(target) =>
                                      setAddingFolderDocId(target.id)
                                    }
                                    onRequestDelete={(target) =>
                                      setDeleteRequestDocId(target.id)
                                    }
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Desktop / Tablet Landscape Table (md+, 호버 시 우측 플로팅 관리 바) */}
                        <div className="hidden md:block w-full h-full overflow-x-auto mr-scroll">
                        <table className="w-full min-w-[740px] border-collapse text-left text-xs">
                          <thead className="sticky top-0 z-30 ds-modal-shell border-b border-ds-ink/14 text-[11px] text-ds-ink/65">
                            <tr>
                              {(
                                [
                                  {
                                    key: 'title',
                                    label: '문서명',
                                    widthClass: 'w-[33%] min-w-[260px]',
                                  },
                                  {
                                    key: 'docType',
                                    label: '문서 유형',
                                    widthClass: 'w-[12%] min-w-[100px]',
                                  },
                                  {
                                    key: 'project',
                                    label: '프로젝트명',
                                    widthClass: 'w-[16%] min-w-[130px]',
                                  },
                                  {
                                    key: 'author',
                                    label: '게시자',
                                    widthClass: 'w-[8%] min-w-[68px]',
                                  },
                                  {
                                    key: 'department',
                                    label: '부서',
                                    widthClass: 'w-[10%] min-w-[84px]',
                                  },
                                  {
                                    key: 'date',
                                    label: '등록일',
                                    widthClass: 'w-[10%] min-w-[88px]',
                                  },
                                  {
                                    key: 'scope',
                                    label: '열람 범위',
                                    widthClass: 'w-[11%] min-w-[106px]',
                                  },
                                ] as Array<{
                                  key: DocsSortKey;
                                  label: string;
                                  widthClass: string;
                                }>
                              ).map((col) => {
                                const isSorted = sortKey === col.key;
                                return (
                                  <th
                                    key={col.key}
                                    scope="col"
                                    className={`px-3 py-2.5 font-semibold whitespace-nowrap select-none ${col.widthClass}`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => handleToggleSort(col.key)}
                                      className={`inline-flex items-center gap-1 hover:text-ds-ink transition-colors cursor-pointer ${
                                        isSorted
                                          ? 'text-ds-ink font-bold'
                                          : 'text-ds-ink/65'
                                      }`}
                                    >
                                      <span>{col.label}</span>
                                      {isSorted ? (
                                        sortDir === 'asc' ? (
                                          <ArrowUp className="w-3 h-3 ds-accent-icon" />
                                        ) : (
                                          <ArrowDown className="w-3 h-3 ds-accent-icon" />
                                        )
                                      ) : (
                                        <ArrowUpDown className="w-3 h-3 opacity-35" />
                                      )}
                                    </button>
                                  </th>
                                );
                              })}
                              <th
                                scope="col"
                                aria-label="관리"
                                className="w-0 p-0"
                              />
                            </tr>
                          </thead>

                          <tbody className="divide-y divide-ds-ink/8">
                            {viewingDocs.map((doc) => {
                              const isFav = favoriteDocIds.includes(doc.id);
                              const typeSummary =
                                formatDocumentTypesSummary(doc);
                              const scopeSummary = formatDocumentScopeSummary(
                                doc,
                                userNameById
                              );
                              const isPendingDelete =
                                doc.deleteRequest?.status === 'pending';
                              const isApprovedDelete =
                                doc.deleteRequest?.status === 'approved';

                              return (
                                <tr
                                  key={doc.id}
                                  className="group hover:bg-ds-ink/[0.06] transition-colors"
                                >
                                  {/* 1. 문서명 (파일 형식 아이콘 + 말줄임 + 호버 전체 제목 + 클릭 상세 뷰어) */}
                                  <td className="px-3 py-2.5 max-w-[290px]">
                                    <div className="flex items-center gap-2 min-w-0">
                                      <button
                                        type="button"
                                        onClick={() => onToggleFavorite(doc.id)}
                                        aria-label={
                                          isFav
                                            ? '즐겨찾기 해제'
                                            : '즐겨찾기 추가'
                                        }
                                        className="w-5 h-5 rounded flex items-center justify-center text-ds-ink/35 hover:text-ds-ink cursor-pointer shrink-0"
                                      >
                                        <Star
                                          className={`w-3.5 h-3.5 ${
                                            isFav
                                              ? 'text-status-warning fill-status-warning'
                                              : ''
                                          }`}
                                        />
                                      </button>
                                      <span
                                        title={doc.fileFormat}
                                        className={`w-7 h-7 rounded-lg ${getFileFormatBadgeClass(
                                          doc.fileFormat
                                        )} flex items-center justify-center shrink-0`}
                                      >
                                        {renderFileFormatIcon(
                                          doc.fileFormat,
                                          'w-3.5 h-3.5'
                                        )}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => onSelectDocument(doc)}
                                        title={doc.title}
                                        className="min-w-0 flex-1 text-left cursor-pointer"
                                      >
                                        <div className="flex items-center gap-1.5 min-w-0">
                                          <span className="font-semibold text-ds-ink group-hover:text-ds-accent-text transition-colors truncate">
                                            {doc.title}
                                          </span>
                                          {isPendingDelete && (
                                            <span className="px-1.5 py-0.5 rounded bg-status-danger-soft text-status-danger-text text-[9.5px] font-semibold shrink-0">
                                              삭제 요청됨
                                            </span>
                                          )}
                                          {isApprovedDelete && (
                                            <span className="px-1.5 py-0.5 rounded ds-badge-success text-[9.5px] font-semibold shrink-0">
                                              삭제 승인됨
                                            </span>
                                          )}
                                        </div>
                                      </button>
                                    </div>
                                  </td>

                                  {/* 2. 문서 유형 (대표 유형 +N, 호버 전체 표시) */}
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    <span
                                      title={typeSummary.allLabels.join(', ')}
                                      className="inline-flex items-center gap-1 max-w-[140px]"
                                    >
                                      <span className="px-2 py-0.5 rounded-md bg-ds-ink/[0.07] text-[11px] font-medium text-ds-ink/85 truncate">
                                        {typeSummary.primaryLabel}
                                      </span>
                                      {typeSummary.remainingCount > 0 && (
                                        <span className="px-1.5 py-0.5 rounded-md bg-ds-accent/14 ds-accent-text text-[10px] font-semibold tabular-nums shrink-0">
                                          +{typeSummary.remainingCount}
                                        </span>
                                      )}
                                    </span>
                                  </td>

                                  {/* 3. 프로젝트명 (미지정 시 '-') */}
                                  <td className="px-3 py-2.5 max-w-[180px]">
                                    <span
                                      title={doc.project || '-'}
                                      className={`block truncate ${
                                        doc.project
                                          ? 'text-ds-ink/85'
                                          : 'text-ds-ink/40'
                                      }`}
                                    >
                                      {doc.project || '-'}
                                    </span>
                                  </td>

                                  {/* 4. 게시자 */}
                                  <td className="px-3 py-2.5 whitespace-nowrap text-ds-ink/80">
                                    {doc.author}
                                  </td>

                                  {/* 5. 부서 */}
                                  <td className="px-3 py-2.5 max-w-[120px]">
                                    <span
                                      title={doc.department}
                                      className="block truncate text-ds-ink/75"
                                    >
                                      {doc.department}
                                    </span>
                                  </td>

                                  {/* 6. 등록일 */}
                                  <td className="px-3 py-2.5 whitespace-nowrap tabular-nums text-ds-ink/70">
                                    {doc.date}
                                  </td>

                                  {/* 7. 열람 범위 (대표 +N + 호버 전체 범위 툴팁) */}
                                  <td className="px-3 py-2.5 whitespace-nowrap">
                                    <span
                                      title={scopeSummary.allLabels.join(' / ')}
                                      className="relative group/scope inline-flex items-center gap-1 max-w-[150px]"
                                    >
                                      <span className="text-[11.5px] font-medium text-ds-ink/85 truncate">
                                        {scopeSummary.primaryLabel}
                                      </span>
                                      {scopeSummary.remainingCount > 0 && (
                                        <>
                                          <span className="px-1.5 py-0.5 rounded-md bg-ds-accent/14 border border-ds-accent/30 ds-accent-text text-[10px] font-semibold tabular-nums shrink-0 cursor-help">
                                            +{scopeSummary.remainingCount}
                                          </span>
                                          <span
                                            role="tooltip"
                                            className="pointer-events-none opacity-0 group-hover/scope:opacity-100 transition-opacity absolute right-0 bottom-full mb-1.5 z-30 min-w-[175px] max-w-[260px] rounded-xl ds-modal-shell border border-ds-ink/18 shadow-2xl p-2 text-left whitespace-normal"
                                          >
                                            <span className="block text-[10px] font-semibold text-ds-ink/55 mb-1">
                                              전체 열람 범위
                                            </span>
                                            <span className="flex flex-col gap-0.5 text-[11px] text-ds-ink/90">
                                              {scopeSummary.allLabels.map(
                                                (label) => (
                                                  <span
                                                    key={label}
                                                    className="block leading-snug"
                                                  >
                                                    · {label}
                                                  </span>
                                                )
                                              )}
                                            </span>
                                          </span>
                                        </>
                                      )}
                                    </span>
                                  </td>

                                  {/* 8. 관리 (tr 호버 시 보이는 표의 제일 우측에 플로팅 노출) */}
                                  <td className="sticky right-0 z-20 w-0 p-0 align-middle border-0 pointer-events-none">
                                    <div className="relative w-0 h-0">
                                      <div
                                        className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center px-1.5 py-1 rounded-xl ds-modal-shell border border-ds-border-subtle shadow-[0_8px_22px_-6px_rgba(0,0,0,0.45)] opacity-0 translate-x-1 pointer-events-none group-hover:opacity-100 group-hover:translate-x-0 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:translate-x-0 group-focus-within:pointer-events-auto transition-all duration-150 whitespace-nowrap"
                                        style={{
                                          backdropFilter: 'blur(16px)',
                                          WebkitBackdropFilter: 'blur(16px)',
                                        }}
                                      >
                                        <DocumentInlineActions
                                          doc={doc}
                                          viewer={viewerContext}
                                          onDownload={handleDownloadDocument}
                                          onEditInfo={(target) =>
                                            setEditingInfoDocId(target.id)
                                          }
                                          onManageScope={(target) =>
                                            setManagingScopeDocId(target.id)
                                          }
                                          onAddToUserFolder={(target) =>
                                            setAddingFolderDocId(target.id)
                                          }
                                          onRequestDelete={(target) =>
                                            setDeleteRequestDocId(target.id)
                                          }
                                        />
                                      </div>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                      </>
                    )
                  ) : (
                    <div className="h-full min-h-[150px] flex flex-col items-center justify-center text-center px-4">
                      <div className="w-12 h-12 rounded-2xl bg-ds-ink/8 border border-ds-ink/14 flex items-center justify-center text-ds-ink/40 mb-3">
                        <FolderOpen className="w-6 h-6" />
                      </div>
                      <p className="text-[14px] font-medium text-ds-ink/82">
                        {viewingFolderId.startsWith('project::') &&
                        baseFolderDocs.length === 0
                          ? '열람 가능한 문서가 없습니다.'
                          : folderSearchQuery.trim()
                            ? '검색 결과가 없습니다.'
                            : typeSelectionMode === 'none'
                              ? '선택된 문서 유형이 없습니다'
                              : typeSelectionMode === 'custom' &&
                                  selectedCategoryTypes.length > 0
                                ? '선택한 유형에 해당하는 문서가 없습니다'
                                : `「${viewingTitle}」 폴더가 비어 있습니다`}
                      </p>
                      <p className="text-[12px] text-ds-ink/52 mt-1">
                        {viewingFolderId.startsWith('project::') &&
                        baseFolderDocs.length === 0
                          ? `「${viewingTitle}」에 연결되어 열람 가능한 문서가 없습니다.`
                          : folderSearchQuery.trim()
                            ? '검색어를 지우거나 다른 키워드로 다시 확인해 보세요.'
                            : typeSelectionMode === 'none'
                              ? '왼쪽 목록에서 원하는 유형을 선택하거나 전체 선택을 눌러 모든 문서를 확인해 보세요.'
                              : typeSelectionMode === 'custom' &&
                                  selectedCategoryTypes.length > 0
                                ? '다른 유형을 추가 선택하거나 전체 선택으로 돌아가 보세요.'
                                : viewingFolderId === 'favorites'
                                  ? '문서에 별표시(★)를 누르면 즐겨찾기 폴더에 자동으로 모입니다.'
                                  : '우측 하단 + 버튼으로 하위 폴더를 만들거나 상단에서 파일을 추가해 보세요.'}
                      </p>
                      {viewingFolderId.startsWith('project::') &&
                      baseFolderDocs.length === 0 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(null);
                            if (currentParentId !== 'all-project') {
                              setEnteredPath(['all', 'all-project']);
                            }
                          }}
                          className="mt-3 px-3.5 py-1.5 rounded-xl ds-btn-solid text-xs font-semibold cursor-pointer"
                        >
                          전체 프로젝트 보기
                        </button>
                      ) : folderSearchQuery.trim() ? (
                        <button
                          type="button"
                          onClick={() => setFolderSearchQuery('')}
                          className="mt-3 px-3.5 py-1.5 rounded-xl ds-btn-solid text-xs font-semibold cursor-pointer"
                        >
                          검색어 초기화
                        </button>
                      ) : (
                        typeSelectionMode !== 'all' && (
                          <button
                            type="button"
                            onClick={handleSelectAllTypes}
                            className="mt-3 px-3.5 py-1.5 rounded-xl ds-btn-solid text-xs font-semibold cursor-pointer"
                          >
                            전체 선택
                          </button>
                        )
                      )}
                    </div>
                  )}
                </div>
              </div>
              )}
            </div>
          </motion.section>

          {/* ==================== BOTTOM DOCK: 3D FANNED PHYSICAL FOLDER CABINET ==================== */}
          <motion.div
            initial={{ y: 240, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 240, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 195, damping: 24 }}
            className={`relative z-10 pointer-events-auto w-full mx-auto h-[148px] sm:h-[164px] flex items-end gap-2 sm:gap-3.5 ${
              isFullscreen
                ? 'max-w-none px-3 sm:px-6 pb-2.5 pt-1'
                : 'max-w-[1360px]'
            }`}
          >
            {/* MOBILE LEFT: COMPACT BACK TO PREVIOUS FOLDER BUTTON (symmetrical to right + 새 폴더) */}
            {ancestorLevels.length > 0 && (
              <div className="sm:hidden shrink-0 pb-1.5">
                <button
                  type="button"
                  onClick={handleGoUpOneLevel}
                  aria-label={`${ancestorLevels[ancestorLevels.length - 1].parentLabel} 폴더로 돌아가기`}
                  title={`${ancestorLevels[ancestorLevels.length - 1].parentLabel} 폴더로 돌아가기`}
                  className="w-[46px] h-[76px] rounded-lg border ds-surface-deep hover:border-ds-border-accent text-ds-ink/85 hover:text-ds-ink active:scale-95 flex flex-col items-center justify-center gap-1 px-1 transition-all cursor-pointer shadow-lg"
                >
                  <span className="w-6 h-6 rounded-full bg-ds-ink/12 border border-ds-ink/20 flex items-center justify-center shrink-0">
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </span>
                  <span className="text-[9px] font-medium leading-tight text-center w-full truncate">
                    {ancestorLevels[ancestorLevels.length - 1].parentLabel}
                  </span>
                </button>
              </div>
            )}

            {/* LEFT: MINIATURIZED ANCESTOR LEVEL STACKS (desktop/tablet) */}
            <AnimatePresence initial={false}>
              {ancestorLevels.map((lvl) => {
                // Show up to 5 representative mini folders around the elevated folder so dense levels stay compact!
                const elevatedIdx = Math.max(
                  0,
                  lvl.siblings.findIndex((s) => s.id === lvl.elevatedId)
                );
                const startIdx = Math.max(
                  0,
                  Math.min(elevatedIdx - 1, Math.max(0, lvl.siblings.length - 4))
                );
                const visibleMini = lvl.siblings.slice(startIdx, startIdx + 4);

                return (
                  <motion.div
                    key={`mini-${lvl.depth}-${lvl.parentId}`}
                    layout
                    initial={{ opacity: 0, scale: 1.25, x: 40 }}
                    animate={{ opacity: 1, scale: 1, x: 0 }}
                    exit={{ opacity: 0, scale: 1.2, x: 30 }}
                    transition={{ type: 'spring', stiffness: 250, damping: 25 }}
                    className="hidden sm:flex shrink-0 items-end gap-1.5"
                  >
                    <div
                      onClick={() => handleReturnToAncestorDepth(lvl.depth)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleReturnToAncestorDepth(lvl.depth);
                        }
                      }}
                      title={`${lvl.parentLabel} 레벨로 돌아가기`}
                      className="group relative rounded-2xl ds-surface-deep hover:border-ds-border-accent px-2.5 pt-5 pb-2.5 cursor-pointer transition-all shadow-xl flex flex-col items-center gap-2"
                    >
                      {/* Miniature Fanned Siblings — Entered Folder Stays Visibly Elevated! */}
                      <div
                        className="flex items-end pl-1.5 pr-1 h-[62px]"
                        style={{ perspective: '420px' }}
                      >
                        {visibleMini.map((mini, mIdx) => {
                          const isEntered = mini.id === lvl.elevatedId;
                          const pal =
                            activeFolderPalettes[
                              mini.colorIndex % activeFolderPalettes.length
                            ];
                          return (
                            <motion.button
                              key={mini.id}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (isEntered) {
                                  handleReturnToAncestorDepth(lvl.depth, mini.id);
                                } else if (mini.hasSubfolders) {
                                  setEnteredPath((prev) => [
                                    ...prev.slice(0, lvl.depth),
                                    mini.id,
                                  ]);
                                  setSelectedId(null);
                                } else {
                                  handleReturnToAncestorDepth(lvl.depth, mini.id);
                                }
                              }}
                              animate={{
                                y: isEntered ? -14 : 0,
                                scale: isEntered ? 1.06 : 0.94,
                              }}
                              whileHover={{ y: isEntered ? -16 : -7, scale: 1.04 }}
                              transition={{
                                type: 'spring',
                                stiffness: 320,
                                damping: 22,
                              }}
                              title={mini.name}
                              className={`group/mini relative w-[36px] h-[46px] rounded-b-xs rounded-tr-xs rounded-tl-none border transition-shadow cursor-pointer hover:z-40 ${
                                mIdx > 0 ? '-ml-3.5' : ''
                              } ${
                                isEntered
                                  ? 'z-20 border-ds-ink/65'
                                  : 'z-10 border-ds-ink/18 opacity-72 hover:opacity-100'
                              }`}
                              style={{
                                background: isLightTone
                                  ? `linear-gradient(160deg, color-mix(in srgb, ${pal.swatch} 22%, white) 0%, color-mix(in srgb, ${pal.swatch} 38%, ${FOUNDATION_COLORS.slate[100]}) 100%)`
                                  : pal.front,
                                transform: 'rotateY(-18deg)',
                                boxShadow: isLightTone
                                  ? isEntered
                                    ? `0 6px 14px ${alpha(FOUNDATION_COLORS.slate[900], 0.18)}, 0 0 8px ${pal.glow}`
                                    : `0 3px 8px ${alpha(FOUNDATION_COLORS.slate[900], 0.12)}`
                                  : isEntered
                                    ? `0 8px 18px ${alpha(FOUNDATION_COLORS.black, 0.55)}, 0 0 14px ${pal.glow}`
                                    : `0 4px 12px ${alpha(FOUNDATION_COLORS.black, 0.45)}`,
                              }}
                            >
                              {/* Instant Custom Hover Tooltip showing exact folder name */}
                              <span
                                role="tooltip"
                                className="pointer-events-none opacity-0 group-hover/mini:opacity-100 group-focus-visible/mini:opacity-100 transition-opacity duration-150 absolute -top-9 left-1/2 -translate-x-1/2 z-50 px-2.5 py-1 rounded-lg ds-modal-shell border border-ds-ink/20 shadow-xl text-[11px] font-semibold text-ds-ink whitespace-nowrap"
                              >
                                {mini.name}
                              </span>
                              {/* Miniature beveled folder tab ear + metallic accent strip */}
                              <span
                                className="absolute -top-[7px] -left-[1px] w-4 h-[9px] rounded-t-xs border-t border-l border-r border-ds-ink/25 overflow-hidden"
                                style={{
                                  background: isLightTone
                                    ? `color-mix(in srgb, ${pal.swatch} 34%, white)`
                                    : pal.back,
                                }}
                              >
                                <span
                                  className="block w-full h-[1.5px]"
                                  style={{
                                    backgroundColor: isLightTone
                                      ? pal.swatch
                                      : pal.accent,
                                  }}
                                />
                              </span>
                              {/* Tiny ivory paper edge peeking inside populated mini folder */}
                              {(mini.docCount > 0 || mini.subfolderCount > 0) && (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-x-1 top-1 h-1.5 rounded-xs shadow-xs"
                                  style={{
                                    backgroundColor: alpha(
                                      DOC_GRAPHIC_PALETTE.archivalPaper.miniPeek,
                                      0.85
                                    ),
                                  }}
                                />
                              )}
                            </motion.button>
                          );
                        })}
                      </div>

                      <div className="text-[10px] font-medium text-ds-ink/75 group-hover:text-ds-accent-text whitespace-nowrap max-w-[96px] truncate flex items-center gap-0.5">
                        <ArrowLeft className="w-2.5 h-2.5 opacity-60 group-hover:opacity-100 shrink-0" />
                        <span className="truncate">{lvl.parentLabel}</span>
                      </div>
                    </div>

                    <ChevronRight className="w-4 h-4 text-ds-ink/35 mb-12 shrink-0" />
                  </motion.div>
                );
              })}
            </AnimatePresence>

            {/* CENTER: ACTIVE LEVEL HORIZONTAL 3D FANNED FOLDER DECK */}
            <div className="relative flex-1 min-w-0 h-full flex items-end">
              {/* Left/Right Scroll Arrows on desktop/tablet when deck has many folders (mobile uses native touch swipe) */}
              {isDenseDeck && (
                <>
                  <button
                    type="button"
                    onClick={() => nudgeDeck(-1)}
                    aria-label="폴더 목록 왼쪽으로 스크롤"
                    className="hidden sm:flex absolute left-1 bottom-[44px] z-30 w-8 h-8 rounded-full ds-dock hover:bg-ds-ink/15 text-ds-ink items-center justify-center shadow-lg cursor-pointer transition-transform hover:scale-105"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => nudgeDeck(1)}
                    aria-label="폴더 목록 오른쪽으로 스크롤"
                    className="hidden sm:flex absolute right-1 bottom-[44px] z-30 w-8 h-8 rounded-full ds-dock hover:bg-ds-ink/15 text-ds-ink items-center justify-center shadow-lg cursor-pointer transition-transform hover:scale-105"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </>
              )}

              <div
                ref={deckScrollRef}
                onWheel={handleDeckWheel}
                className="w-full h-full overflow-x-auto overflow-y-visible mr-scroll flex items-end px-2 sm:px-6 lg:px-8 pb-1 sm:pb-1.5 lg:pb-2 pt-5 sm:pt-6 lg:pt-7"
                style={{
                  perspective: '1050px',
                  touchAction: 'pan-x',
                  WebkitOverflowScrolling: 'touch',
                  scrollbarWidth: 'none',
                }}
              >
                <div
                  className={`flex items-end mx-auto ${
                    isDenseDeck ? 'pr-4 sm:pr-8' : 'gap-2 sm:gap-2.5'
                  }`}
                >
                  {activeDeckFolders.length > 0 ? (
                    activeDeckFolders.map((folder, idx) => {
                      const pal =
                        activeFolderPalettes[
                          folder.colorIndex % activeFolderPalettes.length
                        ];
                      const isSelected = selectedId === folder.id;
                      const isHovered = hoveredId === folder.id;
                      const isLifted = isSelected || isHovered;
                      const hasContent =
                        folder.docCount > 0 || folder.subfolderCount > 0;

                      return (
                        <motion.button
                          key={folder.id}
                          layout
                          type="button"
                          onMouseEnter={() => setHoveredId(folder.id)}
                          onMouseLeave={() =>
                            setHoveredId((curr) =>
                              curr === folder.id ? null : curr
                            )
                          }
                          onClick={() => handleFolderClick(folder)}
                          animate={{
                            y: isSelected ? -14 : isHovered ? -12 : 0,
                            scale: isSelected ? 1.05 : isHovered ? 1.03 : 1,
                            rotateY: isSelected ? -4 : isHovered ? -6 : -17,
                          }}
                          transition={{
                            type: 'spring',
                            stiffness: 320,
                            damping: 24,
                          }}
                          style={{
                            transformStyle: 'preserve-3d',
                            zIndex: isSelected
                              ? 40
                              : isHovered
                                ? 35
                                : idx + 1,
                          }}
                          className={`relative shrink-0 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-white rounded-md sm:rounded-lg ${
                            isDenseDeck
                              ? `w-[68px] h-[72px] sm:w-[88px] sm:h-[92px] lg:w-[100px] lg:h-[104px] ${idx > 0 ? '-ml-2 sm:-ml-3 lg:-ml-4' : ''}`
                              : 'w-[76px] h-[78px] sm:w-[100px] sm:h-[98px] lg:w-[116px] lg:h-[112px]'
                          }`}
                        >
                          {/* 1. UNIFIED SEAMLESS FOLDER BACKPLATE + INTEGRATED INDEX TAB (ONE CONTINUOUS SILHOUETTE) */}
                          <div
                            className="absolute inset-x-0 bottom-0 -top-[10px] sm:-top-[13px] lg:-top-[15px] pointer-events-none"
                            style={{
                              filter: isLightTone
                                ? isLifted
                                  ? `drop-shadow(0 12px 20px ${alpha(FOUNDATION_COLORS.slate[900], 0.16)}) drop-shadow(0 0 10px ${pal.glow})`
                                  : `drop-shadow(0 7px 14px ${alpha(FOUNDATION_COLORS.slate[900], 0.12)})`
                                : isLifted
                                  ? `drop-shadow(0 16px 24px ${alpha(FOUNDATION_COLORS.black, 0.65)}) drop-shadow(0 0 14px ${pal.glow})`
                                  : `drop-shadow(0 10px 16px ${alpha(FOUNDATION_COLORS.black, 0.5)})`,
                            }}
                          >
                            {/* Single Continuous Backplate + Tab Fill (clipped to unified manila folder curve) */}
                            <div
                              className="absolute inset-0"
                              style={{
                                background: isLightTone
                                  ? `linear-gradient(165deg, color-mix(in srgb, ${pal.swatch} 26%, white) 0%, color-mix(in srgb, ${pal.swatch} 42%, ${FOUNDATION_COLORS.slate[100]}) 100%)`
                                  : pal.back,
                                clipPath: 'url(#ds-folder-backplate-clip)',
                                WebkitClipPath: 'url(#ds-folder-backplate-clip)',
                              }}
                            />

                            {/* Single Continuous Outer Border & Top Rim Highlight (Zero Break / Zero Seam) */}
                            <svg
                              aria-hidden="true"
                              viewBox="0 0 148 170"
                              preserveAspectRatio="none"
                              className="absolute inset-0 w-full h-full pointer-events-none"
                              fill="none"
                            >
                              {/* Subtle top edge specular highlight following the tab & curved shoulder */}
                              <path
                                d="M 10.5 1.3 L 76 1.3 C 88 1.3 92 19.3 105 19.3 L 137.5 19.3"
                                stroke={
                                  isLightTone
                                    ? alpha(FOUNDATION_COLORS.white, isLifted ? 0.9 : 0.72)
                                    : alpha(FOUNDATION_COLORS.white, isLifted ? 0.28 : 0.16)
                                }
                                strokeWidth="1.2"
                                vectorEffect="non-scaling-stroke"
                              />
                              {/* Unbroken continuous outer folder outline */}
                              <path
                                d="M 10.5 0.6 L 76 0.6 C 88 0.6 92 18.6 105 18.6 L 137.5 18.6 Q 147.4 18.6 147.4 28.5 L 147.4 159.5 Q 147.4 169.4 137.5 169.4 L 10.5 169.4 Q 0.6 169.4 0.6 159.5 L 0.6 10.5 Q 0.6 0.6 10.5 0.6 Z"
                                stroke={
                                  isLightTone
                                    ? alpha(FOUNDATION_COLORS.slate[900], isSelected ? 0.28 : 0.14)
                                    : alpha(FOUNDATION_COLORS.white, isSelected ? 0.42 : 0.22)
                                }
                                strokeWidth="1.15"
                                vectorEffect="non-scaling-stroke"
                              />
                            </svg>

                            {/* Tab Label Sitting Flush Inside the Unified Top Tab */}
                            <div className="absolute top-0 left-0 w-[64%] sm:w-[57%] h-[14px] sm:h-[19px] px-1.5 sm:px-2.5 flex items-center gap-1 sm:gap-1.5 overflow-hidden">
                              <span
                                className="w-1 h-1 sm:w-1.5 sm:h-1.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor: isLightTone ? pal.swatch : pal.accent,
                                  boxShadow: isLightTone ? 'none' : `0 0 6px ${pal.accent}`,
                                }}
                              />
                              <span
                                className={`text-[8px] sm:text-[9.5px] font-semibold sm:font-medium truncate tabular-nums tracking-tight ${
                                  isLightTone ? 'text-ds-ink/80' : 'text-white/85'
                                }`}
                              >
                                {folder.subfolderCount > 0 ? (
                                  <>
                                    <span className="sm:hidden">{folder.subfolderCount}</span>
                                    <span className="hidden sm:inline">{folder.subfolderCount} 폴더</span>
                                  </>
                                ) : folder.docCount > 0 ? (
                                  <>
                                    <span className="sm:hidden">{folder.docCount}</span>
                                    <span className="hidden sm:inline">{folder.docCount}건</span>
                                  </>
                                ) : (
                                  '비어 있음'
                                )}
                              </span>
                            </div>

                            {/* Inner Recessed Cavity Shadow (neatly tucked inside backplate below tab shoulder) */}
                            <div
                              aria-hidden="true"
                              className="absolute inset-x-1.5 top-[20px] sm:top-[24px] bottom-2 rounded-md"
                              style={{
                                background: isLightTone
                                  ? `linear-gradient(180deg, color-mix(in srgb, ${pal.swatch} 32%, ${FOUNDATION_COLORS.slate[200]}) 0%, color-mix(in srgb, ${pal.swatch} 14%, ${FOUNDATION_COLORS.slate[100]}) 100%)`
                                  : pal.innerVoid,
                                boxShadow: isLightTone
                                  ? `inset 0 4px 10px ${alpha(FOUNDATION_COLORS.slate[900], 0.14)}`
                                  : `inset 0 6px 14px ${alpha(FOUNDATION_COLORS.black, 0.62)}`,
                              }}
                            />
                          </div>

                          {/* 2. MIDDLE LAYER: REALISTIC LAYERED IVORY ARCHIVAL PAPER SHEETS vs HOLLOW EMPTY INTERIOR */}
                          {hasContent ? (
                            <div
                              aria-hidden="true"
                              className="absolute inset-x-2.5 top-2 bottom-4 pointer-events-none"
                            >
                              {/* Sheet 3 (Back archival sheet, warm ivory with deep cast shadow) */}
                              <motion.div
                                animate={
                                  isLifted
                                    ? { y: -22, rotate: -5.5, x: -4 }
                                    : { y: -3, rotate: -1.8, x: -1.5 }
                                }
                                transition={{
                                  type: 'spring',
                                  stiffness: 290,
                                  damping: 22,
                                }}
                                className="absolute inset-x-1 top-0 h-[82%] rounded-xs border border-white/75"
                                style={{
                                  background: `linear-gradient(180deg, ${DOC_GRAPHIC_PALETTE.archivalPaper.backTop} 0%, ${DOC_GRAPHIC_PALETTE.archivalPaper.backBottom} 100%)`,
                                  boxShadow: `0 4px 10px ${alpha(FOUNDATION_COLORS.black, 0.34)}`,
                                }}
                              />
                              {/* Sheet 2 (Middle sheet, subtle right fan + faint ruled header) */}
                              <motion.div
                                animate={
                                  isLifted
                                    ? { y: -27, rotate: 4.8, x: 4 }
                                    : { y: -5, rotate: 1.6, x: 1.5 }
                                }
                                transition={{
                                  type: 'spring',
                                  stiffness: 290,
                                  damping: 22,
                                }}
                                className="absolute inset-x-1 top-0 h-[84%] rounded-xs border border-white/85 p-2 flex flex-col gap-1"
                                style={{
                                  background: `linear-gradient(180deg, ${DOC_GRAPHIC_PALETTE.archivalPaper.midTop} 0%, ${DOC_GRAPHIC_PALETTE.archivalPaper.midBottom} 100%)`,
                                  boxShadow: `0 5px 12px ${alpha(FOUNDATION_COLORS.black, 0.36)}`,
                                }}
                              >
                                <div className="w-1/2 h-[3px] rounded-full bg-paper-ink-muted/40" />
                                <div className="w-full h-[2px] rounded-full bg-paper-border" />
                              </motion.div>
                              {/* Sheet 1 (Front printed archival document sheet with classification bar & ruled lines) */}
                              <motion.div
                                animate={
                                  isLifted
                                    ? { y: -17, rotate: -0.6 }
                                    : { y: -2, rotate: 0 }
                                }
                                transition={{
                                  type: 'spring',
                                  stiffness: 290,
                                  damping: 22,
                                }}
                                className="absolute inset-x-0.5 top-1 h-[86%] rounded-xs border border-white p-2.5 flex flex-col gap-1.5"
                                style={{
                                  background: `linear-gradient(180deg, ${DOC_GRAPHIC_PALETTE.archivalPaper.frontTop} 0%, ${DOC_GRAPHIC_PALETTE.archivalPaper.frontBottom} 100%)`,
                                  boxShadow: `0 6px 16px ${alpha(FOUNDATION_COLORS.black, 0.42)}, inset 0 1px 0 ${alpha(FOUNDATION_COLORS.white, 0.9)}`,
                                }}
                              >
                                {/* Miniature document classification header */}
                                <div className="flex items-center justify-between gap-1.5 pb-1 border-b border-paper-border">
                                  <span
                                    className="w-7 h-[3.5px] rounded-full"
                                    style={{ backgroundColor: pal.accent }}
                                  />
                                  <span className="w-4 h-[2.5px] rounded-full bg-paper-border" />
                                </div>
                                {/* Fine printed body lines */}
                                <div className="w-[88%] h-[2px] rounded-full bg-paper-ink-muted/40" />
                                <div className="w-full h-[1.5px] rounded-full bg-paper-border" />
                                <div className="w-[76%] h-[1.5px] rounded-full bg-paper-border" />
                                <div className="w-[92%] h-[1.5px] rounded-full bg-paper-border" />
                              </motion.div>
                            </div>
                          ) : (
                            /* Hollow Recessed Empty Pocket (zero paper sheets; clean interior depth) */
                            <motion.div
                              aria-hidden="true"
                              animate={
                                isLifted ? { opacity: 0.95 } : { opacity: 0.45 }
                              }
                              className="absolute inset-x-2.5 top-2.5 bottom-5 rounded-sm border border-white/8 flex flex-col items-center justify-start pt-3 pointer-events-none"
                              style={{
                                background: `linear-gradient(180deg, ${alpha(FOUNDATION_COLORS.navy[950], 0.52)} 0%, ${alpha(FOUNDATION_COLORS.navy[900], 0.12)} 100%)`,
                              }}
                            >
                              <span className="text-[9px] font-medium text-white/36 tracking-wider">
                                비어 있음
                              </span>
                            </motion.div>
                          )}

                          {/* 3. FRONT SMOKED ARCHITECTURAL GLASS POCKET (matching mr-glass-card luxury finish) */}
                          <motion.div
                            animate={
                              !hasContent && isLifted
                                ? { rotateX: -16, y: 2 }
                                : hasContent && isLifted
                                  ? { rotateX: -9, y: 1.5 }
                                  : { rotateX: 0, y: 0 }
                            }
                            transition={{
                              type: 'spring',
                              stiffness: 290,
                              damping: 24,
                            }}
                            style={{
                              transformOrigin: 'bottom center',
                              background: isLightTone
                                ? `linear-gradient(160deg, color-mix(in srgb, ${pal.swatch} 15%, rgba(255, 255, 255, 0.94)) 0%, color-mix(in srgb, ${pal.swatch} 28%, rgba(241, 245, 249, 0.97)) 100%)`
                                : pal.front,
                              backdropFilter: 'blur(16px) saturate(140%)',
                              WebkitBackdropFilter: 'blur(16px) saturate(140%)',
                              boxShadow: isLightTone
                                ? isSelected
                                  ? `inset 0 1.5px 0 ${alpha(FOUNDATION_COLORS.white, 0.95)}, 0 -3px 10px ${alpha(FOUNDATION_COLORS.slate[900], 0.1)}`
                                  : `inset 0 1px 0 ${alpha(FOUNDATION_COLORS.white, 0.9)}, 0 -2px 8px ${alpha(FOUNDATION_COLORS.slate[900], 0.08)}`
                                : isSelected
                                  ? `inset 0 1.5px 0 ${alpha(FOUNDATION_COLORS.white, 0.48)}, inset 0 -1px 0 ${alpha(FOUNDATION_COLORS.white, 0.12)}, 0 -4px 14px ${alpha(FOUNDATION_COLORS.black, 0.34)}`
                                  : `inset 0 1px 0 ${alpha(FOUNDATION_COLORS.white, 0.34)}, inset 0 -1px 0 ${alpha(FOUNDATION_COLORS.white, 0.08)}, 0 -3px 10px ${alpha(FOUNDATION_COLORS.black, 0.28)}`,
                            }}
                            className={`absolute inset-x-0 bottom-0 top-[23%] rounded-[8px] sm:rounded-[10px] border overflow-hidden flex flex-col justify-between p-2 sm:p-3 ${
                              isLightTone
                                ? isSelected
                                  ? 'border-ds-accent/60 ring-1 ring-ds-accent/30'
                                  : 'border-ds-ink/14'
                                : isSelected
                                  ? 'border-white/60 ring-1 ring-white/30'
                                  : 'border-white/22'
                            }`}
                          >
                            {/* Subtle Center Archival Thumb-Notch Cutout Hint */}
                            <div
                              aria-hidden="true"
                              className={`w-6 sm:w-8 h-1 sm:h-1.5 rounded-full mx-auto -mt-1 sm:-mt-1.5 shrink-0 ${
                                isLightTone
                                  ? 'bg-ds-ink/12 border border-ds-ink/12'
                                  : 'bg-white/16 border border-white/15'
                              }`}
                            />

                            {/* Diagonal Overhead Skylight Glass Reflection Sheen */}
                            <div
                              aria-hidden="true"
                              className="absolute inset-0 pointer-events-none"
                              style={{
                                background: `linear-gradient(128deg, ${alpha(FOUNDATION_COLORS.white, isLightTone ? 0.55 : 0.18)} 0%, ${alpha(FOUNDATION_COLORS.white, isLightTone ? 0.16 : 0.05)} 36%, ${alpha(FOUNDATION_COLORS.white, 0)} 56%)`,
                              }}
                            />

                            {/* Subtle Embossed Bottom Folio Spine Crease */}
                            <div
                              aria-hidden="true"
                              className={`absolute inset-x-0 bottom-[6px] sm:bottom-[8px] h-px pointer-events-none ${
                                isLightTone ? 'bg-ds-ink/10' : 'bg-white/10'
                              }`}
                            />

                            {/* Lower Scrim for High-Contrast Typography (dark mode only; light mode stays clean pastel with dark ink) */}
                            {!isLightTone && (
                              <div
                                aria-hidden="true"
                                className="absolute inset-x-0 bottom-0 h-[78%] pointer-events-none"
                                style={{
                                  background: `linear-gradient(180deg, ${alpha(FOUNDATION_COLORS.navy[950], 0)} 0%, ${alpha(FOUNDATION_COLORS.navy[950], 0.58)} 54%, ${alpha(FOUNDATION_COLORS.navy[950], 0.88)} 100%)`,
                                }}
                              />
                            )}

                            <div className="relative z-10 mt-auto pb-0.5">
                              {/* Fine Metallic Accent Line */}
                              <div
                                className="w-3.5 sm:w-4 lg:w-5 h-[2px] rounded-full mb-1 lg:mb-1.5 opacity-90"
                                style={{
                                  backgroundColor: isLightTone
                                    ? pal.swatch
                                    : pal.accent,
                                }}
                              />
                              <div
                                className={`font-display text-[10.5px] sm:text-[11.5px] lg:text-[13px] font-semibold leading-tight line-clamp-2 tracking-tight ${
                                  isLightTone ? 'text-ds-ink' : 'text-white/95'
                                }`}
                              >
                                {folder.name}
                              </div>
                              <div
                                className={`text-[8.5px] sm:text-[9.5px] lg:text-[10px] mt-0.5 lg:mt-1 truncate tabular-nums ${
                                  isLightTone ? 'text-ds-ink/65' : 'text-white/62'
                                }`}
                              >
                                {folder.hasSubfolders
                                  ? `하위 폴더 ${folder.subfolderCount}`
                                  : folder.docCount > 0
                                    ? `문서 ${folder.docCount}건`
                                    : '비어 있음'}
                              </div>
                            </div>
                          </motion.div>
                        </motion.button>
                      );
                    })
                  ) : (
                    /* Empty nested level message right in the folder dock */
                    <div className="px-6 py-8 rounded-2xl ds-surface-deep border-dashed text-center">
                      <p className="text-xs font-medium text-ds-ink/75">
                        하위 폴더가 아직 없습니다
                      </p>
                      <p className="text-[11px] text-ds-ink/48 mt-1">
                        오른쪽 + 버튼을 눌러 새 폴더를 추가해 보세요
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT: `+` ADD NEW FOLDER ACTION (supports recursive folder creation at ANY level!) */}
            <div className="relative shrink-0 pb-1.5 sm:pb-2">
              <AnimatePresence>
                {addingFolder && (
                  <motion.form
                    onSubmit={handleCreateNewFolder}
                    initial={{ opacity: 0, y: 12, scale: 0.94 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.94 }}
                    transition={{ type: 'spring', stiffness: 320, damping: 25 }}
                    className="absolute bottom-full right-0 mb-3 w-[min(256px,calc(100vw-24px))] rounded-2xl ds-dock p-3.5 z-40 flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-ds-ink">
                        <FolderPlus className="w-3.5 h-3.5 ds-accent-icon" />
                        <span>새 폴더 추가</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setAddingFolder(false)}
                        className="text-ds-ink/55 hover:text-ds-ink cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-[10.5px] text-ds-ink/55 truncate">
                      위치: {getFolderLabel(currentParentId === 'root' ? 'user' : currentParentId)}
                    </div>

                    <input
                      ref={addInputRef}
                      type="text"
                      value={newFolderName}
                      onChange={(e) => setNewFolderName(e.target.value)}
                      placeholder="폴더 이름 입력..."
                      className="w-full rounded-xl ds-input px-3 py-2 text-xs focus:outline-none"
                    />

                    {/* Folder Color Swatches */}
                    <div className="flex items-center justify-between gap-1.5">
                      {activeFolderPalettes.map((p, idx) => (
                        <button
                          key={p.name}
                          type="button"
                          onClick={() => setNewFolderColor(idx)}
                          title={p.name}
                          className={`w-6 h-6 rounded-full cursor-pointer transition-transform ${
                            newFolderColor === idx
                              ? 'scale-115 ring-2 ring-ds-ink ring-offset-2 ring-offset-ds-base'
                              : 'opacity-75 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: p.swatch }}
                        />
                      ))}
                    </div>

                    <button
                      type="submit"
                      disabled={!newFolderName.trim()}
                      className="w-full py-2 rounded-xl ds-btn-solid disabled:opacity-40 text-xs font-semibold cursor-pointer transition-all"
                    >
                      폴더 만들기
                    </button>
                  </motion.form>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={() => setAddingFolder((prev) => !prev)}
                aria-label="새 폴더 추가"
                title="현재 위치에 새 폴더 추가"
                className={`w-[46px] sm:w-[58px] lg:w-[66px] h-[76px] sm:h-[96px] lg:h-[106px] rounded-lg sm:rounded-xl border border-dashed flex flex-col items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer shadow-lg ${
                  addingFolder
                    ? 'ds-btn-soft border-ds-border-accent text-ds-ink scale-[1.03]'
                    : 'ds-surface-deep hover:border-ds-border-accent text-ds-ink/80 hover:text-ds-ink'
                }`}
              >
                <span className="w-6 h-6 sm:w-8 sm:h-8 lg:w-9 lg:h-9 rounded-full bg-ds-ink/12 border border-ds-ink/20 flex items-center justify-center">
                  <Plus className="w-3.5 h-3.5 sm:w-4 sm:h-4 lg:w-5 lg:h-5" />
                </span>
                <span className="text-[9px] sm:text-[10px] lg:text-[10.5px] font-medium whitespace-nowrap">
                  새 폴더
                </span>
              </button>
            </div>
          </motion.div>

          {/* ==================== MOBILE (<768px) MULTI-SELECT FILTER BOTTOM SHEET ==================== */}
          {typeof document !== 'undefined' &&
            createPortal(
              <AnimatePresence>
                {openMultiFilter && (
                  <motion.div
                    key={`mobile-filter-sheet-${openMultiFilter}`}
                    data-mobile-filter-sheet
                    data-ui-chrome
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setOpenMultiFilter(null)}
                    className="md:hidden fixed inset-0 z-[240] pointer-events-auto ds-modal-scrim flex items-end"
                  >
                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', stiffness: 360, damping: 34 }}
                  onClick={(e) => e.stopPropagation()}
                  role="dialog"
                  aria-modal="true"
                  aria-label={
                    openMultiFilter === 'project'
                      ? '프로젝트 다중 필터'
                      : openMultiFilter === 'dept'
                        ? '부서 다중 필터'
                        : openMultiFilter === 'format'
                          ? '문서 형식 다중 필터'
                          : '게시자 다중 필터'
                  }
                  className="w-full max-h-[78dvh] rounded-t-3xl ds-modal-shell border-t border-ds-ink/18 shadow-2xl text-ds-ink flex flex-col overflow-hidden"
                >
                  {/* Grab Handle + Header */}
                  <div className="pt-2.5 pb-3 px-4 border-b border-ds-ink/10 flex flex-col gap-2.5 shrink-0">
                    <span
                      aria-hidden="true"
                      className="w-10 h-1 rounded-full bg-ds-ink/20 mx-auto"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display text-sm font-bold text-ds-ink flex items-center gap-2">
                        {openMultiFilter === 'project' ? (
                          <FolderKanban className="w-4 h-4 ds-accent-icon" />
                        ) : openMultiFilter === 'dept' ? (
                          <Building2 className="w-4 h-4 ds-accent-icon" />
                        ) : openMultiFilter === 'format' ? (
                          <FileText className="w-4 h-4 ds-accent-icon" />
                        ) : (
                          <User className="w-4 h-4 ds-accent-icon" />
                        )}
                        <span>
                          {openMultiFilter === 'project'
                            ? '프로젝트 필터'
                            : openMultiFilter === 'dept'
                              ? '부서 필터'
                              : openMultiFilter === 'format'
                                ? '문서 형식 필터'
                                : '게시자 필터'}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setOpenMultiFilter(null)}
                        aria-label="필터 닫기"
                        className="w-8 h-8 rounded-xl ds-btn-ghost flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Search Input (hidden for compact format list) */}
                    {openMultiFilter !== 'format' && (
                      <div className="flex items-center gap-2 px-3 h-9 rounded-xl ds-input">
                        <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                        <input
                          type="text"
                          value={multiFilterSearch}
                          onChange={(e) => setMultiFilterSearch(e.target.value)}
                          placeholder={
                            openMultiFilter === 'project'
                              ? '프로젝트명 또는 프로젝트 코드 검색'
                              : openMultiFilter === 'dept'
                                ? '부서명 검색'
                                : '게시자명 검색'
                          }
                          className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                        />
                        {multiFilterSearch && (
                          <button
                            type="button"
                            onClick={() => setMultiFilterSearch('')}
                            aria-label="검색어 지우기"
                            className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Scrollable Options */}
                  <div className="flex-1 min-h-0 max-h-[48dvh] overflow-y-auto mr-scroll p-3 flex flex-col gap-1">
                    {openMultiFilter === 'project' &&
                      (() => {
                        const matched = projectDirectoryEntries.filter((entry) =>
                          matchesProjectQuery(
                            entry.name,
                            entry.code,
                            multiFilterSearch
                          )
                        );
                        if (matched.length === 0) {
                          return (
                            <div className="py-8 text-center text-xs text-ds-ink/50">
                              검색 결과가 없습니다.
                            </div>
                          );
                        }
                        return matched.map((entry) => {
                          const key = entry.isUnassigned
                            ? '__unassigned__'
                            : entry.name;
                          const checked = selectedProjectFilters.includes(key);
                          return (
                            <label
                              key={`m-proj-${entry.folderId}`}
                              className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-ds-accent/14 border border-ds-accent/35'
                                  : 'bg-ds-ink/[0.03] hover:bg-ds-ink/[0.08] border border-transparent'
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleProjectFilter(key)}
                                  className="w-4 h-4 accent-[var(--fd-accent)] cursor-pointer shrink-0"
                                />
                                <span className="min-w-0 flex flex-col">
                                  <span className="text-xs font-medium text-ds-ink truncate">
                                    {entry.name}
                                  </span>
                                  {entry.code && (
                                    <span className="text-[10.5px] font-mono text-ds-ink/50 tabular-nums truncate">
                                      {entry.code}
                                    </span>
                                  )}
                                </span>
                              </span>
                              <span className="text-[11px] text-ds-ink/55 tabular-nums shrink-0">
                                {entry.docCount}건
                              </span>
                            </label>
                          );
                        });
                      })()}

                    {openMultiFilter === 'dept' &&
                      (() => {
                        const q = multiFilterSearch.trim().toLowerCase();
                        const matched = q
                          ? deptFilterOptions.filter((d) =>
                              d.name.toLowerCase().includes(q)
                            )
                          : deptFilterOptions;
                        if (matched.length === 0) {
                          return (
                            <div className="py-8 text-center text-xs text-ds-ink/50">
                              검색 결과가 없습니다.
                            </div>
                          );
                        }
                        return matched.map((d) => {
                          const checked = selectedDeptFilters.includes(d.name);
                          return (
                            <label
                              key={`m-dept-${d.name}`}
                              className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-ds-accent/14 border border-ds-accent/35'
                                  : 'bg-ds-ink/[0.03] hover:bg-ds-ink/[0.08] border border-transparent'
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleDeptFilter(d.name)}
                                  className="w-4 h-4 accent-[var(--fd-accent)] cursor-pointer shrink-0"
                                />
                                <span className="text-xs font-medium text-ds-ink truncate">
                                  {d.name}
                                </span>
                              </span>
                              <span className="text-[11px] text-ds-ink/55 tabular-nums shrink-0">
                                {d.docCount}건
                              </span>
                            </label>
                          );
                        });
                      })()}

                    {openMultiFilter === 'author' &&
                      (() => {
                        const q = multiFilterSearch.trim().toLowerCase();
                        const matched = q
                          ? authorFilterOptions.filter((a) =>
                              a.name.toLowerCase().includes(q)
                            )
                          : authorFilterOptions;
                        if (matched.length === 0) {
                          return (
                            <div className="py-8 text-center text-xs text-ds-ink/50">
                              검색 결과가 없습니다.
                            </div>
                          );
                        }
                        return matched.map((a) => {
                          const checked = selectedAuthorFilters.includes(a.name);
                          return (
                            <label
                              key={`m-author-${a.name}`}
                              className={`flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                                checked
                                  ? 'bg-ds-accent/14 border border-ds-accent/35'
                                  : 'bg-ds-ink/[0.03] hover:bg-ds-ink/[0.08] border border-transparent'
                              }`}
                            >
                              <span className="flex items-center gap-2.5 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleAuthorFilter(a.name)}
                                  className="w-4 h-4 accent-[var(--fd-accent)] cursor-pointer shrink-0"
                                />
                                <span className="text-xs font-medium text-ds-ink truncate">
                                  {a.name}
                                </span>
                              </span>
                                <span className="text-[11px] text-ds-ink/55 tabular-nums shrink-0">
                                  {a.docCount}건
                                </span>
                              </label>
                            );
                          });
                        })()}

                    {openMultiFilter === 'format' &&
                      formatDirectoryEntries.map((fmt) => {
                        const checked = selectedFormatFilters.includes(fmt.id);
                        return (
                          <label
                            key={fmt.id}
                            className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                              checked
                                ? 'bg-ds-accent/14 border border-ds-accent/30'
                                : 'hover:bg-ds-ink/[0.06] border border-transparent'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleFormatFilter(fmt.id)}
                                className="w-4 h-4 accent-[var(--fd-accent)] cursor-pointer shrink-0"
                              />
                              <span className="text-xs font-medium text-ds-ink truncate">
                                {fmt.label}
                              </span>
                            </span>
                            <span className="text-[11px] text-ds-ink/55 tabular-nums shrink-0">
                              {fmt.docCount}건
                            </span>
                          </label>
                        );
                      })}
                  </div>

                  {/* Sticky Bottom Action Bar (with Safe Area padding) */}
                  <div className="px-4 pt-3 pb-[max(0.85rem,env(safe-area-inset-bottom))] border-t border-ds-ink/10 flex items-center justify-between gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (openMultiFilter === 'project')
                          setSelectedProjectFilters([]);
                        else if (openMultiFilter === 'dept')
                          setSelectedDeptFilters([]);
                        else if (openMultiFilter === 'format')
                          setSelectedFormatFilters([]);
                        else setSelectedAuthorFilters([]);
                      }}
                      className="h-9 px-3.5 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
                    >
                      선택 해제
                    </button>
                    <button
                      type="button"
                      onClick={() => setOpenMultiFilter(null)}
                      className="flex-1 h-9 px-4 rounded-xl ds-btn-accent text-xs font-semibold cursor-pointer"
                    >
                      적용 완료
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
              </AnimatePresence>,
              document.body
            )}

          {/* ==================== PER-DOCUMENT MANAGEMENT DRAWERS & MODALS ==================== */}
          <DocumentInfoEditDrawer
            doc={editingInfoDoc}
            projects={projects}
            onClose={() => setEditingInfoDocId(null)}
            onSave={(docId, patch) => {
              onUpdateDocument(docId, patch);
              setEditingInfoDocId(null);
              showActionFeedback('문서 정보가 수정되었습니다.');
            }}
          />

          <DocumentScopeDrawer
            doc={managingScopeDoc}
            users={users}
            onClose={() => setManagingScopeDocId(null)}
            onSave={(docId, patch) => {
              onUpdateDocument(docId, patch);
              setManagingScopeDocId(null);
              showActionFeedback('문서 열람 범위가 저장되었습니다.');
            }}
          />

          <AddToUserFolderModal
            doc={addingFolderDoc}
            customFolders={customFolders}
            onClose={() => setAddingFolderDocId(null)}
            onConfirm={(docId, targetFolderId) => {
              onLinkDocumentToFolder(docId, targetFolderId);
              setAddingFolderDocId(null);
              showActionFeedback('사용자 폴더에 문서를 연결했습니다.');
            }}
          />

          <DeleteRequestModal
            doc={deleteRequestDoc}
            onClose={() => setDeleteRequestDocId(null)}
            onSubmit={(docId, reason) => {
              onRequestDeleteDocument(docId, reason);
              setDeleteRequestDocId(null);
              showActionFeedback('문서 삭제 요청이 접수되었습니다.');
            }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  );
};
