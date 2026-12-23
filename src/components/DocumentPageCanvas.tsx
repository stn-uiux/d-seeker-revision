import React, { useRef, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  ArchiveDocument,
  DocumentPreviewSection,
  DocumentRevision,
  getDocumentTypes,
  PermissionConfig,
} from '../types/bedroom';
import type { SlideItem, SlideVisualTemplate } from '../data/slides';
import { SlideThumbnailSvg } from './SlideThumbnailSvg';
import {
  alpha,
  DOC_GRAPHIC_PALETTE,
  FOUNDATION_COLORS,
} from '../styles/designSystem';

export type EditToolType = 'select' | 'hand' | 'highlight' | 'text' | 'draw' | 'stamp';

export type StampPreset = '승인' | '검토 완료' | '기밀' | '확인 필요';

export interface HighlightAnnotation {
  id: string;
  kind: 'highlight';
  x: number; // 0..100 %
  y: number; // 0..100 %
  w: number; // %
  h: number; // %
  color: string;
}

export interface TextAnnotation {
  id: string;
  kind: 'text';
  x: number; // 0..100 %
  y: number; // 0..100 %
  text: string;
  color: string;
}

export interface DrawAnnotation {
  id: string;
  kind: 'draw';
  points: Array<{ x: number; y: number }>; // 0..100 %
  color: string;
  strokeWidth: number;
}

export interface StampAnnotation {
  id: string;
  kind: 'stamp';
  x: number; // 0..100 %
  y: number; // 0..100 %
  label: string;
  imageUrl?: string;
  color: string;
}

export type PageAnnotation =
  | HighlightAnnotation
  | TextAnnotation
  | DrawAnnotation
  | StampAnnotation;

export type PreviewPageItem =
  | {
      kind: 'slide';
      pageNumber: number;
      label: string;
      slide: SlideItem;
      isIndexedSlide?: boolean;
    }
  | {
      kind: 'sheet';
      pageNumber: number;
      label: string;
      isCoverPage: boolean;
      section: DocumentPreviewSection;
      accentQuote?: string;
      metrics?: Array<{ label: string; value: string; barPct: number }>;
    };

export function getFormatAccentGradient(
  format: ArchiveDocument['fileFormat']
): string {
  switch (format) {
    case 'XLSX':
      return `linear-gradient(90deg, ${FOUNDATION_COLORS.emerald[600]}, ${FOUNDATION_COLORS.emerald[300]})`;
    case 'HWP':
      return `linear-gradient(90deg, ${FOUNDATION_COLORS.sky[600]}, ${FOUNDATION_COLORS.sky[400]})`;
    case 'DOCX':
      return `linear-gradient(90deg, ${FOUNDATION_COLORS.indigo[700]}, ${FOUNDATION_COLORS.indigo[400]})`;
    case 'PPTX':
      return `linear-gradient(90deg, ${DOC_GRAPHIC_PALETTE.amber}, ${DOC_GRAPHIC_PALETTE.amberMid})`;
    case 'PDF':
    default:
      return `linear-gradient(90deg, ${FOUNDATION_COLORS.slate[800]}, ${FOUNDATION_COLORS.slate[600]})`;
  }
}

export function getFormatAccentSolid(
  format: ArchiveDocument['fileFormat']
): string {
  switch (format) {
    case 'XLSX':
      return FOUNDATION_COLORS.emerald[600];
    case 'HWP':
      return FOUNDATION_COLORS.sky[600];
    case 'DOCX':
      return FOUNDATION_COLORS.indigo[600];
    case 'PPTX':
      return DOC_GRAPHIC_PALETTE.amber;
    case 'PDF':
    default:
      return FOUNDATION_COLORS.slate[700];
  }
}

