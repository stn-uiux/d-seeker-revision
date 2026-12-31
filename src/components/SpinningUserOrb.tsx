import React, { useState } from 'react';
import { RANK_CONFIG_MAP, SystemRole, UserRank } from '../data/users';
import { alpha, FOUNDATION_COLORS, rgbAlpha } from '../styles/designSystem';
import { RoleOrbCrest } from './SystemRoleBadge';

interface SpinningUserOrbProps {
  /** HR rank drives the 7-tier luminous orb color (Option A) */
  rank: UserRank;
  /** Optional system permission role mounted as a subtle metallic-glass crest on top-center of the orb */
  roleCrest?: SystemRole;
  size?: number;
  spinDurationSec?: number;
  ringTiltDeg?: number;
  isHighlighted?: boolean;
  isDimmed?: boolean;
  isInactive?: boolean;
  showFloorGlow?: boolean;
  labelInitial?: string;
  avatarUrl?: string;
  userName?: string;
}

function parseRgbTuple(rgbCsv: string): [number, number, number] {
  const parts = rgbCsv.split(',').map((n) => Number(n.trim()));
  return [parts[0] || 255, parts[1] || 255, parts[2] || 255];
}

export const SpinningUserOrb: React.FC<SpinningUserOrbProps> = React.memo(({
  rank,
  roleCrest,
  size = 42,
  spinDurationSec = 6.4,
  isHighlighted = false,
  isDimmed = false,
  isInactive = false,
  showFloorGlow = true,
  labelInitial,
  avatarUrl,
  userName,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const cfg = RANK_CONFIG_MAP[rank];
  const glowTuple = parseRgbTuple(cfg.glowRgb);
  const hasPhoto = Boolean(avatarUrl) && !imgFailed;
  // Refined slim bezel: 1.5px on compact pyramid orbs, 2px on larger profile orbs
  const bezelPx = size >= 40 ? 2 : 1.5;

  // Upper-right crystal medallion sized proportionally to the orb diameter
  const showCrest = Boolean(roleCrest && roleCrest !== '팀원');
  const crestSize = Math.max(14, Math.round(size * 0.36));
  const crestOffsetPx = -Math.round(crestSize * 0.22);

  return (
    <div
      className={`relative inline-flex items-center justify-center select-none pointer-events-none overflow-visible ${
        isHighlighted && !isInactive ? 'orb-spin-active' : ''
      } ${isInactive ? 'grayscale' : ''}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        opacity: isDimmed ? 0.32 : isInactive ? 0.56 : 1,
        transition:
          'transform 220ms cubic-bezier(0.22,1,0.36,1), opacity 220ms ease',
        transform: isHighlighted ? 'scale(1.14)' : 'scale(1)',
      }}
    >
      {/* Upper-Right Crystal Glass Role Medallion (mirrors AI Orb badge) */}
      {showCrest && roleCrest && (
        <span
          aria-hidden="true"
          className="absolute z-30 pointer-events-none flex items-center justify-center"
          style={{
            top: `${crestOffsetPx}px`,
            right: `${crestOffsetPx}px`,
          }}
        >
          <RoleOrbCrest role={roleCrest} size={crestSize} />
        </span>
      )}

      {/* Floor colored glow reflection (refined, restrained radial glow without neon bloom) */}
      {showFloorGlow && !isInactive && (
        <span
          aria-hidden="true"
          className="absolute left-1/2 -translate-x-1/2 rounded-full"
          style={{
            bottom: `-${Math.max(4, Math.round(size * 0.14))}px`,
            width: `${Math.round(size * 0.86)}px`,
            height: `${Math.max(5, Math.round(size * 0.18))}px`,
            background: `radial-gradient(ellipse at center, ${rgbAlpha(glowTuple, isHighlighted ? 0.5 : 0.32)} 0%, ${rgbAlpha(glowTuple, isHighlighted ? 0.2 : 0.11)} 48%, ${rgbAlpha(glowTuple, 0)} 76%)`,
          }}
        />
      )}

      {hasPhoto ? (
        /* ==================== PORTRAIT-IN-ORB MODE: SLIM LUXURY 7-RANK BEZEL + TRAVELLING WHITE LIGHT ==================== */
        <div
          className="relative w-full h-full rounded-full overflow-hidden flex items-center justify-center"
          style={{
            padding: `${bezelPx}px`,
            background: `linear-gradient(145deg, ${cfg.coreHex} 0%, ${cfg.colorHex} 52%, ${rgbAlpha(glowTuple, 0.88)} 100%)`,
            boxShadow: isHighlighted
              ? `0 0 14px 1px ${rgbAlpha(glowTuple, 0.54)}, 0 0 0 1.5px ${cfg.coreHex}`
              : `0 2px 7px -2px ${rgbAlpha(glowTuple, 0.32)}`,
          }}
        >
          {/* Smoothly rotating white light gleam gliding continuously around the slim circular rim */}
          <div
            aria-hidden="true"
            className="absolute inset-[-2px] rounded-full orb-core-spin pointer-events-none"
            style={{
              animationDuration: `${spinDurationSec}s`,
              background: `conic-gradient(from 0deg, transparent 0deg, transparent 225deg, ${alpha(FOUNDATION_COLORS.white, 0.32)} 290deg, ${FOUNDATION_COLORS.white} 342deg, ${alpha(FOUNDATION_COLORS.white, 0.8)} 354deg, transparent 360deg)`,
            }}
          />

          {/* Inner circular portrait photo (100% unobstructed face) */}
          <div
            className="relative z-10 w-full h-full rounded-full overflow-hidden bg-ds-surface-deep"
            style={{
              boxShadow: `inset 0 0 0 0.5px ${alpha(FOUNDATION_COLORS.black, 0.3)}`,
            }}
          >
            <img
              src={avatarUrl}
              alt={userName ? `${userName} 프로필 사진` : `${rank} 구성원 프로필`}
              referrerPolicy="no-referrer"
              loading="lazy"
              draggable={false}
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-top scale-[1.03]"
            />

            {/* Whisper-light inner rank-colored edge depth */}
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full pointer-events-none"
              style={{
                boxShadow: `inset 0 -2px 5px ${rgbAlpha(glowTuple, 0.32)}, inset 0 0 3px ${rgbAlpha(glowTuple, 0.22)}`,
              }}
            />

            {/* Delicate top glass highlight */}
            <div
              aria-hidden="true"
              className="absolute top-[3%] left-[20%] w-[48%] h-[18%] rounded-full pointer-events-none"
              style={{
                background: `linear-gradient(180deg, ${alpha(FOUNDATION_COLORS.white, 0.34)} 0%, ${alpha(FOUNDATION_COLORS.white, 0)} 100%)`,
                transform: 'rotate(-12deg)',
              }}
            />
          </div>
        </div>
      ) : (
        /* ==================== PURE LUMINOUS ENERGY ORB FALLBACK ==================== */
        <div
          className="relative w-full h-full rounded-full overflow-hidden"
          style={{
            background: `radial-gradient(circle at 32% 28%, ${alpha(FOUNDATION_COLORS.white, 0.68)} 0%, ${rgbAlpha(glowTuple, 0.52)} 34%, ${rgbAlpha(glowTuple, 0.88)} 72%, ${alpha(FOUNDATION_COLORS.navy[950], 0.85)} 100%)`,
            boxShadow: isHighlighted
              ? `0 0 14px 1px ${rgbAlpha(glowTuple, 0.56)}, inset 0 1px 4px ${alpha(FOUNDATION_COLORS.white, 0.75)}, inset 0 -4px 10px ${rgbAlpha(glowTuple, 0.55)}`
              : `0 2px 8px -2px ${rgbAlpha(glowTuple, 0.34)}, inset 0 1px 3px ${alpha(FOUNDATION_COLORS.white, 0.6)}, inset 0 -3px 8px ${rgbAlpha(glowTuple, 0.42)}`,
            border: `1px solid ${alpha(FOUNDATION_COLORS.white, isHighlighted ? 0.78 : 0.42)}`,
          }}
        >
          <div
            className="absolute inset-[10%] rounded-full orb-core-spin"
            style={{
              animationDuration: `${spinDurationSec}s`,
              background: `conic-gradient(from 0deg, transparent 0deg, ${rgbAlpha(glowTuple, 0.55)} 55deg, transparent 135deg, ${rgbAlpha(glowTuple, 0.45)} 225deg, transparent 315deg)`,
              opacity: 0.9,
            }}
          />

          <div
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              width: '34%',
              height: '34%',
              background: `radial-gradient(circle, ${FOUNDATION_COLORS.white} 0%, ${cfg.coreHex} 55%, transparent 100%)`,
              filter: 'blur(1px)',
            }}
          />

          {labelInitial && size >= 34 && (
            <span
              className="absolute inset-0 flex items-center justify-center font-display font-semibold text-white"
              style={{
                fontSize: `${Math.max(10, Math.round(size * 0.3))}px`,
                textShadow: `0 1px 3px ${alpha(FOUNDATION_COLORS.black, 0.85)}`,
              }}
            >
              {labelInitial}
            </span>
          )}

          <div
            aria-hidden="true"
            className="absolute top-[7%] left-[16%] w-[48%] h-[28%] rounded-full"
            style={{
              background: `linear-gradient(180deg, ${alpha(FOUNDATION_COLORS.white, 0.82)} 0%, ${alpha(FOUNDATION_COLORS.white, 0)} 100%)`,
              transform: 'rotate(-16deg)',
            }}
          />
        </div>
      )}
    </div>
  );
});
