import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Folder,
  LayoutGrid,
  Link2,
  List,
  Plus,
  RotateCcw,
  Search,
  Star,
  X,
} from 'lucide-react';
import {
  PartnerCategory,
  PartnerItem,
  PartnerLogoMark,
  PartnerProject,
} from '../data/partners';
import { RoomColorTheme } from '../types/bedroom';
import {
  alpha,
  DOC_GRAPHIC_PALETTE,
  FOUNDATION_COLORS,
} from '../styles/designSystem';
import { DSDropdown } from './ui/DesignSystem';

interface PartnerGalleryModalProps {
  isOpen: boolean;
  onClose: () => void;
  partners: PartnerItem[];
  favoritePartnerIds: string[];
  onToggleFavoritePartner: (partnerId: string) => void;
  onAddPartner: (partner: PartnerItem) => void;
  onSelectLinkedProject?: (partner: PartnerItem, project: PartnerProject) => void;
  initialPartnerId?: string | null;
  theme: RoomColorTheme;
}

const ITEMS_PER_PAGE = 10;
const PARTNER_CATEGORIES: PartnerCategory[] = [
  '협력사',
  '고객사',
  '공급사',
  '발주처',
  '공공기관',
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

export const PartnerGalleryModal: React.FC<PartnerGalleryModalProps> = ({
  isOpen,
  onClose,
  partners,
  favoritePartnerIds,
  onToggleFavoritePartner,
  onAddPartner,
  onSelectLinkedProject,
  initialPartnerId = null,
  theme,
}) => {
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('전체');
  const [usedFilter, setUsedFilter] = useState<'전체' | '사용 중' | '미사용'>('전체');
  const [managedFilter, setManagedFilter] = useState<'전체' | '관리 중' | '미관리'>('전체');
  const [favoritesOnly, setFavoritesOnly] = useState<boolean>(false);
  const [viewMode, setViewMode] = useState<'gallery' | 'list'>('gallery');

  const [displayPage, setDisplayPage] = useState<number>(1);
  const [targetPage, setTargetPage] = useState<number>(1);
  const [flipSeq, setFlipSeq] = useState<number>(0);
  const [isFlipping, setIsFlipping] = useState<boolean>(false);
  const [isAligning, setIsAligning] = useState<boolean>(false);

  const [hoveredPartnerId, setHoveredPartnerId] = useState<string | null>(null);
  const [pinnedPartnerId, setPinnedPartnerId] = useState<string | null>(null);
  const [isTooltipHovered, setIsTooltipHovered] = useState<boolean>(false);

  // Registration form state
  const [isAddingPartner, setIsAddingPartner] = useState<boolean>(false);
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newCategory, setNewCategory] = useState<PartnerCategory>('협력사');
  const [newBizNumber, setNewBizNumber] = useState('');
  const [newCeo, setNewCeo] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newProjectNames, setNewProjectNames] = useState('');
  const [newIsUsed, setNewIsUsed] = useState(true);
  const [newIsManaged, setNewIsManaged] = useState(true);

  // Continuous conveyor-belt 3D orbital animation state
  const [orbitTick, setOrbitTick] = useState<{ angle: number; time: number }>({
    angle: 0,
    time: 0,
  });
  const orbitAngleRef = useRef<number>(0);
  const speedRef = useRef<number>(0.24);
  const isPausedRef = useRef<boolean>(false);
  const isAligningRef = useRef<boolean>(false);
  const flipTimersRef = useRef<number[]>([]);

  useEffect(() => {
    isPausedRef.current = Boolean(
      hoveredPartnerId ||
        pinnedPartnerId ||
        isTooltipHovered ||
        isFlipping ||
        isAddingPartner
    );
    if (pinnedPartnerId) {
      speedRef.current = 0;
    }
  }, [
    hoveredPartnerId,
    pinnedPartnerId,
    isTooltipHovered,
    isFlipping,
    isAddingPartner,
  ]);

  useEffect(() => {
    isAligningRef.current = isAligning;
  }, [isAligning]);

  // Real-time revolving conveyor belt (60fps rAF)
  useEffect(() => {
    if (!isOpen || viewMode !== 'gallery') return;
    let rafId = 0;
    let lastNow = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastNow) / 1000);
      lastNow = now;

      if (isAligningRef.current) {
        const twoPi = Math.PI * 2;
        const normalized = ((orbitAngleRef.current % twoPi) + twoPi) % twoPi;
        const nearestZero = normalized > Math.PI ? normalized - twoPi : normalized;
        orbitAngleRef.current -= nearestZero * Math.min(1, dt * 14);
        speedRef.current = 0;
      } else {
        const targetSpeed = isPausedRef.current ? 0 : 0.24;
        speedRef.current += (targetSpeed - speedRef.current) * Math.min(1, dt * 6);
        orbitAngleRef.current += speedRef.current * dt;
      }

      setOrbitTick({ angle: orbitAngleRef.current, time: now / 1000 });
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isOpen, viewMode]);

  // Escape key handling
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isAddingPartner) {
          setIsAddingPartner(false);
        } else if (pinnedPartnerId) {
          setPinnedPartnerId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, isAddingPartner, pinnedPartnerId, onClose]);

  // Track viewport width so the 3D orbital track & spheres scale cleanly on mobile and tablet
  const [viewportW, setViewportW] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280
  );

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Clear pending flip timers on unmount
  useEffect(() => {
    return () => {
      flipTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Metrics across all partners
  const summaryStats = useMemo(() => {
    const total = partners.length;
    const used = partners.filter((p) => p.isUsed).length;
    const unused = total - used;
    const managed = partners.filter((p) => p.isManaged).length;
    return { total, used, unused, managed };
  }, [partners]);

  const favoritePartnerSet = useMemo(
    () => new Set(favoritePartnerIds),
    [favoritePartnerIds]
  );

  const hasActiveFilters =
    query.trim().length > 0 ||
    categoryFilter !== '전체' ||
    usedFilter !== '전체' ||
    managedFilter !== '전체' ||
    favoritesOnly;

  const resetFilters = () => {
    setQuery('');
    setCategoryFilter('전체');
    setUsedFilter('전체');
    setManagedFilter('전체');
    setFavoritesOnly(false);
  };

  // Filtered list: preserve stable order (linked projects desc) so starring never jumps items away;
  // only filter to important partners when the "중요" filter toggle is active.
  const filteredPartners = useMemo(() => {
    const q = query.trim().toLowerCase();
    return partners
      .filter((p) => {
        if (favoritesOnly && !favoritePartnerSet.has(p.id)) {
          return false;
        }
        if (categoryFilter !== '전체' && p.category !== categoryFilter) {
          return false;
        }
        if (usedFilter === '사용 중' && !p.isUsed) return false;
        if (usedFilter === '미사용' && p.isUsed) return false;
        if (managedFilter === '관리 중' && !p.isManaged) return false;
        if (managedFilter === '미관리' && p.isManaged) return false;
        if (q) {
          return (
            p.companyName.toLowerCase().includes(q) ||
            p.shortName.toLowerCase().includes(q) ||
            p.bizNumber.toLowerCase().includes(q) ||
            p.ceo.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => b.linkedProjects.length - a.linkedProjects.length);
  }, [
    partners,
    query,
    categoryFilter,
    usedFilter,
    managedFilter,
    favoritesOnly,
    favoritePartnerSet,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredPartners.length / ITEMS_PER_PAGE)
  );

  const suppressNextFilterResetRef = useRef<boolean>(false);
  const appliedInitialFocusRef = useRef<string | null>(null);

  // When navigated directly from a Project's partner link, reset filters, jump to its page,
  // rotate that partner sphere right to front-center, and pin its detail card.
  useEffect(() => {
    if (!isOpen) {
      appliedInitialFocusRef.current = null;
      return;
    }
    if (!initialPartnerId || appliedInitialFocusRef.current === initialPartnerId) {
      return;
    }

    const sortedAll = [...partners].sort(
      (a, b) => b.linkedProjects.length - a.linkedProjects.length
    );
    const targetIdx = sortedAll.findIndex((p) => p.id === initialPartnerId);
    if (targetIdx === -1) return;

    appliedInitialFocusRef.current = initialPartnerId;
    flipTimersRef.current.forEach((id) => window.clearTimeout(id));
    flipTimersRef.current = [];

    const needsFilterReset =
      query !== '' ||
      categoryFilter !== '전체' ||
      usedFilter !== '전체' ||
      managedFilter !== '전체' ||
      favoritesOnly;

    if (needsFilterReset) {
      suppressNextFilterResetRef.current = true;
      setQuery('');
      setCategoryFilter('전체');
      setUsedFilter('전체');
      setManagedFilter('전체');
      setFavoritesOnly(false);
    }

    const targetPageNum = Math.floor(targetIdx / ITEMS_PER_PAGE) + 1;
    const localIdx = targetIdx % ITEMS_PER_PAGE;
    const pageStart = (targetPageNum - 1) * ITEMS_PER_PAGE;
    const pageCount = Math.max(
      1,
      Math.min(ITEMS_PER_PAGE, sortedAll.length - pageStart)
    );

    // Position the pinned sphere cleanly at front-center (theta = PI / 2)
    orbitAngleRef.current = -(localIdx / pageCount) * Math.PI * 2;
    speedRef.current = 0;
    setOrbitTick({ angle: orbitAngleRef.current, time: performance.now() / 1000 });

    setIsAligning(false);
    setIsFlipping(false);
    setDisplayPage(targetPageNum);
    setTargetPage(targetPageNum);
    setHoveredPartnerId(null);
    setIsTooltipHovered(false);
    setPinnedPartnerId(initialPartnerId);
  }, [
    isOpen,
    initialPartnerId,
    partners,
    query,
    categoryFilter,
    usedFilter,
    managedFilter,
    favoritesOnly,
  ]);

  // Reset to page 1 when filters change
  useEffect(() => {
    if (suppressNextFilterResetRef.current) {
      suppressNextFilterResetRef.current = false;
      return;
    }
    setDisplayPage(1);
    setTargetPage(1);
    setHoveredPartnerId(null);
    setPinnedPartnerId(null);
  }, [query, categoryFilter, usedFilter, managedFilter, favoritesOnly]);

  const safePage = Math.min(displayPage, totalPages);
  const pagePartners = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredPartners.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredPartners, safePage]);

  // Takoyaki-style re-align + flip page transition
  const triggerPageFlip = useCallback(
    (nextPageRaw: number) => {
      const clamped =
        nextPageRaw < 1
          ? totalPages
          : nextPageRaw > totalPages
            ? 1
            : nextPageRaw;
      if (clamped === displayPage && !isFlipping) return;

      flipTimersRef.current.forEach((id) => window.clearTimeout(id));
      flipTimersRef.current = [];

      setTargetPage(clamped);
      setHoveredPartnerId(null);
      setPinnedPartnerId(null);
      setIsTooltipHovered(false);

      if (viewMode === 'list') {
        setDisplayPage(clamped);
        return;
      }

      setIsAligning(true);

      const t1 = window.setTimeout(() => {
        setIsAligning(false);
        setIsFlipping(true);
        setFlipSeq((s) => s + 1);
      }, 110);

      const t2 = window.setTimeout(() => {
        setHoveredPartnerId(null);
        setPinnedPartnerId(null);
        setIsTooltipHovered(false);
        setDisplayPage(clamped);
      }, 360);

      const t3 = window.setTimeout(() => {
        setIsFlipping(false);
      }, 860);

      flipTimersRef.current.push(t1, t2, t3);
    },
    [displayPage, isFlipping, totalPages, viewMode]
  );

  // Single source of truth: pinned selection stays locked while moving mouse to the detail panel;
  // hovering previews only when nothing is pinned. Always resolved strictly from current pagePartners.
  const inspectedPartner = useMemo(() => {
    if (pinnedPartnerId) {
      const pinned = pagePartners.find((p) => p.id === pinnedPartnerId);
      if (pinned) return pinned;
    }
    if (hoveredPartnerId) {
      return pagePartners.find((p) => p.id === hoveredPartnerId) ?? null;
    }
    return null;
  }, [hoveredPartnerId, pinnedPartnerId, pagePartners]);

  // Mobile (< 768px) Bottom Sheet opens strictly on explicit tap (pinnedPartnerId)
  const pinnedPartner = useMemo(() => {
    if (!pinnedPartnerId) return null;
    return (
      pagePartners.find((p) => p.id === pinnedPartnerId) ??
      partners.find((p) => p.id === pinnedPartnerId) ??
      null
    );
  }, [pinnedPartnerId, pagePartners, partners]);

  const renderPartnerDetailBody = (
    partner: PartnerItem,
    isMobileSheet = false
  ) => (
    <div className="flex flex-col md:flex-row items-stretch gap-4 sm:gap-5">
      {/* Column 1: Partner Emblem & Quiet Status Summary */}
      <div className="w-full md:w-[224px] shrink-0 flex flex-col justify-between gap-3 md:pr-5 md:border-r md:border-ds-ink/10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-paper-bg shadow-sm flex items-center justify-center shrink-0 p-1.5">
            <PartnerLogoMark partner={partner} size="md" />
          </div>
          <div className="min-w-0">
            <h3 className="font-display text-sm font-semibold text-ds-ink leading-snug truncate">
              {partner.companyName}
            </h3>
            <p className="text-[11.5px] text-ds-ink/55 truncate mt-0.5">
              {partner.industry}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-ds-ink/8">
          <div className="flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 ${
                partner.isUsed
                  ? 'ds-accent-text font-semibold'
                  : 'text-ds-ink/45'
              }`}
            >
              {partner.isUsed && <Check className="w-3.5 h-3.5" />}
              {partner.isUsed ? '사용 중' : '미사용'}
            </span>
            <span aria-hidden="true" className="text-ds-ink/25">
              ·
            </span>
            <span
              className={`inline-flex items-center gap-1 ${
                partner.isManaged
                  ? 'text-ds-ink font-medium'
                  : 'text-ds-ink/45'
              }`}
            >
              {partner.isManaged ? '관리 중' : '미관리'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onToggleFavoritePartner(partner.id)}
            aria-pressed={favoritePartnerSet.has(partner.id)}
            title={
              favoritePartnerSet.has(partner.id)
                ? '중요 표시 해제'
                : '중요 거래처로 표시'
            }
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer border shrink-0 ${
              favoritePartnerSet.has(partner.id)
                ? 'bg-status-warning/18 border-status-warning/50 text-ds-ink'
                : 'bg-ds-ink/[0.06] hover:bg-ds-ink/14 border-ds-ink/14 text-ds-ink/70 hover:text-ds-ink'
            }`}
          >
            <Star
              className={`w-3 h-3 shrink-0 ${
                favoritePartnerSet.has(partner.id)
                  ? 'text-status-warning fill-status-warning'
                  : 'text-ds-ink/50'
              }`}
            />
            <span>중요</span>
          </button>
        </div>
      </div>

      {/* Column 2: All 8 Required Metadata Fields */}
      <div className="flex-1 min-w-0 grid grid-cols-[96px_1fr] sm:grid-cols-[106px_1fr] gap-y-2 sm:gap-y-1.5 gap-x-3 text-xs content-center">
        <span className="text-ds-ink/48">회사명</span>
        <span className="font-medium text-ds-ink truncate">
          {partner.companyName}
        </span>

        <span className="text-ds-ink/48">구분</span>
        <span className="text-ds-ink/90">{partner.category}</span>

        <span className="text-ds-ink/48">사업자 등록번호</span>
        <span className="text-ds-ink/90 tabular-nums font-mono text-[11.5px]">
          {partner.bizNumber}
        </span>

        <span className="text-ds-ink/48">대표자</span>
        <span className="text-ds-ink/90">{partner.ceo}</span>

        <span className="text-ds-ink/48">비고</span>
        <span
          className={
            isMobileSheet
              ? 'text-ds-ink/78 break-words'
              : 'text-ds-ink/78 truncate'
          }
        >
          {partner.note}
        </span>

        <span className="text-ds-ink/48">연결 프로젝트</span>
        <span className="text-ds-ink/90 tabular-nums">
          {partner.linkedProjects.length > 0
            ? `${partner.linkedProjects.length}건`
            : '없음'}
        </span>

        <span className="text-ds-ink/48">사용 유무</span>
        <span
          className={
            partner.isUsed ? 'text-ds-ink font-medium' : 'text-ds-ink/45'
          }
        >
          {partner.isUsed ? '사용 중' : '미사용'}
        </span>

        <span className="text-ds-ink/48">관리 유무</span>
        <span
          className={
            partner.isManaged ? 'text-ds-ink font-medium' : 'text-ds-ink/45'
          }
        >
          {partner.isManaged ? '관리 중' : '미관리'}
        </span>
      </div>

      {/* Column 3: Simultaneous Side-by-Side Linked Projects List */}
      {partner.linkedProjects.length > 0 && (
        <div
          className={`w-full md:w-[300px] shrink-0 flex flex-col gap-2 md:pl-5 md:border-l md:border-ds-ink/10 ${
            isMobileSheet ? 'pt-3 border-t border-ds-ink/10' : ''
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-ds-ink/88">
            <span className="inline-flex items-center gap-1.5">
              <Link2 className="w-3.5 h-3.5 ds-accent-icon" />
              연결 프로젝트 ({partner.linkedProjects.length})
            </span>
          </div>
          <div
            className={`flex flex-col divide-y divide-ds-ink/8 ${
              isMobileSheet
                ? ''
                : 'max-h-[144px] overflow-y-auto overflow-x-hidden mr-scroll pr-1'
            }`}
          >
            {partner.linkedProjects.map((proj) => (
              <button
                key={proj.id}
                type="button"
                onClick={() => onSelectLinkedProject?.(partner, proj)}
                title={`${proj.name} 프로젝트로 이동하기`}
                className="group/proj w-full py-2.5 md:py-2 px-2 rounded-lg hover:bg-ds-ink/[0.08] flex items-center justify-between gap-2 text-xs text-left transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5 min-w-0 text-ds-ink/88 group-hover/proj:text-ds-ink transition-colors">
                  <Folder className="w-3.5 h-3.5 text-ds-ink/45 group-hover/proj:text-ds-accent shrink-0 transition-colors" />
                  <span className="truncate">{proj.name}</span>
                </span>
                <span className="text-[11px] font-medium text-ds-ink/55 shrink-0 whitespace-nowrap group-hover/proj:hidden">
                  {proj.status}
                </span>
                <span className="hidden group-hover/proj:inline-flex items-center gap-0.5 text-[11px] font-semibold ds-accent-text shrink-0 whitespace-nowrap">
                  프로젝트 이동하기
                  <ChevronRight className="w-3 h-3" />
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  // Register new partner live
  const handleSubmitNewPartner = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedName = newCompanyName.trim();
    if (!cleanedName) return;

    const shortName =
      cleanedName
        .replace(/^주식회사\s*|\(주\)\s*|\s*주식회사$/g, '')
        .trim()
        .slice(0, 8) || cleanedName.slice(0, 6);

    const parsedProjects: PartnerProject[] = newProjectNames
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name, idx) => ({
        id: `pj-new-${Date.now()}-${idx}`,
        name,
        status: '진행 중',
      }));

    const created: PartnerItem = {
      id: `partner-custom-${Date.now()}`,
      shortName,
      companyName: cleanedName,
      industry: '신규 등록 거래처',
      category: newCategory,
      bizNumber: newBizNumber.trim() || '120-88-04192',
      ceo: newCeo.trim() || '홍길동',
      note: newNote.trim() || '신규 등록된 파트너사',
      linkedProjects: parsedProjects,
      isUsed: newIsUsed,
      isManaged: newIsManaged,
      logoKey: `gen-${partners.length % 6}`,
      brandColor: theme.wallPrimary,
      secondaryColor: theme.accentSlider,
    };

    onAddPartner(created);
    setNewCompanyName('');
    setNewBizNumber('');
    setNewCeo('');
    setNewNote('');
    setNewProjectNames('');
    setIsAddingPartner(false);
    resetFilters();
    setDisplayPage(1);
    setTargetPage(1);
    setPinnedPartnerId(created.id);
    setFlipSeq((s) => s + 1);
  };

  // Responsive 3D orbital geometry balanced for full-screen workspace proportions
  const orbitMetrics = useMemo(() => {
    if (viewportW < 640) {
      const containerW = Math.max(280, viewportW - 40);
      const rx = Math.max(96, Math.round(containerW / 2 - 44));
      return {
        isCompact: true,
        rx,
        ry: 38,
        centerY: 72,
        stageHeight: 184,
        sphereScaleMult: 0.56,
        ringW: Math.min(containerW - 8, rx * 2 + 36),
        ringH: 94,
        innerRingW: Math.max(132, rx * 2 - 14),
        innerRingH: 70,
      };
    }
    if (viewportW < 960) {
      const containerW = Math.max(520, viewportW - 80);
      const rx = Math.max(176, Math.min(280, Math.round(containerW / 2 - 56)));
      return {
        isCompact: false,
        rx,
        ry: 50,
        centerY: 94,
        stageHeight: 238,
        sphereScaleMult: 0.78,
        ringW: Math.min(containerW - 12, rx * 2 + 52),
        ringH: 124,
        innerRingW: Math.max(220, rx * 2 - 20),
        innerRingH: 96,
      };
    }
    const containerW = Math.min(1200, viewportW - 80);
    const rx = Math.min(365, Math.round(containerW / 2 - 76));
    return {
      isCompact: false,
      rx,
      ry: 64,
      centerY: 112,
      stageHeight: 286,
      sphereScaleMult: 0.96,
      ringW: Math.min(containerW - 16, rx * 2 + 70),
      ringH: 164,
      innerRingW: Math.max(360, rx * 2 - 50),
      innerRingH: 126,
    };
  }, [viewportW]);

  // Compute 3D orbital projection in stable index order
  const orbitalNodes = useMemo(() => {
    const count = pagePartners.length;
    if (count === 0) return [];
    const { rx, ry, centerY, sphereScaleMult } = orbitMetrics;

    return pagePartners.map((partner, idx) => {
      const theta = Math.PI / 2 + (idx / count) * Math.PI * 2 + orbitTick.angle;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const depth = (sinT + 1) / 2;
      const x = cosT * rx;
      const bob =
        Math.sin(orbitTick.time * 1.9 + idx * 0.95) *
        (sphereScaleMult < 0.75 ? 3 : 4);
      const y = centerY + sinT * ry + bob;
      const scale = (0.56 + depth * 0.52) * sphereScaleMult;
      const opacity = 0.48 + depth * 0.52;
      const blurPx = depth < 0.32 ? (0.32 - depth) * 4.2 : 0;
      const zIndex = Math.round(depth * 100);

      return {
        partner,
        idx,
        x,
        y,
        depth,
        scale,
        opacity,
        blurPx,
        zIndex,
      };
    });
  }, [pagePartners, orbitTick, orbitMetrics]);

  const pageNumbers = useMemo(
    () => buildPageNumbers(targetPage, totalPages),
    [targetPage, totalPages]
  );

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
          {/* ==================== FULL-WIDTH TOP BAR (MATCHES DOC AUTOGEN) ==================== */}
          <header className="px-3.5 sm:px-10 py-3 sm:py-4 border-b border-ds-ink/10 flex flex-wrap items-center justify-between gap-2.5 sm:gap-4 shrink-0">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="bg-ds-ink/[0.06] border border-ds-ink/14 p-1 rounded-xl flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('gallery')}
                  className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                    viewMode === 'gallery'
                      ? 'ds-btn-solid shadow-sm'
                      : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                  <span>갤러리</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                    viewMode === 'list'
                      ? 'ds-btn-solid shadow-sm'
                      : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
                  }`}
                >
                  <List className="w-3.5 h-3.5 shrink-0" />
                  <span>리스트</span>
                </button>
              </div>

              <div className="hidden md:flex items-center gap-2 text-xs text-ds-ink/50 tabular-nums whitespace-nowrap truncate">
                <span className="text-ds-ink/85 font-medium">거래처 {summaryStats.total}개</span>
                <span aria-hidden="true" className="text-ds-ink/25">·</span>
                <span>사용 중 {summaryStats.used}개</span>
                <span aria-hidden="true" className="text-ds-ink/25">·</span>
                <span>미사용 {summaryStats.unused}개</span>
                <span aria-hidden="true" className="text-ds-ink/25">·</span>
                <span>관리 {summaryStats.managed}개</span>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 ml-auto">
              <button
                type="button"
                onClick={() => setIsAddingPartner(true)}
                className="h-8 px-3.5 rounded-xl ds-btn-accent active:scale-[0.98] text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>거래처 등록</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="거래처 관리 닫기"
                className="h-8 px-3 rounded-xl bg-ds-ink/[0.07] hover:bg-ds-ink/[0.15] border border-ds-ink/14 text-xs font-medium text-ds-ink/85 hover:text-ds-ink flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span>닫기</span>
              </button>
            </div>
          </header>

          {/* ==================== MAIN FULL-SCREEN WORKSPACE BODY ==================== */}
          <div className="relative flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Subtle Arched Luminous Horizon Glow (Matches DocAutoGen Hub) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[min(92%,880px)] h-[220px] rounded-full opacity-45 ds-horizon-glow"
            />

            <div className="relative z-10 w-full max-w-[1200px] mx-auto px-5 sm:px-10 pt-5 sm:pt-7 pb-3 flex-1 min-h-0 flex flex-col gap-4 sm:gap-5">
              {/* ==================== HERO SEARCH & CLEAN FILTER STRIP ==================== */}
              <div className="flex flex-col items-center gap-3 sm:gap-3.5 shrink-0">
                <div className="flex flex-col items-center gap-1 text-center">
                  <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-ds-ink">
                    거래처 관리
                  </h1>
                  <p className="md:hidden text-[11px] text-ds-ink/50 tabular-nums">
                    전체 {summaryStats.total}개 · 사용 중 {summaryStats.used}개 · 관리 {summaryStats.managed}개
                  </p>
                </div>

                {/* Centered Pill Search Bar (Matches D-Seeker Hub) */}
                <div className="w-full max-w-[680px] flex items-center gap-2 p-1.5 pl-4 sm:pl-5 rounded-full ds-search-bar">
                  <Search className="w-4 h-4 ds-accent-icon opacity-80 shrink-0" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="거래처명, 사업자 등록번호, 대표자로 검색하세요"
                    aria-label="거래처 검색"
                    className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-ds-ink placeholder:text-ds-ink/45 focus:outline-none py-1.5"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label="검색어 지우기"
                      className="p-1.5 text-ds-ink/45 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Clean Unified Design System Filter Dropdown Strip */}
                <div className="w-full flex flex-wrap items-center justify-center gap-2">
                  <DSDropdown
                    pill
                    size="sm"
                    ariaLabel="구분 필터"
                    value={categoryFilter}
                    onChange={setCategoryFilter}
                    options={[
                      { value: '전체', label: '구분 · 전체' },
                      ...PARTNER_CATEGORIES.map((cat) => ({
                        value: cat,
                        label: `구분 · ${cat}`,
                      })),
                    ]}
                    className="min-w-[116px]"
                  />

                  <DSDropdown
                    pill
                    size="sm"
                    ariaLabel="사용 유무 필터"
                    value={usedFilter}
                    onChange={setUsedFilter}
                    options={[
                      { value: '전체', label: '사용 · 전체' },
                      { value: '사용 중', label: '사용 중' },
                      { value: '미사용', label: '미사용' },
                    ]}
                    className="min-w-[110px]"
                  />

                  <DSDropdown
                    pill
                    size="sm"
                    ariaLabel="관리 유무 필터"
                    value={managedFilter}
                    onChange={setManagedFilter}
                    options={[
                      { value: '전체', label: '관리 · 전체' },
                      { value: '관리 중', label: '관리 중' },
                      { value: '미관리', label: '미관리' },
                    ]}
                    className="min-w-[110px]"
                  />

                  <button
                    type="button"
                    onClick={() => setFavoritesOnly((prev) => !prev)}
                    aria-pressed={favoritesOnly}
                    title="중요 거래처만 보기"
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
                      {favoritePartnerIds.length}
                    </span>
                  </button>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="h-8 px-3 rounded-full ds-btn-ghost text-[11.5px] font-medium flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>초기화</span>
                    </button>
                  )}
                </div>
              </div>

              {/* ==================== MAIN CONTENT: 3D ORBITAL GALLERY OR LIST TABLE ==================== */}
              {viewMode === 'gallery' ? (
                <div
                  data-scroll-area
                  className="flex-1 min-h-0 flex flex-col justify-start lg:justify-between gap-3 overflow-y-auto mr-scroll pr-0.5"
                >
                  {/* 3D Revolving Conveyor Orbital Stage */}
                  <div
                    className="relative isolate z-10 w-full flex items-center justify-center shrink-0 select-none overflow-hidden"
                    style={{ height: `${orbitMetrics.stageHeight}px` }}
                  >
                    {/* Architectural Orbital Track Ring */}
                    <div
                      aria-hidden="true"
                      className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
                      style={{
                        top: `${orbitMetrics.centerY + 6}px`,
                        width: `${orbitMetrics.ringW}px`,
                        height: `${orbitMetrics.ringH}px`,
                        border: `1px solid ${alpha(FOUNDATION_COLORS.white, 0.22)}`,
                        boxShadow: `0 0 36px -10px ${alpha(FOUNDATION_COLORS.white, 0.16)}, inset 0 0 24px -10px ${alpha(FOUNDATION_COLORS.white, 0.1)}`,
                        background: `radial-gradient(ellipse 68% 60% at 50% 54%, ${alpha(FOUNDATION_COLORS.white, 0.05)} 0%, transparent 72%)`,
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full pointer-events-none"
                      style={{
                        top: `${orbitMetrics.centerY + 12}px`,
                        width: `${orbitMetrics.innerRingW}px`,
                        height: `${orbitMetrics.innerRingH}px`,
                        border: `1px solid ${alpha(FOUNDATION_COLORS.white, 0.08)}`,
                      }}
                    />

                    {/* Left Arrow -> Re-align & Takoyaki Flip Prev Page */}
                    {totalPages > 1 && (
                      <button
                        type="button"
                        onClick={() => triggerPageFlip(targetPage - 1)}
                        aria-label="이전 거래처 묶음"
                        style={{ top: `${orbitMetrics.centerY + 4}px` }}
                        className="absolute left-1 sm:left-3 -translate-y-1/2 z-[160] w-9 h-9 sm:w-10 sm:h-10 rounded-full ds-btn-ghost flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    )}

                    {/* Right Arrow -> Re-align & Takoyaki Flip Next Page */}
                    {totalPages > 1 && (
                      <button
                        type="button"
                        onClick={() => triggerPageFlip(targetPage + 1)}
                        aria-label="다음 거래처 묶음"
                        style={{ top: `${orbitMetrics.centerY + 4}px` }}
                        className="absolute right-1 sm:right-3 -translate-y-1/2 z-[160] w-9 h-9 sm:w-10 sm:h-10 rounded-full ds-btn-ghost flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
                      </button>
                    )}

                    {/* 3D Floating Glossy Partner Logo Spheres */}
                    {orbitalNodes.length > 0 ? (
                      <div
                        className="relative w-full h-full"
                        onClick={(e) => {
                          if (e.target === e.currentTarget && pinnedPartnerId) {
                            setPinnedPartnerId(null);
                          }
                        }}
                      >
                        {orbitalNodes.map(
                          ({
                            partner,
                            idx,
                            x,
                            y,
                            scale,
                            opacity,
                            blurPx,
                            zIndex,
                          }) => {
                            const isActive = inspectedPartner?.id === partner.id;

                            return (
                              <div
                                key={`orbit-slot-${idx}`}
                                style={{
                                  position: 'absolute',
                                  left: '50%',
                                  top: '0px',
                                  zIndex: isActive ? 150 : zIndex,
                                  transformOrigin: '58px 58px',
                                  transform: `translate3d(${(x - 58).toFixed(1)}px, ${(y - 58).toFixed(1)}px, 0) scale(${(
                                    scale * (isActive ? 1.14 : 1)
                                  ).toFixed(3)})`,
                                  opacity: isActive ? 1 : opacity,
                                  filter:
                                    !isActive && blurPx > 0.1
                                      ? `blur(${blurPx.toFixed(1)}px)`
                                      : undefined,
                                  transition:
                                    'filter 180ms ease, opacity 180ms ease',
                                  willChange: 'transform',
                                }}
                                onMouseEnter={() => {
                                  if (isFlipping || isAligning) return;
                                  setHoveredPartnerId(partner.id);
                                }}
                                onMouseLeave={() =>
                                  setHoveredPartnerId((curr) =>
                                    curr === partner.id ? null : curr
                                  )
                                }
                              >
                                <div
                                  key={
                                    isFlipping
                                      ? `flip-${flipSeq}-${idx}`
                                      : `idle-${idx}`
                                  }
                                  className={
                                    isFlipping ? 'partner-takoyaki-flip' : ''
                                  }
                                  style={{
                                    animationDelay: isFlipping
                                      ? `${idx * 24}ms`
                                      : undefined,
                                  }}
                                >
                                  <button
                                    type="button"
                                    onClick={() => {
                                      if (isFlipping || isAligning) return;
                                      setPinnedPartnerId((curr) =>
                                        curr === partner.id ? null : partner.id
                                      );
                                    }}
                                    className="relative flex flex-col items-center group cursor-pointer focus:outline-none"
                                    aria-label={`${partner.companyName} 상세 보기`}
                                  >
                                    {/* Glossy 3D Porcelain White Sphere */}
                                    <div
                                      className="relative w-[116px] h-[116px] rounded-full flex items-center justify-center transition-shadow duration-200"
                                      style={{
                                        background: `radial-gradient(circle at 32% 24%, ${DOC_GRAPHIC_PALETTE.porcelainSphere.stop0} 0%, ${DOC_GRAPHIC_PALETTE.porcelainSphere.stop46} 44%, ${DOC_GRAPHIC_PALETTE.porcelainSphere.stop80} 78%, ${DOC_GRAPHIC_PALETTE.porcelainSphere.stop100} 100%)`,
                                        boxShadow: isActive
                                          ? `0 0 0 2.5px ${alpha(FOUNDATION_COLORS.white, 0.95)}, 0 0 34px 2px ${alpha(FOUNDATION_COLORS.white, 0.42)}, 0 20px 30px -10px ${alpha(FOUNDATION_COLORS.black, 0.75)}, inset 0 -10px 18px ${alpha(FOUNDATION_COLORS.slate[900], 0.22)}, inset 0 6px 14px ${alpha(FOUNDATION_COLORS.white, 0.95)}`
                                          : `0 18px 26px -10px ${alpha(FOUNDATION_COLORS.black, 0.68)}, inset 0 -10px 16px ${alpha(FOUNDATION_COLORS.slate[900], 0.22)}, inset 0 6px 14px ${alpha(FOUNDATION_COLORS.white, 0.92)}`,
                                      }}
                                    >
                                      <span
                                        aria-hidden="true"
                                        className="absolute top-2.5 left-4 w-12 h-6 rounded-full pointer-events-none"
                                        style={{
                                          background: `linear-gradient(180deg, ${alpha(FOUNDATION_COLORS.white, 0.85)} 0%, ${alpha(FOUNDATION_COLORS.white, 0)} 100%)`,
                                          transform: 'rotate(-20deg)',
                                        }}
                                      />

                                      <div className="relative z-10 flex items-center justify-center w-[84px] h-[64px]">
                                        <PartnerLogoMark
                                          partner={partner}
                                          size="lg"
                                        />
                                      </div>
                                    </div>

                                    {/* Company Short Name Plate */}
                                    <span
                                      className={`mt-1.5 px-3 py-0.5 rounded-full text-[11px] font-semibold tracking-tight whitespace-nowrap transition-all duration-200 border inline-flex items-center gap-1 ${
                                        isActive
                                          ? 'ds-btn-solid border-ds-ink shadow-lg scale-105'
                                          : 'bg-ds-base/75 border-ds-ink/18 text-ds-ink/85 group-hover:text-ds-ink group-hover:border-ds-ink/40'
                                      }`}
                                    >
                                      {favoritePartnerSet.has(partner.id) && (
                                        <Star className="w-2.5 h-2.5 text-status-warning fill-status-warning shrink-0" />
                                      )}
                                      <span>{partner.shortName}</span>
                                    </span>
                                  </button>
                                </div>
                              </div>
                            );
                          }
                        )}
                      </div>
                    ) : (
                      <div className="flex flex-col items-center gap-3 text-center px-4">
                        <p className="text-sm text-ds-ink/65">
                          검색 조건에 해당하는 거래처가 없습니다.
                        </p>
                        <div className="flex items-center gap-2">
                          {hasActiveFilters && (
                            <button
                              type="button"
                              onClick={resetFilters}
                              className="px-3.5 py-1.5 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
                            >
                              필터 초기화
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setIsAddingPartner(true)}
                            className="px-3.5 py-1.5 rounded-xl ds-btn-accent text-xs font-semibold cursor-pointer"
                          >
                            신규 거래처 등록
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* ==================== INSPECTED PARTNER DETAIL + SIDE-BY-SIDE LINKED PROJECTS ==================== */}
                  {/* PC / Tablet (md+): inline detail card below carousel */}
                  <div className="hidden md:flex shrink-0 w-full items-start justify-center pb-2">
                    {inspectedPartner ? (
                      <div
                        onMouseEnter={() => setIsTooltipHovered(true)}
                        onMouseLeave={() => setIsTooltipHovered(false)}
                        className={`relative ds-surface-card rounded-2xl p-4 sm:p-5 text-ds-ink w-full transition-all duration-150 ${
                          inspectedPartner.linkedProjects.length > 0
                            ? 'max-w-[960px]'
                            : 'max-w-[660px]'
                        }`}
                      >
                        {pinnedPartnerId === inspectedPartner.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setPinnedPartnerId(null);
                              setIsTooltipHovered(false);
                            }}
                            aria-label="선택 해제"
                            title="선택 해제 (회전 재개)"
                            className="absolute top-3 right-3 w-7 h-7 rounded-full bg-ds-ink/8 hover:bg-ds-ink/18 text-ds-ink/60 hover:text-ds-ink flex items-center justify-center transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                        {renderPartnerDetailBody(inspectedPartner, false)}
                      </div>
                    ) : (
                      <div className="text-center flex flex-col items-center gap-1 px-2 py-6 sm:py-9 text-ds-ink/50">
                        <p className="text-xs font-medium text-ds-ink/75">
                          회전하는 기업 로고에 마우스를 올리거나 클릭하면 상세 정보와 연결 프로젝트가 표시됩니다
                        </p>
                        <p className="text-[11px] text-ds-ink/45 tabular-nums">
                          {safePage} / {totalPages} 페이지 · 좌우 화살표로 다음 거래처 묶음을 탐색하세요
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Mobile (< 768px): compact hint below carousel (tapping any partner opens Bottom Sheet) */}
                  <div className="md:hidden shrink-0 w-full text-center flex flex-col items-center gap-1 px-2 py-4 text-ds-ink/50">
                    <p className="text-xs font-medium text-ds-ink/75">
                      회전하는 기업 로고를 탭하면 상세 정보가 하단에서 열립니다
                    </p>
                    <p className="text-[11px] text-ds-ink/45 tabular-nums">
                      {safePage} / {totalPages} 페이지 · 좌우 화살표로 다음 거래처 묶음을 탐색하세요
                    </p>
                  </div>
                </div>
              ) : (
                /* ==================== LIST TABLE VIEW ==================== */
                <div className="ds-surface-card flex-1 min-h-0 rounded-2xl flex flex-col overflow-hidden text-ds-ink">
                  <div className="flex-1 min-h-0 overflow-x-auto mr-scroll flex flex-col">
                    <div className="min-w-[740px] flex-1 min-h-0 flex flex-col">
                      <div className="grid grid-cols-[32px_1.5fr_0.7fr_1fr_0.7fr_1.4fr_0.8fr_0.7fr_0.7fr] gap-3 px-4 sm:px-5 py-3 bg-ds-ink/[0.03] border-b border-ds-ink/10 text-[11px] font-medium text-ds-ink/52 shrink-0">
                        <span className="text-center" aria-label="중요">
                          ★
                        </span>
                        <span>회사명</span>
                        <span>구분</span>
                        <span>사업자 등록번호</span>
                        <span>대표자</span>
                        <span>비고</span>
                        <span className="text-right">연결 프로젝트</span>
                        <span className="text-center">사용 유무</span>
                        <span className="text-center">관리 유무</span>
                      </div>

                      <div className="flex-1 min-h-0 overflow-y-auto mr-scroll divide-y divide-ds-ink/8">
                        {pagePartners.length > 0 ? (
                          pagePartners.map((partner) => {
                            const isExpanded = pinnedPartnerId === partner.id;
                            const isFav = favoritePartnerSet.has(partner.id);
                            return (
                              <div
                                key={partner.id}
                                onClick={() =>
                                  setPinnedPartnerId((curr) =>
                                    curr === partner.id ? null : partner.id
                                  )
                                }
                                className={`px-4 sm:px-5 py-3 transition-colors cursor-pointer ${
                                  isExpanded
                                    ? 'bg-ds-ink/[0.06]'
                                    : 'hover:bg-ds-ink/[0.04]'
                                }`}
                              >
                                <div className="grid grid-cols-[32px_1.5fr_0.7fr_1fr_0.7fr_1.4fr_0.8fr_0.7fr_0.7fr] gap-3 items-center text-xs">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onToggleFavoritePartner(partner.id);
                                    }}
                                    aria-label={
                                      isFav
                                        ? `${partner.companyName} 중요 해제`
                                        : `${partner.companyName} 중요 표시`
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
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <span className="w-7 h-7 rounded-lg bg-paper-bg flex items-center justify-center shrink-0 p-0.5">
                                      <PartnerLogoMark partner={partner} size="sm" />
                                    </span>
                                    <span className="font-medium text-ds-ink truncate">
                                      {partner.companyName}
                                    </span>
                                  </div>
                                  <span className="text-ds-ink/75">{partner.category}</span>
                                  <span className="font-mono text-[11.5px] text-ds-ink/75 tabular-nums">
                                    {partner.bizNumber}
                                  </span>
                                  <span className="text-ds-ink/82">{partner.ceo}</span>
                                  <span className="text-ds-ink/60 truncate">
                                    {partner.note}
                                  </span>
                                  <span className="text-right tabular-nums text-ds-ink/85">
                                    {partner.linkedProjects.length}건
                                  </span>
                                  <span
                                    className={`text-center text-[11.5px] font-medium ${
                                      partner.isUsed
                                        ? 'ds-accent-text'
                                        : 'text-ds-ink/40'
                                    }`}
                                  >
                                    {partner.isUsed ? '사용 중' : '미사용'}
                                  </span>
                                  <span
                                    className={`text-center text-[11.5px] font-medium ${
                                      partner.isManaged
                                        ? 'text-ds-ink'
                                        : 'text-ds-ink/40'
                                    }`}
                                  >
                                    {partner.isManaged ? '관리 중' : '미관리'}
                                  </span>
                                </div>

                                {isExpanded && partner.linkedProjects.length > 0 && (
                                  <div className="hidden md:flex mt-2.5 pt-2.5 border-t border-ds-ink/10 flex-wrap items-center gap-x-2.5 gap-y-1.5 pl-9 text-[11.5px]">
                                    <span className="inline-flex items-center gap-1 text-ds-ink/50 font-medium mr-1">
                                      <Link2 className="w-3 h-3 ds-accent-icon" />
                                      연결 프로젝트
                                    </span>
                                    {partner.linkedProjects.map((pj) => (
                                      <button
                                        key={pj.id}
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onSelectLinkedProject?.(partner, pj);
                                        }}
                                        title={`${pj.name} 프로젝트로 이동하기`}
                                        className="group/proj inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-ds-ink/[0.04] hover:bg-ds-ink/[0.11] border border-ds-ink/8 hover:border-ds-ink/20 text-ds-ink/85 hover:text-ds-ink transition-colors cursor-pointer"
                                      >
                                        <Folder className="w-3 h-3 text-ds-ink/45 group-hover/proj:text-ds-accent transition-colors shrink-0" />
                                        <span>{pj.name}</span>
                                        <span aria-hidden="true" className="text-ds-ink/30">
                                          ·
                                        </span>
                                        <span className="text-ds-ink/55 group-hover/proj:hidden">
                                          {pj.status}
                                        </span>
                                        <span className="hidden group-hover/proj:inline-flex items-center gap-0.5 font-semibold ds-accent-text whitespace-nowrap">
                                          프로젝트 이동하기
                                          <ChevronRight className="w-3 h-3" />
                                        </span>
                                      </button>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })
                        ) : (
                          <div className="py-16 flex flex-col items-center justify-center gap-3 text-center">
                            <p className="text-sm text-ds-ink/60">
                              검색 조건에 해당하는 거래처가 없습니다.
                            </p>
                            {hasActiveFilters && (
                              <button
                                type="button"
                                onClick={resetFilters}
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
            </div>
          </div>

          {/* ==================== FULL-WIDTH ANCHORED BOTTOM PAGINATION FOOTER ==================== */}
          <footer className="px-5 sm:px-10 py-3 border-t border-ds-ink/10 flex items-center justify-between gap-4 shrink-0">
            <span className="text-[11px] sm:text-xs text-ds-ink/48 tabular-nums whitespace-nowrap">
              <span className="sm:hidden">
                {filteredPartners.length}개 · {safePage}/{totalPages}p
              </span>
              <span className="hidden sm:inline">
                총 {filteredPartners.length}개 거래처 중{' '}
                {filteredPartners.length === 0
                  ? 0
                  : (safePage - 1) * ITEMS_PER_PAGE + 1}
                –
                {Math.min(safePage * ITEMS_PER_PAGE, filteredPartners.length)}
                번째 표시
              </span>
            </span>

            <div className="ds-segment-group max-w-full overflow-x-auto mr-scroll">
              <button
                type="button"
                onClick={() => triggerPageFlip(targetPage - 1)}
                aria-label="이전 페이지"
                className="w-7 h-7 rounded-full hover:bg-ds-ink/12 flex items-center justify-center text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {pageNumbers.map((item, idx) =>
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
                    onClick={() => triggerPageFlip(item)}
                    className={`min-w-[28px] h-7 px-2 ds-segment-item text-xs font-medium tabular-nums transition-all cursor-pointer shrink-0 ${
                      item === targetPage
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
                onClick={() => triggerPageFlip(targetPage + 1)}
                aria-label="다음 페이지"
                className="w-7 h-7 rounded-full hover:bg-ds-ink/12 flex items-center justify-center text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </footer>

          {/* ==================== INLINE PARTNER REGISTRATION MODAL (ZERO BACKDROP-BLUR) ==================== */}
          <AnimatePresence>
            {isAddingPartner && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[200] ds-modal-scrim flex items-center justify-center p-4"
                onClick={() => setIsAddingPartner(false)}
              >
                <motion.form
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  onClick={(e) => e.stopPropagation()}
                  onSubmit={handleSubmitNewPartner}
                  className="ds-modal-shell border border-ds-border shadow-2xl w-full max-w-[480px] rounded-2xl p-6 text-ds-ink flex flex-col gap-4"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-ds-ink/10">
                    <h2 className="font-display text-base font-bold text-ds-ink">
                      신규 거래처 등록
                    </h2>
                    <button
                      type="button"
                      onClick={() => setIsAddingPartner(false)}
                      aria-label="등록 창 닫기"
                      className="w-7 h-7 rounded-lg hover:bg-ds-ink/10 flex items-center justify-center text-ds-ink/60 hover:text-ds-ink transition-colors cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <label className="col-span-2 flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">회사명 *</span>
                      <input
                        type="text"
                        required
                        value={newCompanyName}
                        onChange={(e) => setNewCompanyName(e.target.value)}
                        placeholder="예: (주)에이온네트웍스"
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                      />
                    </label>

                    <div className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">구분</span>
                      <DSDropdown
                        ariaLabel="구분 선택"
                        value={newCategory}
                        onChange={setNewCategory}
                        options={PARTNER_CATEGORIES.map((c) => ({
                          value: c,
                          label: c,
                        }))}
                        className="w-full h-[38px] px-3.5"
                      />
                    </div>

                    <label className="flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">대표자</span>
                      <input
                        type="text"
                        value={newCeo}
                        onChange={(e) => setNewCeo(e.target.value)}
                        placeholder="예: 김민수"
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                      />
                    </label>

                    <label className="col-span-2 flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">
                        사업자 등록번호
                      </span>
                      <input
                        type="text"
                        value={newBizNumber}
                        onChange={(e) => setNewBizNumber(e.target.value)}
                        placeholder="예: 120-81-54321"
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink placeholder:text-ds-ink/40 focus:outline-none tabular-nums"
                      />
                    </label>

                    <label className="col-span-2 flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">비고</span>
                      <input
                        type="text"
                        value={newNote}
                        onChange={(e) => setNewNote(e.target.value)}
                        placeholder="주요 협력 분야 또는 메모"
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                      />
                    </label>

                    <label className="col-span-2 flex flex-col gap-1.5">
                      <span className="text-ds-ink/65 font-medium">
                        연결 프로젝트 (쉼표로 구분)
                      </span>
                      <input
                        type="text"
                        value={newProjectNames}
                        onChange={(e) => setNewProjectNames(e.target.value)}
                        placeholder="예: 국가융합망 고도화, AI 관제 PoC"
                        className="rounded-xl ds-input px-3.5 py-2.5 text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                      />
                    </label>

                    <div className="col-span-2 flex items-center gap-6 pt-1">
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newIsUsed}
                          onChange={(e) => setNewIsUsed(e.target.checked)}
                          className="accent-ds-accent"
                        />
                        <span className="text-ds-ink/85">사용 중</span>
                      </label>
                      <label className="inline-flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={newIsManaged}
                          onChange={(e) => setNewIsManaged(e.target.checked)}
                          className="accent-ds-accent"
                        />
                        <span className="text-ds-ink/85">관리 대상</span>
                      </label>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-ds-ink/10">
                    <button
                      type="button"
                      onClick={() => setIsAddingPartner(false)}
                      className="px-4 py-2 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl ds-btn-accent text-xs font-semibold cursor-pointer"
                    >
                      등록 완료
                    </button>
                  </div>
                </motion.form>
              </motion.div>
            )}
          </AnimatePresence>
          {/* ==================== MOBILE (< 768px) PARTNER DETAIL BOTTOM SHEET (PORTALED) ==================== */}
          {typeof document !== 'undefined' &&
            createPortal(
              <AnimatePresence>
                {pinnedPartner && !isAddingPartner && (
                  <motion.div
                    key="mobile-partner-detail-sheet"
                    data-ui-chrome
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.16 }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      setPinnedPartnerId(null);
                      setIsTooltipHovered(false);
                    }}
                    className="md:hidden fixed inset-0 z-[240] pointer-events-auto ds-modal-scrim flex items-end"
                  >
                    <motion.section
                      role="dialog"
                      aria-modal="true"
                      aria-label={`${pinnedPartner.companyName} 상세 정보`}
                      initial={{ y: '100%' }}
                      animate={{ y: 0 }}
                      exit={{ y: '100%' }}
                      transition={{ type: 'spring', stiffness: 340, damping: 34 }}
                      onClick={(e) => e.stopPropagation()}
                      className="w-full max-h-[82dvh] rounded-t-3xl ds-sheet-up border-t border-ds-border shadow-2xl text-ds-ink flex flex-col overflow-hidden"
                    >
                      <div className="pt-2.5 pb-2 px-4 border-b border-ds-ink/10 flex flex-col gap-1.5 shrink-0">
                        <span
                          aria-hidden="true"
                          className="w-10 h-1 rounded-full bg-ds-ink/20 mx-auto"
                        />
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display text-xs font-semibold text-ds-ink/70">
                            거래처 상세 정보
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setPinnedPartnerId(null);
                              setIsTooltipHovered(false);
                            }}
                            aria-label="거래처 상세 닫기"
                            className="w-8 h-8 -mr-1 rounded-xl ds-btn-ghost flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div
                        data-scroll-area
                        className="flex-1 min-h-0 overflow-y-auto mr-scroll p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
                      >
                        {renderPartnerDetailBody(pinnedPartner, true)}
                      </div>
                    </motion.section>
                  </motion.div>
                )}
              </AnimatePresence>,
              document.body
            )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
