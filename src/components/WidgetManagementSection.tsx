import React, { useEffect, useState } from 'react';
import { Reorder, useDragControls } from 'motion/react';
import {
  Building2,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderKanban,
  GripVertical,
  Info,
  MessageSquare,
  RotateCcw,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  MAIN_WIDGET_REGISTRY,
  MainViewMode,
  ScreenAnchorId,
  ViewModeLayoutConfig,
  WidgetPreferenceItem,
} from '../types/bedroom';

const WIDGET_META_MAP = MAIN_WIDGET_REGISTRY.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<ScreenAnchorId, (typeof MAIN_WIDGET_REGISTRY)[number]>
);

function renderWidgetIcon(id: ScreenAnchorId) {
  const cls = 'w-3.5 h-3.5 shrink-0';
  switch (id) {
    case 'search':
      return <Search className={cls} />;
    case 'docs':
      return <Folder className={cls} />;
    case 'board':
      return <MessageSquare className={cls} />;
    case 'partners':
      return <Building2 className={cls} />;
    case 'projects':
      return <FolderKanban className={cls} />;
    case 'users':
      return <Users className={cls} />;
    case 'docgen':
      return <Sparkles className={cls} />;
    case 'reports':
      return <FileSpreadsheet className={cls} />;
    default:
      return <FileText className={cls} />;
  }
}

interface WidgetOrderRowProps {
  item: WidgetPreferenceItem;
  isStartWidget: boolean;
  onSelectStart: (id: ScreenAnchorId) => void;
  onToggleVisible: (id: ScreenAnchorId) => void;
  radioGroupName: string;
}

const WidgetOrderRow: React.FC<WidgetOrderRowProps> = ({
  item,
  isStartWidget,
  onSelectStart,
  onToggleVisible,
  radioGroupName,
}) => {
  const dragControls = useDragControls();
  const meta = WIDGET_META_MAP[item.id];
  if (!meta) return null;

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={dragControls}
      whileDrag={{
        scale: 1.02,
        boxShadow: '0 10px 24px -6px rgba(0, 0, 0, 0.28)',
        zIndex: 20,
      }}
      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
      className={`relative flex items-center gap-2 px-2 py-1.5 rounded-xl border transition-colors select-none ${
        item.visible
          ? 'bg-ds-ink/[0.04] border-ds-ink/10 hover:bg-ds-ink/[0.08]'
          : 'bg-ds-ink/[0.02] border-ds-ink/6 opacity-50'
      }`}
    >
      {/* 1. Drag Handle */}
      <button
        type="button"
        onPointerDown={(e) => {
          e.preventDefault();
          dragControls.start(e);
        }}
        aria-label={`${meta.labelKo} 순서 이동`}
        title="드래그하여 순서 변경"
        className="w-5 h-6 flex items-center justify-center text-ds-ink/45 hover:text-ds-ink/85 cursor-grab active:cursor-grabbing touch-none shrink-0"
      >
        <GripVertical className="w-3.5 h-3.5" />
      </button>

      {/* 2. Widget Icon */}
      <span
        className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
          item.visible
            ? 'bg-ds-ink/[0.08] ds-accent-icon'
            : 'bg-ds-ink/[0.05] text-ds-ink/45'
        }`}
      >
        {renderWidgetIcon(item.id)}
      </span>

      {/* 3. Widget Name */}
      <span className="flex-1 min-w-0 text-xs font-medium text-ds-ink truncate">
        {meta.labelKo}
      </span>

      {/* 4. Start Widget Radio */}
      <label
        title={
          item.visible
            ? `${meta.labelKo}을(를) 시작 위젯으로 선택`
            : '숨김 상태인 위젯은 시작 위젯으로 선택할 수 없습니다.'
        }
        className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10.5px] shrink-0 ${
          item.visible
            ? 'cursor-pointer hover:bg-ds-ink/[0.07] text-ds-ink/75'
            : 'cursor-not-allowed text-ds-ink/35'
        }`}
      >
        <input
          type="radio"
          name={radioGroupName}
          checked={isStartWidget}
          disabled={!item.visible}
          onChange={() => onSelectStart(item.id)}
          className="w-3 h-3 accent-[var(--fd-accent)] cursor-pointer disabled:cursor-not-allowed"
        />
        <span className={isStartWidget ? 'ds-accent-text font-semibold' : ''}>
          시작
        </span>
      </label>

      {/* 5. Visibility Switch */}
      <button
        type="button"
        role="switch"
        aria-checked={item.visible}
        aria-label={`${meta.labelKo} ${item.visible ? '숨기기' : '표시하기'}`}
        onClick={() => onToggleVisible(item.id)}
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
          item.visible
            ? 'bg-[var(--fd-accent)] border-transparent'
            : 'bg-ds-ink/18 border-ds-ink/15'
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
            item.visible ? 'translate-x-[18px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
    </Reorder.Item>
  );
};

interface WidgetManagementSectionProps {
  mode: MainViewMode;
  config: ViewModeLayoutConfig;
  accessibleWidgetIds: ScreenAnchorId[];
  onChangeConfig: (next: ViewModeLayoutConfig) => void;
  onRequestReset?: () => void;
}

