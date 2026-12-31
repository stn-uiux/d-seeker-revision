import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FilePlus2,
  FolderOpen,
  Layers,
  MessageSquare,
  Plus,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  EXAMPLE_QUERY_SETS,
  RECOMMENDED_KEYWORDS,
  SLIDE_EQUIPMENTS,
  SLIDE_TYPES,
  SLIDE_YEARS,
  ScoredSlide,
  SlideEquipment,
  SlideItem,
  SlideType,
  searchAndScoreSlides,
} from '../data/slides';
import { SlideThumbnailSvg } from './SlideThumbnailSvg';
import { exportSlidesToPptx } from '../utils/pptxExporter';
import {
  ProposalGeneratorTab,
  RegisterProposalDocInput,
} from './ProposalGeneratorTab';
import { PermissionLevelId } from '../types/bedroom';
import {
  FavoriteFolder,
  FavoritesSheetDock,
  UNCATEGORIZED_FOLDER_ID,
} from './FavoritesSheetDock';
import { DSDropdown } from './ui/DesignSystem';
import {
  alpha,
  DOC_GRAPHIC_PALETTE,
  FOUNDATION_COLORS,
} from '../styles/designSystem';

const FAVORITE_FOLDERS_STORAGE_KEY = 'dseeker_favorite_folders_v1';
const FAVORITE_MAP_STORAGE_KEY = 'dseeker_favorite_map_v1';

const DEFAULT_FAVORITE_FOLDERS: FavoriteFolder[] = [
  { id: UNCATEGORIZED_FOLDER_ID, name: '미분류' },
];

const DEFAULT_FAVORITE_MAP: Record<string, string> = {
  'sl-02': UNCATEGORIZED_FOLDER_ID,
  'sl-09': UNCATEGORIZED_FOLDER_ID,
};

export type DocGenTab = 'search' | 'proposal';

interface DocAutoGenModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab: DocGenTab;
  initialQuery?: string;
  slides: SlideItem[];
  onAddUserSlides: (newSlides: SlideItem[]) => void;
  selectedSlideIds: string[];
  onChangeSelectedSlideIds: (next: string[]) => void;
  onRegisterProposalDoc?: (input: RegisterProposalDocInput) => void;
  defaultPermissionLevel?: PermissionLevelId;
}

type LeftAccordionKey = 'filter' | 'examples' | 'recommended' | 'recent' | 'upload';

function highlightTitle(title: string, terms: string[]): React.ReactNode {
  if (terms.length === 0) return title;
  const cleaned = terms
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').trim())
    .filter((t) => t.length >= 1);
  if (cleaned.length === 0) return title;
  const regex = new RegExp(`(${cleaned.join('|')})`, 'gi');
  const parts = title.split(regex);
  return parts.map((part, idx) => {
    const isMatch = cleaned.some((t) => part.toLowerCase() === t.toLowerCase());
    return isMatch ? (
      <mark
        key={idx}
        className="bg-status-warning text-paper-ink rounded px-0.5 font-semibold"
      >
        {part}
      </mark>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    );
  });
}

const MC = DOC_GRAPHIC_PALETTE.miniCard;

