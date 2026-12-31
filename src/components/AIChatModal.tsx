import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowUpRight,
  BellRing,
  Check,
  ChevronRight,
  Clock,
  FileText,
  FolderKanban,
  GripHorizontal,
  History,
  Loader2,
  Maximize2,
  Minimize2,
  MoreVertical,
  Paperclip,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Search,
  Send,
  Shield,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  ArchiveDocument,
  BedroomState,
  PERMISSION_LEVELS,
} from '../types/bedroom';
import { PermissionOrb } from './PermissionOrb';
import {
  RANK_CONFIG_MAP,
  SystemRole,
  UserRank,
} from '../data/users';
import { SystemRoleIcon } from './SystemRoleBadge';
import { DSBadge, DSButton } from './ui/DesignSystem';
import {
  canUserAccessDocument,
  DocumentViewerContext,
} from '../utils/documentAccess';

export type AIChatViewMode = 'mini' | 'popup';

export interface ChatCitation {
  docId: string;
  excerpt: string;
}

export type AgentAlertUrgency = 'normal' | 'urgent';

export interface AgentAlertPayload {
  id: string;
  kind: 'project-admin-assigned' | 'report-overdue';
  urgency?: AgentAlertUrgency;
  projectId: string;
  projectName: string;
  partnerName: string;
  assignedBy: string;
  assignedByRole?: string;
  projectStatus?: string;
  deadlineLabel?: string;
  overdueLabel?: string;
  reportType?: 'weekly' | 'monthly';
  createdAtLabel: string;
}

export interface ChatProjectActionCard {
  kind: 'project-admin-assigned' | 'report-overdue';
  urgency?: AgentAlertUrgency;
  projectId: string;
  projectName: string;
  partnerName: string;
  assignedBy: string;
  assignedByRole?: string;
  projectStatus?: string;
  deadlineLabel?: string;
  overdueLabel?: string;
  reportType?: 'weekly' | 'monthly';
  resolved?: 'navigated' | 'dismissed';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: ChatCitation[];
  attachedDocTitle?: string;
  actionCard?: ChatProjectActionCard;
  timestamp: string;
}

export interface ChatThread {
  id: string;
  title: string;
  group: '오늘' | '어제' | '지난 7일' | '이전 기록';
  messages: ChatMessage[];
  /** 상단 고정 여부 */
  pinned?: boolean;
  /** 상단 고정 시각 (ms) — 복수 고정 시 정렬 기준 */
  pinnedAt?: number;
  /** 대화 소유자 사용자 ID (본인의 대화만 삭제 가능) */
  ownerId?: string;
}

const CHAT_THREADS_STORAGE_KEY = 'dseeker_ai_chat_threads_v1';