export function buildPptxDeckPages(
  doc: ArchiveDocument,
  linkedSlides: SlideItem[],
  activeRevision: DocumentRevision
): PreviewPageItem[] {
  const yearNum = Number(activeRevision.date.slice(0, 4)) || 2026;
  const primary = linkedSlides[0];
  const baseEquipment = primary?.equipment ?? '공통/사업관리';
  const baseClient = primary?.client ?? doc.division;
  const baseAccent = primary?.accentHex ?? DOC_GRAPHIC_PALETTE.amber;
  const usedTemplates = new Set<SlideVisualTemplate>(
    linkedSlides.map((s) => s.visualTemplate)
  );

  const pickTemplate = (
    preferred: SlideVisualTemplate,
    fallback: SlideVisualTemplate
  ): SlideVisualTemplate =>
    usedTemplates.has(preferred) ? fallback : preferred;

  const pages: PreviewPageItem[] = [];

  // Slide 1: Cover
  const coverSlide: SlideItem = {
    id: `${doc.id}-cover`,
    title: doc.title,
    subtitle: `${doc.project} · ${doc.division} ${doc.department} (${activeRevision.version})`,
    client: baseClient,
    year: yearNum,
    fileName: activeRevision.fileName,
    pageNumber: 1,
    slideType: 'text',
    equipment: baseEquipment,
    visualTemplate: 'dark_cover',
    accentHex: baseAccent,
    keywords: [doc.docType, baseClient, baseEquipment],
    bullets: [
      activeRevision.summaryOverride ?? doc.summary,
      `작성 부서: ${doc.division} ${doc.department} · 담당자 ${activeRevision.author}`,
      `문서 번호: ${doc.docCode} · 등록일 ${doc.date}${
        activeRevision.date && activeRevision.date !== doc.date
          ? ` · 판 날짜 ${activeRevision.date}`
          : ''
      }`,
    ],
    baseScore: 1,
  };
  pages.push({
    kind: 'slide',
    pageNumber: 1,
    label: '표지',
    slide: coverSlide,
  });

  // Slide 2..K: Indexed real slides
  if (linkedSlides.length > 0) {
    linkedSlides.forEach((s) => {
      pages.push({
        kind: 'slide',
        pageNumber: pages.length + 1,
        label: s.title,
        slide: s,
        isIndexedSlide: true,
      });
    });
  } else {
    pages.push({
      kind: 'slide',
      pageNumber: pages.length + 1,
      label: '핵심 구성 개요',
      slide: {
        ...coverSlide,
        id: `${doc.id}-overview`,
        title: `${doc.title} 핵심 구성`,
        subtitle: doc.content,
        pageNumber: 2,
        slideType: 'architecture_diagram',
        visualTemplate: 'network_arch',
        bullets: [
          doc.summary,
          `문서 유형: ${getDocumentTypes(doc).join(', ')}`,
          `적용 사업: ${doc.project}`,
        ],
      },
    });
  }

  const companionCandidates: Array<{
    label: string;
    title: string;
    subtitle: string;
    slideType: SlideItem['slideType'];
    template: SlideVisualTemplate;
    bullets: string[];
  }> = [
    {
      label: '추진 절차',
      title: '단계별 수행 절차 및 검증 체계',
      subtitle: `${baseClient} 대상 무결점 구축·이행 프로세스 및 품질 점검 흐름`,
      slideType: 'process_diagram',
      template: pickTemplate('process_flow', 'security_layers'),
      bullets: [
        '1단계: 사전 현황 실사 및 목표 아키텍처 상세 설계 승인',
        '2단계: 장비 반입·단위시험 및 통합 연동 검증 완료',
        '3단계: 무중단 절체 수행 및 안정화 모니터링 가동',
      ],
    },
    {
      label: '핵심 지표',
      title: '주요 기술 제원 및 기대 효과',
      subtitle: `${baseEquipment} 고도화 적용 전·후 성능 지표 및 운영 효율 비교`,
      slideType: 'table',
      template: pickTemplate('comparison_table', 'metrics_grid'),
      bullets: [
        '장애 자동 절체 시간 50ms 이내 및 가용률 99.99% 목표 달성',
        '실시간 통합 관제 연동으로 장애 원인 분석(RCA) 시간 65% 단축',
        `보안 등급 Lv.${doc.minPermission} 기준 접근통제 및 감사로그 적용`,
      ],
    },
    {
      label: '관제·보안',
      title: '실시간 통합 관제 및 보안 아키텍처',
      subtitle: '계층별 접근통제·구간 암호화 및 24×365 예방보전 관제 체계',
      slideType: 'dashboard',
      template: pickTemplate('nms_dashboard', 'security_layers'),
      bullets: [
        '전 구간 SNMP/NETCONF 기반 실시간 트래픽·경보 자동 수집',
        '권한 등급별 열람 통제 및 감사 이력 자동 보관',
        '이상 징후 탐지 시 즉각 경보 발송 및 대응 시나리오 연계',
      ],
    },
    {
      label: '추진 일정',
      title: '마스터 추진 일정 및 수행 조직',
      subtitle: `${doc.division} ${doc.department} 전담 수행 체계 및 단계별 마일스톤`,
      slideType: 'timeline',
      template: pickTemplate('gantt_schedule', 'org_chart'),
      bullets: [
        `총괄 책임: ${doc.department} (${activeRevision.author} 외 전담 인력 투입)`,
        '주간 공정 보고 및 위험 요소 선제 대응 회의체 운영',
        '준공 산출물 일괄 검수 및 운영자 교육 완료 후 최종 인수',
      ],
    },
  ];

  for (const comp of companionCandidates) {
    if (pages.length >= 6) break;
    const nextNum = pages.length + 1;
    pages.push({
      kind: 'slide',
      pageNumber: nextNum,
      label: comp.label,
      slide: {
        id: `${doc.id}-comp-${nextNum}`,
        title: comp.title,
        subtitle: comp.subtitle,
        client: baseClient,
        year: yearNum,
        fileName: activeRevision.fileName,
        pageNumber: nextNum,
        slideType: comp.slideType,
        equipment: baseEquipment,
        visualTemplate: comp.template,
        accentHex: baseAccent,
        keywords: [doc.docType, baseEquipment],
        bullets: comp.bullets,
        baseScore: 0.9,
      },
    });
  }

  return pages;
}

