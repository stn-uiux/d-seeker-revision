/**
 * TIER 3 — COMPONENT DESIGN TOKENS
 * ----------------------------------------------------------------------------
 * Binds Foundation (Tier 1: --fd-*) and Semantic (Tier 2: --ds-*) tokens to
 * concrete component contracts (--cmp-*) used by cards, buttons, inputs,
 * modals, docks, drawers, tabs, and project ribbons.
 */

import { alpha, FOUNDATION_COLORS } from './foundation';

export const COMPONENT_TOKENS = {
  glassCard: {
    bg: 'var(--ds-card-grad)',
    solidBg: 'var(--ds-card-solid-grad)',
    border: 'var(--ds-card-border)',
    shadow: 'var(--ds-card-shadow)',
    insetTop: 'var(--ds-card-inset-top)',
    insetBottom: 'var(--fd-inset-bottom)',
    blur: 'var(--fd-blur-sm)',
    radius: 'var(--fd-radius-2xl)',
  },
  glassPill: {
    bg: 'var(--ds-pill-grad)',
    border: 'var(--ds-card-border)',
    shadow: 'var(--fd-shadow-md)',
    insetTop: 'var(--ds-card-inset-top)',
    blur: 'var(--fd-blur-sm)',
    radius: 'var(--fd-radius-full)',
  },
  surfaceCard: {
    bg: 'var(--ds-surface-elevated)',
    bgHover: 'var(--ds-surface-elevated-hover)',
    deepBg: 'var(--ds-surface-deep)',
    border: 'var(--ds-border-subtle)',
    borderHover: 'var(--ds-border-default)',
    activeBg: 'var(--ds-accent-soft)',
    activeBorder: 'var(--ds-border-accent)',
    activeShadow: '0 0 24px -8px var(--ds-accent-glow)',
    radius: 'var(--fd-radius-lg)',
  },
  button: {
    radius: 'var(--fd-radius-md)',
    radiusPill: 'var(--fd-radius-full)',
    accentBg: 'var(--ds-accent)',
    accentHover: 'var(--ds-accent-hover)',
    accentText: 'var(--ds-accent-ink)',
    solidBg: 'var(--ds-btn-solid-bg)',
    solidHover: 'var(--ds-btn-solid-hover)',
    solidText: 'var(--ds-btn-solid-text)',
    softBg: 'var(--ds-accent-soft)',
    softHover: 'var(--ds-accent-soft-hover)',
    softBorder: 'var(--ds-border-accent)',
    softText: 'var(--ds-accent-text)',
    ghostBg: alpha(FOUNDATION_COLORS.white, 0.08),
    ghostHover: alpha(FOUNDATION_COLORS.white, 0.16),
    ghostBorder: 'var(--ds-border-subtle)',
    ghostBorderHover: 'var(--ds-border-default)',
    ghostText: 'var(--fd-text-secondary)',
    ghostTextHover: 'var(--fd-text-primary)',
    dangerBg: 'var(--fd-status-danger-soft)',
    dangerHover: 'var(--fd-status-danger-hover)',
    dangerBorder: 'var(--fd-status-danger-border)',
    dangerText: 'var(--fd-status-danger-text)',
    dangerSolidBg: 'var(--fd-status-danger)',
    dangerSolidHover: 'var(--fd-status-danger-strong)',
    dangerSolidText: FOUNDATION_COLORS.white,
  },
  input: {
    bg: 'var(--ds-surface-input)',
    border: 'var(--ds-border-default)',
    borderFocus: 'var(--ds-accent)',
    radius: 'var(--fd-radius-md)',
  },
  searchBar: {
    bg: 'var(--ds-surface-input)',
    border: 'var(--ds-border-accent)',
    borderFocus: 'var(--ds-accent)',
    shadow: '0 14px 38px -14px var(--ds-accent-glow)',
    radius: 'var(--fd-radius-full)',
  },
  modal: {
    bg: 'var(--ds-modal-bg)',
    scrim: 'var(--ds-backdrop-scrim)',
    resultsPaneBg: 'var(--ds-pane-results-bg)',
    floatingHeaderBg: 'var(--ds-floating-header-bg)',
    floatingHeaderBorder: 'var(--ds-border-default)',
    floatingHeaderBlur: 'var(--fd-blur-md)',
  },
  dock: {
    bg: 'var(--ds-dock-bg)',
    border: 'var(--ds-border-accent)',
    barBorder: 'var(--ds-border-default)',
    blur: 'var(--fd-blur-lg)',
    barBlur: 'var(--fd-blur-md)',
    shadow: 'var(--fd-shadow-dock)',
  },
  drawer: {
    bg: 'var(--ds-drawer-bg)',
    border: 'var(--ds-border-accent)',
    blur: 'var(--fd-blur-lg)',
    shadow: 'var(--fd-shadow-drawer)',
  },
  tab: {
    activeBg: 'var(--ds-surface-tab-active)',
    activeText: 'var(--fd-text-primary)',
    activeIndicator: 'var(--ds-accent)',
  },
} as const;