export const WidgetManagementSection: React.FC<WidgetManagementSectionProps> = ({
  mode,
  config,
  accessibleWidgetIds,
  onChangeConfig,
  onRequestReset,
}) => {
  const [notice, setNotice] = useState<string | null>(null);

  // Clear notice when switching active mode inside settings
  useEffect(() => {
    setNotice(null);
  }, [mode]);

  const accessibleSet = new Set(accessibleWidgetIds);
  const displayedWidgets = config.widgets.filter((w) =>
    accessibleSet.has(w.id)
  );
  const visibleCount = displayedWidgets.filter((w) => w.visible).length;

  const handleReorder = (nextDisplayed: WidgetPreferenceItem[]) => {
    // Preserve any inaccessible widgets at the end without losing their order
    const inaccessible = config.widgets.filter((w) => !accessibleSet.has(w.id));
    onChangeConfig({
      ...config,
      widgets: [...nextDisplayed, ...inaccessible],
    });
  };

  const handleSelectStart = (id: ScreenAnchorId) => {
    const target = displayedWidgets.find((w) => w.id === id);
    if (!target || !target.visible) return;
    setNotice(null);
    onChangeConfig({
      ...config,
      startWidgetId: id,
    });
  };

  const handleToggleVisible = (id: ScreenAnchorId) => {
    const target = displayedWidgets.find((w) => w.id === id);
    if (!target) return;

    // Prevent hiding the last remaining visible widget
    if (target.visible && visibleCount <= 1) {
      setNotice('최소 1개 이상의 위젯은 표시되어야 합니다.');
      return;
    }

    const nextWidgets = config.widgets.map((w) =>
      w.id === id ? { ...w, visible: !w.visible } : w
    );

    let nextStartId = config.startWidgetId;
    let nextNotice: string | null = null;

    // If hiding the current start widget, automatically reassign to the next visible widget
    if (target.visible && config.startWidgetId === id) {
      const accessibleNext = nextWidgets.filter((w) => accessibleSet.has(w.id));
      const hiddenIdx = accessibleNext.findIndex((w) => w.id === id);
      const after = accessibleNext
        .slice(hiddenIdx + 1)
        .find((w) => w.visible);
      const before = accessibleNext
        .slice(0, hiddenIdx)
        .find((w) => w.visible);
      const fallback = after ?? before;
      if (fallback) {
        nextStartId = fallback.id;
        if (mode === 'spatial') {
          const fallbackLabel =
            WIDGET_META_MAP[fallback.id]?.labelKo ?? fallback.id;
          nextNotice = `시작 위젯이 숨김 처리되어 「${fallbackLabel}」 위젯으로 자동 변경되었습니다.`;
        }
      }
    }

    setNotice(nextNotice);
    onChangeConfig({
      widgets: nextWidgets,
      startWidgetId: nextStartId,
    });
  };

  const isDashboard = mode === 'dashboard';

  return (
    <div className="flex flex-col gap-2 pb-3 border-b border-ds-ink/10">
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="font-semibold text-ds-ink/80">
          위젯 관리 ({isDashboard ? '대시보드' : '공간형'})
        </span>
        <div className="flex items-center gap-2">
          <span className="text-ds-ink/55 tabular-nums">
            표시 {visibleCount}/{displayedWidgets.length}
          </span>
          {onRequestReset && (
            <button
              type="button"
              onClick={onRequestReset}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-ds-ink/[0.08] hover:bg-ds-ink/[0.15] text-[10.5px] font-medium text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>기본 배치로 초기화</span>
            </button>
          )}
        </div>
      </div>

      <p className="text-[10.5px] text-ds-ink/52 leading-snug">
        {isDashboard
          ? "표시할 위젯을 켜거나 끄세요. 순서와 크기는 상단 '위젯 편집'에서 직접 변경할 수 있습니다."
          : '좌측 핸들을 드래그해 순서를 바꾸고, 시작 위젯과 표시 여부를 설정하세요.'}
      </p>

      {isDashboard ? (
        <div className="flex flex-col gap-1.5 max-h-[244px] overflow-y-auto mr-scroll pr-0.5">
          {displayedWidgets.map((item) => {
            const meta = WIDGET_META_MAP[item.id];
            if (!meta) return null;
            return (
              <div
                key={item.id}
                className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl border transition-colors select-none ${
                  item.visible
                    ? 'bg-ds-ink/[0.04] border-ds-ink/10 hover:bg-ds-ink/[0.08]'
                    : 'bg-ds-ink/[0.02] border-ds-ink/6 opacity-50'
                }`}
              >
                <span
                  className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                    item.visible
                      ? 'bg-ds-ink/[0.08] ds-accent-icon'
                      : 'bg-ds-ink/[0.05] text-ds-ink/45'
                  }`}
                >
                  {renderWidgetIcon(item.id)}
                </span>
                <span className="flex-1 min-w-0 text-xs font-medium text-ds-ink truncate">
                  {meta.labelKo}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.visible}
                  aria-label={`${meta.labelKo} ${item.visible ? '숨기기' : '표시하기'}`}
                  onClick={() => handleToggleVisible(item.id)}
                  className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors cursor-pointer ${
                    item.visible
                      ? 'bg-[var(--fd-accent)] border-transparent'
                      : 'bg-ds-ink/18 border-ds-ink/15'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm transition-transform ${
                      item.visible ? 'translate-x-[18px]' : 'translate-x-[3px]'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <Reorder.Group
          axis="y"
          values={displayedWidgets}
          onReorder={handleReorder}
          className="flex flex-col gap-1.5 max-h-[244px] overflow-y-auto mr-scroll pr-0.5"
        >
          {displayedWidgets.map((item) => (
            <WidgetOrderRow
              key={item.id}
              item={item}
              isStartWidget={config.startWidgetId === item.id}
              onSelectStart={handleSelectStart}
              onToggleVisible={handleToggleVisible}
              radioGroupName={`start-widget-${mode}`}
            />
          ))}
        </Reorder.Group>
      )}

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl ds-badge-warning px-2.5 py-1.5 text-[11px] flex items-start gap-1.5 leading-snug"
        >
          <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          <span>{notice}</span>
        </div>
      )}
    </div>
  );
};
