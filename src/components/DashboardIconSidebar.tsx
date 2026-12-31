import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Building2,
  ClipboardList,
  FileText,
  Folder,
  FolderKanban,
  LayoutGrid,
  Menu,
  Pencil,
  Search,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { ScreenAnchorId } from '../types/bedroom';
import { DSeekerOrbLogo } from './LoginScreen';

export type DashboardSidebarModuleId =
  | 'home'
  | 'integrated-search'
  | 'docs-folder'
  | 'board'
  | 'projects'
  | 'partners'
  | 'users'
  | 'doc-autogen'
  | 'report-writer';

interface SidebarNavItem {
  id: DashboardSidebarModuleId;
  label: string;
  fullLabel: string;
  anchorId?: ScreenAnchorId;
  Icon: React.ComponentType<{ className?: string }>;
}

const SIDEBAR_ITEMS: SidebarNavItem[] = [
  {
    id: 'home',
    label: '홈',
    fullLabel: '대시보드 홈',
    Icon: LayoutGrid,
  },
  {
    id: 'integrated-search',
    label: '통합검색',
    fullLabel: '통합 문서 검색',
    anchorId: 'search',
    Icon: Search,
  },
  {
    id: 'docs-folder',
    label: '문서폴더',
    fullLabel: '문서 폴더',
    anchorId: 'docs',
    Icon: Folder,
  },
  {
    id: 'board',
    label: '게시판',
    fullLabel: '사내 게시판',
    anchorId: 'board',
    Icon: ClipboardList,
  },
  {
    id: 'projects',
    label: '프로젝트',
    fullLabel: '프로젝트 관리',
    anchorId: 'projects',
    Icon: FolderKanban,
  },
  {
    id: 'partners',
    label: '협력사',
    fullLabel: '협력사 관리',
    anchorId: 'partners',
    Icon: Building2,
  },
  {
    id: 'users',
    label: '사용자',
    fullLabel: '사용자 구성도',
    anchorId: 'users',
    Icon: Users,
  },
  {
    id: 'doc-autogen',
    label: '문서작성',
    fullLabel: '문서 자동 생성',
    anchorId: 'docgen',
    Icon: Sparkles,
  },
  {
    id: 'report-writer',
    label: '보고서',
    fullLabel: '주간·월간보고',
    anchorId: 'reports',
    Icon: FileText,
  },
];

interface DashboardIconSidebarProps {
  activeModule: DashboardSidebarModuleId;
  accessibleWidgetIds: ScreenAnchorId[];
  onSelectModule: (moduleId: DashboardSidebarModuleId) => void;
  /** Mobile top nav bar slots & handlers (< 768px) */
  sessionTimerSlot?: React.ReactNode;
  profileAvatarSlot?: React.ReactNode;
  userName?: string;
  userSubLabel?: string;
  hasUnreadNotifications?: boolean;
  activePopover?: 'color' | 'notifications' | 'account' | null;
  onToggleNotifications?: () => void;
  onToggleSettings?: () => void;
  onToggleAccount?: () => void;
  onOpenProfileEdit?: () => void;
  onOpenAIChat?: () => void;
}

