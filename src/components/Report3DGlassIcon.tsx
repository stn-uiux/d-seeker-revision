import React, { useId } from 'react';

export type Report3DIconVariant = 'weekly' | 'monthly' | 'previous';

interface Report3DGlassIconProps {
  variant: Report3DIconVariant;
  className?: string;
}

/**
 * Clean Brushed-Chrome & Royal-Cobalt 3D Animated Report Icons
 * Pure floating 3D metallic satin-pearl tile with zero extra background shapes:
 *  - weekly   : White/cobalt calendar where ONE FULL WEEK ROW pops forward as a 3D cobalt prism bar.
 *  - monthly  : White/cobalt calendar where EVERY SINGLE DAY CUBE ripples forward in a living 3D wave.
 *  - previous : Popping 3D royal-cobalt counter-clockwise rewind arrow + rewinding clock hands.
 */
export const Report3DGlassIcon: React.FC<Report3DGlassIconProps> = ({
  variant,
  className = 'w-16 h-16',
}) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9_-]/g, '');

  const renderSharedDefs = () => (
    <defs>
      {/* Thick brushed-chrome metallic extruded edge (top & right rim) */}
      <linearGradient id={`${uid}-chromeEdge`} x1="12%" y1="0%" x2="88%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="18%" stopColor="#dbe6f6" />
        <stop offset="36%" stopColor="#5c7399" />
        <stop offset="54%" stopColor="#f8fbff" />
        <stop offset="74%" stopColor="#6c83aa" />
        <stop offset="90%" stopColor="#3b4f73" />
        <stop offset="100%" stopColor="#c7d8f0" />
      </linearGradient>

      {/* Top chrome chamfer bright catch */}
      <linearGradient id={`${uid}-chromeTop`} x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="50%" stopColor="#e8f0fc" />
        <stop offset="86%" stopColor="#ffffff" />
        <stop offset="100%" stopColor="#8ba3c9" />
      </linearGradient>

      {/* Satin anodized pearl-silver front tile face */}
      <linearGradient id={`${uid}-pearlFace`} x1="6%" y1="4%" x2="94%" y2="96%">
        <stop offset="0%" stopColor="#fafdff" />
        <stop offset="34%" stopColor="#edf3fc" />
        <stop offset="72%" stopColor="#d7e3f5" />
        <stop offset="100%" stopColor="#bdd0ea" />
      </linearGradient>

      {/* Crisp bright inner specular bevel stroke */}
      <linearGradient id={`${uid}-bevelStroke`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.98" />
        <stop offset="52%" stopColor="#e2ecfa" stopOpacity="0.72" />
        <stop offset="100%" stopColor="#7a93ba" stopOpacity="0.88" />
      </linearGradient>

      {/* Crisp white inner calendar card */}
      <linearGradient id={`${uid}-calPlate`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="68%" stopColor="#f1f6fe" />
        <stop offset="100%" stopColor="#dce7f8" />
      </linearGradient>

      {/* Signature Royal Cobalt Blue header & primary accent */}
      <linearGradient id={`${uid}-cobalt`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#3b82f6" />
        <stop offset="38%" stopColor="#2563eb" />
        <stop offset="100%" stopColor="#1444c8" />
      </linearGradient>

      {/* Deep navy-cobalt 3D extruded wall side */}
      <linearGradient id={`${uid}-cobaltWall`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#1e40af" />
        <stop offset="100%" stopColor="#0f2563" />
      </linearGradient>

      {/* Satin ice-blue extruded cube face */}
      <linearGradient id={`${uid}-iceCube`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#dbeafe" />
        <stop offset="48%" stopColor="#93c5fd" />
        <stop offset="100%" stopColor="#60a5fa" />
      </linearGradient>

      <linearGradient id={`${uid}-iceCubeWall`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#3b82f6" />
        <stop offset="100%" stopColor="#1d4ed8" />
      </linearGradient>

      {/* Metallic chrome binder ring */}
      <linearGradient id={`${uid}-ring`} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#ffffff" />
        <stop offset="32%" stopColor="#cbd5e1" />
        <stop offset="56%" stopColor="#334155" />
        <stop offset="82%" stopColor="#f8fafc" />
        <stop offset="100%" stopColor="#64748b" />
      </linearGradient>

      {/* Royal-cobalt-to-ice-blue rewind arrow gradient */}
      <linearGradient id={`${uid}-rewindArc`} x1="12%" y1="8%" x2="86%" y2="92%">
        <stop offset="0%" stopColor="#1e4ed8" />
        <stop offset="48%" stopColor="#2563eb" />
        <stop offset="82%" stopColor="#60a5fa" />
        <stop offset="100%" stopColor="#bfdbfe" />
      </linearGradient>

      <filter id={`${uid}-blur`} x="-35%" y="-35%" width="170%" height="170%">
        <feGaussianBlur stdDeviation="1.7" />
      </filter>
    </defs>
  );

  /**
   * Perfectly centered brushed-chrome beveled satin pearl-silver 3D tile
   * with zero background shapes or floor blobs.
   */
  const renderChromeTileBase = () => (
    <g>
      {/* Back / Extruded Thick Brushed-Chrome Slab (top & right gleaming edge) */}
      <g transform="translate(7.4, -2.6) matrix(1, 0.14, 0, 1, 0, 0)">
        <rect
          x="16"
          y="13"
          width="72"
          height="77"
          rx="15.5"
          fill={`url(#${uid}-chromeEdge)`}
          stroke="#4c6288"
          strokeOpacity="0.46"
          strokeWidth="1"
        />
      </g>

      {/* Top Chrome Chamfer Highlight Strip */}
      <g transform="translate(3.7, -1.3) matrix(1, 0.14, 0, 1, 0, 0)">
        <rect
          x="16"
          y="13"
          width="72"
          height="77"
          rx="15.5"
          fill={`url(#${uid}-chromeTop)`}
          fillOpacity="0.58"
        />
      </g>

      {/* Main Front Satin Pearl-Silver Aluminum Face */}
      <g transform="matrix(1, 0.14, 0, 1, 0, 0)">
        <rect
          x="16"
          y="13"
          width="72"
          height="77"
          rx="15.5"
          fill={`url(#${uid}-pearlFace)`}
          stroke={`url(#${uid}-bevelStroke)`}
          strokeWidth="1.8"
        />

        {/* Subtle satin sheen across upper-left */}
        <path
          d="M23 15 L62 15 L27 64 L18 55 L18 23 C18 18.6 20 15 23 15 Z"
          fill="#ffffff"
          fillOpacity="0.42"
        />

        {/* Subtle engraved bottom caption lines */}
        <g opacity="0.62">
          <rect x="34.5" y="78.8" width="35" height="2.5" rx="1.25" fill="#7d94b8" />
          <rect x="41" y="83.6" width="22" height="2.2" rx="1.1" fill="#95aac9" />
        </g>
      </g>
    </g>
  );

  /* ========================================================================
     1. 주간보고 (WEEKLY) — Clean Brushed-Chrome Tile + Popping 1-Week 3D Bar
     ======================================================================== */
  if (variant === 'weekly') {
    return (
      <svg
        viewBox="0 0 112 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`r3d-float overflow-visible ${className}`}
        aria-hidden="true"
      >
        {renderSharedDefs()}
        {renderChromeTileBase()}

        <g transform="matrix(1, 0.14, 0, 1, 0, 0)">
          {/* Subtle Calendar Plate Drop Shadow */}
          <rect
            x="25.2"
            y="25.6"
            width="55.6"
            height="46.8"
            rx="7.6"
            fill="#6480ab"
            fillOpacity="0.2"
          />

          {/* Crisp White Calendar Plate */}
          <rect
            x="24.2"
            y="23.6"
            width="55.6"
            height="46.8"
            rx="7.6"
            fill={`url(#${uid}-calPlate)`}
            stroke="#ffffff"
            strokeWidth="1.2"
          />

          {/* Royal-Cobalt Calendar Header Bar */}
          <path
            d="M24.2 31.2 C24.2 27 27.6 23.6 31.8 23.6 L72.2 23.6 C76.4 23.6 79.8 27 79.8 31.2 L79.8 36.2 L24.2 36.2 Z"
            fill={`url(#${uid}-cobalt)`}
          />
          <rect
            x="28"
            y="25.4"
            width="48"
            height="2.2"
            rx="1.1"
            fill="#93c5fd"
            fillOpacity="0.58"
          />

          {/* Two Chrome Metallic Binder Rings */}
          {[37.2, 66.8].map((rx, idx) => (
            <g key={`wk-ring-${idx}`}>
              <circle cx={rx} cy="29.1" r="2.9" fill="#0f2563" fillOpacity="0.65" />
              <rect
                x={rx - 2.25}
                y="18.2"
                width="4.5"
                height="11.2"
                rx="2.25"
                fill={`url(#${uid}-ring)`}
                stroke="#ffffff"
                strokeOpacity="0.86"
                strokeWidth="0.75"
              />
            </g>
          ))}

          {/* Rows 2 & 3: Quiet Recessed Silver-Blue Day Tiles */}
          {[1, 2].map((row) =>
            [0, 1, 2, 3, 4].map((col) => {
              if (row === 2 && col === 4) return null;
              return (
                <rect
                  key={`wk-bg-${row}-${col}`}
                  x={29.1 + col * 9.4}
                  y={40.4 + row * 10}
                  width="7.2"
                  height="6.8"
                  rx="1.8"
                  fill="#b7cae6"
                  fillOpacity="0.86"
                />
              );
            })
          )}

          {/* Row 1 Cast Shadow */}
          <rect
            className="r3d-week-shadow"
            x="29.6"
            y="40.9"
            width="46.8"
            height="9.1"
            rx="2.8"
            fill="#1444c8"
            filter={`url(#${uid}-blur)`}
          />

          {/* Row 1: Real 3D Extruded Full-Week Cobalt Prism Bar Popping Out */}
          <g className="r3d-week-row">
            <rect
              x="31.8"
              y="38.5"
              width="46.2"
              height="9.3"
              rx="2.8"
              fill={`url(#${uid}-cobaltWall)`}
            />
            <rect
              x="30.3"
              y="39.1"
              width="46.2"
              height="9.1"
              rx="2.7"
              fill="#60a5fa"
            />
            <rect
              x="28.2"
              y="39.8"
              width="46.4"
              height="9.1"
              rx="2.6"
              fill={`url(#${uid}-cobalt)`}
              stroke="#dbeafe"
              strokeOpacity="0.92"
              strokeWidth="1"
            />
            {[0, 1, 2, 3, 4].map((col) => (
              <rect
                key={`wk-day-${col}`}
                x={30.6 + col * 8.5}
                y="42.4"
                width="5.6"
                height="3.7"
                rx="1.2"
                fill="#ffffff"
                fillOpacity="0.92"
              />
            ))}
          </g>
        </g>
      </svg>
    );
  }

  /* ========================================================================
     2. 월간보고 (MONTHLY) — Clean Brushed-Chrome Tile + All 12 Rippling 3D Day Cubes
     ======================================================================== */
  if (variant === 'monthly') {
    const dayCells: Array<{
      row: number;
      col: number;
      delayMs: number;
      isHero: boolean;
    }> = [];
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        dayCells.push({
          row,
          col,
          delayMs: (row * 2 + col) * 165,
          isHero:
            (row === 1 && col === 2) ||
            (row === 0 && col === 1) ||
            (row === 2 && col === 0),
        });
      }
    }

    return (
      <svg
        viewBox="0 0 112 112"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`r3d-float overflow-visible ${className}`}
        aria-hidden="true"
      >
        {renderSharedDefs()}
        {renderChromeTileBase()}

        <g transform="matrix(1, 0.14, 0, 1, 0, 0)">
          <rect
            x="25.2"
            y="25.6"
            width="55.6"
            height="46.8"
            rx="7.6"
            fill="#6480ab"
            fillOpacity="0.2"
          />

          <rect
            x="24.2"
            y="23.6"
            width="55.6"
            height="46.8"
            rx="7.6"
            fill={`url(#${uid}-calPlate)`}
            stroke="#ffffff"
            strokeWidth="1.2"
          />

          <path
            d="M24.2 31.2 C24.2 27 27.6 23.6 31.8 23.6 L72.2 23.6 C76.4 23.6 79.8 27 79.8 31.2 L79.8 35.9 L24.2 35.9 Z"
            fill={`url(#${uid}-cobalt)`}
          />
          <rect
            x="28"
            y="25.4"
            width="48"
            height="2.2"
            rx="1.1"
            fill="#93c5fd"
            fillOpacity="0.58"
          />

          {[37.2, 66.8].map((rx, idx) => (
            <g key={`mo-ring-${idx}`}>
              <circle cx={rx} cy="28.9" r="2.9" fill="#0f2563" fillOpacity="0.65" />
              <rect
                x={rx - 2.25}
                y="18.2"
                width="4.5"
                height="11"
                rx="2.25"
                fill={`url(#${uid}-ring)`}
                stroke="#ffffff"
                strokeOpacity="0.86"
                strokeWidth="0.75"
              />
            </g>
          ))}

          {/* All 12 Individual 3D Extruded Day Cubes Rippling Out & Back */}
          {dayCells.map(({ row, col, delayMs, isHero }) => {
            const cx = 29.3 + col * 11.55;
            const cy = 39.6 + row * 9.55;
            return (
              <g key={`mo-cube-${row}-${col}`}>
                <rect
                  className="r3d-day-shadow"
                  style={{ animationDelay: `${delayMs}ms` }}
                  x={cx + 1.3}
                  y={cy + 1.5}
                  width="8.5"
                  height="7"
                  rx="2.1"
                  fill={isHero ? '#1444c8' : '#3b82f6'}
                  filter={`url(#${uid}-blur)`}
                />

                <g
                  className="r3d-day-cube"
                  style={{ animationDelay: `${delayMs}ms` }}
                >
                  <rect
                    x={cx + 2.1}
                    y={cy - 1}
                    width="8.5"
                    height="7.1"
                    rx="2.1"
                    fill={isHero ? `url(#${uid}-cobaltWall)` : `url(#${uid}-iceCubeWall)`}
                  />
                  <rect
                    x={cx}
                    y={cy}
                    width="8.5"
                    height="7"
                    rx="2"
                    fill={isHero ? `url(#${uid}-cobalt)` : `url(#${uid}-iceCube)`}
                    stroke="#ffffff"
                    strokeOpacity={isHero ? 0.92 : 0.86}
                    strokeWidth="0.85"
                  />
                  <rect
                    x={cx + 1.4}
                    y={cy + 1.1}
                    width="4.8"
                    height="1.4"
                    rx="0.7"
                    fill="#ffffff"
                    fillOpacity="0.7"
                  />
                </g>
              </g>
            );
          })}
        </g>
      </svg>
    );
  }

  /* ========================================================================
     3. 이전 보고서 활용 (PREVIOUS) — Clean Brushed-Chrome Tile + Popping 3D Clock & Rewind Arrow
     ======================================================================== */
  return (
    <svg
      viewBox="0 0 112 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`r3d-float overflow-visible ${className}`}
      aria-hidden="true"
    >
      {renderSharedDefs()}
      {renderChromeTileBase()}

      <g transform="matrix(1, 0.14, 0, 1, 0, 0)">
        {/* Dynamic Cast Shadow projected onto satin pearl face */}
        <circle
          className="r3d-week-shadow"
          cx="52.5"
          cy="49.5"
          r="22.2"
          fill="#1444c8"
          filter={`url(#${uid}-blur)`}
        />

        {/* 1. Popping & Twisting 3D Counter-Clockwise Royal-Cobalt Rewind Arrow */}
        <g className="r3d-arrow-rewind">
          {/* 3D Extruded Back Depth Wall */}
          <g transform="translate(2.8, -1.2)">
            <path
              d="M33.2 48 A19 19 0 1 1 41.2 63.2"
              stroke={`url(#${uid}-cobaltWall)`}
              strokeWidth="6.9"
              strokeLinecap="round"
              fill="none"
            />
            <polygon
              points="24.5,43.8 40.4,43.8 32.1,55.6"
              fill={`url(#${uid}-cobaltWall)`}
              strokeLinejoin="round"
            />
          </g>

          {/* Glossy Front 3D Royal-Cobalt-to-Ice-Blue Rewind Arc */}
          <path
            d="M33.2 48 A19 19 0 1 1 41.2 63.2"
            stroke={`url(#${uid}-rewindArc)`}
            strokeWidth="6.7"
            strokeLinecap="round"
            fill="none"
          />
          {/* Crisp Glass Specular Glint along Upper-Right Arc */}
          <path
            d="M39 33.4 A19 19 0 0 1 68.1 41.8"
            stroke="#ffffff"
            strokeOpacity="0.74"
            strokeWidth="1.6"
            strokeLinecap="round"
            fill="none"
          />

          {/* Sculpted 3D Counter-Clockwise Arrowhead */}
          <polygon
            points="24.5,43.8 40.4,43.8 32.1,55.6"
            fill={`url(#${uid}-cobalt)`}
            stroke="#dbeafe"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </g>

        {/* 2. Popping 3D Sculpted Cobalt Clock Hands */}
        <g className="r3d-clock-pop">
          {/* Extruded Depth Shadow of Hands */}
          <g transform="translate(1.9, -0.8)" opacity="0.7">
            <line
              x1="52"
              y1="47.8"
              x2="60.4"
              y2="54.6"
              stroke="#0f2563"
              strokeWidth="3.9"
              strokeLinecap="round"
            />
            <line
              className="r3d-hand-rewind"
              x1="52"
              y1="47.8"
              x2="52"
              y2="36"
              stroke="#0f2563"
              strokeWidth="3.9"
              strokeLinecap="round"
            />
          </g>

          {/* Hour Hand */}
          <line
            x1="52"
            y1="47.8"
            x2="60.4"
            y2="54.6"
            stroke={`url(#${uid}-cobalt)`}
            strokeWidth="3.7"
            strokeLinecap="round"
          />

          {/* Minute Hand (smoothly rewinds counter-clockwise) */}
          <line
            className="r3d-hand-rewind"
            x1="52"
            y1="47.8"
            x2="52"
            y2="36"
            stroke={`url(#${uid}-cobalt)`}
            strokeWidth="3.7"
            strokeLinecap="round"
          />

          {/* Chrome-Blue Center Hub Pin */}
          <circle
            cx="52"
            cy="47.8"
            r="2.8"
            fill="#1e40af"
            stroke="#e0f2fe"
            strokeWidth="1.15"
          />
        </g>
      </g>
    </svg>
  );
};
