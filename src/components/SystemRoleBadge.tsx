import React, { useId } from 'react';
import { Building2, Crown, ShieldCheck, Users } from 'lucide-react';
import { RANK_CONFIG_MAP, SystemRole, UserRank } from '../data/users';

interface SystemRoleIconProps {
  role: SystemRole;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * Option A role icon mapping:
 * - 팀원: no icon (null)
 * - 팀장: Users
 * - 본부장: Building2
 * - 시스템운용자: ShieldCheck
 * - 최고관리자: Crown
 */
export const SystemRoleIcon: React.FC<SystemRoleIconProps> = ({
  role,
  className = 'w-3 h-3',
  style,
}) => {
  switch (role) {
    case '최고관리자':
      return <Crown className={className} style={style} aria-hidden="true" />;
    case '시스템운용자':
      return <ShieldCheck className={className} style={style} aria-hidden="true" />;
    case '본부장':
      return <Building2 className={className} style={style} aria-hidden="true" />;
    case '팀장':
      return <Users className={className} style={style} aria-hidden="true" />;
    case '팀원':
    default:
      return null;
  }
};

interface RoleOrbCrestProps {
  role: SystemRole;
  /** Diameter of the circular neutral glass medallion in px */
  size?: number;
  className?: string;
}

/**
 * Precision-crafted neutral translucent crystal-glass satellite badge mounted at the
 * upper-right perimeter of the AI Orb and Profile Orb:
 * - Colorless smoked crystal-glass fill (zero rank/role hue; color lives strictly on the orb)
 * - Crisp luminous white rim ring + curved inner top-left specular highlight
 * - Solid sculpted pearl-white role glyph centered inside
 * - Returns null for '팀원' (clean base orb).
 */
export const RoleOrbCrest: React.FC<RoleOrbCrestProps> = ({
  role,
  size = 24,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  if (role === '팀원') return null;

  const glyphGradId = `orb-glyph-white-${uid}`;

  const borderPx = size >= 28 ? 1.75 : size >= 20 ? 1.5 : 1.15;
  const iconPx = Math.round(size * 0.58);

  const renderSolidGlyph = () => {
    switch (role) {
      case '최고관리자':
        // Solid sculpted 3-peak crown with jewel tips and clean base band
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            style={{ filter: 'drop-shadow(0 1px 1.5px rgba(15, 23, 42, 0.35))' }}
          >
            <defs>
              <linearGradient id={glyphGradId} x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="65%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#dbe4ee" />
              </linearGradient>
            </defs>
            <path
              d="M3.2 8.8C2.5 8.1 3.3 7 4.2 7.5L8.2 10.2L11.2 5.3C11.6 4.7 12.4 4.7 12.8 5.3L15.8 10.2L19.8 7.5C20.7 7 21.5 8.1 20.8 8.8L18.9 16.4C18.7 17.1 18.1 17.6 17.4 17.6H6.6C5.9 17.6 5.3 17.1 5.1 16.4L3.2 8.8Z"
              fill={`url(#${glyphGradId})`}
            />
            <rect
              x="5.4"
              y="18.8"
              width="13.2"
              height="2.1"
              rx="1.05"
              fill={`url(#${glyphGradId})`}
            />
          </svg>
        );

      case '시스템운용자':
        // Sculpted pearl-white shield with crisp checkmark cutout (ShieldCheck)
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            style={{ filter: 'drop-shadow(0 1px 1.5px rgba(15, 23, 42, 0.35))' }}
          >
            <defs>
              <linearGradient id={glyphGradId} x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="65%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#dbe4ee" />
              </linearGradient>
            </defs>
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 2.4C11.72 2.4 11.44 2.46 11.18 2.58L4.95 5.36C4.22 5.69 3.75 6.41 3.75 7.21V11.8C3.75 16.58 7.08 20.66 11.55 21.84C11.85 21.92 12.15 21.92 12.45 21.84C16.92 20.66 20.25 16.58 20.25 11.8V7.21C20.25 6.41 19.78 5.69 19.05 5.36L12.82 2.58C12.56 2.46 12.28 2.4 12 2.4ZM16.22 9.48C16.61 9.09 16.61 8.46 16.22 8.07C15.83 7.68 15.2 7.68 14.81 8.07L10.85 12.03L9.19 10.37C8.8 9.98 8.17 9.98 7.78 10.37C7.39 10.76 7.39 11.39 7.78 11.78L10.15 14.15C10.54 14.54 11.17 14.54 11.56 14.15L16.22 9.48Z"
              fill={`url(#${glyphGradId})`}
            />
          </svg>
        );

      case '본부장':
        // Clean solid modern headquarters building with crisp window cutouts
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            style={{ filter: 'drop-shadow(0 1px 1.5px rgba(15, 23, 42, 0.35))' }}
          >
            <defs>
              <linearGradient id={glyphGradId} x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="65%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#dbe4ee" />
              </linearGradient>
            </defs>
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M5.5 3.6C5.5 2.99 5.99 2.5 6.6 2.5H17.4C18.01 2.5 18.5 2.99 18.5 3.6V19.6H20.1C20.6 19.6 21 20 21 20.5C21 21 20.6 21.4 20.1 21.4H3.9C3.4 21.4 3 21 3 20.5C3 20 3.4 19.6 3.9 19.6H5.5V3.6ZM8.4 5.9H10.7V8.1H8.4V5.9ZM13.3 5.9H15.6V8.1H13.3V5.9ZM8.4 10H10.7V12.2H8.4V10ZM13.3 10H15.6V12.2H13.3V10ZM10.4 15.2C10.4 14.76 10.76 14.4 11.2 14.4H12.8C13.24 14.4 13.6 14.76 13.6 15.2V19.6H10.4V15.2Z"
              fill={`url(#${glyphGradId})`}
            />
          </svg>
        );

      case '팀장':
      default:
        // Clean solid dual-member team leader glyph
        return (
          <svg
            width={iconPx}
            height={iconPx}
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            style={{ filter: 'drop-shadow(0 1px 1.5px rgba(15, 23, 42, 0.35))' }}
          >
            <defs>
              <linearGradient id={glyphGradId} x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" />
                <stop offset="65%" stopColor="#f8fafc" />
                <stop offset="100%" stopColor="#dbe4ee" />
              </linearGradient>
            </defs>
            <circle cx="9.2" cy="7.6" r="3.4" fill={`url(#${glyphGradId})`} />
            <path
              d="M2.6 18.8C2.6 15.35 5.45 12.7 9.2 12.7C12.95 12.7 15.8 15.35 15.8 18.8C15.8 19.35 15.35 19.8 14.8 19.8H3.6C3.05 19.8 2.6 19.35 2.6 18.8Z"
              fill={`url(#${glyphGradId})`}
            />
            <circle cx="16.8" cy="8.8" r="2.6" fill={`url(#${glyphGradId})`} opacity="0.9" />
            <path
              d="M16.1 13.1C19.1 13.3 21.4 15.4 21.4 18.4C21.4 18.95 20.95 19.4 20.4 19.4H17.2C17.35 17.1 16.95 14.95 16.1 13.1Z"
              fill={`url(#${glyphGradId})`}
              opacity="0.9"
            />
          </svg>
        );
    }
  };

  return (
    <span
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center rounded-full overflow-hidden pointer-events-none select-none ${className}`}
      style={{
        width: `${size}px`,
        height: `${size}px`,
        background:
          'radial-gradient(circle at 30% 24%, rgba(255, 255, 255, 0.28) 0%, rgba(30, 41, 59, 0.56) 54%, rgba(15, 23, 42, 0.76) 100%)',
        border: `${borderPx}px solid rgba(255, 255, 255, 0.9)`,
        boxShadow:
          '0 3px 10px rgba(0, 0, 0, 0.38), inset 0 1px 2px rgba(255, 255, 255, 0.7), inset 0 -2px 4px rgba(0, 0, 0, 0.3)',
        backdropFilter: 'blur(8px)',
        WebkitBackdropFilter: 'blur(8px)',
      }}
    >
      {/* Delicate curved top-left glass specular crescent */}
      <span
        aria-hidden="true"
        className="absolute top-[5%] left-[14%] w-[56%] h-[26%] rounded-full pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(255, 255, 255, 0.52) 0%, rgba(255, 255, 255, 0) 100%)',
          transform: 'rotate(-16deg)',
        }}
      />
      <span className="relative z-10 flex items-center justify-center">
        {renderSolidGlyph()}
      </span>
    </span>
  );
};

interface SystemRoleBadgeProps {
  role: SystemRole;
  size?: 'xs' | 'sm';
  /** High-contrast neutral surface when placed inside solid/accent buttons */
  inverted?: boolean;
  /** Optional trailing text (e.g. count) */
  suffix?: string;
  className?: string;
  title?: string;
}

/**
 * Option A permission badge: expresses system roles via crisp role icon + text
 * in a clean neutral metallic-glass tone (no competing role rainbow colors).
 */
export const SystemRoleBadge: React.FC<SystemRoleBadgeProps> = ({
  role,
  size = 'sm',
  inverted = false,
  suffix,
  className = '',
  title,
}) => {
  const isXs = size === 'xs';

  return (
    <span
      title={title}
      className={`inline-flex items-center whitespace-nowrap font-semibold leading-none select-none ${
        isXs
          ? 'gap-1 px-1.5 py-0.5 rounded-md text-[10px]'
          : 'gap-1.5 px-2 py-1 rounded-lg text-[11px]'
      } ${
        inverted
          ? 'bg-black/15 text-current'
          : 'bg-ds-ink/[0.07] border border-ds-ink/15 text-ds-ink/85'
      } ${className}`}
    >
      <SystemRoleIcon
        role={role}
        className={`shrink-0 ${isXs ? 'w-2.5 h-2.5' : 'w-3 h-3'} ${
          inverted ? 'text-current' : 'text-ds-ink/75'
        }`}
      />
      <span>{role}</span>
      {suffix && (
        <span className="opacity-70 font-medium tabular-nums">{suffix}</span>
      )}
    </span>
  );
};

interface RankBadgeProps {
  rank: UserRank;
  size?: 'xs' | 'sm';
  className?: string;
  title?: string;
}

/**
 * Option A HR rank badge: displays the 7-tier HR rank color indicator + rank label,
 * consistent with the 7-color Rank Hierarchy and orb colors.
 */
export const RankBadge: React.FC<RankBadgeProps> = ({
  rank,
  size = 'sm',
  className = '',
  title,
}) => {
  const cfg = RANK_CONFIG_MAP[rank];
  const isXs = size === 'xs';

  return (
    <span
      title={title}
      className={`inline-flex items-center whitespace-nowrap font-semibold leading-none text-ds-ink ${
        isXs
          ? 'gap-1 px-1.5 py-0.5 rounded-md text-[10px]'
          : 'gap-1.5 px-2 py-0.5 rounded-lg text-[11px]'
      } ${className}`}
      style={{
        backgroundColor: `rgba(${cfg.glowRgb}, 0.14)`,
        border: `1px solid rgba(${cfg.glowRgb}, 0.34)`,
      }}
    >
      <span
        aria-hidden="true"
        className={`rounded-full shrink-0 ${isXs ? 'w-1.5 h-1.5' : 'w-2 h-2'}`}
        style={{
          backgroundColor: cfg.colorHex,
          boxShadow: `0 0 6px rgba(${cfg.glowRgb}, 0.65)`,
        }}
      />
      <span>{rank}</span>
    </span>
  );
};
