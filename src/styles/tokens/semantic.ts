/**
 * TIER 2 — SEMANTIC DESIGN TOKENS (5 CURATED SPATIAL THEMES)
 * ----------------------------------------------------------------------------
 * Maps Tier 1 Foundation primitives (FOUNDATION_COLORS + alpha()) to semantic
 * UI roles: surfaces, frosted glass, borders, accents, solid CTAs, scrims, and room mood.
 */

import resortBgImg from '../../assets/images/theme_bg_resort_1796775417971.jpg';
import livingBgImg from '../../assets/images/theme_bg_living_1796775420751.jpg';
import officeBgImg from '../../assets/images/theme_bg_office_1796775420793.jpg';
import {
  alpha,
  FOUNDATION_COLORS,
  FOUNDATION_ELEVATION,
} from './foundation';

const C = FOUNDATION_COLORS;

export type SpatialThemeId = 'current' | 'resort' | 'server' | 'living' | 'office';

export type BackgroundSelection = 'theme' | SpatialThemeId | 'custom';

export type ThemeTone = 'dark' | 'light';

export interface DesignSystemTokens {
  /** Adaptive foreground ink base (--ds-ink: #ffffff on dark glass, #0f172a on white glass) */
  ink: string;
  /** Base solid viewport fallback */
  bgBase: string;
  /** Ambient room mood tint & slider/ring accents */
  wallPrimary: string;
  wallDeep: string;
  slatGlow: string;
  accentSlider: string;
  ringAccent: string;

  /** Frosted glass card surfaces (.mr-glass-card / .mr-glass-pill) */
  cardGrad: string;
  cardSolidGrad: string;
  pillGrad: string;
  cardBorder: string;
  cardShadow: string;
  cardInsetTop: string;

  /** Full-viewport service modal, backdrop scrim & split pane surfaces */
  modalBg: string;
  backdropScrim: string;
  paneResultsBg: string;
  floatingHeaderBg: string;
  dockBg: string;
  drawerBg: string;

  /** Inner interactive cards (catalog cards, reference cards, favorites, wells) */
  surfaceElevated: string;
  surfaceElevatedHover: string;
  surfaceDeep: string;
  surfaceInput: string;
  surfaceTabActive: string;

  /** Stacked project widget cards */
  projectCardFrontGrad: string;
  projectCardBackGrad: string;
  projectCardFrontBorder: string;
  projectCardBackBorder: string;

  /** Hairlines & borders */
  borderSubtle: string;
  borderDefault: string;
  borderAccent: string;

  /** Primary theme accent system */
  accent: string;
  accentHover: string;
  accentInk: string;
  accentText: string;
  accentSoft: string;
  accentSoftHover: string;
  accentGlow: string;
  accentGlowSoft: string;

  /** High-contrast primary solid action button */
  btnSolidBg: string;
  btnSolidHover: string;
  btnSolidText: string;
}

export type SemanticThemeTokens = DesignSystemTokens;

export interface SpatialDesignTheme {
  id: SpatialThemeId;
  tone: ThemeTone;
  name: string;
  subtitle: string;
  backgroundSrc: string;
  /** Framing transform for the room backdrop (current hall preserves 5% upward lift) */
  backdropTransformLoggedIn: string;
  backdropTransformLoggedOut: string;
  previewSwatches: [string, string, string];
  tokens: SemanticThemeTokens;
}

export const CURRENT_HALL_BG = '/assets/aistudio/image_06c1447a.png';
export const SERVER_ROOM_BG = '/assets/aistudio/image_218dcbe6.png';

