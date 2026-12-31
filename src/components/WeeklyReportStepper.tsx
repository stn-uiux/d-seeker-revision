import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  LayoutTemplate,
  Paperclip,
  PenLine,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  AUTHORIZED_PROJECTS,
  formatIsoRangeToDotPeriod,
  getWeeklyBusinessRangeIso,
  getWeeklyTemplateById,
  ReportAttachedFile,
  SAMPLE_WEEKLY_REFERENCE_FILES,
  WEEKLY_REPORT_TEMPLATES,
  WeeklyReportTemplate,
  WeeklyReportTemplateId,
} from '../data/reports';

export type WeeklyStepId = 1 | 2 | 3 | 4 | 5;

export interface WeeklyStepperDraftSlice {
  title: string;
  project: string;
  templateId: WeeklyReportTemplateId | null;
  period: string;
  periodStart: string;
  periodEnd: string;
  attachedFiles: ReportAttachedFile[];
  author: string;
  department: string;
  summary: string;
  achievements: string[];
  nextPlans: string[];
  issues: string;
}

interface WeeklyReportStepperProps {
  step: WeeklyStepId;
  onStepChange: (step: WeeklyStepId) => void;
  draft: WeeklyStepperDraftSlice;
  onUpdateDraft: (
    updater: (prev: WeeklyStepperDraftSlice) => WeeklyStepperDraftSlice
  ) => void;
  onGenerateDraft: (useFiles: boolean) => void;
  onResetSetup: () => void;
  onUpdateListField: (
    field: 'achievements' | 'nextPlans',
    index: number,
    value: string
  ) => void;
  onAddListRow: (field: 'achievements' | 'nextPlans') => void;
  onRemoveListRow: (field: 'achievements' | 'nextPlans', index: number) => void;
}

const FLOW_STEPS: Array<{
  id: WeeklyStepId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 1, label: '사업', Icon: Building2 },
  { id: 2, label: '양식', Icon: LayoutTemplate },
  { id: 3, label: '기간', Icon: Calendar },
  { id: 4, label: '자료', Icon: Paperclip },
  { id: 5, label: '편집', Icon: PenLine },
];

type WeeklyPeriodMode = 'this-week' | 'last-week' | 'custom';

