import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Shuffle,
  Star,
  X,
} from 'lucide-react';
import {
  CURRENT_USER_PROJECT_ADMIN,
  PROJECT_ADMIN_CANDIDATES,
  PROJECT_CATEGORIES,
  PROJECT_DEPARTMENTS,
  PROJECT_STATUSES,
  ProjectAdminMember,
  ProjectCategory,
  ProjectDepartment,
  ProjectItem,
  ProjectStatus,
  matchesProjectQuery,
} from '../data/projects';
import { RoomColorTheme } from '../types/bedroom';
import { alpha, FOUNDATION_COLORS } from '../styles/designSystem';
import { DSDropdown } from './ui/DesignSystem';

interface ProjectShuffleModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: ProjectItem[];
  favoriteProjectIds: string[];
  onToggleFavoriteProject: (projectId: string) => void;
  onAddProject: (project: ProjectItem) => void;
  onUpdateProject?: (project: ProjectItem) => void;
  onSelectPartner?: (partnerName: string, project: ProjectItem) => void;
  isProjectAdmin?: boolean;
  initialProjectId?: string | null;
  theme: RoomColorTheme;
}

const LIST_PAGE_SIZE = 20;

interface ScatterVector {
  x: number;
  y: number;
  rotZ: number;
  rotY: number;
}

// Deterministic physical paper-deck scatter vectors per card index
const SCATTER_VECTORS: ScatterVector[] = [
  { x: -168, y: -64, rotZ: -22, rotY: -32 },
  { x: 184, y: -52, rotZ: 19, rotY: 28 },
  { x: -240, y: 46, rotZ: -28, rotY: -40 },
  { x: 228, y: 58, rotZ: 25, rotY: 36 },
  { x: -96, y: -92, rotZ: -14, rotY: -22 },
  { x: 112, y: 82, rotZ: 16, rotY: 24 },
  { x: -290, y: -22, rotZ: -31, rotY: -45 },
  { x: 286, y: -28, rotZ: 30, rotY: 42 },
  { x: 0, y: -104, rotZ: 11, rotY: -18 },
];

function buildPageNumbers(current: number, total: number): Array<number | '...'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | '...'> = [1];
  if (current > 3) pages.push('...');
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }
  if (current < total - 2) pages.push('...');
  pages.push(total);
  return pages;
}

