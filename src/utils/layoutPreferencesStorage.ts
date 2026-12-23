import {
  createDefaultMainLayoutPreferences,
  createDefaultViewModeLayoutConfig,
  DashboardWidgetSize,
  MAIN_WIDGET_REGISTRY,
  MainLayoutPreferences,
  MainViewMode,
  ScreenAnchorId,
  ViewModeLayoutConfig,
  WidgetPreferenceItem,
} from '../types/bedroom';

const STORAGE_KEY_PREFIX = 'dseeker_main_layout_prefs_v1';

export interface UserMainLayoutSnapshot {
  version: 1;
  viewMode: MainViewMode;
  preferences: MainLayoutPreferences;
  updatedAt: string;
}

export interface LoadLayoutPreferencesResult {
  viewMode: MainViewMode;
  preferences: MainLayoutPreferences;
  recoveredFromError: boolean;
}

export interface SaveLayoutPreferencesResult {
  ok: boolean;
  errorMessage?: string;
}

const REGISTRY_BY_ID = new Map(MAIN_WIDGET_REGISTRY.map((w) => [w.id, w]));

function isValidDashboardSize(value: unknown): value is DashboardWidgetSize {
  return value === 'S' || value === 'M' || value === 'L' || value === 'XL';
}

function getStorageKey(userId: string): string {
  const safeId = (userId || 'anonymous').trim() || 'anonymous';
  return `${STORAGE_KEY_PREFIX}:${safeId}`;
}

/**
 * Validates and normalizes a single mode's layout config:
 * - Drops unknown widget IDs and duplicates
 * - Appends any newly added widgets from MAIN_WIDGET_REGISTRY without losing saved order
 * - Enforces allowedDashboardSizes per widget (prevents content clipping)
 * - Guarantees at least 1 accessible widget is visible
 * - Guarantees startWidgetId points to a visible, accessible widget
 */
export function sanitizeViewModeLayoutConfig(
  raw: unknown,
  mode: MainViewMode,
  accessibleWidgetIds: ScreenAnchorId[]
): ViewModeLayoutConfig {
  const fallback = createDefaultViewModeLayoutConfig(mode);
  if (!raw || typeof raw !== 'object') return fallback;

  const obj = raw as {
    widgets?: unknown;
    startWidgetId?: unknown;
  };

  if (!Array.isArray(obj.widgets)) return fallback;

  const seen = new Set<ScreenAnchorId>();
  const normalized: WidgetPreferenceItem[] = [];

  for (const entry of obj.widgets) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as { id?: unknown; visible?: unknown; size?: unknown };
    if (typeof rec.id !== 'string') continue;
    const meta = REGISTRY_BY_ID.get(rec.id as ScreenAnchorId);
    if (!meta || seen.has(meta.id)) continue;
    seen.add(meta.id);

    const visible = typeof rec.visible === 'boolean' ? rec.visible : true;
    let size: DashboardWidgetSize | undefined;
    if (mode === 'dashboard') {
      size =
        isValidDashboardSize(rec.size) &&
        meta.allowedDashboardSizes.includes(rec.size)
          ? rec.size
          : meta.defaultDashboardSize;
    }

    normalized.push({
      id: meta.id,
      visible,
      ...(mode === 'dashboard' ? { size } : {}),
    });
  }

  // Append newly introduced widgets so existing user settings stay intact
  for (const meta of MAIN_WIDGET_REGISTRY) {
    if (!seen.has(meta.id)) {
      normalized.push({
        id: meta.id,
        visible: true,
        ...(mode === 'dashboard' ? { size: meta.defaultDashboardSize } : {}),
      });
    }
  }

  const accessibleSet = new Set(accessibleWidgetIds);
  const accessibleVisible = normalized.filter(
    (w) => w.visible && accessibleSet.has(w.id)
  );

  // Guarantee at least 1 accessible widget remains visible
  if (accessibleVisible.length === 0 && accessibleWidgetIds.length > 0) {
    const firstAccessible = normalized.find((w) => accessibleSet.has(w.id));
    if (firstAccessible) {
      firstAccessible.visible = true;
    }
  }

  const finalVisibleAccessibleIds = new Set(
    normalized
      .filter((w) => w.visible && accessibleSet.has(w.id))
      .map((w) => w.id)
  );

  const rawStart =
    typeof obj.startWidgetId === 'string'
      ? (obj.startWidgetId as ScreenAnchorId)
      : 'search';

  const startWidgetId: ScreenAnchorId = finalVisibleAccessibleIds.has(rawStart)
    ? rawStart
    : normalized.find((w) => finalVisibleAccessibleIds.has(w.id))?.id ??
      accessibleWidgetIds[0] ??
      'search';

  return {
    widgets: normalized,
    startWidgetId,
  };
}

/**
 * Loads per-user layout preferences from localStorage (API-ready boundary).
 * Falls back cleanly to defaults if storage is missing or corrupted.
 */
export function loadUserLayoutPreferences(
  userId: string,
  accessibleWidgetIds: ScreenAnchorId[]
): LoadLayoutPreferencesResult {
  const defaultPrefs = createDefaultMainLayoutPreferences();
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (!raw) {
      return {
        viewMode: 'spatial',
        preferences: defaultPrefs,
        recoveredFromError: false,
      };
    }

    const parsed = JSON.parse(raw) as Partial<UserMainLayoutSnapshot>;
    if (!parsed || typeof parsed !== 'object' || !parsed.preferences) {
      return {
        viewMode: 'spatial',
        preferences: defaultPrefs,
        recoveredFromError: true,
      };
    }

    const viewMode: MainViewMode =
      parsed.viewMode === 'dashboard' || parsed.viewMode === 'spatial'
        ? parsed.viewMode
        : 'spatial';

    const preferences: MainLayoutPreferences = {
      spatial: sanitizeViewModeLayoutConfig(
        parsed.preferences.spatial,
        'spatial',
        accessibleWidgetIds
      ),
      dashboard: sanitizeViewModeLayoutConfig(
        parsed.preferences.dashboard,
        'dashboard',
        accessibleWidgetIds
      ),
    };

    return {
      viewMode,
      preferences,
      recoveredFromError: false,
    };
  } catch {
    return {
      viewMode: 'spatial',
      preferences: defaultPrefs,
      recoveredFromError: true,
    };
  }
}

/**
 * Persists per-user layout preferences to localStorage (API-ready boundary).
 * Returns structured error result so UI can notify the user on save failure.
 */
export function saveUserLayoutPreferences(
  userId: string,
  viewMode: MainViewMode,
  preferences: MainLayoutPreferences
): SaveLayoutPreferencesResult {
  try {
    const payload: UserMainLayoutSnapshot = {
      version: 1,
      viewMode,
      preferences,
      updatedAt: new Date().toISOString(),
    };
    localStorage.setItem(getStorageKey(userId), JSON.stringify(payload));
    return { ok: true };
  } catch {
    return {
      ok: false,
      errorMessage:
        '브라우저 저장 공간 제한으로 레이아웃 설정을 저장하지 못했습니다. 현재 세션에서만 유지됩니다.',
    };
  }
}