export const DashboardIconSidebar: React.FC<DashboardIconSidebarProps> = ({
  activeModule,
  accessibleWidgetIds,
  onSelectModule,
  sessionTimerSlot,
  profileAvatarSlot,
  userName,
  userSubLabel,
  hasUnreadNotifications = false,
  activePopover = null,
  onToggleNotifications,
  onToggleSettings,
  onToggleAccount,
  onOpenProfileEdit,
  onOpenAIChat,
}) => {
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  const accessibleSet = new Set(accessibleWidgetIds);
  const visibleItems = SIDEBAR_ITEMS.filter(
    (item) => !item.anchorId || accessibleSet.has(item.anchorId)
  );
  const activeItem =
    visibleItems.find((item) => item.id === activeModule) ?? visibleItems[0];

  useEffect(() => {
    if (!isMobileDrawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsMobileDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isMobileDrawerOpen]);

  const handleMobilePickModule = (id: DashboardSidebarModuleId) => {
    setIsMobileDrawerOpen(false);
    onSelectModule(id);
  };

  return (
    <>
      {/* ==================== DESKTOP / TABLET (>= 768px): PERSISTENT LEFT ICON RAIL ==================== */}
      <aside
        data-ui-chrome
        aria-label="대시보드 좌측 메뉴"
        className="hidden md:flex fixed left-0 top-0 bottom-0 z-[145] w-[82px] ds-modal-shell ds-modal-shell-opaque border-r border-ds-border-subtle flex-col items-center py-3 select-none shadow-lg"
      >
        {/* Brand mark / Home shortcut */}
        <button
          type="button"
          onClick={() => onSelectModule('home')}
          title="D-Seeker 대시보드 홈"
          aria-label="D-Seeker 대시보드 홈"
          className="w-[68px] py-1.5 rounded-2xl hover:bg-ds-ink/[0.08] flex flex-col items-center justify-center gap-1 mb-2 shrink-0 cursor-pointer transition-all hover:scale-105 active:scale-95"
        >
          <DSeekerOrbLogo className="w-8 h-8 shrink-0 overflow-visible" />
          <span className="font-display text-[9.5px] font-semibold tracking-tight text-ds-ink/75 leading-none whitespace-nowrap">
            D-Seeker
          </span>
        </button>

        <div className="w-8 h-px bg-ds-ink/10 mb-2.5 shrink-0" />

        {/* Vertical Icon Navigation */}
        <nav className="flex-1 min-h-0 w-full overflow-y-auto mr-scroll flex flex-col items-center gap-1 px-1.5 pb-2">
          {visibleItems.map((item) => {
            const active = activeModule === item.id;
            const Icon = item.Icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectModule(item.id)}
                title={item.fullLabel}
                aria-current={active ? 'page' : undefined}
                className={`group relative w-full py-2 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-colors duration-75 cursor-pointer ${
                  active
                    ? 'ds-nav-item-active bg-ds-accent/16 text-ds-ink shadow-xs'
                    : 'text-ds-ink/60 hover:text-ds-ink hover:bg-ds-ink/[0.08]'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-6 rounded-r-full bg-[var(--fd-accent)]"
                  />
                )}
                <Icon
                  className={`w-[18px] h-[18px] shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                    active ? 'ds-accent-icon' : ''
                  }`}
                />
                <span
                  className={`text-[10px] leading-tight tracking-tight truncate max-w-full ${
                    active ? 'font-bold text-ds-ink' : 'font-medium'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Dedicated Bottom Cradle for Floating AI Agent Orb */}
        <div
          aria-hidden="true"
          className="w-full h-[80px] shrink-0 border-t border-ds-ink/10 mt-1 pointer-events-none"
        />
      </aside>

      {/* ==================== MOBILE (< 768px): COMPACT TOP NAV BAR (햄버거 + 시계·검색·알림·설정·프로필) ==================== */}
      <nav
        data-ui-chrome
        aria-label="모바일 상단 내비게이션"
        className="md:hidden fixed top-0 inset-x-0 z-[155] h-[54px] ds-modal-shell border-b border-ds-border-subtle px-2.5 flex items-center justify-between gap-1.5 shadow-sm select-none"
      >
        {/* Left: Hamburger + Active Page Title */}
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            onClick={() => setIsMobileDrawerOpen(true)}
            aria-label="전체 메뉴 열기"
            aria-expanded={isMobileDrawerOpen}
            className="w-9 h-9 rounded-xl bg-ds-ink/[0.06] hover:bg-ds-ink/[0.14] border border-ds-ink/12 flex items-center justify-center text-ds-ink cursor-pointer shrink-0 transition-colors"
          >
            <Menu className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            onClick={() => onSelectModule('home')}
            aria-label="D-Seeker 대시보드 홈"
            className="flex items-center gap-1.5 min-w-0 cursor-pointer"
          >
            <DSeekerOrbLogo className="w-6 h-6 shrink-0 overflow-visible" />
            <span className="font-display text-sm font-bold tracking-tight text-ds-ink truncate">
              {activeItem?.fullLabel ?? 'D-Seeker'}
            </span>
          </button>
        </div>

        {/* Right: Session Clock + Search + Notifications + Theme Settings + Profile */}
        <div className="flex items-center gap-1.5 shrink-0">
          {sessionTimerSlot && (
            <div className="hidden min-[400px]:block scale-[0.84] origin-right -ml-3 mr-0.5 shrink-0">
              {sessionTimerSlot}
            </div>
          )}

          <button
            type="button"
            onClick={() => onSelectModule('integrated-search')}
            aria-label="통합 검색"
            title="통합 검색"
            className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
              activeModule === 'integrated-search'
                ? 'ds-btn-accent'
                : 'bg-ds-ink/[0.06] hover:bg-ds-ink/[0.14] text-ds-ink/85'
            }`}
          >
            <Search className="w-4 h-4" />
          </button>

          {onToggleNotifications && (
            <button
              type="button"
              data-mobile-nav-popover-trigger
              onClick={onToggleNotifications}
              aria-label="알림"
              title="알림"
              className={`relative w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                activePopover === 'notifications'
                  ? 'ds-btn-solid'
                  : 'bg-ds-ink/[0.06] hover:bg-ds-ink/[0.14] text-ds-ink/85'
              }`}
            >
              <Bell className="w-4 h-4" />
              {hasUnreadNotifications && (
                <span
                  aria-hidden="true"
                  className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-ds-accent ring-2 ring-ds-base"
                />
              )}
            </button>
          )}

          {onToggleSettings && (
            <button
              type="button"
              data-mobile-nav-popover-trigger
              onClick={onToggleSettings}
              aria-label="공간 스타일 및 화면 설정"
              title="화면 설정"
              className={`w-8 h-8 rounded-full p-[2.5px] bg-white/90 shadow-xs shrink-0 transition-transform cursor-pointer ${
                activePopover === 'color'
                  ? 'ring-2 ring-ds-accent ring-offset-1 ring-offset-ds-base'
                  : ''
              }`}
            >
              <span className="block w-full h-full rounded-full color-wheel-orb" />
            </button>
          )}

          {onToggleAccount && (
            <button
              type="button"
              data-mobile-nav-popover-trigger
              onClick={onToggleAccount}
              aria-label="내 계정 및 프로필"
              title={userName ? `${userName} 프로필` : '내 프로필'}
              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all overflow-visible ${
                activePopover === 'account'
                  ? 'ring-2 ring-ds-accent'
                  : 'hover:scale-105'
              }`}
            >
              {profileAvatarSlot}
            </button>
          )}
        </div>
      </nav>

      {/* ==================== MOBILE (< 768px): LEFT SLIDE NAVIGATION DRAWER (ALL 9 MENUS) ==================== */}
      <AnimatePresence>
        {isMobileDrawerOpen && (
          <motion.div
            key="mobile-dashboard-drawer"
            data-ui-chrome
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => setIsMobileDrawerOpen(false)}
            className="md:hidden fixed inset-0 z-[240] ds-modal-scrim flex"
          >
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 34 }}
              onClick={(e) => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-label="D-Seeker 전체 메뉴"
              className="w-[276px] max-w-[82vw] h-full ds-modal-shell border-r border-ds-border-subtle shadow-2xl text-ds-ink flex flex-col overflow-hidden"
            >
              {/* Drawer Header */}
              <div className="px-4 py-3.5 border-b border-ds-ink/10 flex items-center justify-between gap-2 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                  <DSeekerOrbLogo className="w-8 h-8 shrink-0 overflow-visible" />
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold text-ds-ink truncate">
                      {userName || 'D-Seeker'}
                    </div>
                    {userSubLabel && (
                      <div className="text-[10.5px] text-ds-ink/55 truncate">
                        {userSubLabel}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMobileDrawerOpen(false)}
                  aria-label="메뉴 닫기"
                  className="w-8 h-8 rounded-xl ds-btn-ghost flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Drawer Menu List (All Accessible Modules) */}
              <nav className="flex-1 min-h-0 overflow-y-auto mr-scroll p-2.5 flex flex-col gap-1">
                {visibleItems.map((item) => {
                  const active = activeModule === item.id;
                  const Icon = item.Icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleMobilePickModule(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`relative w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-3 transition-colors cursor-pointer ${
                        active
                          ? 'bg-ds-accent/16 text-ds-ink font-semibold'
                          : 'text-ds-ink/75 hover:text-ds-ink hover:bg-ds-ink/[0.07] font-medium'
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-r-full bg-[var(--fd-accent)]"
                        />
                      )}
                      <Icon
                        className={`w-[18px] h-[18px] shrink-0 ${
                          active ? 'ds-accent-icon' : 'text-ds-ink/60'
                        }`}
                      />
                      <span className="text-[13px] truncate">
                        {item.fullLabel}
                      </span>
                    </button>
                  );
                })}
              </nav>

              {/* Drawer Footer: Session Timer (on ultra-narrow phones) + Quick Utility Actions */}
              <div className="px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-ds-ink/10 flex flex-col gap-1.5 shrink-0 bg-ds-ink/[0.02]">
                {sessionTimerSlot && (
                  <div className="min-[400px]:hidden flex items-center justify-between px-2 py-1 rounded-xl bg-ds-ink/[0.04] mb-0.5">
                    <span className="text-[11px] font-medium text-ds-ink/60">
                      세션 시간
                    </span>
                    <div className="scale-[0.88] origin-right">
                      {sessionTimerSlot}
                    </div>
                  </div>
                )}
                {onOpenAIChat && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      onOpenAIChat();
                    }}
                    className="w-full h-9 px-3 rounded-xl ds-btn-accent text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>AI 에이전트 열기</span>
                  </button>
                )}
                {onOpenProfileEdit && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsMobileDrawerOpen(false);
                      onOpenProfileEdit();
                    }}
                    className="w-full h-8 px-3 rounded-xl bg-ds-ink/[0.06] hover:bg-ds-ink/[0.12] text-[11.5px] font-medium text-ds-ink/85 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Pencil className="w-3 h-3" />
                    <span>내 정보 수정</span>
                  </button>
                )}
              </div>
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
