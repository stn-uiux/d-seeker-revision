import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowUpRight,
  BellRing,
  Check,
  Clock,
  FileText,
  FolderKanban,
  FolderOpen,
  HelpCircle,
  LogOut,
  Pencil,
  Search,
  Shield,
  Sparkles,
  Upload,
  User,
  X,
} from 'lucide-react';
import {
  SYSTEM_ROLES_ASC,
  SystemRole,
  UserRank,
} from '../data/users';
import { SpinningUserOrb } from './SpinningUserOrb';
import {
  RankBadge,
  SystemRoleBadge,
  SystemRoleIcon,
} from './SystemRoleBadge';

export interface NotificationItem {
  id: string;
  type: 'upload' | 'edit' | 'project-admin' | 'urgent-report';
  title: string;
  fileName: string;
  actor: string;
  date: string;
  extra?: string;
  unread?: boolean;
  projectId?: string;
}

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'noti-1',
    type: 'upload',
    title: '새 문서 등록',
    fileName: '테스트_테스트.xlsx',
    actor: '안현정',
    date: '2026-12-04',
    unread: true,
  },
  {
    id: 'noti-2',
    type: 'upload',
    title: '새 문서 등록',
    fileName: '테스트.xlsx',
    actor: '안현정',
    date: '2026-12-04',
    unread: true,
  },
  {
    id: 'noti-3',
    type: 'edit',
    title: '문서 정보 변경',
    fileName: '테스트.xlsx',
    actor: '안현정',
    date: '2026-12-04',
    extra: '3번',
    unread: true,
  },
  {
    id: 'noti-4',
    type: 'upload',
    title: '새 문서 등록',
    fileName: '20261124_16_36_25.png',
    actor: '안현정',
    date: '2026-12-04',
  },
  {
    id: 'noti-5',
    type: 'edit',
    title: '문서 정보 변경',
    fileName: '20261124_16_36_25.png',
    actor: '안현정',
    date: '2026-12-04',
    extra: '메타정보',
  },
];

export const ARCHIVED_DOC_HISTORY: NotificationItem[] = [
  {
    id: 'hist-1',
    type: 'upload',
    title: '새 문서 등록',
    fileName: '2026_차세대_전송망_제안서_v2.pptx',
    actor: '안현정',
    date: '2026-12-02',
  },
  {
    id: 'hist-2',
    type: 'edit',
    title: '문서 정보 변경',
    fileName: '통합관제_NMS_연동방안.pdf',
    actor: '안현정',
    date: '2026-11-29',
    extra: '권한 Lv.5',
  },
  {
    id: 'hist-3',
    type: 'upload',
    title: '새 문서 등록',
    fileName: '보안점검_체크리스트_Q4.hwp',
    actor: '안현정',
    date: '2026-11-25',
  },
];

interface NotificationsPopoverProps {
  notifications: NotificationItem[];
  onClearAll: () => void;
  onSelectNotification: (item: NotificationItem) => void;
  onViewAllHistory: () => void;
  onSimulateProjectAdminAlert?: () => void;
  onSimulateUrgentReportAlert?: () => void;
}