export const SPATIAL_DESIGN_THEMES: SpatialDesignTheme[] = [
  {
    id: 'current',
    tone: 'dark',
    name: '지금',
    subtitle: '루미너스 홀',
    backgroundSrc: CURRENT_HALL_BG,
    backdropTransformLoggedIn: 'translateY(-5%) scale(1.14)',
    backdropTransformLoggedOut: 'translateY(-5%) scale(1.12)',
    previewSwatches: [C.sky[400], C.blue[500], C.violet[500]],
    tokens: {
      ink: C.white,
      bgBase: C.navy[925],
      wallPrimary: C.navy[500],
      wallDeep: C.navy[900],
      slatGlow: alpha(C.sky[300], 0.48),
      accentSlider: C.sky[400],
      ringAccent: C.violet[500],

      cardGrad: `linear-gradient(135deg, ${alpha(C.white, 0.07)} 0%, ${alpha(C.white, 0.01)} 44%, transparent 64%), linear-gradient(155deg, ${alpha(C.navy[750], 0.86)} 0%, ${alpha(C.navy[850], 0.92)} 58%, ${alpha(C.navy[925], 0.96)} 100%)`,
      cardSolidGrad: `linear-gradient(135deg, ${alpha(C.white, 0.07)} 0%, ${alpha(C.white, 0.01)} 44%, transparent 64%), linear-gradient(155deg, ${alpha(C.navy[750], 0.94)} 0%, ${alpha(C.navy[850], 0.96)} 58%, ${alpha(C.navy[925], 0.98)} 100%)`,
      pillGrad: `linear-gradient(135deg, ${alpha(C.white, 0.1)} 0%, transparent 48%), linear-gradient(145deg, ${alpha(C.navy[700], 0.88)} 0%, ${alpha(C.navy[850], 0.95)} 100%)`,
      cardBorder: alpha(C.white, 0.12),
      cardShadow: `0 22px 46px -16px ${alpha(C.black, 0.72)}`,
      cardInsetTop: alpha(C.white, 0.18),

      modalBg: `radial-gradient(ellipse 68% 48% at 14% 0%, ${alpha(C.sky[400], 0.1)} 0%, transparent 58%), radial-gradient(ellipse 64% 48% at 88% 100%, ${alpha(C.violet[500], 0.14)} 0%, transparent 60%), linear-gradient(160deg, ${alpha(C.navy[850], 0.98)} 0%, ${alpha(C.navy[925], 0.99)} 100%)`,
      backdropScrim: alpha(C.black, 0.72),
      paneResultsBg: alpha(C.navy[900], 0.68),
      floatingHeaderBg: `linear-gradient(180deg, ${alpha(C.navy[800], 0.94)} 0%, ${alpha(C.navy[900], 0.88)} 100%)`,
      dockBg: `linear-gradient(155deg, ${alpha(C.navy[750], 0.96)} 0%, ${alpha(C.navy[900], 0.98)} 100%)`,
      drawerBg: `linear-gradient(180deg, ${alpha(C.navy[800], 0.98)} 0%, ${alpha(C.navy[925], 0.99)} 100%)`,

      surfaceElevated: alpha(C.navy[750], 0.82),
      surfaceElevatedHover: alpha(C.navy[650], 0.94),
      surfaceDeep: alpha(C.navy[925], 0.84),
      surfaceInput: alpha(C.navy[850], 0.92),
      surfaceTabActive: C.navy[650],

      projectCardFrontGrad: `linear-gradient(152deg, ${alpha(C.navy[600], 0.92)} 0%, ${alpha(C.navy[750], 0.94)} 52%, ${alpha(C.navy[850], 0.97)} 100%)`,
      projectCardBackGrad: `linear-gradient(152deg, ${alpha(C.navy[650], 0.86)} 0%, ${alpha(C.navy[800], 0.92)} 54%, ${alpha(C.navy[900], 0.96)} 100%)`,
      projectCardFrontBorder: alpha(C.white, 0.2),
      projectCardBackBorder: alpha(C.white, 0.1),

      borderSubtle: alpha(C.white, 0.09),
      borderDefault: alpha(C.white, 0.15),
      borderAccent: alpha(C.sky[400], 0.5),

      accent: C.sky[400],
      accentHover: C.sky[300],
      accentInk: C.white,
      accentText: C.sky[300],
      accentSoft: alpha(C.sky[400], 0.14),
      accentSoftHover: alpha(C.sky[400], 0.24),
      accentGlow: alpha(C.violet[500], 0.34),
      accentGlowSoft: alpha(C.sky[400], 0.14),

      btnSolidBg: C.white,
      btnSolidHover: alpha(C.white, 0.9),
      btnSolidText: C.navy[950],
    },
  },
  {
    id: 'resort',
    tone: 'light',
    name: '휴양지',
    subtitle: '화이트 리조트',
    backgroundSrc: resortBgImg,
    backdropTransformLoggedIn: 'scale(1.04)',
    backdropTransformLoggedOut: 'scale(1.02)',
    previewSwatches: [C.pearl[50], C.blue[600], C.pearl[200]],
    tokens: {
      ink: C.slate[900],
      bgBase: C.pearl[100],
      wallPrimary: C.pearl[50],
      wallDeep: C.pearl[200],
      slatGlow: alpha(C.white, 0.92),
      accentSlider: C.blue[600],
      ringAccent: C.blue[600],

      cardGrad: `linear-gradient(135deg, ${alpha(C.white, 0.72)} 0%, ${alpha(C.white, 0.2)} 48%, transparent 72%), linear-gradient(155deg, ${alpha(C.white, 0.88)} 0%, ${alpha(C.pearl[100], 0.84)} 58%, ${alpha(C.pearl[150], 0.88)} 100%)`,
      cardSolidGrad: `linear-gradient(135deg, ${alpha(C.white, 0.76)} 0%, ${alpha(C.white, 0.2)} 48%, transparent 72%), linear-gradient(155deg, ${alpha(C.white, 0.94)} 0%, ${alpha(C.pearl[100], 0.92)} 58%, ${alpha(C.pearl[150], 0.94)} 100%)`,
      pillGrad: `linear-gradient(135deg, ${alpha(C.white, 0.78)} 0%, transparent 52%), linear-gradient(145deg, ${alpha(C.white, 0.94)} 0%, ${alpha(C.pearl[100], 0.9)} 100%)`,
      cardBorder: alpha(C.slate[900], 0.055),
      cardShadow: `0 16px 38px -16px ${alpha(C.slate[900], 0.11)}, 0 2px 8px -2px ${alpha(C.slate[900], 0.04)}`,
      cardInsetTop: alpha(C.white, 0.98),

      modalBg: `radial-gradient(ellipse 80% 55% at 50% 0%, ${alpha(C.white, 0.99)} 0%, ${alpha(C.pearl[100], 0.97)} 58%, ${alpha(C.pearl[150], 0.97)} 100%)`,
      backdropScrim: alpha(C.slate[900], 0.3),
      paneResultsBg: alpha(C.pearl[100], 0.78),
      floatingHeaderBg: `linear-gradient(180deg, ${alpha(C.white, 0.97)} 0%, ${alpha(C.pearl[100], 0.95)} 100%)`,
      dockBg: `linear-gradient(155deg, ${alpha(C.white, 0.98)} 0%, ${alpha(C.pearl[100], 0.96)} 100%)`,
      drawerBg: `linear-gradient(180deg, ${alpha(C.white, 0.99)} 0%, ${alpha(C.pearl[100], 0.97)} 100%)`,

      surfaceElevated: alpha(C.white, 0.92),
      surfaceElevatedHover: C.white,
      surfaceDeep: alpha(C.pearl[100], 0.72),
      surfaceInput: alpha(C.white, 0.96),
      surfaceTabActive: C.white,

      projectCardFrontGrad: `linear-gradient(152deg, ${alpha(C.white, 0.97)} 0%, ${alpha(C.pearl[100], 0.93)} 52%, ${alpha(C.pearl[150], 0.94)} 100%)`,
      projectCardBackGrad: `linear-gradient(152deg, ${alpha(C.pearl[100], 0.92)} 0%, ${alpha(C.pearl[150], 0.92)} 52%, ${alpha(C.pearl[200], 0.92)} 100%)`,
      projectCardFrontBorder: alpha(C.slate[900], 0.07),
      projectCardBackBorder: alpha(C.slate[900], 0.045),

      borderSubtle: alpha(C.slate[900], 0.042),
      borderDefault: alpha(C.slate[900], 0.075),
      borderAccent: alpha(C.blue[600], 0.28),

      accent: C.blue[600],
      accentHover: C.blue[700],
      accentInk: C.white,
      accentText: C.blue[600],
      accentSoft: alpha(C.blue[600], 0.09),
      accentSoftHover: alpha(C.blue[600], 0.15),
      accentGlow: alpha(C.blue[500], 0.22),
      accentGlowSoft: alpha(C.blue[400], 0.1),

      btnSolidBg: C.slate[800],
      btnSolidHover: C.slate[700],
      btnSolidText: C.white,
    },
  },
  {
    id: 'server',
    tone: 'dark',
    name: '서버실',
    subtitle: '사이버 관제',
    backgroundSrc: SERVER_ROOM_BG,
    backdropTransformLoggedIn: 'scale(1.04)',
    backdropTransformLoggedOut: 'scale(1.02)',
    previewSwatches: [C.cyber[600], C.emerald[300], C.cyber[800]],
    tokens: {
      ink: C.white,
      bgBase: C.cyber[900],
      wallPrimary: C.cyber[500],
      wallDeep: C.cyber[900],
      slatGlow: alpha(C.emerald[200], 0.68),
      accentSlider: C.emerald[300],
      ringAccent: C.emerald[500],

      cardGrad: `linear-gradient(132deg, ${alpha(C.cyber[100], 0.12)} 0%, ${alpha(C.cyber[100], 0.02)} 42%, transparent 62%), linear-gradient(155deg, ${alpha(C.cyber[600], 0.8)} 0%, ${alpha(C.cyber[700], 0.86)} 55%, ${alpha(C.cyber[800], 0.92)} 100%)`,
      cardSolidGrad: `linear-gradient(132deg, ${alpha(C.cyber[100], 0.12)} 0%, ${alpha(C.cyber[100], 0.02)} 42%, transparent 62%), linear-gradient(155deg, ${alpha(C.cyber[600], 0.88)} 0%, ${alpha(C.cyber[700], 0.92)} 55%, ${alpha(C.cyber[800], 0.95)} 100%)`,
      pillGrad: `linear-gradient(135deg, ${alpha(C.cyber[100], 0.12)} 0%, transparent 48%), linear-gradient(145deg, ${alpha(C.cyber[600], 0.84)} 0%, ${alpha(C.cyber[800], 0.92)} 100%)`,
      cardBorder: alpha(C.cyber[100], 0.3),
      cardShadow: `0 22px 44px -16px ${alpha(C.cyber[950], 0.68)}`,
      cardInsetTop: alpha(C.cyber[50], 0.34),

      modalBg: `radial-gradient(ellipse 80% 55% at 50% 0%, ${alpha(C.cyber[500], 0.38)} 0%, ${alpha(C.cyber[750], 0.96)} 58%, ${alpha(C.cyber[900], 0.99)} 100%)`,
      backdropScrim: alpha(C.cyber[950], 0.76),
      paneResultsBg: alpha(C.cyber[850], 0.62),
      floatingHeaderBg: `linear-gradient(180deg, ${alpha(C.cyber[750], 0.92)} 0%, ${alpha(C.cyber[800], 0.82)} 100%)`,
      dockBg: `linear-gradient(155deg, ${alpha(C.cyber[700], 0.96)} 0%, ${alpha(C.cyber[850], 0.98)} 100%)`,
      drawerBg: `linear-gradient(180deg, ${alpha(C.cyber[700], 0.98)} 0%, ${alpha(C.cyber[850], 0.99)} 100%)`,

      surfaceElevated: alpha(C.cyber[650], 0.78),
      surfaceElevatedHover: alpha(C.cyber[600], 0.92),
      surfaceDeep: alpha(C.cyber[900], 0.82),
      surfaceInput: alpha(C.cyber[750], 0.92),
      surfaceTabActive: C.cyber[600],

      projectCardFrontGrad: `linear-gradient(152deg, ${alpha(C.cyber[400], 0.9)} 0%, ${alpha(C.cyber[600], 0.92)} 48%, ${alpha(C.cyber[750], 0.95)} 100%)`,
      projectCardBackGrad: `linear-gradient(152deg, ${alpha(C.cyber[400], 0.76)} 0%, ${alpha(C.cyber[650], 0.9)} 52%, ${alpha(C.cyber[800], 0.94)} 100%)`,
      projectCardFrontBorder: alpha(C.cyber[200], 0.44),
      projectCardBackBorder: alpha(C.emerald[200], 0.22),

      borderSubtle: alpha(C.cyber[100], 0.11),
      borderDefault: alpha(C.cyber[100], 0.22),
      borderAccent: alpha(C.emerald[300], 0.5),

      accent: C.emerald[300],
      accentHover: C.emerald[200],
      accentInk: C.cyber[925],
      accentText: C.emerald[200],
      accentSoft: alpha(C.emerald[300], 0.16),
      accentSoftHover: alpha(C.emerald[300], 0.28),
      accentGlow: alpha(C.emerald[400], 0.28),
      accentGlowSoft: alpha(C.emerald[500], 0.12),

      btnSolidBg: C.cyber[50],
      btnSolidHover: C.emerald[100],
      btnSolidText: C.cyber[925],
    },
  },
  {
    id: 'living',
    tone: 'dark',
    name: '집 거실',
    subtitle: '따뜻한 라운지',
    backgroundSrc: livingBgImg,
    backdropTransformLoggedIn: 'scale(1.04)',
    backdropTransformLoggedOut: 'scale(1.02)',
    previewSwatches: [C.walnut[600], C.amber[400], C.walnut[850]],
    tokens: {
      ink: C.white,
      bgBase: C.walnut[900],
      wallPrimary: C.walnut[500],
      wallDeep: C.walnut[800],
      slatGlow: alpha(C.walnut[200], 0.68),
      accentSlider: C.amber[400],
      ringAccent: C.amber[600],

      cardGrad: `linear-gradient(132deg, ${alpha(C.walnut[100], 0.13)} 0%, ${alpha(C.walnut[100], 0.02)} 42%, transparent 62%), linear-gradient(155deg, ${alpha(C.walnut[600], 0.8)} 0%, ${alpha(C.walnut[700], 0.86)} 55%, ${alpha(C.walnut[850], 0.92)} 100%)`,
      cardSolidGrad: `linear-gradient(132deg, ${alpha(C.walnut[100], 0.13)} 0%, ${alpha(C.walnut[100], 0.02)} 42%, transparent 62%), linear-gradient(155deg, ${alpha(C.walnut[600], 0.88)} 0%, ${alpha(C.walnut[700], 0.92)} 55%, ${alpha(C.walnut[850], 0.95)} 100%)`,
      pillGrad: `linear-gradient(135deg, ${alpha(C.walnut[100], 0.12)} 0%, transparent 48%), linear-gradient(145deg, ${alpha(C.walnut[600], 0.84)} 0%, ${alpha(C.walnut[800], 0.92)} 100%)`,
      cardBorder: alpha(C.walnut[100], 0.3),
      cardShadow: `0 22px 44px -16px ${alpha(C.walnut[950], 0.68)}`,
      cardInsetTop: alpha(C.walnut[50], 0.34),

      modalBg: `radial-gradient(ellipse 80% 55% at 50% 0%, ${alpha(C.walnut[500], 0.36)} 0%, ${alpha(C.walnut[750], 0.96)} 58%, ${alpha(C.walnut[900], 0.99)} 100%)`,
      backdropScrim: alpha(C.walnut[950], 0.76),
      paneResultsBg: alpha(C.walnut[850], 0.62),
      floatingHeaderBg: `linear-gradient(180deg, ${alpha(C.walnut[700], 0.92)} 0%, ${alpha(C.walnut[800], 0.82)} 100%)`,
      dockBg: `linear-gradient(155deg, ${alpha(C.walnut[650], 0.96)} 0%, ${alpha(C.walnut[850], 0.98)} 100%)`,
      drawerBg: `linear-gradient(180deg, ${alpha(C.walnut[650], 0.98)} 0%, ${alpha(C.walnut[850], 0.99)} 100%)`,

      surfaceElevated: alpha(C.walnut[650], 0.78),
      surfaceElevatedHover: alpha(C.walnut[600], 0.9),
      surfaceDeep: alpha(C.walnut[900], 0.82),
      surfaceInput: alpha(C.walnut[750], 0.92),
      surfaceTabActive: C.walnut[600],

      projectCardFrontGrad: `linear-gradient(152deg, ${alpha(C.walnut[400], 0.9)} 0%, ${alpha(C.walnut[600], 0.92)} 48%, ${alpha(C.walnut[750], 0.95)} 100%)`,
      projectCardBackGrad: `linear-gradient(152deg, ${alpha(C.walnut[400], 0.76)} 0%, ${alpha(C.walnut[650], 0.9)} 52%, ${alpha(C.walnut[800], 0.94)} 100%)`,
      projectCardFrontBorder: alpha(C.walnut[200], 0.44),
      projectCardBackBorder: alpha(C.amber[200], 0.24),

      borderSubtle: alpha(C.walnut[100], 0.12),
      borderDefault: alpha(C.walnut[100], 0.24),
      borderAccent: alpha(C.amber[400], 0.5),

      accent: C.amber[400],
      accentHover: C.amber[300],
      accentInk: C.walnut[925],
      accentText: C.amber[200],
      accentSoft: alpha(C.amber[400], 0.16),
      accentSoftHover: alpha(C.amber[400], 0.28),
      accentGlow: alpha(C.amber[500], 0.28),
      accentGlowSoft: alpha(C.amber[600], 0.12),

      btnSolidBg: C.walnut[50],
      btnSolidHover: C.amber[100],
      btnSolidText: C.walnut[925],
    },
  },
  {
    id: 'office',
    tone: 'dark',
    name: '집무실',
    subtitle: '클래식 서재',
    backgroundSrc: officeBgImg,
    backdropTransformLoggedIn: 'scale(1.04)',
    backdropTransformLoggedOut: 'scale(1.02)',
    previewSwatches: [C.charcoal[600], C.brass[400], C.charcoal[850]],
    tokens: {
      ink: C.white,
      bgBase: C.charcoal[900],
      wallPrimary: C.charcoal[500],
      wallDeep: C.charcoal[800],
      slatGlow: alpha(C.charcoal[100], 0.66),
      accentSlider: C.brass[400],
      ringAccent: C.brass[600],

      cardGrad: `linear-gradient(132deg, ${alpha(C.charcoal[100], 0.12)} 0%, ${alpha(C.charcoal[100], 0.02)} 42%, transparent 62%), linear-gradient(155deg, ${alpha(C.charcoal[600], 0.82)} 0%, ${alpha(C.charcoal[700], 0.88)} 55%, ${alpha(C.charcoal[850], 0.93)} 100%)`,
      cardSolidGrad: `linear-gradient(132deg, ${alpha(C.charcoal[100], 0.12)} 0%, ${alpha(C.charcoal[100], 0.02)} 42%, transparent 62%), linear-gradient(155deg, ${alpha(C.charcoal[600], 0.9)} 0%, ${alpha(C.charcoal[700], 0.93)} 55%, ${alpha(C.charcoal[850], 0.96)} 100%)`,
      pillGrad: `linear-gradient(135deg, ${alpha(C.charcoal[100], 0.12)} 0%, transparent 48%), linear-gradient(145deg, ${alpha(C.charcoal[600], 0.86)} 0%, ${alpha(C.charcoal[800], 0.93)} 100%)`,
      cardBorder: alpha(C.charcoal[100], 0.3),
      cardShadow: `0 22px 44px -16px ${alpha(C.charcoal[950], 0.72)}`,
      cardInsetTop: alpha(C.charcoal[50], 0.34),

      modalBg: `radial-gradient(ellipse 80% 55% at 50% 0%, ${alpha(C.charcoal[500], 0.34)} 0%, ${alpha(C.charcoal[750], 0.97)} 58%, ${alpha(C.charcoal[900], 0.99)} 100%)`,
      backdropScrim: alpha(C.charcoal[950], 0.78),
      paneResultsBg: alpha(C.charcoal[850], 0.64),
      floatingHeaderBg: `linear-gradient(180deg, ${alpha(C.charcoal[700], 0.93)} 0%, ${alpha(C.charcoal[800], 0.84)} 100%)`,
      dockBg: `linear-gradient(155deg, ${alpha(C.charcoal[650], 0.96)} 0%, ${alpha(C.charcoal[850], 0.99)} 100%)`,
      drawerBg: `linear-gradient(180deg, ${alpha(C.charcoal[650], 0.98)} 0%, ${alpha(C.charcoal[850], 0.99)} 100%)`,

      surfaceElevated: alpha(C.charcoal[650], 0.8),
      surfaceElevatedHover: alpha(C.charcoal[600], 0.92),
      surfaceDeep: alpha(C.charcoal[900], 0.84),
      surfaceInput: alpha(C.charcoal[750], 0.93),
      surfaceTabActive: C.charcoal[600],

      projectCardFrontGrad: `linear-gradient(152deg, ${alpha(C.charcoal[400], 0.92)} 0%, ${alpha(C.charcoal[600], 0.93)} 48%, ${alpha(C.charcoal[750], 0.96)} 100%)`,
      projectCardBackGrad: `linear-gradient(152deg, ${alpha(C.charcoal[400], 0.78)} 0%, ${alpha(C.charcoal[650], 0.91)} 52%, ${alpha(C.charcoal[800], 0.95)} 100%)`,
      projectCardFrontBorder: alpha(C.charcoal[200], 0.44),
      projectCardBackBorder: alpha(C.brass[400], 0.24),

      borderSubtle: alpha(C.charcoal[50], 0.11),
      borderDefault: alpha(C.charcoal[100], 0.22),
      borderAccent: alpha(C.brass[400], 0.5),

      accent: C.brass[400],
      accentHover: C.brass[300],
      accentInk: C.charcoal[925],
      accentText: C.brass[200],
      accentSoft: alpha(C.brass[400], 0.16),
      accentSoftHover: alpha(C.brass[400], 0.28),
      accentGlow: alpha(C.brass[500], 0.26),
      accentGlowSoft: alpha(C.brass[600], 0.12),

      btnSolidBg: C.charcoal[50],
      btnSolidHover: C.brass[100],
      btnSolidText: C.charcoal[925],
    },
  },
];

