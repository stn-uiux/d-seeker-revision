/**
 * TIER 1 — FOUNDATION (PRIMITIVE) DESIGN TOKENS
 * ----------------------------------------------------------------------------
 * Single source of truth for all raw, theme-agnostic primitives:
 *   - Theme palettes (navy, ocean, cyber, walnut, charcoal) + accent scales
 *   - Status & neutral ink scales
 *   - Dedicated domain palettes (7-level Permission Orb, Doc/Slide SVG Graphics,
 *     Folder Swatches, Color Wheel) — decoupled from room mood themes
 *   - Typography, spacing, border radii, blur, elevation, z-index, motion
 *
 * Semantic themes (Tier 2) and Component tokens (Tier 3) derive strictly from here.
 */

/** Converts a 6-digit hex color + alpha (0..1) into an rgba() CSS string. */
export function alpha(hex: string, opacity: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

/** Formats an RGB tuple + alpha (0..1) into an rgba() CSS string. */
export function rgbAlpha(
  rgb: readonly [number, number, number],
  opacity: number
): string {
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${opacity})`;
}

export const FOUNDATION_COLORS = {
  white: '#ffffff',
  black: '#000000',

  /** Neutral Slate Scale (used for paper/document previews & high-contrast ink) */
  slate: {
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
    950: '#020617',
  },

  /** Refined Midnight Slate-Navy — crisp dark widgets with clean navy saturation for '지금' */
  navy: {
    950: '#070b15',
    925: '#111829',
    900: '#141d31',
    850: '#172138',
    800: '#1c2842',
    750: '#202e4c',
    700: '#263659',
    650: '#2d3f66',
    600: '#354975',
    500: '#41598c',
    400: '#5772ab',
    200: '#cbd5e1',
    100: '#e2e8f0',
  },

  /** Ocean Teal — coastal accent reference */
  ocean: {
    950: '#021016',
    925: '#042428',
    900: '#051e26',
    850: '#061922',
    800: '#071a23',
    750: '#09232d',
    700: '#0b2631',
    650: '#0d2e3a',
    600: '#103b48',
    500: '#0e6d7d',
    400: '#207080',
    200: '#a7f3e8',
    100: '#baf4ec',
    50: '#f0fdfa',
  },

  /** Sunlit Coastal Pearl — bright frosted-white base palette for '휴양지' (White Resort) */
  pearl: {
    900: '#0b1826',
    800: '#142638',
    700: '#243b50',
    600: '#3c5a72',
    500: '#6488a3',
    400: '#b8d0e0',
    300: '#d3e3ee',
    200: '#e6eff5',
    150: '#f1f6f9',
    100: '#f8fafc',
    50: '#ffffff',
  },

  /** Cyber Slate-Teal — base palette for '서버실' (Cyber Datacenter) */
  cyber: {
    950: '#000c0e',
    925: '#022217',
    900: '#051014',
    850: '#061318',
    800: '#071217',
    750: '#09191e',
    700: '#0b1a20',
    650: '#0e2228',
    600: '#102a30',
    500: '#0d6b5b',
    400: '#1c5c5c',
    200: '#86efac',
    100: '#a7f3d0',
    50: '#ecfdf5',
  },

  /** Espresso Walnut — base palette for '집 거실' (Warm Lounge) */
  walnut: {
    950: '#0e0703',
    925: '#241404',
    900: '#140d09',
    850: '#18100b',
    800: '#1c110b',
    750: '#221711',
    700: '#241913',
    650: '#2e2118',
    600: '#3d2a1e',
    500: '#8a5228',
    400: '#704c30',
    200: '#fde0ab',
    100: '#fde2bc',
    50: '#fffbeb',
  },

  /** Smoked Oak & Charcoal — base palette for '집무실' (Executive Study) */
  charcoal: {
    950: '#08060c',
    925: '#1c150c',
    900: '#111015',
    850: '#141217',
    800: '#17151b',
    750: '#1b181f',
    700: '#1d1a21',
    650: '#26222b',
    600: '#2b262d',
    500: '#635340',
    400: '#544942',
    200: '#e8cea6',
    100: '#e8d6b8',
    50: '#faf5ec',
  },

  /** Accent Primitives */
  sky: {
    100: '#e0f2fe',
    200: '#bae6fd',
    300: '#7dd3fc',
    400: '#38bdf8',
    500: '#60a5fa',
    600: '#0284c7',
  },
  blue: {
    100: '#dbeafe',
    200: '#bfdbfe',
    300: '#93c5fd',
    400: '#60a5fa',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    800: '#1e40af',
    900: '#1e3a8a',
  },
  indigo: {
    100: '#e0e7ff',
    200: '#c7d2fe',
    300: '#a5b4fc',
    400: '#818cf8',
    500: '#6366f1',
    600: '#4f46e5',
    700: '#4338ca',
  },
  violet: {
    200: '#ddd6fe',
    300: '#c4b5fd',
    400: '#a78bfa',
    500: '#8b5cf6',
    600: '#7c3aed',
  },
  teal: {
    100: '#ccfbf1',
    200: '#99f6e4',
    300: '#5eead4',
    400: '#2dd4bf',
    500: '#14b8a6',
    600: '#0d9488',
  },
  emerald: {
    100: '#d1fae5',
    200: '#6ee7b7',
    300: '#34d399',
    400: '#10b981',
    500: '#22d3ee',
    600: '#059669',
    700: '#047857',
  },
  amber: {
    100: '#fef3c7',
    200: '#fde68a',
    300: '#fcd34d',
    400: '#fbbf24',
    500: '#f59e0b',
    600: '#fb923c',
    700: '#d97706',
  },
  rose: {
    100: '#ffe4e6',
    200: '#fecdd3',
    300: '#fda4af',
    400: '#fb7185',
    500: '#f43f5e',
    600: '#e11d48',
  },
  brass: {
    100: '#f3e8d6',
    200: '#f3d8ae',
    300: '#f0cfa0',
    400: '#e2b879',
    500: '#d6a662',
    600: '#c4a77d',
  },

  /** Semantic Status Primitives (theme-independent signal tokens) */
  status: {
    success: '#34d399',
    successStrong: '#10b981',
    successText: '#a7f3d0',
    successTextLight: '#047857',
    warning: '#fbbf24',
    warningStrong: '#f59e0b',
    warningText: '#fde68a',
    warningTextLight: '#b45309',
    danger: '#f43f5e',
    dangerStrong: '#e11d48',
    dangerText: '#fecdd3',
    dangerTextLight: '#be123c',
    info: '#38bdf8',
    infoStrong: '#0ea5e9',
    infoText: '#bae6fd',
    infoTextLight: '#0369a1',
  },

  /** Color Wheel Spectrum (independent rainbow ring) */
  colorWheel: [
    '#ef4444',
    '#f59e0b',
    '#eab308',
    '#22c55e',
    '#06b6d4',
    '#3b82f6',
    '#8b5cf6',
    '#ec4899',
  ] as const,
} as const;

/**
 * DEDICATED DOMAIN PALETTE A: 7-Level Rainbow Permission Signal Palette
 * Independent of spatial room mood themes so permission levels always keep
 * their unmistakable Red → Violet identity across all 5 themes.
 */
export const PERMISSION_PALETTE = {
  1: {
    // Lv.1 사원 — Luminous Silver Pearl
    swatch: '#94A3B8',
    coreRgb: [226, 232, 240] as [number, number, number],
    ribbonRgb: [148, 163, 184] as [number, number, number],
    accentRgb: [241, 245, 249] as [number, number, number],
    haloRgb: [148, 163, 184] as [number, number, number],
  },
  2: {
    // Lv.2 선임 — Emerald Green
    swatch: '#22C55E',
    coreRgb: [74, 222, 128] as [number, number, number],
    ribbonRgb: [34, 197, 94] as [number, number, number],
    accentRgb: [187, 247, 208] as [number, number, number],
    haloRgb: [34, 197, 94] as [number, number, number],
  },
  3: {
    // Lv.3 책임 — Luminous Cyan
    swatch: '#06B6D4',
    coreRgb: [34, 211, 238] as [number, number, number],
    ribbonRgb: [6, 182, 212] as [number, number, number],
    accentRgb: [165, 243, 252] as [number, number, number],
    haloRgb: [6, 182, 212] as [number, number, number],
  },
  4: {
    // Lv.4 팀장 — Royal Blue
    swatch: '#3B82F6',
    coreRgb: [96, 165, 250] as [number, number, number],
    ribbonRgb: [59, 130, 246] as [number, number, number],
    accentRgb: [191, 219, 254] as [number, number, number],
    haloRgb: [59, 130, 246] as [number, number, number],
  },
  5: {
    // Lv.5 실장 — Violet Purple
    swatch: '#A855F7',
    coreRgb: [192, 132, 252] as [number, number, number],
    ribbonRgb: [168, 85, 247] as [number, number, number],
    accentRgb: [233, 213, 255] as [number, number, number],
    haloRgb: [168, 85, 247] as [number, number, number],
  },
  6: {
    // Lv.6 본부장 — Crimson Red
    swatch: '#EF4444',
    coreRgb: [248, 113, 113] as [number, number, number],
    ribbonRgb: [239, 68, 68] as [number, number, number],
    accentRgb: [254, 202, 202] as [number, number, number],
    haloRgb: [239, 68, 68] as [number, number, number],
  },
  7: {
    // Lv.7 임원 — Sovereign Amber Gold
    swatch: '#F59E0B',
    coreRgb: [251, 191, 36] as [number, number, number],
    ribbonRgb: [245, 158, 11] as [number, number, number],
    accentRgb: [254, 240, 138] as [number, number, number],
    haloRgb: [245, 158, 11] as [number, number, number],
  },
} as const;

/**
 * DEDICATED DOMAIN PALETTE B: Document & Presentation Graphic Palette
 * Centralized palette for PPT slide previews, mini card illustrations, and
 * folder color swatches so content graphics remain consistent regardless of
 * the room ambience theme while staying centrally maintainable.
 */
export const DOC_GRAPHIC_PALETTE = {
  paperBg: '#ffffff',
  paperSoft: '#f8fafc',
  paperMuted: '#f1f5f9',
  paperBorder: '#e2e8f0',
  paperDivider: '#cbd5e1',
  inkPrimary: '#0f172a',
  inkSecondary: '#334155',
  inkMuted: '#64748b',
  inkSubtle: '#94a3b8',

  // Slide diagram accent families
  primary: '#2563eb',
  primaryDeep: '#1d4ed8',
  primaryNavy: '#1e3a8a',
  primaryMid: '#3b82f6',
  primarySoft: '#eff6ff',
  primaryBorder: '#bfdbfe',

  sky: '#0284c7',
  skyMid: '#0ea5e9',
  skySoft: '#f0f9ff',
  skyBorder: '#bae6fd',

  teal: '#0d9488',
  tealMid: '#14b8a6',
  tealSoft: '#f0fdfa',
  tealBorder: '#99f6e4',

  emerald: '#059669',
  emeraldMid: '#10b981',
  emeraldSoft: '#ecfdf5',
  emeraldBorder: '#a7f3d0',

  indigo: '#4f46e5',
  indigoMid: '#6366f1',
  indigoSoft: '#eef2ff',
  indigoBorder: '#c7d2fe',

  violet: '#7c3aed',
  violetSoft: '#f5f3ff',
  violetBorder: '#ddd6fe',

  amber: '#d97706',
  amberMid: '#f59e0b',
  amberSoft: '#fffbeb',
  amberBorder: '#fde68a',

  rose: '#e11d48',
  roseSoft: '#fff1f2',
  roseBorder: '#fecdd3',

  // Spatial mini-card SVG illustration palette (dark glass mini artwork)
  miniCard: {
    canvasBg: '#0b152a',
    canvasDeep: '#091224',
    stroke: '#334e7b',
    barMuted: '#3b5685',
    barSoft: '#64748b',
    accentBlue: '#38bdf8',
    accentCyan: '#7dd3fc',
    accentSkySoft: '#bae6fd',
    accentIce: '#e0f2fe',
    accentPeriwinkle: '#bfdbfe',
    accentCornflower: '#93c5fd',
    accentRoyal: '#60a5fa',
    accentCobalt: '#2563eb',
    accentDeepBlue: '#1d4ed8',
    accentIndigo: '#818cf8',
    accentEmerald: '#34d399',
    accentAmber: '#fbbf24',
    accentRose: '#fb7185',
    white: '#ffffff',
  },

  // Dark cover slide template palette (SlideThumbnailSvg)
  darkCover: {
    top: '#18181b',
    mid: '#27272a',
    bottom: '#09090b',
    skyline: '#e4e4e7',
    subtitleInk: '#52525b',
  },

  // Porcelain 3D partner sphere surface shading (SpatialCardRibbon & PartnerGalleryModal)
  porcelainSphere: {
    stop0: '#ffffff',
    stop46: '#f3f5f9',
    stop80: '#d4dbe6',
    stop100: '#adb7c6',
  },

  // Archival paper stack colors inside 3D folders (FolderBrowserModal)
  archivalPaper: {
    miniPeek: '#f4f0e6',
    backTop: '#ebe6dc',
    backBottom: '#ddd6c9',
    midTop: '#f5f2eb',
    midBottom: '#e9e4d9',
    frontTop: '#fdfcf9',
    frontBottom: '#f1ede4',
  },

  // Custom 3D archival folder palettes — Dark Mode themes (luminous frosted cyan / violet / mint)
  archivalFolders: [
    {
      name: '오로라 민트',
      back: 'linear-gradient(165deg, rgba(20, 78, 76, 0.94) 0%, rgba(12, 34, 42, 0.96) 100%)',
      front:
        'linear-gradient(155deg, rgba(52, 211, 153, 0.62) 0%, rgba(20, 148, 136, 0.72) 48%, rgba(15, 38, 52, 0.94) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(8, 22, 28, 0.88) 0%, rgba(18, 56, 56, 0.7) 100%)',
      accent: '#34D399',
      accentSoft: 'rgba(52, 211, 153, 0.24)',
      glow: 'rgba(52, 211, 153, 0.36)',
      swatch: '#10B981',
    },
    {
      name: '프로스트 시안블루',
      back: 'linear-gradient(165deg, rgba(24, 72, 118, 0.94) 0%, rgba(14, 28, 52, 0.96) 100%)',
      front:
        'linear-gradient(155deg, rgba(56, 189, 248, 0.68) 0%, rgba(37, 99, 235, 0.72) 48%, rgba(16, 28, 56, 0.94) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(8, 16, 32, 0.88) 0%, rgba(20, 52, 92, 0.72) 100%)',
      accent: '#38BDF8',
      accentSoft: 'rgba(56, 189, 248, 0.24)',
      glow: 'rgba(56, 189, 248, 0.38)',
      swatch: '#38BDF8',
    },
    {
      name: '라벤더 바이올렛',
      back: 'linear-gradient(165deg, rgba(66, 46, 114, 0.94) 0%, rgba(22, 18, 48, 0.96) 100%)',
      front:
        'linear-gradient(155deg, rgba(167, 139, 250, 0.66) 0%, rgba(109, 40, 217, 0.72) 48%, rgba(22, 18, 50, 0.94) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(14, 10, 30, 0.9) 0%, rgba(46, 32, 82, 0.72) 100%)',
      accent: '#C4B5FD',
      accentSoft: 'rgba(167, 139, 250, 0.24)',
      glow: 'rgba(139, 92, 246, 0.38)',
      swatch: '#8B5CF6',
    },
    {
      name: '스틸 사파이어',
      back: 'linear-gradient(165deg, rgba(38, 58, 92, 0.94) 0%, rgba(16, 24, 42, 0.96) 100%)',
      front:
        'linear-gradient(155deg, rgba(96, 165, 250, 0.56) 0%, rgba(44, 68, 112, 0.76) 52%, rgba(16, 22, 40, 0.94) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(10, 14, 26, 0.9) 0%, rgba(26, 40, 68, 0.72) 100%)',
      accent: '#93C5FD',
      accentSoft: 'rgba(147, 197, 253, 0.22)',
      glow: 'rgba(96, 165, 250, 0.32)',
      swatch: '#60A5FA',
    },
    {
      name: '에메랄드 글래스',
      back: 'linear-gradient(165deg, rgba(20, 82, 74, 0.94) 0%, rgba(12, 32, 36, 0.96) 100%)',
      front:
        'linear-gradient(155deg, rgba(45, 212, 191, 0.62) 0%, rgba(13, 148, 136, 0.72) 50%, rgba(14, 34, 42, 0.94) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(8, 22, 26, 0.9) 0%, rgba(18, 58, 56, 0.72) 100%)',
      accent: '#2DD4BF',
      accentSoft: 'rgba(45, 212, 191, 0.24)',
      glow: 'rgba(45, 212, 191, 0.34)',
      swatch: '#14B8A6',
    },
    {
      name: '코스믹 퍼플',
      back: 'linear-gradient(165deg, rgba(76, 42, 108, 0.94) 0%, rgba(24, 16, 44, 0.96) 100%)',
      front:
        'linear-gradient(155deg, rgba(192, 132, 252, 0.6) 0%, rgba(126, 34, 206, 0.72) 50%, rgba(24, 16, 46, 0.94) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(16, 10, 28, 0.9) 0%, rgba(52, 28, 78, 0.72) 100%)',
      accent: '#D8B4FE',
      accentSoft: 'rgba(216, 180, 254, 0.24)',
      glow: 'rgba(168, 85, 247, 0.34)',
      swatch: '#A855F7',
    },
  ] as const,

  // Custom 3D archival folder palettes — Light Mode ('휴양지' White Resort) soft matte Nordic tones
  archivalFoldersLight: [
    {
      name: '소프트 세이지',
      back: 'linear-gradient(165deg, rgba(78, 108, 104, 0.94) 0%, rgba(52, 76, 74, 0.96) 100%)',
      front:
        'linear-gradient(160deg, rgba(98, 130, 126, 0.86) 0%, rgba(69, 97, 94, 0.92) 55%, rgba(50, 73, 71, 0.96) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(32, 49, 47, 0.86) 0%, rgba(54, 78, 76, 0.68) 100%)',
      accent: '#99E2D0',
      accentSoft: 'rgba(153, 226, 208, 0.22)',
      glow: 'rgba(125, 204, 186, 0.28)',
      swatch: '#5F8F8A',
    },
    {
      name: '노르딕 블루',
      back: 'linear-gradient(165deg, rgba(72, 100, 132, 0.94) 0%, rgba(48, 70, 96, 0.96) 100%)',
      front:
        'linear-gradient(160deg, rgba(94, 124, 158, 0.86) 0%, rgba(66, 92, 124, 0.92) 55%, rgba(46, 68, 94, 0.96) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(30, 46, 66, 0.86) 0%, rgba(50, 72, 98, 0.68) 100%)',
      accent: '#93C5FD',
      accentSoft: 'rgba(147, 197, 253, 0.22)',
      glow: 'rgba(125, 178, 240, 0.28)',
      swatch: '#5B82AD',
    },
    {
      name: '웜 스톤',
      back: 'linear-gradient(165deg, rgba(98, 102, 118, 0.94) 0%, rgba(68, 72, 86, 0.96) 100%)',
      front:
        'linear-gradient(160deg, rgba(120, 125, 142, 0.86) 0%, rgba(88, 92, 108, 0.92) 55%, rgba(64, 68, 82, 0.96) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(44, 47, 58, 0.86) 0%, rgba(68, 72, 86, 0.68) 100%)',
      accent: '#E2E8F0',
      accentSoft: 'rgba(226, 232, 240, 0.22)',
      glow: 'rgba(176, 184, 204, 0.26)',
      swatch: '#7B8094',
    },
    {
      name: '미스트 인디고',
      back: 'linear-gradient(165deg, rgba(92, 95, 136, 0.94) 0%, rgba(62, 65, 100, 0.96) 100%)',
      front:
        'linear-gradient(160deg, rgba(114, 118, 160, 0.86) 0%, rgba(84, 88, 128, 0.92) 55%, rgba(60, 64, 98, 0.96) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(40, 42, 68, 0.86) 0%, rgba(64, 68, 102, 0.68) 100%)',
      accent: '#C7D2FE',
      accentSoft: 'rgba(199, 210, 254, 0.22)',
      glow: 'rgba(165, 174, 235, 0.28)',
      swatch: '#7478B0',
    },
    {
      name: '포레스트 민트',
      back: 'linear-gradient(165deg, rgba(60, 102, 92, 0.94) 0%, rgba(40, 72, 65, 0.96) 100%)',
      front:
        'linear-gradient(160deg, rgba(80, 124, 112, 0.86) 0%, rgba(56, 94, 84, 0.92) 55%, rgba(40, 70, 63, 0.96) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(24, 46, 42, 0.86) 0%, rgba(44, 74, 66, 0.68) 100%)',
      accent: '#A7F3D0',
      accentSoft: 'rgba(167, 243, 208, 0.22)',
      glow: 'rgba(110, 205, 174, 0.28)',
      swatch: '#4E8C7D',
    },
    {
      name: '더스티 플럼',
      back: 'linear-gradient(165deg, rgba(114, 92, 108, 0.94) 0%, rgba(78, 62, 74, 0.96) 100%)',
      front:
        'linear-gradient(160deg, rgba(136, 112, 130, 0.86) 0%, rgba(102, 82, 97, 0.92) 55%, rgba(74, 59, 71, 0.96) 100%)',
      innerVoid:
        'linear-gradient(180deg, rgba(48, 38, 46, 0.86) 0%, rgba(78, 62, 74, 0.68) 100%)',
      accent: '#F5D0FE',
      accentSoft: 'rgba(245, 208, 254, 0.22)',
      glow: 'rgba(205, 162, 196, 0.26)',
      swatch: '#917289',
    },
  ] as const,

  // Custom folder color swatches
  folderSwatches: [
    {
      name: 'Sky',
      tab: '#38bdf8',
      bodyTop: '#0284c7',
      bodyBottom: '#0369a1',
      glow: 'rgba(56, 189, 248, 0.35)',
    },
    {
      name: 'Amber',
      tab: '#fbbf24',
      bodyTop: '#d97706',
      bodyBottom: '#b45309',
      glow: 'rgba(251, 191, 36, 0.35)',
    },
    {
      name: 'Emerald',
      tab: '#34d399',
      bodyTop: '#059669',
      bodyBottom: '#047857',
      glow: 'rgba(52, 211, 153, 0.35)',
    },
    {
      name: 'Violet',
      tab: '#a78bfa',
      bodyTop: '#7c3aed',
      bodyBottom: '#5b21b6',
      glow: 'rgba(167, 139, 250, 0.35)',
    },
    {
      name: 'Rose',
      tab: '#fb7185',
      bodyTop: '#e11d48',
      bodyBottom: '#be123c',
      glow: 'rgba(251, 113, 133, 0.35)',
    },
    {
      name: 'Indigo',
      tab: '#818cf8',
      bodyTop: '#4f46e5',
      bodyBottom: '#3730a3',
      glow: 'rgba(129, 140, 248, 0.35)',
    },
  ] as const,
} as const;

export const FOUNDATION_TYPOGRAPHY = {
  fontFamily: {
    display: "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    body: "'Pretendard Variable', Pretendard, -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    mono: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  },
  fontSize: {
    '2xs': '0.625rem', // 10px
    xs: '0.75rem',     // 12px
    sm: '0.875rem',    // 14px
    base: '1rem',      // 16px
    lg: '1.125rem',    // 18px
    xl: '1.25rem',     // 20px
    '2xl': '1.5rem',   // 24px
    '3xl': '1.875rem', // 30px
  },
  lineHeight: {
    tight: '1.2',
    snug: '1.35',
    normal: '1.5',
    relaxed: '1.65',
  },
  fontWeight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
} as const;

export const FOUNDATION_SPACING = {
  0: '0px',
  1: '4px',
  2: '8px',
  3: '12px',
  4: '16px',
  5: '20px',
  6: '24px',
  8: '32px',
  10: '40px',
  12: '48px',
  16: '64px',
} as const;

export const FOUNDATION_RADIUS = {
  xs: '6px',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '28px',
  '4xl': '32px',
  full: '9999px',
} as const;

export const FOUNDATION_BLUR = {
  none: '0px',
  xs: '4px',
  sm: '10px',
  md: '14px',
  lg: '18px',
  xl: '24px',
} as const;

export const FOUNDATION_ELEVATION = {
  sm: '0 8px 20px -8px rgba(0, 0, 0, 0.45)',
  md: '0 14px 32px -8px rgba(2, 6, 18, 0.48)',
  mdLight: '0 12px 28px -8px rgba(15, 23, 42, 0.2)',
  lg: '0 20px 42px -18px rgba(2, 6, 18, 0.56)',
  dock: '0 22px 54px -12px rgba(0, 0, 0, 0.88)',
  dockLight: '0 22px 50px -12px rgba(15, 23, 42, 0.24)',
  drawer: '18px 0 50px -10px rgba(0, 0, 0, 0.88)',
  drawerLight: '18px 0 46px -10px rgba(15, 23, 42, 0.22)',
  sheetUp: '0 -18px 46px -12px rgba(0, 0, 0, 0.86)',
  sheetUpLight: '0 -18px 44px -12px rgba(15, 23, 42, 0.2)',
  sliderThumb: '0 3px 12px rgba(0, 0, 0, 0.45)',
  insetBottom: 'rgba(255, 255, 255, 0.08)',
  insetBottomLight: 'rgba(15, 23, 42, 0.06)',
} as const;

export const FOUNDATION_Z_INDEX = {
  stage: 10,
  chrome: 40,
  popover: 50,
  modal: 55,
  floatingDock: 70,
  drawer: 80,
  overlay: 120,
  toast: 220,
} as const;

export const FOUNDATION_MOTION = {
  duration: {
    instant: '120ms',
    fast: '180ms',
    normal: '260ms',
    slow: '340ms',
    spatial: '500ms',
  },
  easing: {
    standard: 'cubic-bezier(0.4, 0, 0.2, 1)',
    spatial: 'cubic-bezier(0.22, 1, 0.36, 1)',
    snappy: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
  },
} as const;

export const FOUNDATION_TOKENS = {
  colors: FOUNDATION_COLORS,
  permissionPalette: PERMISSION_PALETTE,
  docGraphics: DOC_GRAPHIC_PALETTE,
  typography: FOUNDATION_TYPOGRAPHY,
  spacing: FOUNDATION_SPACING,
  radius: FOUNDATION_RADIUS,
  blur: FOUNDATION_BLUR,
  elevation: FOUNDATION_ELEVATION,
  zIndex: FOUNDATION_Z_INDEX,
  motion: FOUNDATION_MOTION,
} as const;

/**
 * Publishes Foundation (Tier 1) CSS custom properties (--fd-*) onto :root.
 */
export function applyFoundationTokensToRoot(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const C = FOUNDATION_COLORS;
  const S = C.status;
  const W = C.colorWheel;

  const entries: Record<string, string> = {
    // Typography
    '--fd-font-display': FOUNDATION_TYPOGRAPHY.fontFamily.display,
    '--fd-font-body': FOUNDATION_TYPOGRAPHY.fontFamily.body,
    '--fd-font-mono': FOUNDATION_TYPOGRAPHY.fontFamily.mono,

    // Text & Ink Primitives
    '--fd-text-primary': C.white,
    '--fd-text-secondary': alpha(C.white, 0.88),
    '--fd-text-muted': alpha(C.white, 0.68),
    '--fd-text-subtle': alpha(C.white, 0.48),
    '--fd-ink-dark': C.slate[950],
    '--fd-mask-solid': C.black,

    // Spacing
    '--fd-space-1': FOUNDATION_SPACING[1],
    '--fd-space-2': FOUNDATION_SPACING[2],
    '--fd-space-3': FOUNDATION_SPACING[3],
    '--fd-space-4': FOUNDATION_SPACING[4],
    '--fd-space-5': FOUNDATION_SPACING[5],
    '--fd-space-6': FOUNDATION_SPACING[6],
    '--fd-space-8': FOUNDATION_SPACING[8],

    // Radii
    '--fd-radius-xs': FOUNDATION_RADIUS.xs,
    '--fd-radius-sm': FOUNDATION_RADIUS.sm,
    '--fd-radius-md': FOUNDATION_RADIUS.md,
    '--fd-radius-lg': FOUNDATION_RADIUS.lg,
    '--fd-radius-xl': FOUNDATION_RADIUS.xl,
    '--fd-radius-2xl': FOUNDATION_RADIUS['2xl'],
    '--fd-radius-3xl': FOUNDATION_RADIUS['3xl'],
    '--fd-radius-4xl': FOUNDATION_RADIUS['4xl'],
    '--fd-radius-full': FOUNDATION_RADIUS.full,

    // Blur
    '--fd-blur-xs': FOUNDATION_BLUR.xs,
    '--fd-blur-sm': FOUNDATION_BLUR.sm,
    '--fd-blur-md': FOUNDATION_BLUR.md,
    '--fd-blur-lg': FOUNDATION_BLUR.lg,
    '--fd-blur-xl': FOUNDATION_BLUR.xl,

    // Elevation
    '--fd-shadow-sm': FOUNDATION_ELEVATION.sm,
    '--fd-shadow-md': FOUNDATION_ELEVATION.md,
    '--fd-shadow-lg': FOUNDATION_ELEVATION.lg,
    '--fd-shadow-dock': FOUNDATION_ELEVATION.dock,
    '--fd-shadow-drawer': FOUNDATION_ELEVATION.drawer,
    '--fd-shadow-sheet-up': FOUNDATION_ELEVATION.sheetUp,
    '--fd-shadow-slider-thumb': FOUNDATION_ELEVATION.sliderThumb,
    '--fd-inset-bottom': FOUNDATION_ELEVATION.insetBottom,

    // Scrims & Utility Controls
    '--fd-scrim-light': alpha(C.black, 0.45),
    '--fd-scrim-md': alpha(C.black, 0.65),
    '--fd-scrim-heavy': alpha(C.black, 0.8),
    '--fd-scrollbar-thumb': alpha(C.white, 0.22),
    '--fd-scrollbar-thumb-hover': alpha(C.white, 0.36),
    '--fd-scrollbar-thumb-active': alpha(C.white, 0.56),
    '--fd-slider-thumb-bg': C.white,
    '--fd-slider-thumb-border': alpha(C.white, 0.95),
    '--fd-color-wheel-grad': `conic-gradient(from 0deg, ${W.join(', ')}, ${W[0]})`,

    // Motion
    '--fd-duration-instant': FOUNDATION_MOTION.duration.instant,
    '--fd-duration-fast': FOUNDATION_MOTION.duration.fast,
    '--fd-duration-normal': FOUNDATION_MOTION.duration.normal,
    '--fd-duration-slow': FOUNDATION_MOTION.duration.slow,
    '--fd-duration-spatial': FOUNDATION_MOTION.duration.spatial,
    '--fd-ease-standard': FOUNDATION_MOTION.easing.standard,
    '--fd-ease-spatial': FOUNDATION_MOTION.easing.spatial,
    '--fd-ease-snappy': FOUNDATION_MOTION.easing.snappy,

    // Semantic Status Signals
    '--fd-status-success': S.success,
    '--fd-status-success-strong': S.successStrong,
    '--fd-status-success-soft': alpha(S.successStrong, 0.18),
    '--fd-status-success-border': alpha(S.success, 0.35),
    '--fd-status-success-text': S.successText,

    '--fd-status-warning': S.warning,
    '--fd-status-warning-strong': S.warningStrong,
    '--fd-status-warning-soft': alpha(S.warningStrong, 0.18),
    '--fd-status-warning-border': alpha(S.warning, 0.38),
    '--fd-status-warning-text': S.warningText,

    '--fd-status-danger': S.danger,
    '--fd-status-danger-strong': S.dangerStrong,
    '--fd-status-danger-soft': alpha(S.danger, 0.18),
    '--fd-status-danger-hover': alpha(S.danger, 0.3),
    '--fd-status-danger-border': alpha(C.rose[400], 0.32),
    '--fd-status-danger-text': S.dangerText,

    '--fd-status-info': S.info,
    '--fd-status-info-strong': S.infoStrong,
    '--fd-status-info-soft': alpha(S.info, 0.16),
    '--fd-status-info-border': alpha(S.info, 0.35),
    '--fd-status-info-text': S.infoText,

    // Document Paper Preview Tokens
    '--fd-paper-bg': DOC_GRAPHIC_PALETTE.paperBg,
    '--fd-paper-soft': DOC_GRAPHIC_PALETTE.paperSoft,
    '--fd-paper-muted': DOC_GRAPHIC_PALETTE.paperMuted,
    '--fd-paper-border': DOC_GRAPHIC_PALETTE.paperBorder,
    '--fd-paper-ink': DOC_GRAPHIC_PALETTE.inkPrimary,
    '--fd-paper-ink-secondary': DOC_GRAPHIC_PALETTE.inkSecondary,
    '--fd-paper-ink-muted': DOC_GRAPHIC_PALETTE.inkMuted,
  };

  for (const [prop, val] of Object.entries(entries)) {
    root.style.setProperty(prop, val);
  }
}