export const NotificationsPopover: React.FC<NotificationsPopoverProps> = ({
  notifications,
  onClearAll,
  onSelectNotification,
  onViewAllHistory,
  onSimulateProjectAdminAlert,
  onSimulateUrgentReportAlert,
}) => {
  return (
    <div
      style={{ backgroundColor: 'var(--ds-bg-base)' }}
      className="ds-modal-shell border border-ds-border shadow-2xl w-[min(372px,calc(100vw-20px))] max-h-[calc(100dvh-84px)] rounded-2xl text-ds-ink flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2.5 border-b border-ds-border-subtle">
        <div className="flex items-center gap-2">
          <span className="font-display text-xs font-bold text-ds-ink">
            알림
          </span>
          {notifications.filter((n) => n.unread).length > 0 && (
            <span className="px-1.5 py-0.5 rounded-full ds-accent-badge text-[10px] font-bold tabular-nums leading-none">
              {notifications.filter((n) => n.unread).length}
            </span>
          )}
        </div>
        {notifications.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-[11.5px] font-medium text-ds-ink/60 hover:text-ds-ink hover:underline cursor-pointer whitespace-nowrap"
          >
            모두 지우기
          </button>
        )}
      </div>

      {/* Notification List — unified lightweight timeline tone matching DocumentHistoryModal */}
      <div className="max-h-[min(340px,46dvh)] overflow-y-auto mr-scroll divide-y divide-ds-border-subtle">
        {notifications.length > 0 ? (
          notifications.map((item) => {
            const detailLine = [
              `'${item.fileName}'`,
              item.actor,
              item.extra,
            ]
              .filter(Boolean)
              .join(' · ');
            const isUnread = Boolean(item.unread);
            const iconStyle =
              item.type === 'urgent-report'
                ? 'bg-status-danger-soft text-status-danger-text border-status-danger/25'
                : item.type === 'project-admin'
                  ? 'bg-status-warning-soft text-status-warning-text border-status-warning/25'
                  : item.type === 'upload'
                    ? 'bg-ds-accent/12 text-ds-accent-text border-ds-accent/25'
                    : 'bg-ds-ink/[0.06] text-ds-ink/70 border-ds-border-subtle';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNotification(item)}
                className={`w-full text-left px-3.5 py-2.5 transition-colors flex items-start gap-2.5 cursor-pointer group ${
                  isUnread
                    ? 'bg-ds-accent/[0.06] hover:bg-ds-accent/[0.11] border-l-2 border-ds-accent'
                    : 'opacity-72 hover:opacity-100 hover:bg-ds-ink/[0.05] border-l-2 border-transparent'
                }`}
              >
                <span
                  className={`w-6 h-6 mt-0.5 rounded-lg border flex items-center justify-center shrink-0 ${iconStyle}`}
                >
                  {item.type === 'upload' ? (
                    <Upload className="w-3 h-3" />
                  ) : item.type === 'project-admin' ? (
                    <FolderKanban className="w-3 h-3" />
                  ) : item.type === 'urgent-report' ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : (
                    <Pencil className="w-3 h-3" />
                  )}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`text-[12.5px] truncate ${
                          isUnread
                            ? 'font-semibold text-ds-ink'
                            : 'font-medium text-ds-ink/80'
                        }`}
                      >
                        {item.title}
                      </span>
                      {isUnread && (
                        <span
                          aria-label="읽지 않음"
                          className="w-1.5 h-1.5 rounded-full bg-ds-accent shrink-0"
                        />
                      )}
                    </div>
                    <span className="text-[10.5px] text-ds-ink/50 tabular-nums shrink-0">
                      {item.date}
                    </span>
                  </div>
                  <div className="text-[11px] text-ds-ink/60 truncate mt-0.5">
                    {detailLine}
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="py-10 text-center flex flex-col items-center gap-2 text-ds-ink/50">
            <FileText className="w-5 h-5 opacity-60" />
            <span className="text-xs font-medium">새로운 알림이 없습니다</span>
          </div>
        )}
      </div>

      {/* Preserved Orb Alert Simulation Triggers (discreet utility strip above footer) */}
      {(onSimulateProjectAdminAlert || onSimulateUrgentReportAlert) && (
        <div className="px-3.5 py-2 border-t border-ds-border-subtle bg-ds-ink/[0.02] flex items-center justify-between gap-2 text-[10.5px]">
          <span className="text-ds-ink/50 font-medium whitespace-nowrap">
            구슬 알림 테스트
          </span>
          <div className="flex items-center gap-2">
            {onSimulateProjectAdminAlert && (
              <button
                type="button"
                onClick={onSimulateProjectAdminAlert}
                className="inline-flex items-center gap-1 font-semibold ds-accent-text hover:underline cursor-pointer whitespace-nowrap"
                title="일반 알림 (구슬 중앙 입체 느낌표)"
              >
                <BellRing className="w-3 h-3 shrink-0" />
                <span>관리자 지정</span>
              </button>
            )}
            {onSimulateProjectAdminAlert && onSimulateUrgentReportAlert && (
              <span aria-hidden="true" className="text-ds-ink/25">
                ·
              </span>
            )}
            {onSimulateUrgentReportAlert && (
              <button
                type="button"
                onClick={onSimulateUrgentReportAlert}
                className="inline-flex items-center gap-1 font-semibold text-status-danger-text hover:underline cursor-pointer whitespace-nowrap"
                title="긴급 알림 (구슬 내부 적·청 회전 경광등)"
              >
                <AlertTriangle className="w-3 h-3 shrink-0" />
                <span>주간보고 마감(긴급)</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Footer Action */}
      <div className="border-t border-ds-border-subtle px-4 py-2.5 flex justify-center">
        <button
          type="button"
          onClick={onViewAllHistory}
          className="text-xs font-semibold ds-accent-text hover:underline cursor-pointer py-0.5"
        >
          내 문서 변동 내역 전체 보기
        </button>
      </div>
    </div>
  );
};

interface AccountPopoverProps {
  userName: string;
  userTeam: string;
  userTitle: string;
  userRank: UserRank;
  userAvatarUrl: string;
  userEmail: string;
  currentSystemRole: SystemRole;
  isProjectAdmin: boolean;
  managedProjectCount: number;
  activeThemeName?: string;
  onOpenThemeStudio?: () => void;
  onOpenProfileEdit?: () => void;
  onChangeSystemRole: (role: SystemRole) => void;
  onOpenGuide: () => void;
  onLogout: () => void;
  onClose: () => void;
}

export const AccountPopover: React.FC<AccountPopoverProps> = ({
  userName,
  userTeam,
  userTitle,
  userRank,
  userAvatarUrl,
  userEmail,
  currentSystemRole,
  isProjectAdmin,
  managedProjectCount,
  activeThemeName,
  onOpenThemeStudio,
  onOpenProfileEdit,
  onChangeSystemRole,
  onOpenGuide,
  onLogout,
  onClose,
}) => {
  const [showProfileDetail, setShowProfileDetail] = useState(false);

  return (
    <div
      style={{ backgroundColor: 'var(--ds-bg-base)' }}
      className="ds-modal-shell border border-ds-border shadow-2xl w-[min(344px,calc(100vw-20px))] max-h-[calc(100dvh-84px)] overflow-y-auto mr-scroll rounded-2xl p-3.5 text-ds-ink flex flex-col gap-3"
    >
      {/* Mobile-only Profile Header (revealed immediately when tapping circular orb button) */}
      <div className="flex md:hidden items-center gap-3 px-2 py-2.5 rounded-xl ds-surface-deep">
        <div className="shrink-0 overflow-visible pt-1">
          <SpinningUserOrb
            rank={userRank}
            roleCrest={currentSystemRole}
            size={38}
            avatarUrl={userAvatarUrl}
            userName={userName}
            showFloorGlow={false}
            spinDurationSec={6.2}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-[14px] font-bold text-ds-ink truncate">
              {userName}
            </span>
            <RankBadge rank={userRank} size="xs" />
            <SystemRoleBadge role={currentSystemRole} size="xs" />
          </div>
          <div className="text-[11px] text-ds-ink/60 truncate mt-0.5 tabular-nums">
            {userTeam} · {userEmail}
          </div>
        </div>
      </div>

      {/* Primary Account Menu (matches Reference #3) */}
      <div className="flex flex-col gap-0.5">
        <button
          type="button"
          onClick={() => setShowProfileDetail((prev) => !prev)}
          className="w-full px-3 py-2.5 rounded-xl hover:bg-ds-ink/[0.08] transition-colors flex items-center justify-between gap-2.5 text-[13px] font-medium text-ds-ink cursor-pointer"
        >
          <span className="flex items-center gap-2.5">
            <User className="w-4 h-4 text-ds-ink/70 shrink-0" />
            <span>내 정보</span>
          </span>
          <span className="text-[10.5px] text-ds-ink/55 font-medium">
            {showProfileDetail ? '접기' : `${userTeam} · ${userTitle}`}
          </span>
        </button>

        {showProfileDetail && (
          <div className="mx-1.5 mb-1.5 rounded-xl ds-surface-deep px-3 py-2.5 flex flex-col gap-2 text-[11.5px]">
            <div className="flex items-center gap-2.5 pb-2 pt-1 border-b border-ds-ink/10">
              <SpinningUserOrb
                rank={userRank}
                roleCrest={currentSystemRole}
                size={36}
                avatarUrl={userAvatarUrl}
                userName={userName}
                showFloorGlow={false}
                spinDurationSec={6.2}
              />
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-semibold text-ds-ink">{userName}</span>
                  <RankBadge rank={userRank} size="xs" />
                </div>
                <div className="text-[10.5px] text-ds-ink/55 truncate mt-0.5">
                  {userTeam}
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ds-ink/55">이메일</span>
              <span className="text-ds-ink/85 tabular-nums">{userEmail}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ds-ink/55">인사 직급</span>
              <RankBadge rank={userRank} size="xs" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ds-ink/55">시스템 권한</span>
              <SystemRoleBadge role={currentSystemRole} size="xs" />
            </div>
            <div className="flex items-center justify-between">
              <span className="text-ds-ink/55">프로젝트 관리자</span>
              <span
                className={`font-semibold tabular-nums ${
                  isProjectAdmin ? 'ds-accent-text' : 'text-ds-ink/60'
                }`}
              >
                {isProjectAdmin
                  ? `지정됨 (${managedProjectCount}개 과제)`
                  : '미지정'}
              </span>
            </div>
          </div>
        )}

        {/* 내 정보 수정 (우측 슬라이드 패널 진입) */}
        {onOpenProfileEdit && (
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenProfileEdit();
            }}
            className="w-full px-3 py-2.5 rounded-xl hover:bg-ds-ink/[0.08] transition-colors flex items-center gap-2.5 text-[13px] font-medium text-ds-ink cursor-pointer"
          >
            <Pencil className="w-4 h-4 text-ds-ink/70 shrink-0" />
            <span>내 정보 수정</span>
          </button>
        )}

        {/* Mobile-only Spatial Style & Color Switcher trigger */}
        {onOpenThemeStudio && (
          <button
            type="button"
            onClick={onOpenThemeStudio}
            className="flex md:hidden w-full px-3 py-2.5 rounded-xl hover:bg-ds-ink/[0.08] transition-colors items-center justify-between gap-2.5 text-[13px] font-medium text-ds-ink cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="w-4 h-4 rounded-full p-[1.5px] bg-white/90 shadow-sm shrink-0"
              >
                <span className="block w-full h-full rounded-full color-wheel-orb" />
              </span>
              <span>공간 스타일 변경</span>
            </span>
            {activeThemeName && (
              <span className="text-[10.5px] text-ds-ink/55 font-medium truncate max-w-[120px]">
                {activeThemeName}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            onClose();
            onOpenGuide();
          }}
          className="w-full px-3 py-2.5 rounded-xl hover:bg-ds-ink/[0.08] transition-colors flex items-center gap-2.5 text-[13px] font-medium text-ds-ink cursor-pointer"
        >
          <HelpCircle className="w-4 h-4 text-ds-ink/70 shrink-0" />
          <span>화면 안내 다시 보기</span>
        </button>
      </div>

      <div className="h-px bg-ds-ink/12" />

      {/* Compact 5-Role System Permission Switcher (Decoupled from HR Rank) */}
      <div className="px-1 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
            <span className="font-display text-xs font-semibold text-ds-ink">
              권한 전환 (시뮬레이션)
            </span>
          </div>
          <span className="text-[10.5px] text-ds-ink/50 tabular-nums">
            5단계 시스템 권한
          </span>
        </div>

        {/* 5 System Roles Grid — all 5 roles with consistent leading icons */}
        <div
          className="grid grid-cols-2 gap-1.5"
          role="radiogroup"
          aria-label="5가지 시스템 권한 선택"
        >
          {SYSTEM_ROLES_ASC.map((roleCfg) => {
            const selected = roleCfg.role === currentSystemRole;
            return (
              <button
                key={roleCfg.role}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChangeSystemRole(roleCfg.role)}
                className={`px-2.5 py-1.5 rounded-xl text-left text-[11px] flex items-center justify-between gap-1.5 transition-colors cursor-pointer border ${
                  selected
                    ? 'ds-surface-card-active border-ds-accent/40 text-ds-ink font-semibold'
                    : 'bg-ds-ink/[0.05] border-transparent text-ds-ink/80 hover:bg-ds-ink/[0.12] font-medium'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  {roleCfg.role === '팀원' ? (
                    <User
                      className={`w-3 h-3 shrink-0 ${
                        selected ? 'ds-accent-icon' : 'text-ds-ink/70'
                      }`}
                    />
                  ) : (
                    <SystemRoleIcon
                      role={roleCfg.role}
                      className={`w-3 h-3 shrink-0 ${
                        selected ? 'ds-accent-icon' : 'text-ds-ink/70'
                      }`}
                    />
                  )}
                  <span className="truncate">{roleCfg.role}</span>
                </span>
                {selected && (
                  <Check className="w-3 h-3 shrink-0 ds-accent-icon" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="h-px bg-ds-ink/12" />

      {/* Logout Row */}
      <button
        type="button"
        onClick={onLogout}
        className="w-full px-3 py-2.5 rounded-xl hover:bg-status-danger-soft text-ds-ink hover:text-status-danger-text transition-colors flex items-center gap-2.5 text-[13px] font-medium cursor-pointer"
      >
        <LogOut className="w-4 h-4 opacity-75 shrink-0" />
        <span>로그아웃</span>
      </button>
    </div>
  );
};

interface DocumentHistoryModalProps {
  isOpen: boolean;
  items: NotificationItem[];
  onClose: () => void;
  onOpenFolder: () => void;
}

export const DocumentHistoryModal: React.FC<DocumentHistoryModalProps> = ({
  isOpen,
  items,
  onClose,
  onOpenFolder,
}) => {
  const [filterType, setFilterType] = useState<'all' | 'upload' | 'edit'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const counts = useMemo(() => {
    let upload = 0;
    let edit = 0;
    for (const item of items) {
      if (item.type === 'upload') upload += 1;
      else if (item.type === 'edit') edit += 1;
    }
    return { all: items.length, upload, edit };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterType !== 'all' && item.type !== filterType) return false;
      if (!q) return true;
      return (
        item.fileName.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.actor.toLowerCase().includes(q) ||
        (item.extra?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [items, filterType, searchQuery]);

  const groupedByDate = useMemo(() => {
    const map = new Map<string, NotificationItem[]>();
    for (const item of filteredItems) {
      const key = item.date || '기타';
      const bucket = map.get(key);
      if (bucket) bucket.push(item);
      else map.set(key, [item]);
    }
    return Array.from(map.entries());
  }, [filteredItems]);

  if (!isOpen || typeof document === 'undefined') return null;

  const getActionMeta = (item: NotificationItem) => {
    if (item.type === 'upload') {
      return {
        label: '등록',
        icon: <Upload className="w-3.5 h-3.5" />,
        iconClass: 'bg-ds-accent/12 text-ds-accent-text border-ds-accent/25',
        pillClass: 'bg-ds-accent/12 ds-accent-text',
      };
    }
    if (item.type === 'urgent-report') {
      return {
        label: '긴급',
        icon: <AlertTriangle className="w-3.5 h-3.5" />,
        iconClass:
          'bg-status-danger-soft text-status-danger-text border-status-danger/25',
        pillClass: 'bg-status-danger-soft text-status-danger-text',
      };
    }
    if (item.type === 'project-admin') {
      return {
        label: '권한',
        icon: <Shield className="w-3.5 h-3.5" />,
        iconClass:
          'bg-status-warning-soft text-status-warning-text border-status-warning/25',
        pillClass: 'bg-status-warning-soft text-status-warning-text',
      };
    }
    return {
      label: '수정',
      icon: <Pencil className="w-3.5 h-3.5" />,
      iconClass: 'bg-ds-ink/[0.06] text-ds-ink/70 border-ds-ink/12',
      pillClass: 'bg-ds-ink/[0.08] text-ds-ink/75',
    };
  };

  return createPortal(
    <div
      data-ui-chrome
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[240] ds-modal-scrim flex items-end sm:items-center justify-center sm:p-4"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="문서 변동 내역"
        className="ds-modal-shell w-full sm:w-[min(620px,94vw)] h-[76dvh] sm:h-[560px] max-h-[86dvh] rounded-t-3xl sm:rounded-2xl border border-ds-border-default shadow-2xl text-ds-ink flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="px-5 pt-4 pb-3.5 border-b border-ds-border-subtle flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h2 className="font-display text-[15px] sm:text-base font-semibold tracking-tight text-ds-ink truncate">
              문서 변동 내역
            </h2>
            <span className="text-xs text-ds-ink/45 tabular-nums shrink-0">
              {filteredItems.length}건
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-8 h-8 -mr-1 rounded-xl ds-btn-ghost flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Filter & Search Toolbar */}
        <div className="px-5 py-2.5 border-b border-ds-border-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
          <div
            role="tablist"
            aria-label="변동 유형 필터"
            className="inline-flex items-center gap-1 self-start"
          >
            {(
              [
                { id: 'all', label: '전체', count: counts.all },
                { id: 'upload', label: '등록', count: counts.upload },
                { id: 'edit', label: '수정', count: counts.edit },
              ] as const
            ).map((tab) => {
              const active = filterType === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilterType(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    active
                      ? 'bg-ds-ink/12 text-ds-ink font-semibold'
                      : 'text-ds-ink/55 hover:text-ds-ink hover:bg-ds-ink/[0.05]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10.5px] tabular-nums ${
                      active ? 'text-ds-ink/75' : 'text-ds-ink/38'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 px-2.5 h-8 sm:w-[220px] rounded-xl ds-input">
            <Search className="w-3.5 h-3.5 text-ds-ink/40 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="문서명, 작성자 검색"
              aria-label="문서 변동 내역 검색"
              className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/40 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="검색어 지우기"
                className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Date-Grouped Flat Activity Timeline */}
        <div
          data-scroll-area
          className="flex-1 min-h-0 overflow-y-auto mr-scroll px-5 py-3"
        >
          {groupedByDate.length > 0 ? (
            <div className="flex flex-col gap-5">
              {groupedByDate.map(([dateLabel, dayItems]) => (
                <div key={dateLabel} className="flex flex-col">
                  <div className="flex items-center gap-2 pb-1.5">
                    <span className="text-[11px] font-semibold text-ds-ink/45 tracking-wide tabular-nums">
                      {dateLabel.replaceAll('-', '.')}
                    </span>
                    <span className="flex-1 h-px bg-ds-ink/[0.07]" />
                  </div>

                  <div className="divide-y divide-ds-ink/[0.06]">
                    {dayItems.map((item) => {
                      const meta = getActionMeta(item);
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenFolder();
                          }}
                          className="group w-full py-2.5 px-2 -mx-2 rounded-xl hover:bg-ds-ink/[0.05] transition-colors flex items-center gap-3 text-left cursor-pointer"
                        >
                          <span
                            className={`w-7 h-7 rounded-full border flex items-center justify-center shrink-0 ${meta.iconClass}`}
                          >
                            {meta.icon}
                          </span>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              {item.unread && (
                                <span
                                  aria-label="읽지 않음"
                                  className="w-1.5 h-1.5 rounded-full bg-ds-accent shrink-0"
                                />
                              )}
                              <span className="text-[13px] font-semibold text-ds-ink group-hover:text-ds-accent-text transition-colors truncate">
                                {item.fileName}
                              </span>
                              <span
                                className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold shrink-0 ${meta.pillClass}`}
                              >
                                {meta.label}
                              </span>
                            </div>

                            <div className="text-[11.5px] text-ds-ink/52 truncate mt-0.5">
                              {[
                                item.actor,
                                item.title,
                                item.extra ? `항목: ${item.extra}` : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </div>
                          </div>

                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-ds-ink/40 sm:opacity-0 sm:group-hover:opacity-100 group-hover:text-ds-accent-text transition-all shrink-0">
                            <span className="hidden sm:inline">문서함</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-12 text-center flex flex-col items-center gap-1.5">
              <Clock className="w-5 h-5 text-ds-ink/30" />
              <p className="text-xs font-medium text-ds-ink/60">
                조건에 맞는 문서 변동 내역이 없습니다.
              </p>
            </div>
          )}
        </div>

        {/* Minimal Footer */}
        <footer className="px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-ds-border-subtle flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-ds-ink/45">
            항목을 클릭하면 문서 폴더로 바로 이동합니다
          </span>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenFolder();
            }}
            className="ds-btn-ghost px-3 py-1.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0"
          >
            <FolderOpen className="w-3.5 h-3.5 opacity-75" />
            <span>문서함 열기</span>
          </button>
        </footer>
      </section>
    </div>,
    document.body
  );
};

interface WorkspaceGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const WorkspaceGuideModal: React.FC<WorkspaceGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  const tips = [
    {
      num: '01',
      title: '대시보드 · 3면 공간형 홈 & 좌측 메뉴 탐색',
      desc: '좌측 사이드바에서 통합검색·문서폴더·게시판·프로젝트·협력사·사용자·문서작성·보고서로 바로 이동할 수 있으며, 홈 화면에서는 대시보드 모드와 3면 공간형 모드를 자유롭게 전환할 수 있습니다.',
    },
    {
      num: '02',
      title: '5가지 공간 테마 · 배경 자유 조합',
      desc: '상단 컬러 휠에서 지금·휴양지(라이트)·서버실·집 거실·집무실 테마와 배경 이미지를 조합해 위젯과 서비스 화면 전체에 일관되게 적용할 수 있습니다.',
    },
    {
      num: '03',
      title: '7단계 인사 직급 · 5단계 시스템 권한 관리',
      desc: '상단 계정 메뉴에서 내 정보 확인 및 수정과 5단계 시스템 권한(팀원~최고관리자) 시뮬레이션 전환을 간편하게 테스트할 수 있습니다.',
    },
  ];

  return (
    <div
      data-ui-chrome
      className="fixed inset-0 z-[140] ds-modal-scrim flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="D-Seeker 화면 안내"
        style={{ backgroundColor: 'var(--ds-bg-base)' }}
        className="ds-modal-shell border border-ds-border shadow-2xl w-[min(460px,94vw)] max-h-[84dvh] rounded-2xl text-ds-ink flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-3.5 border-b border-ds-border-subtle flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 ds-accent-icon shrink-0" />
            <h2 className="font-display text-sm sm:text-base font-bold text-ds-ink">
              D-Seeker 화면 안내
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="안내 닫기"
            className="w-8 h-8 rounded-xl ds-btn-ghost flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto mr-scroll divide-y divide-ds-border-subtle px-5">
          {tips.map((tip) => (
            <div
              key={tip.num}
              className="py-3.5 flex items-start gap-3"
            >
              <span className="font-mono text-[11px] font-bold ds-accent-text tabular-nums pt-0.5 shrink-0">
                {tip.num}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold text-ds-ink">
                  {tip.title}
                </div>
                <p className="text-xs text-ds-ink/68 leading-relaxed mt-1 break-keep">
                  {tip.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <div className="px-5 py-3 border-t border-ds-border-subtle flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="ds-btn-accent px-4 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>확인</span>
          </button>
        </div>
      </div>
    </div>
  );
};
