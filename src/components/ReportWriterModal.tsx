import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Copy,
  Download,
  FileText,
  Plus,
  Printer,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  buildWeeklyDraftContent,
  formatIsoRangeToDotPeriod,
  getDefaultReportPeriod,
  getWeeklyBusinessRangeIso,
  getWeeklyTemplateById,
  ReportAttachedFile,
  ReportModalLaunchMode,
  ReportStatus,
  ReportType,
  WeeklyReportTemplateId,
  WorkReport,
} from '../data/reports';
import { Report3DGlassIcon } from './Report3DGlassIcon';
import {
  WeeklyReportStepper,
  WeeklyStepId,
} from './WeeklyReportStepper';

interface ReportWriterModalProps {
  isOpen: boolean;
  launchMode: ReportModalLaunchMode;
  reports: WorkReport[];
  onSaveReport: (report: WorkReport) => void;
  onDeleteReport: (reportId: string) => void;
  onClose: () => void;
}

type ModalScreen = 'hub' | 'from-previous' | 'editor';

interface DraftFormState {
  id: string | null;
  title: string;
  type: ReportType;
  period: string;
  periodStart: string;
  periodEnd: string;
  status: ReportStatus;
  author: string;
  department: string;
  project: string;
  templateId: WeeklyReportTemplateId | null;
  attachedFiles: ReportAttachedFile[];
  summary: string;
  achievements: string[];
  nextPlans: string[];
  issues: string;
}

function parsePeriodToIsoBounds(period: string): { start: string; end: string } {
  const m = period.match(
    /(\d{4})\.(\d{2})\.(\d{2})\s*~\s*(?:(\d{4})\.)?(\d{2})\.(\d{2})/
  );
  if (!m) return { start: '', end: '' };
  const [, sy, sm, sd, ey, em, ed] = m;
  return {
    start: `${sy}-${sm}-${sd}`,
    end: `${ey || sy}-${em}-${ed}`,
  };
}

function createEmptyDraft(type: ReportType): DraftFormState {
  if (type === 'weekly') {
    const thisWeek = getWeeklyBusinessRangeIso(0);
    return {
      id: null,
      title: '',
      type: 'weekly',
      period: formatIsoRangeToDotPeriod(thisWeek.start, thisWeek.end),
      periodStart: thisWeek.start,
      periodEnd: thisWeek.end,
      status: '작성 중',
      author: '안현정',
      department: 'UI/UX 디자인팀',
      project: '',
      templateId: null,
      attachedFiles: [],
      summary: '',
      achievements: [''],
      nextPlans: [''],
      issues: '',
    };
  }
  return {
    id: null,
    title: '신규 업무 월간보고',
    type: 'monthly',
    period: getDefaultReportPeriod('monthly'),
    periodStart: '2026-12-01',
    periodEnd: '2026-12-31',
    status: '작성 중',
    author: '안현정',
    department: 'UI/UX 디자인팀',
    project: '',
    templateId: null,
    attachedFiles: [],
    summary: '',
    achievements: [''],
    nextPlans: [''],
    issues: '',
  };
}

function reportToDraft(report: WorkReport, asCopy = false): DraftFormState {
  const targetPeriod = asCopy
    ? getDefaultReportPeriod(report.type)
    : report.period;
  const bounds = parsePeriodToIsoBounds(targetPeriod);

  if (!asCopy) {
    return {
      id: report.id,
      title: report.title,
      type: report.type,
      period: report.period,
      periodStart: bounds.start,
      periodEnd: bounds.end,
      status: report.status,
      author: report.author,
      department: report.department,
      project: report.project,
      templateId: report.templateId ?? (report.type === 'weekly' ? 'kwater-fa' : null),
      attachedFiles: report.attachedFiles ? [...report.attachedFiles] : [],
      summary: report.summary,
      achievements:
        report.achievements.length > 0 ? [...report.achievements] : [''],
      nextPlans: report.nextPlans.length > 0 ? [...report.nextPlans] : [''],
      issues: report.issues,
    };
  }

  return {
    id: null,
    title: `${report.title} (신규)`,
    type: report.type,
    period: targetPeriod,
    periodStart: bounds.start,
    periodEnd: bounds.end,
    status: '작성 중',
    author: '안현정',
    department: report.department,
    project: report.project,
    templateId: report.templateId ?? (report.type === 'weekly' ? 'kwater-fa' : null),
    attachedFiles: [],
    summary: report.summary,
    achievements:
      report.nextPlans.length > 0
        ? [...report.nextPlans]
        : report.achievements.length > 0
          ? [...report.achievements]
          : [''],
    nextPlans: [''],
    issues: '',
  };
}

