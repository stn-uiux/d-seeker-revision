/**
 * D-SEEKER 3-TIER DESIGN SYSTEM ENTRY POINT
 * ----------------------------------------------------------------------------
 *   Tier 1: Foundation (Primitives) → src/styles/tokens/foundation.ts (--fd-*)
 *   Tier 2: Semantic (5 Themes)     → src/styles/tokens/semantic.ts   (--ds-*)
 *   Tier 3: Component Contracts     → src/styles/tokens/component.ts  (--cmp-*)
 */

export * from './tokens/foundation';
export * from './tokens/semantic';
export * from './tokens/component';

import { applyFoundationTokensToRoot } from './tokens/foundation';
import {
  applySemanticThemeToRoot,
  SpatialDesignTheme,
} from './tokens/semantic';
import { applyComponentTokensToRoot } from './tokens/component';

let foundationBootstrapped = false;

/**
 * Applies the full 3-tier token cascade (Foundation → Semantic → Component)
 * onto document.documentElement (:root).
 */
export function applyDesignThemeToRoot(theme: SpatialDesignTheme): void {
  if (!foundationBootstrapped) {
    applyFoundationTokensToRoot();
    applyComponentTokensToRoot();
    foundationBootstrapped = true;
  }
  applySemanticThemeToRoot(theme);
}
