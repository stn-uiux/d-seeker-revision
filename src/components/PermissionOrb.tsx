import React, { useEffect, useRef } from 'react';
import { MessageCircle, Sparkles } from 'lucide-react';
import { PERMISSION_LEVELS, PermissionLevelId } from '../types/bedroom';
import { alpha, FOUNDATION_COLORS, rgbAlpha } from '../styles/designSystem';

interface PermissionOrbProps {
  permissionLevel: PermissionLevelId;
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
  onClick,
  variant = 'dock',
  tooltipText = '대화 신청',
  isTopRight = false,
  showSmile = false,
  paused = false,
  tooltipSide = 'left',
  isDragging = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeConfig =
    PERMISSION_LEVELS.find((p) => p.level === permissionLevel) ??
    PERMISSION_LEVELS[0];

  const targetRef = useRef(activeConfig);
  useEffect(() => {
    targetRef.current = activeConfig;
  }, [activeConfig]);

  const showSmileRef = useRef(showSmile || variant === 'hero');
  useEffect(() => {
    showSmileRef.current = showSmile || variant === 'hero';
  }, [showSmile, variant]);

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

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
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
    let lastTime = performance.now();
    let lastDrawTime = 0;
    const FRAME_INTERVAL_MS = 33; // Smooth ~30fps instead of heavy 60fps canvas redraws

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
      ctx.shadowColor = tintRgb(color, starAlpha * 0.9);
      ctx.shadowBlur = 10;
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
      if (lastDrawTime !== 0 && now - lastDrawTime < FRAME_INTERVAL_MS) {
        rafId = window.requestAnimationFrame(render);
        return;
      }
      lastDrawTime = now;

      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;

      if (!reducedMotion) {
        t += dt;
      }

      const blend = Math.min(1, dt * 5.2);
      currCore = lerpRgb(currCore, targetRef.current.coreRgb, blend);
      currRibbon = lerpRgb(currRibbon, targetRef.current.ribbonRgb, blend);
      currAccent = lerpRgb(currAccent, targetRef.current.accentRgb, blend);
      currHalo = lerpRgb(currHalo, targetRef.current.haloRgb, blend);

      ctx.clearRect(0, 0, SIZE, SIZE);

      const floatY = isHero && !reducedMotion ? Math.sin(t * 1.9) * 3.5 : 0;
      const orbCy = CY + floatY;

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

      // 1. Soft breathing outer iridescent halo aura
      const pulse = 0.92 + Math.sin(t * 2.1) * 0.08;
      const outerGlow = ctx.createRadialGradient(
        CX,
        orbCy,
        ORB_R * 0.55,
        CX,
        orbCy,
        ORB_R * 1.9 * pulse
      );
      outerGlow.addColorStop(0, tintRgb(currHalo, isHero ? 0.5 : 0.42));
      outerGlow.addColorStop(0.45, tintRgb(currRibbon, 0.24));
      outerGlow.addColorStop(0.75, tintRgb(currAccent, 0.08));
      outerGlow.addColorStop(1, tintRgb(currHalo, 0));
      ctx.fillStyle = outerGlow;
      ctx.beginPath();
      ctx.arc(CX, orbCy, ORB_R * 1.9 * pulse, 0, Math.PI * 2);
      ctx.fill();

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

      // 3. Clipped 3D Rolling Crystal Sphere Interior
      ctx.save();
      ctx.beginPath();
      ctx.arc(CX, orbCy, ORB_R, 0, Math.PI * 2);
      ctx.clip();

      const baseGrad = ctx.createRadialGradient(
        CX - ORB_R * 0.28,
        orbCy - ORB_R * 0.3,
        ORB_R * 0.08,
        CX,
        orbCy,
        ORB_R
      );
      baseGrad.addColorStop(0, tintRgb(currAccent, 0.52));
      baseGrad.addColorStop(0.42, tintRgb(currRibbon, 0.65));
      baseGrad.addColorStop(0.8, tintRgb(currHalo, 0.72));
      baseGrad.addColorStop(1, alpha(FOUNDATION_COLORS.navy[900], 0.92));
      ctx.fillStyle = baseGrad;
      ctx.fillRect(CX - ORB_R, orbCy - ORB_R, ORB_R * 2, ORB_R * 2);

      const rollX = t * (isHero ? 1.05 : 1.45);
      const rollY = t * (isHero ? 0.72 : 0.92);
      const rollZ = Math.sin(t * 0.55) * 0.45;

      ctx.save();
      ctx.globalCompositeOperation = 'screen';

