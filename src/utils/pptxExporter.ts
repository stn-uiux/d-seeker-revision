import PptxGenJS from 'pptxgenjs';
import { SlideItem } from '../data/slides';

export type ProposalThemeId =
  | 'proposal_soft_blue'
  | 'clean_white'
  | 'modern_navy'
  | 'minimal_gray'
  | 'dark_tech';

interface ThemePalette {
  coverBg: string;
  coverText: string;
  coverSub: string;
  coverCardBg: string;
  coverCardBorder: string;
  slideBg: string;
  slideDarkText: string;
  slideMutedText: string;
  accent: string;
  cardBg: string;
  cardBorder: string;
  isDarkTheme: boolean;
}

const THEME_PALETTES: Record<ProposalThemeId, ThemePalette> = {
  proposal_soft_blue: {
    coverBg: '1E3A5F',
    coverText: 'FFFFFF',
    coverSub: 'CBD5E1',
    coverCardBg: '284B76',
    coverCardBorder: '476D99',
    slideBg: 'FFFFFF',
    slideDarkText: '0F172A',
    slideMutedText: '475569',
    accent: '334E68',
    cardBg: 'F8FAFC',
    cardBorder: 'E2E8F0',
    isDarkTheme: false,
  },
  clean_white: {
    coverBg: 'F8FAFC',
    coverText: '0F172A',
    coverSub: '475569',
    coverCardBg: 'FFFFFF',
    coverCardBorder: 'CBD5E1',
    slideBg: 'FFFFFF',
    slideDarkText: '0F172A',
    slideMutedText: '475569',
    accent: '1D4ED8',
    cardBg: 'F8FAFC',
    cardBorder: 'E2E8F0',
    isDarkTheme: false,
  },
  modern_navy: {
    coverBg: '0F172A',
    coverText: 'FFFFFF',
    coverSub: 'CBD5E1',
    coverCardBg: '1E293B',
    coverCardBorder: '334155',
    slideBg: 'FFFFFF',
    slideDarkText: '0F172A',
    slideMutedText: '475569',
    accent: '1E3A8A',
    cardBg: 'F8FAFC',
    cardBorder: 'CBD5E1',
    isDarkTheme: false,
  },
  minimal_gray: {
    coverBg: '1F2937',
    coverText: 'F9FAFB',
    coverSub: 'D1D5DB',
    coverCardBg: '374151',
    coverCardBorder: '4B5563',
    slideBg: 'FFFFFF',
    slideDarkText: '111827',
    slideMutedText: '4B5563',
    accent: '4B5563',
    cardBg: 'F9FAFB',
    cardBorder: 'E5E7EB',
    isDarkTheme: false,
  },
  dark_tech: {
    coverBg: '090E1A',
    coverText: 'F8FAFC',
    coverSub: '94A3B8',
    coverCardBg: '111A2E',
    coverCardBorder: '243452',
    slideBg: '0F172A',
    slideDarkText: 'F8FAFC',
    slideMutedText: 'CBD5E1',
    accent: '38BDF8',
    cardBg: '1E293B',
    cardBorder: '334155',
    isDarkTheme: true,
  },
};

export interface ExportPptxOptions {
  deckTitle?: string;
  clientName?: string;
  includeCover?: boolean;
  includeSectionDividers?: boolean;
  themeId?: ProposalThemeId;
  fileName?: string;
}

const DIVIDER_CHAPTERS = [
  { roman: 'Ⅰ', title: '제안 개요 및 사업 이해', sub: '사업 배경 · 추진 목표 · 제안 범위' },
  { roman: 'Ⅱ', title: '목표 시스템 및 아키텍처 구성', sub: '전송망 구성도 · 장비 규격 · 연동 방안' },
  { roman: 'Ⅲ', title: '구축 수행 및 운영·유지보수 방안', sub: '무중단 전환 · 관제 · 보안 · WBS 일정' },
  { roman: 'Ⅳ', title: '기대효과 및 회사 수행 역량', sub: '추진 조직 · 유사 실적 · 검증 항목' },
];

/**
 * Generates and downloads a real widescreen 16:9 PowerPoint (.pptx) file
 * built from the user's selected slides using PptxGenJS.
 */
