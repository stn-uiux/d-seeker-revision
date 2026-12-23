import React from 'react';
import {
  Building2,
  ClipboardList,
  FileText,
  Folder,
  FolderKanban,
  LayoutGrid,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { ScreenAnchorId } from '../types/bedroom';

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
}

export const DashboardIconSidebar: React.FC<DashboardIconSidebarProps> = ({
  activeModule,
  accessibleWidgetIds,
  onSelectModule,
}) => {
  const accessibleSet = new Set(accessibleWidgetIds);
  const visibleItems = SIDEBAR_ITEMS.filter(
    (item) => !item.anchorId || accessibleSet.has(item.anchorId)
  );

  return (
    <aside
      data-ui-chrome
      aria-label="대시보드 좌측 메뉴"
      className="fixed left-0 top-0 bottom-0 z-[145] w-[74px] sm:w-[82px] ds-modal-shell border-r border-ds-border-subtle flex flex-col items-center py-3 select-none shadow-lg"
    >
      {/* Brand mark / Home shortcut */}
      <button
        type="button"
        onClick={() => onSelectModule('home')}
        title="D-Seeker 대시보드 홈"
        aria-label="D-Seeker 대시보드 홈"
        className="w-10 h-10 rounded-2xl bg-ds-accent/15 hover:bg-ds-accent/25 border border-ds-accent/35 flex items-center justify-center mb-3 shrink-0 cursor-pointer transition-colors"
      >
        <span className="font-display text-sm font-extrabold tracking-tight ds-accent-text">
          DS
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
              className={`group relative w-full py-2 px-1 rounded-2xl flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
                active
                  ? 'bg-ds-accent/16 text-ds-ink shadow-xs'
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
        className="w-full h-[88px] shrink-0 border-t border-ds-ink/10 mt-1 flex items-end justify-center pb-1.5 pointer-events-none"
      >
        <span className="text-[9.5px] font-semibold text-ds-ink/50 tracking-tight">
          AI 에이전트
        </span>
      </div>
    </aside>
  );
};