function loadPersistedThreads(): ChatThread[] {
  try {
    const raw = localStorage.getItem(CHAT_THREADS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as ChatThread[];
      }
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_THREADS;
}

interface AIChatModalProps {
  isOpen: boolean;
  mode: AIChatViewMode;
  onChangeMode: (mode: AIChatViewMode) => void;
  onClose: () => void;
  state: BedroomState;
  documents: ArchiveDocument[];
  viewerContext?: DocumentViewerContext;
  /** Logged-in user's HR rank (drives AI orb & header hairline 7-tier color) */
  userRank?: UserRank;
  onOpenSettings: () => void;
  hasOtherModalOpen?: boolean;
  /** Visual center coordinates of the floating AI agent orb */
  anchorCenter?: { x: number; y: number };
  viewport?: { w: number; h: number };
  isMobileViewport?: boolean;
  isDraggingAnchor?: boolean;
  onHeaderDragStart?: (e: React.PointerEvent<HTMLDivElement>) => void;
  /** Newly opened AI Orb alert to inject immediately into the chat room */
  deliveredAlert?: AgentAlertPayload | null;
  onConsumeDeliveredAlert?: (alertId: string) => void;
  onNavigateToProject?: (projectId: string) => void;
  onNavigateToReport?: (reportType: 'weekly' | 'monthly') => void;
}

const INITIAL_THREADS: ChatThread[] = [
  {
    id: 'thread-today-1',
    title: '열람 권한이 있는 문서 확인 방법',
    group: '오늘',
    messages: [],
  },
  {
    id: 'thread-yest-1',
    title: '프로젝트 문서 검색 방법',
    group: '어제',
    messages: [
      {
        id: 'm-y1-u',
        role: 'user',
        content:
          '현재 프로젝트의 망 구성도와 회의록을 빠르게 찾으려면 어떤 문서를 보면 될까요?',
        timestamp: '어제 14:20',
      },
      {
        id: 'm-y1-a',
        role: 'assistant',
        content:
          '현재 권한 범위 내에서 확인 가능한 핵심 설계 문서는 두 건입니다.\n\n1. 네트워크 이중화 및 객실 IoT 게이트웨이 대역 설계는 「2026 스마트 공간 네트워크 망 구성도 v3」에서 확인할 수 있습니다.\n2. 3D 벽면 코너 폴딩 모션 및 권한별 컬러 스펙은 「주간 공간 UI 설계 회의록」에 정리되어 있습니다.',
        citations: [
          {
            docId: 'doc-1',
            excerpt: '코어 스위치 이중화 및 객실 IoT 게이트웨이 대역 설계서',
          },
          {
            docId: 'doc-2',
            excerpt: '3D 벽면 코너 폴딩 모션 및 권한별 구슬 컬러 스펙 확정',
          },
        ],
        timestamp: '어제 14:20',
      },
    ],
  },
  {
    id: 'thread-yest-2',
    title: '제안서 작성 참고 자료',
    group: '어제',
    messages: [
      {
        id: 'm-y2-u',
        role: 'user',
        content: '장비 납품 단가와 조명 시험 결과를 제안서에 인용하려고 합니다.',
        timestamp: '어제 11:05',
      },
      {
        id: 'm-y2-a',
        role: 'assistant',
        content:
          '제안서 기술 및 가격 근거로 아래 두 문서를 참고하실 수 있습니다.\n\n• 디밍 안정성 및 색온도 편차 적합 판정 내역은 「스마트 조명 제어 모듈 시험성적서」(Lv.3 이상)에서 확인 가능합니다.\n• IoT 센서·전동 블라인드 컨트롤러·오디오 모듈 단가는 「4분기 장비 납품 견적서 및 물품내역서」(Lv.4 이상)에 수록되어 있습니다.',
        citations: [
          {
            docId: 'doc-4',
            excerpt: '디밍 안정성 및 색온도 편차 측정 결과 적합 판정',
          },
          {
            docId: 'doc-5',
            excerpt: 'IoT 센서, 전동 블라인드 컨트롤러, 오디오 모듈 단가표',
          },
        ],
        timestamp: '어제 11:05',
      },
    ],
  },
  {
    id: 'thread-7d-1',
    title: '권한별 문서 열람 정책',
    group: '지난 7일',
    messages: [
      {
        id: 'm-7d1-u',
        role: 'user',
        content: '권한 등급에 따라 열람할 수 있는 문서 범위가 어떻게 나뉘나요?',
        timestamp: '3일 전',
      },
      {
        id: 'm-7d1-a',
        role: 'assistant',
        content:
          '문서 열람 권한은 Lv.1 사원(실버)부터 Lv.7 임원(골드)까지 7단계 직급 색상 체계로 관리됩니다. 상단 계정 메뉴에서 권한을 변경하면 상단 프로필 구슬·하단 AI 에이전트 구슬 색상과 열람 가능한 문서 범위가 즉시 동기화됩니다.',
        citations: [
          {
            docId: 'doc-2',
            excerpt: '권한별 구슬 컬러 스펙 및 7단계 열람 정책 기준',
          },
        ],
        timestamp: '3일 전',
      },
    ],
  },
  {
    id: 'thread-7d-2',
    title: '문서 등록 절차 안내',
    group: '지난 7일',
    messages: [
      {
        id: 'm-7d2-u',
        role: 'user',
        content: '서버실 상면도 문서는 어떤 권한 이상이어야 볼 수 있나요?',
        timestamp: '5일 전',
      },
      {
        id: 'm-7d2-a',
        role: 'assistant',
        content:
          '「서버실 상면도 및 랙 실장도 최종본」은 Lv.2 선임 이상 권한에서 열람할 수 있으며, 전원 이중화 및 상면 배치도 기준 실장 계획이 포함되어 있습니다.',
        citations: [
          {
            docId: 'doc-3',
            excerpt: '전원 이중화 및 상면 배치도 기준 실장 계획',
          },
        ],
        timestamp: '5일 전',
      },
    ],
  },
  {
    id: 'thread-older-1',
    title: '보안 구역 출입 승인 및 IP 할당 조회',
    group: '이전 기록',
    messages: [
      {
        id: 'm-old1-u',
        role: 'user',
        content: '데이터센터 출입 문서와 IP리스트 관련 정보를 알려주세요.',
        timestamp: '2주 전',
      },
      {
        id: 'm-old1-a',
        role: 'assistant',
        content:
          '「데이터센터 출입 관련 문서 및 IP리스트」는 Lv.5 실장 이상 권한에서 조회 가능하며, 보안 구역 상주 인력 출입 승인 및 고정 IP 할당 내역을 포함합니다.',
        citations: [
          {
            docId: 'doc-6',
            excerpt: '보안 구역 상주 인력 출입 승인 및 고정 IP 할당 내역',
          },
        ],
        timestamp: '2주 전',
      },
    ],
  },
];

const QUICK_PROMPTS = [
  '현재 열람 가능한 문서 목록 요약해줘',
  '망 구성도와 상면도 핵심 내용 알려줘',
  '데이터센터 출입 문서와 보안 기준이 궁금해',
];

function nowTimeLabel(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export const AIChatModal: React.FC<AIChatModalProps> = ({
  isOpen,
  mode,
  onChangeMode,
  onClose,
  state,
  documents,
  viewerContext,
  userRank,
  onOpenSettings,
  hasOtherModalOpen = false,
  anchorCenter,
  viewport = { w: 1280, h: 720 },
  isMobileViewport = false,
  isDraggingAnchor = false,
  onHeaderDragStart,
  deliveredAlert = null,
  onConsumeDeliveredAlert,
  onNavigateToProject,
  onNavigateToReport,
}) => {
  const currentUserId = viewerContext?.userId ?? 'current-user';
  const [threads, setThreads] = useState<ChatThread[]>(loadPersistedThreads);
  const [activeThreadId, setActiveThreadId] = useState<string>(
    () => loadPersistedThreads()[0]?.id ?? 'thread-today-1'
  );
  const consumedAlertIdsRef = useRef<Set<string>>(new Set());
  const [showMoreHistory, setShowMoreHistory] = useState(false);
  const [mobileHistoryOpen, setMobileHistoryOpen] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [attachedDocId, setAttachedDocId] = useState<string | null>(null);

  // Thread management states (hover menu, inline rename, delete confirm modal)
  const [openThreadMenu, setOpenThreadMenu] = useState<{
    threadId: string;
    top: number;
    left: number;
  } | null>(null);
  const [renamingThreadId, setRenamingThreadId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameEmptyError, setRenameEmptyError] = useState(false);
  const [deleteConfirmThreadId, setDeleteConfirmThreadId] = useState<
    string | null
  >(null);

  const threadMenuRef = useRef<HTMLDivElement | null>(null);
  const renameInputRef = useRef<HTMLInputElement | null>(null);

  // Persist thread changes (rename, pin/unpin, delete, new messages) across refreshes
  useEffect(() => {
    try {
      localStorage.setItem(CHAT_THREADS_STORAGE_KEY, JSON.stringify(threads));
    } catch {
      // ignore storage quota errors
    }
  }, [threads]);

  // Close thread action dropdown on outside pointer down or scroll
  useEffect(() => {
    if (!openThreadMenu) return;
    const handleOutsidePointerDown = (e: PointerEvent) => {
      if (
        threadMenuRef.current &&
        threadMenuRef.current.contains(e.target as Node)
      ) {
        return;
      }
      setOpenThreadMenu(null);
    };
    const handleWindowResizeOrScroll = () => setOpenThreadMenu(null);
    window.addEventListener('pointerdown', handleOutsidePointerDown, true);
    window.addEventListener('resize', handleWindowResizeOrScroll);
    window.addEventListener('scroll', handleWindowResizeOrScroll, true);
    return () => {
      window.removeEventListener('pointerdown', handleOutsidePointerDown, true);
      window.removeEventListener('resize', handleWindowResizeOrScroll);
      window.removeEventListener('scroll', handleWindowResizeOrScroll, true);
    };
  }, [openThreadMenu]);

  // Auto-focus & select text when entering inline rename mode
  useEffect(() => {
    if (!renamingThreadId) return;
    const raf = window.requestAnimationFrame(() => {
      renameInputRef.current?.focus();
      renameInputRef.current?.select();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [renamingThreadId]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const panelRef = useRef<HTMLElement | null>(null);

  const activePermission =
    PERMISSION_LEVELS.find((p) => p.level === state.permissionLevel) ??
    PERMISSION_LEVELS[0];
  const activeSystemRole: SystemRole = viewerContext?.systemRole ?? '팀원';
  const activeRankCfg = userRank ? RANK_CONFIG_MAP[userRank] : undefined;
  const activeOrbHex = activeRankCfg?.colorHex ?? activePermission.swatch;
  const activeOrbColorNameKo =
    activeRankCfg?.colorNameKo ?? activePermission.colorNameKo;
  const activeRankLabel = activeRankCfg?.rank ?? activePermission.roleLabel;

  const accessibleDocs = useMemo(
    () =>
      documents.filter((doc) =>
        viewerContext
          ? canUserAccessDocument(doc, viewerContext)
          : doc.minPermission <= state.permissionLevel
      ),
    [documents, state.permissionLevel, viewerContext]
  );

  const lockedDocCount = documents.length - accessibleDocs.length;

  const docsById = useMemo(() => {
    const map = new Map<string, ArchiveDocument>();
    for (const d of documents) {
      map.set(d.id, d);
    }
    return map;
  }, [documents]);

  const activeThread =
    threads.find((t) => t.id === activeThreadId) ?? threads[0];

  const attachedDoc = attachedDocId
    ? accessibleDocs.find((d) => d.id === attachedDocId) ?? null
    : null;

  // Clear attached doc if permission drops below its minimum requirement
  useEffect(() => {
    if (attachedDocId && !accessibleDocs.some((d) => d.id === attachedDocId)) {
      setAttachedDocId(null);
    }
  }, [accessibleDocs, attachedDocId]);

  // Close attachment popover when switching between mini and popup modes
  useEffect(() => {
    setAttachOpen(false);
    if (mode === 'mini') {
      setMobileHistoryOpen(false);
    }
  }, [mode]);

  // Smart Escape handling:
  // - In popup mode: collapse back to mini window (non-destructive)
  // - In mini mode: only close if focus is inside the mini panel or no other modal is open
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (deleteConfirmThreadId) {
        e.stopPropagation();
        setDeleteConfirmThreadId(null);
        return;
      }
      if (renamingThreadId) {
        e.stopPropagation();
        setRenamingThreadId(null);
        setRenameDraft('');
        setRenameEmptyError(false);
        return;
      }
      if (openThreadMenu) {
        e.stopPropagation();
        setOpenThreadMenu(null);
        return;
      }
      if (attachOpen) {
        setAttachOpen(false);
        return;
      }
      if (mode === 'popup') {
        e.stopPropagation();
        onChangeMode('mini');
        return;
      }
      const focusInsideMini = panelRef.current?.contains(
        document.activeElement
      );
      if (focusInsideMini || !hasOtherModalOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isOpen,
    mode,
    attachOpen,
    openThreadMenu,
    renamingThreadId,
    deleteConfirmThreadId,
    hasOtherModalOpen,
    onChangeMode,
    onClose,
  ]);

  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen, mode, activeThread?.messages.length, isSending]);

  // Inject incoming AI Orb alert into the chat room automatically when opened
  useEffect(() => {
    if (!isOpen || !deliveredAlert) return;
    if (consumedAlertIdsRef.current.has(deliveredAlert.id)) {
      onConsumeDeliveredAlert?.(deliveredAlert.id);
      return;
    }
    consumedAlertIdsRef.current.add(deliveredAlert.id);

    const isUrgentReport = deliveredAlert.kind === 'report-overdue';
    const assignerLabel = deliveredAlert.assignedByRole
      ? `${deliveredAlert.assignedBy} ${deliveredAlert.assignedByRole}`
      : deliveredAlert.assignedBy;

    const alertMsg: ChatMessage = isUrgentReport
      ? {
          id: `alert-msg-${deliveredAlert.id}`,
          role: 'assistant',
          content: `긴급 안내입니다. 「${deliveredAlert.projectName}」 제출 마감 기한(${deliveredAlert.deadlineLabel ?? '오늘 18:00'})이 ${deliveredAlert.overdueLabel ?? '2시간 경과'}했습니다.\n\n지금 바로 ${deliveredAlert.reportType === 'monthly' ? '월간보고' : '주간보고'} 작성 화면으로 이동해서 빠르게 마무리하실까요?`,
          actionCard: {
            kind: 'report-overdue',
            urgency: 'urgent',
            projectId: deliveredAlert.projectId,
            projectName: deliveredAlert.projectName,
            partnerName: deliveredAlert.partnerName,
            assignedBy: assignerLabel,
            deadlineLabel: deliveredAlert.deadlineLabel,
            overdueLabel: deliveredAlert.overdueLabel,
            reportType: deliveredAlert.reportType ?? 'weekly',
          },
          timestamp: deliveredAlert.createdAtLabel || nowTimeLabel(),
        }
      : {
          id: `alert-msg-${deliveredAlert.id}`,
          role: 'assistant',
          content: `${assignerLabel}님이 안현정님을 새 프로젝트 「${deliveredAlert.projectName}」의 프로젝트 관리자로 지정했습니다.\n\n해당 프로젝트로 바로 이동해서 상세 정보와 수정 권한을 확인해 보시겠어요?`,
          actionCard: {
            kind: 'project-admin-assigned',
            urgency: 'normal',
            projectId: deliveredAlert.projectId,
            projectName: deliveredAlert.projectName,
            partnerName: deliveredAlert.partnerName,
            assignedBy: assignerLabel,
            projectStatus: deliveredAlert.projectStatus,
          },
          timestamp: deliveredAlert.createdAtLabel || nowTimeLabel(),
        };

    const alertThreadId = isUrgentReport
      ? 'thread-urgent-alerts'
      : 'thread-project-admin-alerts';
    setThreads((prev) => {
      const existing = prev.find((t) => t.id === alertThreadId);
      if (existing) {
        return prev.map((t) =>
          t.id === alertThreadId
            ? { ...t, messages: [...t.messages, alertMsg] }
            : t
        );
      }
      const createdThread: ChatThread = {
        id: alertThreadId,
        title: isUrgentReport ? '긴급 마감 알림' : '프로젝트 관리자 알림',
        group: '오늘',
        messages: [alertMsg],
      };
      return [createdThread, ...prev];
    });
    setActiveThreadId(alertThreadId);
    setErrorMsg(null);
    onConsumeDeliveredAlert?.(deliveredAlert.id);
  }, [isOpen, deliveredAlert, onConsumeDeliveredAlert]);

  const handleResolveAlertCard = (
    threadId: string,
    messageId: string,
    decision: 'navigated' | 'dismissed',
    card: ChatProjectActionCard
  ) => {
    const isUrgentReport = card.kind === 'report-overdue';
    const reportLabel = card.reportType === 'monthly' ? '월간보고' : '주간보고';
    const replyMsg: ChatMessage = {
      id: `alert-res-${Date.now()}`,
      role: 'assistant',
      content:
        decision === 'navigated'
          ? isUrgentReport
            ? `${reportLabel} 작성 화면을 바로 열었습니다. 이전 보고서 내용을 불러와 빠르게 작성하실 수 있습니다.`
            : `「${card.projectName}」 프로젝트 화면으로 바로 이동했습니다. 우측 상단의 수정 버튼으로 프로젝트 정보를 관리하실 수 있습니다.`
          : isUrgentReport
            ? '알겠습니다. 제출이 지연 중이니 여유가 되시면 위 카드에서 바로 작성 화면을 열어 주세요.'
            : '알겠습니다. 필요하실 때 위 카드에서 바로 이동하거나 프로젝트 관리 메뉴에서 확인해 주세요.',
      timestamp: nowTimeLabel(),
    };

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== threadId) return t;
        return {
          ...t,
          messages: [
            ...t.messages.map((m) =>
              m.id === messageId && m.actionCard
                ? {
                    ...m,
                    actionCard: { ...m.actionCard, resolved: decision },
                  }
                : m
            ),
            replyMsg,
          ],
        };
      })
    );

    if (decision === 'navigated') {
      if (isUrgentReport) {
        onNavigateToReport?.(card.reportType ?? 'weekly');
      } else {
        onNavigateToProject?.(card.projectId);
      }
    }
  };

  const isOwnThread = (thread: ChatThread): boolean =>
    !thread.ownerId || thread.ownerId === currentUserId;

  const handleOpenThreadMenu = (
    e: React.MouseEvent<HTMLButtonElement>,
    threadId: string
  ) => {
    e.stopPropagation();
    if (openThreadMenu?.threadId === threadId) {
      setOpenThreadMenu(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const menuW = 148;
    const menuH = 124;
    const left = Math.max(
      10,
      Math.min(rect.right - menuW, window.innerWidth - menuW - 10)
    );
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow >= menuH + 10
        ? rect.bottom + 4
        : Math.max(10, rect.top - menuH - 4);
    setOpenThreadMenu({ threadId, top, left });
  };

  const handleStartRenameThread = (thread: ChatThread) => {
    setOpenThreadMenu(null);
    setRenamingThreadId(thread.id);
    setRenameDraft(thread.title);
    setRenameEmptyError(false);
  };

  const handleCancelRenameThread = () => {
    setRenamingThreadId(null);
    setRenameDraft('');
    setRenameEmptyError(false);
  };

  const handleCommitRenameThread = (threadId: string) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      setRenameEmptyError(true);
      renameInputRef.current?.focus();
      return;
    }
    setThreads((prev) =>
      prev.map((t) => (t.id === threadId ? { ...t, title: trimmed } : t))
    );
    setRenamingThreadId(null);
    setRenameDraft('');
    setRenameEmptyError(false);
  };

  const handleTogglePinThread = (threadId: string) => {
    setOpenThreadMenu(null);
    setThreads((prev) =>
      prev.map((t) =>
        t.id === threadId
          ? {
              ...t,
              pinned: !t.pinned,
              pinnedAt: !t.pinned ? Date.now() : undefined,
            }
          : t
      )
    );
  };

  const handleRequestDeleteThread = (thread: ChatThread) => {
    setOpenThreadMenu(null);
    if (!isOwnThread(thread)) return;
    setDeleteConfirmThreadId(thread.id);
  };

  const handleConfirmDeleteThread = () => {
    if (!deleteConfirmThreadId) return;
    const target = threads.find((t) => t.id === deleteConfirmThreadId);
    if (!target || !isOwnThread(target)) {
      setDeleteConfirmThreadId(null);
      return;
    }

    const deletingActive = target.id === activeThread.id;
    const remaining = threads.filter((t) => t.id !== target.id);

    if (deletingActive) {
      const existingEmpty = remaining.find(
        (t) => t.group === '오늘' && t.messages.length === 0
      );
      if (existingEmpty) {
        setThreads(remaining);
        setActiveThreadId(existingEmpty.id);
      } else {
        const freshThread: ChatThread = {
          id: `thread-${Date.now()}`,
          title: '새로운 대화',
          group: '오늘',
          messages: [],
          ownerId: currentUserId,
        };
        setThreads([freshThread, ...remaining]);
        setActiveThreadId(freshThread.id);
      }
      setErrorMsg(null);
      setAttachedDocId(null);
    } else if (remaining.length === 0) {
      const freshThread: ChatThread = {
        id: `thread-${Date.now()}`,
        title: '새로운 대화',
        group: '오늘',
        messages: [],
        ownerId: currentUserId,
      };
      setThreads([freshThread]);
      setActiveThreadId(freshThread.id);
    } else {
      setThreads(remaining);
    }

    if (renamingThreadId === target.id) {
      handleCancelRenameThread();
    }
    setDeleteConfirmThreadId(null);
  };

  const handleNewConversation = () => {
    const emptyToday = threads.find(
      (t) => t.group === '오늘' && t.messages.length === 0
    );
    if (emptyToday) {
      setActiveThreadId(emptyToday.id);
      setErrorMsg(null);
      setMobileHistoryOpen(false);
      inputRef.current?.focus();
      return;
    }
    const newThread: ChatThread = {
      id: `thread-${Date.now()}`,
      title: '새로운 대화',
      group: '오늘',
      messages: [],
      ownerId: currentUserId,
    };
    setThreads((prev) => [newThread, ...prev]);
    setActiveThreadId(newThread.id);
    setErrorMsg(null);
    setAttachedDocId(null);
    setMobileHistoryOpen(false);
    inputRef.current?.focus();
  };

  const handleOpenHistoryPopup = () => {
    onChangeMode('popup');
    setMobileHistoryOpen(true);
  };

  const handleExpandPopup = () => {
    onChangeMode('popup');
    setMobileHistoryOpen(false);
  };

  const handleSendMessage = async (overrideText?: string) => {
    const trimmed = (overrideText ?? inputValue).trim();
    if (!trimmed || isSending) return;

    setErrorMsg(null);
    setAttachOpen(false);

    const targetThreadId = activeThread.id;
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      attachedDocTitle: attachedDoc?.title,
      timestamp: nowTimeLabel(),
    };

    const nextMessages = [...activeThread.messages, userMsg];

    setThreads((prev) =>
      prev.map((t) => {
        if (t.id !== targetThreadId) return t;
        const isFreshTitle =
          t.messages.length === 0 &&
          (t.title === '새로운 대화' || t.id === 'thread-today-1');
        return {
          ...t,
          title: isFreshTitle
            ? trimmed.length > 22
              ? `${trimmed.slice(0, 22)}…`
              : trimmed
            : t.title,
          messages: nextMessages,
        };
      })
    );

    setInputValue('');
    const docIdForRequest = attachedDoc?.id ?? null;
    setAttachedDocId(null);

    // Quick natural-language handling when the user answers a pending project-navigation prompt
    const pendingCardMsg = [...activeThread.messages]
      .reverse()
      .find((m) => m.role === 'assistant' && m.actionCard && !m.actionCard.resolved);

    if (pendingCardMsg?.actionCard) {
      const normalized = trimmed.replace(/\s+/g, '');
      const wantsNavigate = /^(응|네|예|어|좋아|이동|이동해|이동해줘|이동할게|이동할래|갈게|가자|열어줘|보여줘|확인할게|확인해줘|작성할게|작성할래|작성해|쓸게)/.test(
        normalized
      );
      const wantsDismiss = /^(아니|아니요|괜찮아|나중에|패스|안갈래|취소)/.test(
        normalized
      );

      if (wantsNavigate || wantsDismiss) {
        handleResolveAlertCard(
          targetThreadId,
          pendingCardMsg.id,
          wantsNavigate ? 'navigated' : 'dismissed',
          pendingCardMsg.actionCard
        );
        return;
      }
    }

    setIsSending(true);

    try {
      const roomSummary = `에어컨 ${state.acOn ? `켜짐(${state.acTemp}°C)` : '꺼짐'}, 조명 ${
        state.lightOn ? `켜짐(${state.lightBrightness}%)` : '꺼짐'
      }, 커튼 ${state.curtainOpenness}% 열림, 일정 ${state.schedules.length}건, 알람 ${
        state.alarms.filter((a) => a.enabled).length
      }건 활성화`;

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
          permissionLevel: state.permissionLevel,
          permissionRole: activeSystemRole,
          permissionColor: activeOrbColorNameKo,
          accessibleDocs,
          lockedDocCount,
          attachedDocId: docIdForRequest,
          roomSummary,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        citations?: ChatCitation[];
        error?: string;
      };

      if (!response.ok) {
        throw new Error(
          data.error || `요청 처리 중 오류가 발생했습니다. (${response.status})`
        );
      }

      const aiMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        content:
          data.reply || '답변을 생성하지 못했습니다. 다시 시도해 주세요.',
        citations: Array.isArray(data.citations) ? data.citations : [],
        timestamp: nowTimeLabel(),
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? { ...t, messages: [...t.messages, aiMsg] }
            : t
        )
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'AI 서버와 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'
      );
    } finally {
      setIsSending(false);
    }
  };

  const visibleGroups: Array<ChatThread['group']> = showMoreHistory
    ? ['오늘', '어제', '지난 7일', '이전 기록']
    : ['오늘', '어제', '지난 7일'];

  const renderMessageStream = (compact: boolean) => (
    <div
      data-scroll-area
      className={`flex-1 overflow-y-auto mr-scroll ${
        compact
          ? 'px-3.5 pt-3.5 pb-5 space-y-3.5'
          : 'px-5 sm:px-7 pt-5 pb-6 space-y-5'
      }`}
    >
      {activeThread.messages.map((msg) => {
        const isUser = msg.role === 'user';
        return (
          <div
            key={msg.id}
            className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`${
                compact
                  ? 'max-w-[90%] rounded-xl px-3 py-2 text-[12.5px] leading-relaxed'
                  : 'max-w-[84%] rounded-xl px-4 py-3 text-[13.5px] leading-relaxed'
              } ${
                isUser
                  ? 'ds-surface-card-active text-ds-ink rounded-tr-xs'
                  : 'ds-surface-card text-ds-ink/92 rounded-tl-xs'
              }`}
            >
              {msg.attachedDocTitle && (
                <div className="mb-1.5 inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full ds-accent-badge text-[10.5px]">
                  <FileText className="w-3 h-3 shrink-0" />
                  <span className="truncate max-w-[200px]">
                    첨부: {msg.attachedDocTitle}
                  </span>
                </div>
              )}

              <p className="whitespace-pre-wrap break-words">{msg.content}</p>

              {/* Interactive Alert Action Card (Project Admin Assignment / Urgent Overdue Report) */}
              {!isUser && msg.actionCard && (() => {
                const card = msg.actionCard;
                const isUrgentReport = card.kind === 'report-overdue';
                const reportLabel =
                  card.reportType === 'monthly' ? '월간보고' : '주간보고';

                return (
                  <div
                    className={`${
                      compact ? 'mt-2.5 pt-2.5' : 'mt-3 pt-3'
                    } border-t border-ds-ink/12 space-y-2.5`}
                  >
                    <div
                      className={`rounded-lg bg-ds-surface-deep border px-3 py-2.5 space-y-1 ${
                        isUrgentReport
                          ? 'border-status-danger-border'
                          : 'border-ds-ink/12'
                      }`}
                    >
                      <div
                        className={`flex items-center gap-1.5 text-[11px] font-semibold ${
                          isUrgentReport
                            ? 'text-status-danger-text'
                            : 'ds-accent-text'
                        }`}
                      >
                        {isUrgentReport ? (
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <BellRing className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>
                          {isUrgentReport
                            ? `긴급 알림 · ${reportLabel} 마감 경과`
                            : '프로젝트 관리자 지정 알림'}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ds-ink">
                        {isUrgentReport ? (
                          <Clock className="w-3.5 h-3.5 text-status-danger-text shrink-0" />
                        ) : (
                          <FolderKanban className="w-3.5 h-3.5 text-ds-ink/65 shrink-0" />
                        )}
                        <span className="truncate">{card.projectName}</span>
                      </div>
                      <div className="text-[11px] text-ds-ink/60 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 tabular-nums">
                        {isUrgentReport ? (
                          <>
                            <span>{card.partnerName}</span>
                            <span aria-hidden="true">·</span>
                            <span>마감 {card.deadlineLabel ?? '오늘 18:00'}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-status-danger-text">
                              {card.overdueLabel ?? '2시간 경과'}
                            </span>
                          </>
                        ) : (
                          <>
                            <span>{card.partnerName}</span>
                            <span aria-hidden="true">·</span>
                            <span>지정자 {card.assignedBy}</span>
                            {card.projectStatus && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span>{card.projectStatus}</span>
                              </>
                            )}
                          </>
                        )}
                      </div>
                    </div>

                    {!card.resolved ? (
                      <div className="flex items-center gap-2">
                        <DSButton
                          variant={isUrgentReport ? 'danger' : 'accent'}
                          size="xs"
                          onClick={() =>
                            handleResolveAlertCard(
                              activeThread.id,
                              msg.id,
                              'navigated',
                              card
                            )
                          }
                          className={`flex-1 py-1.5 ${
                            isUrgentReport ? 'ds-btn-danger-solid' : ''
                          }`}
                        >
                          <span>
                            {isUrgentReport
                              ? `${reportLabel} 바로 작성하기`
                              : '프로젝트로 이동하기'}
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                        </DSButton>
                        <DSButton
                          variant="ghost"
                          size="xs"
                          onClick={() =>
                            handleResolveAlertCard(
                              activeThread.id,
                              msg.id,
                              'dismissed',
                              card
                            )
                          }
                          className="py-1.5"
                        >
                          나중에
                        </DSButton>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1 text-ds-ink/60">
                          <Check className="w-3 h-3 ds-accent-icon shrink-0" />
                          <span>
                            {card.resolved === 'navigated'
                              ? isUrgentReport
                                ? `${reportLabel} 작성 화면으로 이동함`
                                : '프로젝트 화면으로 이동함'
                              : '나중에 확인하기로 보류함'}
                          </span>
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            if (isUrgentReport) {
                              onNavigateToReport?.(card.reportType ?? 'weekly');
                            } else {
                              onNavigateToProject?.(card.projectId);
                            }
                          }}
                          className="inline-flex items-center gap-0.5 font-semibold ds-accent-text hover:underline cursor-pointer whitespace-nowrap"
                        >
                          <span>
                            {isUrgentReport ? '작성 화면 열기' : '프로젝트 열기'}
                          </span>
                          <ArrowUpRight className="w-3 h-3 shrink-0" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Grounded Source Citations */}
              {!isUser && msg.citations && msg.citations.length > 0 && (
                <div
                  className={`${
                    compact ? 'mt-2 pt-2' : 'mt-3 pt-2.5'
                  } border-t border-ds-ink/12 space-y-1.5`}
                >
                  <div className="text-[10.5px] font-semibold ds-accent-text flex items-center gap-1">
                    <FileText className="w-3 h-3" />
                    <span>참조 출처 ({msg.citations.length})</span>
                  </div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {msg.citations.map((cit, idx) => {
                      const doc = docsById.get(cit.docId);
                      if (!doc) return null;
                      const locked = viewerContext
                        ? !canUserAccessDocument(doc, viewerContext)
                        : doc.minPermission > state.permissionLevel;
                      return (
                        <div
                          key={`${msg.id}-${cit.docId}-${idx}`}
                          className={`rounded-md bg-ds-surface-deep border border-ds-ink/10 ${
                            compact
                              ? 'px-2.5 py-1.5 text-[11px]'
                              : 'px-3 py-2 text-[11.5px]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-ds-ink truncate">
                              [{doc.docType}] {doc.title}
                            </span>
                            <span className="text-[10px] ds-accent-text opacity-85 shrink-0 tabular-nums">
                              Lv.{doc.minPermission}
                            </span>
                          </div>
                          <div className="text-[10.5px] text-ds-ink/62 mt-0.5 line-clamp-2">
                            {locked
                              ? '현재 권한보다 높은 등급의 문서입니다.'
                              : cit.excerpt || doc.content}
                          </div>
                          {!compact && (
                            <div className="text-[10px] text-ds-ink/45 mt-1">
                              {doc.author} · {doc.date}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
            <span className="text-[10.5px] text-ds-ink/55 mt-1 px-1 tabular-nums">
              {msg.timestamp}
            </span>
          </div>
        );
      })}

      {isSending && (
        <div className="flex items-start">
          <div
            className={`rounded-xl rounded-tl-xs bg-ds-ink/9 border border-ds-ink/14 flex items-center gap-2 text-ds-ink/80 ${
              compact ? 'px-3 py-2 text-[12px]' : 'px-4 py-3 text-[13px]'
            }`}
          >
            <Loader2 className="w-3.5 h-3.5 animate-spin ds-accent-icon shrink-0" />
            <span>열람 가능 문서에서 근거를 찾는 중...</span>
          </div>
        </div>
      )}

      <div ref={messagesEndRef} />
    </div>
  );

  const renderComposer = (compact: boolean) => {
    const canSubmit = !isSending && Boolean(inputValue.trim());
    return (
    <div
      className={`${
        compact
          ? 'px-3 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]'
          : 'px-5 sm:px-7 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]'
      } shrink-0 relative border-t border-ds-border-subtle`}
      style={{
        background: 'color-mix(in srgb, var(--ds-bg-base) 96%, transparent)',
      }}
    >
      {/* Document Attachment Popover */}
      {attachOpen && (
        <div
          data-scroll-area
          className={`ds-dock absolute bottom-full mb-2 max-h-[210px] overflow-y-auto mr-scroll rounded-xl p-2.5 z-20 ${
            compact ? 'left-3 right-3' : 'left-5 sm:left-7 w-[310px]'
          }`}
        >
          <div className="flex items-center justify-between px-2 pb-2 mb-1 border-b border-ds-ink/10">
            <span className="text-[11px] font-semibold text-ds-ink/85">
              참고 문서 첨부 ({activeSystemRole} 범위)
            </span>
            <button
              type="button"
              onClick={() => setAttachOpen(false)}
              className="text-ds-ink/55 hover:text-ds-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="space-y-1">
            {accessibleDocs.map((doc) => {
              const picked = doc.id === attachedDocId;
              return (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    setAttachedDocId(picked ? null : doc.id);
                    setAttachOpen(false);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md text-[11.5px] transition-colors cursor-pointer ${
                    picked
                      ? 'ds-surface-card-active text-ds-ink'
                      : 'text-ds-ink/80 hover:bg-ds-ink/10'
                  }`}
                >
                  <div className="font-medium truncate">
                    [{doc.docType}] {doc.title}
                  </div>
                  <div className="text-[10px] text-ds-ink/50">
                    {doc.author} · {doc.date} · Lv.{doc.minPermission}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Active Attached Document Chip */}
      {attachedDoc && (
        <div className="mb-1.5 flex items-center gap-2">
          <span className="ds-accent-badge inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] max-w-full">
            <FileText className="w-3 h-3 shrink-0" />
            <span className="truncate">
              [{attachedDoc.docType}] {attachedDoc.title}
            </span>
            <button
              type="button"
              onClick={() => setAttachedDocId(null)}
              aria-label="첨부 해제"
              className="ml-0.5 ds-accent-text hover:text-ds-ink cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
            </button>
          </span>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage();
        }}
        className={`ds-input flex items-center rounded-full transition-colors ${
          compact ? 'gap-1.5 px-2 py-1.5' : 'gap-2.5 px-3 py-2'
        }`}
      >
        <button
          type="button"
          onClick={() => setAttachOpen((prev) => !prev)}
          aria-label="참고 문서 첨부"
          title="열람 가능한 문서 첨부"
          className={`${
            compact ? 'w-8 h-8' : 'w-9 h-9'
          } rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
            attachOpen || attachedDoc
              ? 'ds-accent-badge'
              : 'text-ds-ink/65 hover:text-ds-ink hover:bg-ds-ink/10'
          }`}
        >
          <Paperclip className={compact ? 'w-4 h-4' : 'w-4.5 h-4.5'} />
        </button>

        <input
          ref={inputRef}
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          placeholder="메시지를 입력하세요"
          disabled={isSending}
          className={`flex-1 bg-transparent text-ds-ink placeholder:text-ds-ink/48 focus:outline-none min-w-0 ${
            compact ? 'text-[13px]' : 'text-[14px]'
          }`}
        />

        <button
          type="submit"
          disabled={!canSubmit}
          aria-label="메시지 전송"
          className={`${
            compact ? 'w-8 h-8' : 'w-10 h-10'
          } rounded-full flex items-center justify-center transition-all shrink-0 ${
            canSubmit
              ? 'ds-btn-accent cursor-pointer'
              : 'bg-ds-ink/[0.08] text-ds-ink/35 border border-ds-border-subtle cursor-not-allowed'
          }`}
        >
          {isSending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className={compact ? 'w-3.5 h-3.5 -ml-0.5' : 'w-4 h-4 -ml-0.5'} />
          )}
        </button>
      </form>
    </div>
    );
  };

  const pinnedThreads = useMemo(
    () =>
      threads
        .filter((t) => t.pinned)
        .sort((a, b) => (b.pinnedAt ?? 0) - (a.pinnedAt ?? 0)),
    [threads]
  );

  const renderThreadRow = (thread: ChatThread, onPickThread?: () => void) => {
    const selected = thread.id === activeThread.id;
    const isRenaming = renamingThreadId === thread.id;
    const isMenuOpen = openThreadMenu?.threadId === thread.id;

    if (isRenaming) {
      return (
        <div
          key={thread.id}
          className="px-1.5 py-1 rounded-md ds-surface-card-active space-y-1"
          onClick={(e) => e.stopPropagation()}
        >
          <input
            ref={renameInputRef}
            type="text"
            value={renameDraft}
            onChange={(e) => {
              setRenameDraft(e.target.value);
              if (renameEmptyError && e.target.value.trim()) {
                setRenameEmptyError(false);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                e.stopPropagation();
                handleCommitRenameThread(thread.id);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                e.stopPropagation();
                handleCancelRenameThread();
              }
            }}
            onBlur={() => {
              if (renameDraft.trim()) {
                handleCommitRenameThread(thread.id);
              } else {
                handleCancelRenameThread();
              }
            }}
            aria-label="대화 제목 변경"
            placeholder="대화 제목을 입력하세요"
            className={`w-full px-2 py-1 rounded ds-input text-[12px] text-ds-ink focus:outline-none ${
              renameEmptyError ? 'border-status-danger-border ring-1 ring-status-danger' : ''
            }`}
          />
          {renameEmptyError && (
            <p className="text-[10.5px] text-status-danger-text px-0.5">
              공백만 입력할 수 없습니다.
            </p>
          )}
        </div>
      );
    }

    return (
      <div
        key={thread.id}
        className={`group/thread relative flex items-center gap-0.5 rounded-md transition-all ${
          selected
            ? 'ds-surface-card-active text-ds-ink font-medium'
            : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/8'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setActiveThreadId(thread.id);
            setErrorMsg(null);
            setOpenThreadMenu(null);
            onPickThread?.();
          }}
          className="flex-1 min-w-0 text-left pl-2.5 pr-1 py-2 text-[12.5px] leading-snug flex items-center gap-1.5 cursor-pointer"
          title={thread.title}
        >
          {thread.pinned && (
            <Pin
              aria-label="상단 고정됨"
              className="w-3 h-3 shrink-0 ds-accent-icon"
            />
          )}
          <span className="truncate">{thread.title}</span>
        </button>

        <button
          type="button"
          onClick={(e) => handleOpenThreadMenu(e, thread.id)}
          aria-label={`${thread.title} 더보기`}
          aria-haspopup="menu"
          aria-expanded={isMenuOpen}
          title="더보기"
          className={`w-6 h-6 mr-1 rounded-md flex items-center justify-center shrink-0 transition-opacity cursor-pointer ${
            isMenuOpen
              ? 'opacity-100 bg-ds-ink/14 text-ds-ink'
              : 'opacity-0 group-hover/thread:opacity-100 focus-visible:opacity-100 text-ds-ink/60 hover:text-ds-ink hover:bg-ds-ink/12'
          }`}
        >
          <MoreVertical className="w-3.5 h-3.5" />
        </button>
      </div>
    );
  };

  const renderHistoryList = (onPickThread?: () => void) => (
    <>
      <div className="flex flex-col min-h-0 flex-1">
        <button
          type="button"
          onClick={handleNewConversation}
          className="w-full py-2.5 px-4 rounded-full bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/14 text-[13px] font-medium text-ds-ink flex items-center gap-2 transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-ds-ink/85" />
          <span className="whitespace-nowrap">새로운 대화</span>
        </button>

        <div
          data-scroll-area
          className="mt-5 flex-1 min-h-0 overflow-y-auto mr-scroll pr-1 space-y-4"
        >
          <div className="text-[11px] font-medium text-ds-ink/48 px-1">
            대화 내역
          </div>

          {pinnedThreads.length > 0 && (
            <div className="space-y-1">
              <div className="text-[11px] font-medium ds-accent-text px-1.5 flex items-center gap-1">
                <Pin className="w-3 h-3 shrink-0" />
                <span>고정됨</span>
              </div>
              {pinnedThreads.map((thread) =>
                renderThreadRow(thread, onPickThread)
              )}
            </div>
          )}

          {visibleGroups.map((group) => {
            const items = threads.filter((t) => !t.pinned && t.group === group);
            if (items.length === 0) return null;
            return (
              <div key={group} className="space-y-1">
                <div className="text-[11px] font-medium text-ds-ink/42 px-1.5">
                  {group}
                </div>
                {items.map((thread) => renderThreadRow(thread, onPickThread))}
              </div>
            );
          })}
        </div>
      </div>

      <button
        type="button"
        onClick={() => setShowMoreHistory((prev) => !prev)}
        className="pt-3 mt-2 border-t border-ds-ink/8 flex items-center gap-1 text-[12px] text-ds-ink/62 hover:text-ds-ink transition-colors cursor-pointer px-1"
      >
        <span>{showMoreHistory ? '이전 이력 접기' : '대화 이력 더보기'}</span>
        <ChevronRight
          className={`w-3.5 h-3.5 transition-transform ${
            showMoreHistory ? 'rotate-90' : ''
          }`}
        />
      </button>
    </>
  );

  const miniGeometry = useMemo(() => {
    const pad = isMobileViewport ? 12 : 16;
    const topSafe = isMobileViewport ? 60 : pad;
    const bottomSafe = isMobileViewport ? 20 : pad;
    const panelW = Math.min(396, Math.max(300, viewport.w - pad * 2));
    const maxPanelH = Math.min(
      504,
      Math.max(260, viewport.h - topSafe - bottomSafe - 24)
    );

    const cx = anchorCenter?.x ?? viewport.w - (isMobileViewport ? 32 : 52);
    const cy = anchorCenter?.y ?? (isMobileViewport ? 42 : 46);
    const orbRadius = isMobileViewport ? 32 : 38;
    const gap = 8;

    // Continuous smooth horizontal anchoring across the viewport (right-aligned on right, centered in middle, left-aligned on left)
    const ratioX = Math.min(
      1,
      Math.max(0, (cx - 42) / Math.max(1, viewport.w - 84))
    );
    const rawLeft = cx - ratioX * (panelW - 56) - 28;
    const left = Math.round(
      Math.min(viewport.w - panelW - pad, Math.max(pad, rawLeft))
    );

    // Automatically place below orb when there's comfortable room, otherwise flip cleanly above orb
    const belowTop = cy + orbRadius + gap;
    const spaceBelow = viewport.h - belowTop - bottomSafe;
    const spaceAbove = cy - orbRadius - gap - topSafe;
    const placeBelow =
      spaceBelow >= Math.min(maxPanelH, 300) || spaceBelow >= spaceAbove;

    let height: number;
    let top: number;
    if (placeBelow) {
      height = Math.round(Math.min(maxPanelH, Math.max(220, spaceBelow)));
      top = Math.round(
        Math.min(viewport.h - height - bottomSafe, Math.max(topSafe, belowTop))
      );
    } else {
      height = Math.round(Math.min(maxPanelH, Math.max(220, spaceAbove)));
      top = Math.round(
        Math.min(
          viewport.h - height - bottomSafe,
          Math.max(topSafe, cy - orbRadius - gap - height)
        )
      );
    }

    const originX = Math.round(
      Math.min(panelW - 16, Math.max(16, cx - left))
    );
    const originY = placeBelow ? 0 : height;

    return { left, top, width: panelW, height, placeBelow, originX, originY };
  }, [anchorCenter, viewport, isMobileViewport]);

  return (
    <>
    <AnimatePresence mode="wait">
      {isOpen && mode === 'mini' && (
        /* ==================== NON-BLOCKING FLOATING MINI CHAT (AUTO-FOLLOWS DRAGGABLE ORB) ==================== */
        <motion.section
          key="ai-chat-mini"
          ref={panelRef}
          data-ui-chrome
          data-chat-mini
          role="dialog"
          aria-modal="false"
          aria-label="AI 에이전트 미니 대화창"
          initial={{ opacity: 0, scale: 0.92, y: miniGeometry.placeBelow ? -12 : 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.93, y: miniGeometry.placeBelow ? -8 : 8 }}
          transition={
            isDraggingAnchor
              ? { duration: 0 }
              : { type: 'spring', stiffness: 320, damping: 28 }
          }
          onPointerDown={(e) => e.stopPropagation()}
          className={`fixed top-0 left-0 z-[400] ds-modal-shell border border-ds-border rounded-2xl text-ds-ink flex flex-col overflow-hidden pointer-events-auto shadow-[0_22px_56px_-12px_rgba(0,0,0,0.42)] ${
            isDraggingAnchor ? 'select-none' : ''
          }`}
          style={{
            left: `${miniGeometry.left}px`,
            top: `${miniGeometry.top}px`,
            width: `${miniGeometry.width}px`,
            height: `${miniGeometry.height}px`,
            background: 'color-mix(in srgb, var(--ds-bg-base) 96%, transparent)',
            transformOrigin: `${miniGeometry.originX}px ${miniGeometry.originY}px`,
            transition: isDraggingAnchor
              ? 'none'
              : 'left 180ms cubic-bezier(0.22,1,0.36,1), top 180ms cubic-bezier(0.22,1,0.36,1), height 180ms ease',
          }}
        >
          {/* Subtle top luminous accent hairline matching active HR rank orb color */}
          <div
            aria-hidden="true"
            className="h-[1.5px] w-full shrink-0"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${activeOrbHex}55 45%, ${activeOrbHex}cc 82%, transparent 100%)`,
            }}
          />

          {/* Compact Mini Header (Draggable handle moves both mini chat & linked orb) */}
          <div
            onPointerDown={(e) => {
              const target = e.target as HTMLElement;
              if (target.closest('button, input, a')) return;
              onHeaderDragStart?.(e);
            }}
            title="상단 바 또는 AI 구슬을 드래그해 자유롭게 이동할 수 있습니다"
            className={`flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-ds-border-subtle shrink-0 select-none touch-none ${
              isDraggingAnchor ? 'cursor-grabbing' : 'cursor-grab'
            }`}
            style={{
              background: 'color-mix(in srgb, var(--ds-bg-base) 98%, transparent)',
            }}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <GripHorizontal className="w-3.5 h-3.5 text-ds-ink/38 shrink-0" />
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor: activeOrbHex,
                }}
              />
              <h2 className="font-display text-[14px] font-semibold tracking-tight text-ds-ink whitespace-nowrap shrink-0">
                AI 에이전트
              </h2>
              <span className="hidden sm:inline-flex shrink-0">
                <DSBadge
                  tone="accent"
                  className="rounded-full px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap"
                >
                  출처 기반
                </DSBadge>
              </span>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleNewConversation}
                title="새 대화 시작"
                aria-label="새 대화 시작"
                className="w-7 h-7 rounded-lg ds-btn-ghost flex items-center justify-center cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleOpenHistoryPopup}
                title="이전 대화 항목 보기 (팝업 확장)"
                aria-label="이전 대화 항목 보기"
                className="h-7 px-2 rounded-lg ds-btn-ghost flex items-center gap-1 text-[11px] font-medium cursor-pointer whitespace-nowrap"
              >
                <History className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden min-[360px]:inline">이전 대화</span>
              </button>
              <button
                type="button"
                onClick={handleExpandPopup}
                title="전체 팝업으로 확장"
                aria-label="전체 팝업으로 확장"
                className="w-7 h-7 rounded-lg ds-btn-ghost flex items-center justify-center cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                title="미니 대화창 닫기"
                aria-label="미니 대화창 닫기"
                className="w-7 h-7 rounded-lg ds-btn-ghost flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Mini Chat Body */}
          <div className="flex-1 flex flex-col min-h-0">
            {activeThread.messages.length === 0 ? (
              <div
                data-scroll-area
                className="flex-1 overflow-y-auto mr-scroll px-4 py-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-ds-ink/60">
                      <Sparkles className="w-3.5 h-3.5 ds-accent-icon" />
                      <span>작업과 함께 바로 대화하세요</span>
                    </span>
                    <button
                      type="button"
                      onClick={onOpenSettings}
                      title="계정 메뉴에서 시스템 권한 변경"
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-ds-ink/[0.07] hover:bg-ds-ink/[0.12] border border-ds-ink/14 text-[10.5px] font-medium text-ds-ink/85 hover:text-ds-ink transition-colors cursor-pointer"
                    >
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full shrink-0"
                        style={{ backgroundColor: activeOrbHex }}
                      />
                      <span>{activeRankLabel}</span>
                      <span aria-hidden="true" className="opacity-40">·</span>
                      <SystemRoleIcon
                        role={activeSystemRole}
                        className="w-3 h-3 shrink-0 text-ds-ink/75"
                      />
                      <span>
                        {activeSystemRole} ({accessibleDocs.length}/
                        {documents.length})
                      </span>
                    </button>
                  </div>

                  <p className="text-[13.5px] leading-[1.6] font-medium text-ds-ink/90">
                    열람 권한이 있는 문서를 근거로 답하고,
                    <br />
                    항상 출처를 함께 보여드립니다.
                  </p>
                </div>

                {/* Compact Quick Prompts */}
                <div className="space-y-1.5">
                  <div className="text-[10.5px] font-medium text-ds-ink/45 px-0.5">
                    추천 질문
                  </div>
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => handleSendMessage(prompt)}
                      className="w-full text-left px-3 py-2 rounded-xl bg-ds-ink/7 hover:bg-ds-ink/15 border border-ds-ink/12 text-[12px] text-ds-ink/85 hover:text-ds-ink transition-all cursor-pointer flex items-center justify-between gap-2 group"
                    >
                      <span className="truncate">{prompt}</span>
                      <ChevronRight className="w-3.5 h-3.5 text-ds-ink/40 group-hover:text-ds-ink/80 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              renderMessageStream(true)
            )}

            {/* Real Error Notice */}
            {errorMsg && (
              <div className="ds-badge-danger mx-3 mb-1.5 px-3 py-1.5 rounded-lg text-[11.5px] flex items-center justify-between gap-2">
                <span className="leading-snug">{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  aria-label="오류 메시지 닫기"
                  className="text-status-danger-text hover:text-ds-ink cursor-pointer shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Compact Composer */}
            {renderComposer(true)}
          </div>
        </motion.section>
      )}

      {isOpen && mode === 'popup' && (
        /* ==================== FULL EXPANDED POPUP MODE (WITH HISTORY SIDEBAR) ==================== */
        <motion.div
          key="ai-chat-popup"
          data-ui-chrome
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[400] flex items-center justify-center px-3 sm:px-6 pt-7 md:pt-20 pb-20 md:pb-24 pointer-events-none"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {/* Dimmed backdrop in full popup mode — clicking scrim collapses or closes */}
          <div
            onClick={() => onChangeMode('mini')}
            className="ds-modal-scrim fixed inset-0 pointer-events-auto"
          />

          {/* Main Spatial Glass AI Agent Window (High-opacity shell prevents dashboard bleed-through) */}
          <motion.section
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="AI 에이전트 (출처 기반)"
            initial={{ opacity: 0, scale: 0.94, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 14 }}
            transition={{ type: 'spring', stiffness: 290, damping: 28 }}
            className="ds-modal-shell border border-ds-border shadow-2xl relative z-10 pointer-events-auto flex flex-col overflow-hidden rounded-2xl sm:rounded-3xl text-ds-ink w-[94vw] max-w-[1060px] h-[min(82dvh,680px)] sm:h-[min(76vh,680px)]"
            style={{
              background: 'color-mix(in srgb, var(--ds-bg-base) 97%, transparent)',
            }}
          >
            {/* ==================== HEADER ==================== */}
            <div
              className="flex items-center justify-between gap-2 px-4 sm:px-5 py-3 sm:py-3.5 border-b border-ds-border-subtle shrink-0"
              style={{
                background: 'color-mix(in srgb, var(--ds-bg-base) 99%, transparent)',
              }}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-xl bg-ds-ink/[0.06] border border-ds-border-subtle flex items-center justify-center shrink-0">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: activeOrbHex }}
                  />
                </div>
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <h2 className="font-display text-[16px] sm:text-[17px] font-semibold tracking-tight text-ds-ink whitespace-nowrap">
                    AI 에이전트
                  </h2>
                  <DSBadge
                    tone="accent"
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap"
                  >
                    출처 기반
                  </DSBadge>
                  <button
                    type="button"
                    onClick={onOpenSettings}
                    title="계정 메뉴에서 시스템 권한 변경"
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg ds-btn-ghost text-[11px] font-medium cursor-pointer whitespace-nowrap ml-0.5"
                  >
                    <SystemRoleIcon
                      role={activeSystemRole}
                      className="w-3 h-3 shrink-0 text-ds-ink/75"
                    />
                    <span>{activeRankLabel}</span>
                    <span aria-hidden="true" className="opacity-40">·</span>
                    <span className="tabular-nums">
                      {activeSystemRole} ({accessibleDocs.length}/
                      {documents.length}건 열람)
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                {/* Mobile History Drawer Toggle */}
                <button
                  type="button"
                  onClick={() => setMobileHistoryOpen((prev) => !prev)}
                  aria-label="대화 내역 열기"
                  className="md:hidden h-8 sm:h-9 px-2.5 rounded-xl ds-btn-ghost flex items-center gap-1.5 text-[12px] cursor-pointer"
                >
                  <History className="w-4 h-4" />
                  <span>내역</span>
                </button>

                {/* Collapse back to non-blocking Mini Window */}
                <button
                  type="button"
                  onClick={() => onChangeMode('mini')}
                  title="미니 대화창으로 축소"
                  aria-label="미니 대화창으로 축소"
                  className="h-8 sm:h-9 px-2.5 sm:px-3 rounded-xl ds-btn-ghost flex items-center gap-1.5 text-[12px] font-medium cursor-pointer"
                >
                  <Minimize2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline whitespace-nowrap">
                    미니 창
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="AI 에이전트 닫기"
                  className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl ds-btn-ghost flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4 sm:w-4.5 sm:h-4.5" />
                </button>
              </div>
            </div>

            {/* ==================== BODY (LEFT SIDEBAR + RIGHT CHAT AREA) ==================== */}
            <div className="flex flex-1 min-h-0 relative">
              {/* Desktop Left Sidebar: New Chat + Grouped History */}
              <aside className="hidden md:flex w-[236px] shrink-0 border-r border-ds-border-subtle px-4 py-4 flex-col justify-between bg-ds-surface-deep/55">
                {renderHistoryList()}
              </aside>

              {/* Mobile Slide-Over History Drawer inside Popup */}
              {mobileHistoryOpen && (
                <div className="md:hidden absolute inset-0 z-30 flex">
                  <div
                    className="w-[250px] max-w-[82%] h-full ds-modal-shell border-r border-ds-border px-4 py-4 flex flex-col justify-between shadow-2xl"
                    style={{
                      background: 'color-mix(in srgb, var(--ds-bg-base) 98%, transparent)',
                    }}
                  >
                    {renderHistoryList(() => setMobileHistoryOpen(false))}
                  </div>
                  <div
                    onClick={() => setMobileHistoryOpen(false)}
                    className="flex-1 ds-modal-scrim"
                  />
                </div>
              )}

              {/* Right Main Chat Canvas */}
              <div className="flex-1 flex flex-col min-w-0 min-h-0 relative">
                {activeThread.messages.length === 0 ? (
                  <div
                    data-scroll-area
                    className="flex-1 overflow-y-auto mr-scroll flex flex-col items-center justify-center px-6 py-6 text-center"
                  >
                    <div className="-mt-2 mb-1">
                      <PermissionOrb
                        permissionLevel={state.permissionLevel}
                        userRank={userRank}
                        systemRole={activeSystemRole}
                        variant="hero"
                        showSmile
                      />
                    </div>

                    <p className="text-[17px] sm:text-[18px] leading-[1.6] font-medium text-ds-ink/95 max-w-[440px] tracking-tight">
                      열람 권한이 있는 문서를 근거로 답하고,
                      <br />
                      항상 출처를 함께 보여줍니다.
                      <br />
                      궁금한 내용을 물어보세요.
                    </p>

                    <div className="mt-6 flex flex-wrap items-center justify-center gap-2 max-w-[540px]">
                      {QUICK_PROMPTS.map((prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() => handleSendMessage(prompt)}
                          className="px-3.5 py-1.5 rounded-full bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/14 text-[12px] text-ds-ink/82 hover:text-ds-ink transition-all cursor-pointer"
                        >
                          {prompt}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  renderMessageStream(false)
                )}

                {/* Real Error Notice */}
                {errorMsg && (
                  <div className="ds-badge-danger mx-5 sm:mx-7 mb-2 px-3.5 py-2 rounded-md text-[12px] flex items-center justify-between gap-3">
                    <span>{errorMsg}</span>
                    <button
                      type="button"
                      onClick={() => setErrorMsg(null)}
                      aria-label="오류 메시지 닫기"
                      className="text-status-danger-text hover:text-ds-ink cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                {/* Bottom Input Bar */}
                {renderComposer(false)}
              </div>
            </div>
          </motion.section>
        </motion.div>
      )}
    </AnimatePresence>

      {/* ==================== THREAD ACTION DROPDOWN MENU (PORTAL) ==================== */}
      {isOpen &&
        openThreadMenu &&
        (() => {
          const menuThread = threads.find(
            (t) => t.id === openThreadMenu.threadId
          );
          if (!menuThread) return null;
          const canDeleteThis = isOwnThread(menuThread);

          return createPortal(
            <div
              ref={threadMenuRef}
              role="menu"
              aria-label={`${menuThread.title} 관리 메뉴`}
              data-ui-chrome
              onPointerDown={(e) => e.stopPropagation()}
              style={{
                top: `${openThreadMenu.top}px`,
                left: `${openThreadMenu.left}px`,
              }}
              className="fixed z-[450] w-[148px] rounded-xl ds-modal-shell border border-ds-border shadow-2xl p-1 text-ds-ink"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => handleStartRenameThread(menuThread)}
                className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium text-ds-ink/88 hover:text-ds-ink hover:bg-ds-ink/10 flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Pencil className="w-3.5 h-3.5 shrink-0 text-ds-ink/70" />
                <span>제목 변경</span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => handleTogglePinThread(menuThread.id)}
                className="w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium text-ds-ink/88 hover:text-ds-ink hover:bg-ds-ink/10 flex items-center gap-2 transition-colors cursor-pointer"
              >
                {menuThread.pinned ? (
                  <>
                    <PinOff className="w-3.5 h-3.5 shrink-0 text-ds-ink/70" />
                    <span>고정 해제</span>
                  </>
                ) : (
                  <>
                    <Pin className="w-3.5 h-3.5 shrink-0 text-ds-ink/70" />
                    <span>상단 고정</span>
                  </>
                )}
              </button>

              <div className="my-1 border-t border-ds-ink/10" />

              <button
                type="button"
                role="menuitem"
                disabled={!canDeleteThis}
                title={
                  canDeleteThis
                    ? '대화 삭제'
                    : '본인의 대화만 삭제할 수 있습니다.'
                }
                onClick={() => handleRequestDeleteThread(menuThread)}
                className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium flex items-center gap-2 transition-colors ${
                  canDeleteThis
                    ? 'text-status-danger-text hover:bg-status-danger-soft cursor-pointer'
                    : 'text-ds-ink/35 cursor-not-allowed'
                }`}
              >
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span>대화 삭제</span>
              </button>
            </div>,
            document.body
          );
        })()}

      {/* ==================== THREAD DELETE CONFIRMATION MODAL (PORTAL) ==================== */}
      {isOpen &&
        deleteConfirmThreadId &&
        (() => {
          const targetThread = threads.find(
            (t) => t.id === deleteConfirmThreadId
          );
          if (!targetThread) return null;

          return createPortal(
            <div
              data-ui-chrome
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => setDeleteConfirmThreadId(null)}
              className="fixed inset-0 z-[460] ds-modal-scrim flex items-center justify-center p-4"
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="대화 삭제 확인"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-[380px] rounded-2xl ds-modal-shell border border-ds-border shadow-2xl p-5 text-ds-ink space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-xl ds-badge-danger flex items-center justify-center shrink-0">
                      <Trash2 className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-sm font-semibold text-ds-ink">
                        이 대화를 삭제하시겠습니까?
                      </h3>
                      <p className="text-[11.5px] text-ds-ink/60 mt-0.5">
                        삭제된 대화는 목록에서 즉시 제거됩니다.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmThreadId(null)}
                    aria-label="닫기"
                    className="w-7 h-7 rounded-lg hover:bg-ds-ink/12 flex items-center justify-center text-ds-ink/60 hover:text-ds-ink cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="rounded-xl bg-ds-ink/[0.05] border border-ds-ink/10 px-3.5 py-2.5 text-xs">
                  <div className="font-semibold text-ds-ink truncate">
                    {targetThread.title}
                  </div>
                  <p className="text-[11px] text-ds-ink/55 mt-1">
                    다른 대화 및 원본 문서에는 영향을 주지 않습니다.
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmThreadId(null)}
                    className="px-3.5 py-2 rounded-xl bg-ds-ink/[0.08] hover:bg-ds-ink/[0.15] text-xs font-semibold text-ds-ink transition-colors cursor-pointer"
                  >
                    취소
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmDeleteThread}
                    className="px-3.5 py-2 rounded-xl ds-btn-danger-solid text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>삭제</span>
                  </button>
                </div>
              </div>
            </div>,
            document.body
          );
        })()}
    </>
  );
};
