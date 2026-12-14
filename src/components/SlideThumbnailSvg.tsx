import React from 'react';
import { SlideItem } from '../data/slides';
import {
  DOC_GRAPHIC_PALETTE,
  FOUNDATION_COLORS,
} from '../styles/designSystem';

interface SlideThumbnailSvgProps {
  slide: SlideItem;
  className?: string;
}

/**
 * Renders an authentic miniature enterprise presentation slide SVG thumbnail
 * tailored to each slide's visual template (network diagram, cutover timeline,
 * NMS dashboard, Gantt chart, dark cover, org chart, security architecture, etc.).
 * All graphic colors are sourced centrally from Foundation DOC_GRAPHIC_PALETTE.
 */
export const SlideThumbnailSvg: React.FC<SlideThumbnailSvgProps> = ({
  slide,
  className = 'w-full h-full',
}) => {
  const accent = slide.accentHex;
  const isDarkCover = slide.visualTemplate === 'dark_cover';
  const P = DOC_GRAPHIC_PALETTE;
  const DC = P.darkCover;
  const S = FOUNDATION_COLORS.slate;
  const SKY = FOUNDATION_COLORS.sky;

  if (isDarkCover) {
    return (
      <svg
        viewBox="0 0 320 180"
        className={className}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id={`dc-${slide.id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={DC.top} />
            <stop offset="55%" stopColor={DC.mid} />
            <stop offset="100%" stopColor={DC.bottom} />
          </linearGradient>
        </defs>
        <rect width="320" height="180" fill={`url(#dc-${slide.id})`} />
        {/* Architectural skyline bars at bottom */}
        <g opacity="0.22" fill={DC.skyline}>
          <rect x="0" y="138" width="24" height="42" />
          <rect x="28" y="124" width="18" height="56" />
          <rect x="50" y="144" width="30" height="36" />
          <rect x="86" y="116" width="22" height="64" />
          <rect x="114" y="132" width="38" height="48" />
          <rect x="158" y="120" width="24" height="60" />
          <rect x="188" y="136" width="34" height="44" />
          <rect x="228" y="112" width="26" height="68" />
          <rect x="260" y="128" width="60" height="52" />
        </g>
        {/* Crisp white center horizontal ribbon */}
        <rect x="0" y="54" width="320" height="66" fill={P.paperBg} opacity="0.95" />
        {/* Accent strategy badge */}
        <rect x="20" y="42" width="70" height="72" rx="4" fill={accent} />
        <text x="30" y="64" fill={P.paperBg} fontSize="8" fontWeight="600" opacity="0.9">
          추진전략
        </text>
        <text x="30" y="96" fill={P.paperBg} fontSize="24" fontWeight="800">
          03
        </text>
        <text x="104" y="82" fill={accent} fontSize="14" fontWeight="800">
          {slide.title.slice(0, 14)}
        </text>
        <text x="104" y="102" fill={DC.subtitleInk} fontSize="8.5" fontWeight="500">
          {slide.subtitle.slice(0, 32)}
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 320 180"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Crisp white enterprise slide canvas */}
      <rect width="320" height="180" fill={P.paperBg} />
      {/* Top header accent strip */}
      <rect x="0" y="0" width="320" height="4" fill={accent} />
      {/* Slide header bar */}
      <rect x="14" y="12" width="4" height="16" rx="1.5" fill={accent} />
      <text x="23" y="21" fill={P.inkPrimary} fontSize="9.5" fontWeight="700">
        {slide.title.slice(0, 26)}
      </text>
      <text x="23" y="30" fill={P.inkMuted} fontSize="6.5">
        {slide.subtitle.slice(0, 44)}
      </text>
      <line x1="14" y1="36" x2="306" y2="36" stroke={P.paperBorder} strokeWidth="1" />

      {/* Template-specific diagram body */}
      {slide.visualTemplate === 'network_arch' && (
        <g>
          {/* Left Zone */}
          <rect
            x="16"
            y="44"
            width="82"
            height="112"
            rx="6"
            fill={P.paperSoft}
            stroke={P.paperDivider}
            strokeDasharray="3 2"
          />
          <rect x="22" y="50" width="70" height="14" rx="3" fill={accent} opacity="0.14" />
          <text x="57" y="59.5" textAnchor="middle" fill={accent} fontSize="7" fontWeight="700">
            현장 / 액세스 계층
          </text>
          <rect x="26" y="74" width="62" height="22" rx="4" fill={P.paperBg} stroke={accent} strokeWidth="1.2" />
          <text x="57" y="88" textAnchor="middle" fill={S[800]} fontSize="7" fontWeight="600">
            Access Node #1
          </text>
          <rect x="26" y="106" width="62" height="22" rx="4" fill={P.paperBg} stroke={accent} strokeWidth="1.2" />
          <text x="57" y="120" textAnchor="middle" fill={S[800]} fontSize="7" fontWeight="600">
            Access Node #2
          </text>

          {/* Center Core Ring */}
          <rect
            x="114"
            y="44"
            width="92"
            height="112"
            rx="6"
            fill={P.primarySoft}
            stroke={accent}
            strokeOpacity="0.45"
          />
          <text x="160" y="58" textAnchor="middle" fill={accent} fontSize="7.5" fontWeight="700">
            Core Dual Backbone
          </text>
          <ellipse cx="160" cy="104" rx="32" ry="26" fill="none" stroke={accent} strokeWidth="2" />
          <circle cx="160" cy="78" r="9" fill={accent} />
          <circle cx="132" cy="116" r="9" fill={P.inkPrimary} />
          <circle cx="188" cy="116" r="9" fill={P.inkPrimary} />
          <text x="160" y="81" textAnchor="middle" fill={P.paperBg} fontSize="6.5" fontWeight="700">
            P1
          </text>
          <text x="132" y="119" textAnchor="middle" fill={P.paperBg} fontSize="6.5" fontWeight="700">
            PE1
          </text>
          <text x="188" y="119" textAnchor="middle" fill={P.paperBg} fontSize="6.5" fontWeight="700">
            PE2
          </text>

          {/* Right Center / NMS Zone */}
          <rect
            x="222"
            y="44"
            width="82"
            height="112"
            rx="6"
            fill={P.paperSoft}
            stroke={P.paperDivider}
          />
          <rect x="228" y="50" width="70" height="14" rx="3" fill={P.inkPrimary} />
          <text x="263" y="59.5" textAnchor="middle" fill={P.paperBg} fontSize="7" fontWeight="700">
            통합관제 · DR 센터
          </text>
          <rect x="232" y="72" width="62" height="20" rx="4" fill={P.paperBg} stroke={P.inkSubtle} />
          <text x="263" y="84.5" textAnchor="middle" fill={P.inkSecondary} fontSize="6.5" fontWeight="600">
            NMS / T-SDN
          </text>
          <rect x="232" y="98" width="62" height="20" rx="4" fill={P.paperBg} stroke={P.inkSubtle} />
          <text x="263" y="110.5" textAnchor="middle" fill={P.inkSecondary} fontSize="6.5" fontWeight="600">
            Active-Active DB
          </text>
          <rect x="232" y="124" width="62" height="20" rx="4" fill={accent} opacity="0.14" />
          <text x="263" y="136.5" textAnchor="middle" fill={accent} fontSize="6.5" fontWeight="700">
            50ms 고속절체
          </text>

          {/* Connecting lines */}
          <line x1="88" y1="85" x2="128" y2="104" stroke={accent} strokeWidth="1.5" />
          <line x1="88" y1="117" x2="128" y2="116" stroke={accent} strokeWidth="1.5" />
          <line x1="192" y1="110" x2="232" y2="82" stroke={accent} strokeWidth="1.5" />
          <line x1="192" y1="118" x2="232" y2="108" stroke={accent} strokeWidth="1.5" />
        </g>
      )}

      {slide.visualTemplate === 'cutover_timeline' && (
        <g>
          {/* Top architecture summary bar */}
          <rect x="16" y="44" width="288" height="44" rx="6" fill={P.paperMuted} stroke={P.paperDivider} />
          <circle cx="58" cy="66" r="14" fill={P.paperBg} stroke={accent} strokeWidth="1.6" />
          <text x="58" y="69" textAnchor="middle" fill={P.inkPrimary} fontSize="7" fontWeight="700">
            기존망
          </text>
          <line x1="74" y1="66" x2="140" y2="66" stroke={accent} strokeWidth="2" strokeDasharray="3 2" />
          <rect x="140" y="54" width="44" height="24" rx="5" fill={accent} />
          <text x="162" y="69" textAnchor="middle" fill={P.paperBg} fontSize="7.5" fontWeight="700">
            무중단절체
          </text>
          <line x1="184" y1="66" x2="246" y2="66" stroke={accent} strokeWidth="2" />
          <circle cx="262" cy="66" r="14" fill={P.paperBg} stroke={P.inkPrimary} strokeWidth="1.6" />
          <text x="262" y="69" textAnchor="middle" fill={P.inkPrimary} fontSize="7" fontWeight="700">
            신규망
          </text>

          {/* 3-Step Cutover Columns */}
          {[
            { step: 'STEP 01', label: '사전 구축 · 검증', x: 16 },
            { step: 'STEP 02', label: '예비회선 우회절체', x: 115 },
            { step: 'STEP 03', label: '주회선 전환 · 안정화', x: 214 },
          ].map((col, i) => (
            <g key={col.step}>
              <rect
                x={col.x}
                y="98"
                width="90"
                height="62"
                rx="5"
                fill={P.paperBg}
                stroke={i === 1 ? accent : P.paperDivider}
                strokeWidth={i === 1 ? 1.5 : 1}
              />
              <rect x={col.x} y="98" width="90" height="16" rx="5" fill={accent} opacity={0.14 + i * 0.08} />
              <text x={col.x + 8} y="109" fill={accent} fontSize="7" fontWeight="800">
                {col.step}
              </text>
              <text x={col.x + 8} y="128" fill={P.inkPrimary} fontSize="7.5" fontWeight="700">
                {col.label}
              </text>
              <rect x={col.x + 8} y="136" width="68" height="4" rx="2" fill={P.paperBorder} />
              <rect x={col.x + 8} y="144" width="54" height="4" rx="2" fill={P.paperBorder} />
            </g>
          ))}
        </g>
      )}

      {slide.visualTemplate === 'process_flow' && (
        <g>
          {[0, 1, 2, 3].map((idx) => {
            const x = 16 + idx * 74;
            const labels = ['수집 · 탐지', '상관 분석', '원인 식별', '자동 복구'];
            return (
              <g key={idx}>
                <rect
                  x={x}
                  y="52"
                  width="64"
                  height="96"
                  rx="7"
                  fill={idx === 2 ? `${accent}15` : P.paperSoft}
                  stroke={idx === 2 ? accent : P.paperDivider}
                  strokeWidth={idx === 2 ? 1.5 : 1}
                />
                <circle cx={x + 32} cy="72" r="11" fill={accent} opacity={0.85} />
                <text x={x + 32} y="75.5" textAnchor="middle" fill={P.paperBg} fontSize="8" fontWeight="700">
                  0{idx + 1}
                </text>
                <text x={x + 32} y="99" textAnchor="middle" fill={P.inkPrimary} fontSize="7.5" fontWeight="700">
                  {labels[idx]}
                </text>
                <rect x={x + 10} y="110" width="44" height="4" rx="2" fill={P.paperDivider} />
                <rect x={x + 10} y="119" width="36" height="4" rx="2" fill={P.paperDivider} />
                <rect x={x + 10} y="128" width="40" height="4" rx="2" fill={P.paperDivider} />
                {idx < 3 && (
                  <polygon
                    points={`${x + 66},96 ${x + 72},100 ${x + 66},104`}
                    fill={accent}
                  />
                )}
              </g>
            );
          })}
        </g>
      )}

      {slide.visualTemplate === 'nms_dashboard' && (
        <g>
          {/* Dark monitoring screen frame inside white slide */}
          <rect x="16" y="44" width="288" height="118" rx="7" fill={P.inkPrimary} />
          {/* Top KPI strip */}
          {[
            { label: '가용률', val: '99.99%', x: 24 },
            { label: '정상회선', val: '1,248', x: 96 },
            { label: '경보', val: '0건', x: 168 },
            { label: '평균지연', val: '2.4ms', x: 240 },
          ].map((kpi) => (
            <g key={kpi.label}>
              <rect x={kpi.x} y="52" width="62" height="28" rx="4" fill={S[800]} />
              <text x={kpi.x + 6} y="62" fill={P.inkSubtle} fontSize="6">
                {kpi.label}
              </text>
              <text x={kpi.x + 6} y="74" fill={P.paperBg} fontSize="9" fontWeight="700">
                {kpi.val}
              </text>
            </g>
          ))}
          {/* Live traffic sparkline chart */}
          <rect x="24" y="88" width="166" height="66" rx="4" fill={S[800]} />
          <polyline
            points="32,140 54,126 76,132 98,110 120,118 142,100 164,108 182,96"
            fill="none"
            stroke={accent}
            strokeWidth="2"
          />
          <polyline
            points="32,144 54,136 76,138 98,128 120,130 142,122 164,126 182,118"
            fill="none"
            stroke={SKY[400]}
            strokeWidth="1.2"
            strokeDasharray="2 2"
          />
          {/* Right donut & status list */}
          <rect x="198" y="88" width="98" height="66" rx="4" fill={S[800]} />
          <circle cx="228" cy="121" r="18" fill="none" stroke={P.inkSecondary} strokeWidth="5" />
          <circle
            cx="228"
            cy="121"
            r="18"
            fill="none"
            stroke={accent}
            strokeWidth="5"
            strokeDasharray="88 30"
          />
          <rect x="254" y="106" width="34" height="5" rx="2" fill={P.inkMuted} />
          <rect x="254" y="117" width="28" height="5" rx="2" fill={accent} />
          <rect x="254" y="128" width="32" height="5" rx="2" fill={S[600]} />
        </g>
      )}

      {slide.visualTemplate === 'gantt_schedule' && (
        <g>
          <rect x="16" y="44" width="288" height="16" rx="3" fill={P.inkPrimary} />
          {['구분', 'M1', 'M2', 'M3', 'M4', 'M5', 'M6', 'M7', 'M8'].map((m, i) => (
            <text
              key={m}
              x={i === 0 ? 28 : 88 + (i - 1) * 28}
              y="54.5"
              fill={P.paperBg}
              fontSize="7"
              fontWeight="700"
            >
              {m}
            </text>
          ))}
          {[
            { name: '착수·설계', start: 0, span: 2 },
            { name: '장비납품', start: 1.5, span: 2 },
            { name: '현장구축', start: 2.5, span: 3 },
            { name: '연동시험', start: 4.5, span: 2 },
            { name: '무중단전환', start: 5.5, span: 2 },
            { name: '안정화·준공', start: 6.5, span: 1.5 },
          ].map((row, idx) => (
            <g key={row.name}>
              <rect
                x="16"
                y={64 + idx * 16}
                width="288"
                height="14"
                fill={idx % 2 === 0 ? P.paperSoft : P.paperBg}
              />
              <text x="22" y={73.5 + idx * 16} fill={P.inkSecondary} fontSize="7" fontWeight="600">
                {row.name}
              </text>
              <rect
                x={84 + row.start * 27}
                y={67 + idx * 16}
                width={row.span * 27}
                height="8"
                rx="3"
                fill={accent}
                opacity={0.75 + (idx % 2) * 0.2}
              />
            </g>
          ))}
        </g>
      )}

      {slide.visualTemplate === 'security_layers' && (
        <g>
          {[
            { label: 'L1. 물리 · 구간 암호화 (KCMVP)', y: 46, w: 288 },
            { label: 'L2. 네트워크 방화벽 · 망 분리 (VLAN/ACL)', y: 74, w: 256 },
            { label: 'L3. 관리자 MFA · RBAC 7단계 권한 통제', y: 102, w: 224 },
            { label: 'L4. SIEM / SOAR 실시간 위협 탐지 · 감사', y: 130, w: 192 },
          ].map((layer, i) => (
            <g key={layer.label}>
              <rect
                x={(320 - layer.w) / 2}
                y={layer.y}
                width={layer.w}
                height="22"
                rx="5"
                fill={accent}
                opacity={0.14 + i * 0.16}
                stroke={accent}
                strokeWidth="1"
              />
              <text
                x="160"
                y={layer.y + 13.5}
                textAnchor="middle"
                fill={i >= 2 ? P.paperBg : P.inkPrimary}
                fontSize="7.5"
                fontWeight="700"
              >
                {layer.label}
              </text>
            </g>
          ))}
        </g>
      )}

      {slide.visualTemplate === 'org_chart' && (
        <g>
          <rect x="116" y="46" width="88" height="22" rx="5" fill={P.inkPrimary} />
          <text x="160" y="59.5" textAnchor="middle" fill={P.paperBg} fontSize="7.5" fontWeight="700">
            사업 총괄 (PMO)
          </text>
          <line x1="160" y1="68" x2="160" y2="84" stroke={P.inkMuted} strokeWidth="1.2" />
          <line x1="54" y1="84" x2="266" y2="84" stroke={P.inkMuted} strokeWidth="1.2" />
          {['설계분과', '구축전환', 'NMS연동', '보안·QA'].map((team, idx) => {
            const x = 22 + idx * 71;
            return (
              <g key={team}>
                <line x1={x + 32} y1="84" x2={x + 32} y2="96" stroke={P.inkMuted} strokeWidth="1.2" />
                <rect x={x} y="96" width="64" height="20" rx="4" fill={accent} />
                <text x={x + 32} y="108.5" textAnchor="middle" fill={P.paperBg} fontSize="7" fontWeight="700">
                  {team}
                </text>
                <rect x={x} y="120" width="64" height="36" rx="4" fill={P.paperSoft} stroke={P.paperDivider} />
                <rect x={x + 8} y="128" width="48" height="4" rx="2" fill={P.paperDivider} />
                <rect x={x + 8} y="136" width="38" height="4" rx="2" fill={P.paperDivider} />
                <rect x={x + 8} y="144" width="44" height="4" rx="2" fill={P.paperDivider} />
              </g>
            );
          })}
        </g>
      )}

      {slide.visualTemplate === 'metrics_grid' && (
        <g>
          {[
            { num: '1,046+', sub: '누적 수행 과제', x: 16, y: 46 },
            { num: '436개', sub: '파트너 · 고객사', x: 164, y: 46 },
            { num: '99.99%', sub: '무중단 가용률', x: 16, y: 106 },
            { num: '18건', sub: '핵심 관제 특허', x: 164, y: 106 },
          ].map((box, idx) => (
            <g key={box.sub}>
              <rect
                x={box.x}
                y={box.y}
                width="140"
                height="50"
                rx="6"
                fill={idx === 0 ? accent : P.paperSoft}
                stroke={idx === 0 ? accent : P.paperDivider}
              />
              <text
                x={box.x + 12}
                y={box.y + 24}
                fill={idx === 0 ? P.paperBg : P.inkPrimary}
                fontSize="14"
                fontWeight="800"
              >
                {box.num}
              </text>
              <text
                x={box.x + 12}
                y={box.y + 39}
                fill={idx === 0 ? P.paperBorder : P.inkMuted}
                fontSize="7.5"
                fontWeight="600"
              >
                {box.sub}
              </text>
            </g>
          ))}
        </g>
      )}

      {slide.visualTemplate === 'comparison_table' && (
        <g>
          <rect x="16" y="44" width="288" height="18" rx="3" fill={accent} />
          <text x="26" y="55.5" fill={P.paperBg} fontSize="7.5" fontWeight="700">
            항목 / 사업명
          </text>
          <text x="150" y="55.5" fill={P.paperBg} fontSize="7.5" fontWeight="700">
            적용 기술
          </text>
          <text x="242" y="55.5" fill={P.paperBg} fontSize="7.5" fontWeight="700">
            성과 · 제원
          </text>
          {[0, 1, 2, 3, 4].map((r) => (
            <g key={r}>
              <rect
                x="16"
                y={64 + r * 19}
                width="288"
                height="18"
                fill={r % 2 === 0 ? P.paperSoft : P.paperBg}
                stroke={P.paperBorder}
                strokeWidth="0.6"
              />
              <rect x="26" y={71 + r * 19} width="94" height="4.5" rx="2" fill={S[600]} opacity="0.65" />
              <rect x="150" y={71 + r * 19} width="64" height="4.5" rx="2" fill={accent} opacity="0.55" />
              <rect x="242" y={71 + r * 19} width="46" height="4.5" rx="2" fill={P.inkSubtle} />
            </g>
          ))}
        </g>
      )}

      {/* Subtle footer metadata line */}
      <text x="14" y="173" fill={P.inkSubtle} fontSize="5.8">
        {slide.client} · {slide.year}
      </text>
      <text x="306" y="173" textAnchor="end" fill={P.inkSubtle} fontSize="5.8">
        p.{slide.pageNumber}
      </text>
    </svg>
  );
};
