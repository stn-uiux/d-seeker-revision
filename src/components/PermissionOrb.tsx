import React, { useEffect, useRef } from 'react';
import { AlertTriangle, MessageCircle, Sparkles } from 'lucide-react';
import { PERMISSION_LEVELS, PermissionLevelId } from '../types/bedroom';
import { RANK_CONFIG_MAP, SystemRole, UserRank } from '../data/users';
import { RoleOrbCrest, SystemRoleIcon } from './SystemRoleBadge';
import { alpha, FOUNDATION_COLORS, rgbAlpha } from '../styles/designSystem';

interface PermissionOrbProps {
  permissionLevel: PermissionLevelId;
  /** Logged-in user's HR rank — drives the 7-tier crystal orb color (Option A) */
  userRank?: UserRank;
  /** Logged-in user's system role — drives the top-center crest icon only (팀원: none) */
  systemRole?: SystemRole;
  onClick?: () => void;
  /** 'dock' for the floating interactive rolling orb, 'hero' for the centered AI welcome orb */
  variant?: 'dock' | 'hero';
  /** Tooltip label shown on hover (e.g. '대화 신청' or '대화 닫기') */
  tooltipText?: string;
  /** Whether the orb is currently docked in the top-right corner */
  isTopRight?: boolean;
  /** Render subtle smiling crescent eyes & sparkle ring (used in hero welcome view) */
  showSmile?: boolean;
  /** Pause Canvas animation loop when orb is hidden behind full overlays */
  paused?: boolean;
  /** Which side to show tooltip when floating during chat */
  tooltipSide?: 'left' | 'right';
  /** Hide tooltip & show grabbing cursor while user is dragging the orb */
  isDragging?: boolean;
  /** Render an in-orb 3D indicator for unread alerts */
  hasAlert?: boolean;
  /** 'normal' renders frosted-quartz 3D '!'; 'urgent' renders 3D machined warning triangle sign */
  alertUrgency?: 'normal' | 'urgent';
  /** Optional unread alert count (shows compact numeric indicator only when > 1) */
  alertCount?: number;
  /** Suppress default hover tooltip when an attached toast card is already visible */
  hideTooltip?: boolean;
}

type Rgb = [number, number, number];

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpRgb(curr: Rgb, target: Rgb, t: number): Rgb {
  return [
    lerp(curr[0], target[0], t),
    lerp(curr[1], target[1], t),
    lerp(curr[2], target[2], t),
  ];
}

function tintRgb(rgb: Rgb, opacity: number): string {
  return rgbAlpha([Math.round(rgb[0]), Math.round(rgb[1]), Math.round(rgb[2])], opacity);
}

/**
 * Continuously rolling 3D iridescent crystal orb with orbiting luminous light halos.
 * Smoothly morphs color across the 7 rainbow permission levels (빨주노초파남보).
 * Supports both the interactive floating AI trigger orb ('dock') and the smiling AI welcome orb ('hero').
 */