/* Luminous D-Seeker Orb Emblem matching Image 1 */
const DSeekerHeroOrb: React.FC<{ size?: number }> = ({ size = 40 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
    style={{
      filter: `drop-shadow(0 0 18px ${alpha(MC.accentCyan, 0.55)})`,
    }}
  >
    <defs>
      <radialGradient id="dseekerOrbCore" cx="35%" cy="28%" r="72%">
        <stop offset="0%" stopColor={MC.accentIce} />
        <stop offset="32%" stopColor={MC.accentRoyal} />
        <stop offset="72%" stopColor={FOUNDATION_COLORS.indigo[600]} />
        <stop offset="100%" stopColor={FOUNDATION_COLORS.navy[900]} />
      </radialGradient>
      <linearGradient id="dseekerRing" x1="8" y1="48" x2="58" y2="18" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={MC.accentBlue} stopOpacity="0.95" />
        <stop offset="50%" stopColor={MC.accentIce} stopOpacity="0.95" />
        <stop offset="100%" stopColor={MC.accentIndigo} stopOpacity="0.85" />
      </linearGradient>
    </defs>
    <circle cx="32" cy="32" r="20" fill="url(#dseekerOrbCore)" />
    <ellipse
      cx="32"
      cy="33"
      rx="28"
      ry="9.5"
      transform="rotate(-22 32 33)"
      stroke="url(#dseekerRing)"
      strokeWidth="2.4"
      strokeLinecap="round"
    />
    <circle cx="24" cy="23" r="5" fill={MC.white} fillOpacity="0.45" />
    <circle cx="51" cy="25" r="2.2" fill={MC.accentIce} />
  </svg>
);

/* Bespoke Frosted-Glass Illustrations for the 4 Image-1 Hub Cards */
const ChatExamplesIllustration: React.FC = () => (
  <svg viewBox="0 0 180 112" className="w-full h-[94px] mx-auto" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="glassChatA" x1="20" y1="16" x2="152" y2="92" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={MC.accentCornflower} stopOpacity="0.42" />
        <stop offset="100%" stopColor={FOUNDATION_COLORS.blue[500]} stopOpacity="0.12" />
      </linearGradient>
      <linearGradient id="glassChatB" x1="28" y1="22" x2="144" y2="96" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={FOUNDATION_COLORS.blue[100]} stopOpacity="0.34" />
        <stop offset="100%" stopColor={MC.accentRoyal} stopOpacity="0.14" />
      </linearGradient>
    </defs>
    <rect x="40" y="14" width="112" height="62" rx="14" fill="url(#glassChatA)" stroke={MC.accentPeriwinkle} strokeOpacity="0.32" />
    <path
      d="M28 32C28 24.268 34.268 18 42 18H134C141.732 18 148 24.268 148 32V72C148 79.732 141.732 86 134 86H74L58 98V86H42C34.268 86 28 79.732 28 72V32Z"
      fill="url(#glassChatB)"
      stroke={MC.accentIce}
      strokeOpacity="0.45"
    />
    <rect x="44" y="34" width="74" height="5" rx="2.5" fill={MC.accentIce} fillOpacity="0.65" />
    <rect x="44" y="48" width="88" height="5" rx="2.5" fill={MC.accentPeriwinkle} fillOpacity="0.48" />
    <rect x="44" y="62" width="54" height="5" rx="2.5" fill={MC.accentCornflower} fillOpacity="0.42" />
  </svg>
);

const ChecklistFilterIllustration: React.FC = () => (
  <svg viewBox="0 0 180 112" className="w-full h-[94px] mx-auto" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="glassBoard" x1="34" y1="12" x2="146" y2="98" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={FOUNDATION_COLORS.blue[100]} stopOpacity="0.34" />
        <stop offset="100%" stopColor={FOUNDATION_COLORS.blue[500]} stopOpacity="0.10" />
      </linearGradient>
    </defs>
    <rect x="34" y="14" width="112" height="84" rx="14" fill="url(#glassBoard)" stroke={MC.accentIce} strokeOpacity="0.42" />
    <rect x="48" y="27" width="14" height="14" rx="4" fill={MC.accentCornflower} fillOpacity="0.8" />
    <path d="M51.5 34L54 36.5L59 31.5" stroke={FOUNDATION_COLORS.slate[900]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="70" y="31" width="60" height="5" rx="2.5" fill={MC.accentIce} fillOpacity="0.6" />
    <rect x="48" y="49" width="14" height="14" rx="4" fill={MC.accentCornflower} fillOpacity="0.72" />
    <path d="M51.5 56L54 58.5L59 53.5" stroke={FOUNDATION_COLORS.slate[900]} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="70" y="53" width="46" height="5" rx="2.5" fill={MC.accentPeriwinkle} fillOpacity="0.5" />
    <rect x="48" y="71" width="14" height="14" rx="4" stroke={MC.accentPeriwinkle} strokeOpacity="0.55" strokeWidth="1.5" />
    <rect x="70" y="75" width="54" height="5" rx="2.5" fill={MC.accentCornflower} fillOpacity="0.38" />
  </svg>
);

const FloatingPillsIllustration: React.FC = () => (
  <svg viewBox="0 0 180 112" className="w-full h-[94px] mx-auto" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="pillLit" x1="58" y1="54" x2="116" y2="76" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={MC.accentCornflower} stopOpacity="0.78" />
        <stop offset="100%" stopColor={FOUNDATION_COLORS.blue[500]} stopOpacity="0.32" />
      </linearGradient>
    </defs>
    <rect x="22" y="30" width="50" height="22" rx="11" fill={MC.accentCornflower} fillOpacity="0.18" stroke={MC.accentIce} strokeOpacity="0.36" />
    <rect x="33" y="39" width="28" height="4" rx="2" fill={MC.accentIce} fillOpacity="0.55" />
    <rect x="86" y="20" width="56" height="22" rx="11" fill={MC.accentCornflower} fillOpacity="0.22" stroke={MC.accentIce} strokeOpacity="0.4" />
    <rect x="99" y="29" width="30" height="4" rx="2" fill={MC.accentIce} fillOpacity="0.6" />
    <rect x="54" y="54" width="60" height="26" rx="13" fill="url(#pillLit)" stroke={MC.accentIce} strokeOpacity="0.65" />
    <rect x="68" y="65" width="32" height="4.5" rx="2.25" fill={MC.white} fillOpacity="0.88" />
    <rect x="122" y="48" width="44" height="22" rx="11" fill={MC.accentCornflower} fillOpacity="0.18" stroke={MC.accentIce} strokeOpacity="0.34" />
    <rect x="132" y="57" width="24" height="4" rx="2" fill={MC.accentIce} fillOpacity="0.5" />
    <rect x="88" y="84" width="48" height="18" rx="9" fill={MC.accentCornflower} fillOpacity="0.12" stroke={MC.accentPeriwinkle} strokeOpacity="0.24" />
  </svg>
);

const UploadFolderIllustration: React.FC = () => (
  <svg viewBox="0 0 180 112" className="w-full h-[94px] mx-auto" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="glassFolder" x1="36" y1="22" x2="144" y2="96" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor={MC.accentCornflower} stopOpacity="0.42" />
        <stop offset="100%" stopColor={MC.accentCobalt} stopOpacity="0.14" />
      </linearGradient>
    </defs>
    <path
      d="M34 30C34 24.477 38.477 20 44 20H76L86 30H136C141.523 30 146 34.477 146 40V84C146 89.523 141.523 94 136 94H44C38.477 94 34 89.523 34 84V30Z"
      fill="url(#glassFolder)"
      stroke={MC.accentIce}
      strokeOpacity="0.46"
    />
    <circle cx="90" cy="63" r="18" fill={FOUNDATION_COLORS.slate[900]} fillOpacity="0.34" stroke={MC.accentIce} strokeOpacity="0.55" strokeWidth="1.5" />
    <path d="M90 71V55M90 55L84 61M90 55L96 61" stroke={MC.accentIce} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export const DocAutoGenModal: React.FC<DocAutoGenModalProps> = ({
  isOpen,
  onClose,
  initialTab,
  initialQuery = '',
  slides,
  onAddUserSlides,
  selectedSlideIds,
  onChangeSelectedSlideIds,
  onRegisterProposalDoc,
  defaultPermissionLevel,
}) => {
  const [activeTab, setActiveTab] = useState<DocGenTab>(initialTab);

  // Search & Filter states
  const [aiQueryInput, setAiQueryInput] = useState<string>('');
  const [committedAiQuery, setCommittedAiQuery] = useState<string>('4. 무중단 서비스 전환');
  const [keywordInput, setKeywordInput] = useState<string>('');
  const [committedKeyword, setCommittedKeyword] = useState<string>('');
  const [slideType, setSlideType] = useState<'전체' | SlideType>('전체');
  const [equipment, setEquipment] = useState<'전체' | SlideEquipment>('전체');
  const [fileNameFilter, setFileNameFilter] = useState<string>('');
  const [yearFilter, setYearFilter] = useState<'전체' | number>('전체');
  const [resultLimit, setResultLimit] = useState<number>(24);
  const [exampleSetIdx, setExampleSetIdx] = useState<number>(0);

  // Hub vs Edge-to-Edge 50/50 Split Catalog View state
  const [isResultsOpen, setIsResultsOpen] = useState<boolean>(false);
  const [isResultsExpanded, setIsResultsExpanded] = useState<boolean>(false);
  const [hasSearchedOnce, setHasSearchedOnce] = useState<boolean>(false);
  const [showAllRecommended, setShowAllRecommended] = useState<boolean>(false);
  const [showHubDirectSearch, setShowHubDirectSearch] = useState<boolean>(false);

  // Left-panel folded accordions in Split Catalog mode (ALL collapsed by default)
  const [openLeftAccordions, setOpenLeftAccordions] = useState<Record<LeftAccordionKey, boolean>>({
    filter: false,
    examples: false,
    recommended: false,
    recent: false,
    upload: false,
  });

  // Scroll-aware auto-hiding floating header ONLY for the right results pane
  const [isCatalogHeaderHidden, setIsCatalogHeaderHidden] = useState<boolean>(false);
  const lastScrollTopRef = useRef<number>(0);
  const resultsScrollRef = useRef<HTMLDivElement | null>(null);

  // Result view controls
  const [sortBy, setSortBy] = useState<'relevance' | 'latest'>('relevance');
  const [groupByFile, setGroupByFile] = useState<boolean>(false);
  const [similarToId, setSimilarToId] = useState<string | null>(null);

  // Favorites with Excel-style Folders (default '미분류' + user custom folders)
  const [favoriteFolders, setFavoriteFolders] = useState<FavoriteFolder[]>(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITE_FOLDERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as FavoriteFolder[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const withoutDefault = parsed.filter(
            (f) => f && f.id && f.id !== UNCATEGORIZED_FOLDER_ID && typeof f.name === 'string'
          );
          return [...DEFAULT_FAVORITE_FOLDERS, ...withoutDefault];
        }
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_FAVORITE_FOLDERS;
  });

  const [favoriteMap, setFavoriteMap] = useState<Record<string, string>>(() => {
    try {
      const raw = window.localStorage.getItem(FAVORITE_MAP_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, string>;
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_FAVORITE_MAP;
  });

  const [openFavoriteFolderId, setOpenFavoriteFolderId] = useState<string | null>(null);

  const [recentSearches, setRecentSearches] = useState<string[]>([
    '품질정보시스템 구성도',
    '통합관제 NMS 연동 방안',
    '사업계획',
    '전송망 구축 일정표 있어?',
  ]);

  // Persist favorite folders & slide assignments
  useEffect(() => {
    try {
      window.localStorage.setItem(
        FAVORITE_FOLDERS_STORAGE_KEY,
        JSON.stringify(favoriteFolders)
      );
    } catch {
      // ignore storage errors
    }
  }, [favoriteFolders]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        FAVORITE_MAP_STORAGE_KEY,
        JSON.stringify(favoriteMap)
      );
    } catch {
      // ignore storage errors
    }
  }, [favoriteMap]);

  // Upload custom material state
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const aiSearchInputRef = useRef<HTMLInputElement | null>(null);

  // Preview Lightbox & Horizontal Expandable Selected Tray Bar
  const [previewSlide, setPreviewSlide] = useState<SlideItem | null>(null);
  const [isTrayExpanded, setIsTrayExpanded] = useState<boolean>(false);
  const [isExporting, setIsExporting] = useState<boolean>(false);
  const [exportToast, setExportToast] = useState<string | null>(null);

  // Sync initialTab / initialQuery when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setIsCatalogHeaderHidden(false);
    setIsTrayExpanded(false);
    setIsResultsExpanded(false);
    if (initialQuery.trim()) {
      setAiQueryInput(initialQuery);
      setCommittedAiQuery(initialQuery);
      setSimilarToId(null);
      setFileNameFilter('');
      setIsResultsOpen(true);
      setHasSearchedOnce(true);
    } else {
      setIsResultsOpen(false);
    }
  }, [isOpen, initialTab, initialQuery]);

  // Reset right-pane scroll bar visibility and collapse tray when switching tabs
  useEffect(() => {
    setIsCatalogHeaderHidden(false);
    lastScrollTopRef.current = 0;
    if (activeTab !== 'search') {
      setIsTrayExpanded(false);
      setOpenFavoriteFolderId(null);
    }
  }, [activeTab, isResultsOpen]);

  // Keyboard shortcuts: `/` search, `Alt+1`/`Alt+2` tabs, `Esc` close
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (previewSlide) setPreviewSlide(null);
        else if (openFavoriteFolderId) setOpenFavoriteFolderId(null);
        else if (isTrayExpanded) setIsTrayExpanded(false);
        else onClose();
        return;
      }
      if (e.altKey && e.key === '1') {
        e.preventDefault();
        setActiveTab('search');
      } else if (e.altKey && e.key === '2') {
        e.preventDefault();
        setActiveTab('proposal');
      } else if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setActiveTab('search');
        aiSearchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, previewSlide, openFavoriteFolderId, isTrayExpanded, onClose]);

  const showToast = useCallback((msg: string) => {
    setExportToast(msg);
    window.setTimeout(() => {
      setExportToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  const pushRecentSearch = (q: string) => {
    const cleaned = q.trim();
    if (!cleaned) return;
    setRecentSearches((prev) => [
      cleaned,
      ...prev.filter((item) => item !== cleaned),
    ].slice(0, 8));
  };

  const openSplitResults = () => {
    setIsResultsOpen(true);
    setHasSearchedOnce(true);
    setIsCatalogHeaderHidden(false);
    lastScrollTopRef.current = 0;
    setOpenLeftAccordions({
      filter: false,
      examples: false,
      recommended: false,
      recent: false,
      upload: false,
    });
    if (resultsScrollRef.current) {
      resultsScrollRef.current.scrollTop = 0;
    }
  };

  const runAiSearch = (overrideQuery?: string) => {
    const q = (overrideQuery ?? aiQueryInput).trim();
    setAiQueryInput(q);
    setCommittedAiQuery(q);
    setCommittedKeyword('');
    setKeywordInput('');
    setSimilarToId(null);
    openSplitResults();
    if (q) pushRecentSearch(q);
  };

  const runDetailSearch = () => {
    setCommittedKeyword(keywordInput.trim());
    setSimilarToId(null);
    openSplitResults();
    if (keywordInput.trim()) pushRecentSearch(keywordInput.trim());
  };

  const handleCatalogScroll = (e: React.UIEvent<HTMLDivElement>) => {
    const currentTop = e.currentTarget.scrollTop;
    const prevTop = lastScrollTopRef.current;
    const delta = currentTop - prevTop;

    if (currentTop <= 24) {
      if (isCatalogHeaderHidden) setIsCatalogHeaderHidden(false);
    } else if (delta > 8 && currentTop > 44) {
      if (!isCatalogHeaderHidden) setIsCatalogHeaderHidden(true);
    } else if (delta < -8) {
      if (isCatalogHeaderHidden) setIsCatalogHeaderHidden(false);
    }
    lastScrollTopRef.current = currentTop;
  };

  const toggleLeftAccordion = (key: LeftAccordionKey) => {
    setOpenLeftAccordions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  // Scored & filtered slides
  const searchResults: ScoredSlide[] = useMemo(() => {
    const all = searchAndScoreSlides(slides, {
      aiQuery: committedAiQuery,
      keyword: committedKeyword,
      slideType,
      equipment,
      fileNameFilter,
      year: yearFilter,
      similarToId,
      sortBy,
    });
    return resultLimit >= 999 ? all : all.slice(0, resultLimit);
  }, [
    slides,
    committedAiQuery,
    committedKeyword,
    slideType,
    equipment,
    fileNameFilter,
    yearFilter,
    similarToId,
    sortBy,
    resultLimit,
  ]);

  const uniqueFileCount = useMemo(
    () => new Set(searchResults.map((s) => s.fileName)).size,
    [searchResults]
  );

  const groupedByFile = useMemo(() => {
    const map = new Map<string, ScoredSlide[]>();
    for (const s of searchResults) {
      const arr = map.get(s.fileName) ?? [];
      arr.push(s);
      map.set(s.fileName, arr);
    }
    return Array.from(map.entries());
  }, [searchResults]);

  const selectedSlides: SlideItem[] = useMemo(() => {
    const byId = new Map(slides.map((s) => [s.id, s]));
    return selectedSlideIds
      .map((id) => byId.get(id))
      .filter((s): s is SlideItem => Boolean(s));
  }, [slides, selectedSlideIds]);

  const toggleSlideSelection = (slideId: string) => {
    if (selectedSlideIds.includes(slideId)) {
      onChangeSelectedSlideIds(selectedSlideIds.filter((id) => id !== slideId));
    } else {
      onChangeSelectedSlideIds([...selectedSlideIds, slideId]);
    }
  };

  const moveSelectedSlide = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= selectedSlideIds.length) return;
    const next = [...selectedSlideIds];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    onChangeSelectedSlideIds(next);
  };

  const handleAutoPickTopSlides = () => {
    const topIds = searchResults.slice(0, 6).map((s) => s.id);
    const merged = Array.from(new Set([...selectedSlideIds, ...topIds]));
    onChangeSelectedSlideIds(merged);
    showToast(`추천 장표 ${topIds.length}장을 담은 장표에 자동 추가했습니다.`);
  };

  // ==================== FAVORITE FOLDERS HANDLERS ====================
  const toggleFavoriteSlide = (slideId: string) => {
    if (Object.prototype.hasOwnProperty.call(favoriteMap, slideId)) {
      setFavoriteMap((prev) => {
        const next = { ...prev };
        delete next[slideId];
        return next;
      });
      showToast('즐겨찾기에서 해제했습니다.');
      return;
    }
    const targetFolderId = openFavoriteFolderId ?? UNCATEGORIZED_FOLDER_ID;
    const targetFolderName =
      favoriteFolders.find((f) => f.id === targetFolderId)?.name ?? '미분류';
    setFavoriteMap((prev) => ({ ...prev, [slideId]: targetFolderId }));
    showToast(`'${targetFolderName}' 즐겨찾기에 추가했습니다.`);
  };

  const handleCreateFavoriteFolder = (rawName: string) => {
    const name = rawName.trim();
    if (!name) return;
    const existing = favoriteFolders.find(
      (f) => f.name.toLowerCase() === name.toLowerCase()
    );
    if (existing) {
      setOpenFavoriteFolderId(existing.id);
      showToast(`이미 '${existing.name}' 폴더가 있어 해당 탭을 열었습니다.`);
      return;
    }
    const newFolder: FavoriteFolder = {
      id: `fav-${Date.now()}`,
      name,
    };
    setFavoriteFolders((prev) => [...prev, newFolder]);
    setOpenFavoriteFolderId(newFolder.id);
    showToast(`'${name}' 즐겨찾기 폴더를 추가했습니다.`);
  };

  const handleDeleteFavoriteFolder = (folderId: string) => {
    if (folderId === UNCATEGORIZED_FOLDER_ID) return;
    const target = favoriteFolders.find((f) => f.id === folderId);
    let movedCount = 0;
    setFavoriteMap((prev) => {
      const next = { ...prev };
      for (const [sid, fid] of Object.entries(next)) {
        if (fid === folderId) {
          next[sid] = UNCATEGORIZED_FOLDER_ID;
          movedCount += 1;
        }
      }
      return next;
    });
    setFavoriteFolders((prev) => prev.filter((f) => f.id !== folderId));
    if (openFavoriteFolderId === folderId) {
      setOpenFavoriteFolderId(null);
    }
    showToast(
      movedCount > 0
        ? `'${target?.name ?? '폴더'}' 삭제 완료 (${movedCount}장은 미분류로 이동)`
        : `'${target?.name ?? '폴더'}' 폴더를 삭제했습니다.`
    );
  };

  const handleMoveFavoriteToFolder = (slideId: string, targetFolderId: string) => {
    if (favoriteMap[slideId] === targetFolderId) return;
    const targetName =
      favoriteFolders.find((f) => f.id === targetFolderId)?.name ?? '미분류';
    setFavoriteMap((prev) => ({ ...prev, [slideId]: targetFolderId }));
    showToast(`'${targetName}' 폴더로 이동했습니다.`);
  };

  const handleSelectFolderSlides = (slideIds: string[]) => {
    if (slideIds.length === 0) return;
    const merged = Array.from(new Set([...selectedSlideIds, ...slideIds]));
    onChangeSelectedSlideIds(merged);
    showToast(`즐겨찾기 장표 ${slideIds.length}장을 담은 장표에 추가했습니다.`);
  };

  const handleAddUserFiles = () => {
    if (pendingFiles.length === 0) return;
    const created: SlideItem[] = pendingFiles.map((file, idx) => {
      const baseTitle = file.name.replace(/\.[^.]+$/, '') || file.name;
      return {
        id: `sl-user-${Date.now()}-${idx}`,
        title: baseTitle,
        subtitle: `사용자가 직접 추가한 참고 장표 (${file.name})`,
        client: '내 자료',
        year: new Date().getFullYear(),
        fileName: file.name,
        pageNumber: 1,
        slideType: 'text',
        equipment: '공통/사업관리',
        visualTemplate: 'metrics_grid',
        accentHex: DOC_GRAPHIC_PALETTE.primary,
        keywords: [baseTitle, '내 자료', '업로드'],
        bullets: [
          `원본 파일: ${file.name}`,
          `파일 크기: ${Math.max(1, Math.round(file.size / 1024))} KB`,
          '장표 검색 및 제안서 PPT 내보내기에 즉시 활용 가능',
        ],
        baseScore: 0.95,
        isUserAdded: true,
      };
    });
    onAddUserSlides(created);
    setPendingFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = '';
    setCommittedAiQuery('');
    setAiQueryInput('');
    openSplitResults();
    showToast(`${created.length}개 자료가 검색 장표에 추가되었습니다.`);
  };

  const handleExportSelectedPptx = async (
    slidesToExport: SlideItem[],
    customTitle?: string,
    customClient?: string
  ) => {
    if (slidesToExport.length === 0 || isExporting) return;
    setIsExporting(true);
    try {
      await exportSlidesToPptx(slidesToExport, {
        deckTitle: customTitle || `D-Seeker 선택 장표 (${slidesToExport.length}장)`,
        clientName: customClient || '통합 업무 지원 플랫폼',
        includeCover: slidesToExport.length > 1,
      });
      showToast(`PPT 파일(${slidesToExport.length}장) 다운로드를 시작했습니다.`);
    } catch {
      showToast('PPT 생성 중 오류가 발생했습니다. 다시 시도해 주세요.');
    } finally {
      setIsExporting(false);
    }
  };

  const activeQueryBadge = similarToId
    ? `유사 장표: ${slides.find((s) => s.id === similarToId)?.title ?? ''}`
    : committedAiQuery || committedKeyword || '전체 장표';

  const activeFilterSummary: Array<{ label: string; onClear: () => void }> = useMemo(() => {
    const list: Array<{ label: string; onClear: () => void }> = [];
    if (slideType !== '전체') {
      const label = SLIDE_TYPES.find((t) => t.id === slideType)?.label ?? slideType;
      list.push({ label: `유형: ${label}`, onClear: () => setSlideType('전체') });
    }
    if (equipment !== '전체') {
      list.push({ label: `장비: ${equipment}`, onClear: () => setEquipment('전체') });
    }
    if (yearFilter !== '전체') {
      list.push({ label: `${yearFilter}년`, onClear: () => setYearFilter('전체') });
    }
    if (committedKeyword) {
      list.push({
        label: `키워드: ${committedKeyword}`,
        onClear: () => {
          setCommittedKeyword('');
          setKeywordInput('');
        },
      });
    }
    if (fileNameFilter) {
      list.push({
        label: `파일: ${fileNameFilter}`,
        onClear: () => setFileNameFilter(''),
      });
    }
    if (similarToId) {
      list.push({ label: '유사 장표 모드', onClear: () => setSimilarToId(null) });
    }
    return list;
  }, [slideType, equipment, yearFilter, committedKeyword, fileNameFilter, similarToId]);

  /* Shared Mode Switcher + Close Controls (anchored in Hub top bar or Left 50% top bar — never hides on right scroll!) */
  const renderModeSwitcherBar = (compact = false) => (
    <div
      className={`flex items-center justify-between gap-3 shrink-0 ${
        compact ? 'pb-5 border-b border-ds-ink/10' : 'px-5 sm:px-10 py-4 border-b border-ds-ink/10'
      }`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="bg-ds-ink/[0.06] border border-ds-ink/14 p-1 rounded-xl flex items-center gap-0.5">
          <button
            type="button"
            onClick={() => setActiveTab('search')}
            className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'search'
                ? 'ds-btn-solid shadow-sm'
                : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
            }`}
          >
            장표 검색
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('proposal')}
            className={`px-3.5 sm:px-4 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
              activeTab === 'proposal'
                ? 'ds-btn-solid shadow-sm'
                : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/10'
            }`}
          >
            제안서 생성
          </button>
        </div>
        {!compact && (
          <span className="hidden md:inline text-xs text-ds-ink/45 tabular-nums whitespace-nowrap">
            보유 장표 {slides.length}장
          </span>
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        aria-label="문서 자동 생성 닫기"
        className="h-8 px-3 rounded-xl bg-ds-ink/[0.07] hover:bg-ds-ink/[0.15] border border-ds-ink/14 text-xs font-medium text-ds-ink/85 hover:text-ds-ink flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
      >
        <X className="w-3.5 h-3.5" />
        <span>닫기</span>
      </button>
    </div>
  );

  const renderSlideCard = (slide: ScoredSlide) => {
    const isPicked = selectedSlideIds.includes(slide.id);
    const isFav = Object.prototype.hasOwnProperty.call(favoriteMap, slide.id);

    return (
      <article
        key={slide.id}
        className={`rounded-lg p-2.5 flex flex-col justify-between gap-2 transition-all ${
          isPicked ? 'ds-surface-card-active' : 'ds-surface-card'
        }`}
      >
        {/* Thumbnail Preview (Click = Large Preview) */}
        <button
          type="button"
          onClick={() => setPreviewSlide(slide)}
          className="relative w-full aspect-[16/10] rounded-xl overflow-hidden bg-paper-bg border border-ds-ink/18 cursor-pointer group focus:outline-none"
          title="클릭하여 크게 보기"
        >
          <SlideThumbnailSvg slide={slide} />
          {isPicked && (
            <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-ds-base text-ds-ink flex items-center justify-center shadow">
              <Check className="w-3 h-3 stroke-[3]" />
            </span>
          )}
          <span className="absolute inset-0 bg-ds-base/0 group-hover:bg-ds-base/20 transition-colors flex items-center justify-center">
            <span className="opacity-0 group-hover:opacity-100 px-2.5 py-1 rounded-full bg-ds-base/85 text-ds-ink text-[10px] font-medium transition-opacity">
              크게 보기
            </span>
          </span>
        </button>

        {/* Title with Match Highlight + Clean Metadata */}
        <div className="flex flex-col gap-1 px-0.5 min-h-[64px]">
          <h3 className="text-[12.5px] font-semibold text-ds-ink leading-snug line-clamp-2">
            {highlightTitle(slide.title, slide.matchedTerms)}
          </h3>
          <div className="flex items-center gap-1.5 text-[10.5px] text-ds-ink/80 truncate">
            <span className="font-medium truncate">{slide.client}</span>
            <span aria-hidden="true" className="text-ds-ink/35">·</span>
            <span className="tabular-nums text-ds-ink/65 shrink-0">{slide.year}</span>
            <span aria-hidden="true" className="text-ds-ink/35">·</span>
            <span className="ds-accent-text font-semibold tabular-nums shrink-0">
              {slide.score.toFixed(2)}
            </span>
          </div>
          <p className="text-[10px] text-ds-ink/50 leading-tight truncate">
            {slide.fileName} · p.{slide.pageNumber} · {slide.slideType}
          </p>
        </div>

        {/* 6-Button Action Bar (담기 | ☆ | 유사 | 미리 | 전체 | 원본↓) */}
        <div className="grid grid-cols-[1.2fr_0.75fr_0.95fr_0.9fr_0.9fr_1fr] gap-1 pt-1.5 border-t border-ds-ink/10">
          <button
            type="button"
            onClick={() => toggleSlideSelection(slide.id)}
            className={`py-1.5 rounded-lg text-[10.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
              isPicked
                ? 'ds-btn-solid shadow-sm'
                : 'bg-ds-ink/16 hover:bg-ds-ink/26 text-ds-ink'
            }`}
          >
            {isPicked ? '담김' : '담기'}
          </button>

          <button
            type="button"
            onClick={() => toggleFavoriteSlide(slide.id)}
            aria-label="즐겨찾기"
            title={isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'}
            className={`py-1.5 rounded-lg flex items-center justify-center transition-colors cursor-pointer ${
              isFav
                ? 'bg-ds-ink/20 text-status-warning'
                : 'bg-ds-ink/8 hover:bg-ds-ink/16 text-ds-ink/70'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-status-warning' : ''}`} />
          </button>

          <button
            type="button"
            onClick={() => {
              setSimilarToId(slide.id);
              setFileNameFilter('');
              openSplitResults();
            }}
            className="py-1.5 rounded-lg bg-ds-ink/8 hover:bg-ds-ink/18 text-[10.5px] text-ds-ink/85 hover:text-ds-ink transition-colors cursor-pointer whitespace-nowrap"
          >
            유사
          </button>

          <button
            type="button"
            onClick={() => setPreviewSlide(slide)}
            className="py-1.5 rounded-lg bg-ds-ink/8 hover:bg-ds-ink/18 text-[10.5px] text-ds-ink/85 hover:text-ds-ink transition-colors cursor-pointer whitespace-nowrap"
          >
            미리
          </button>

          <button
            type="button"
            onClick={() => {
              setFileNameFilter(slide.fileName);
              setCommittedAiQuery('');
              setAiQueryInput('');
              setSimilarToId(null);
              openSplitResults();
            }}
            className="py-1.5 rounded-lg bg-ds-ink/8 hover:bg-ds-ink/18 text-[10.5px] text-ds-ink/85 hover:text-ds-ink transition-colors cursor-pointer whitespace-nowrap"
          >
            전체
          </button>

          <button
            type="button"
            onClick={() =>
              handleExportSelectedPptx([slide], slide.title, slide.client)
            }
            title="이 장표만 PPT 다운로드"
            className="py-1.5 rounded-lg bg-ds-ink/8 hover:bg-ds-ink/18 text-[10px] text-ds-ink/85 hover:text-ds-ink flex items-center justify-center gap-0.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <span>원본</span>
            <Download className="w-2.5 h-2.5 shrink-0" />
          </button>
        </div>
      </article>
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          data-ui-chrome
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.08 } }}
          transition={{ duration: 0.14 }}
          style={{ backgroundColor: 'var(--ds-bg-base)' }}
          className="fixed inset-0 z-[55] w-screen h-[100dvh] flex flex-col overflow-hidden pointer-events-auto text-ds-ink ds-modal-shell ds-modal-shell-opaque"
        >
          {/* Hidden shared file picker for 내 자료 추가 */}
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".ppt,.pptx,.pdf,.doc,.docx,.hwp"
            onChange={(e) => setPendingFiles(Array.from(e.target.files ?? []))}
            className="hidden"
          />

          {/* Toast Notification */}
          <AnimatePresence>
            {exportToast && (
              <motion.div
                initial={{ opacity: 0, y: -12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="fixed top-5 left-1/2 -translate-x-1/2 z-[220] max-w-[92vw] px-4 py-2.5 rounded-full ds-btn-solid text-xs font-semibold shadow-xl flex items-center gap-2"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{exportToast}</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ==================== MAIN FULL-VIEWPORT WORKSPACE ==================== */}
          {activeTab === 'search' ? (
            <div className="flex-1 min-h-0 flex flex-col lg:flex-row w-full overflow-hidden">
              {/* ==================== LEFT / HUB PANE (FULL WIDTH HUB ↔ TRUE 50% EDGE-TO-EDGE FILTER COLUMN) ==================== */}
              <motion.div
                layout
                transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                className={`relative flex flex-col min-h-0 overflow-hidden ${
                  isResultsOpen
                    ? isResultsExpanded
                      ? 'hidden'
                      : 'hidden lg:flex lg:w-1/2 h-full border-r border-ds-ink/12'
                    : 'flex-1 w-full h-full'
                }`}
              >
                {!isResultsOpen ? (
                  /* ── MODE A: FULL-VIEWPORT IMAGE 1 HERO HUB ── */
                  <>
                    {renderModeSwitcherBar(false)}
                    <div
                      data-scroll-area
                      className="mr-scroll flex-1 min-h-0 overflow-y-auto px-5 sm:px-10 py-6 sm:py-8 pb-24"
                    >
                      <div className="relative w-full max-w-[1200px] mx-auto min-h-full flex flex-col justify-center gap-8 sm:gap-10">
                        {/* Subtle Arched Luminous Horizon Glow */}
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[min(92%,880px)] h-[240px] rounded-full opacity-55 ds-horizon-glow"
                        />

                        {/* Hero Centerpiece: Slide Search Title + Search Pill + Recent Searches */}
                        <div className="relative z-10 flex flex-col items-center gap-4 sm:gap-5">
                          <div className="flex flex-col items-center gap-1.5 text-center">
                            <div className="flex items-center gap-2.5">
                              <DSeekerHeroOrb size={36} />
                              <h1 className="font-display text-2xl sm:text-[30px] font-bold tracking-tight text-ds-ink">
                                장표 검색
                              </h1>
                            </div>
                            <p className="text-xs sm:text-[13px] text-ds-ink/65 break-keep">
                              자연어 질문 또는 상세 필터로 필요한 장표를 빠르게 찾아 합본할 수 있습니다.
                            </p>
                          </div>

                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              runAiSearch();
                            }}
                            className="w-full max-w-[760px] flex items-center gap-2 p-1.5 pl-4 sm:pl-5 rounded-full ds-search-bar"
                          >
                            <Search className="w-4 h-4 sm:w-5 sm:h-5 ds-accent-icon opacity-80 shrink-0" />
                            <input
                              ref={aiSearchInputRef}
                              type="text"
                              value={aiQueryInput}
                              onChange={(e) => setAiQueryInput(e.target.value)}
                              placeholder="찾고 싶은 장표를 말로 물어보세요. (예: 2023년 국세청 관제)"
                              className="flex-1 min-w-0 bg-transparent text-xs sm:text-sm text-ds-ink placeholder:text-ds-ink/50 focus:outline-none py-2"
                            />
                            {aiQueryInput && (
                              <button
                                type="button"
                                onClick={() => {
                                  setAiQueryInput('');
                                  setCommittedAiQuery('');
                                }}
                                aria-label="검색어 지우기"
                                className="p-1.5 text-ds-ink/45 hover:text-ds-ink cursor-pointer shrink-0"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                            <button
                              type="submit"
                              className="px-6 sm:px-7 py-2 sm:py-2.5 rounded-full ds-btn-accent text-xs sm:text-sm font-bold active:scale-[0.98] cursor-pointer shrink-0 shadow-sm whitespace-nowrap"
                            >
                              검색
                            </button>
                          </form>

                          <div className="w-full max-w-[820px] flex flex-wrap items-center justify-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-ds-ink/65 mr-1">
                              <Clock className="w-3.5 h-3.5 ds-accent-icon opacity-75" />
                              <span>최근 검색</span>
                            </span>
                            {recentSearches.slice(0, 5).map((item) => (
                              <button
                                key={item}
                                type="button"
                                onClick={() => runAiSearch(item)}
                                className="px-3 py-1 rounded-full ds-btn-ghost text-[11.5px] cursor-pointer whitespace-nowrap"
                              >
                                {item}
                              </button>
                            ))}
                            {hasSearchedOnce && (
                              <button
                                type="button"
                                onClick={() => openSplitResults()}
                                className="px-3 py-1 rounded-full ds-btn-soft text-[11.5px] font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <span>검색 결과 다시 보기 ({searchResults.length}장)</span>
                                <ChevronLeft className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {/* 4-Column Compact Functional Feature Cards Grid (Zero Decorative Wireframe Slop) */}
                        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 items-stretch">
                          {/* Card 1: 이렇게 물어보세요 */}
                          <section className="ds-surface-card ds-surface-static rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 text-ds-ink">
                            <div className="flex flex-col gap-1.5">
                              <button
                                type="button"
                                onClick={() => runAiSearch(EXAMPLE_QUERY_SETS[exampleSetIdx][0])}
                                className="flex items-center justify-between gap-2 text-left group cursor-pointer"
                              >
                                <span className="flex items-center gap-2 font-display text-[14.5px] font-bold text-ds-ink">
                                  <MessageSquare className="w-4 h-4 ds-accent-icon shrink-0" />
                                  <span>이렇게 물어보세요</span>
                                </span>
                                <ArrowRight className="w-4 h-4 text-ds-ink/50 group-hover:text-ds-ink group-hover:translate-x-0.5 transition-all shrink-0" />
                              </button>
                              <p className="text-[11.5px] text-ds-ink/65 leading-relaxed break-keep">
                                자연어 질문 예시를 눌러 원하는 장표를 바로 찾아보세요.
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {EXAMPLE_QUERY_SETS[exampleSetIdx].slice(0, 3).map((prompt) => (
                                <button
                                  key={prompt}
                                  type="button"
                                  onClick={() => runAiSearch(prompt)}
                                  className="px-2.5 py-1.5 rounded-xl bg-ds-ink/[0.06] hover:bg-ds-ink/[0.14] border border-ds-border-subtle text-[11px] text-ds-ink/90 hover:text-ds-ink transition-colors cursor-pointer text-left break-keep"
                                >
                                  {prompt}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() =>
                                  setExampleSetIdx(
                                    (prev) => (prev + 1) % EXAMPLE_QUERY_SETS.length
                                  )
                                }
                                className="px-2.5 py-1.5 rounded-xl ds-btn-soft text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                              >
                                다른 예시
                              </button>
                            </div>
                          </section>

                          {/* Card 2: 상세 필터 · 직접검색 */}
                          <section className="ds-surface-card ds-surface-static rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 text-ds-ink">
                            <div className="flex flex-col gap-1.5">
                              <button
                                type="button"
                                onClick={() => setShowHubDirectSearch((p) => !p)}
                                className="flex items-center justify-between gap-2 text-left group cursor-pointer"
                              >
                                <span className="flex items-center gap-2 font-display text-[14.5px] font-bold text-ds-ink">
                                  <SlidersHorizontal className="w-4 h-4 ds-accent-icon shrink-0" />
                                  <span>상세 필터 · 직접검색</span>
                                </span>
                                <ArrowRight className="w-4 h-4 text-ds-ink/50 group-hover:text-ds-ink group-hover:translate-x-0.5 transition-all shrink-0" />
                              </button>
                              <p className="text-[11.5px] text-ds-ink/65 leading-relaxed break-keep">
                                유형·장비·연도 조건으로 필요한 자료를 정확히 좁혀 검색하세요.
                              </p>
                            </div>

                            {showHubDirectSearch && (
                              <div className="flex flex-col gap-2">
                                <input
                                  type="text"
                                  value={keywordInput}
                                  onChange={(e) => setKeywordInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      runDetailSearch();
                                    }
                                  }}
                                  placeholder="키워드 직접 입력 (예: NMS 연동)"
                                  className="w-full h-8 rounded-lg ds-input px-2.5 text-[11px] text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                                />
                                <input
                                  type="text"
                                  value={fileNameFilter}
                                  onChange={(e) => setFileNameFilter(e.target.value)}
                                  placeholder="파일명 필터 (선택)"
                                  className="w-full h-8 rounded-lg ds-input px-2.5 text-[11px] text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                                />
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={runDetailSearch}
                                    className="flex-1 h-8 rounded-lg ds-btn-accent text-[11px] font-bold cursor-pointer"
                                  >
                                    필터 적용 검색
                                  </button>
                                  <button
                                    type="button"
                                    onClick={handleAutoPickTopSlides}
                                    className="h-8 px-2.5 rounded-lg ds-btn-ghost text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                                  >
                                    <Sparkles className="w-3 h-3" />
                                    <span>자동담기</span>
                                  </button>
                                </div>
                              </div>
                            )}

                            <div className="grid grid-cols-2 gap-2">
                              <DSDropdown
                                ariaLabel="장표 유형 필터"
                                value={slideType}
                                onChange={(val) =>
                                  setSlideType(val as '전체' | SlideType)
                                }
                                options={SLIDE_TYPES.map((t) => ({
                                  value: t.id,
                                  label: t.label,
                                }))}
                                className="w-full h-9 text-[11.5px]"
                              />

                              <DSDropdown
                                ariaLabel="장비 필터"
                                value={equipment}
                                onChange={(val) =>
                                  setEquipment(val as '전체' | SlideEquipment)
                                }
                                options={SLIDE_EQUIPMENTS.map((eq) => ({
                                  value: eq,
                                  label: eq === '전체' ? '장비 전체' : eq,
                                }))}
                                className="w-full h-9 text-[11.5px]"
                              />

                              <DSDropdown
                                ariaLabel="연도 필터"
                                value={yearFilter === '전체' ? '전체' : String(yearFilter)}
                                onChange={(val) =>
                                  setYearFilter(val === '전체' ? '전체' : Number(val))
                                }
                                options={SLIDE_YEARS.map((y) => ({
                                  value: String(y),
                                  label: y === '전체' ? '연도 전체' : `${y}년`,
                                }))}
                                className="w-full h-9 text-[11.5px]"
                              />

                              <DSDropdown
                                ariaLabel="표시 개수"
                                value={resultLimit}
                                onChange={setResultLimit}
                                options={[
                                  { value: 12, label: '12개' },
                                  { value: 24, label: '24개' },
                                  { value: 999, label: '전체' },
                                ]}
                                className="w-full h-9 text-[11.5px]"
                              />
                            </div>
                          </section>

                          {/* Card 3: 추천 검색어 */}
                          <section className="ds-surface-card ds-surface-static rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 text-ds-ink">
                            <div className="flex flex-col gap-1.5">
                              <button
                                type="button"
                                onClick={() => runAiSearch(RECOMMENDED_KEYWORDS[0])}
                                className="flex items-center justify-between gap-2 text-left group cursor-pointer"
                              >
                                <span className="flex items-center gap-2 font-display text-[14.5px] font-bold text-ds-ink">
                                  <Tag className="w-4 h-4 ds-accent-icon shrink-0" />
                                  <span>추천 검색어</span>
                                </span>
                                <ArrowRight className="w-4 h-4 text-ds-ink/50 group-hover:text-ds-ink group-hover:translate-x-0.5 transition-all shrink-0" />
                              </button>
                              <p className="text-[11.5px] text-ds-ink/65 leading-relaxed break-keep">
                                자주 찾는 주제를 선택하면 즉시 장표를 검색합니다.
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5">
                              {(showAllRecommended
                                ? RECOMMENDED_KEYWORDS
                                : RECOMMENDED_KEYWORDS.slice(0, 6)
                              ).map((kw) => (
                                <button
                                  key={kw}
                                  type="button"
                                  onClick={() => runAiSearch(kw)}
                                  className="px-2.5 py-1.5 rounded-xl bg-ds-ink/[0.06] hover:bg-ds-ink/[0.14] border border-ds-border-subtle text-[11px] text-ds-ink/85 hover:text-ds-ink transition-colors cursor-pointer whitespace-nowrap"
                                >
                                  {kw}
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => setShowAllRecommended((p) => !p)}
                                aria-label="추천 검색어 더보기"
                                className="px-2.5 py-1.5 rounded-xl ds-btn-soft text-[11px] font-semibold cursor-pointer whitespace-nowrap"
                              >
                                {showAllRecommended ? '접기' : '더보기'}
                              </button>
                            </div>
                          </section>

                          {/* Card 4: 내 자료 추가 */}
                          <section className="ds-surface-card ds-surface-static rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 text-ds-ink">
                            <div className="flex flex-col gap-1.5">
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="flex items-center justify-between gap-2 text-left group cursor-pointer"
                              >
                                <span className="flex items-center gap-2 font-display text-[14.5px] font-bold text-ds-ink">
                                  <FolderOpen className="w-4 h-4 ds-accent-icon shrink-0" />
                                  <span>내 자료 추가</span>
                                </span>
                                <ArrowRight className="w-4 h-4 text-ds-ink/50 group-hover:text-ds-ink group-hover:translate-x-0.5 transition-all shrink-0" />
                              </button>
                              <p className="text-[11.5px] text-ds-ink/65 leading-relaxed break-keep">
                                보유 중인 PPT·PDF·문서 파일을 추가해 함께 검색할 수 있습니다.
                              </p>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="flex-1 min-w-0 h-9 rounded-xl ds-input px-2.5 text-left text-[11px] flex items-center gap-1.5 truncate cursor-pointer hover:border-ds-border-accent transition-colors"
                              >
                                <FilePlus2 className="w-3.5 h-3.5 ds-accent-icon opacity-85 shrink-0" />
                                <span className="truncate text-ds-ink/85">
                                  {pendingFiles.length > 0
                                    ? pendingFiles.map((f) => f.name).join(', ')
                                    : 'PPT/PDF/문서 파일 선택'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={handleAddUserFiles}
                                disabled={pendingFiles.length === 0}
                                className="h-9 px-3 rounded-xl ds-btn-accent disabled:opacity-40 text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
                              >
                                <Plus className="w-3.5 h-3.5" />
                                <span>추가</span>
                              </button>
                            </div>
                          </section>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  /* ── MODE B LEFT 50% PANE: FLAT EDITORIAL FILTER COLUMN (NO BOX-IN-BOX!) ── */
                  <div
                    data-scroll-area
                    className="mr-scroll flex-1 min-h-0 overflow-y-auto px-7 sm:px-10 xl:px-14 py-6 pb-24 flex flex-col"
                  >
                    {/* Anchored Mode Switcher + Close right inside Left 50% */}
                    {renderModeSwitcherBar(true)}

                    {/* Title + Search Bar */}
                    <div className="py-6 border-b border-ds-ink/10 flex flex-col gap-4">
                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <DSeekerHeroOrb size={30} />
                          <h1 className="font-display text-xl font-bold tracking-tight text-ds-ink">
                            장표 검색
                          </h1>
                        </div>
                        <span className="text-xs text-ds-ink/45 tabular-nums">
                          전체 {slides.length}장
                        </span>
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          runAiSearch();
                        }}
                        className="flex items-center gap-2 p-1.5 pl-4 rounded-full ds-search-bar"
                      >
                        <Search className="w-4 h-4 ds-accent-icon opacity-80 shrink-0" />
                        <input
                          ref={aiSearchInputRef}
                          type="text"
                          value={aiQueryInput}
                          onChange={(e) => setAiQueryInput(e.target.value)}
                          placeholder="찾고 싶은 장표를 말로 물어보세요..."
                          className="flex-1 min-w-0 bg-transparent text-xs sm:text-[13px] text-ds-ink placeholder:text-ds-ink/45 focus:outline-none py-1.5"
                        />
                        {aiQueryInput && (
                          <button
                            type="button"
                            onClick={() => {
                              setAiQueryInput('');
                              setCommittedAiQuery('');
                            }}
                            className="p-1 text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="submit"
                          className="px-4 py-1.5 rounded-full ds-btn-accent text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
                        >
                          검색
                        </button>
                      </form>
                    </div>

                    {/* Active Filters Summary Row (Clean Hairline Section like Urban Outfitters) */}
                    <div className="py-5 border-b border-ds-ink/10 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-ds-ink/75">현재 적용된 조건</span>
                        {activeFilterSummary.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setSlideType('전체');
                              setEquipment('전체');
                              setYearFilter('전체');
                              setCommittedKeyword('');
                              setKeywordInput('');
                              setFileNameFilter('');
                              setSimilarToId(null);
                            }}
                            className="text-[11px] ds-accent-text hover:underline underline-offset-2 cursor-pointer"
                          >
                            초기화
                          </button>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full ds-accent-badge text-xs font-medium max-w-full truncate">
                          {activeQueryBadge}
                        </span>
                        <span className="text-[11.5px] text-ds-ink/50 tabular-nums">
                          · 최대 {resultLimit >= 999 ? '전체' : `${resultLimit}개`}
                        </span>
                        {activeFilterSummary.map((item) => (
                          <button
                            key={item.label}
                            type="button"
                            onClick={item.onClear}
                            className="px-2.5 py-1 rounded-full ds-btn-ghost text-[11px] flex items-center gap-1.5 cursor-pointer"
                          >
                            <span className="truncate max-w-[160px]">{item.label}</span>
                            <X className="w-3 h-3 shrink-0 opacity-75" />
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Folded Hairline Accordion 1: 상세 필터 · 직접검색 */}
                    <div className="border-b border-ds-ink/10">
                      <button
                        type="button"
                        onClick={() => toggleLeftAccordion('filter')}
                        className="w-full py-4 flex items-center justify-between gap-2 text-left hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 text-[13px] font-semibold text-ds-ink">
                          <SlidersHorizontal className="w-4 h-4 ds-accent-icon shrink-0" />
                          <span>상세 필터 · 직접검색</span>
                        </span>
                        <span className="flex items-center gap-2 text-[11.5px] text-ds-ink/50">
                          <span>
                            {activeFilterSummary.length > 0
                              ? `${activeFilterSummary.length}개 적용`
                              : '전체'}
                          </span>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${
                              openLeftAccordions.filter ? 'rotate-180' : ''
                            }`}
                          />
                        </span>
                      </button>

                      {openLeftAccordions.filter && (
                        <div className="pb-5 flex flex-col gap-3">
                          <input
                            type="text"
                            value={keywordInput}
                            onChange={(e) => setKeywordInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                runDetailSearch();
                              }
                            }}
                            placeholder="키워드로 바로 검색 (예: NMS 연동)"
                            className="w-full h-9 rounded-xl ds-input px-3 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                          />

                          <div className="grid grid-cols-2 gap-2.5">
                            <DSDropdown
                              ariaLabel="장표 유형 필터"
                              value={slideType}
                              onChange={(val) =>
                                setSlideType(val as '전체' | SlideType)
                              }
                              options={SLIDE_TYPES.map((t) => ({
                                value: t.id,
                                label: t.label,
                              }))}
                              className="w-full h-9"
                            />

                            <DSDropdown
                              ariaLabel="장비 필터"
                              value={equipment}
                              onChange={(val) =>
                                setEquipment(val as '전체' | SlideEquipment)
                              }
                              options={SLIDE_EQUIPMENTS.map((eq) => ({
                                value: eq,
                                label: eq === '전체' ? '장비 전체' : eq,
                              }))}
                              className="w-full h-9"
                            />

                            <DSDropdown
                              ariaLabel="연도 필터"
                              value={yearFilter === '전체' ? '전체' : String(yearFilter)}
                              onChange={(val) =>
                                setYearFilter(val === '전체' ? '전체' : Number(val))
                              }
                              options={SLIDE_YEARS.map((y) => ({
                                value: String(y),
                                label: y === '전체' ? '연도 전체' : `${y}년`,
                              }))}
                              className="w-full h-9"
                            />

                            <DSDropdown
                              ariaLabel="표시 개수"
                              value={resultLimit}
                              onChange={setResultLimit}
                              options={[
                                { value: 12, label: '12개' },
                                { value: 24, label: '24개' },
                                { value: 999, label: '전체' },
                              ]}
                              className="w-full h-9"
                            />
                          </div>

                          <input
                            type="text"
                            value={fileNameFilter}
                            onChange={(e) => setFileNameFilter(e.target.value)}
                            placeholder="파일명 필터 (선택)"
                            className="w-full h-9 rounded-xl ds-input px-3 text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
                          />

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={runDetailSearch}
                              className="flex-1 h-9 rounded-xl ds-btn-solid text-xs font-bold cursor-pointer"
                            >
                              검색 적용
                            </button>
                            <button
                              type="button"
                              onClick={handleAutoPickTopSlides}
                              className="h-9 px-3.5 rounded-xl ds-btn-ghost text-xs font-medium flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>자동담기</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Folded Hairline Accordion 2: 이렇게 물어보세요 */}
                    <div className="border-b border-ds-ink/10">
                      <button
                        type="button"
                        onClick={() => toggleLeftAccordion('examples')}
                        className="w-full py-4 flex items-center justify-between gap-2 text-left hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 text-[13px] font-semibold text-ds-ink">
                          <MessageSquare className="w-4 h-4 ds-accent-icon shrink-0" />
                          <span>이렇게 물어보세요</span>
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-ds-ink/50 transition-transform ${
                            openLeftAccordions.examples ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {openLeftAccordions.examples && (
                        <div className="pb-5 flex flex-wrap gap-2">
                          {EXAMPLE_QUERY_SETS[exampleSetIdx].map((prompt) => (
                            <button
                              key={prompt}
                              type="button"
                              onClick={() => runAiSearch(prompt)}
                              className="px-3 py-1.5 rounded-full ds-btn-ghost text-xs cursor-pointer"
                            >
                              {prompt}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() =>
                              setExampleSetIdx(
                                (prev) => (prev + 1) % EXAMPLE_QUERY_SETS.length
                              )
                            }
                            className="px-2.5 py-1.5 text-xs font-semibold ds-accent-text hover:underline cursor-pointer"
                          >
                            다른 예시
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Folded Hairline Accordion 3: 추천 검색어 */}
                    <div className="border-b border-ds-ink/10">
                      <button
                        type="button"
                        onClick={() => toggleLeftAccordion('recommended')}
                        className="w-full py-4 flex items-center justify-between gap-2 text-left hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 text-[13px] font-semibold text-ds-ink">
                          <Tag className="w-4 h-4 ds-accent-icon shrink-0" />
                          <span>추천 검색어</span>
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-ds-ink/50 transition-transform ${
                            openLeftAccordions.recommended ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {openLeftAccordions.recommended && (
                        <div className="pb-5 flex flex-wrap gap-2">
                          {RECOMMENDED_KEYWORDS.map((kw) => (
                            <button
                              key={kw}
                              type="button"
                              onClick={() => runAiSearch(kw)}
                              className={`px-3 py-1.5 rounded-full text-xs transition-colors cursor-pointer ${
                                committedAiQuery === kw
                                  ? 'ds-btn-solid font-semibold'
                                  : 'ds-btn-ghost'
                              }`}
                            >
                              {kw}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Folded Hairline Accordion 4: 최근 검색 */}
                    <div className="border-b border-ds-ink/10">
                      <button
                        type="button"
                        onClick={() => toggleLeftAccordion('recent')}
                        className="w-full py-4 flex items-center justify-between gap-2 text-left hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 text-[13px] font-semibold text-ds-ink">
                          <Clock className="w-4 h-4 ds-accent-icon shrink-0" />
                          <span>최근 검색 ({recentSearches.length})</span>
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-ds-ink/50 transition-transform ${
                            openLeftAccordions.recent ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {openLeftAccordions.recent && (
                        <div className="pb-5 flex flex-wrap gap-2">
                          {recentSearches.map((item) => (
                            <button
                              key={item}
                              type="button"
                              onClick={() => runAiSearch(item)}
                              className="px-3 py-1.5 rounded-full ds-btn-ghost text-xs cursor-pointer"
                            >
                              {item}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Folded Hairline Accordion 5: 내 자료 추가 */}
                    <div className="border-b border-ds-ink/10">
                      <button
                        type="button"
                        onClick={() => toggleLeftAccordion('upload')}
                        className="w-full py-4 flex items-center justify-between gap-2 text-left hover:opacity-90 transition-opacity cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5 text-[13px] font-semibold text-ds-ink">
                          <FolderOpen className="w-4 h-4 ds-accent-icon shrink-0" />
                          <span>내 자료 추가</span>
                        </span>
                        <ChevronDown
                          className={`w-4 h-4 text-ds-ink/50 transition-transform ${
                            openLeftAccordions.upload ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {openLeftAccordions.upload && (
                        <div className="pb-5 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => fileInputRef.current?.click()}
                            className="flex-1 min-w-0 h-9 rounded-xl bg-ds-ink/[0.07] hover:bg-ds-ink/[0.14] border border-ds-ink/16 px-3 text-left text-xs text-ds-ink/80 flex items-center gap-2 truncate cursor-pointer"
                          >
                            <FilePlus2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">
                              {pendingFiles.length > 0
                                ? pendingFiles.map((f) => f.name).join(', ')
                                : 'PPT/PDF/문서 파일 선택'}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={handleAddUserFiles}
                            disabled={pendingFiles.length === 0}
                            className="h-9 px-4 rounded-xl ds-btn-solid disabled:opacity-40 text-xs font-bold cursor-pointer shrink-0"
                          >
                            + 추가
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ==================== EXCEL-STYLE FAVORITES SHEET TABS (STRICTLY INSIDE SEARCH PANE) ==================== */}
                <FavoritesSheetDock
                  slides={slides}
                  folders={favoriteFolders}
                  favoriteMap={favoriteMap}
                  openFolderId={openFavoriteFolderId}
                  onChangeOpenFolderId={setOpenFavoriteFolderId}
                  onCreateFolder={handleCreateFavoriteFolder}
                  onDeleteFolder={handleDeleteFavoriteFolder}
                  onRemoveFavorite={toggleFavoriteSlide}
                  onMoveFavoriteToFolder={handleMoveFavoriteToFolder}
                  selectedSlideIds={selectedSlideIds}
                  onToggleSlideSelection={toggleSlideSelection}
                  onSelectFolderSlides={handleSelectFolderSlides}
                  onPreviewSlide={setPreviewSlide}
                  reserveRightCartSpace={!isResultsOpen}
                />
              </motion.div>

              {/* ==================== RIGHT CATALOG PANE (DEFAULT 50% SPLIT ↔ EXPANDED 100% FULL WIDTH) ==================== */}
              <AnimatePresence>
                {isResultsOpen && (
                  <motion.section
                    key="slide-catalog-pane"
                    initial={{ x: '100%', opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    exit={{ x: '100%', opacity: 0 }}
                    transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                    className={`relative z-20 h-full ds-pane-results overflow-visible flex flex-col transition-[width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                      isResultsExpanded ? 'w-full' : 'w-full lg:w-1/2'
                    }`}
                  >
                    {/* Top Mode Switcher Bar (shown when results are expanded to full width, or on mobile) */}
                    <div
                      className={
                        isResultsExpanded
                          ? 'block shrink-0'
                          : 'block lg:hidden shrink-0'
                      }
                    >
                      {renderModeSwitcherBar(false)}
                    </div>

                    {/* Body Container (overflow-visible so left-edge expand handle protrudes cleanly outward over divider) */}
                    <div className="relative flex-1 min-h-0 flex flex-col overflow-visible">
                      {/* Outward-Protruding Left Arrow Handle (Split 50/50 -> Expand 100%) / Inward Right Arrow Handle (Expanded 100% -> Split 50/50) */}
                      <button
                        type="button"
                        onClick={() => setIsResultsExpanded((prev) => !prev)}
                        aria-expanded={isResultsExpanded}
                        aria-label={
                          isResultsExpanded
                            ? '결과 접기 (검색과 반반 보기)'
                            : '결과 펼치기 (결과 전체 화면)'
                        }
                        title={
                          isResultsExpanded
                            ? '반반 레이아웃(검색+결과)으로 돌아가기'
                            : '결과 화면 전체로 펼치기'
                        }
                        className={`hidden lg:flex absolute left-0 bottom-6 z-30 group transition-all duration-300 cursor-pointer flex-col items-center gap-1.5 shadow-lg ${
                          isResultsExpanded
                            ? 'translate-x-0 rounded-r-xl pl-1.5 pr-2 py-2.5 border border-l-0 ds-btn-accent border-transparent'
                            : '-translate-x-full rounded-l-xl pl-2 pr-1.5 py-2.5 border border-r-0 ds-bookmark-idle hover:brightness-110'
                        }`}
                      >
                        {isResultsExpanded ? (
                          <ChevronRight className="w-4 h-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                        ) : (
                          <ChevronLeft className="w-4 h-4 ds-accent-icon shrink-0 transition-transform group-hover:-translate-x-0.5" />
                        )}
                        <span className="[writing-mode:vertical-rl] text-[10.5px] font-bold tracking-wider leading-none">
                          {isResultsExpanded ? '결과 접기' : '결과 펼치기'}
                        </span>
                      </button>

                      {/* Inner Clipped Viewport */}
                      <div className="relative flex-1 min-h-0 overflow-hidden flex flex-col">
                        {/* Floating Translucent Image-3 Header Bar (ONLY this hides on scroll-down, slides back on scroll-up!) */}
                        <div
                          className={`absolute top-0 inset-x-0 z-20 px-5 sm:px-7 py-3.5 ds-floating-header transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                            isCatalogHeaderHidden
                              ? '-translate-y-full opacity-0 pointer-events-none'
                              : 'translate-y-0 opacity-100'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2.5">
                            {/* Left: Image 3 Metadata Line + Helper Caption */}
                            <div className="flex flex-col gap-0.5 min-w-0">
                              <div className="flex flex-wrap items-baseline gap-1.5 text-xs sm:text-[13.5px]">
                                <span className="font-bold text-ds-ink tabular-nums">
                                  {searchResults.length}개 장표
                                </span>
                                <span className="text-ds-ink/55 tabular-nums">
                                  · {uniqueFileCount}개 파일
                                </span>
                                <span className="ds-accent-text font-medium truncate max-w-[200px] sm:max-w-[280px]">
                                  · &apos;{activeQueryBadge}&apos;
                                </span>
                                {(similarToId || fileNameFilter) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setSimilarToId(null);
                                      setFileNameFilter('');
                                    }}
                                    className="text-[11px] ds-accent-text hover:underline cursor-pointer"
                                  >
                                    조건 해제
                                  </button>
                                )}
                              </div>
                              <span className="text-[10.5px] text-ds-ink/55 leading-snug truncate">
                                썸네일 클릭 = 크게 보기 · 원하는 장표의 &apos;담기&apos;를 눌러 장바구니에서 PPT로 내보낼 수 있습니다.
                              </span>
                            </div>

                            {/* Right: Controls (Desktop 결과 접기 removed; mobile-only back to filters preserved) */}
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  setIsResultsOpen(false);
                                  setIsResultsExpanded(false);
                                  setIsCatalogHeaderHidden(false);
                                }}
                                title="검색 조건 입력 화면으로 이동"
                                className="flex lg:hidden px-3 py-1.5 rounded-full ds-btn-ghost text-[11px] font-semibold items-center gap-1 cursor-pointer whitespace-nowrap"
                              >
                                <ChevronLeft className="w-3.5 h-3.5" />
                                <span>검색 조건</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  setSortBy((prev) =>
                                    prev === 'relevance' ? 'latest' : 'relevance'
                                  )
                                }
                                className="px-3 py-1.5 rounded-full ds-btn-solid text-[11px] font-bold cursor-pointer whitespace-nowrap"
                              >
                                {sortBy === 'relevance' ? '적합도순' : '최신순'}
                              </button>

                              <button
                                type="button"
                                onClick={() => setGroupByFile((p) => !p)}
                                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                  groupByFile ? 'ds-btn-accent' : 'ds-btn-ghost'
                                }`}
                              >
                                파일별 묶기
                              </button>
                            </div>
                          </div>
                        </div>

                        {/* Pure Full-Height Scrollable Slide Catalog Viewport */}
                        <div
                          ref={resultsScrollRef}
                          data-scroll-area
                          onScroll={handleCatalogScroll}
                          className={`mr-scroll flex-1 min-h-0 overflow-y-auto pr-5 sm:pr-7 pt-[92px] sm:pt-[80px] pb-24 ${
                            isResultsExpanded
                              ? 'pl-5 sm:pl-7 lg:pl-14'
                              : 'pl-5 sm:pl-7'
                          }`}
                        >
                          {searchResults.length === 0 ? (
                            <div className="py-24 text-center flex flex-col items-center gap-3 text-ds-ink/65">
                              <Search className="w-8 h-8 text-ds-ink/30" />
                              <p className="text-sm font-medium">
                                조건에 맞는 장표가 없습니다.
                              </p>
                              <button
                                type="button"
                                onClick={() => {
                                  setSlideType('전체');
                                  setEquipment('전체');
                                  setYearFilter('전체');
                                  setFileNameFilter('');
                                  setSimilarToId(null);
                                  setCommittedAiQuery('');
                                  setAiQueryInput('');
                                }}
                                className="px-4 py-2 rounded-full ds-btn-solid text-xs font-semibold cursor-pointer"
                              >
                                전체 장표 보기
                              </button>
                            </div>
                          ) : groupByFile ? (
                            <div className="flex flex-col gap-6">
                              {groupedByFile.map(([fileName, groupSlides]) => (
                                <div key={fileName} className="flex flex-col gap-3">
                                  <div className="flex items-center gap-2 text-xs text-ds-ink/90 font-semibold pb-1.5 border-b border-ds-ink/10">
                                    <FolderOpen className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                                    <span className="truncate">{fileName}</span>
                                    <span className="text-[11px] text-ds-ink/50 tabular-nums shrink-0">
                                      ({groupSlides.length}장)
                                    </span>
                                  </div>
                                  <div
                                    className={`grid gap-3.5 ${
                                      isResultsExpanded
                                        ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                                        : 'grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3'
                                    }`}
                                  >
                                    {groupSlides.map(renderSlideCard)}
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div
                              className={`grid gap-3.5 ${
                                isResultsExpanded
                                  ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
                                  : 'grid-cols-1 sm:grid-cols-2 2xl:grid-cols-3'
                              }`}
                            >
                              {searchResults.map(renderSlideCard)}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </motion.section>
                )}
              </AnimatePresence>
            </div>
          ) : (
            /* ==================== TAB 2: 제안서 생성 (EDGE-TO-EDGE HUB ↔ 50/50 SPLIT) ==================== */
            <ProposalGeneratorTab
              slides={slides}
              selectedSlideIds={selectedSlideIds}
              onChangeSelectedSlideIds={onChangeSelectedSlideIds}
              onAddUserSlides={onAddUserSlides}
              onPreviewSlide={setPreviewSlide}
              onNotify={showToast}
              onRegisterProposalDoc={onRegisterProposalDoc}
              defaultPermissionLevel={defaultPermissionLevel}
              renderTopNav={renderModeSwitcherBar}
            />
          )}

          {/* ==================== FLOATING HORIZONTAL EXPANDABLE DOCK (담은 장표 — ONLY IN 장표 검색 TAB) ==================== */}
          <AnimatePresence>
            {activeTab === 'search' && (
              <motion.div
                key="floating-slide-tray"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 18 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                className="fixed bottom-4 sm:bottom-5 right-4 sm:right-6 z-[70] flex justify-end pointer-events-none"
              >
                <motion.div
                  layout
                  transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
                  className={`pointer-events-auto ds-dock flex items-center text-ds-ink overflow-hidden ${
                    isTrayExpanded
                      ? 'w-[calc(100vw-2rem)] sm:w-[calc(100vw-3rem)] max-w-[1360px] rounded-2xl sm:rounded-3xl px-4 sm:px-6 py-2.5 sm:py-3 gap-3 sm:gap-4'
                      : 'rounded-full px-3.5 sm:px-4 py-2.5 gap-2'
                  }`}
                >
                  {/* Toggle Trigger (담은 장표 N장 — click to expand/collapse horizontally) */}
                  <button
                    type="button"
                    onClick={() => setIsTrayExpanded((prev) => !prev)}
                    aria-expanded={isTrayExpanded}
                    title={isTrayExpanded ? '담은 장표 바 접기' : '담은 장표 가로로 펼치기'}
                    className="flex items-center gap-2 py-0.5 px-1 rounded-full hover:bg-ds-ink/10 transition-colors cursor-pointer shrink-0"
                  >
                    {!isTrayExpanded && (
                      <ChevronLeft className="w-4 h-4 ds-accent-icon shrink-0" />
                    )}
                    <Layers className="w-4 h-4 ds-accent-icon shrink-0" />
                    <span className="text-xs sm:text-[13.5px] font-bold whitespace-nowrap tabular-nums">
                      담은 장표{' '}
                      <span className={selectedSlides.length > 0 ? 'ds-accent-text' : 'text-ds-ink/60'}>
                        {selectedSlides.length}장
                      </span>
                    </span>
                  </button>

                  {/* Horizontally Expanded Content: Full Thumbnail Strip + PPT Export + Clear + Collapse */}
                  <AnimatePresence initial={false}>
                    {isTrayExpanded && (
                      <motion.div
                        key="tray-expanded-body"
                        initial={{ opacity: 0, x: 18 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 18 }}
                        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                        className="flex-1 min-w-0 flex items-center gap-3 sm:gap-4"
                      >
                        {/* Middle Horizontal Scrollable Thumbnails */}
                        <div className="flex-1 min-w-0 flex items-center gap-2 overflow-x-auto mr-scroll py-0.5">
                          {selectedSlides.length === 0 ? (
                            <span className="text-xs text-ds-ink/50 truncate">
                              아직 담은 장표가 없습니다. 원하는 장표의 &apos;담기&apos;를 눌러 추가해 보세요.
                            </span>
                          ) : (
                            selectedSlides.map((slide, idx) => (
                              <div
                                key={slide.id}
                                className="relative group w-[66px] sm:w-[78px] aspect-[16/10] rounded-lg overflow-hidden bg-paper-bg border border-ds-ink/35 shadow-sm shrink-0 transition-colors"
                              >
                                <button
                                  type="button"
                                  onClick={() => setPreviewSlide(slide)}
                                  title={`${idx + 1}. ${slide.title} (클릭하여 크게 보기)`}
                                  className="w-full h-full block cursor-pointer"
                                >
                                  <SlideThumbnailSvg slide={slide} />
                                </button>

                                {/* Slide Index Badge */}
                                <span className="pointer-events-none absolute top-0.5 left-0.5 px-1 py-[1px] rounded bg-ds-base/80 text-[9px] font-bold text-ds-ink/95 tabular-nums leading-none">
                                  {idx + 1}
                                </span>

                                {/* Quick Remove on Hover */}
                                <button
                                  type="button"
                                  onClick={() => toggleSlideSelection(slide.id)}
                                  aria-label={`${slide.title} 제거`}
                                  title="제거"
                                  className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-ds-base/90 hover:bg-status-danger text-ds-ink hover:text-white opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity cursor-pointer"
                                >
                                  <X className="w-2.5 h-2.5" />
                                </button>

                                {/* Quick Left/Right Reorder on Hover */}
                                {selectedSlides.length > 1 && (
                                  <div className="absolute inset-x-0.5 bottom-0.5 flex items-center justify-between opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                    <button
                                      type="button"
                                      disabled={idx === 0}
                                      onClick={() => moveSelectedSlide(idx, -1)}
                                      aria-label="왼쪽으로 순서 이동"
                                      title="앞으로 이동"
                                      className="pointer-events-auto w-4 h-4 rounded bg-ds-base/85 hover:bg-ds-solid-bg hover:text-ds-solid-text disabled:opacity-25 text-ds-ink flex items-center justify-center cursor-pointer"
                                    >
                                      <ChevronLeft className="w-2.5 h-2.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === selectedSlides.length - 1}
                                      onClick={() => moveSelectedSlide(idx, 1)}
                                      aria-label="오른쪽으로 순서 이동"
                                      title="뒤로 이동"
                                      className="pointer-events-auto w-4 h-4 rounded bg-ds-base/85 hover:bg-ds-solid-bg hover:text-ds-solid-text disabled:opacity-25 text-ds-ink flex items-center justify-center cursor-pointer"
                                    >
                                      <ChevronRight className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            ))
                          )}
                        </div>

                        {/* Right Action Buttons: PPT로 내보내기 + 비우기 + 접기 */}
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={selectedSlides.length === 0 || isExporting}
                            onClick={() =>
                              handleExportSelectedPptx(
                                selectedSlides,
                                `D-Seeker 선택 장표 (${selectedSlides.length}장)`
                              )
                            }
                            className="px-3.5 sm:px-4 py-2 rounded-xl ds-btn-accent disabled:opacity-40 text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap shadow-sm"
                          >
                            <Upload className="w-3.5 h-3.5 shrink-0" />
                            <span>{isExporting ? '생성 중...' : 'PPT로 내보내기'}</span>
                          </button>

                          <button
                            type="button"
                            disabled={selectedSlides.length === 0}
                            onClick={() => onChangeSelectedSlideIds([])}
                            className="px-3 sm:px-3.5 py-2 rounded-xl bg-ds-ink/12 hover:bg-ds-ink/22 border border-ds-ink/18 disabled:opacity-35 text-xs font-semibold text-ds-ink/90 hover:text-ds-ink flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0 hidden sm:block" />
                            <span>비우기</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setIsTrayExpanded(false)}
                            aria-label="담은 장표 접기"
                            title="접기"
                            className="w-8 h-8 rounded-full bg-ds-ink/10 hover:bg-ds-ink/22 text-ds-ink/80 hover:text-ds-ink flex items-center justify-center transition-colors cursor-pointer shrink-0"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ==================== LARGE SLIDE PREVIEW LIGHTBOX (z-[210]) ==================== */}
          <AnimatePresence>
            {previewSlide && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setPreviewSlide(null)}
                className="fixed inset-0 z-[210] ds-modal-scrim backdrop-blur-md flex items-center justify-center p-2.5 sm:p-4"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  onClick={(e) => e.stopPropagation()}
                  className="mr-glass-card w-full max-w-[820px] max-h-[90dvh] overflow-y-auto mr-scroll rounded-xl sm:rounded-2xl p-3.5 sm:p-5 text-ds-ink flex flex-col gap-3 sm:gap-4"
                >
                  <div className="flex items-start justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0">
                      <h2 className="font-display text-sm sm:text-base font-semibold text-ds-ink leading-snug">
                        {previewSlide.title}
                      </h2>
                      <p className="text-[11px] sm:text-xs text-ds-ink/60 mt-0.5 break-all">
                        {previewSlide.client} · {previewSlide.year} ·{' '}
                        {previewSlide.fileName} (p.{previewSlide.pageNumber})
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPreviewSlide(null)}
                      className="text-ds-ink/65 hover:text-ds-ink cursor-pointer shrink-0 p-1"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <div className="w-full aspect-[16/9] rounded-xl sm:rounded-2xl overflow-hidden bg-paper-bg border border-ds-ink/25 shadow-2xl shrink-0">
                    <SlideThumbnailSvg slide={previewSlide} />
                  </div>

                  <ul className="flex flex-col gap-1 text-[11.5px] sm:text-xs text-ds-ink/80 bg-ds-ink/[0.06] rounded-xl sm:rounded-2xl p-3 sm:p-3.5 border border-ds-ink/12">
                    {previewSlide.bullets.map((b, i) => (
                      <li key={i}>• {b}</li>
                    ))}
                  </ul>

                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        handleExportSelectedPptx(
                          [previewSlide],
                          previewSlide.title,
                          previewSlide.client
                        )
                      }
                      className="flex-1 sm:flex-none justify-center px-3.5 sm:px-4 py-2 rounded-full bg-ds-ink/12 hover:bg-ds-ink/22 text-[11px] sm:text-xs text-ds-ink flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>이 장표만 PPT 다운로드</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleSlideSelection(previewSlide.id)}
                      className="flex-1 sm:flex-none justify-center px-4 sm:px-5 py-2 rounded-full ds-btn-solid text-[11px] sm:text-xs font-semibold cursor-pointer whitespace-nowrap"
                    >
                      {selectedSlideIds.includes(previewSlide.id)
                        ? '담은 장표에서 빼기'
                        : '담은 장표에 추가'}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