export const DESIGN_THEME_STORAGE_KEY = 'dseeker_spatial_theme_v1';
export const DESIGN_BG_SELECTION_STORAGE_KEY = 'dseeker_bg_selection_v1';
export const DESIGN_CUSTOM_BG_STORAGE_KEY = 'dseeker_custom_bg_v1';

export function getSpatialTheme(id?: string): SpatialDesignTheme {
  return (
    SPATIAL_DESIGN_THEMES.find((t) => t.id === id) ?? SPATIAL_DESIGN_THEMES[0]
  );
}

export function resolveBackdropConfig(
  activeTheme: SpatialDesignTheme,
  bgSelection: BackgroundSelection,
  customBgUrl: string | null
): {
  src: string;
  transformLoggedIn: string;
  transformLoggedOut: string;
  label: string;
} {
  if (bgSelection === 'custom' && customBgUrl) {
    return {
      src: customBgUrl,
      transformLoggedIn: 'scale(1.04)',
      transformLoggedOut: 'scale(1.02)',
      label: '사용자 배경',
    };
  }
  if (bgSelection !== 'theme' && bgSelection !== 'custom') {
    const picked = getSpatialTheme(bgSelection);
    return {
      src: picked.backgroundSrc,
      transformLoggedIn: picked.backdropTransformLoggedIn,
      transformLoggedOut: picked.backdropTransformLoggedOut,
      label: picked.name,
    };
  }
  return {
    src: activeTheme.backgroundSrc,
    transformLoggedIn: activeTheme.backdropTransformLoggedIn,
    transformLoggedOut: activeTheme.backdropTransformLoggedOut,
    label: `${activeTheme.name} (테마 연동)`,
  };
}