export const PermissionOrb: React.FC<PermissionOrbProps> = React.memo(({
  permissionLevel,
  userRank,
  systemRole,
  onClick,
  variant = 'dock',
  tooltipText = '대화 신청',
  isTopRight = false,
  showSmile = false,
  paused = false,
  tooltipSide = 'left',
  isDragging = false,
  hasAlert = false,
  alertUrgency = 'normal',
  alertCount = 0,
  hideTooltip = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const crestRef = useRef<HTMLSpanElement | null>(null);

  const legacyConfig =
    PERMISSION_LEVELS.find((p) => p.level === permissionLevel) ??
    PERMISSION_LEVELS[0];
  const rankCfg = userRank ? RANK_CONFIG_MAP[userRank] : undefined;

  // Option A: Orb color follows the 7-tier HR rank palette exclusively
  const activeConfig = rankCfg
    ? {
        coreRgb: rankCfg.coreRgb,
        ribbonRgb: rankCfg.ribbonRgb,
        accentRgb: rankCfg.accentRgb,
        haloRgb: rankCfg.haloRgb,
        swatch: rankCfg.colorHex,
        rankLabel: rankCfg.rank,
        colorNameKo: rankCfg.colorNameKo,
      }
    : {
        coreRgb: legacyConfig.coreRgb,
        ribbonRgb: legacyConfig.ribbonRgb,
        accentRgb: legacyConfig.accentRgb,
        haloRgb: legacyConfig.haloRgb,
        swatch: legacyConfig.swatch,
        rankLabel: legacyConfig.roleLabel,
        colorNameKo: legacyConfig.colorNameKo,
      };

  const targetRef = useRef(activeConfig);
  useEffect(() => {
    targetRef.current = activeConfig;
  }, [activeConfig]);

  const showSmileRef = useRef(showSmile || variant === 'hero');
  useEffect(() => {
    showSmileRef.current = showSmile || variant === 'hero';
  }, [showSmile, variant]);

  const hasAlertRef = useRef(hasAlert);
  useEffect(() => {
    hasAlertRef.current = hasAlert;
  }, [hasAlert]);

  const alertUrgencyRef = useRef<'normal' | 'urgent'>(alertUrgency);
  useEffect(() => {
    alertUrgencyRef.current = alertUrgency;
  }, [alertUrgency]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isHero = variant === 'hero';
    const SIZE = isHero ? 240 : 160;
    const ORB_R = isHero ? 60 : 40;
    const CX = SIZE / 2;
    const CY = SIZE / 2;

    const dpr = isHero ? Math.min(window.devicePixelRatio || 1, 1.25) : 1;
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    let currCore: Rgb = [...targetRef.current.coreRgb];
    let currRibbon: Rgb = [...targetRef.current.ribbonRgb];
    let currAccent: Rgb = [...targetRef.current.accentRgb];
    let currHalo: Rgb = [...targetRef.current.haloRgb];

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    let rafId = 0;
    let t = 0;
    let alertReveal = hasAlertRef.current ? 1 : 0;
    let urgentBlend =
      hasAlertRef.current && alertUrgencyRef.current === 'urgent' ? 1 : 0;
    let lastTime = performance.now();
    // Offscreen caches for heavy static radial gradients (re-baked only when rank color changes)
    const bgCacheCanvas = document.createElement('canvas');
    bgCacheCanvas.width = SIZE;
    bgCacheCanvas.height = SIZE;
    const bgCacheCtx = bgCacheCanvas.getContext('2d');

    const fgCacheCanvas = document.createElement('canvas');
    fgCacheCanvas.width = SIZE;
    fgCacheCanvas.height = SIZE;
    const fgCacheCtx = fgCacheCanvas.getContext('2d');

    let lastCacheKey = '';
    const ensureStaticCaches = (
      core: Rgb,
      ribbon: Rgb,
      accent: Rgb,
      halo: Rgb
    ) => {
      const key = `${Math.round(core[0])},${Math.round(core[1])},${Math.round(core[2])}|${Math.round(ribbon[0])},${Math.round(accent[0])},${Math.round(halo[0])}`;
      if (key === lastCacheKey) return;
      lastCacheKey = key;

      if (bgCacheCtx) {
        bgCacheCtx.clearRect(0, 0, SIZE, SIZE);

        // Outer halo
        const outerGlow = bgCacheCtx.createRadialGradient(
          CX,
          CY,
          ORB_R * 0.55,
          CX,
          CY,
          ORB_R * 1.85
        );
        outerGlow.addColorStop(0, tintRgb(halo, isHero ? 0.5 : 0.42));
        outerGlow.addColorStop(0.45, tintRgb(ribbon, 0.24));
        outerGlow.addColorStop(0.75, tintRgb(accent, 0.08));
        outerGlow.addColorStop(1, tintRgb(halo, 0));
        bgCacheCtx.fillStyle = outerGlow;
        bgCacheCtx.beginPath();
        bgCacheCtx.arc(CX, CY, ORB_R * 1.85, 0, Math.PI * 2);
        bgCacheCtx.fill();

        // Clipped sphere base + core pulse
        bgCacheCtx.save();
        bgCacheCtx.beginPath();
        bgCacheCtx.arc(CX, CY, ORB_R, 0, Math.PI * 2);
        bgCacheCtx.clip();

        const baseGrad = bgCacheCtx.createRadialGradient(
          CX - ORB_R * 0.28,
          CY - ORB_R * 0.3,
          ORB_R * 0.08,
          CX,
          CY,
          ORB_R
        );
        baseGrad.addColorStop(0, tintRgb(accent, 0.52));
        baseGrad.addColorStop(0.42, tintRgb(ribbon, 0.65));
        baseGrad.addColorStop(0.8, tintRgb(halo, 0.72));
        baseGrad.addColorStop(1, alpha(FOUNDATION_COLORS.navy[900], 0.92));
        bgCacheCtx.fillStyle = baseGrad;
        bgCacheCtx.fillRect(CX - ORB_R, CY - ORB_R, ORB_R * 2, ORB_R * 2);

        bgCacheCtx.globalCompositeOperation = 'screen';
        const coreGrad = bgCacheCtx.createRadialGradient(
          CX,
          CY,
          0,
          CX,
          CY,
          ORB_R * 0.46
        );
        coreGrad.addColorStop(0, alpha(FOUNDATION_COLORS.white, isHero ? 0.55 : 0.95));
        coreGrad.addColorStop(0.35, tintRgb(core, isHero ? 0.62 : 0.85));
        coreGrad.addColorStop(0.75, tintRgb(ribbon, 0.25));
        coreGrad.addColorStop(1, tintRgb(core, 0));
        bgCacheCtx.fillStyle = coreGrad;
        bgCacheCtx.beginPath();
        bgCacheCtx.arc(CX, CY, ORB_R * 0.46, 0, Math.PI * 2);
        bgCacheCtx.fill();
        bgCacheCtx.restore();
      }

      if (fgCacheCtx) {
        fgCacheCtx.clearRect(0, 0, SIZE, SIZE);
        fgCacheCtx.save();
        fgCacheCtx.beginPath();
        fgCacheCtx.arc(CX, CY, ORB_R, 0, Math.PI * 2);
        fgCacheCtx.clip();

        const specGrad = fgCacheCtx.createRadialGradient(
          CX - ORB_R * 0.36,
          CY - ORB_R * 0.42,
          1,
          CX - ORB_R * 0.3,
          CY - ORB_R * 0.34,
          ORB_R * 0.56
        );
        specGrad.addColorStop(0, alpha(FOUNDATION_COLORS.white, 0.78));
        specGrad.addColorStop(0.45, alpha(FOUNDATION_COLORS.white, 0.16));
        specGrad.addColorStop(1, alpha(FOUNDATION_COLORS.white, 0));
        fgCacheCtx.fillStyle = specGrad;
        fgCacheCtx.beginPath();
        fgCacheCtx.arc(CX, CY, ORB_R, 0, Math.PI * 2);
        fgCacheCtx.fill();

        const rimGrad = fgCacheCtx.createRadialGradient(
          CX,
          CY,
          ORB_R * 0.76,
          CX,
          CY,
          ORB_R
        );
        rimGrad.addColorStop(0, alpha(FOUNDATION_COLORS.white, 0));
        rimGrad.addColorStop(0.72, tintRgb(accent, 0.25));
        rimGrad.addColorStop(0.92, tintRgb(accent, 0.78));
        rimGrad.addColorStop(1, alpha(FOUNDATION_COLORS.white, 0.92));
        fgCacheCtx.fillStyle = rimGrad;
        fgCacheCtx.beginPath();
        fgCacheCtx.arc(CX, CY, ORB_R, 0, Math.PI * 2);
        fgCacheCtx.fill();
        fgCacheCtx.restore();
      }
    };

    // Official D-SEEKER Design System Tier 1 danger signal (#f43f5e)
    const URGENT_SIGN_RGB: Rgb = [244, 63, 94];

    const traceRoundedTriangle = (
      cx: number,
      cy: number,
      radius: number,
      cornerR: number
    ) => {
      // Visual-center offset so equilateral triangle feels perfectly centered inside sphere
      const vTop = { x: cx, y: cy - radius * 0.92 };
      const vRight = { x: cx + radius * 0.95, y: cy + radius * 0.72 };
      const vLeft = { x: cx - radius * 0.95, y: cy + radius * 0.72 };
      const pts = [vTop, vRight, vLeft];

      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const prev = pts[(i + 2) % 3];
        const curr = pts[i];
        const next = pts[(i + 1) % 3];

        const dx1 = prev.x - curr.x;
        const dy1 = prev.y - curr.y;
        const len1 = Math.hypot(dx1, dy1);
        const dx2 = next.x - curr.x;
        const dy2 = next.y - curr.y;
        const len2 = Math.hypot(dx2, dy2);

        const pStart = {
          x: curr.x + (dx1 / len1) * cornerR,
          y: curr.y + (dy1 / len1) * cornerR,
        };
        const pEnd = {
          x: curr.x + (dx2 / len2) * cornerR,
          y: curr.y + (dy2 / len2) * cornerR,
        };

        if (i === 0) {
          ctx.moveTo(pStart.x, pStart.y);
        } else {
          ctx.lineTo(pStart.x, pStart.y);
        }
        ctx.quadraticCurveTo(curr.x, curr.y, pEnd.x, pEnd.y);
      }
      ctx.closePath();
    };

    const traceOpticalStem = (
      cx: number,
      cy: number,
      topW: number,
      botW: number,
      topY: number,
      botY: number
    ) => {
      const rTop = topW / 2;
      const rBot = botW / 2;
      ctx.beginPath();
      ctx.arc(cx, cy + topY + rTop, rTop, Math.PI, 0, false);
      ctx.lineTo(cx + rBot, cy + botY - rBot);
      ctx.arc(cx, cy + botY - rBot, rBot, 0, Math.PI, false);
      ctx.closePath();
    };

    const draw3DExclamation = (
      cx: number,
      cy: number,
      scale: number,
      time: number,
      reveal: number,
      orbTint: Rgb
    ) => {
      if (reveal <= 0.01) return;

      const s = scale * (0.82 + 0.18 * reveal);
      // Serene optical micro-float & calm slow parallax turn (realistic physical inertia)
      const bobY = reducedMotion ? 0 : Math.sin(time * 1.45) * 0.75 * s;
      const yaw = reducedMotion ? 0.16 : Math.sin(time * 1.15) * 0.24;
      const cosYaw = Math.max(0.9, Math.cos(yaw));
      const sinYaw = Math.sin(yaw);

      // Refined architectural proportions (slender machined pillar + crisp optical pearl)
      const stemTopW = 6.2 * s;
      const stemBotW = 4.6 * s;
      const stemTopY = -17.5 * s;
      const stemBotY = 3.8 * s;
      const dotY = 12.6 * s;
      const dotR = 3.25 * s;

      ctx.save();
      ctx.globalAlpha = reveal;
      ctx.translate(cx, cy + bobY);

      // 1. Soft internal ambient occlusion shadow cast behind glyph inside crystal (no ctx.filter blur)
      ctx.save();
      ctx.translate(2.4 * s, 3.0 * s);
      ctx.fillStyle = 'rgba(7, 11, 24, 0.16)';
      traceOpticalStem(0, 0, stemTopW * 1.32, stemBotW * 1.32, stemTopY - 0.8 * s, stemBotY + 0.8 * s);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, dotY, dotR * 1.38, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(7, 11, 24, 0.28)';
      traceOpticalStem(0, 0, stemTopW * 1.12, stemBotW * 1.12, stemTopY, stemBotY);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, dotY, dotR * 1.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Subtle optical darkening halo behind the core for effortless legibility on bright orbs
      const backing = ctx.createRadialGradient(0, -1 * s, 2, 0, 0, 24 * s);
      backing.addColorStop(0, 'rgba(9, 13, 28, 0.34)');
      backing.addColorStop(0.65, 'rgba(9, 13, 28, 0.12)');
      backing.addColorStop(1, 'rgba(9, 13, 28, 0)');
      ctx.fillStyle = backing;
      ctx.beginPath();
      ctx.arc(0, 0, 24 * s, 0, Math.PI * 2);
      ctx.fill();

      // 2. Machined 3D Beveled Side Extrusion (brushed titanium / smoked optical glass depth)
      const depthSteps = 6;
      const maxExtrudeX = (-sinYaw * 4.4 + 0.9) * s;
      const maxExtrudeY = 1.45 * s;
      for (let d = depthSteps; d >= 1; d--) {
        const frac = d / depthSteps;
        const ox = maxExtrudeX * frac;
        const oy = maxExtrudeY * frac;

        ctx.save();
        ctx.translate(ox, oy);
        ctx.scale(cosYaw, 1);

        // Realistic studio-lit metallic-glass side plane with subtle orb-hue ambient bounce
        const baseR = lerp(196, 36, frac);
        const baseG = lerp(206, 46, frac);
        const baseB = lerp(222, 66, frac);
        const rCol = Math.round(lerp(baseR, orbTint[0], 0.14 * frac));
        const gCol = Math.round(lerp(baseG, orbTint[1], 0.14 * frac));
        const bCol = Math.round(lerp(baseB, orbTint[2], 0.14 * frac));
        ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${0.92 - frac * 0.16})`;

        traceOpticalStem(0, 0, stemTopW, stemBotW, stemTopY, stemBotY);
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, dotY, dotR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 3. Front Physically-Lit Optical Quartz / Ceramic-Silver Face
      ctx.save();
      ctx.scale(cosYaw, 1);

      // Key light from top-left (-35 deg), subtle cool terminator + lower bounce refraction
      const stemGrad = ctx.createLinearGradient(
        -stemTopW * 0.75,
        stemTopY,
        stemTopW * 0.85,
        stemBotY
      );
      stemGrad.addColorStop(0, '#FFFFFF');
      stemGrad.addColorStop(0.28, '#F8FAFC');
      stemGrad.addColorStop(0.68, '#E2E8F0');
      stemGrad.addColorStop(0.92, '#CBD5E1');
      stemGrad.addColorStop(1, tintRgb(lerpRgb([186, 198, 214], orbTint, 0.22), 1));

      ctx.fillStyle = stemGrad;
      traceOpticalStem(0, 0, stemTopW, stemBotW, stemTopY, stemBotY);
      ctx.fill();

      // Subtle animated studio softbox specular reflection sweeping across the glass stem
      ctx.save();
      traceOpticalStem(0, 0, stemTopW, stemBotW, stemTopY, stemBotY);
      ctx.clip();
      const sheenY = reducedMotion
        ? stemTopY + 7 * s
        : stemTopY + ((Math.sin(time * 1.15) + 1) * 0.5) * (stemBotY - stemTopY);
      const sheenGrad = ctx.createLinearGradient(
        -stemTopW,
        sheenY - 6 * s,
        stemTopW,
        sheenY + 6 * s
      );
      sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
      sheenGrad.addColorStop(0.5, 'rgba(255, 255, 255, 0.75)');
      sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(-stemTopW, sheenY - 7 * s, stemTopW * 2, 14 * s);

      // Left-edge Fresnel key rim highlight
      ctx.beginPath();
      ctx.moveTo(-stemTopW * 0.34, stemTopY + 2.4 * s);
      ctx.lineTo(-stemBotW * 0.3, stemBotY - 2.2 * s);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.lineWidth = 1.05 * s;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      // Precision micro-bevel outline (bright top-left catchlight fading to cool shadow)
      const bevelStroke = ctx.createLinearGradient(
        -stemTopW * 0.5,
        stemTopY,
        stemTopW * 0.6,
        stemBotY
      );
      bevelStroke.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      bevelStroke.addColorStop(0.55, 'rgba(226, 232, 240, 0.55)');
      bevelStroke.addColorStop(1, 'rgba(100, 116, 139, 0.55)');
      ctx.strokeStyle = bevelStroke;
      ctx.lineWidth = 0.85 * s;
      traceOpticalStem(0, 0, stemTopW, stemBotW, stemTopY, stemBotY);
      ctx.stroke();

      // 4. Physically-Lit 3D Optical Pearl Sphere Dot
      const dotGrad = ctx.createRadialGradient(
        -dotR * 0.36,
        dotY - dotR * 0.38,
        dotR * 0.08,
        0,
        dotY,
        dotR * 1.05
      );
      dotGrad.addColorStop(0, '#FFFFFF');
      dotGrad.addColorStop(0.35, '#F8FAFC');
      dotGrad.addColorStop(0.72, '#CBD5E1');
      dotGrad.addColorStop(0.92, '#64748B');
      dotGrad.addColorStop(1, tintRgb(lerpRgb([148, 163, 184], orbTint, 0.3), 1));

      ctx.fillStyle = dotGrad;
      ctx.beginPath();
      ctx.arc(0, dotY, dotR, 0, Math.PI * 2);
      ctx.fill();

      // Pinpoint studio catchlight on upper-left of sphere dot
      ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
      ctx.beginPath();
      ctx.arc(-dotR * 0.32, dotY - dotR * 0.34, dotR * 0.24, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.lineWidth = 0.75 * s;
      ctx.beginPath();
      ctx.arc(0, dotY, dotR, 0, Math.PI * 2);
      ctx.stroke();

      ctx.restore();
      ctx.restore();
    };

    /**
     * Clean, low-profile 3D warning triangle sign (깔끔한 입체 세모 느낌표)
     * suspended inside the crystal sphere using official D-SEEKER danger tokens.
     */
    const draw3DWarningSign = (
      cx: number,
      cy: number,
      scale: number,
      time: number,
      reveal: number
    ) => {
      if (reveal <= 0.01) return;

      const s = scale * (0.86 + 0.14 * reveal);
      const bobY = reducedMotion ? 0 : Math.sin(time * 1.55) * 0.55 * s;
      const yaw = reducedMotion ? 0.06 : Math.sin(time * 1.15) * 0.11;
      const cosYaw = Math.max(0.96, Math.cos(yaw));
      const sinYaw = Math.sin(yaw);

      const triR = 22.0 * s;
      const cornerR = 5.4 * s;
      const triCenterY = 1.6 * s;

      ctx.save();
      ctx.globalAlpha = reveal;
      ctx.translate(cx, cy + bobY);

      // 1. Tight, clean internal shadow for subtle floating depth (layered fill, zero ctx.filter blur)
      ctx.save();
      ctx.translate(1.4 * s, 2.2 * s);
      ctx.fillStyle = alpha(FOUNDATION_COLORS.slate[950], 0.14);
      traceRoundedTriangle(0, triCenterY, triR * 1.07, cornerR * 1.08);
      ctx.fill();
      ctx.fillStyle = alpha(FOUNDATION_COLORS.slate[950], 0.24);
      traceRoundedTriangle(0, triCenterY, triR * 1.01, cornerR);
      ctx.fill();
      ctx.restore();

      // 2. Slim, refined low-profile 3D bevel edge (subtle architectural thickness)
      const depthSteps = 3;
      const maxExtrudeX = (-sinYaw * 1.9 + 0.45) * s;
      const maxExtrudeY = 0.72 * s;
      for (let d = depthSteps; d >= 1; d--) {
        const frac = d / depthSteps;
        ctx.save();
        ctx.translate(maxExtrudeX * frac, maxExtrudeY * frac);
        ctx.scale(cosYaw, 1);

        const rCol = Math.round(lerp(190, 120, frac));
        const gCol = Math.round(lerp(24, 14, frac));
        const bCol = Math.round(lerp(56, 36, frac));
        ctx.fillStyle = `rgba(${rCol}, ${gCol}, ${bCol}, ${0.92 - frac * 0.14})`;
        traceRoundedTriangle(0, triCenterY, triR, cornerR);
        ctx.fill();
        ctx.restore();
      }

      // 3. Clean Front Warning Sign Plate (D-SEEKER rose/danger scale)
      ctx.save();
      ctx.scale(cosYaw, 1);

      const plateGrad = ctx.createLinearGradient(
        -triR * 0.55,
        triCenterY - triR * 0.85,
        triR * 0.65,
        triCenterY + triR * 0.8
      );
      plateGrad.addColorStop(0, FOUNDATION_COLORS.rose[400]);
      plateGrad.addColorStop(0.32, FOUNDATION_COLORS.status.danger);
      plateGrad.addColorStop(0.8, FOUNDATION_COLORS.status.dangerStrong);
      plateGrad.addColorStop(1, FOUNDATION_COLORS.status.dangerTextLight);

      ctx.fillStyle = plateGrad;
      traceRoundedTriangle(0, triCenterY, triR, cornerR);
      ctx.fill();

      // Subtle diagonal studio softbox highlight across face
      ctx.save();
      traceRoundedTriangle(0, triCenterY, triR, cornerR);
      ctx.clip();
      const sheenX = reducedMotion
        ? -3 * s
        : Math.sin(time * 1.1) * triR * 0.72;
      const sheenGrad = ctx.createLinearGradient(
        sheenX - 9 * s,
        -triR,
        sheenX + 9 * s,
        triR
      );
      sheenGrad.addColorStop(0, alpha(FOUNDATION_COLORS.white, 0));
      sheenGrad.addColorStop(0.5, alpha(FOUNDATION_COLORS.white, 0.16));
      sheenGrad.addColorStop(1, alpha(FOUNDATION_COLORS.white, 0));
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(-triR * 1.2, -triR * 1.2, triR * 2.4, triR * 2.4);
      ctx.restore();

      // Single crisp top-left chamfered rim catchlight
      const rimGrad = ctx.createLinearGradient(
        -triR * 0.5,
        triCenterY - triR,
        triR * 0.55,
        triCenterY + triR * 0.75
      );
      rimGrad.addColorStop(0, alpha(FOUNDATION_COLORS.white, 0.88));
      rimGrad.addColorStop(0.55, alpha(FOUNDATION_COLORS.rose[200], 0.45));
      rimGrad.addColorStop(1, alpha(FOUNDATION_COLORS.status.dangerTextLight, 0.5));
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 0.9 * s;
      traceRoundedTriangle(0, triCenterY, triR, cornerR);
      ctx.stroke();

      // 4. Clean Centered Frosted-White Exclamation Mark
      const stemTopW = 4.2 * s;
      const stemBotW = 3.2 * s;
      const stemTopY = triCenterY - 9.8 * s;
      const stemBotY = triCenterY + 2.8 * s;
      const dotY = triCenterY + 8.8 * s;
      const dotR = 2.2 * s;

      // Very subtle drop shadow under '!' for crispness
      ctx.save();
      ctx.translate(0.45 * s, 0.85 * s);
      ctx.fillStyle = alpha(FOUNDATION_COLORS.status.dangerTextLight, 0.5);
      traceOpticalStem(0, 0, stemTopW, stemBotW, stemTopY, stemBotY);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, dotY, dotR, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      const markGrad = ctx.createLinearGradient(0, stemTopY, 0, stemBotY);
      markGrad.addColorStop(0, FOUNDATION_COLORS.white);
      markGrad.addColorStop(0.75, FOUNDATION_COLORS.slate[50]);
      markGrad.addColorStop(1, FOUNDATION_COLORS.slate[200]);
      ctx.fillStyle = markGrad;
      traceOpticalStem(0, 0, stemTopW, stemBotW, stemTopY, stemBotY);
      ctx.fill();

      ctx.fillStyle = FOUNDATION_COLORS.white;
      ctx.beginPath();
      ctx.arc(0, dotY, dotR, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
      ctx.restore();
    };

    const project3D = (
      x: number,
      y: number,
      z: number,
      rx: number,
      ry: number,
      rz: number
    ) => {
      const y1 = y * Math.cos(rx) - z * Math.sin(rx);
      const z1 = y * Math.sin(rx) + z * Math.cos(rx);
      const x2 = x * Math.cos(ry) + z1 * Math.sin(ry);
      const z2 = -x * Math.sin(ry) + z1 * Math.cos(ry);
      const x3 = x2 * Math.cos(rz) - y1 * Math.sin(rz);
      const y3 = x2 * Math.sin(rz) + y1 * Math.cos(rz);
      return { x: x3, y: y3, z: z2 };
    };

    const drawFourPointStar = (
      x: number,
      y: number,
      radius: number,
      color: Rgb,
      starAlpha: number
    ) => {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.translate(x, y);
      ctx.fillStyle = alpha(FOUNDATION_COLORS.white, starAlpha);
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 === 0 ? radius : radius * 0.22;
        const a = (i * Math.PI) / 4;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawOrbitingLight = (
      angle: number,
      orbitRx: number,
      orbitRy: number,
      tilt: number,
      frontHalf: boolean,
      color: Rgb,
      size: number
    ) => {
      const lx = Math.cos(angle) * orbitRx;
      const ly = Math.sin(angle) * orbitRy;
      const depth = Math.sin(angle);
      if ((frontHalf && depth < 0) || (!frontHalf && depth >= 0)) return;

      const px = CX + lx * Math.cos(tilt) - ly * Math.sin(tilt);
      const py = CY + lx * Math.sin(tilt) + ly * Math.cos(tilt);
      const depthScale = 0.72 + (depth + 1) * 0.28;
      const radius = size * depthScale;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.beginPath();
      for (let i = 0; i <= 14; i++) {
        const trailA = angle - i * 0.085;
        const tx = Math.cos(trailA) * orbitRx;
        const ty = Math.sin(trailA) * orbitRy;
        const sx = CX + tx * Math.cos(tilt) - ty * Math.sin(tilt);
        const sy = CY + tx * Math.sin(tilt) + ty * Math.cos(tilt);
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.strokeStyle = tintRgb(color, frontHalf ? 0.54 : 0.24);
      ctx.lineWidth = frontHalf ? 2.1 : 1.4;
      ctx.lineCap = 'round';
      ctx.stroke();

      const flare = ctx.createRadialGradient(px, py, 0, px, py, radius * 2.5);
      flare.addColorStop(0, alpha(FOUNDATION_COLORS.white, 0.98));
      flare.addColorStop(0.28, tintRgb(color, 0.82));
      flare.addColorStop(0.65, tintRgb(color, 0.22));
      flare.addColorStop(1, tintRgb(color, 0));
      ctx.fillStyle = flare;
      ctx.beginPath();
      ctx.arc(px, py, radius * 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    const render = (now: number) => {
      if (paused || document.hidden) {
        rafId = 0;
        return;
      }

      const dt = Math.min(0.06, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      if (!reducedMotion) {
        t += dt;
      }

      const blend = Math.min(1, dt * 5.2);
      currCore = lerpRgb(currCore, targetRef.current.coreRgb, blend);
      currRibbon = lerpRgb(currRibbon, targetRef.current.ribbonRgb, blend);
      currAccent = lerpRgb(currAccent, targetRef.current.accentRgb, blend);
      currHalo = lerpRgb(currHalo, targetRef.current.haloRgb, blend);

      const alertTarget = hasAlertRef.current ? 1 : 0;
      alertReveal = lerp(alertReveal, alertTarget, Math.min(1, dt * 9.5));
      if (Math.abs(alertReveal - alertTarget) < 0.005) {
        alertReveal = alertTarget;
      }

      const urgentTarget =
        hasAlertRef.current && alertUrgencyRef.current === 'urgent' ? 1 : 0;
      urgentBlend = lerp(urgentBlend, urgentTarget, Math.min(1, dt * 8.5));
      if (Math.abs(urgentBlend - urgentTarget) < 0.005) {
        urgentBlend = urgentTarget;
      }

      ctx.clearRect(0, 0, SIZE, SIZE);

      const floatY = isHero && !reducedMotion ? Math.sin(t * 1.9) * 3.5 : 0;
      const orbCy = CY + floatY;

      // Sync upper-right glass role medallion smoothly with orb vertical float (zero React re-renders)
      if (crestRef.current) {
        const cssScale = isHero ? 210 / 240 : 144 / 160;
        const crestBobY = reducedMotion
          ? 0
          : isHero
            ? floatY * cssScale
            : Math.sin(t * 1.8) * 0.9;
        crestRef.current.style.transform = `translate3d(0, ${crestBobY.toFixed(2)}px, 0)`;
      }

      // Ground reflection ring beneath hero orb (like reference screenshot)
      if (isHero) {
        ctx.save();
        const shadowPulse = 0.9 + Math.sin(t * 1.9) * 0.08;
        ctx.strokeStyle = tintRgb(currCore, 0.28);
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(CX, CY + ORB_R + 24, ORB_R * 0.72 * shadowPulse, 6, 0, 0, Math.PI * 2);
        ctx.stroke();

        const floorGlow = ctx.createRadialGradient(
          CX,
          CY + ORB_R + 24,
          2,
          CX,
          CY + ORB_R + 24,
          ORB_R * 0.9
        );
        floorGlow.addColorStop(0, tintRgb(currHalo, 0.35));
        floorGlow.addColorStop(1, tintRgb(currHalo, 0));
        ctx.fillStyle = floorGlow;
        ctx.beginPath();
        ctx.ellipse(CX, CY + ORB_R + 24, ORB_R * 0.9, 10, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 1. Cached outer halo + sphere base + core (0 radial gradient allocations per frame)
      ensureStaticCaches(currCore, currRibbon, currAccent, currHalo);
      ctx.drawImage(bgCacheCanvas, 0, floatY);

      // 1b. Outer optical alert feedback: calm ice-white wave for normal, soft crimson refraction wave for urgent
      if (alertReveal > 0.02) {
        ctx.save();
        if (urgentBlend > 0.02) {
          const breathe = 0.88 + Math.sin(t * 3.1) * 0.12;
          const urgentAura = ctx.createRadialGradient(
            CX,
            orbCy,
            ORB_R * 0.7,
            CX,
            orbCy,
            ORB_R * 1.55
          );
          urgentAura.addColorStop(
            0,
            tintRgb(URGENT_SIGN_RGB, 0.34 * urgentBlend * breathe)
          );
          urgentAura.addColorStop(
            0.58,
            tintRgb(URGENT_SIGN_RGB, 0.1 * urgentBlend * breathe)
          );
          urgentAura.addColorStop(1, tintRgb(URGENT_SIGN_RGB, 0));
          ctx.fillStyle = urgentAura;
          ctx.beginPath();
          ctx.arc(CX, orbCy, ORB_R * 1.55, 0, Math.PI * 2);
          ctx.fill();

          if (!reducedMotion) {
            const phase = (t * 0.58) % 1;
            const ringR = ORB_R * (1.04 + phase * 0.58);
            const ringAlpha = Math.sin(phase * Math.PI) * 0.42 * urgentBlend;
            ctx.beginPath();
            ctx.arc(CX, orbCy, ringR, 0, Math.PI * 2);
            ctx.strokeStyle = tintRgb(URGENT_SIGN_RGB, ringAlpha);
            ctx.lineWidth = 1.25 - phase * 0.5;
            ctx.stroke();
          }
        }

        const normalWeight = alertReveal * (1 - urgentBlend);
        if (normalWeight > 0.02 && !reducedMotion) {
          const phase = (t * 0.36) % 1;
          const ringR = ORB_R * (1.03 + phase * 0.56);
          const ringAlpha = Math.sin(phase * Math.PI) * 0.34 * normalWeight;
          ctx.beginPath();
          ctx.arc(CX, orbCy, ringR, 0, Math.PI * 2);
          ctx.strokeStyle = alpha(FOUNDATION_COLORS.white, ringAlpha);
          ctx.lineWidth = 1.1 - phase * 0.45;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 2. Back-half of orbiting luminous shimmer lights
      ctx.save();
      ctx.translate(0, floatY);
      drawOrbitingLight(t * 1.55, ORB_R * 1.46, ORB_R * 0.54, -0.38, false, currAccent, isHero ? 6.5 : 5.5);
      drawOrbitingLight(t * 1.15 + 2.2, ORB_R * 1.38, ORB_R * 0.62, 0.46, false, currCore, isHero ? 5.2 : 4.6);
      drawOrbitingLight(-t * 0.9 + 4.3, ORB_R * 1.56, ORB_R * 0.44, 0.12, false, currHalo, isHero ? 4.4 : 3.8);
      ctx.restore();

      // Delicate hero orbital ring (back half)
      if (isHero) {
        ctx.save();
        ctx.translate(CX, orbCy);
        ctx.rotate(-0.14);
        ctx.strokeStyle = tintRgb(currAccent, 0.34);
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.ellipse(0, 8, ORB_R * 1.56, ORB_R * 0.44, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 3. Clipped 3D Rolling Crystal Sphere Interior (base & core already drawn via bgCacheCanvas)
      ctx.save();
      ctx.beginPath();
      ctx.arc(CX, orbCy, ORB_R, 0, Math.PI * 2);
      ctx.clip();

      const rollX = t * (isHero ? 1.05 : 1.45);
      const rollY = t * (isHero ? 0.72 : 0.92);
      const rollZ = Math.sin(t * 0.55) * 0.45;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (let b = 0; b < 2; b++) {
        const phase = b * Math.PI;
        const angle = t * (1.2 + b * 0.3) + phase;
        const bx = CX + Math.cos(angle) * ORB_R * 0.32;
        const by = orbCy + Math.sin(angle * 0.85) * ORB_R * 0.28;
        const blobColor = b === 0 ? currCore : currAccent;

        const blob = ctx.createRadialGradient(bx, by, 2, bx, by, ORB_R * 0.82);
        blob.addColorStop(0, tintRgb(blobColor, 0.76));
        blob.addColorStop(0.5, tintRgb(blobColor, 0.26));
        blob.addColorStop(1, tintRgb(blobColor, 0));
        ctx.fillStyle = blob;
        ctx.beginPath();
        ctx.arc(bx, by, ORB_R * 0.82, 0, Math.PI * 2);
        ctx.fill();
      }

      // Sculpted inner tilted luminous ring band
      ctx.save();
      ctx.translate(CX, orbCy);
      ctx.rotate(t * 0.65 + 0.55);
      const bandGrad = ctx.createLinearGradient(-ORB_R, -12, ORB_R, 12);
      bandGrad.addColorStop(0, tintRgb(currAccent, 0.1));
      bandGrad.addColorStop(0.3, tintRgb(currRibbon, 0.68));
      bandGrad.addColorStop(0.5, alpha(FOUNDATION_COLORS.white, 0.85));
      bandGrad.addColorStop(0.7, tintRgb(currCore, 0.74));
      bandGrad.addColorStop(1, tintRgb(currHalo, 0.12));

      ctx.strokeStyle = bandGrad;
      ctx.lineWidth = isHero ? 8 : 7;
      ctx.beginPath();
      ctx.ellipse(
        0,
        0,
        ORB_R * 0.78,
        ORB_R * (0.26 + Math.sin(t * 1.4) * 0.1),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();

      // Delicate rolling 3D spherical energy filaments (lightweight 3 rings x 24 segments)
      const ringCount = 3;
      for (let r = 0; r < ringCount; r++) {
        const tiltA = (r / ringCount) * Math.PI;
        const ringR = ORB_R * (0.74 + (r % 2) * 0.1);

        ctx.beginPath();
        let started = false;
        const steps = 24;
        for (let s = 0; s <= steps; s++) {
          const theta = (s / steps) * Math.PI * 2;
          const x0 = Math.cos(theta) * ringR;
          const y0 = Math.sin(theta) * Math.cos(tiltA) * ringR;
          const z0 = Math.sin(theta) * Math.sin(tiltA) * ringR;

          const p = project3D(x0, y0, z0, rollX, rollY, rollZ);
          const sx = CX + p.x;
          const sy = orbCy + p.y;
          if (!started) {
            ctx.moveTo(sx, sy);
            started = true;
          } else {
            ctx.lineTo(sx, sy);
          }
        }
        ctx.strokeStyle =
          r % 2 === 0
            ? tintRgb(currAccent, isHero ? 0.24 : 0.42)
            : alpha(FOUNDATION_COLORS.white, isHero ? 0.24 : 0.28);
        ctx.lineWidth = 0.95;
        ctx.stroke();
      }

      ctx.restore(); // end screen blend

      // Optional friendly luminous crescent smile (suppressed when 3D alert mark is active)
      if (showSmileRef.current && alertReveal < 0.25) {
        ctx.save();
        ctx.strokeStyle = alpha(FOUNDATION_COLORS.white, 0.96);
        ctx.fillStyle = alpha(FOUNDATION_COLORS.white, 0.92);
        ctx.lineCap = 'round';
        ctx.lineWidth = isHero ? 3.8 : 2.6;

        const eyeOffsetX = ORB_R * 0.28;
        const eyeY = orbCy - ORB_R * 0.05;
        const eyeR = ORB_R * 0.135;

        // Left happy crescent eye
        ctx.beginPath();
        ctx.arc(CX - eyeOffsetX, eyeY, eyeR, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();

        // Right happy crescent eye
        ctx.beginPath();
        ctx.arc(CX + eyeOffsetX, eyeY, eyeR, Math.PI * 1.12, Math.PI * 1.88);
        ctx.stroke();

        // Gentle glowing smile
        ctx.beginPath();
        const mouthY = orbCy + ORB_R * 0.14;
        const mouthW = ORB_R * 0.16;
        ctx.moveTo(CX - mouthW, mouthY);
        ctx.quadraticCurveTo(CX, mouthY + ORB_R * 0.16, CX + mouthW, mouthY);
        ctx.quadraticCurveTo(CX, mouthY + ORB_R * 0.03, CX - mouthW, mouthY);
        ctx.fill();
        ctx.restore();
      }

      // 3b. In-orb 3D alert sculpture: frosted-quartz '!' (normal) vs. 3D warning triangle sign (urgent)
      if (alertReveal > 0.01) {
        const normalAlpha = alertReveal * (1 - urgentBlend);
        if (normalAlpha > 0.01) {
          draw3DExclamation(
            CX,
            orbCy,
            isHero ? 1.38 : 1.0,
            t,
            normalAlpha,
            currAccent
          );
        }
        if (urgentBlend > 0.01) {
          draw3DWarningSign(
            CX,
            orbCy,
            isHero ? 1.35 : 1.0,
            t,
            urgentBlend
          );
        }
      }

      // 4. Cached Crystal Glass Shell Fresnel Rim & Specular Highlights
      ctx.drawImage(fgCacheCanvas, 0, floatY);

      ctx.restore(); // end sphere clip

      // Crisp outer crystal ring outline (subtle crimson glass rim refraction when urgent)
      ctx.beginPath();
      ctx.arc(CX, orbCy, ORB_R - 0.5, 0, Math.PI * 2);
      const normalRimRgb = lerpRgb(currAccent, [241, 245, 249], alertReveal * 0.42);
      const ringColor = lerpRgb(normalRimRgb, URGENT_SIGN_RGB, urgentBlend * 0.72);
      ctx.strokeStyle = tintRgb(ringColor, 0.72 + alertReveal * 0.22);
      ctx.lineWidth = 1.35 + alertReveal * 0.35 + urgentBlend * 0.2;
      ctx.stroke();

      // Delicate hero orbital ring (front half) + twinkling stars
      if (isHero) {
        ctx.save();
        ctx.translate(CX, orbCy);
        ctx.rotate(-0.14);
        ctx.strokeStyle = tintRgb(currAccent, 0.58);
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 8, ORB_R * 1.56, ORB_R * 0.44, 0, 0, Math.PI);
        ctx.stroke();
        ctx.restore();

        const tw1 = 0.65 + Math.sin(t * 2.8) * 0.35;
        const tw2 = 0.65 + Math.cos(t * 2.3 + 1.2) * 0.35;
        drawFourPointStar(CX - ORB_R * 1.28, orbCy - ORB_R * 0.96, 8.5, currAccent, tw1);
        drawFourPointStar(CX + ORB_R * 1.34, orbCy - ORB_R * 0.18, 6.2, currCore, tw2);
      }

      // 5. Front-half of orbiting luminous shimmer lights
      ctx.save();
      ctx.translate(0, floatY);
      drawOrbitingLight(t * 1.55, ORB_R * 1.46, ORB_R * 0.54, -0.38, true, currAccent, isHero ? 6.5 : 5.5);
      drawOrbitingLight(t * 1.15 + 2.2, ORB_R * 1.38, ORB_R * 0.62, 0.46, true, currCore, isHero ? 5.2 : 4.6);
      drawOrbitingLight(-t * 0.9 + 4.3, ORB_R * 1.56, ORB_R * 0.44, 0.12, true, currHalo, isHero ? 4.4 : 3.8);
      ctx.restore();

      if (!paused && !document.hidden) {
        rafId = window.requestAnimationFrame(render);
      } else {
        rafId = 0;
      }
    };

    const startLoop = () => {
      if (paused || document.hidden || rafId !== 0) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(render);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (rafId !== 0) {
          window.cancelAnimationFrame(rafId);
          rafId = 0;
        }
      } else {
        startLoop();
      }
    };

    // Draw one initial frame if paused so canvas is never blank, then stop
    if (paused) {
      render(performance.now());
    } else {
      startLoop();
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, [variant, paused]);

  const showCrest = Boolean(systemRole && systemRole !== '팀원');

  if (variant === 'hero') {
    // Upper-right rim placement on 105px rendered hero orb centered in 210x210 container
    const heroBadgeSize = 34;
    return (
      <div
        className="relative flex items-center justify-center select-none pointer-events-none"
        style={{ width: '210px', height: '210px' }}
        aria-hidden="true"
      >
        <canvas ref={canvasRef} className="w-[210px] h-[210px]" />
        {showCrest && systemRole && (
          <span
            ref={crestRef}
            aria-hidden="true"
            className="absolute z-20 pointer-events-none flex items-center justify-center will-change-transform"
            style={{
              left: '124px',
              top: '50px',
            }}
          >
            <RoleOrbCrest
              role={systemRole}
              size={heroBadgeSize}
            />
          </span>
        )}
      </div>
    );
  }

  // Upper-right rim placement on 72px rendered dock orb centered at (66, 58) inside 132x116 button
  const dockBadgeSize = 24;
  const identitySummary = systemRole
    ? `${activeConfig.rankLabel} · ${systemRole}`
    : activeConfig.rankLabel;

  return (
    <div className="group relative flex flex-col items-center justify-center">
      {/* Hover Action Tooltip: Action + "직급 · 권한" (suppressed when dragging or toast is open) */}
      {!isDragging && !hideTooltip && (
        <div
          className={`absolute ${
            isTopRight
              ? tooltipSide === 'right'
                ? 'left-full top-1/2 -translate-y-1/2 -ml-1 flex-row-reverse'
                : 'right-full top-1/2 -translate-y-1/2 -mr-1 flex-row'
              : 'bottom-full -mb-2 left-1/2 -translate-x-1/2 flex-col'
          } z-20 flex items-center opacity-0 pointer-events-none group-hover:opacity-100 group-hover:pointer-events-auto group-focus-within:opacity-100 group-focus-within:pointer-events-auto transition-all duration-200 ${
            isTopRight
              ? tooltipSide === 'right'
                ? '-translate-x-1 group-hover:translate-x-0'
                : 'translate-x-1 group-hover:translate-x-0'
              : '-translate-y-1 group-hover:translate-y-0'
          }`}
        >
          <button
            type="button"
            onClick={onClick}
            className={`px-3.5 py-1.5 rounded-full text-[12px] font-semibold whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105 ${
              hasAlert && alertUrgency === 'urgent'
                ? 'ds-btn-danger-solid border border-white/25'
                : 'ds-dock text-ds-ink'
            }`}
            style={{
              boxShadow:
                hasAlert && alertUrgency === 'urgent'
                  ? `0 8px 22px ${alpha(FOUNDATION_COLORS.black, 0.42)}, 0 0 16px ${alpha(
                      FOUNDATION_COLORS.status.danger,
                      0.45
                    )}`
                  : `0 6px 22px ${alpha(FOUNDATION_COLORS.black, 0.48)}, 0 0 14px ${alpha(
                      activeConfig.swatch,
                      0.28
                    )}`,
            }}
          >
            {hasAlert && alertUrgency === 'urgent' ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            ) : isTopRight ? (
              <Sparkles className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
            ) : (
              <MessageCircle className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
            )}
            <span>
              {hasAlert
                ? alertUrgency === 'urgent'
                  ? '긴급 알림 확인하기'
                  : '새 알림 확인하기'
                : tooltipText}
            </span>
            {!(hasAlert && alertUrgency === 'urgent') && (
              <span className="inline-flex items-center gap-1 pl-1.5 ml-0.5 border-l border-ds-ink/15 text-[11px] font-medium text-ds-ink/82">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    backgroundColor: activeConfig.swatch,
                    boxShadow: `0 0 6px ${activeConfig.swatch}99`,
                  }}
                />
                <span>{activeConfig.rankLabel}</span>
                {systemRole && (
                  <>
                    <span aria-hidden="true" className="opacity-45">·</span>
                    <SystemRoleIcon
                      role={systemRole}
                      className="w-3 h-3 shrink-0 text-ds-ink/75"
                    />
                    <span>{systemRole}</span>
                  </>
                )}
              </span>
            )}
          </button>
          {isTopRight ? (
            <div className="w-2.5 h-10" />
          ) : (
            <div className="h-2.5 w-24" />
          )}
        </div>
      )}

      {/* Continuously Rolling Iridescent Orb Trigger + Top-Center Role Crest */}
      <button
        type="button"
        onClick={onClick}
        aria-label={
          hasAlert
            ? `새 알림 ${Math.max(1, alertCount)}건 — AI 에이전트에서 확인`
            : `AI 도우미 ${tooltipText} — ${identitySummary} (${activeConfig.colorNameKo})`
        }
        className={`relative flex items-center justify-center focus-visible:outline-2 focus-visible:outline-white rounded-full transition-transform duration-200 ${
          isDragging
            ? 'cursor-grabbing scale-105'
            : 'cursor-grab hover:scale-105 active:scale-95'
        }`}
        style={{ width: '132px', height: '116px' }}
      >
        <canvas
          ref={canvasRef}
          className="w-[144px] h-[144px] pointer-events-none"
        />
        {showCrest && systemRole && (
          <span
            ref={crestRef}
            aria-hidden="true"
            className="absolute z-20 pointer-events-none flex items-center justify-center will-change-transform"
            style={{
              left: '79px',
              top: '20px',
            }}
          >
            <RoleOrbCrest
              role={systemRole}
              size={dockBadgeSize}
            />
          </span>
        )}
        {hasAlert && alertCount > 1 && (
          <span
            aria-hidden="true"
            className="absolute bottom-4 right-6 min-w-[20px] h-5 px-1.5 rounded-full bg-slate-900/85 text-white text-[10.5px] font-semibold tabular-nums flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.45)] ring-1 ring-white/45 backdrop-blur-md pointer-events-none z-20"
          >
            {alertCount}
          </span>
        )}
      </button>
    </div>
  );
});