export function buildSheetPages(
  doc: ArchiveDocument,
  activeRevision: DocumentRevision,
  permLabel: string
): PreviewPageItem[] {
  const baseSections: DocumentPreviewSection[] =
    doc.previewSections.length > 0
      ? [...doc.previewSections]
      : [
          {
            heading: '1. 문서 개요',
            body: activeRevision.summaryOverride ?? doc.summary,
          },
        ];

  const enriched: Array<{
    section: DocumentPreviewSection;
    accentQuote?: string;
    metrics?: Array<{ label: string; value: string; barPct: number }>;
  }> = baseSections.map((sec, idx) => ({
    section: sec,
    metrics:
      idx === 0
        ? [
            { label: '품질 적합도', value: '98.4%', barPct: 98 },
            { label: '일정 준수율', value: '94.0%', barPct: 94 },
            { label: '보안 검증률', value: '100%', barPct: 100 },
          ]
        : undefined,
  }));

  if (enriched.length < 3) {
    enriched.push({
      section: {
        heading: `${enriched.length + 1}. 세부 산출물 및 검수 기준`,
        body: `「${doc.title}」(${activeRevision.version})의 항목별 확인 기준 및 부서 간 인수인계 체크리스트입니다. 각 항목은 사업관리 표준 절차에 따라 검증 완료되었습니다.`,
        table: {
          headers: ['점검 항목', '적용 기준', '담당 부서', '판정'],
          rows: [
            [
              '문서 규격 및 양식',
              `${doc.fileFormat} 사내 표준 서식 준수`,
              doc.department,
              '적합',
            ],
            [
              '유형 분류 검증',
              getDocumentTypes(doc).join(', '),
              doc.division,
              '완료',
            ],
            ['열람 권한 정책', permLabel, '정보보호팀', '적용됨'],
            ['연계 데이터 무결성', '원본 대조 및 버전 확인', doc.department, '적합'],
          ],
        },
      },
      accentQuote: `본 문서는 ${doc.project} 표준 품질 기준을 충족하며 최신 판(${activeRevision.version}) 기준으로 승인되었습니다.`,
    });
  }

  if (enriched.length < 4) {
    enriched.push({
      section: {
        heading: `${enriched.length + 1}. 주요 성과 지표 및 리스크 대응`,
        body: `${doc.division} ${doc.department}에서 도출한 핵심 운영 지표와 단계별 위험 완화 계획입니다. 정기 점검을 통해 SLA 목표치를 상시 유지합니다.`,
        table: {
          headers: ['관리 영역', '목표 지표', '현재 수준', '대응 주기'],
          rows: [
            ['시스템 가용성', '99.95% 이상', '99.99%', '실시간'],
            ['장애 대응 시간', '30분 이내', '14분', '상시'],
            ['문서 최신화율', '100%', '100%', '주간'],
          ],
        },
      },
      metrics: [
        { label: '자동화 반영률', value: '89%', barPct: 89 },
        { label: '검수 완료율', value: '96%', barPct: 96 },
        { label: '표준 준수율', value: '92%', barPct: 92 },
      ],
    });
  }

  if (enriched.length < 5) {
    enriched.push({
      section: {
        heading: `${enriched.length + 1}. 검토 의견 및 배포 이력`,
        body: `${doc.project} 수행 과정에서 확정된 최신 판(${activeRevision.version})의 작성·검토·승인 및 사내 배포 이력입니다.`,
        table: {
          headers: ['구분', '담당자 / 부서', '일자', '비고'],
          rows: [
            [
              '작성',
              `${activeRevision.author} (${doc.department})`,
              activeRevision.date,
              activeRevision.version,
            ],
            [
              '검토',
              `${doc.division} 팀장`,
              activeRevision.date,
              '기술·규격 검토 완료',
            ],
            [
              '승인',
              `${doc.division} 본부장`,
              activeRevision.date,
              '최종 결재 완료',
            ],
            [
              '배포',
              'D-SEEKER 통합 문서함',
              activeRevision.date,
              `${permLabel} 공개`,
            ],
          ],
        },
      },
    });
  }

  if (enriched.length < 6) {
    enriched.push({
      section: {
        heading: `${enriched.length + 1}. 부록 · 보안 관리 및 참조 안내`,
        body: `본 문서(${doc.docCode})는 사내 지식 자산 보호 지침에 따라 관리됩니다. 무단 외부 반출을 금하며, 개정 필요 시 문서 상세 화면의 판 이력을 통해 최신 버전을 확인하시기 바랍니다.`,
      },
      accentQuote: `${doc.division} · ${doc.department} 공식 발행 문서 (${activeRevision.fileName})`,
    });
  }

  return enriched.map((entry, idx) => ({
    kind: 'sheet',
    pageNumber: idx + 1,
    label: entry.section.heading.replace(/^\d+\.\s*/, ''),
    isCoverPage: idx === 0,
    section: entry.section,
    accentQuote: entry.accentQuote,
    metrics: entry.metrics,
  }));
}

function highlightSearchText(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const parts = text.split(new RegExp(`(${escaped})`, 'gi'));
  return parts.map((part, i) =>
    part.toLowerCase() === q.toLowerCase() ? (
      <mark
        key={i}
        className="rounded-xs px-0.5 bg-amber-300/85 text-slate-900 font-semibold"
      >
        {part}
      </mark>
    ) : (
      part
    )
  );
}