      for (let b = 0; b < 3; b++) {
        const phase = b * ((Math.PI * 2) / 3);
        const angle = t * (1.2 + b * 0.25) + phase;
        const bx = CX + Math.cos(angle) * ORB_R * 0.34;
        const by = orbCy + Math.sin(angle * 0.85) * ORB_R * 0.3;
        const blobColor = b === 0 ? currCore : b === 1 ? currAccent : currRibbon;

        const blob = ctx.createRadialGradient(bx, by, 2, bx, by, ORB_R * 0.86);
        blob.addColorStop(0, tintRgb(blobColor, 0.82));
        blob.addColorStop(0.5, tintRgb(blobColor, 0.3));
        blob.addColorStop(1, tintRgb(blobColor, 0));
        ctx.fillStyle = blob;
        ctx.beginPath();
        ctx.arc(bx, by, ORB_R * 0.86, 0, Math.PI * 2);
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

      // Delicate rolling 3D spherical energy filaments
      const ringCount = 5;
      for (let r = 0; r < ringCount; r++) {
        const tiltA = (r / ringCount) * Math.PI;
        const ringR = ORB_R * (0.72 + (r % 2) * 0.12);

        ctx.beginPath();
        let started = false;
        const steps = 42;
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

      // Radiant luminous center core pulse
      const coreGrad = ctx.createRadialGradient(
        CX,
        orbCy,
        0,
        CX,
        orbCy,
        ORB_R * 0.46
      );
      coreGrad.addColorStop(0, alpha(FOUNDATION_COLORS.white, isHero ? 0.55 : 0.95));
      coreGrad.addColorStop(0.35, tintRgb(currCore, isHero ? 0.62 : 0.85));
      coreGrad.addColorStop(0.75, tintRgb(currRibbon, 0.25));
      coreGrad.addColorStop(1, tintRgb(currCore, 0));
      ctx.fillStyle = coreGrad;
      ctx.beginPath();
      ctx.arc(CX, orbCy, ORB_R * 0.46, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore(); // end screen blend

      // Optional friendly luminous crescent smile (matching AI chatbot welcome orb)
      if (showSmileRef.current) {
        ctx.save();
        ctx.strokeStyle = alpha(FOUNDATION_COLORS.white, 0.96);
        ctx.fillStyle = alpha(FOUNDATION_COLORS.white, 0.92);
        ctx.shadowColor = alpha(FOUNDATION_COLORS.white, 0.85);
        ctx.shadowBlur = 10;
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

      // 4. Crystal Glass Shell Fresnel Rim & Specular Highlights
      const specGrad = ctx.createRadialGradient(
        CX - ORB_R * 0.36,
        orbCy - ORB_R * 0.42,
        1,
        CX - ORB_R * 0.3,
        orbCy - ORB_R * 0.34,
        ORB_R * 0.56
      );
      specGrad.addColorStop(0, alpha(FOUNDATION_COLORS.white, 0.78));
      specGrad.addColorStop(0.45, alpha(FOUNDATION_COLORS.white, 0.16));
      specGrad.addColorStop(1, alpha(FOUNDATION_COLORS.white, 0));
      ctx.fillStyle = specGrad;
      ctx.beginPath();
      ctx.arc(CX, orbCy, ORB_R, 0, Math.PI * 2);
      ctx.fill();

      const rimGrad = ctx.createRadialGradient(
        CX,
        orbCy,
        ORB_R * 0.76,
        CX,
        orbCy,
        ORB_R
      );
      rimGrad.addColorStop(0, alpha(FOUNDATION_COLORS.white, 0));
      rimGrad.addColorStop(0.72, tintRgb(currAccent, 0.25));
      rimGrad.addColorStop(0.92, tintRgb(currAccent, 0.78));
      rimGrad.addColorStop(1, alpha(FOUNDATION_COLORS.white, 0.92));
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(CX, orbCy, ORB_R, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore(); // end sphere clip

      // Crisp outer crystal ring outline
      ctx.beginPath();
      ctx.arc(CX, orbCy, ORB_R - 0.5, 0, Math.PI * 2);
      ctx.strokeStyle = tintRgb(currAccent, 0.72);
      ctx.lineWidth = 1.35;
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
      lastDrawTime = 0;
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
      lastDrawTime = 0;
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

  if (variant === 'hero') {
    return (
      <div
        className="relative flex items-center justify-center select-none pointer-events-none"
        style={{ width: '210px', height: '210px' }}
        aria-hidden="true"
      >
        <canvas ref={canvasRef} className="w-[210px] h-[210px]" />
      </div>
    );
  }

  return (
    <div className="group relative flex flex-col items-center justify-center">
      {/* Hover Action Tooltip: "대화 신청" (above when bottom-center, left/right when floating during chat) */}
      {!isDragging && (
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
            className="px-3.5 py-1.5 rounded-full ds-dock text-[12px] font-semibold text-white whitespace-nowrap flex items-center gap-1.5 cursor-pointer transition-all hover:scale-105"
            style={{
              boxShadow: `0 6px 22px ${alpha(FOUNDATION_COLORS.black, 0.48)}, 0 0 14px ${alpha(activeConfig.swatch, 0.25)}`,
            }}
          >
            {isTopRight ? (
              <Sparkles className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
            ) : (
              <MessageCircle className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
            )}
            <span>{tooltipText}</span>
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ backgroundColor: activeConfig.swatch }}
            />
          </button>
          {isTopRight ? (
            <div className="w-2.5 h-10" />
          ) : (
            <div className="h-2.5 w-24" />
          )}
        </div>
      )}

      {/* Continuously Rolling Iridescent Orb Trigger */}
      <button
        type="button"
        onClick={onClick}
        aria-label={`AI 도우미 ${tooltipText} — 현재 권한 ${activeConfig.roleLabel} (${activeConfig.colorNameKo})`}
        className={`relative flex items-center justify-center focus-visible:outline-2 focus-visible:outline-white rounded-full transition-transform duration-200 ${
          isDragging
            ? 'cursor-grabbing scale-105'
            : isTopRight
              ? 'cursor-grab hover:scale-105 active:scale-95'
              : 'cursor-pointer hover:scale-105 active:scale-95'
        }`}
        style={{ width: '132px', height: '116px' }}
      >
        <canvas
          ref={canvasRef}
          className="w-[144px] h-[144px] pointer-events-none"
        />
      </button>
    </div>
  );
});