function getInclusiveDayCount(startIso: string, endIso: string): number | null {
  if (!startIso || !endIso || endIso < startIso) return null;
  const [sy, sm, sd] = startIso.split('-').map(Number);
  const [ey, em, ed] = endIso.split('-').map(Number);
  if (!sy || !sm || !sd || !ey || !em || !ed) return null;
  const startUtc = Date.UTC(sy, sm - 1, sd);
  const endUtc = Date.UTC(ey, em - 1, ed);
  return Math.floor((endUtc - startUtc) / (1000 * 60 * 60 * 24)) + 1;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function inferFileKind(name: string): 'hwp' | 'excel' | 'doc' {
  const lower = name.toLowerCase();
  if (lower.endsWith('.hwp') || lower.endsWith('.hwpx')) return 'hwp';
  if (
    lower.endsWith('.xlsx') ||
    lower.endsWith('.xls') ||
    lower.endsWith('.csv')
  ) {
    return 'excel';
  }
  return 'doc';
}

/** Crisp miniature HWP paper preview for Step 2 (official paper design tokens) */
const TemplateMiniThumbnail: React.FC<{ template: WeeklyReportTemplate }> = ({
  template,
}) => {
  if (template.layoutStyle === 'fa-table') {
    return (
      <div className="w-full h-[104px] rounded-xl bg-paper-soft border border-paper-border p-3 flex flex-col justify-between shadow-xs overflow-hidden text-paper-ink">
        <div className="text-center text-[8.5px] font-bold tracking-tight border-b border-paper-border pb-1">
          주간 업무 보고서(차)
        </div>
        <div className="grid grid-cols-4 gap-px bg-paper-border border border-paper-border flex-1 my-1.5">
          <div className="bg-paper-border/35" />
          <div className="bg-paper-border/35 col-span-2" />
          <div className="bg-paper-border/35" />
          <div className="bg-paper-soft" />
          <div className="bg-paper-soft col-span-2" />
          <div className="bg-paper-soft" />
          <div className="bg-paper-soft" />
          <div className="bg-paper-soft col-span-2" />
          <div className="bg-paper-soft" />
        </div>
        <div className="h-1.5 w-14 mx-auto rounded-full bg-paper-border" />
      </div>
    );
  }

  if (template.layoutStyle === 'hs-cover') {
    return (
      <div className="w-full h-[104px] rounded-xl bg-paper-soft border border-paper-border p-3 flex flex-col justify-between shadow-xs overflow-hidden text-paper-ink">
        <div className="flex flex-col items-center gap-0.5">
          <div className="text-[7.5px] font-bold text-center leading-tight line-clamp-1">
            K-water 초고속정보통신망
          </div>
          <div className="text-[6.5px] font-semibold text-paper-ink-muted">
            주간보고(차)
          </div>
        </div>
        <div className="border border-paper-ink-muted/60 rounded-[2px] p-1.5 flex flex-col gap-1 my-1">
          <div className="h-1.5 bg-paper-border w-full" />
          <div className="h-1.5 bg-paper-border/50 w-3/4" />
        </div>
        <div className="grid grid-cols-5 gap-px bg-paper-border border border-paper-border h-5">
          <div className="bg-paper-border/35" />
          <div className="bg-paper-border/35" />
          <div className="bg-paper-border/35" />
          <div className="bg-paper-border/35" />
          <div className="bg-paper-border/35" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-[104px] rounded-xl bg-paper-soft border border-paper-border p-3 flex flex-col justify-between shadow-xs overflow-hidden text-paper-ink">
      <div className="flex items-center justify-between border-b-2 border-paper-ink pb-1">
        <div className="text-[8px] font-bold text-paper-ink truncate">
          국가정보통신망 백본
        </div>
        <span className="text-[6.5px] font-bold text-paper-ink-muted">KT PM</span>
      </div>
      <div className="flex flex-col gap-1.5 my-1.5">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-[2px] bg-paper-ink/80 shrink-0" />
          <div className="h-1.5 flex-1 rounded-full bg-paper-border" />
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-[2px] bg-paper-ink-muted/70 shrink-0" />
          <div className="h-1.5 w-4/5 rounded-full bg-paper-border" />
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-[2px] bg-paper-border shrink-0" />
          <div className="h-1.5 w-3/5 rounded-full bg-paper-border" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-1">
        <div className="h-2.5 rounded-[2px] bg-paper-border/35 border border-paper-border" />
        <div className="h-2.5 rounded-[2px] bg-paper-border/35 border border-paper-border" />
        <div className="h-2.5 rounded-[2px] bg-paper-border/35 border border-paper-border" />
      </div>
    </div>
  );
};

export const WeeklyReportStepper: React.FC<WeeklyReportStepperProps> = ({
  step,
  onStepChange,
  draft,
  onUpdateDraft,
  onGenerateDraft,
  onResetSetup,
  onUpdateListField,
  onAddListRow,
  onRemoveListRow,
}) => {
  const [projectSearch, setProjectSearch] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const autoAdvanceTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimerRef.current !== null) {
        window.clearTimeout(autoAdvanceTimerRef.current);
      }
    };
  }, []);

  const scheduleAutoAdvance = (nextStep: WeeklyStepId) => {
    if (autoAdvanceTimerRef.current !== null) {
      window.clearTimeout(autoAdvanceTimerRef.current);
    }
    autoAdvanceTimerRef.current = window.setTimeout(() => {
      onStepChange(nextStep);
      autoAdvanceTimerRef.current = null;
    }, 220);
  };

  const currentWeekRange = useMemo(() => getWeeklyBusinessRangeIso(0), []);
  const lastWeekRange = useMemo(() => getWeeklyBusinessRangeIso(-1), []);

  const [periodMode, setPeriodMode] = useState<WeeklyPeriodMode>(() => {
    if (
      draft.periodStart === lastWeekRange.start &&
      draft.periodEnd === lastWeekRange.end
    ) {
      return 'last-week';
    }
    if (
      !draft.periodStart &&
      !draft.periodEnd
    ) {
      return 'this-week';
    }
    if (
      draft.periodStart === currentWeekRange.start &&
      draft.periodEnd === currentWeekRange.end
    ) {
      return 'this-week';
    }
    return 'custom';
  });

  // Sync mode when draft is reset externally (e.g. "처음부터 다시")
  useEffect(() => {
    if (
      draft.periodStart === currentWeekRange.start &&
      draft.periodEnd === currentWeekRange.end &&
      periodMode !== 'custom'
    ) {
      setPeriodMode('this-week');
    } else if (
      draft.periodStart === lastWeekRange.start &&
      draft.periodEnd === lastWeekRange.end &&
      periodMode !== 'custom'
    ) {
      setPeriodMode('last-week');
    }
  }, [
    draft.periodStart,
    draft.periodEnd,
    currentWeekRange.start,
    currentWeekRange.end,
    lastWeekRange.start,
    lastWeekRange.end,
    periodMode,
  ]);

  const isPeriodMissing = !draft.periodStart || !draft.periodEnd;
  const isPeriodInverted =
    Boolean(draft.periodStart && draft.periodEnd) &&
    draft.periodEnd < draft.periodStart;
  const isPeriodValid = !isPeriodMissing && !isPeriodInverted;
  const selectedDayCount = getInclusiveDayCount(
    draft.periodStart,
    draft.periodEnd
  );

  const selectedTemplate = draft.templateId
    ? getWeeklyTemplateById(draft.templateId)
    : null;

  const isStepDone = (id: WeeklyStepId): boolean => {
    if (id === 1) return Boolean(draft.project.trim());
    if (id === 2) return Boolean(draft.templateId);
    if (id === 3) return isPeriodValid && Boolean(draft.period.trim());
    if (id === 4) return step === 5 || draft.attachedFiles.length > 0;
    return Boolean(
      draft.summary.trim() || draft.achievements.some((a) => a.trim())
    );
  };

  const filteredProjects = useMemo(() => {
    const q = projectSearch.trim().toLowerCase();
    if (!q) return AUTHORIZED_PROJECTS;
    return AUTHORIZED_PROJECTS.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.code.toLowerCase().includes(q) ||
        p.department.toLowerCase().includes(q) ||
        p.client.toLowerCase().includes(q)
    );
  }, [projectSearch]);

  // Step 1 selection -> auto-advances to Step 2
  const handleSelectProject = (
    projectName: string,
    dept?: string,
    recommendedTemplate?: WeeklyReportTemplateId
  ) => {
    onUpdateDraft((prev) => ({
      ...prev,
      project: projectName,
      department: dept || prev.department,
      title:
        !prev.title ||
        prev.title === '신규 업무 주간보고' ||
        prev.title.endsWith('주간보고')
          ? `${projectName} 주간보고`
          : prev.title,
      templateId: prev.templateId ?? recommendedTemplate ?? null,
    }));
    scheduleAutoAdvance(2);
  };

  // Step 2 selection -> auto-advances to Step 3
  const handleSelectTemplate = (templateId: WeeklyReportTemplateId) => {
    onUpdateDraft((prev) => ({
      ...prev,
      templateId,
    }));
    scheduleAutoAdvance(3);
  };

  // Sync period into draft (and update parenthesized period in title if already present)
  const applyPeriodUpdate = (nextStart: string, nextEnd: string) => {
    const valid = Boolean(nextStart && nextEnd && nextEnd >= nextStart);
    const formatted = valid
      ? formatIsoRangeToDotPeriod(nextStart, nextEnd)
      : '';

    onUpdateDraft((prev) => {
      let nextTitle = prev.title;
      if (
        formatted &&
        prev.period.trim() &&
        prev.title.includes(`(${prev.period.trim()})`)
      ) {
        nextTitle = prev.title.replace(
          `(${prev.period.trim()})`,
          `(${formatted})`
        );
      }
      return {
        ...prev,
        periodStart: nextStart,
        periodEnd: nextEnd,
        period: formatted,
        title: nextTitle,
      };
    });
  };

  // Step 3 segmented selector: 이번 주 / 지난주 / 직접 지정
  const handleSelectPeriodMode = (mode: WeeklyPeriodMode) => {
    setPeriodMode(mode);
    if (mode === 'this-week') {
      applyPeriodUpdate(currentWeekRange.start, currentWeekRange.end);
    } else if (mode === 'last-week') {
      applyPeriodUpdate(lastWeekRange.start, lastWeekRange.end);
    }
  };

  // Step 3 direct date picker
  const handleDateChange = (which: 'start' | 'end', value: string) => {
    setPeriodMode('custom');
    const nextStart = which === 'start' ? value : draft.periodStart;
    const nextEnd = which === 'end' ? value : draft.periodEnd;
    applyPeriodUpdate(nextStart, nextEnd);
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const added: ReportAttachedFile[] = Array.from(fileList).map((f, idx) => ({
      id: `upload-${Date.now()}-${idx}`,
      name: f.name,
      sizeLabel: formatFileSize(f.size),
      kind: inferFileKind(f.name),
    }));
    onUpdateDraft((prev) => ({
      ...prev,
      attachedFiles: [...prev.attachedFiles, ...added],
    }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleToggleSampleFile = (sample: ReportAttachedFile) => {
    onUpdateDraft((prev) => {
      const exists = prev.attachedFiles.some((f) => f.id === sample.id);
      return {
        ...prev,
        attachedFiles: exists
          ? prev.attachedFiles.filter((f) => f.id !== sample.id)
          : [...prev.attachedFiles, sample],
      };
    });
  };

  const handleRemoveFile = (fileId: string) => {
    onUpdateDraft((prev) => ({
      ...prev,
      attachedFiles: prev.attachedFiles.filter((f) => f.id !== fileId),
    }));
  };

  const thisWeekFormatted = formatIsoRangeToDotPeriod(
    currentWeekRange.start,
    currentWeekRange.end
  );
  const lastWeekFormatted = formatIsoRangeToDotPeriod(
    lastWeekRange.start,
    lastWeekRange.end
  );

  return (
    <div className="relative flex flex-col gap-6 flex-1 min-h-0">
      {/* Subtle Theme-Driven D-Seeker Horizon Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 w-[90%] h-[140px] rounded-full opacity-35 ds-horizon-glow"
      />

      {/* ==================== DESIGN SYSTEM CONNECTED PILL-NODE STEPPER ==================== */}
      <div className="relative z-10 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <nav
            aria-label="주간보고 작성 흐름"
            className="flex items-center justify-between sm:justify-start gap-0.5 sm:gap-1 py-1 -my-1 flex-1 min-w-0"
          >
            {FLOW_STEPS.map((item, idx) => {
              const active = step === item.id;
              const done = isStepDone(item.id) && !active;
              const Icon = item.Icon;
              const connectorLit = isStepDone(item.id) || step > item.id;

              return (
                <React.Fragment key={item.id}>
                  <button
                    type="button"
                    onClick={() => onStepChange(item.id)}
                    aria-current={active ? 'step' : undefined}
                    className={`group rounded-2xl sm:rounded-full px-1.5 py-1.5 sm:pl-1.5 sm:pr-3.5 sm:py-1.5 min-w-[44px] sm:min-w-0 flex flex-col sm:flex-row items-center justify-center gap-1 sm:gap-2 shrink-0 cursor-pointer ${
                      active
                        ? 'ds-stepper-node-active'
                        : done
                          ? 'ds-stepper-node-done'
                          : 'ds-stepper-node'
                    }`}
                  >
                    <span
                      className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        active
                          ? 'bg-ds-ink/15 text-current'
                          : done
                            ? 'bg-ds-ink/10 ds-accent-icon'
                            : 'border border-ds-ink/16 text-ds-ink/55 group-hover:text-ds-ink group-hover:border-ds-ink/30'
                      }`}
                    >
                      {done ? (
                        <Check className="w-3.5 h-3.5" />
                      ) : (
                        <Icon className="w-3.5 h-3.5" />
                      )}
                    </span>
                    <span className="text-[10.5px] sm:text-xs font-bold tracking-tight whitespace-nowrap leading-none">
                      {item.label}
                    </span>
                  </button>

                  {idx < FLOW_STEPS.length - 1 && (
                    <svg
                      viewBox="0 0 22 12"
                      fill="none"
                      aria-hidden="true"
                      className={`w-3 sm:w-4.5 h-2.5 sm:h-3 shrink-0 transition-colors ${
                        connectorLit ? 'ds-accent-icon' : 'text-ds-ink/22'
                      }`}
                    >
                      <line
                        x1="1"
                        y1="6"
                        x2="18"
                        y2="6"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />
                      <path
                        d="M14.5 2.5 L19 6 L14.5 9.5"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                </React.Fragment>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={onResetSetup}
            title="처음부터 새로 작성"
            className="h-8 w-8 rounded-full ds-btn-ghost flex items-center justify-center shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Minimal inline selection summary breadcrumb */}
        {(draft.project ||
          selectedTemplate ||
          draft.period ||
          draft.attachedFiles.length > 0) && (
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-ds-ink/55 px-0.5">
            {draft.project && (
              <button
                type="button"
                onClick={() => onStepChange(1)}
                className="hover:text-ds-ink transition-colors cursor-pointer truncate max-w-[180px]"
              >
                {draft.project}
              </button>
            )}
            {draft.project && (selectedTemplate || draft.period) && (
              <span className="text-ds-ink/25" aria-hidden="true">
                ·
              </span>
            )}
            {selectedTemplate && (
              <button
                type="button"
                onClick={() => onStepChange(2)}
                className="hover:text-ds-ink transition-colors cursor-pointer truncate max-w-[150px]"
              >
                {selectedTemplate.shortLabel}
              </button>
            )}
            {selectedTemplate && draft.period && (
              <span className="text-ds-ink/25" aria-hidden="true">
                ·
              </span>
            )}
            {draft.period && (
              <button
                type="button"
                onClick={() => onStepChange(3)}
                className="hover:text-ds-ink transition-colors cursor-pointer tabular-nums"
              >
                {draft.period}
              </button>
            )}
            {draft.attachedFiles.length > 0 && (
              <>
                <span className="text-ds-ink/25" aria-hidden="true">
                  ·
                </span>
                <button
                  type="button"
                  onClick={() => onStepChange(4)}
                  className="hover:text-ds-ink transition-colors cursor-pointer tabular-nums"
                >
                  자료 {draft.attachedFiles.length}건
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* ==================== CLEAN STEP CONTENT AREA (AUTO-ADVANCE) ==================== */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-col">
        <AnimatePresence mode="wait">
          {/* -------------------- STEP 1: 사업 선택 -------------------- */}
          {step === 1 && (
            <motion.div
              key="wk-step-1"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-lg font-bold tracking-tight text-ds-ink">
                  어느 사업의 주간보고인가요?
                </h3>
                <p className="text-xs text-ds-ink/55">
                  사업을 선택하면 자동으로 양식 선택 단계로 넘어갑니다.
                </p>
              </div>

              {/* D-Seeker Clean Pill Search / Custom Project Input */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (projectSearch.trim()) {
                    handleSelectProject(projectSearch.trim());
                    setProjectSearch('');
                  }
                }}
                className="flex items-center gap-2 p-1.5 pl-4 rounded-full ds-search-bar"
              >
                <Search className="w-4 h-4 ds-accent-icon opacity-80 shrink-0" />
                <input
                  type="text"
                  value={projectSearch}
                  onChange={(e) => setProjectSearch(e.target.value)}
                  placeholder="사업명 검색 또는 직접 입력 (예: K-water FA망 구축)"
                  className="flex-1 min-w-0 bg-transparent text-xs sm:text-[13px] text-ds-ink placeholder:text-ds-ink/45 focus:outline-none py-1.5"
                />
                {projectSearch.trim() && (
                  <button
                    type="submit"
                    className="h-8 px-4 rounded-full ds-btn-accent text-xs font-bold cursor-pointer shrink-0 whitespace-nowrap"
                  >
                    적용
                  </button>
                )}
              </form>

              {/* Clean Airy Project Rows */}
              <div className="flex flex-col gap-2">
                {filteredProjects.map((prj) => {
                  const selected = draft.project === prj.name;
                  return (
                    <button
                      key={prj.id}
                      type="button"
                      onClick={() =>
                        handleSelectProject(
                          prj.name,
                          prj.department,
                          prj.recommendedTemplate
                        )
                      }
                      className={`group w-full rounded-2xl px-4 py-3.5 text-left flex items-center justify-between gap-3 cursor-pointer ${
                        selected ? 'ds-surface-card-active' : 'ds-surface-card'
                      }`}
                    >
                      <div className="min-w-0 flex flex-col gap-0.5">
                        <span className="text-[13.5px] font-bold text-ds-ink truncate">
                          {prj.name}
                        </span>
                        <div className="flex items-center gap-1.5 text-[11.5px] text-ds-ink/50">
                          <span>{prj.client}</span>
                          <span aria-hidden="true">·</span>
                          <span>{prj.department}</span>
                        </div>
                      </div>

                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${
                          selected
                            ? 'ds-btn-accent'
                            : 'border border-ds-ink/18 text-transparent group-hover:border-ds-ink/35'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    </button>
                  );
                })}

                {filteredProjects.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-ds-ink/16 py-8 px-4 text-center flex flex-col items-center gap-3">
                    <p className="text-xs text-ds-ink/60">
                      입력하신 사업명으로 바로 주간보고를 시작할 수 있습니다.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        handleSelectProject(projectSearch.trim());
                        setProjectSearch('');
                      }}
                      className="h-8.5 px-4 rounded-full ds-btn-accent text-xs font-bold cursor-pointer"
                    >
                      &ldquo;{projectSearch.trim()}&rdquo; 적용하기
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* -------------------- STEP 2: 양식 선택 -------------------- */}
          {step === 2 && (
            <motion.div
              key="wk-step-2"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-lg font-bold tracking-tight text-ds-ink">
                  어떤 양식으로 작성할까요?
                </h3>
                <p className="text-xs text-ds-ink/55">
                  양식을 고르면 우측 문서에 즉시 적용되고 기간 설정으로 넘어갑니다.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {WEEKLY_REPORT_TEMPLATES.map((tpl) => {
                  const selected = draft.templateId === tpl.id;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectTemplate(tpl.id)}
                      className={`group rounded-2xl p-3 text-left flex flex-col gap-3 cursor-pointer ${
                        selected ? 'ds-surface-card-active' : 'ds-surface-card'
                      }`}
                    >
                      <div className="relative">
                        <TemplateMiniThumbnail template={tpl} />
                        {selected && (
                          <span className="absolute top-2 right-2 w-5.5 h-5.5 rounded-full ds-btn-accent flex items-center justify-center shadow-sm">
                            <Check className="w-3 h-3" />
                          </span>
                        )}
                      </div>

                      <div className="flex flex-col gap-1 px-0.5">
                        <span className="text-xs font-bold text-ds-ink leading-snug line-clamp-2">
                          {tpl.title}
                        </span>
                        <span className="text-[10.5px] text-ds-ink/45 truncate">
                          {tpl.sourceFile}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <p className="text-[11.5px] text-ds-ink/45 leading-relaxed">
                양식은 사업 원본 HWP를 복원한 것입니다. 다른 사업의 양식도 자유롭게 선택할 수 있습니다.
              </p>
            </motion.div>
          )}

          {/* -------------------- STEP 3: 기간 설정 -------------------- */}
          {step === 3 && (
            <motion.div
              key="wk-step-3"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-5"
            >
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-lg font-bold tracking-tight text-ds-ink">
                  보고 기간을 선택하세요
                </h3>
                <p className="text-xs text-ds-ink/55">
                  기본 업무일(월~금) 기준으로 자동 설정되며, 직접 지정 시 원하는 기간을 자유롭게 선택할 수 있습니다.
                </p>
              </div>

              {/* Segmented Period Selector: 이번 주 / 지난주 / 직접 지정 */}
              <div
                role="tablist"
                aria-label="보고 기간 선택 방식"
                className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl ds-surface-card"
              >
                {(
                  [
                    { id: 'this-week', label: '이번 주' },
                    { id: 'last-week', label: '지난주' },
                    { id: 'custom', label: '직접 지정' },
                  ] as const
                ).map((option) => {
                  const active = periodMode === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => handleSelectPeriodMode(option.id)}
                      className={`h-10 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        active
                          ? 'ds-btn-accent shadow-xs'
                          : 'text-ds-ink/65 hover:text-ds-ink hover:bg-ds-ink/6'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              {/* Selected Period Summary */}
              <div className="rounded-2xl p-4 ds-surface-card flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-ds-ink/55 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 ds-accent-icon" />
                    선택된 보고 기간
                  </span>
                  {selectedDayCount !== null && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-ds-ink/8 text-ds-ink/70 tabular-nums">
                      총 {selectedDayCount}일
                    </span>
                  )}
                </div>

                {isPeriodValid ? (
                  <p className="text-sm font-bold text-ds-ink tabular-nums tracking-tight">
                    {formatIsoRangeToDotPeriod(draft.periodStart, draft.periodEnd)}
                  </p>
                ) : (
                  <p className="text-xs font-medium text-ds-ink/45">
                    유효한 시작일과 종료일을 선택해 주세요.
                  </p>
                )}

                {periodMode === 'this-week' && (
                  <p className="text-[11px] text-ds-ink/50 tabular-nums">
                    이번 주 업무일(월~금) 기준 자동 적용 · {thisWeekFormatted}
                  </p>
                )}
                {periodMode === 'last-week' && (
                  <p className="text-[11px] text-ds-ink/50 tabular-nums">
                    지난주 업무일(월~금) 기준 자동 적용 · {lastWeekFormatted}
                  </p>
                )}
              </div>

              {/* Custom Date Range Picker */}
              {periodMode === 'custom' && (
                <div className="flex flex-col gap-3 rounded-2xl p-4 ds-surface-card">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ds-ink/75">
                      직접 기간 지정
                    </span>
                    <span className="text-[11px] text-ds-ink/45">
                      7일 외 기간도 자유롭게 선택 가능
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-2.5">
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-medium text-ds-ink/55">
                        시작일
                      </span>
                      <input
                        type="date"
                        aria-label="시작일"
                        value={draft.periodStart}
                        onChange={(e) => handleDateChange('start', e.target.value)}
                        className="w-full h-10 rounded-xl ds-input px-3.5 text-xs font-medium text-ds-ink tabular-nums focus:outline-none"
                      />
                    </label>
                    <span className="text-xs text-ds-ink/40 text-center sm:pt-4">
                      ~
                    </span>
                    <label className="flex flex-col gap-1">
                      <span className="text-[11px] font-medium text-ds-ink/55">
                        종료일
                      </span>
                      <input
                        type="date"
                        aria-label="종료일"
                        min={draft.periodStart || undefined}
                        value={draft.periodEnd}
                        onChange={(e) => handleDateChange('end', e.target.value)}
                        className="w-full h-10 rounded-xl ds-input px-3.5 text-xs font-medium text-ds-ink tabular-nums focus:outline-none"
                      />
                    </label>
                  </div>

                  {isPeriodMissing && (
                    <div
                      role="alert"
                      className="flex items-center gap-1.5 text-xs font-medium text-status-warning-text"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>시작일과 종료일을 모두 선택해 주세요.</span>
                    </div>
                  )}

                  {isPeriodInverted && (
                    <div
                      role="alert"
                      className="flex items-center gap-1.5 text-xs font-medium text-status-danger-text"
                    >
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>종료일은 시작일보다 빠를 수 없습니다. 날짜를 다시 선택해 주세요.</span>
                    </div>
                  )}
                </div>
              )}

              {/* Next Step Button */}
              <div className="flex items-center justify-end pt-1">
                <button
                  type="button"
                  disabled={!isPeriodValid}
                  onClick={() => onStepChange(4)}
                  className={`h-10 px-5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                    isPeriodValid
                      ? 'ds-btn-accent cursor-pointer shadow-xs'
                      : 'bg-ds-ink/10 text-ds-ink/35 cursor-not-allowed'
                  }`}
                >
                  <span>다음: 자료 첨부</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          )}

          {/* -------------------- STEP 4: 자료 첨부 & 초안 생성 -------------------- */}
          {step === 4 && (
            <motion.div
              key="wk-step-4"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-5 flex-1"
            >
              <div className="flex flex-col gap-1">
                <h3 className="font-display text-lg font-bold tracking-tight text-ds-ink">
                  참고 자료가 있다면 첨부하세요
                </h3>
                <p className="text-xs text-ds-ink/55 leading-relaxed">
                  지난주 보고서(HWP)나 WBS 엑셀을 넣으면 초안에 자동 반영됩니다. 문서관리함에는 등록되지 않습니다.
                </p>
              </div>

              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".hwp,.hwpx,.xlsx,.xls,.csv,.docx,.pdf"
                onChange={(e) => handleFilesSelected(e.target.files)}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-full rounded-2xl border border-dashed border-ds-ink/22 hover:border-ds-ink/45 bg-ds-surface hover:bg-ds-surface-hover py-7 px-5 flex flex-col items-center justify-center gap-2 text-center transition-all cursor-pointer"
              >
                <div className="w-10 h-10 rounded-full bg-ds-ink/8 flex items-center justify-center ds-accent-icon">
                  <Upload className="w-4.5 h-4.5" />
                </div>
                <span className="text-xs font-bold text-ds-ink">
                  파일 선택 (HWP · XLSX · PDF)
                </span>
              </button>

              {/* Quick Sample Chips (Design System Tokens) */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-ds-ink/45">예시 자료:</span>
                {SAMPLE_WEEKLY_REFERENCE_FILES.map((sample) => {
                  const attached = draft.attachedFiles.some(
                    (f) => f.id === sample.id
                  );
                  return (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => handleToggleSampleFile(sample)}
                      className={`h-7.5 px-3 rounded-full text-[11px] font-medium flex items-center gap-1.5 cursor-pointer ${
                        attached ? 'ds-btn-soft' : 'ds-btn-ghost'
                      }`}
                    >
                      {sample.kind === 'excel' ? (
                        <FileSpreadsheet className="w-3 h-3 ds-accent-icon shrink-0" />
                      ) : (
                        <FileText className="w-3 h-3 ds-accent-icon shrink-0" />
                      )}
                      <span className="truncate max-w-[190px]">{sample.name}</span>
                      {attached && <Check className="w-3 h-3 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Attached File List */}
              {draft.attachedFiles.length > 0 && (
                <div className="flex flex-col gap-1.5">
                  {draft.attachedFiles.map((file) => (
                    <div
                      key={file.id}
                      className="rounded-xl ds-surface-card px-3.5 py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Paperclip className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                        <span className="text-xs font-medium text-ds-ink truncate">
                          {file.name}
                        </span>
                        <span className="text-[11px] text-ds-ink/45 shrink-0 tabular-nums">
                          {file.sizeLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveFile(file.id)}
                        aria-label={`${file.name} 삭제`}
                        className="w-6 h-6 rounded-full hover:bg-ds-ink/10 flex items-center justify-center text-ds-ink/45 hover:text-ds-ink cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {!isPeriodValid && (
                <div
                  role="alert"
                  className="rounded-xl p-3 ds-badge-danger flex items-center justify-between gap-3"
                >
                  <span className="text-xs font-medium flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    {isPeriodInverted
                      ? '종료일이 시작일보다 빠릅니다. 보고 기간을 다시 설정해 주세요.'
                      : '보고 기간이 선택되지 않았습니다. 기간을 먼저 설정해 주세요.'}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStepChange(3)}
                    className="text-xs font-bold hover:underline shrink-0 cursor-pointer"
                  >
                    기간 설정
                  </button>
                </div>
              )}

              {/* Primary Action Bar */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {draft.attachedFiles.length > 0 ? (
                  <>
                    <button
                      type="button"
                      disabled={!isPeriodValid}
                      onClick={() => onGenerateDraft(true)}
                      className={`h-10 px-5 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                        isPeriodValid
                          ? 'ds-btn-accent cursor-pointer shadow-xs'
                          : 'bg-ds-ink/10 text-ds-ink/35 cursor-not-allowed'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>첨부 자료로 초안 만들기</span>
                    </button>
                    <button
                      type="button"
                      disabled={!isPeriodValid}
                      onClick={() => onGenerateDraft(false)}
                      className={`h-10 px-4 rounded-full text-xs font-semibold flex items-center gap-1.5 ${
                        isPeriodValid
                          ? 'ds-btn-ghost cursor-pointer'
                          : 'bg-ds-ink/5 text-ds-ink/30 cursor-not-allowed'
                      }`}
                    >
                      <span>자료 없이 만들기</span>
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    disabled={!isPeriodValid}
                    onClick={() => onGenerateDraft(false)}
                    className={`h-10 px-5 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                      isPeriodValid
                        ? 'ds-btn-accent cursor-pointer shadow-xs'
                        : 'bg-ds-ink/10 text-ds-ink/35 cursor-not-allowed'
                    }`}
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                    <span>자료 없이 초안 만들기</span>
                  </button>
                )}
              </div>
            </motion.div>
          )}

          {/* -------------------- STEP 5: 초안 상세 편집 -------------------- */}
          {step === 5 && (
            <motion.div
              key="wk-step-5"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="flex flex-col gap-5 pb-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="sm:col-span-2 flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-ds-ink/70">
                    보고서 제목
                  </span>
                  <input
                    type="text"
                    value={draft.title}
                    onChange={(e) =>
                      onUpdateDraft((p) => ({ ...p, title: e.target.value }))
                    }
                    placeholder="예: K-water FA망 구축 사업 주간보고"
                    className="h-10 rounded-xl ds-input px-3.5 text-sm font-medium text-ds-ink focus:outline-none"
                  />
                </label>

                <div className="sm:col-span-2 flex items-center justify-between gap-3 rounded-xl ds-surface-card px-3.5 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <Calendar className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                    <span className="text-xs font-semibold text-ds-ink/65 shrink-0">
                      보고 기간
                    </span>
                    <span className="text-xs font-bold text-ds-ink tabular-nums truncate">
                      {draft.period || '기간 미지정'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStepChange(3)}
                    className="text-[11px] font-semibold text-ds-ink/65 hover:text-ds-ink px-2.5 py-1 rounded-lg hover:bg-ds-ink/8 transition-colors shrink-0 cursor-pointer"
                  >
                    기간 변경
                  </button>
                </div>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-ds-ink/70">
                    작성자
                  </span>
                  <input
                    type="text"
                    value={draft.author}
                    onChange={(e) =>
                      onUpdateDraft((p) => ({ ...p, author: e.target.value }))
                    }
                    className="h-9 rounded-xl ds-input px-3 text-xs text-ds-ink focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-ds-ink/70">
                    소속 부서
                  </span>
                  <input
                    type="text"
                    value={draft.department}
                    onChange={(e) =>
                      onUpdateDraft((p) => ({
                        ...p,
                        department: e.target.value,
                      }))
                    }
                    className="h-9 rounded-xl ds-input px-3 text-xs text-ds-ink focus:outline-none"
                  />
                </label>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ds-ink/70">
                  핵심 요약
                </span>
                <textarea
                  rows={3}
                  value={draft.summary}
                  onChange={(e) =>
                    onUpdateDraft((p) => ({ ...p, summary: e.target.value }))
                  }
                  placeholder="금주 핵심 진행 현황과 성과를 간략히 정리하세요."
                  className="rounded-xl ds-input p-3 text-xs sm:text-sm leading-relaxed text-ds-ink placeholder:text-ds-ink/40 focus:outline-none resize-none"
                />
              </label>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ds-ink/70">
                    금주 주요 실적
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddListRow('achievements')}
                    className="text-xs font-semibold ds-accent-text hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>항목 추가</span>
                  </button>
                </div>
                <div className="flex flex-col gap-2">
                  {draft.achievements.map((item, idx) => (
                    <div key={`wk-ach-${idx}`} className="flex items-center gap-2">
                      <span className="text-xs text-ds-ink/40 tabular-nums w-4 text-right shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={item}
                        onChange={(e) =>
                          onUpdateListField('achievements', idx, e.target.value)
                        }
                        placeholder="금주 완료했거나 진행 중인 주요 업무를 입력하세요"
                        className="flex-1 h-9 rounded-xl ds-input px-3 text-xs text-ds-ink focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveListRow('achievements', idx)}
                        aria-label="실적 항목 삭제"
                        className="w-8 h-8 rounded-full hover:bg-ds-ink/10 flex items-center justify-center text-ds-ink/40 hover:text-ds-ink cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-ds-ink/70">
                    차주 추진 계획
                  </span>
                  <button
                    type="button"
                    onClick={() => onAddListRow('nextPlans')}
                    className="text-xs font-semibold ds-accent-text hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>항목 추가</span>
                  </button>
                </div>
                <div className="flex flex-col gap-2">
                  {draft.nextPlans.map((item, idx) => (
                    <div key={`wk-plan-${idx}`} className="flex items-center gap-2">
                      <span className="text-xs text-ds-ink/40 tabular-nums w-4 text-right shrink-0">
                        {idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={item}
                        onChange={(e) =>
                          onUpdateListField('nextPlans', idx, e.target.value)
                        }
                        placeholder="차주 예정된 업무 및 마일스톤을 입력하세요"
                        className="flex-1 h-9 rounded-xl ds-input px-3 text-xs text-ds-ink focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => onRemoveListRow('nextPlans', idx)}
                        aria-label="계획 항목 삭제"
                        className="w-8 h-8 rounded-full hover:bg-ds-ink/10 flex items-center justify-center text-ds-ink/40 hover:text-ds-ink cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-ds-ink/70">
                  이슈 및 협조 요청 사항
                </span>
                <textarea
                  rows={2}
                  value={draft.issues}
                  onChange={(e) =>
                    onUpdateDraft((p) => ({ ...p, issues: e.target.value }))
                  }
                  placeholder="리스크, 지연 사유 또는 유관 부서 협조 필요 사항"
                  className="rounded-xl ds-input p-3 text-xs leading-relaxed text-ds-ink placeholder:text-ds-ink/40 focus:outline-none resize-none"
                />
              </label>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