interface RenderedDocumentPageProps {
  doc: ArchiveDocument;
  page: PreviewPageItem;
  totalPages: number;
  activeRevision: DocumentRevision;
  permConfig: PermissionConfig;
  searchQuery?: string;
  bookSide?: 'left' | 'right' | 'single';
  isEditMode: boolean;
  activeTool: EditToolType;
  activeColor: string;
  activeStamp: StampPreset;
  customStampUrl: string | null;
  annotations: PageAnnotation[];
  onAddAnnotation: (pageNum: number, ann: PageAnnotation) => void;
  onUpdateAnnotation: (
    pageNum: number,
    id: string,
    patch: Partial<PageAnnotation>
  ) => void;
  onDeleteAnnotation: (pageNum: number, id: string) => void;
}

export const RenderedDocumentPage: React.FC<RenderedDocumentPageProps> = ({
  doc,
  page,
  totalPages,
  activeRevision,
  permConfig,
  searchQuery = '',
  bookSide = 'single',
  isEditMode,
  activeTool,
  activeColor,
  activeStamp,
  customStampUrl,
  annotations,
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
}) => {
  const overlayRef = useRef<HTMLDivElement>(null);
  const [draftHighlight, setDraftHighlight] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);
  const [draftDraw, setDraftDraw] = useState<Array<{ x: number; y: number }>>(
    []
  );

  const getRelativePct = (clientX: number, clientY: number) => {
    const rect = overlayRef.current?.getBoundingClientRect();
    if (!rect || rect.width === 0 || rect.height === 0) {
      return { x: 50, y: 50 };
    }
    const x = Math.max(
      0,
      Math.min(100, ((clientX - rect.left) / rect.width) * 100)
    );
    const y = Math.max(
      0,
      Math.min(100, ((clientY - rect.top) / rect.height) * 100)
    );
    return { x, y };
  };

  const canAnnotateOnOverlay =
    isEditMode &&
    (activeTool === 'highlight' ||
      activeTool === 'text' ||
      activeTool === 'draw' ||
      activeTool === 'stamp');

  const handleOverlayPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canAnnotateOnOverlay) return;
    if ((e.target as HTMLElement).closest('[data-annotation-item]')) return;

    e.stopPropagation();
    const pt = getRelativePct(e.clientX, e.clientY);

    if (activeTool === 'text') {
      const id = `ann-txt-${Date.now()}`;
      onAddAnnotation(page.pageNumber, {
        id,
        kind: 'text',
        x: Math.min(pt.x, 76),
        y: Math.min(pt.y, 86),
        text: '메모를 입력하세요',
        color: activeColor,
      });
      return;
    }

    if (activeTool === 'stamp') {
      const id = `ann-stp-${Date.now()}`;
      onAddAnnotation(page.pageNumber, {
        id,
        kind: 'stamp',
        x: Math.max(10, Math.min(pt.x, 86)),
        y: Math.max(8, Math.min(pt.y, 88)),
        label: activeStamp,
        imageUrl: customStampUrl ?? undefined,
        color: activeColor,
      });
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    if (activeTool === 'highlight') {
      setDraftHighlight({
        startX: pt.x,
        startY: pt.y,
        curX: pt.x,
        curY: pt.y,
      });
    } else if (activeTool === 'draw') {
      setDraftDraw([pt]);
    }
  };

  const handleOverlayPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draftHighlight && draftDraw.length === 0) return;
    const pt = getRelativePct(e.clientX, e.clientY);
    if (draftHighlight) {
      setDraftHighlight((prev) =>
        prev ? { ...prev, curX: pt.x, curY: pt.y } : null
      );
    } else if (draftDraw.length > 0) {
      setDraftDraw((prev) => [...prev, pt]);
    }
  };

  const handleOverlayPointerUp = () => {
    if (draftHighlight) {
      const x = Math.min(draftHighlight.startX, draftHighlight.curX);
      const y = Math.min(draftHighlight.startY, draftHighlight.curY);
      const w = Math.max(8, Math.abs(draftHighlight.curX - draftHighlight.startX));
      const h = Math.max(
        2.8,
        Math.abs(draftHighlight.curY - draftHighlight.startY)
      );
      onAddAnnotation(page.pageNumber, {
        id: `ann-hl-${Date.now()}`,
        kind: 'highlight',
        x,
        y,
        w: Math.min(w, 100 - x),
        h: Math.min(h, 100 - y),
        color: activeColor,
      });
      setDraftHighlight(null);
    }

    if (draftDraw.length > 1) {
      onAddAnnotation(page.pageNumber, {
        id: `ann-drw-${Date.now()}`,
        kind: 'draw',
        points: draftDraw,
        color: activeColor,
        strokeWidth: 2.2,
      });
      setDraftDraw([]);
    } else if (draftDraw.length > 0) {
      setDraftDraw([]);
    }
  };

  const bookShadowClass =
    bookSide === 'left'
      ? 'rounded-l-md rounded-r-none'
      : bookSide === 'right'
        ? 'rounded-r-md rounded-l-none'
        : 'rounded-md';

  const spineLighting =
    bookSide === 'left'
      ? 'linear-gradient(90deg, rgba(15,23,42,0.03) 0%, rgba(15,23,42,0) 86%, rgba(15,23,42,0.16) 100%)'
      : bookSide === 'right'
        ? 'linear-gradient(90deg, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0.02) 14%, rgba(15,23,42,0) 100%)'
        : undefined;

  const formatSolid = getFormatAccentSolid(doc.fileFormat);

  return (
    <div
      className={`relative w-full bg-paper-soft text-paper-ink border border-slate-900/18 overflow-hidden select-text ${bookShadowClass}`}
      style={{
        boxShadow:
          bookSide === 'single'
            ? `0 22px 54px ${alpha(FOUNDATION_COLORS.black, 0.42)}, 3px 3px 0 rgba(255,255,255,0.65), 6px 6px 0 rgba(203,213,225,0.55)`
            : undefined,
      }}
    >
      {/* Top Format Accent Band */}
      <div
        className="h-1.5 w-full shrink-0"
        style={{ background: getFormatAccentGradient(doc.fileFormat) }}
      />

      {page.kind === 'slide' ? (
        /* ── PPTX WIDESCREEN 16:9 SLIDE PAGE ── */
        <div className="flex flex-col">
          <div className="relative aspect-[16/9] w-full bg-paper-bg border-b border-paper-border overflow-hidden">
            <SlideThumbnailSvg
              slide={page.slide}
              className="w-full h-full block"
            />
            {page.isIndexedSlide && (
              <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-slate-900/80 text-white text-[10px] font-semibold tracking-wide">
                색인 장표 · p.{page.slide.pageNumber}
              </span>
            )}
          </div>
          <div className="p-4 sm:p-5 bg-paper-soft space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold text-paper-ink-muted uppercase tracking-wider">
                  Slide {page.pageNumber} / {totalPages} · {page.slide.equipment}
                </div>
                <h3 className="text-[14.5px] font-bold text-paper-ink leading-snug">
                  {highlightSearchText(page.slide.title, searchQuery)}
                </h3>
              </div>
              <span className="text-[10.5px] font-medium text-paper-ink-muted tabular-nums shrink-0">
                {activeRevision.version}
              </span>
            </div>
            <p className="text-[11.5px] text-paper-ink-secondary leading-relaxed">
              {highlightSearchText(page.slide.subtitle, searchQuery)}
            </p>
            {page.slide.bullets.length > 0 && (
              <ul className="pt-1.5 border-t border-paper-border space-y-1">
                {page.slide.bullets.map((b, idx) => (
                  <li
                    key={idx}
                    className="text-[11px] text-paper-ink-secondary flex items-start gap-1.5 leading-relaxed"
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full mt-1.5 shrink-0"
                      style={{ backgroundColor: DOC_GRAPHIC_PALETTE.amber }}
                    />
                    <span>{highlightSearchText(b, searchQuery)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : (
        /* ── EDITORIAL PAPER DOCUMENT PAGE (PDF / HWP / DOCX / XLSX) ── */
        <div className="p-5 sm:p-7 min-h-[470px] sm:min-h-[540px] flex flex-col justify-between gap-5">
          <div className="space-y-5">
            {page.isCoverPage ? (
              <>
                {/* Formal Editorial Cover Header + Approval Box */}
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b-2 border-paper-ink/80">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="text-[10.5px] font-semibold tracking-wider text-paper-ink-muted uppercase">
                      {doc.division} · {doc.department} · {activeRevision.version}
                    </div>
                    <h3 className="text-[18px] sm:text-[20px] font-bold text-paper-ink leading-snug">
                      {highlightSearchText(doc.title, searchQuery)}
                    </h3>
                    <div className="text-[11.5px] text-paper-ink-secondary">
                      프로젝트: {highlightSearchText(doc.project, searchQuery)}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 border border-paper-border rounded-xs overflow-hidden text-center text-[10px] shrink-0 bg-paper-bg">
                    <div className="px-2 py-1 bg-paper-muted border-b border-r border-paper-border font-semibold text-paper-ink-secondary">
                      작성
                    </div>
                    <div className="px-2 py-1 bg-paper-muted border-b border-r border-paper-border font-semibold text-paper-ink-secondary">
                      검토
                    </div>
                    <div className="px-2 py-1 bg-paper-muted border-b border-paper-border font-semibold text-paper-ink-secondary">
                      승인
                    </div>
                    <div className="px-2 py-1.5 border-r border-paper-border text-paper-ink font-medium">
                      {activeRevision.author}
                    </div>
                    <div className="px-2 py-1.5 border-r border-paper-border text-paper-ink-muted">
                      팀장
                    </div>
                    <div
                      className="px-2 py-1.5 font-semibold"
                      style={{ color: DOC_GRAPHIC_PALETTE.emerald }}
                    >
                      완료
                    </div>
                  </div>
                </div>

                {/* Meta Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-paper-muted rounded-sm p-2.5 border border-paper-border">
                  <div>
                    <span className="text-paper-ink-muted block text-[9.5px]">
                      문서 번호
                    </span>
                    <span className="font-semibold text-paper-ink tabular-nums">
                      {doc.docCode}
                    </span>
                  </div>
                  <div>
                    <span className="text-paper-ink-muted block text-[9.5px]">
                      문서 유형
                    </span>
                    <span className="font-semibold text-paper-ink">
                      {doc.docType}
                    </span>
                  </div>
                  <div>
                    <span className="text-paper-ink-muted block text-[9.5px]">
                      등록일
                    </span>
                    <span className="font-semibold text-paper-ink tabular-nums">
                      {doc.date}
                    </span>
                    {activeRevision.date && activeRevision.date !== doc.date && (
                      <span className="block text-[9px] text-paper-ink-muted tabular-nums">
                        판 날짜 {activeRevision.date}
                      </span>
                    )}
                  </div>
                  <div>
                    <span className="text-paper-ink-muted block text-[9.5px]">
                      열람 등급
                    </span>
                    <span className="font-semibold text-paper-ink">
                      Lv.{doc.minPermission} ({permConfig.colorNameKo})
                    </span>
                  </div>
                </div>
              </>
            ) : (
              /* Running Editorial Page Header (Pages 2..N) */
              <div className="flex items-center justify-between gap-3 pb-2.5 border-b border-paper-border text-[10.5px] text-paper-ink-muted">
                <span className="font-semibold text-paper-ink truncate">
                  {doc.title}
                </span>
                <span className="shrink-0 tabular-nums">
                  {doc.docCode} · {activeRevision.version}
                </span>
              </div>
            )}

            {/* Main Page Body */}
            <div className="space-y-3">
              <h4 className="text-[14.5px] font-bold text-paper-ink flex items-center gap-2">
                <span
                  className="w-1.5 h-4 rounded-full inline-block shrink-0"
                  style={{ backgroundColor: formatSolid }}
                />
                <span>{highlightSearchText(page.section.heading, searchQuery)}</span>
              </h4>
              <p className="text-[12.5px] leading-relaxed text-paper-ink-secondary">
                {highlightSearchText(page.section.body, searchQuery)}
              </p>

              {/* Editorial Callout Quote (White Paper style) */}
              {page.accentQuote && (
                <div
                  className="rounded-sm border-l-3 bg-paper-muted/75 px-3.5 py-2.5 text-[11.5px] text-paper-ink font-medium leading-relaxed"
                  style={{ borderLeftColor: formatSolid }}
                >
                  {highlightSearchText(page.accentQuote, searchQuery)}
                </div>
              )}

              {/* Visual Bar Metrics Strip (Image 2 White Paper inspiration) */}
              {page.metrics && page.metrics.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  {page.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="rounded-sm bg-paper-bg border border-paper-border p-2.5 space-y-1.5"
                    >
                      <div className="flex items-baseline justify-between gap-1">
                        <span className="text-[10px] font-medium text-paper-ink-muted">
                          {m.label}
                        </span>
                        <span
                          className="text-[13px] font-bold tabular-nums"
                          style={{ color: formatSolid }}
                        >
                          {m.value}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-paper-muted overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${m.barPct}%`,
                            backgroundColor: formatSolid,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Structured Table */}
              {page.section.table && (
                <div className="overflow-x-auto rounded-sm border border-paper-border mt-2">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr
                        style={
                          doc.fileFormat === 'XLSX'
                            ? {
                                backgroundColor: DOC_GRAPHIC_PALETTE.emeraldSoft,
                                color: FOUNDATION_COLORS.emerald[700],
                              }
                            : undefined
                        }
                        className={
                          doc.fileFormat === 'XLSX'
                            ? ''
                            : 'bg-paper-muted text-paper-ink'
                        }
                      >
                        {page.section.table.headers.map((h) => (
                          <th
                            key={h}
                            className="px-2.5 py-1.5 font-semibold border-b border-r last:border-r-0 border-paper-border whitespace-nowrap"
                          >
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {page.section.table.rows.map((row, rIdx) => (
                        <tr
                          key={rIdx}
                          className="odd:bg-paper-bg even:bg-paper-soft"
                        >
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className="px-2.5 py-1.5 text-paper-ink-secondary border-b last:border-b-0 border-r last:border-r-0 border-paper-border tabular-nums"
                            >
                              {highlightSearchText(cell, searchQuery)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          {/* Running Footer */}
          <div className="pt-3 border-t border-paper-border flex items-center justify-between text-[10.5px] text-paper-ink-muted tabular-nums">
            <span className="truncate">
              {activeRevision.fileName} ({activeRevision.version})
            </span>
            <span className="shrink-0 font-semibold">
              {page.pageNumber} / {totalPages}
            </span>
          </div>
        </div>
      )}

      {/* Subtle Realistic Book-Gutter Lighting Overlay */}
      {spineLighting && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{ background: spineLighting }}
        />
      )}

      {/* Interactive Edit-Mode Annotation Layer */}
      <div
        ref={overlayRef}
        onPointerDown={handleOverlayPointerDown}
        onPointerMove={handleOverlayPointerMove}
        onPointerUp={handleOverlayPointerUp}
        className={`absolute inset-0 z-20 ${
          canAnnotateOnOverlay
            ? activeTool === 'text'
              ? 'cursor-text pointer-events-auto'
              : 'cursor-crosshair pointer-events-auto'
            : 'pointer-events-none'
        }`}
      >
        {/* Freehand SVG Drawings */}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {annotations
            .filter((a): a is DrawAnnotation => a.kind === 'draw')
            .map((a) => (
              <polyline
                key={a.id}
                fill="none"
                stroke={a.color}
                strokeWidth={a.strokeWidth * 0.28}
                strokeLinecap="round"
                strokeLinejoin="round"
                points={a.points.map((p) => `${p.x},${p.y}`).join(' ')}
              />
            ))}
          {draftDraw.length > 1 && (
            <polyline
              fill="none"
              stroke={activeColor}
              strokeWidth={0.65}
              strokeLinecap="round"
              strokeLinejoin="round"
              points={draftDraw.map((p) => `${p.x},${p.y}`).join(' ')}
            />
          )}
        </svg>

        {/* Highlight Rectangles */}
        {annotations
          .filter((a): a is HighlightAnnotation => a.kind === 'highlight')
          .map((a) => (
            <div
              key={a.id}
              data-annotation-item
              style={{
                left: `${a.x}%`,
                top: `${a.y}%`,
                width: `${a.w}%`,
                height: `${a.h}%`,
                backgroundColor: a.color,
              }}
              className="group absolute opacity-40 rounded-xs mix-blend-multiply pointer-events-auto"
            >
              {isEditMode && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteAnnotation(page.pageNumber, a.id);
                  }}
                  aria-label="형광펜 삭제"
                  className="opacity-0 group-hover:opacity-100 absolute -top-2.5 -right-2.5 w-4 h-4 rounded-full bg-slate-900 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          ))}

        {/* Active Draft Highlight */}
        {draftHighlight && (
          <div
            style={{
              left: `${Math.min(draftHighlight.startX, draftHighlight.curX)}%`,
              top: `${Math.min(draftHighlight.startY, draftHighlight.curY)}%`,
              width: `${Math.abs(draftHighlight.curX - draftHighlight.startX)}%`,
              height: `${Math.max(
                2.5,
                Math.abs(draftHighlight.curY - draftHighlight.startY)
              )}%`,
              backgroundColor: activeColor,
            }}
            className="absolute opacity-35 rounded-xs border border-dashed border-slate-700 pointer-events-none"
          />
        )}

        {/* Inline Editable Text Notes */}
        {annotations
          .filter((a): a is TextAnnotation => a.kind === 'text')
          .map((a) => (
            <div
              key={a.id}
              data-annotation-item
              style={{
                left: `${a.x}%`,
                top: `${a.y}%`,
                borderColor: a.color,
              }}
              className="group absolute z-30 min-w-[118px] max-w-[210px] rounded-md bg-amber-50/95 border-2 shadow-md px-2 py-1 pointer-events-auto"
            >
              {isEditMode ? (
                <div className="flex items-start gap-1">
                  <textarea
                    rows={2}
                    value={a.text}
                    onChange={(e) =>
                      onUpdateAnnotation(page.pageNumber, a.id, {
                        text: e.target.value,
                      })
                    }
                    className="w-full bg-transparent text-[11px] font-medium text-slate-900 leading-snug focus:outline-none resize-none"
                  />
                  <button
                    type="button"
                    onClick={() => onDeleteAnnotation(page.pageNumber, a.id)}
                    aria-label="텍스트 주석 삭제"
                    className="w-4 h-4 rounded-full hover:bg-slate-200 flex items-center justify-center text-slate-600 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <p className="text-[11px] font-medium text-slate-900 leading-snug whitespace-pre-wrap">
                  {a.text}
                </p>
              )}
            </div>
          ))}

        {/* Stamps & Image Stickers */}
        {annotations
          .filter((a): a is StampAnnotation => a.kind === 'stamp')
          .map((a) => (
            <div
              key={a.id}
              data-annotation-item
              style={{
                left: `${a.x}%`,
                top: `${a.y}%`,
                transform: 'translate(-50%, -50%) rotate(-6deg)',
              }}
              className="group absolute z-30 pointer-events-auto"
            >
              {a.imageUrl ? (
                <img
                  src={a.imageUrl}
                  alt={a.label}
                  className="max-w-[110px] max-h-[80px] rounded-sm shadow-md border border-slate-900/20 object-contain bg-white/85 p-0.5"
                />
              ) : (
                <span
                  style={{
                    borderColor: a.color,
                    color: a.color,
                  }}
                  className="inline-block px-2.5 py-1 rounded-xs border-2 bg-white/85 text-[11.5px] font-extrabold tracking-widest uppercase shadow-xs whitespace-nowrap"
                >
                  {a.label}
                </span>
              )}
              {isEditMode && (
                <button
                  type="button"
                  onClick={() => onDeleteAnnotation(page.pageNumber, a.id)}
                  aria-label="도장 삭제"
                  className="opacity-0 group-hover:opacity-100 absolute -top-2 -right-2 w-4 h-4 rounded-full bg-slate-900 text-white flex items-center justify-center cursor-pointer"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              )}
            </div>
          ))}
      </div>
    </div>
  );
};

interface MiniPageThumbProps {
  doc: ArchiveDocument;
  page: PreviewPageItem;
  isCurrent: boolean;
  annotationCount: number;
  variant: 'filmstrip' | 'grid';
  onClick: () => void;
  buttonRef?: (el: HTMLButtonElement | null) => void;
}

export const MiniPageThumb: React.FC<MiniPageThumbProps> = ({
  doc,
  page,
  isCurrent,
  annotationCount,
  variant,
  onClick,
  buttonRef,
}) => {
  const stripColor = getFormatAccentSolid(doc.fileFormat);

  if (page.kind === 'slide') {
    return (
      <button
        ref={buttonRef}
        type="button"
        onClick={onClick}
        title={`${page.pageNumber}장 · ${page.label}`}
        className={`group relative overflow-hidden shrink-0 transition-all cursor-pointer bg-paper-bg text-left ${
          variant === 'grid'
            ? 'w-full rounded-lg flex flex-col border'
            : 'w-[100px] sm:w-[116px] aspect-[16/9] rounded-md'
        } ${
          isCurrent
            ? 'ring-2 ring-ds-accent shadow-lg border-transparent scale-[1.02]'
            : 'border-ds-ink/18 opacity-85 hover:opacity-100 hover:border-ds-ink/45'
        }`}
      >
        <div
          className={
            variant === 'grid'
              ? 'aspect-[16/9] w-full overflow-hidden'
              : 'w-full h-full'
          }
        >
          <SlideThumbnailSvg
            slide={page.slide}
            className="w-full h-full block pointer-events-none"
          />
        </div>

        {variant === 'grid' ? (
          <div className="px-2.5 py-2 bg-paper-soft border-t border-paper-border flex items-center justify-between gap-2 text-paper-ink">
            <span className="text-[11px] font-semibold truncate">
              {page.label}
            </span>
            <span className="text-[10px] font-bold text-paper-ink-muted tabular-nums shrink-0">
              {page.pageNumber}장
            </span>
          </div>
        ) : (
          <span
            className={`absolute bottom-1 left-1 px-1.5 py-0.5 rounded text-[9.5px] font-bold tabular-nums leading-none ${
              isCurrent ? 'ds-btn-accent' : 'bg-slate-900/80 text-white'
            }`}
          >
            {page.pageNumber}
          </span>
        )}

        {annotationCount > 0 && (
          <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[9px] font-bold leading-none tabular-nums shadow-xs">
            +{annotationCount}
          </span>
        )}
      </button>
    );
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      title={`${page.pageNumber}쪽 · ${page.label}`}
      className={`group relative overflow-hidden shrink-0 transition-all cursor-pointer bg-paper-soft text-paper-ink flex flex-col text-left ${
        variant === 'grid'
          ? 'w-full aspect-[3/4] rounded-md border shadow-md'
          : 'w-[62px] sm:w-[70px] h-[74px] sm:h-[82px] rounded-sm border'
      } ${
        isCurrent
          ? 'ring-2 ring-ds-accent shadow-lg border-transparent scale-[1.03]'
          : 'border-ds-ink/20 opacity-85 hover:opacity-100 hover:border-ds-ink/45'
      }`}
    >
      <span
        className={`${variant === 'grid' ? 'h-1.5' : 'h-1'} w-full shrink-0`}
        style={{ backgroundColor: stripColor }}
      />
      <div
        className={`flex-1 flex flex-col overflow-hidden ${
          variant === 'grid' ? 'p-3 gap-2' : 'p-1.5 gap-1'
        }`}
      >
        <span
          className={`font-bold text-paper-ink leading-tight ${
            variant === 'grid'
              ? 'text-[11px] line-clamp-2'
              : 'text-[7.5px] line-clamp-2'
          }`}
        >
          {page.label}
        </span>

        {variant === 'grid' && (
          <p className="text-[9.5px] text-paper-ink-secondary line-clamp-3 leading-snug">
            {page.section.body}
          </p>
        )}

        {page.isCoverPage && (
          <div className="flex gap-1 mt-0.5">
            <span
              className={`flex-1 ${
                variant === 'grid' ? 'h-3' : 'h-2'
              } rounded-[1px] bg-paper-muted border border-paper-border`}
            />
            <span
              className={`${
                variant === 'grid' ? 'w-8 h-3' : 'w-4 h-2'
              } rounded-[1px] bg-paper-muted border border-paper-border`}
            />
          </div>
        )}

        {page.section.table ? (
          <div className="mt-auto grid grid-cols-3 gap-1 pt-1">
            {Array.from({ length: variant === 'grid' ? 9 : 6 }).map((_, i) => (
              <span
                key={i}
                className={`${
                  variant === 'grid' ? 'h-2' : 'h-1.5'
                } rounded-[1px] ${i < 3 ? 'bg-paper-border' : 'bg-paper-muted'}`}
              />
            ))}
          </div>
        ) : (
          <div className="mt-auto space-y-1 pt-1">
            <span className="block h-1 w-full rounded-full bg-paper-border" />
            <span className="block h-1 w-5/6 rounded-full bg-paper-border" />
            <span className="block h-1 w-3/5 rounded-full bg-paper-muted" />
          </div>
        )}
      </div>

      <span
        className={`absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded font-bold tabular-nums leading-none ${
          variant === 'grid' ? 'text-[10px]' : 'text-[9px]'
        } ${isCurrent ? 'ds-btn-accent' : 'bg-slate-900/75 text-white'}`}
      >
        {page.pageNumber}
      </span>

      {annotationCount > 0 && (
        <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded-full bg-amber-500 text-white text-[9px] font-bold leading-none tabular-nums shadow-xs">
          +{annotationCount}
        </span>
      )}
    </button>
  );
};