export async function exportSlidesToPptx(
  slides: SlideItem[],
  options: ExportPptxOptions = {}
): Promise<void> {
  if (slides.length === 0) return;

  const pptx = new PptxGenJS();
  pptx.layout = 'LAYOUT_16x9';
  pptx.author = 'D-Seeker';
  pptx.company = 'D-Seeker 통합 업무 지원 플랫폼';
  pptx.title = options.deckTitle || `D-Seeker 선택 장표 모음 (${slides.length}장)`;

  const palette =
    THEME_PALETTES[options.themeId ?? 'modern_navy'] ??
    THEME_PALETTES.modern_navy;

  const deckTitle =
    options.deckTitle?.trim() || 'D-Seeker 제안 장표 패키지';
  const clientName = options.clientName?.trim() || '통합 업무 지원 플랫폼';
  const today = new Date();
  const dateLabel = `${today.getFullYear()}.${String(
    today.getMonth() + 1
  ).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;

  // Optional clean executive cover slide when exporting multiple slides
  if (options.includeCover ?? slides.length > 1) {
    const cover = pptx.addSlide();
    cover.background = { color: palette.coverBg };

    cover.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.33,
      h: 0.14,
      fill: { color: palette.accent },
    });

    cover.addText('D-SEEKER AUTO-GENERATED PROPOSAL DECK', {
      x: 0.9,
      y: 1.55,
      w: 11.5,
      h: 0.4,
      fontSize: 11,
      bold: true,
      color: palette.coverSub,
      charSpacing: 3,
    });

    cover.addText(deckTitle, {
      x: 0.9,
      y: 2.15,
      w: 11.5,
      h: 1.4,
      fontSize: 34,
      bold: true,
      color: palette.coverText,
      valign: 'top',
    });

    cover.addText(`${clientName}  |  총 ${slides.length}장 구성  |  ${dateLabel}`, {
      x: 0.9,
      y: 3.9,
      w: 11.5,
      h: 0.45,
      fontSize: 14,
      color: palette.coverSub,
    });

    const tocPreview = slides
      .slice(0, 6)
      .map((s, idx) => `${String(idx + 1).padStart(2, '0')}.  ${s.title}`)
      .join('\n');

    cover.addShape(pptx.ShapeType.roundRect, {
      x: 0.9,
      y: 4.65,
      w: 11.5,
      h: 2.05,
      fill: { color: palette.coverCardBg },
      line: { color: palette.coverCardBorder, pt: 1 },
    });

    cover.addText(
      slides.length > 6
        ? `${tocPreview}\n... 외 ${slides.length - 6}장`
        : tocPreview,
      {
        x: 1.2,
        y: 4.82,
        w: 10.9,
        h: 1.75,
        fontSize: 11,
        color: palette.coverText,
        valign: 'top',
      }
    );
  }

  const dividerStep =
    options.includeSectionDividers && slides.length >= 4
      ? Math.max(1, Math.ceil(slides.length / 4))
      : 0;

  // Generate each selected slide
  slides.forEach((item, index) => {
    if (dividerStep > 0 && index % dividerStep === 0) {
      const chIdx = Math.min(
        DIVIDER_CHAPTERS.length - 1,
        Math.floor(index / dividerStep)
      );
      const ch = DIVIDER_CHAPTERS[chIdx];
      const divSlide = pptx.addSlide();
      divSlide.background = { color: palette.coverBg };
      divSlide.addShape(pptx.ShapeType.rect, {
        x: 0,
        y: 0,
        w: 0.24,
        h: 7.5,
        fill: { color: palette.accent },
      });
      divSlide.addText(`SECTION ${ch.roman}`, {
        x: 1.1,
        y: 2.35,
        w: 10,
        h: 0.45,
        fontSize: 13,
        bold: true,
        color: palette.coverSub,
        charSpacing: 4,
      });
      divSlide.addText(`${ch.roman}. ${ch.title}`, {
        x: 1.1,
        y: 2.95,
        w: 10.8,
        h: 0.9,
        fontSize: 32,
        bold: true,
        color: palette.coverText,
      });
      divSlide.addText(ch.sub, {
        x: 1.1,
        y: 3.95,
        w: 10.5,
        h: 0.45,
        fontSize: 14,
        color: palette.coverSub,
      });
    }

    const slide = pptx.addSlide();
    const accent = options.themeId
      ? palette.accent
      : item.accentHex.replace('#', '');
    const isDark = palette.isDarkTheme || item.visualTemplate === 'dark_cover';

    slide.background = { color: isDark ? '111827' : palette.slideBg };

    // Top accent bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0,
      y: 0,
      w: 13.33,
      h: 0.1,
      fill: { color: accent },
    });

    // Left vertical title accent bar
    slide.addShape(pptx.ShapeType.rect, {
      x: 0.65,
      y: 0.45,
      w: 0.09,
      h: 0.68,
      fill: { color: accent },
    });

    // Slide title
    slide.addText(item.title, {
      x: 0.88,
      y: 0.42,
      w: 9.6,
      h: 0.45,
      fontSize: 22,
      bold: true,
      color: isDark ? 'FFFFFF' : '0F172A',
    });

    // Subtitle
    slide.addText(item.subtitle, {
      x: 0.88,
      y: 0.88,
      w: 9.8,
      h: 0.34,
      fontSize: 11.5,
      color: isDark ? 'CBD5E1' : '475569',
    });

    // Top-right metadata pill
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 10.75,
      y: 0.48,
      w: 1.95,
      h: 0.42,
      fill: { color: isDark ? '1F2937' : 'F1F5F9' },
      line: { color: isDark ? '374151' : 'CBD5E1', pt: 0.8 },
    });
    slide.addText(`${item.client} · ${item.year}`, {
      x: 10.75,
      y: 0.5,
      w: 1.95,
      h: 0.38,
      fontSize: 9.5,
      bold: true,
      color: isDark ? 'F8FAFC' : '334155',
      align: 'center',
      valign: 'middle',
    });

    // Divider line
    slide.addShape(pptx.ShapeType.line, {
      x: 0.65,
      y: 1.32,
      w: 12.05,
      h: 0,
      line: { color: isDark ? '334155' : 'E2E8F0', pt: 1 },
    });

    // Left Zone: Key Points Card
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 0.65,
      y: 1.6,
      w: 6.3,
      h: 4.85,
      fill: { color: isDark ? '1E293B' : 'F8FAFC' },
      line: { color: isDark ? '334155' : 'E2E8F0', pt: 1 },
    });

    slide.addText('핵심 추진 내용 및 기대 효과', {
      x: 0.95,
      y: 1.82,
      w: 5.7,
      h: 0.38,
      fontSize: 13.5,
      bold: true,
      color: isDark ? 'FFFFFF' : accent,
    });

    slide.addText(
      item.bullets.map((b) => ({
        text: b,
        options: { bullet: true, breakLine: true, paraSpaceAfter: 12 },
      })),
      {
        x: 0.95,
        y: 2.35,
        w: 5.65,
        h: 3.7,
        fontSize: 13,
        color: isDark ? 'E2E8F0' : '1E293B',
        valign: 'top',
      }
    );

    // Right Zone: Structured Reference Spec Table
    slide.addShape(pptx.ShapeType.roundRect, {
      x: 7.25,
      y: 1.6,
      w: 5.45,
      h: 4.85,
      fill: { color: isDark ? '0F172A' : 'FFFFFF' },
      line: { color: accent, pt: 1.2 },
    });

    slide.addText('장표 메타데이터 · 적용 영역', {
      x: 7.52,
      y: 1.82,
      w: 4.9,
      h: 0.36,
      fontSize: 12.5,
      bold: true,
      color: isDark ? 'FFFFFF' : '0F172A',
    });

    const tableRows: PptxGenJS.TableRow[] = [
      [
        { text: '항목', options: { bold: true, fill: { color: accent }, color: 'FFFFFF' } },
        { text: '세부 내용', options: { bold: true, fill: { color: accent }, color: 'FFFFFF' } },
      ],
      [
        { text: '발주처 / 기준연도', options: { bold: true } },
        { text: `${item.client} (${item.year})` },
      ],
      [
        { text: '장표 유형', options: { bold: true } },
        { text: item.slideType },
      ],
      [
        { text: '장비 · 기술 영역', options: { bold: true } },
        { text: item.equipment },
      ],
      [
        { text: '핵심 키워드', options: { bold: true } },
        { text: item.keywords.slice(0, 5).join(', ') },
      ],
      [
        { text: '원본 출처', options: { bold: true } },
        { text: `${item.fileName} (p.${item.pageNumber})` },
      ],
    ];

    slide.addTable(tableRows, {
      x: 7.5,
      y: 2.32,
      w: 4.95,
      colW: [1.75, 3.2],
      fontSize: 10.5,
      color: isDark ? 'E2E8F0' : '1E293B',
      fill: { color: isDark ? '1E293B' : 'F8FAFC' },
      border: { type: 'solid', pt: 0.5, color: isDark ? '334155' : 'CBD5E1' },
      valign: 'middle',
      rowH: 0.62,
    });

    // Footer
    slide.addText(
      `출처: ${item.fileName} · p.${item.pageNumber}  |  D-Seeker 문서 자동 생성`,
      {
        x: 0.65,
        y: 6.9,
        w: 9.8,
        h: 0.32,
        fontSize: 9,
        color: isDark ? '94A3B8' : '64748B',
      }
    );

    slide.addText(`${index + 1} / ${slides.length}`, {
      x: 11.4,
      y: 6.9,
      w: 1.3,
      h: 0.32,
      fontSize: 9.5,
      bold: true,
      color: isDark ? 'CBD5E1' : '475569',
      align: 'right',
    });
  });

  const safeName = (
    options.fileName ||
    `D-Seeker_${deckTitle.replace(/[^a-zA-Z0-9가-힣_-]/g, '_').slice(0, 32)}_${slides.length}장.pptx`
  );
  await pptx.writeFile({ fileName: safeName });
}