/**
 * Publishes Semantic (Tier 2) CSS custom properties (--ds-*) onto :root.
 */
export function applySemanticThemeToRoot(theme: SpatialDesignTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const t = theme.tokens;
  const isLight = theme.tone === 'light';
  const S = C.status;

  root.dataset.dsTheme = theme.id;
  root.dataset.dsTone = theme.tone;
  root.style.colorScheme = theme.tone;

  const entries: Record<string, string> = {
    '--ds-ink': t.ink,
    '--ds-bg-base': t.bgBase,
    '--ds-wall-primary': t.wallPrimary,
    '--ds-wall-deep': t.wallDeep,
    '--ds-card-grad': t.cardGrad,
    '--ds-card-solid-grad': t.cardSolidGrad,
    '--ds-pill-grad': t.pillGrad,
    '--ds-card-border': t.cardBorder,
    '--ds-card-shadow': t.cardShadow,
    '--ds-card-inset-top': t.cardInsetTop,
    '--ds-modal-bg': t.modalBg,
    '--ds-backdrop-scrim': t.backdropScrim,
    '--ds-pane-results-bg': t.paneResultsBg,
    '--ds-floating-header-bg': t.floatingHeaderBg,
    '--ds-dock-bg': t.dockBg,
    '--ds-drawer-bg': t.drawerBg,
    '--ds-surface-elevated': t.surfaceElevated,
    '--ds-surface-elevated-hover': t.surfaceElevatedHover,
    '--ds-surface-deep': t.surfaceDeep,
    '--ds-surface-input': t.surfaceInput,
    '--ds-surface-tab-active': t.surfaceTabActive,
    '--ds-project-card-front': t.projectCardFrontGrad,
    '--ds-project-card-back': t.projectCardBackGrad,
    '--ds-project-card-front-border': t.projectCardFrontBorder,
    '--ds-project-card-back-border': t.projectCardBackBorder,
    '--ds-border-subtle': t.borderSubtle,
    '--ds-border-default': t.borderDefault,
    '--ds-border-accent': t.borderAccent,
    '--ds-accent': t.accent,
    '--ds-accent-hover': t.accentHover,
    '--ds-accent-ink': t.accentInk,
    '--ds-accent-text': t.accentText,
    '--ds-accent-soft': t.accentSoft,
    '--ds-accent-soft-hover': t.accentSoftHover,
    '--ds-accent-glow': t.accentGlow,
    '--ds-accent-glow-soft': t.accentGlowSoft,
    '--ds-btn-solid-bg': t.btnSolidBg,
    '--ds-btn-solid-hover': t.btnSolidHover,
    '--ds-btn-solid-text': t.btnSolidText,

    // Tone-adaptive foreground, ghost button, scrollbar, elevation & status legibility
    '--fd-text-primary': isLight ? C.slate[900] : C.white,
    '--fd-text-secondary': isLight ? alpha(C.slate[900], 0.86) : alpha(C.white, 0.88),
    '--fd-text-muted': isLight ? alpha(C.slate[900], 0.62) : alpha(C.white, 0.68),
    '--fd-text-subtle': isLight ? alpha(C.slate[900], 0.46) : alpha(C.white, 0.48),
    '--cmp-btn-ghost-bg': isLight ? alpha(C.slate[900], 0.022) : alpha(C.white, 0.08),
    '--cmp-btn-ghost-hover': isLight ? alpha(C.slate[900], 0.055) : alpha(C.white, 0.16),
    '--fd-scrollbar-thumb': isLight ? alpha(C.slate[900], 0.2) : alpha(C.white, 0.22),
    '--fd-scrollbar-thumb-hover': isLight ? alpha(C.slate[900], 0.34) : alpha(C.white, 0.36),
    '--fd-scrollbar-thumb-active': isLight ? alpha(C.slate[900], 0.52) : alpha(C.white, 0.56),
    '--fd-slider-thumb-border': isLight ? alpha(C.slate[900], 0.22) : alpha(C.white, 0.95),
    '--fd-inset-bottom': isLight ? FOUNDATION_ELEVATION.insetBottomLight : FOUNDATION_ELEVATION.insetBottom,
    '--fd-shadow-md': isLight ? FOUNDATION_ELEVATION.mdLight : FOUNDATION_ELEVATION.md,
    '--fd-shadow-dock': isLight ? FOUNDATION_ELEVATION.dockLight : FOUNDATION_ELEVATION.dock,
    '--fd-shadow-drawer': isLight ? FOUNDATION_ELEVATION.drawerLight : FOUNDATION_ELEVATION.drawer,
    '--fd-shadow-sheet-up': isLight ? FOUNDATION_ELEVATION.sheetUpLight : FOUNDATION_ELEVATION.sheetUp,
    '--fd-status-success-text': isLight ? S.successTextLight : S.successText,
    '--fd-status-success-soft': isLight ? alpha(S.successStrong, 0.13) : alpha(S.successStrong, 0.18),
    '--fd-status-warning-text': isLight ? S.warningTextLight : S.warningText,
    '--fd-status-warning-soft': isLight ? alpha(S.warningStrong, 0.14) : alpha(S.warningStrong, 0.18),
    '--fd-status-danger-text': isLight ? S.dangerTextLight : S.dangerText,
    '--fd-status-danger-soft': isLight ? alpha(S.danger, 0.12) : alpha(S.danger, 0.18),
    '--fd-status-info-text': isLight ? S.infoTextLight : S.infoText,
    '--fd-status-info-soft': isLight ? alpha(C.sky[600], 0.12) : alpha(S.info, 0.16),
  };

  for (const [prop, val] of Object.entries(entries)) {
    root.style.setProperty(prop, val);
  }
}