export const ProjectShuffleModal: React.FC<ProjectShuffleModalProps> = ({
  isOpen,
  onClose,
  projects,
  favoriteProjectIds,
  onToggleFavoriteProject,
  onAddProject,
  onUpdateProject,
  onSelectPartner,
  isProjectAdmin = false,
  initialProjectId = null,
}) => {
  const [viewMode, setViewMode] = useState<'deck' | 'list'>('deck');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'전체' | ProjectCategory>('전체');
  const [departmentFilter, setDepartmentFilter] = useState<'전체' | ProjectDepartment>('전체');
  const [statusFilter, setStatusFilter] = useState<'전체' | ProjectStatus>('전체');
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);

  // Committed filters rendered by the physical card deck (swapped at scatter peak)
  const [appliedCategory, setAppliedCategory] = useState<'전체' | ProjectCategory>('전체');
  const [appliedDepartment, setAppliedDepartment] = useState<'전체' | ProjectDepartment>('전체');
  const [appliedStatus, setAppliedStatus] = useState<'전체' | ProjectStatus>('전체');
  const [appliedFavoritesOnly, setAppliedFavoritesOnly] = useState<boolean>(false);

  // Physical card shuffle state: 'idle' -> 'scatter' -> 'reassemble' -> 'idle'
  const [shufflePhase, setShufflePhase] = useState<'idle' | 'scatter' | 'reassemble'>('idle');
  const [shuffleSeed, setShuffleSeed] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);
  const [pinnedProjectId, setPinnedProjectId] = useState<string | null>(null);
  const [listPage, setListPage] = useState(1);

  // Inline "+ 프로젝트 등록" / "프로젝트 수정" modal state
  const [isAddingProject, setIsAddingProject] = useState(false);
  const [editingProject, setEditingProject] = useState<ProjectItem | null>(null);
  const isProjectFormOpen = isAddingProject || editingProject !== null;
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formCategory, setFormCategory] = useState<ProjectCategory>('용역서비스매출');
  const [formDepartment, setFormDepartment] = useState<ProjectDepartment>('영업3본부');
  const [formPartner, setFormPartner] = useState('');
  const [formManager, setFormManager] = useState('');
  const [formStatus, setFormStatus] = useState<ProjectStatus>('진행');
  const [formProgress, setFormProgress] = useState<number>(40);
  const [formRep, setFormRep] = useState(false);
  const [formMonitoring, setFormMonitoring] = useState(true);
  const [formPublic, setFormPublic] = useState(true);
  const [formContractDate, setFormContractDate] = useState('2026-12-01');
  const [formStartDate, setFormStartDate] = useState('2026-12-01');
  const [formEndDate, setFormEndDate] = useState('2027-06-30');
  const [formMaintEndDate, setFormMaintEndDate] = useState('2028-06-30');
  const [formMemo, setFormMemo] = useState('');
  const [formAdmins, setFormAdmins] = useState<ProjectAdminMember[]>([
    CURRENT_USER_PROJECT_ADMIN,
  ]);

  const scatterTimerRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  // Track viewport width so the 3D card shuffle deck scales cleanly across breakpoints
  const [viewportW, setViewportW] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const deckMetrics = useMemo(() => {
    if (viewportW < 640) {
      return {
        isCompact: true,
        cardW: 158,
        cardH: 196,
        stageH: 224,
        stepX: 90,
        edgeOffset: 10,
        maxOffset: 2,
        scatterScale: 0.45,
      };
    }
    if (viewportW < 1024) {
      return {
        isCompact: false,
        cardW: 184,
        cardH: 222,
        stageH: 254,
        stepX: 126,
        edgeOffset: 14,
        maxOffset: 2,
        scatterScale: 0.72,
      };
    }
    return {
      isCompact: false,
      cardW: 192,
      cardH: 222,
      stageH: 248,
      stepX: 148,
      edgeOffset: 18,
      maxOffset: 3,
      scatterScale: 1,
    };
  }, [viewportW]);

  const clearShuffleTimers = () => {
    if (scatterTimerRef.current !== null) {
      window.clearTimeout(scatterTimerRef.current);
      scatterTimerRef.current = null;
    }
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearShuffleTimers();
  }, []);

  // Escape key closes create/edit modal first, then ProjectShuffleModal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isProjectFormOpen) {
          setIsAddingProject(false);
          setEditingProject(null);
        } else {
          onClose();
        }
      } else if (!isProjectFormOpen && viewMode === 'deck') {
        if (e.key === 'ArrowLeft') {
          setActiveIndex((prev) => Math.max(0, prev - 1));
        } else if (e.key === 'ArrowRight') {
          setActiveIndex((prev) => prev + 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isProjectFormOpen, viewMode, onClose]);

  // Trigger physical card scatter -> swap filtered deck -> reassemble upright
  const triggerFilterShuffle = (
    nextCategory: '전체' | ProjectCategory,
    nextDepartment: '전체' | ProjectDepartment,
    nextStatus: '전체' | ProjectStatus,
    nextFavOnly: boolean = favoritesOnly
  ) => {
    setCategoryFilter(nextCategory);
    setDepartmentFilter(nextDepartment);
    setStatusFilter(nextStatus);
    setFavoritesOnly(nextFavOnly);
    setListPage(1);
    setHoveredProjectId(null);
    setPinnedProjectId(null);

    if (viewMode === 'list') {
      setAppliedCategory(nextCategory);
      setAppliedDepartment(nextDepartment);
      setAppliedStatus(nextStatus);
      setAppliedFavoritesOnly(nextFavOnly);
      setActiveIndex(0);
      return;
    }

    clearShuffleTimers();
    setShufflePhase('scatter');
    setShuffleSeed((s) => s + 1);

    scatterTimerRef.current = window.setTimeout(() => {
      setAppliedCategory(nextCategory);
      setAppliedDepartment(nextDepartment);
      setAppliedStatus(nextStatus);
      setAppliedFavoritesOnly(nextFavOnly);
      setActiveIndex(0);
      setShufflePhase('reassemble');

      settleTimerRef.current = window.setTimeout(() => {
        setShufflePhase('idle');
      }, 360);
    }, 240);
  };

  const triggerManualShuffle = () => {
    clearShuffleTimers();
    setShufflePhase('scatter');
    setShuffleSeed((s) => s + 1);

    scatterTimerRef.current = window.setTimeout(() => {
      setActiveIndex((prev) =>
        deckProjects.length > 1 ? (prev + 1) % deckProjects.length : 0
      );
      setShufflePhase('reassemble');
      settleTimerRef.current = window.setTimeout(() => {
        setShufflePhase('idle');
      }, 360);
    }, 220);
  };

  const favoriteProjectSet = useMemo(
    () => new Set(favoriteProjectIds),
    [favoriteProjectIds]
  );

  // When navigated directly from a Partner's linked project, reset filters and center/pin that project
  const appliedInitialFocusRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isOpen) {
      appliedInitialFocusRef.current = null;
      return;
    }
    if (!initialProjectId || appliedInitialFocusRef.current === initialProjectId) {
      return;
    }
    const targetIdx = projects.findIndex((p) => p.id === initialProjectId);
    if (targetIdx === -1) return;

    appliedInitialFocusRef.current = initialProjectId;
    clearShuffleTimers();
    setShufflePhase('idle');
    setSearchQuery('');
    setCategoryFilter('전체');
    setDepartmentFilter('전체');
    setStatusFilter('전체');
    setFavoritesOnly(false);
    setAppliedCategory('전체');
    setAppliedDepartment('전체');
    setAppliedStatus('전체');
    setAppliedFavoritesOnly(false);
    setHoveredProjectId(null);
    setPinnedProjectId(initialProjectId);
    setActiveIndex(targetIdx);
    setListPage(Math.floor(targetIdx / LIST_PAGE_SIZE) + 1);
  }, [isOpen, initialProjectId, projects]);

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    categoryFilter !== '전체' ||
    departmentFilter !== '전체' ||
    statusFilter !== '전체' ||
    favoritesOnly;

  const resetAllFilters = () => {
    setSearchQuery('');
    triggerFilterShuffle('전체', '전체', '전체', false);
  };

  // Global summary metrics across all projects
  const summaryStats = useMemo(() => {
    let active = 0;
    let done = 0;
    let hold = 0;
    for (const p of projects) {
      if (p.status === '진행') active++;
      else if (p.status === '완료') done++;
      else hold++;
    }
    return { total: projects.length, active, done, hold };
  }, [projects]);

  // Cross-filtered counts for dropdown options
  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { 전체: 0 };
    for (const c of PROJECT_CATEGORIES) map[c] = 0;
    for (const p of projects) {
      if (departmentFilter !== '전체' && p.department !== departmentFilter) continue;
      if (statusFilter !== '전체' && p.status !== statusFilter) continue;
      map['전체']++;
      map[p.category]++;
    }
    return map;
  }, [projects, departmentFilter, statusFilter]);

  const departmentCounts = useMemo(() => {
    const map: Record<string, number> = { 전체: 0 };
    for (const d of PROJECT_DEPARTMENTS) map[d] = 0;
    for (const p of projects) {
      if (categoryFilter !== '전체' && p.category !== categoryFilter) continue;
      if (statusFilter !== '전체' && p.status !== statusFilter) continue;
      map['전체']++;
      map[p.department]++;
    }
    return map;
  }, [projects, categoryFilter, statusFilter]);

  // Filtered list: keep natural order so starring marks items in place without jumping;
  // only filter to important projects when the "중요" filter toggle is active.
  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      if (appliedFavoritesOnly && !favoriteProjectSet.has(p.id)) return false;
      if (appliedCategory !== '전체' && p.category !== appliedCategory) return false;
      if (appliedDepartment !== '전체' && p.department !== appliedDepartment) return false;
      if (appliedStatus !== '전체' && p.status !== appliedStatus) return false;
      if (q) {
        const hit =
          matchesProjectQuery(p.name, p.code, searchQuery) ||
          p.partnerName.toLowerCase().includes(q) ||
          p.manager.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [
    projects,
    appliedCategory,
    appliedDepartment,
    appliedStatus,
    appliedFavoritesOnly,
    favoriteProjectSet,
    searchQuery,
  ]);

  const deckProjects = filteredProjects;

  const safeActiveIndex =
    deckProjects.length === 0
      ? 0
      : Math.min(activeIndex, deckProjects.length - 1);

  const totalListPages = Math.max(1, Math.ceil(filteredProjects.length / LIST_PAGE_SIZE));
  const safeListPage = Math.min(listPage, totalListPages);
  const listPageItems = useMemo(() => {
    const start = (safeListPage - 1) * LIST_PAGE_SIZE;
    return filteredProjects.slice(start, start + LIST_PAGE_SIZE);
  }, [filteredProjects, safeListPage]);

  const listPageNumbers = useMemo(
    () => buildPageNumbers(safeListPage, totalListPages),
    [safeListPage, totalListPages]
  );

  // Inspected project: hover takes immediate precedence -> pinned -> active centered card
  const inspectedProject: ProjectItem | null = useMemo(() => {
    if (hoveredProjectId) {
      const found = filteredProjects.find((p) => p.id === hoveredProjectId);
      if (found) return found;
    }
    if (pinnedProjectId) {
      const found = filteredProjects.find((p) => p.id === pinnedProjectId);
      if (found) return found;
    }
    return deckProjects[safeActiveIndex] ?? filteredProjects[0] ?? null;
  }, [hoveredProjectId, pinnedProjectId, filteredProjects, deckProjects, safeActiveIndex]);

  const currentUserId = CURRENT_USER_PROJECT_ADMIN.id;
  const hasProjectEditAccess = (project: ProjectItem | null): boolean => {
    if (!project || !isProjectAdmin) return false;
    return (project.projectAdmins ?? []).some((m) => m.id === currentUserId);
  };
  const canEditInspectedProject = hasProjectEditAccess(inspectedProject);

  // O(1) virtualized window of upright vertical cards around safeActiveIndex
  const visibleDeckCards = useMemo(() => {
    const total = deckProjects.length;
    if (total === 0) return [];
    const span = deckMetrics.maxOffset;
    const start = Math.max(0, safeActiveIndex - span);
    const end = Math.min(total - 1, safeActiveIndex + span);
    const items: Array<{ project: ProjectItem; deckIdx: number; offset: number }> = [];
    for (let i = start; i <= end; i++) {
      items.push({ project: deckProjects[i], deckIdx: i, offset: i - safeActiveIndex });
    }
    return items;
  }, [deckProjects, safeActiveIndex, deckMetrics.maxOffset]);

  const wheelLockRef = useRef<number>(0);
  const handleDeckWheel = (e: React.WheelEvent) => {
    if (deckProjects.length <= 1) return;
    const now = performance.now();
    if (now - wheelLockRef.current < 90) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 6) return;
    wheelLockRef.current = now;
    setPinnedProjectId(null);
    setActiveIndex((prev) => {
      const next = delta > 0 ? prev + 1 : prev - 1;
      return Math.max(0, Math.min(deckProjects.length - 1, next));
    });
  };

  const handleDeckTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    touchStartRef.current = {
      x: e.touches[0].clientX,
      y: e.touches[0].clientY,
    };
  };

  const handleDeckTouchEnd = (e: React.TouchEvent) => {
    if (!touchStartRef.current || e.changedTouches.length !== 1 || deckProjects.length <= 1) {
      touchStartRef.current = null;
      return;
    }
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x;
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y;
    touchStartRef.current = null;
    if (Math.abs(dx) > 32 && Math.abs(dx) > Math.abs(dy) * 1.15) {
      setPinnedProjectId(null);
      setActiveIndex((prev) =>
        dx < 0
          ? Math.min(deckProjects.length - 1, prev + 1)
          : Math.max(0, prev - 1)
      );
    }
  };

  const closeProjectForm = () => {
    setIsAddingProject(false);
    setEditingProject(null);
  };

  const openAddProject = () => {
    setEditingProject(null);
    setFormName('');
    setFormCode('');
    setFormCategory('용역서비스매출');
    setFormDepartment('영업3본부');
    setFormPartner('');
    setFormManager('');
    setFormStatus('진행');
    setFormProgress(40);
    setFormRep(false);
    setFormMonitoring(true);
    setFormPublic(true);
    setFormContractDate('2026-12-01');
    setFormStartDate('2026-12-01');
    setFormEndDate('2027-06-30');
    setFormMaintEndDate('2028-06-30');
    setFormMemo('');
    setFormAdmins([CURRENT_USER_PROJECT_ADMIN]);
    setIsAddingProject(true);
  };

  const openEditProject = (project: ProjectItem) => {
    if (!hasProjectEditAccess(project)) return;
    setIsAddingProject(false);
    setEditingProject(project);
    setFormName(project.name);
    setFormCode(project.code);
    setFormCategory(project.category);
    setFormDepartment(project.department);
    setFormPartner(project.partnerName);
    setFormManager(project.manager);
    setFormStatus(project.status);
    setFormProgress(project.progress);
    setFormRep(project.isRepresentative);
    setFormMonitoring(project.monitoringIncluded);
    setFormPublic(project.isPublic);
    setFormContractDate(project.contractDate);
    setFormStartDate(project.contractStartDate);
    setFormEndDate(project.contractEndDate);
    setFormMaintEndDate(project.maintenanceEndDate);
    setFormMemo(project.memo === '—' ? '' : project.memo);
    setFormAdmins(
      project.projectAdmins && project.projectAdmins.length > 0
        ? project.projectAdmins
        : [CURRENT_USER_PROJECT_ADMIN]
    );
  };

  const toggleFormAdmin = (member: ProjectAdminMember) => {
    setFormAdmins((prev) => {
      const exists = prev.some((m) => m.id === member.id);
      if (exists) {
        if (prev.length <= 1) return prev;
        return prev.filter((m) => m.id !== member.id);
      }
      return [...prev, member];
    });
  };

  const handleSubmitProjectForm = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = formName.trim();
    if (!trimmedName) return;

    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(
      today.getDate()
    ).padStart(2, '0')}`;

    const clampedProgress = Math.max(0, Math.min(100, Math.round(formProgress)));
    const nextAdmins =
      formAdmins.length > 0 ? formAdmins : [CURRENT_USER_PROJECT_ADMIN];

    if (editingProject) {
      const updated: ProjectItem = {
        ...editingProject,
        name: trimmedName,
        code: formCode.trim() || editingProject.code,
        category: formCategory,
        department: formDepartment,
        partnerName: formPartner.trim() || editingProject.partnerName,
        manager: formManager.trim() || editingProject.manager,
        projectAdmins: nextAdmins,
        status: formStatus,
        isRepresentative: formRep,
        monitoringIncluded: formMonitoring,
        isPublic: formPublic,
        contractDate: formContractDate || editingProject.contractDate,
        contractStartDate: formStartDate || editingProject.contractStartDate,
        contractEndDate: formEndDate || editingProject.contractEndDate,
        maintenanceEndDate: formMaintEndDate || editingProject.maintenanceEndDate,
        memo: formMemo.trim() || '—',
        progress: formStatus === '완료' ? 100 : clampedProgress,
      };
      onUpdateProject?.(updated);
      setEditingProject(null);
      setPinnedProjectId(updated.id);
      return;
    }

    const created: ProjectItem = {
      id: `prj-custom-${Date.now()}`,
      name: trimmedName,
      code:
        formCode.trim() ||
        `S-${String(today.getFullYear()).slice(2)}-N${String(
          Math.floor(1000 + Math.random() * 8999)
        )}`,
      category: formCategory,
      department: formDepartment,
      partnerName: formPartner.trim() || '신규 거래처',
      manager: formManager.trim() || '정성현',
      projectAdmins: nextAdmins,
      status: formStatus,
      isRepresentative: formRep,
      monitoringIncluded: formMonitoring,
      isPublic: formPublic,
      contractDate: formContractDate || todayStr,
      contractStartDate: formStartDate || todayStr,
      contractEndDate: formEndDate || todayStr,
      maintenanceEndDate: formMaintEndDate || todayStr,
      registrar: formManager.trim() || '정성현',
      registeredDate: todayStr,
      memo: formMemo.trim() || '—',
      progress: formStatus === '완료' ? 100 : clampedProgress,
    };

    onAddProject(created);
    setIsAddingProject(false);
    setFormName('');
    setFormCode('');
    setFormPartner('');
    setFormManager('');
    setFormMemo('');

    setSearchQuery('');
    triggerFilterShuffle('전체', '전체', '전체');
    setPinnedProjectId(created.id);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          data-ui-chrome
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-[55] w-screen h-[100dvh] flex flex-col overflow-hidden pointer-events-auto text-ds-ink ds-modal-shell"
        >
          {/* ==================== FULL-WIDTH TOP BAR (UNIFIED LEFT-ALIGNED HEADER) ==================== */}
          <header className="px-3.5 sm:px-8 py-2.5 sm:py-3 border-b border-ds-border-subtle flex items-center justify-between gap-2 sm:gap-4 shrink-0">
            <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
              <h1 className="font-display text-sm sm:text-base font-bold tracking-tight text-ds-ink whitespace-nowrap shrink-0">
                프로젝트 관리
              </h1>

              <div className="bg-ds-ink/[0.06] border border-ds-border-subtle p-0.5 rounded-xl flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('deck')}
                  className={`px-2.5 sm:px-3.5 py-1 rounded-lg text-[11.5px] sm:text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                    viewMode === 'deck'
                      ? 'ds-btn-solid shadow-sm'
                      : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span className="hidden min-[420px]:inline">카드 셔플</span>
                  <span className="min-[420px]:hidden">카드</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`px-2.5 sm:px-3.5 py-1 rounded-lg text-[11.5px] sm:text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                    viewMode === 'list'
                      ? 'ds-btn-solid shadow-sm'
                      : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                  }`}
                >
                  <List className="w-3.5 h-3.5 shrink-0" />
                  <span>리스트</span>
                </button>
              </div>

              <div className="hidden lg:flex items-center gap-2 text-xs text-ds-ink/52 tabular-nums whitespace-nowrap truncate">
                <span className="text-ds-ink/88 font-medium">
                  전체 {summaryStats.total.toLocaleString()}건
                </span>
                <span aria-hidden="true" className="text-ds-ink/25">·</span>
                <span>진행 {summaryStats.active.toLocaleString()}</span>
                <span aria-hidden="true" className="text-ds-ink/25">·</span>
                <span>완료 {summaryStats.done.toLocaleString()}</span>
                <span aria-hidden="true" className="text-ds-ink/25">·</span>
                <span>보류 {summaryStats.hold.toLocaleString()}</span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 ml-auto">
              {viewMode === 'deck' && deckProjects.length > 1 && (
                <button
                  type="button"
                  onClick={triggerManualShuffle}
                  className="hidden sm:flex h-8 px-3 rounded-xl ds-btn-ghost text-xs font-medium items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Shuffle className="w-3.5 h-3.5 shrink-0" />
                  <span>셔플</span>
                </button>
              )}

              <button
                type="button"
                onClick={openAddProject}
                className="h-8 px-2.5 sm:px-3.5 rounded-xl ds-btn-accent active:scale-[0.98] text-xs font-semibold flex items-center gap-1 sm:gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span className="sm:hidden">등록</span>
                <span className="hidden sm:inline">프로젝트 등록</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="프로젝트 관리 닫기"
                className="h-8 px-2.5 sm:px-3 rounded-xl ds-btn-ghost text-xs font-medium flex items-center gap-1 sm:gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">닫기</span>
              </button>
            </div>
          </header>

          {/* ==================== MAIN FULL-SCREEN WORKSPACE BODY ==================== */}
          <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Subtle Arched Luminous Horizon Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[min(92%,880px)] h-[180px] rounded-full opacity-35 ds-horizon-glow"
            />

            <div className="relative z-10 w-full max-w-[1220px] mx-auto px-3.5 sm:px-8 pt-3 sm:pt-4 pb-2 flex-1 min-h-0 flex flex-col gap-3">
              {/* ==================== COMPACT SEARCH & UNIFIED FILTER DROPDOWN STRIP ==================== */}
              <div className="flex flex-col items-center gap-2 shrink-0">
                {/* Centered Pill Search Bar */}
                <div className="w-full max-w-[660px] flex items-center gap-2 p-1 pl-3.5 sm:pl-4 rounded-full ds-search-bar">
                  <Search className="w-4 h-4 ds-accent-icon opacity-80 shrink-0" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setActiveIndex(0);
                      setListPage(1);
                    }}
                    placeholder="프로젝트명, 코드, 거래처명, 담당자, 부서로 검색하세요"
                    aria-label="프로젝트 검색"
                    className="flex-1 min-w-0 bg-transparent text-xs sm:text-[13px] text-ds-ink placeholder:text-ds-ink/45 focus:outline-none py-1.5"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="검색어 지우기"
                      className="p-1.5 text-ds-ink/45 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Unified Design System Filter Dropdowns */}
                <div className="w-full flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
                  <DSDropdown
                    pill
                    size="sm"
                    ariaLabel="프로젝트 구분 필터"
                    value={categoryFilter}
                    onChange={(val) =>
                      triggerFilterShuffle(
                        val as '전체' | ProjectCategory,
                        departmentFilter,
                        statusFilter
                      )
                    }
                    options={[
                      {
                        value: '전체',
                        label: `구분 · 전체 (${(categoryCounts['전체'] ?? 0).toLocaleString()})`,
                      },
                      ...PROJECT_CATEGORIES.map((c) => ({
                        value: c,
                        label: `${c} (${(categoryCounts[c] ?? 0).toLocaleString()})`,
                      })),
                    ]}
                    className="min-w-[146px]"
                  />

                  <DSDropdown
                    pill
                    size="sm"
                    ariaLabel="담당부서 필터"
                    value={departmentFilter}
                    onChange={(val) =>
                      triggerFilterShuffle(
                        categoryFilter,
                        val as '전체' | ProjectDepartment,
                        statusFilter
                      )
                    }
                    options={[
                      {
                        value: '전체',
                        label: `부서 · 전체 (${(departmentCounts['전체'] ?? 0).toLocaleString()})`,
                      },
                      ...PROJECT_DEPARTMENTS.map((d) => ({
                        value: d,
                        label: `${d} (${(departmentCounts[d] ?? 0).toLocaleString()})`,
                      })),
                    ]}
                    className="min-w-[146px]"
                  />

                  <DSDropdown
                    pill
                    size="sm"
                    ariaLabel="진행여부 필터"
                    value={statusFilter}
                    onChange={(val) =>
                      triggerFilterShuffle(
                        categoryFilter,
                        departmentFilter,
                        val as '전체' | ProjectStatus
                      )
                    }
                    options={[
                      { value: '전체', label: '진행 · 전체' },
                      ...PROJECT_STATUSES.map((st) => ({
                        value: st,
                        label: `진행 · ${st}`,
                      })),
                    ]}
                    className="min-w-[116px]"
                  />

                  <button
                    type="button"
                    onClick={() =>
                      triggerFilterShuffle(
                        categoryFilter,
                        departmentFilter,
                        statusFilter,
                        !favoritesOnly
                      )
                    }
                    aria-pressed={favoritesOnly}
                    title="중요 프로젝트만 보기"
                    className={`h-8 px-3.5 rounded-full text-[11.5px] font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer border ${
                      favoritesOnly
                        ? 'bg-status-warning/20 border-status-warning/60 text-ds-ink shadow-sm'
                        : 'bg-ds-ink/[0.06] hover:bg-ds-ink/14 border-ds-ink/16 text-ds-ink/80 hover:text-ds-ink'
                    }`}
                  >
                    <Star
                      className={`w-3.5 h-3.5 shrink-0 ${
                        favoritesOnly
                          ? 'text-status-warning fill-status-warning'
                          : 'text-status-warning'
                      }`}
                    />
                    <span>중요</span>
                    <span className="text-[10.5px] opacity-75 tabular-nums">
                      {favoriteProjectIds.length}
                    </span>
                  </button>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetAllFilters}
                      className="h-8 px-3 rounded-full ds-btn-ghost text-[11.5px] font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>초기화</span>
                    </button>
                  )}
                </div>
              </div>

              {/* ==================== SCROLLABLE MAIN STAGE + FULL 17-FIELD INSPECTOR ==================== */}
              <div
                data-scroll-area
                className="flex-1 min-h-0 flex flex-col gap-2.5 sm:gap-3 overflow-y-auto mr-scroll pr-0.5 pb-2"
              >
                {viewMode === 'deck' ? (
                  <div
                    onWheel={handleDeckWheel}
                    onTouchStart={handleDeckTouchStart}
                    onTouchEnd={handleDeckTouchEnd}
                    className="relative isolate z-10 shrink-0 lg:flex-1 lg:min-h-[240px] flex flex-col items-center justify-center select-none overflow-hidden py-0.5"
                  >
                    {/* Left & Right Card Step Buttons */}
                    {deckProjects.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setPinnedProjectId(null);
                            setActiveIndex((prev) =>
                              (prev - 1 + deckProjects.length) % deckProjects.length
                            );
                          }}
                          aria-label="이전 프로젝트 카드"
                          className="absolute left-1 sm:left-3 top-1/2 -translate-y-1/2 z-[160] w-9 h-9 sm:w-10 sm:h-10 rounded-full ds-btn-ghost flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                        >
                          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setPinnedProjectId(null);
                            setActiveIndex((prev) =>
                              (prev + 1) % deckProjects.length
                            );
                          }}
                          aria-label="다음 프로젝트 카드"
                          className="absolute right-1 sm:right-3 top-1/2 -translate-y-1/2 z-[160] w-9 h-9 sm:w-10 sm:h-10 rounded-full ds-btn-ghost flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                        >
                          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                        </button>
                      </>
                    )}

                    {/* 3D Floating Upright Project Dossier Cards */}
                    {visibleDeckCards.length > 0 ? (
                      <div
                        className="relative w-full flex items-center justify-center"
                        style={{
                          height: `${deckMetrics.stageH}px`,
                          perspective: '1250px',
                        }}
                      >
                        {visibleDeckCards.map(({ project, deckIdx, offset }) => {
                          const absOff = Math.abs(offset);
                          const isCenter = offset === 0;
                          const isHovered = hoveredProjectId === project.id;
                          const isPinned = pinnedProjectId === project.id;

                          const baseX =
                            offset * deckMetrics.stepX +
                            (offset > 0
                              ? deckMetrics.edgeOffset
                              : offset < 0
                                ? -deckMetrics.edgeOffset
                                : 0);
                          const baseY =
                            absOff === 0
                              ? -6
                              : absOff === 1
                                ? 6
                                : absOff === 2
                                  ? 18
                                  : 28;
                          const baseRotateY = offset * -14;
                          const baseRotateZ = offset * 2.2;
                          const baseScale =
                            absOff === 0
                              ? 1.04
                              : absOff === 1
                                ? 0.91
                                : absOff === 2
                                  ? 0.8
                                  : 0.7;
                          const baseOpacity =
                            absOff === 0
                              ? 1
                              : absOff === 1
                                ? 0.88
                                : absOff === 2
                                  ? 0.64
                                  : 0.36;

                          const vec =
                            SCATTER_VECTORS[
                              (deckIdx + shuffleSeed) % SCATTER_VECTORS.length
                            ];

                          let tx = baseX;
                          let ty = baseY - (isHovered ? 12 : 0);
                          let rotY = baseRotateY;
                          let rotZ = baseRotateZ;
                          let sc = baseScale * (isHovered ? 1.04 : 1);
                          let op = isHovered ? 1 : baseOpacity;

                          if (shufflePhase === 'scatter') {
                            tx = baseX + vec.x * deckMetrics.scatterScale;
                            ty = baseY + vec.y * deckMetrics.scatterScale;
                            rotY = baseRotateY + vec.rotY;
                            rotZ = baseRotateZ + vec.rotZ;
                            sc = baseScale * 0.84;
                            op = 0.14;
                          } else if (shufflePhase === 'reassemble') {
                            tx = baseX + vec.x * deckMetrics.scatterScale * 0.12;
                            ty = baseY + vec.y * deckMetrics.scatterScale * 0.12;
                            rotY = baseRotateY + vec.rotY * 0.15;
                            rotZ = baseRotateZ + vec.rotZ * 0.15;
                            sc = baseScale * 0.98;
                            op = Math.min(1, baseOpacity + 0.05);
                          }

                          const zIndex = isHovered
                            ? 145
                            : isCenter
                              ? 120
                              : 100 - absOff * 20;

                          const isFav = favoriteProjectSet.has(project.id);
                          const statusBadgeClass =
                            project.status === '완료'
                              ? 'ds-badge-success'
                              : project.status === '대기/보류'
                                ? 'ds-badge-warning'
                                : 'ds-accent-badge';

                          return (
                            <div
                              key={project.id}
                              role="button"
                              tabIndex={0}
                              onMouseEnter={() => setHoveredProjectId(project.id)}
                              onMouseLeave={() =>
                                setHoveredProjectId((curr) =>
                                  curr === project.id ? null : curr
                                )
                              }
                              onClick={() => {
                                setActiveIndex(deckIdx);
                                setPinnedProjectId(project.id);
                              }}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setActiveIndex(deckIdx);
                                  setPinnedProjectId(project.id);
                                }
                              }}
                              aria-label={`${project.name} 프로젝트 선택`}
                              className="absolute rounded-xl p-3.5 sm:p-4 text-left flex flex-col justify-between cursor-pointer focus:outline-none"
                              style={{
                                width: `${deckMetrics.cardW}px`,
                                height: `${deckMetrics.cardH}px`,
                                zIndex,
                                transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(
                                  1
                                )}px, ${(-absOff * 45).toFixed(0)}px) rotateY(${rotY.toFixed(
                                  1
                                )}deg) rotateZ(${rotZ.toFixed(1)}deg) scale(${sc.toFixed(
                                  3
                                )})`,
                                opacity: op,
                                transition:
                                  shufflePhase === 'scatter'
                                    ? 'transform 240ms cubic-bezier(0.4, 0, 1, 1), opacity 220ms ease-in'
                                    : 'transform 420ms cubic-bezier(0.22, 1, 0.36, 1), opacity 340ms ease-out, box-shadow 220ms ease',
                                background:
                                  isCenter || isHovered
                                    ? 'var(--ds-project-card-front)'
                                    : 'var(--ds-project-card-back)',
                                border:
                                  isCenter || isHovered || isPinned
                                    ? '1px solid var(--ds-project-card-front-border)'
                                    : '1px solid var(--ds-project-card-back-border)',
                                boxShadow:
                                  isCenter || isHovered
                                    ? `0 22px 44px -12px ${alpha(FOUNDATION_COLORS.navy[925], 0.58)}, 0 0 28px -8px var(--ds-accent-glow), inset 0 1px 0 var(--ds-card-inset-top)`
                                    : `0 14px 28px -12px ${alpha(FOUNDATION_COLORS.navy[925], 0.48)}, inset 0 1px 0 ${alpha(FOUNDATION_COLORS.white, 0.24)}`,
                              }}
                            >
                              {/* Top Dossier Kicker + Favorite Star Toggle */}
                              <div className="flex items-start justify-between gap-1.5">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[9px] font-semibold leading-none shrink-0 ${statusBadgeClass}`}
                                    >
                                      {project.status}
                                    </span>
                                    <span className="text-[9.5px] sm:text-[10px] font-medium text-ds-ink/70 truncate">
                                      {project.category}
                                    </span>
                                  </div>
                                  <div className="text-[9.5px] sm:text-[10px] font-mono tabular-nums text-ds-ink/60 mt-1">
                                    {project.code}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleFavoriteProject(project.id);
                                  }}
                                  aria-label={
                                    isFav ? '중요 해제' : '중요 표시'
                                  }
                                  title={isFav ? '중요 해제' : '중요 표시'}
                                  className="w-6 h-6 -mt-0.5 -mr-1 rounded-lg hover:bg-ds-ink/12 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                >
                                  <Star
                                    className={`w-3.5 h-3.5 transition-colors ${
                                      isFav
                                        ? 'text-status-warning fill-status-warning'
                                        : 'text-ds-ink/35 hover:text-status-warning'
                                    }`}
                                  />
                                </button>
                              </div>

                              {/* Center Project Title & Department */}
                              <div className="my-auto py-1.5">
                                <h3 className="font-display text-[12.5px] sm:text-[14px] font-semibold leading-snug text-ds-ink line-clamp-3">
                                  {project.name}
                                </h3>
                                <div className="mt-2 flex flex-col items-start gap-0.5 text-[10.5px] sm:text-[11px] text-ds-ink/80">
                                  <span className="truncate w-full">{project.department}</span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSelectPartner?.(project.partnerName, project);
                                    }}
                                    title={`${project.partnerName} 거래처로 이동하기`}
                                    className="group/partner inline-flex items-center gap-0.5 max-w-full text-left text-ds-ink/60 hover:text-ds-accent hover:font-semibold transition-colors cursor-pointer"
                                  >
                                    <span className="truncate group-hover/partner:underline underline-offset-2">
                                      {project.partnerName}
                                    </span>
                                    <ArrowUpRight className="w-2.5 h-2.5 shrink-0 opacity-60 group-hover/partner:opacity-100 group-hover/partner:translate-x-0.5 group-hover/partner:-translate-y-0.5 transition-all" />
                                  </button>
                                </div>
                              </div>

                              {/* Bottom Schedule & Progress Line */}
                              <div className="pt-2 border-t border-ds-border-subtle flex flex-col gap-1.5">
                                <div className="flex items-center justify-between text-[10px] text-ds-ink/70 tabular-nums">
                                  <span>
                                    {project.contractStartDate.slice(2)} ~{' '}
                                    {project.contractEndDate.slice(2)}
                                  </span>
                                  <span className="text-ds-ink font-semibold">
                                    {project.progress}%
                                  </span>
                                </div>
                                <div className="h-1 w-full rounded-full bg-ds-ink/18 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full transition-all duration-300 ${
                                      isCenter || isHovered
                                        ? 'bg-ds-accent'
                                        : 'bg-ds-ink/40'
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
                      <div className="flex flex-col items-center gap-3 text-center py-12 px-4">
                        <p className="text-sm text-ds-ink/65">
                          검색 조건에 해당하는 프로젝트가 없습니다.
                        </p>
                        <div className="flex items-center gap-2">
                          {hasActiveFilters && (
                            <button
                              type="button"
                              onClick={resetAllFilters}
                              className="px-3.5 py-1.5 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
                            >
                              필터 초기화
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={openAddProject}
                            className="px-3.5 py-1.5 rounded-xl ds-btn-accent text-xs font-semibold cursor-pointer"
                          >
                            신규 프로젝트 등록
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* ==================== CLEAN LIST TABLE VIEW ==================== */
                  <div className="ds-surface-card rounded-2xl shrink-0 h-[280px] sm:h-[320px] lg:h-auto lg:flex-1 lg:min-h-0 flex flex-col text-ds-ink overflow-hidden">
                    <div className="flex-1 min-h-0 overflow-x-auto mr-scroll flex flex-col">
                      <div className="min-w-[840px] flex-1 min-h-0 flex flex-col">
                        <div className="grid grid-cols-[32px_96px_1.6fr_96px_96px_1.05fr_68px_108px_64px] gap-3 px-4 sm:px-5 py-3 bg-ds-ink/[0.03] border-b border-ds-ink/10 text-[11px] font-medium text-ds-ink/52 shrink-0">
                          <span className="text-center" aria-label="중요">
                            ★
                          </span>
                          <span>코드</span>
                          <span>프로젝트명</span>
                          <span>구분</span>
                          <span>담당부서</span>
                          <span>거래처명</span>
                          <span>담당자</span>
                          <span>프로젝트 관리자</span>
                          <span className="text-right">진행여부</span>
                        </div>
                        <div className="mr-scroll flex-1 min-h-0 overflow-y-auto divide-y divide-ds-ink/8">
                          {listPageItems.length > 0 ? (
                            listPageItems.map((p) => {
                              const isSelected = inspectedProject?.id === p.id;
                              const isFav = favoriteProjectSet.has(p.id);
                              const admins = p.projectAdmins ?? [];
                              const adminNamesTitle = admins
                                .map((m) =>
                                  m.id === currentUserId ? `${m.name}(나)` : m.name
                                )
                                .join(', ');
                              return (
                                <div
                                  key={p.id}
                                  role="button"
                                  tabIndex={0}
                                  onMouseEnter={() => setHoveredProjectId(p.id)}
                                  onMouseLeave={() =>
                                    setHoveredProjectId((curr) =>
                                      curr === p.id ? null : curr
                                    )
                                  }
                                  onClick={() => setPinnedProjectId(p.id)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                      e.preventDefault();
                                      setPinnedProjectId(p.id);
                                    }
                                  }}
                                  className={`w-full grid grid-cols-[32px_96px_1.6fr_96px_96px_1.05fr_68px_108px_64px] gap-3 px-4 sm:px-5 py-2.5 text-left text-xs items-center transition-colors cursor-pointer ${
                                    isSelected
                                      ? 'bg-ds-ink/[0.08]'
                                      : 'hover:bg-ds-ink/[0.04]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleFavoriteProject(p.id);
                                    }}
                                    aria-label={
                                      isFav
                                        ? `${p.name} 중요 해제`
                                        : `${p.name} 중요 표시`
                                    }
                                    title={isFav ? '중요 해제' : '중요 표시'}
                                    className="w-7 h-7 rounded-lg hover:bg-ds-ink/12 flex items-center justify-center transition-colors cursor-pointer mx-auto"
                                  >
                                    <Star
                                      className={`w-3.5 h-3.5 transition-colors ${
                                        isFav
                                          ? 'text-status-warning fill-status-warning'
                                          : 'text-ds-ink/35 hover:text-status-warning'
                                      }`}
                                    />
                                  </button>
                                  <span className="font-mono text-[11px] text-ds-ink/60 tabular-nums truncate">
                                    {p.code}
                                  </span>
                                  <span className="font-medium text-ds-ink truncate">
                                    {p.name}
                                  </span>
                                  <span className="text-ds-ink/72 truncate">
                                    {p.category}
                                  </span>
                                  <span className="text-ds-ink/72 truncate">
                                    {p.department}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onSelectPartner?.(p.partnerName, p);
                                    }}
                                    title={`${p.partnerName} 거래처로 이동하기`}
                                    className="group/partner inline-flex items-center gap-1 min-w-0 max-w-full text-left text-ds-ink/70 hover:text-ds-accent hover:font-semibold transition-colors cursor-pointer"
                                  >
                                    <span className="truncate group-hover/partner:underline underline-offset-2">
                                      {p.partnerName}
                                    </span>
                                    <ArrowUpRight className="w-3 h-3 shrink-0 text-ds-ink/35 group-hover/partner:text-ds-accent group-hover/partner:translate-x-0.5 group-hover/partner:-translate-y-0.5 transition-all" />
                                  </button>
                                  <span className="text-ds-ink/72 truncate">
                                    {p.manager}
                                  </span>
                                  <div
                                    title={
                                      adminNamesTitle
                                        ? `프로젝트 관리자: ${adminNamesTitle}`
                                        : '지정된 프로젝트 관리자 없음'
                                    }
                                    className="flex items-center -space-x-1.5"
                                  >
                                    {admins.slice(0, 4).map((adm) => {
                                      const isMe = adm.id === currentUserId;
                                      return (
                                        <img
                                          key={adm.id}
                                          src={adm.avatarUrl}
                                          alt={adm.name}
                                          className={`w-6 h-6 rounded-full object-cover bg-ds-surface-deep shrink-0 ${
                                            isMe
                                              ? 'ring-2 ring-ds-accent z-10'
                                              : 'ring-1 ring-ds-base'
                                          }`}
                                        />
                                      );
                                    })}
                                    {admins.length > 4 && (
                                      <span className="w-6 h-6 rounded-full bg-ds-ink/12 border border-ds-ink/20 text-[9.5px] font-semibold text-ds-ink/80 flex items-center justify-center shrink-0">
                                        +{admins.length - 4}
                                      </span>
                                    )}
                                  </div>
                                  <span
                                    className={`text-right text-[11.5px] font-medium ${
                                      p.status === '진행'
                                        ? 'ds-accent-text'
                                        : p.status === '완료'
                                          ? 'text-ds-ink/85'
                                          : 'text-ds-ink/45'
                                    }`}
                                  >
                                    {p.status}
                                  </span>
                                </div>
                              );
                            })
                          ) : (
                            <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
                              <p className="text-sm text-ds-ink/60">
                                검색 조건에 해당하는 프로젝트가 없습니다.
                              </p>
                              {hasActiveFilters && (
                                <button
                                  type="button"
                                  onClick={resetAllFilters}
                                  className="px-3.5 py-1.5 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
                                >
                                  필터 초기화
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* ==================== FULL 17-FIELD PROJECT DOSSIER INSPECTOR ==================== */}
                {inspectedProject && (
                  <div
                    className="ds-surface-card ds-surface-static rounded-2xl px-4 sm:px-5 pb-3.5 pt-0 text-ds-ink shrink-0 overflow-hidden"
                    style={{
                      background:
                        'color-mix(in srgb, var(--ds-bg-base) 90%, var(--ds-surface-elevated) 10%)',
                      borderColor: 'var(--ds-border-default)',
                    }}
                  >
                    {/* Header Strip */}
                    <div className="flex flex-wrap items-center justify-between gap-2 -mx-4 sm:-mx-5 px-4 sm:px-5 py-2.5 mb-3 bg-ds-ink/[0.04] border-b border-ds-border-subtle">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            onToggleFavoriteProject(inspectedProject.id)
                          }
                          aria-pressed={favoriteProjectSet.has(
                            inspectedProject.id
                          )}
                          title={
                            favoriteProjectSet.has(inspectedProject.id)
                              ? '중요 표시 해제'
                              : '중요 프로젝트로 표시'
                          }
                          className={`px-2 py-0.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer border shrink-0 ${
                            favoriteProjectSet.has(inspectedProject.id)
                              ? 'bg-status-warning/20 border-status-warning/55 text-ds-ink'
                              : 'bg-ds-ink/[0.06] hover:bg-ds-ink/14 border-ds-border text-ds-ink/80 hover:text-ds-ink'
                          }`}
                        >
                          <Star
                            className={`w-3 h-3 shrink-0 ${
                              favoriteProjectSet.has(inspectedProject.id)
                                ? 'text-status-warning fill-status-warning'
                                : 'text-ds-ink/60'
                            }`}
                          />
                          <span>중요</span>
                        </button>
                        <h2 className="font-display text-sm sm:text-[15px] font-semibold text-ds-ink leading-snug">
                          {inspectedProject.name}
                        </h2>
                        <span className="px-2 py-0.5 rounded-md bg-ds-ink/[0.07] border border-ds-border font-mono text-[10.5px] text-ds-ink/80 tabular-nums shrink-0">
                          {inspectedProject.code}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-ds-ink/75 shrink-0">
                        <span>{inspectedProject.category}</span>
                        <span aria-hidden="true" className="text-ds-ink/35">·</span>
                        <span>{inspectedProject.department}</span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold ${
                            inspectedProject.status === '완료'
                              ? 'ds-badge-success'
                              : inspectedProject.status === '대기/보류'
                                ? 'ds-badge-warning'
                                : 'ds-accent-badge'
                          }`}
                        >
                          {inspectedProject.status}
                        </span>
                        {canEditInspectedProject && (
                          <button
                            type="button"
                            onClick={() => openEditProject(inspectedProject)}
                            title="프로젝트 정보 수정"
                            className="ml-1 h-7 px-2.5 rounded-lg ds-btn-accent text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer shrink-0"
                          >
                            <Pencil className="w-3 h-3 shrink-0" />
                            <span>수정</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* 3-Column Complete 17-Field Grid */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-x-5 gap-y-2.5 md:gap-y-2 text-[11.5px]">
                      {/* Column 1: 기본 정보 */}
                      <div className="flex flex-col gap-1.5">
                        <div className="text-[11px] font-semibold text-ds-ink/85 tracking-wide mb-0.5">
                          기본 정보
                        </div>
                        <dl className="grid grid-cols-[96px_1fr] gap-y-1.5 gap-x-2">
                          <dt className="text-ds-ink/70">프로젝트코드</dt>
                          <dd className="font-mono text-ds-ink font-medium tabular-nums truncate">
                            {inspectedProject.code}
                          </dd>
                          <dt className="text-ds-ink/70">구분</dt>
                          <dd className="text-ds-ink font-medium truncate">
                            {inspectedProject.category}
                          </dd>
                          <dt className="text-ds-ink/70">담당부서</dt>
                          <dd className="text-ds-ink font-medium truncate">
                            {inspectedProject.department}
                          </dd>
                          <dt className="text-ds-ink/70">거래처명</dt>
                          <dd className="min-w-0">
                            <button
                              type="button"
                              onClick={() =>
                                onSelectPartner?.(
                                  inspectedProject.partnerName,
                                  inspectedProject
                                )
                              }
                              title={`${inspectedProject.partnerName} 거래처로 이동하기`}
                              className="group/partner inline-flex items-center gap-1 max-w-full text-left text-ds-ink font-medium hover:text-ds-accent transition-colors cursor-pointer"
                            >
                              <span className="truncate group-hover/partner:underline underline-offset-2">
                                {inspectedProject.partnerName}
                              </span>
                              <ArrowUpRight className="w-3 h-3 shrink-0 text-ds-ink/65 group-hover/partner:text-ds-accent group-hover/partner:translate-x-0.5 group-hover/partner:-translate-y-0.5 transition-all" />
                            </button>
                          </dd>
                          <dt className="text-ds-ink/70">담당자 (실무자)</dt>
                          <dd className="text-ds-ink font-medium truncate">
                            {inspectedProject.manager}
                          </dd>
                        </dl>
                      </div>

                      {/* Column 2: 상태 및 관리 속성 */}
                      <div className="flex flex-col gap-1.5 pt-2.5 border-t border-ds-border-subtle md:pt-0 md:border-t-0 md:border-l md:border-ds-border-subtle md:pl-5">
                        <div className="text-[11px] font-semibold text-ds-ink/85 tracking-wide mb-0.5">
                          상태 · 운영 속성
                        </div>
                        <dl className="grid grid-cols-[106px_1fr] gap-y-1.5 gap-x-2">
                          <dt className="text-ds-ink/70">진행여부</dt>
                          <dd className="text-ds-ink font-semibold">
                            {inspectedProject.status}
                          </dd>
                          <dt className="text-ds-ink/70">대표 프로젝트 여부</dt>
                          <dd className="text-ds-ink font-medium">
                            {inspectedProject.isRepresentative ? '대표' : '일반'}
                          </dd>
                          <dt className="text-ds-ink/70">관제 포함</dt>
                          <dd className="text-ds-ink font-medium">
                            {inspectedProject.monitoringIncluded ? '포함' : '미포함'}
                          </dd>
                          <dt className="text-ds-ink/70">공개 여부</dt>
                          <dd className="text-ds-ink font-medium">
                            {inspectedProject.isPublic ? '공개' : '비공개'}
                          </dd>
                          <dt className="text-ds-ink/70">비고</dt>
                          <dd className="text-ds-ink/90 truncate">
                            {inspectedProject.memo}
                          </dd>
                        </dl>
                      </div>

                      {/* Column 3: 계약 · 일정 & 등록 정보 */}
                      <div className="flex flex-col gap-1.5 pt-2.5 border-t border-ds-border-subtle md:pt-0 md:border-t-0 md:border-l md:border-ds-border-subtle md:pl-5">
                        <div className="text-[11px] font-semibold text-ds-ink/85 tracking-wide mb-0.5">
                          계약 · 일정 · 등록 정보
                        </div>
                        <dl className="grid grid-cols-[112px_1fr] gap-y-1.5 gap-x-2">
                          <dt className="text-ds-ink/70">계약일</dt>
                          <dd className="text-ds-ink font-medium tabular-nums">
                            {inspectedProject.contractDate}
                          </dd>
                          <dt className="text-ds-ink/70">계약시작 (착공일)</dt>
                          <dd className="text-ds-ink font-medium tabular-nums">
                            {inspectedProject.contractStartDate}
                          </dd>
                          <dt className="text-ds-ink/70">계약종료 (준공일)</dt>
                          <dd className="text-ds-ink font-medium tabular-nums">
                            {inspectedProject.contractEndDate}
                          </dd>
                          <dt className="text-ds-ink/70">유지보수 종료일</dt>
                          <dd className="text-ds-ink font-medium tabular-nums">
                            {inspectedProject.maintenanceEndDate}
                          </dd>
                          <dt className="text-ds-ink/70">등록자 / 등록일</dt>
                          <dd className="text-ds-ink font-medium tabular-nums truncate">
                            {inspectedProject.registrar} ·{' '}
                            {inspectedProject.registeredDate}
                          </dd>
                        </dl>
                      </div>
                    </div>

                    {/* Project Admin Profiles Row — always unobstructed */}
                    <div className="mt-3 pt-2.5 border-t border-ds-border-subtle flex flex-wrap items-center gap-2 text-[11.5px]">
                      <span className="text-ds-ink/75 font-semibold shrink-0">
                        프로젝트 관리자 ({(inspectedProject.projectAdmins ?? []).length}명)
                      </span>
                      <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                        {(inspectedProject.projectAdmins ?? []).map((adm) => {
                          const isMe = adm.id === currentUserId;
                          return (
                            <span
                              key={adm.id}
                              title={`${adm.name} · ${adm.department} ${adm.rank}`}
                              className={`inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full border text-[11px] transition-colors ${
                                isMe
                                  ? 'bg-ds-accent/18 border-ds-accent/50 text-ds-ink font-semibold'
                                  : 'bg-ds-ink/[0.07] border-ds-border text-ds-ink'
                              }`}
                            >
                              <img
                                src={adm.avatarUrl}
                                alt={adm.name}
                                className={`w-5 h-5 rounded-full object-cover bg-ds-surface-deep shrink-0 ${
                                  isMe ? 'ring-1 ring-ds-accent/70' : ''
                                }`}
                              />
                              <span>{adm.name}</span>
                              {isMe && (
                                <span className="text-[10px] font-bold ds-accent-text">
                                  나
                                </span>
                              )}
                              <span className="text-[10px] text-ds-ink/65">
                                {adm.rank}
                              </span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ==================== FULL-WIDTH ANCHORED BOTTOM FOOTER ==================== */}
          <footer className="px-3.5 sm:px-8 py-2.5 border-t border-ds-border-subtle flex items-center justify-between gap-2 sm:gap-4 shrink-0 pb-[max(0.625rem,env(safe-area-inset-bottom))]">
            {viewMode === 'deck' ? (
              <>
                <span className="text-[11px] sm:text-xs text-ds-ink/52 tabular-nums whitespace-nowrap">
                  {deckProjects.length === 0 ? (
                    '0건'
                  ) : (
                    <>
                      <span>총 {deckProjects.length.toLocaleString()}건</span>
                      <span className="hidden sm:inline"> · 휠 또는 슬라이더로 탐색</span>
                    </>
                  )}
                </span>

                {deckProjects.length > 0 && (
                  <div className="flex items-center gap-2.5 flex-1 max-w-[460px] justify-end">
                    <button
                      type="button"
                      disabled={safeActiveIndex <= 0}
                      onClick={() => {
                        setPinnedProjectId(null);
                        setActiveIndex((prev) => Math.max(0, prev - 20));
                      }}
                      className="px-2.5 py-1 rounded-full ds-btn-ghost disabled:opacity-30 text-[11px] tabular-nums cursor-pointer shrink-0"
                    >
                      -20
                    </button>

                    <div className="relative flex-1 max-w-[260px] h-5 flex items-center">
                      <div className="w-full h-1 rounded-full bg-ds-ink/18 overflow-hidden pointer-events-none">
                        <div
                          className="h-full rounded-full bg-ds-accent transition-all duration-100"
                          style={{
                            width: `${
                              deckProjects.length > 1
                                ? (safeActiveIndex / (deckProjects.length - 1)) * 100
                                : 100
                            }%`,
                          }}
                        />
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={Math.max(0, deckProjects.length - 1)}
                        value={safeActiveIndex}
                        onChange={(e) => {
                          setPinnedProjectId(null);
                          setActiveIndex(Number(e.target.value));
                        }}
                        aria-label="전체 프로젝트 카드 위치 탐색"
                        className="mr-slider absolute inset-0 w-full h-full cursor-pointer"
                      />
                    </div>

                    <button
                      type="button"
                      disabled={safeActiveIndex >= deckProjects.length - 1}
                      onClick={() => {
                        setPinnedProjectId(null);
                        setActiveIndex((prev) =>
                          Math.min(deckProjects.length - 1, prev + 20)
                        );
                      }}
                      className="px-2.5 py-1 rounded-full ds-btn-ghost disabled:opacity-30 text-[11px] tabular-nums cursor-pointer shrink-0"
                    >
                      +20
                    </button>

                    <span className="text-xs font-medium text-ds-ink/75 tabular-nums whitespace-nowrap min-w-[78px] text-right">
                      {(safeActiveIndex + 1).toLocaleString()} /{' '}
                      {deckProjects.length.toLocaleString()}
                    </span>
                  </div>
                )}
              </>
            ) : (
              <>
                <span className="text-[11px] sm:text-xs text-ds-ink/48 tabular-nums whitespace-nowrap">
                  <span className="sm:hidden">
                    {filteredProjects.length.toLocaleString()}건 · {safeListPage}/{totalListPages}p
                  </span>
                  <span className="hidden sm:inline">
                    총 {filteredProjects.length.toLocaleString()}건 중{' '}
                    {filteredProjects.length === 0
                      ? 0
                      : (safeListPage - 1) * LIST_PAGE_SIZE + 1}
                    –
                    {Math.min(safeListPage * LIST_PAGE_SIZE, filteredProjects.length)}
                    번째 표시
                  </span>
                </span>

                <div className="ds-segment-group max-w-full overflow-x-auto mr-scroll">
                  <button
                    type="button"
                    disabled={safeListPage <= 1}
                    onClick={() => setListPage((p) => Math.max(1, p - 1))}
                    aria-label="이전 페이지"
                    className="w-7 h-7 rounded-full hover:bg-ds-ink/12 disabled:opacity-35 flex items-center justify-center text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>

                  {listPageNumbers.map((item, idx) =>
                    item === '...' ? (
                      <span
                        key={`dots-${idx}`}
                        className="px-1 text-[11px] text-ds-ink/40 select-none"
                      >
                        ···
                      </span>
                    ) : (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setListPage(item)}
                        className={`min-w-[28px] h-7 px-2 ds-segment-item text-xs font-medium tabular-nums transition-all cursor-pointer shrink-0 ${
                          item === safeListPage
                            ? 'ds-btn-solid font-semibold shadow-sm'
                            : 'text-ds-ink/70 hover:text-ds-ink hover:bg-ds-ink/10'
                        }`}
                      >
                        {item}
                      </button>
                    )
                  )}

                  <button
                    type="button"
                    disabled={safeListPage >= totalListPages}
                    onClick={() =>
                      setListPage((p) => Math.min(totalListPages, p + 1))
                    }
                    aria-label="다음 페이지"
                    className="w-7 h-7 rounded-full hover:bg-ds-ink/12 disabled:opacity-35 flex items-center justify-center text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </>
            )}
          </footer>

          {/* ==================== INLINE PROJECT CREATE / EDIT MODAL (100% DESIGN SYSTEM) ==================== */}
          <AnimatePresence>
            {isProjectFormOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[200] ds-modal-scrim flex items-center justify-center p-4"
                onClick={closeProjectForm}
              >
                <motion.form
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={handleSubmitProjectForm}
                  className="ds-modal-shell border border-ds-border shadow-2xl w-full max-w-[540px] max-h-[86vh] overflow-y-auto mr-scroll rounded-2xl p-6 text-ds-ink flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-ds-ink/10">
                    <h2 className="font-display text-base font-bold text-ds-ink">
                      {editingProject ? '프로젝트 수정' : '신규 프로젝트 등록'}
                    </h2>
                    <button
                      type="button"
                      onClick={closeProjectForm}
                      aria-label={editingProject ? '수정 창 닫기' : '등록 창 닫기'}
                      className="w-7 h-7 rounded-lg hover:bg-ds-ink/10 flex items-center justify-center text-ds-ink/60 hover:text-ds-ink transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <label className="sm:col-span-2 flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">프로젝트명 *</span>
                      <input
                        type="text"
                        required
                        value={formName}
                        onChange={(e) => setFormName(e.target.value)}
                        placeholder="예: 한국폴리텍대학 HCI 기술지원의 건"
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">프로젝트코드</span>
                      <input
                        type="text"
                        value={formCode}
                        onChange={(e) => setFormCode(e.target.value)}
                        placeholder="예: S-24-S3038"
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink placeholder:text-ds-ink/40 focus:outline-none tabular-nums"
                      />
                    </label>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">구분</span>
                      <DSDropdown
                        ariaLabel="구분 선택"
                        value={formCategory}
                        onChange={(val) => setFormCategory(val as ProjectCategory)}
                        options={PROJECT_CATEGORIES.map((c) => ({
                          value: c,
                          label: c,
                        }))}
                        className="w-full h-[38px] px-3.5"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">담당부서</span>
                      <DSDropdown
                        ariaLabel="담당부서 선택"
                        value={formDepartment}
                        onChange={(val) =>
                          setFormDepartment(val as ProjectDepartment)
                        }
                        options={PROJECT_DEPARTMENTS.map((d) => ({
                          value: d,
                          label: d,
                        }))}
                        className="w-full h-[38px] px-3.5"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">진행여부</span>
                      <DSDropdown
                        ariaLabel="진행여부 선택"
                        value={formStatus}
                        onChange={(val) => setFormStatus(val as ProjectStatus)}
                        options={PROJECT_STATUSES.map((s) => ({
                          value: s,
                          label: s,
                        }))}
                        className="w-full h-[38px] px-3.5"
                      />
                    </div>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">거래처명</span>
                      <input
                        type="text"
                        value={formPartner}
                        onChange={(e) => setFormPartner(e.target.value)}
                        placeholder="예: 주식회사 엔큐컨설팅"
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">담당자 (실무자)</span>
                      <input
                        type="text"
                        value={formManager}
                        onChange={(e) => setFormManager(e.target.value)}
                        placeholder="예: 정성현"
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">계약일</span>
                      <input
                        type="date"
                        value={formContractDate}
                        onChange={(e) => setFormContractDate(e.target.value)}
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink focus:outline-none tabular-nums"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">계약시작 (착공일)</span>
                      <input
                        type="date"
                        value={formStartDate}
                        onChange={(e) => setFormStartDate(e.target.value)}
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink focus:outline-none tabular-nums"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">계약종료 (준공일)</span>
                      <input
                        type="date"
                        value={formEndDate}
                        onChange={(e) => setFormEndDate(e.target.value)}
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink focus:outline-none tabular-nums"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">유지보수 종료일</span>
                      <input
                        type="date"
                        value={formMaintEndDate}
                        onChange={(e) => setFormMaintEndDate(e.target.value)}
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink focus:outline-none tabular-nums"
                      />
                    </label>

                    <div className="sm:col-span-2 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-ds-ink/65 font-medium">
                        <span>진행률</span>
                        <span className="font-mono text-ds-ink font-semibold tabular-nums">
                          {formStatus === '완료' ? 100 : formProgress}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={5}
                        disabled={formStatus === '완료'}
                        value={formStatus === '완료' ? 100 : formProgress}
                        onChange={(e) => setFormProgress(Number(e.target.value))}
                        className="w-full accent-ds-accent cursor-pointer disabled:opacity-50"
                      />
                    </div>

                    <div className="sm:col-span-2 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-ds-ink/65 font-medium">
                        <span>프로젝트 관리자 (복수 선택)</span>
                        <span className="text-[11px] text-ds-ink/50 tabular-nums">
                          {formAdmins.length}명 선택됨
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 p-2 rounded-xl ds-surface-deep border border-ds-ink/10">
                        {PROJECT_ADMIN_CANDIDATES.map((member) => {
                          const selected = formAdmins.some(
                            (m) => m.id === member.id
                          );
                          const isMe = member.id === currentUserId;
                          return (
                            <button
                              key={member.id}
                              type="button"
                              onClick={() => toggleFormAdmin(member)}
                              aria-pressed={selected}
                              className={`inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-full text-[11px] border transition-all cursor-pointer ${
                                selected
                                  ? 'bg-ds-accent/18 border-ds-accent/60 text-ds-ink font-semibold'
                                  : 'bg-ds-ink/[0.04] hover:bg-ds-ink/[0.1] border-ds-ink/12 text-ds-ink/65 hover:text-ds-ink'
                              }`}
                            >
                              <img
                                src={member.avatarUrl}
                                alt={member.name}
                                className="w-4.5 h-4.5 rounded-full object-cover shrink-0"
                              />
                              <span>
                                {member.name}
                                {isMe ? ' (나)' : ''}
                              </span>
                              <span className="text-[10px] opacity-60">
                                {member.rank}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <label className="sm:col-span-2 flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">비고</span>
                      <input
                        type="text"
                        value={formMemo}
                        onChange={(e) => setFormMemo(e.target.value)}
                        placeholder="특이사항 또는 메모"
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                      />
                    </label>

                    <div className="sm:col-span-2 flex flex-wrap items-center gap-5 pt-1">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formRep}
                          onChange={(e) => setFormRep(e.target.checked)}
                          className="accent-ds-accent"
                        />
                        <span className="text-ds-ink/85">대표 프로젝트</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formMonitoring}
                          onChange={(e) => setFormMonitoring(e.target.checked)}
                          className="accent-ds-accent"
                        />
                        <span className="text-ds-ink/85">관제 포함</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={formPublic}
                          onChange={(e) => setFormPublic(e.target.checked)}
                          className="accent-ds-accent"
                        />
                        <span className="text-ds-ink/85">공개</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-ds-ink/10">
                    <button
                      type="button"
                      onClick={closeProjectForm}
                      className="px-4 py-2 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl ds-btn-accent text-xs font-semibold cursor-pointer"
                    >
                      {editingProject ? '수정 저장' : '등록 완료'}
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