/**
 * Publishes Component (Tier 3) CSS custom properties (--cmp-*) onto :root.
 */
export function applyComponentTokensToRoot(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  const entries: Record<string, string> = {
    // Glass Card & Pill
    '--cmp-glass-card-bg': COMPONENT_TOKENS.glassCard.bg,
    '--cmp-glass-card-solid-bg': COMPONENT_TOKENS.glassCard.solidBg,
    '--cmp-glass-card-border': COMPONENT_TOKENS.glassCard.border,
    '--cmp-glass-card-shadow': COMPONENT_TOKENS.glassCard.shadow,
    '--cmp-glass-card-inset-top': COMPONENT_TOKENS.glassCard.insetTop,
    '--cmp-glass-card-blur': COMPONENT_TOKENS.glassCard.blur,
    '--cmp-glass-pill-bg': COMPONENT_TOKENS.glassPill.bg,
    '--cmp-glass-pill-border': COMPONENT_TOKENS.glassPill.border,
    '--cmp-glass-pill-shadow': COMPONENT_TOKENS.glassPill.shadow,
    '--cmp-glass-pill-blur': COMPONENT_TOKENS.glassPill.blur,

    // Surface Card
    '--cmp-surface-card-bg': COMPONENT_TOKENS.surfaceCard.bg,
    '--cmp-surface-card-bg-hover': COMPONENT_TOKENS.surfaceCard.bgHover,
    '--cmp-surface-deep-bg': COMPONENT_TOKENS.surfaceCard.deepBg,
    '--cmp-surface-card-border': COMPONENT_TOKENS.surfaceCard.border,
    '--cmp-surface-card-border-hover': COMPONENT_TOKENS.surfaceCard.borderHover,
    '--cmp-surface-card-active-bg': COMPONENT_TOKENS.surfaceCard.activeBg,
    '--cmp-surface-card-active-border': COMPONENT_TOKENS.surfaceCard.activeBorder,
    '--cmp-surface-card-active-shadow': COMPONENT_TOKENS.surfaceCard.activeShadow,

    // Buttons
    '--cmp-btn-accent-bg': COMPONENT_TOKENS.button.accentBg,
    '--cmp-btn-accent-hover': COMPONENT_TOKENS.button.accentHover,
    '--cmp-btn-accent-text': COMPONENT_TOKENS.button.accentText,
    '--cmp-btn-solid-bg': COMPONENT_TOKENS.button.solidBg,
    '--cmp-btn-solid-hover': COMPONENT_TOKENS.button.solidHover,
    '--cmp-btn-solid-text': COMPONENT_TOKENS.button.solidText,
    '--cmp-btn-soft-bg': COMPONENT_TOKENS.button.softBg,
    '--cmp-btn-soft-hover': COMPONENT_TOKENS.button.softHover,
    '--cmp-btn-soft-border': COMPONENT_TOKENS.button.softBorder,
    '--cmp-btn-soft-text': COMPONENT_TOKENS.button.softText,
    '--cmp-btn-ghost-bg': COMPONENT_TOKENS.button.ghostBg,
    '--cmp-btn-ghost-hover': COMPONENT_TOKENS.button.ghostHover,
    '--cmp-btn-ghost-border': COMPONENT_TOKENS.button.ghostBorder,
    '--cmp-btn-ghost-border-hover': COMPONENT_TOKENS.button.ghostBorderHover,
    '--cmp-btn-ghost-text': COMPONENT_TOKENS.button.ghostText,
    '--cmp-btn-ghost-text-hover': COMPONENT_TOKENS.button.ghostTextHover,
    '--cmp-btn-danger-bg': COMPONENT_TOKENS.button.dangerBg,
    '--cmp-btn-danger-hover': COMPONENT_TOKENS.button.dangerHover,
    '--cmp-btn-danger-border': COMPONENT_TOKENS.button.dangerBorder,
    '--cmp-btn-danger-text': COMPONENT_TOKENS.button.dangerText,
    '--cmp-btn-danger-solid-bg': COMPONENT_TOKENS.button.dangerSolidBg,
    '--cmp-btn-danger-solid-hover': COMPONENT_TOKENS.button.dangerSolidHover,
    '--cmp-btn-danger-solid-text': COMPONENT_TOKENS.button.dangerSolidText,

    // Inputs & Search Bar
    '--cmp-input-bg': COMPONENT_TOKENS.input.bg,
    '--cmp-input-border': COMPONENT_TOKENS.input.border,
    '--cmp-input-border-focus': COMPONENT_TOKENS.input.borderFocus,
    '--cmp-search-bar-bg': COMPONENT_TOKENS.searchBar.bg,
    '--cmp-search-bar-border': COMPONENT_TOKENS.searchBar.border,
    '--cmp-search-bar-shadow': COMPONENT_TOKENS.searchBar.shadow,

    // Modal, Dock & Drawer
    '--cmp-modal-bg': COMPONENT_TOKENS.modal.bg,
    '--cmp-modal-scrim': COMPONENT_TOKENS.modal.scrim,
    '--cmp-modal-results-bg': COMPONENT_TOKENS.modal.resultsPaneBg,
    '--cmp-floating-header-bg': COMPONENT_TOKENS.modal.floatingHeaderBg,
    '--cmp-floating-header-border': COMPONENT_TOKENS.modal.floatingHeaderBorder,
    '--cmp-floating-header-blur': COMPONENT_TOKENS.modal.floatingHeaderBlur,
    '--cmp-dock-bg': COMPONENT_TOKENS.dock.bg,
    '--cmp-dock-border': COMPONENT_TOKENS.dock.border,
    '--cmp-dock-bar-border': COMPONENT_TOKENS.dock.barBorder,
    '--cmp-dock-blur': COMPONENT_TOKENS.dock.blur,
    '--cmp-dock-bar-blur': COMPONENT_TOKENS.dock.barBlur,
    '--cmp-drawer-bg': COMPONENT_TOKENS.drawer.bg,
    '--cmp-drawer-border': COMPONENT_TOKENS.drawer.border,
    '--cmp-drawer-blur': COMPONENT_TOKENS.drawer.blur,

    // Tabs
    '--cmp-tab-active-bg': COMPONENT_TOKENS.tab.activeBg,
    '--cmp-tab-active-text': COMPONENT_TOKENS.tab.activeText,
    '--cmp-tab-indicator': COMPONENT_TOKENS.tab.activeIndicator,
  };

  for (const [prop, val] of Object.entries(entries)) {
    root.style.setProperty(prop, val);
  }
}