export const ReportWriterModal: React.FC<ReportWriterModalProps> = ({
  isOpen,
  launchMode,
  reports,
  onSaveReport,
  onDeleteReport,
  onClose,
}) => {
  const [screen, setScreen] = useState<ModalScreen>('hub');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | ReportStatus>('all');
  const [draft, setDraft] = useState<DraftFormState>(() =>
    createEmptyDraft('weekly')
  );
  const [weeklyStep, setWeeklyStep] = useState<WeeklyStepId>(1);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);

  // Sync modal screen whenever opened with a specific launchMode
  useEffect(() => {
    if (!isOpen) return;
    setSearchQuery('');
    setStatusFilter('all');
    setSaveFeedback(null);

    if (launchMode.view === 'hub') {
      setScreen('hub');
    } else if (launchMode.view === 'from-previous') {
      setScreen('from-previous');
    } else if (launchMode.view === 'create') {
      setDraft(createEmptyDraft(launchMode.reportType));
      setWeeklyStep(1);
      setScreen('editor');
    } else if (launchMode.view === 'edit') {
      const target = reports.find((r) => r.id === launchMode.reportId);
      if (target) {
        setDraft(reportToDraft(target, false));
        setWeeklyStep(5);
        setScreen('editor');
      } else {
        setScreen('hub');
      }
    }
  }, [isOpen, launchMode]);

  // Escape key closes modal
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return reports.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.project.toLowerCase().includes(q) ||
        r.author.toLowerCase().includes(q) ||
        r.period.toLowerCase().includes(q)
      );
    });
  }, [reports, searchQuery, statusFilter]);

  const handleOpenNew = (type: ReportType) => {
    setDraft(createEmptyDraft(type));
    setWeeklyStep(1);
    setSaveFeedback(null);
    setScreen('editor');
  };

  const handleOpenExisting = (report: WorkReport) => {
    setDraft(reportToDraft(report, false));
    setWeeklyStep(5);
    setSaveFeedback(null);
    setScreen('editor');
  };

  const handleCreateFromPrevious = (report: WorkReport) => {
    setDraft(reportToDraft(report, true));
    setWeeklyStep(5);
    setSaveFeedback(null);
    setScreen('editor');
  };

  const handleGenerateWeeklyDraft = (useFiles: boolean) => {
    // Guard against invalid or incomplete custom date range
    if (
      draft.type === 'weekly' &&
      (!draft.periodStart ||
        !draft.periodEnd ||
        draft.periodEnd < draft.periodStart)
    ) {
      setWeeklyStep(3);
      return;
    }
    setDraft((prev) => {
      const resolvedProject = prev.project.trim() || 'K-water FA망 구축 사업';
      const resolvedTemplate = prev.templateId ?? 'kwater-fa';
      const resolvedStart =
        prev.periodStart || getWeeklyBusinessRangeIso(0).start;
      const resolvedEnd = prev.periodEnd || getWeeklyBusinessRangeIso(0).end;
      const resolvedPeriod =
        formatIsoRangeToDotPeriod(resolvedStart, resolvedEnd) ||
        getDefaultReportPeriod('weekly');
      const filesForGen = useFiles ? prev.attachedFiles : [];

      const generated = buildWeeklyDraftContent({
        project: resolvedProject,
        templateId: resolvedTemplate,
        period: resolvedPeriod,
        files: filesForGen,
      });

      return {
        ...prev,
        project: resolvedProject,
        templateId: resolvedTemplate,
        period: resolvedPeriod,
        periodStart: resolvedStart,
        periodEnd: resolvedEnd,
        title: generated.title,
        department: generated.department,
        summary: generated.summary,
        achievements: generated.achievements,
        nextPlans: generated.nextPlans,
        issues: generated.issues,
      };
    });
    setWeeklyStep(5);
    setSaveFeedback('주간보고 초안이 생성되었습니다.');
    window.setTimeout(() => setSaveFeedback(null), 2400);
  };

  const handleResetWeeklySetup = () => {
    setDraft(createEmptyDraft('weekly'));
    setWeeklyStep(1);
    setSaveFeedback(null);
  };

  const handleCommitSave = (targetStatus: ReportStatus) => {
    const now = new Date();
    const ymd = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0'
    )}-${String(now.getDate()).padStart(2, '0')}`;

    const cleanAchievements = draft.achievements
      .map((s) => s.trim())
      .filter(Boolean);
    const cleanNextPlans = draft.nextPlans.map((s) => s.trim()).filter(Boolean);

    const savedId = draft.id ?? `rep-${Date.now()}`;
    const payload: WorkReport = {
      id: savedId,
      title:
        draft.title.trim() ||
        (draft.project.trim()
          ? `${draft.project.trim()} ${draft.type === 'weekly' ? '주간보고' : '월간보고'}`
          : `업무 ${draft.type === 'weekly' ? '주간보고' : '월간보고'}`),
      type: draft.type,
      period: draft.period.trim() || getDefaultReportPeriod(draft.type),
      status: targetStatus,
      author: draft.author.trim() || '안현정',
      department: draft.department.trim() || 'UI/UX 디자인팀',
      project: draft.project.trim() || '일반 업무',
      templateId: draft.templateId ?? undefined,
      attachedFiles:
        draft.attachedFiles.length > 0 ? [...draft.attachedFiles] : undefined,
      updatedAt: ymd,
      summary: draft.summary.trim(),
      achievements: cleanAchievements,
      nextPlans: cleanNextPlans,
      issues: draft.issues.trim(),
    };

    onSaveReport(payload);
    setDraft((prev) => ({ ...prev, id: savedId, status: targetStatus }));
    setSaveFeedback(
      targetStatus === '작성 완료'
        ? '보고서 작성이 완료되어 저장되었습니다.'
        : '임시 저장되었습니다.'
    );
    window.setTimeout(() => setSaveFeedback(null), 2400);
  };

  const handleDownloadTxt = () => {
    const typeLabel = draft.type === 'weekly' ? '주간보고' : '월간보고';
    const lines = [
      `[${typeLabel}] ${draft.title}`,
      `기간: ${draft.period}`,
      `프로젝트: ${draft.project || '-'}`,
      `작성자: ${draft.author} (${draft.department})`,
      `상태: ${draft.status}`,
      '',
      '1. 핵심 요약',
      draft.summary || '-',
      '',
      `2. ${draft.type === 'weekly' ? '금주' : '금월'} 주요 실적`,
      ...(draft.achievements.filter((v) => v.trim()).length > 0
        ? draft.achievements
            .filter((v) => v.trim())
            .map((v, i) => `  ${i + 1}. ${v}`)
        : ['  -']),
      '',
      `3. ${draft.type === 'weekly' ? '차주' : '차월'} 추진 계획`,
      ...(draft.nextPlans.filter((v) => v.trim()).length > 0
        ? draft.nextPlans
            .filter((v) => v.trim())
            .map((v, i) => `  ${i + 1}. ${v}`)
        : ['  -']),
      '',
      '4. 이슈 및 협조 요청 사항',
      draft.issues || '특이사항 없음',
    ];
    const blob = new Blob([lines.join('\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(draft.title || '업무보고서').replace(/[\\/:*?"<>|]/g, '_')}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const updateListField = (
    field: 'achievements' | 'nextPlans',
    index: number,
    value: string
  ) => {
    setDraft((prev) => {
      const next = [...prev[field]];
      next[index] = value;
      return { ...prev, [field]: next };
    });
  };

  const addListRow = (field: 'achievements' | 'nextPlans') => {
    setDraft((prev) => ({ ...prev, [field]: [...prev[field], ''] }));
  };

  const removeListRow = (field: 'achievements' | 'nextPlans', index: number) => {
    setDraft((prev) => {
      const next = prev[field].filter((_, i) => i !== index);
      return { ...prev, [field]: next.length > 0 ? next : [''] };
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="report-writer-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          style={{ backgroundColor: 'var(--ds-bg-base)' }}
          className="fixed inset-0 z-50 w-screen h-[100dvh] ds-modal-shell ds-modal-shell-opaque text-ds-ink flex flex-col overflow-hidden"
          role="dialog"
          aria-modal="true"
          aria-label="보고서 작성 워크스페이스"
        >
          {/* ==================== TOP HEADER BAR ==================== */}
          <header className="shrink-0 h-14 px-4 sm:px-7 border-b border-ds-ink/12 bg-ds-surface flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {screen !== 'hub' ? (
                <button
                  type="button"
                  onClick={() => setScreen('hub')}
                  className="h-8 px-3 rounded-full bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/14 text-xs font-semibold text-ds-ink/85 flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>보고서 홈</span>
                </button>
              ) : (
                <div className="w-8 h-8 rounded-xl bg-ds-ink/10 border border-ds-ink/14 flex items-center justify-center shrink-0">
                  <FileText className="w-4 h-4 ds-accent-icon" />
                </div>
              )}

              <div className="min-w-0 flex items-baseline gap-2">
                <h1 className="font-display text-sm sm:text-base font-bold tracking-tight text-ds-ink truncate">
                  {screen === 'hub'
                    ? '보고서 작성'
                    : screen === 'from-previous'
                      ? '이전 보고서 활용'
                      : draft.title || '보고서 편집'}
                </h1>
                {screen === 'editor' && (
                  <span
                    className={`hidden sm:inline text-xs font-semibold whitespace-nowrap ${
                      draft.status === '작성 완료'
                        ? 'text-status-success-text'
                        : 'text-status-warning-text'
                    }`}
                  >
                    · {draft.status}
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {screen === 'editor' && (
                <>
                  {saveFeedback && (
                    <span className="hidden md:inline-flex items-center gap-1 text-xs font-medium text-status-success-text mr-1">
                      <Check className="w-3.5 h-3.5" />
                      {saveFeedback}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    title="텍스트 파일로 다운로드"
                    className="h-8 px-3 rounded-full bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/14 text-xs font-medium text-ds-ink/85 hidden sm:flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>내보내기</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    title="보고서 인쇄"
                    className="h-8 w-8 rounded-full bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/14 text-ds-ink/85 hidden sm:flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCommitSave('작성 중')}
                    className="h-8 px-3.5 rounded-full bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/16 text-xs font-semibold text-ds-ink flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>임시 저장</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCommitSave('작성 완료')}
                    className="h-8 px-4 rounded-full ds-btn-accent text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shadow-xs"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>작성 완료</span>
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={onClose}
                aria-label="보고서 작성 닫기"
                className="w-9 h-9 rounded-full bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/14 flex items-center justify-center text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* ==================== MAIN WORKSPACE BODY ==================== */}
          {screen === 'hub' && (
            <div
              data-scroll-area
              className="flex-1 min-h-0 overflow-y-auto mr-scroll px-4 sm:px-8 py-5 sm:py-12"
            >
              <div className="max-w-[960px] mx-auto flex flex-col gap-6 sm:gap-10">
                {/* Centered Hero Prompt (Matches Reference Screenshot) */}
                <div className="text-center flex flex-col items-center gap-1.5 sm:gap-2">
                  <h2 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-ds-ink text-balance">
                    어떤 보고서를 작성할까요?
                  </h2>
                  <p className="text-xs sm:text-sm text-ds-ink/65">
                    업무에 필요한 보고서를 쉽고 빠르게 작성하세요.
                  </p>
                </div>

                {/* 3 Primary Report Type Action Cards (Horizontal compact row on mobile, 3-col vertical cards on sm+) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
                  {/* Card 1: 주간보고 */}
                  <button
                    type="button"
                    onClick={() => handleOpenNew('weekly')}
                    className="group rounded-2xl bg-ds-surface hover:bg-ds-surface-hover border border-ds-ink/14 hover:border-ds-border-accent px-4 py-3.5 sm:px-6 sm:py-7 flex flex-row sm:flex-col items-center sm:text-center gap-3.5 sm:gap-3 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                  >
                    <Report3DGlassIcon
                      variant="weekly"
                      className="w-12 h-12 sm:w-24 sm:h-24 shrink-0 transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-105"
                    />
                    <span className="flex-1 sm:flex-initial text-left sm:text-center font-display text-[15px] sm:text-lg font-bold text-ds-ink">
                      주간보고
                    </span>
                    <ArrowRight className="w-4 h-4 ds-accent-icon shrink-0 group-hover:translate-x-1 transition-transform" />
                  </button>

                  {/* Card 2: 월간보고 (준비 중 — 클릭 비활성화) */}
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    title="월간보고 기능은 준비 중입니다"
                    className="rounded-2xl bg-ds-surface/75 border border-ds-border-subtle px-4 py-3.5 sm:px-6 sm:py-7 flex flex-row sm:flex-col items-center sm:text-center gap-3.5 sm:gap-3 opacity-65 cursor-not-allowed"
                  >
                    <Report3DGlassIcon
                      variant="monthly"
                      className="w-12 h-12 sm:w-24 sm:h-24 shrink-0 grayscale-[30%]"
                    />
                    <span className="flex-1 sm:flex-initial text-left sm:text-center font-display text-[15px] sm:text-lg font-bold text-ds-ink">
                      월간보고
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-ds-ink/[0.08] border border-ds-border-subtle text-[11px] font-semibold text-ds-ink/65 shrink-0 whitespace-nowrap">
                      준비 중
                    </span>
                  </button>

                  {/* Card 3: 이전 보고서 활용 */}
                  <button
                    type="button"
                    onClick={() => setScreen('from-previous')}
                    className="group rounded-2xl bg-ds-surface hover:bg-ds-surface-hover border border-ds-ink/14 hover:border-ds-border-accent px-4 py-3.5 sm:px-6 sm:py-7 flex flex-row sm:flex-col items-center sm:text-center gap-3.5 sm:gap-3 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer"
                  >
                    <Report3DGlassIcon
                      variant="previous"
                      className="w-12 h-12 sm:w-24 sm:h-24 shrink-0 transition-transform duration-200 ease-out group-hover:-translate-y-1 group-hover:scale-105"
                    />
                    <span className="flex-1 sm:flex-initial text-left sm:text-center font-display text-[15px] sm:text-lg font-bold text-ds-ink">
                      이전 보고서 활용
                    </span>
                    <ArrowRight className="w-4 h-4 ds-accent-icon shrink-0 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>

                {/* Recent Reports Section */}
                <div className="flex flex-col gap-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-baseline gap-2.5">
                      <h3 className="font-display text-base sm:text-lg font-bold text-ds-ink">
                        최근 작성한 보고서
                      </h3>
                      <span className="text-xs text-ds-ink/50 tabular-nums">
                        총 {filteredReports.length}건
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Search Input */}
                      <div className="relative flex items-center">
                        <Search className="w-3.5 h-3.5 text-ds-ink/45 absolute left-3 pointer-events-none" />
                        <input
                          type="text"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="보고서 제목·프로젝트 검색"
                          aria-label="보고서 검색"
                          className="h-8 w-44 sm:w-52 rounded-full bg-ds-surface-deep border border-ds-ink/14 pl-8 pr-3 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-ink/45"
                        />
                      </div>

                      {/* Segmented Status Filter (theme-adaptive semantic active pill) */}
                      <div className="ds-segment-group" role="tablist">
                        {(['all', '작성 중', '작성 완료'] as const).map(
                          (st) => {
                            const active = statusFilter === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                role="tab"
                                aria-selected={active}
                                onClick={() => setStatusFilter(st)}
                                className={`ds-segment-item h-7 px-2.5 text-[11.5px] font-semibold transition-all cursor-pointer whitespace-nowrap ${
                                  active
                                    ? 'ds-surface-card-active text-ds-ink shadow-xs'
                                    : 'text-ds-ink/65 hover:text-ds-ink'
                                }`}
                              >
                                {st === 'all' ? '전체' : st}
                              </button>
                            );
                          }
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Reports List — Flat Divided List (Zero Card-in-Card Repetition) */}
                  {filteredReports.length > 0 ? (
                    <div className="rounded-2xl bg-ds-surface border border-ds-border-subtle divide-y divide-ds-border-subtle overflow-hidden">
                      {filteredReports.map((report) => {
                        const isComplete = report.status === '작성 완료';
                        return (
                          <div
                            key={report.id}
                            className="group hover:bg-ds-surface-hover px-4 sm:px-5 py-3 flex items-center justify-between gap-3 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => handleOpenExisting(report)}
                              className="flex items-start gap-3 min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <FileText className="w-4 h-4 text-ds-ink/45 group-hover:text-ds-accent shrink-0 mt-0.5 transition-colors" />
                              <div className="min-w-0 flex flex-col gap-0.5">
                                <span className="text-[13.5px] sm:text-sm font-semibold text-ds-ink group-hover:text-ds-accent-text truncate transition-colors">
                                  {report.title}
                                </span>
                                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] text-ds-ink/60 tabular-nums">
                                  <span className="whitespace-nowrap">{report.period}</span>
                                  <span aria-hidden="true" className="text-ds-ink/30">·</span>
                                  <span className="whitespace-nowrap">
                                    {report.type === 'weekly'
                                      ? '주간보고'
                                      : '월간보고'}
                                  </span>
                                  <span aria-hidden="true" className="text-ds-ink/30">·</span>
                                  <span className="whitespace-nowrap">{report.author}</span>
                                </div>
                              </div>
                            </button>

                            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleCreateFromPrevious(report)}
                                title="이 보고서를 기반으로 새 보고서 작성"
                                aria-label={`${report.title} 복제 작성`}
                                className="inline-flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-lg bg-ds-ink/[0.06] hover:bg-ds-accent/20 text-[11px] font-medium text-ds-ink/75 hover:text-ds-ink transition-all cursor-pointer sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
                              >
                                <Copy className="w-3 h-3" />
                                <span className="hidden sm:inline">복제 작성</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => handleOpenExisting(report)}
                                className="flex items-center gap-1.5 cursor-pointer"
                              >
                                <span
                                  className={`text-xs font-semibold whitespace-nowrap ${
                                    isComplete
                                      ? 'text-status-success-text'
                                      : 'text-status-warning-text'
                                  }`}
                                >
                                  {report.status}
                                </span>
                                <ChevronRight className="w-4 h-4 text-ds-ink/40 group-hover:text-ds-ink/80 group-hover:translate-x-0.5 transition-all" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-2xl border border-dashed border-ds-border py-12 text-center flex flex-col items-center gap-3">
                      <p className="text-sm text-ds-ink/60">
                        조건에 맞는 보고서가 없습니다.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery('');
                          setStatusFilter('all');
                        }}
                        className="h-8 px-4 rounded-full ds-btn-soft text-xs font-semibold cursor-pointer"
                      >
                        전체 보고서 보기
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ==================== VIEW 2: PREVIOUS REPORT PICKER ==================== */}
          {screen === 'from-previous' && (
            <div
              data-scroll-area
              className="flex-1 min-h-0 overflow-y-auto mr-scroll px-5 sm:px-8 py-8"
            >
              <div className="max-w-[820px] mx-auto flex flex-col gap-6">
                <div className="flex flex-col gap-1">
                  <h2 className="font-display text-xl font-bold text-ds-ink">
                    기반으로 사용할 이전 보고서를 선택하세요
                  </h2>
                  <p className="text-xs sm:text-sm text-ds-ink/60">
                    선택한 보고서의 차주/차월 계획을 이번 기간 실적 초안으로
                    자동 이월해 새 보고서를 시작합니다.
                  </p>
                </div>

                <div className="flex flex-col gap-3">
                  {reports.map((report) => (
                    <div
                      key={report.id}
                      className="rounded-2xl bg-ds-surface border border-ds-border-subtle p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-ds-border-accent transition-colors"
                    >
                      <div className="min-w-0 flex flex-col gap-1.5">
                        <div className="flex items-center gap-2 text-xs text-ds-ink/55 tabular-nums">
                          <span className="font-semibold ds-accent-text">
                            {report.type === 'weekly' ? '주간보고' : '월간보고'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{report.period}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {report.author} ({report.department})
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-bold text-ds-ink truncate">
                          {report.title}
                        </h3>
                        <p className="text-xs text-ds-ink/65 line-clamp-2">
                          {report.summary}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleCreateFromPrevious(report)}
                        className="h-9 px-4 rounded-full ds-btn-accent text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>이 양식으로 시작</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ==================== VIEW 3: SPLIT-PANE REPORT EDITOR + LIVE A4 PREVIEW ==================== */}
          {screen === 'editor' && (
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
              {/* Left Pane: Weekly Stepper OR Monthly Form */}
              <div
                data-scroll-area
                className="relative lg:col-span-6 h-full overflow-y-auto overflow-x-hidden mr-scroll border-r border-ds-ink/12 px-6 sm:px-9 py-6 sm:py-7 flex flex-col gap-6"
              >
                {/* Report Type Toggle & Delete */}
                <div className="flex items-center justify-between gap-3 shrink-0">
                  <div className="ds-segment-group" role="tablist">
                    {(
                      [
                        { id: 'weekly', label: '주간보고' },
                        { id: 'monthly', label: '월간보고' },
                      ] as const
                    ).map((opt) => {
                      const active = draft.type === opt.id;
                      const isDisabled = opt.id === 'monthly';
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          disabled={isDisabled}
                          aria-disabled={isDisabled}
                          title={isDisabled ? '월간보고 기능은 준비 중입니다' : undefined}
                          onClick={() => {
                            if (isDisabled || opt.id === draft.type) return;
                            setDraft((prev) => ({
                              ...prev,
                              type: opt.id,
                            }));
                            if (opt.id === 'weekly') {
                              const hasContent = Boolean(
                                draft.summary.trim() ||
                                  draft.achievements.some((a) => a.trim())
                              );
                              setWeeklyStep(hasContent ? 5 : 1);
                            }
                          }}
                          className={`ds-segment-item h-8 px-3.5 text-xs font-semibold transition-all ${
                            isDisabled
                              ? 'text-ds-ink/35 cursor-not-allowed'
                              : active
                                ? 'ds-btn-solid shadow-xs cursor-pointer'
                                : 'text-ds-ink/65 hover:text-ds-ink cursor-pointer'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>

                  {draft.id && (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteReport(draft.id!);
                        setScreen('hub');
                      }}
                      className="h-8 px-3 rounded-full ds-btn-danger text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>삭제</span>
                    </button>
                  )}
                </div>

                {/* WEEKLY: 5-Step Guided Stepper */}
                {draft.type === 'weekly' ? (
                  <WeeklyReportStepper
                    step={weeklyStep}
                    onStepChange={setWeeklyStep}
                    draft={draft}
                    onUpdateDraft={(updater) =>
                      setDraft((prev) => ({ ...prev, ...updater(prev) }))
                    }
                    onGenerateDraft={handleGenerateWeeklyDraft}
                    onResetSetup={handleResetWeeklySetup}
                    onUpdateListField={updateListField}
                    onAddListRow={addListRow}
                    onRemoveListRow={removeListRow}
                  />
                ) : (
                  /* MONTHLY: Direct Structured Form */
                  <>
                    {/* Basic Metadata Fields */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <label className="sm:col-span-2 flex flex-col gap-1.5">
                        <span className="text-xs font-semibold text-ds-ink/75">
                          보고서 제목
                        </span>
                        <input
                          type="text"
                          value={draft.title}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, title: e.target.value }))
                          }
                          placeholder="예: 2026년 12월 솔루션사업본부 월간보고"
                          className="h-10 rounded-xl bg-ds-surface-deep border border-ds-ink/16 px-3.5 text-sm font-medium text-ds-ink focus:outline-none focus:border-ds-ink/50"
                        />
                      </label>

                      <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold text-ds-ink/75">
                          보고 기간
                        </span>
                        <input
                          type="text"
                          value={draft.period}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, period: e.target.value }))
                          }
                          placeholder="2026.12.01 ~ 12.31"
                          className="h-9 rounded-xl bg-ds-surface-deep border border-ds-ink/16 px-3 text-xs text-ds-ink tabular-nums focus:outline-none focus:border-ds-ink/50"
                        />
                      </label>

                      <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold text-ds-ink/75">
                          프로젝트 / 업무명
                        </span>
                        <input
                          type="text"
                          value={draft.project}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, project: e.target.value }))
                          }
                          placeholder="예: 본부 정기 월간 실적 보고"
                          className="h-9 rounded-xl bg-ds-surface-deep border border-ds-ink/16 px-3 text-xs text-ds-ink focus:outline-none focus:border-ds-ink/50"
                        />
                      </label>

                      <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold text-ds-ink/75">
                          작성자
                        </span>
                        <input
                          type="text"
                          value={draft.author}
                          onChange={(e) =>
                            setDraft((p) => ({ ...p, author: e.target.value }))
                          }
                          className="h-9 rounded-xl bg-ds-surface-deep border border-ds-ink/16 px-3 text-xs text-ds-ink focus:outline-none focus:border-ds-ink/50"
                        />
                      </label>

                      <label className="flex flex-col gap-1.5">
                        <span className="text-xs font-semibold text-ds-ink/75">
                          소속 부서
                        </span>
                        <input
                          type="text"
                          value={draft.department}
                          onChange={(e) =>
                            setDraft((p) => ({
                              ...p,
                              department: e.target.value,
                            }))
                          }
                          className="h-9 rounded-xl bg-ds-surface-deep border border-ds-ink/16 px-3 text-xs text-ds-ink focus:outline-none focus:border-ds-ink/50"
                        />
                      </label>
                    </div>

                    {/* Executive Summary */}
                    <label className="flex flex-col gap-1.5">
                      <span className="text-xs font-semibold text-ds-ink/75">
                        핵심 요약
                      </span>
                      <textarea
                        rows={3}
                        value={draft.summary}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, summary: e.target.value }))
                        }
                        placeholder="이번 기간의 핵심 진행 현황과 성과를 간략히 정리하세요."
                        className="rounded-xl bg-ds-surface-deep border border-ds-ink/16 p-3 text-xs sm:text-sm leading-relaxed text-ds-ink placeholder:text-ds-ink/40 focus:outline-none focus:border-ds-ink/50 resize-none"
                      />
                    </label>

                    {/* Achievements Dynamic List */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-ds-ink/75">
                          금월 주요 실적
                        </span>
                        <button
                          type="button"
                          onClick={() => addListRow('achievements')}
                          className="text-xs font-semibold ds-accent-text hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>항목 추가</span>
                        </button>
                      </div>
                      <div className="flex flex-col gap-2">
                        {draft.achievements.map((item, idx) => (
                          <div key={`ach-${idx}`} className="flex items-center gap-2">
                            <span className="text-xs text-ds-ink/45 tabular-nums w-4 text-right shrink-0">
                              {idx + 1}.
                            </span>
                            <input
                              type="text"
                              value={item}
                              onChange={(e) =>
                                updateListField('achievements', idx, e.target.value)
                              }
                              placeholder="완료했거나 진행 중인 주요 업무를 입력하세요"
                              className="flex-1 h-9 rounded-xl bg-ds-surface-deep border border-ds-ink/16 px-3 text-xs text-ds-ink focus:outline-none focus:border-ds-ink/50"
                            />
                            <button
                              type="button"
                              onClick={() => removeListRow('achievements', idx)}
                              aria-label="실적 항목 삭제"
                              className="w-8 h-8 rounded-lg hover:bg-ds-ink/10 flex items-center justify-center text-ds-ink/45 hover:text-ds-ink cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Next Plans Dynamic List */}
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-ds-ink/75">
                          차월 추진 계획
                        </span>
                        <button
                          type="button"
                          onClick={() => addListRow('nextPlans')}
                          className="text-xs font-semibold ds-accent-text hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>항목 추가</span>
                        </button>
                      </div>
                      <div className="flex flex-col gap-2">
                        {draft.nextPlans.map((item, idx) => (
                          <div key={`plan-${idx}`} className="flex items-center gap-2">
                            <span className="text-xs text-ds-ink/45 tabular-nums w-4 text-right shrink-0">
                              {idx + 1}.
                            </span>
                            <input
                              type="text"
                              value={item}
                              onChange={(e) =>
                                updateListField('nextPlans', idx, e.target.value)
                              }
                              placeholder="다음 기간 예정된 업무 및 마일스톤을 입력하세요"
                              className="flex-1 h-9 rounded-xl bg-ds-surface-deep border border-ds-ink/16 px-3 text-xs text-ds-ink focus:outline-none focus:border-ds-ink/50"
                            />
                            <button
                              type="button"
                              onClick={() => removeListRow('nextPlans', idx)}
                              aria-label="계획 항목 삭제"
                              className="w-8 h-8 rounded-lg hover:bg-ds-ink/10 flex items-center justify-center text-ds-ink/45 hover:text-ds-ink cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Issues / Support Needed */}
                    <label className="flex flex-col gap-1.5 pb-6">
                      <span className="text-xs font-semibold text-ds-ink/75">
                        이슈 및 협조 요청 사항
                      </span>
                      <textarea
                        rows={2}
                        value={draft.issues}
                        onChange={(e) =>
                          setDraft((p) => ({ ...p, issues: e.target.value }))
                        }
                        placeholder="리스크, 지연 사유 또는 유관 부서 협조 필요 사항"
                        className="rounded-xl bg-ds-surface-deep border border-ds-ink/16 p-3 text-xs leading-relaxed text-ds-ink placeholder:text-ds-ink/40 focus:outline-none focus:border-ds-ink/50 resize-none"
                      />
                    </label>
                  </>
                )}
              </div>

              {/* Right Pane: Live Printed White-Paper Report Preview */}
              <div
                data-scroll-area
                className="hidden lg:flex lg:col-span-6 h-full overflow-y-auto mr-scroll ds-pane-results p-8 justify-center items-start"
              >
                {(() => {
                  const activeTemplate =
                    draft.type === 'weekly' && draft.templateId
                      ? getWeeklyTemplateById(draft.templateId)
                      : null;

                  return (
                    <article className="w-full max-w-[620px] min-h-[580px] rounded-xl bg-paper-soft text-paper-ink border border-paper-border shadow-lg p-8 flex flex-col gap-5">
                      {/* Dynamic HWP Template Header Styling */}
                      {activeTemplate?.layoutStyle === 'hs-cover' ? (
                        <div className="border-2 border-slate-800 rounded-sm p-4 flex flex-col gap-3">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex flex-col gap-1">
                              <span className="text-[10.5px] font-bold text-blue-700">
                                {activeTemplate.headerTitle}
                              </span>
                              <h2 className="font-display text-lg font-bold text-slate-900 tracking-tight">
                                {draft.title ||
                                  (draft.project
                                    ? `${draft.project} 주간보고`
                                    : '주간보고(차)')}
                              </h2>
                            </div>
                            {/* Classic Official HWP Approval Box */}
                            <div className="grid grid-cols-3 border border-slate-400 text-[9.5px] text-center shrink-0">
                              <div className="px-2 py-0.5 bg-slate-100 border-r border-b border-slate-400 font-semibold">
                                담당
                              </div>
                              <div className="px-2 py-0.5 bg-slate-100 border-r border-b border-slate-400 font-semibold">
                                검토
                              </div>
                              <div className="px-2 py-0.5 bg-slate-100 border-b border-slate-400 font-semibold">
                                승인
                              </div>
                              <div className="h-6 border-r border-slate-400 flex items-center justify-center text-slate-600">
                                {draft.author || '-'}
                              </div>
                              <div className="h-6 border-r border-slate-400" />
                              <div className="h-6" />
                            </div>
                          </div>
                          <div className="flex items-center justify-between text-[11px] text-slate-600 pt-2 border-t border-slate-200 tabular-nums">
                            <span>발행: {activeTemplate.issuer}</span>
                            <span>기간: {draft.period || '기간 미정'}</span>
                          </div>
                        </div>
                      ) : activeTemplate?.layoutStyle === 'pm-grid' ? (
                        <div className="border-t-4 border-blue-600 pt-4 pb-4 border-b border-slate-200 flex items-end justify-between gap-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-[10.5px] font-bold text-blue-600">
                              {activeTemplate.headerTitle} · {activeTemplate.issuer}
                            </span>
                            <h2 className="font-display text-xl font-bold text-slate-900 tracking-tight">
                              {draft.title ||
                                (draft.project
                                  ? `${draft.project} 주간보고`
                                  : '사업을 선택하세요')}
                            </h2>
                          </div>
                          <span className="text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                            {draft.period || '기간 미정'}
                          </span>
                        </div>
                      ) : (
                        <div className="border-b-2 border-slate-900 pb-4 flex items-end justify-between gap-4">
                          <div className="flex flex-col gap-1">
                            <span className="text-[11px] font-semibold text-slate-500">
                              {activeTemplate
                                ? `${activeTemplate.headerTitle} · ${activeTemplate.issuer}`
                                : draft.type === 'weekly'
                                  ? '주간 업무 보고서'
                                  : '월간 실적 보고서'}
                            </span>
                            <h2 className="font-display text-xl font-bold text-slate-900 tracking-tight">
                              {draft.title ||
                                (draft.project
                                  ? `${draft.project} 주간보고`
                                  : '사업과 양식을 선택하세요')}
                            </h2>
                          </div>
                          <span className="text-xs font-semibold text-slate-600 tabular-nums whitespace-nowrap">
                            {draft.period || '기간 미정'}
                          </span>
                        </div>
                      )}

                      {/* Metadata Grid */}
                      <div className="grid grid-cols-3 gap-3 pb-4 border-b border-slate-200 text-xs">
                        <div>
                          <div className="text-[10.5px] text-slate-500">
                            사업 / 프로젝트
                          </div>
                          <div
                            className={`font-semibold mt-0.5 ${
                              draft.project ? 'text-slate-900' : 'text-slate-400'
                            }`}
                          >
                            {draft.project || '미정'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10.5px] text-slate-500">작성자</div>
                          <div className="font-semibold text-slate-900 mt-0.5">
                            {draft.author || '-'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[10.5px] text-slate-500">
                            {draft.type === 'weekly' ? '적용 양식' : '소속'}
                          </div>
                          <div
                            className={`font-semibold mt-0.5 truncate ${
                              draft.type === 'weekly' && !activeTemplate
                                ? 'text-slate-400'
                                : 'text-slate-900'
                            }`}
                          >
                            {draft.type === 'weekly'
                              ? activeTemplate?.shortLabel || '미정'
                              : draft.department || '-'}
                          </div>
                        </div>
                      </div>

                      {/* Section 1: Summary */}
                      <section className="flex flex-col gap-2">
                        <h3 className="text-xs font-bold text-paper-ink">
                          01. 핵심 요약
                        </h3>
                        <p className="text-[13px] leading-relaxed text-paper-ink/80 whitespace-pre-wrap break-keep">
                          {draft.summary ||
                            '좌측 단계에서 사업·양식·기간을 선택하고 초안을 만들면 보고서 내용이 실시간으로 채워집니다.'}
                        </p>
                      </section>

                      {/* Section 2: Achievements */}
                      <section className="flex flex-col gap-2">
                        <h3 className="text-xs font-bold text-slate-900">
                          02. {draft.type === 'weekly' ? '금주' : '금월'} 주요 실적
                        </h3>
                        <ul className="flex flex-col gap-1.5 text-[13px] text-slate-700 list-disc pl-5">
                          {draft.achievements.filter((v) => v.trim()).length > 0 ? (
                            draft.achievements
                              .filter((v) => v.trim())
                              .map((item, idx) => (
                                <li key={`pv-a-${idx}`} className="leading-relaxed">
                                  {item}
                                </li>
                              ))
                          ) : (
                            <li className="text-slate-400">
                              초안을 생성하거나 실적을 입력하면 여기에 반영됩니다.
                            </li>
                          )}
                        </ul>
                      </section>

                      {/* Section 3: Next Plans */}
                      <section className="flex flex-col gap-2">
                        <h3 className="text-xs font-bold text-slate-900">
                          03. {draft.type === 'weekly' ? '차주' : '차월'} 추진 계획
                        </h3>
                        <ul className="flex flex-col gap-1.5 text-[13px] text-slate-700 list-disc pl-5">
                          {draft.nextPlans.filter((v) => v.trim()).length > 0 ? (
                            draft.nextPlans
                              .filter((v) => v.trim())
                              .map((item, idx) => (
                                <li key={`pv-p-${idx}`} className="leading-relaxed">
                                  {item}
                                </li>
                              ))
                          ) : (
                            <li className="text-slate-400">
                              초안을 생성하거나 계획을 입력하면 여기에 반영됩니다.
                            </li>
                          )}
                        </ul>
                      </section>

                      {/* Section 4: Issues & Reference Attachments Footer */}
                      <section className="flex flex-col gap-2 pt-4 border-t border-paper-border">
                        <h3 className="text-xs font-bold text-paper-ink">
                          04. 이슈 및 협조 요청 사항
                        </h3>
                        <p className="text-[12.5px] leading-relaxed text-paper-ink-muted whitespace-pre-wrap break-keep">
                          {draft.issues || '특이사항 없음'}
                        </p>

                        {draft.type === 'weekly' && draft.attachedFiles.length > 0 && (
                          <div className="mt-2 pt-2.5 border-t border-dashed border-slate-200 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-slate-500">
                            <span className="font-semibold text-slate-600">
                              초안 참고 자료 ({draft.attachedFiles.length}):
                            </span>
                            {draft.attachedFiles.map((f) => (
                              <span key={f.id} className="truncate max-w-[200px]">
                                {f.name}
                              </span>
                            ))}
                          </div>
                        )}
                      </section>
                    </article>
                  );
                })()}
              </div>
            </div>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );
};
