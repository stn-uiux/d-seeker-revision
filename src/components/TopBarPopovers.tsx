import React, { useState } from 'react';
import {
  AlertTriangle,
  BellRing,
  Check,
  Clock,
  FileText,
  FolderKanban,
  HelpCircle,
  Lock,
  LogOut,
  Pencil,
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
    <div className="ds-modal-shell border border-ds-ink/16 shadow-2xl w-[min(372px,calc(100vw-20px))] max-h-[calc(100dvh-84px)] rounded-2xl text-ds-ink flex flex-col overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-2.5 border-b border-ds-ink/10">
        <span className="font-display text-xs font-semibold text-ds-ink/75">
          알림
        </span>
        {notifications.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-semibold text-ds-ink/60 hover:text-ds-ink hover:underline cursor-pointer whitespace-nowrap"
          >
            지우기
          </button>
        )}
      </div>

      {/* Quick Orb Alert Preview Triggers */}
      {(onSimulateProjectAdminAlert || onSimulateUrgentReportAlert) && (
        <div className="px-3.5 py-2 border-b border-ds-ink/8 bg-ds-ink/[0.03] flex items-center justify-between gap-2 text-[11px]">
          <span className="text-ds-ink/55 font-medium whitespace-nowrap">
            구슬 알림 테스트
          </span>
          <div className="flex items-center gap-2.5">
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

      {/* Notification List */}
      <div className="max-h-[min(340px,48dvh)] overflow-y-auto mr-scroll px-2 py-2 flex flex-col gap-0.5">
        {notifications.length > 0 ? (
          notifications.map((item) => {
            const metaLine = [
              `'${item.fileName}'`,
              item.actor,
              item.date,
              item.extra,
            ]
              .filter(Boolean)
              .join(' · ');

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNotification(item)}
                className="w-full text-left px-2.5 py-2.5 rounded-xl hover:bg-ds-ink/[0.08] transition-colors flex items-center gap-3 cursor-pointer group"
              >
                <span
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                    item.type === 'urgent-report'
                      ? 'ds-badge-danger'
                      : 'ds-accent-badge'
                  }`}
                >
                  {item.type === 'upload' ? (
                    <Upload className="w-4 h-4" />
                  ) : item.type === 'project-admin' ? (
                    <FolderKanban className="w-4 h-4" />
                  ) : item.type === 'urgent-report' ? (
                    <AlertTriangle className="w-4 h-4" />
                  ) : (
                    <Pencil className="w-4 h-4" />
                  )}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-[13px] font-semibold text-ds-ink truncate">
                      {item.title}
                    </span>
                    {item.unread && (
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 rounded-full bg-ds-accent shrink-0"
                      />
                    )}
                  </div>
                  <div className="text-[11.5px] text-ds-ink/60 truncate mt-0.5 tabular-nums">
                    {metaLine}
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

      {/* Footer Action */}
      <div className="border-t border-ds-ink/10 px-4 py-2.5 flex justify-center">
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
    <div className="ds-modal-shell border border-ds-ink/16 shadow-2xl w-[min(344px,calc(100vw-20px))] max-h-[calc(100dvh-84px)] overflow-y-auto mr-scroll rounded-2xl p-3.5 text-ds-ink flex flex-col gap-3">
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
      <div className="px-1 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
            <span className="font-display text-xs font-semibold text-ds-ink">
              권한 전환 (시뮬레이션)
            </span>
          </div>
          <SystemRoleBadge role={currentSystemRole} size="xs" />
        </div>

        {/* 5 System Roles Grid */}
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
                className={`px-2.5 py-1.5 rounded-xl text-left text-[11px] font-medium flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                  selected
                    ? 'ds-btn-solid'
                    : 'bg-ds-ink/8 text-ds-ink/80 hover:bg-ds-ink/14'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <SystemRoleIcon
                    role={roleCfg.role}
                    className={`w-3 h-3 shrink-0 ${
                      selected ? 'text-current' : 'text-ds-ink/70'
                    }`}
                  />
                  <span className="truncate">{roleCfg.role}</span>
                </span>
                {selected && (
                  <Check className="w-3 h-3 shrink-0 opacity-85" />
                )}
              </button>
            );
          })}
        </div>

        {/* Read-Only Project Manager Status (No Self-Grant for General Users) */}
        <div className="mt-1 pt-2.5 border-t border-ds-ink/10">
          <div className="w-full px-3 py-2.5 rounded-xl border border-ds-ink/12 bg-ds-ink/[0.04] flex items-center justify-between gap-2.5">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-ds-ink">
                <Lock className="w-3 h-3 text-ds-ink/55 shrink-0" />
                <span>프로젝트 관리자 상태</span>
              </div>
              <p className="text-[10px] text-ds-ink/55 mt-0.5 leading-snug">
                시스템운용자·최고관리자만 사용자 관리에서 프로젝트별 지정 가능
              </p>
            </div>
            <span
              className={`px-2 py-0.5 rounded-lg text-[10.5px] font-semibold shrink-0 tabular-nums ${
                isProjectAdmin
                  ? 'bg-ds-accent/15 ds-accent-text border border-ds-accent/35'
                  : 'bg-ds-ink/10 text-ds-ink/60'
              }`}
            >
              {isProjectAdmin ? `${managedProjectCount}건` : '미지정'}
            </span>
          </div>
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
  if (!isOpen) return null;

  return (
    <div
      data-ui-chrome
      className="fixed inset-0 z-[120] ds-modal-scrim flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="mr-glass-card w-[min(480px,94vw)] max-h-[80dvh] rounded-3xl p-5 text-ds-ink flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 ds-accent-icon" />
            <h2 className="font-display text-base font-semibold">
              내 문서 변동 내역 전체 보기
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-full hover:bg-ds-ink/12 text-ds-ink/65 hover:text-ds-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto mr-scroll flex flex-col gap-1.5 pr-1">
          {items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl ds-surface-card px-3.5 py-2.5 flex items-center gap-3"
            >
              <span className="w-9 h-9 rounded-xl ds-accent-badge flex items-center justify-center shrink-0">
                {item.type === 'upload' ? (
                  <Upload className="w-4 h-4" />
                ) : (
                  <Pencil className="w-4 h-4" />
                )}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-ds-ink">
                  {item.title}
                </div>
                <div className="text-[11px] text-ds-ink/60 truncate mt-0.5 tabular-nums">
                  {[
                    `'${item.fileName}'`,
                    item.actor,
                    item.date,
                    item.extra,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFolder();
                }}
                className="ds-btn-ghost px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer shrink-0"
              >
                폴더 열기
              </button>
            </div>
          ))}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="ds-btn-solid px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          >
            확인
          </button>
        </div>
      </div>
    </div>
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
      title: '3면 공간 위젯 탐색',
      desc: '화면을 좌우로 드래그하거나 하단 내비게이션 버튼으로 일정, 검색, 문서, 게시판, 거래처, 프로젝트, 장표 생성 위젯으로 바로 이동할 수 있습니다.',
    },
    {
      title: '공간 스타일 · 배경 자유 변경',
      desc: '상단 컬러 휠에서 5가지 공간 테마와 배경 이미지를 따로 조합해 위젯·버튼·서비스 화면 전체에 일관되게 적용할 수 있습니다.',
    },
    {
      title: '내 계정 · 권한 등급 전환',
      desc: '상단 계정 메뉴에서 내 정보 확인과 7단계 권한 등급 변경을 한 번에 관리할 수 있습니다.',
    },
  ];

  return (
    <div
      data-ui-chrome
      className="fixed inset-0 z-[120] ds-modal-scrim flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="mr-glass-card w-[min(440px,94vw)] rounded-3xl p-5 text-ds-ink flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 ds-accent-icon" />
            <h2 className="font-display text-base font-semibold">
              D-Seeker 화면 안내
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="안내 닫기"
            className="p-1.5 rounded-full hover:bg-ds-ink/12 text-ds-ink/65 hover:text-ds-ink cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-col gap-2.5">
          {tips.map((tip, idx) => (
            <div
              key={tip.title}
              className="rounded-xl ds-surface-card px-3.5 py-3 flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-full ds-btn-accent text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                {idx + 1}
              </span>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-semibold text-ds-ink">
                  {tip.title}
                </div>
                <p className="text-[11.5px] text-ds-ink/65 leading-relaxed mt-0.5">
                  {tip.desc}
                </p>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="ds-btn-solid w-full py-2.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          <span>확인했습니다</span>
        </button>
      </div>
    </div>
  );
};
