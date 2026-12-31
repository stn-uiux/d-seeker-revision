import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  File,
  FileSpreadsheet,
  FileText,
  Info,
  Presentation,
  RotateCcw,
  Search,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  ArchiveDocument,
  DocumentDeleteRequestRecord,
  DocumentDeleteRequestStatus,
  DocumentFileFormat,
} from '../types/bedroom';
import {
  canApproveDocumentDeleteRequests,
  DocumentViewerContext,
} from '../utils/documentAccess';
import { DeleteRequestActionResult } from '../utils/deleteRequestConcurrency';

type ManagementTab = 'my' | 'approval';
type StatusFilterKey = 'all' | DocumentDeleteRequestStatus;

interface DeleteRequestManagementPanelProps {
  requests: DocumentDeleteRequestRecord[];
  documents: ArchiveDocument[];
  viewerContext: DocumentViewerContext;
  onCancelRequest: (requestId: string) => DeleteRequestActionResult;
  onApproveRequest: (requestId: string) => DeleteRequestActionResult;
  onRejectRequest: (
    requestId: string,
    rejectReason: string
  ) => DeleteRequestActionResult;
  onBackToDocs: () => void;
  onActionFeedback?: (message: string) => void;
}

const STATUS_META: Record<
  DocumentDeleteRequestStatus,
  {
    label: string;
    badgeClass: string;
    dotClass: string;
    textAccentClass: string;
  }
> = {
  pending: {
    label: '승인 대기',
    badgeClass: 'ds-badge-warning',
    dotClass: 'bg-status-warning',
    textAccentClass: 'text-status-warning-text',
  },
  approved: {
    label: '승인 완료',
    badgeClass: 'ds-badge-success',
    dotClass: 'bg-status-success',
    textAccentClass: 'text-status-success-text',
  },
  rejected: {
    label: '반려',
    badgeClass: 'ds-badge-danger',
    dotClass: 'bg-status-danger',
    textAccentClass: 'text-status-danger-text',
  },
  cancelled: {
    label: '요청 취소',
    badgeClass:
      'bg-ds-ink/[0.08] text-ds-ink/75 border border-ds-border-subtle',
    dotClass: 'bg-ds-ink/45',
    textAccentClass: 'text-ds-ink/70',
  },
};

function renderFormatIcon(format?: DocumentFileFormat) {
  switch (format) {
    case 'XLSX':
      return <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />;
    case 'PPTX':
      return <Presentation className="w-3.5 h-3.5 shrink-0" />;
    case 'PDF':
    case 'HWP':
    case 'DOCX':
      return <FileText className="w-3.5 h-3.5 shrink-0" />;
    default:
      return <File className="w-3.5 h-3.5 shrink-0" />;
  }
}

function StatusBadge({ status }: { status: DocumentDeleteRequestStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${meta.badgeClass}`}
    >
      <span
        aria-hidden="true"
        className={`w-1.5 h-1.5 rounded-full shrink-0 ${meta.dotClass}`}
      />
      <span>{meta.label}</span>
    </span>
  );
}

export const DeleteRequestManagementPanel: React.FC<
  DeleteRequestManagementPanelProps
> = ({
  requests,
  documents,
  viewerContext,
  onCancelRequest,
  onApproveRequest,
  onRejectRequest,
  onBackToDocs,
  onActionFeedback,
}) => {
  const canApprove = canApproveDocumentDeleteRequests(viewerContext);

  const [activeTab, setActiveTab] = useState<ManagementTab>('my');
  const [statusFilter, setStatusFilter] = useState<StatusFilterKey>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Confirmation / detail modal targets
  const [cancelTarget, setCancelTarget] =
    useState<DocumentDeleteRequestRecord | null>(null);
  const [approveTarget, setApproveTarget] =
    useState<DocumentDeleteRequestRecord | null>(null);
  const [rejectTarget, setRejectTarget] =
    useState<DocumentDeleteRequestRecord | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [rejectReasonError, setRejectReasonError] = useState(false);
  const [inspectRejectTarget, setInspectRejectTarget] =
    useState<DocumentDeleteRequestRecord | null>(null);
  const [panelNotice, setPanelNotice] = useState<{
    tone: 'success' | 'warning';
    message: string;
  } | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const showPanelNotice = (
    message: string,
    tone: 'success' | 'warning' = 'success'
  ) => {
    setPanelNotice({ tone, message });
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setPanelNotice(null);
      noticeTimerRef.current = null;
    }, 4500);
    onActionFeedback?.(message);
  };

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  // If role changes and user loses approval authority while on approval tab, revert safely to 'my'
  useEffect(() => {
    if (!canApprove && activeTab === 'approval') {
      setActiveTab('my');
      setStatusFilter('all');
    }
  }, [canApprove, activeTab]);

  // Reset reject reason input whenever reject dialog opens/closes
  useEffect(() => {
    if (rejectTarget) {
      setRejectReasonInput('');
      setRejectReasonError(false);
    }
  }, [rejectTarget]);

  const docTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const d of documents) {
      map.set(d.id, d.title);
    }
    return map;
  }, [documents]);

  // Sort newest first by default
  const sortedRequests = useMemo(
    () => [...requests].sort((a, b) => b.requestedAtMs - a.requestedAtMs),
    [requests]
  );

  const myRequests = useMemo(
    () =>
      sortedRequests.filter(
        (req) =>
          req.requestedById === viewerContext.userId ||
          (!req.requestedById && req.requestedBy === viewerContext.userName)
      ),
    [sortedRequests, viewerContext.userId, viewerContext.userName]
  );

  // Approvers can review all requests under existing system management authority
  const approvableRequests = useMemo(
    () => (canApprove ? sortedRequests : []),
    [canApprove, sortedRequests]
  );

  const activeBaseList =
    activeTab === 'approval' && canApprove ? approvableRequests : myRequests;

  const statusCounts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    let cancelled = 0;
    for (const r of activeBaseList) {
      if (r.status === 'pending') pending += 1;
      else if (r.status === 'approved') approved += 1;
      else if (r.status === 'rejected') rejected += 1;
      else if (r.status === 'cancelled') cancelled += 1;
    }
    return {
      all: activeBaseList.length,
      pending,
      approved,
      rejected,
      cancelled,
    };
  }, [activeBaseList]);

  const myPendingCount = useMemo(
    () => myRequests.filter((r) => r.status === 'pending').length,
    [myRequests]
  );

  const approvalPendingCount = useMemo(
    () => approvableRequests.filter((r) => r.status === 'pending').length,
    [approvableRequests]
  );

  const filteredList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeBaseList.filter((req) => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false;
      if (!q) return true;
      const liveTitle = (docTitleMap.get(req.docId) ?? req.docTitle).toLowerCase();
      if (activeTab === 'approval') {
        return (
          liveTitle.includes(q) ||
          req.requestedBy.toLowerCase().includes(q) ||
          req.requesterDepartment.toLowerCase().includes(q) ||
          req.reason.toLowerCase().includes(q)
        );
      }
      return (
        liveTitle.includes(q) || req.reason.toLowerCase().includes(q)
      );
    });
  }, [activeBaseList, statusFilter, searchQuery, docTitleMap, activeTab]);

  const summaryItems: Array<{
    key: StatusFilterKey;
    label: string;
    count: number;
    dotClass: string;
  }> = [
    {
      key: 'all',
      label: '전체',
      count: statusCounts.all,
      dotClass: 'bg-ds-accent',
    },
    {
      key: 'pending',
      label: '승인 대기',
      count: statusCounts.pending,
      dotClass: STATUS_META.pending.dotClass,
    },
    {
      key: 'approved',
      label: '승인 완료',
      count: statusCounts.approved,
      dotClass: STATUS_META.approved.dotClass,
    },
    {
      key: 'rejected',
      label: '반려',
      count: statusCounts.rejected,
      dotClass: STATUS_META.rejected.dotClass,
    },
    {
      key: 'cancelled',
      label: '요청 취소',
      count: statusCounts.cancelled,
      dotClass: STATUS_META.cancelled.dotClass,
    },
  ];

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    const result = onCancelRequest(cancelTarget.id);
    setCancelTarget(null);
    if (!result.ok) {
      showPanelNotice(result.message, 'warning');
      return;
    }
    showPanelNotice(
      '삭제 요청이 취소되었습니다. 원본 문서는 그대로 유지됩니다.',
      'success'
    );
  };

  const handleConfirmApprove = () => {
    if (!approveTarget) return;
    const result = onApproveRequest(approveTarget.id);
    setApproveTarget(null);
    if (!result.ok) {
      showPanelNotice(result.message, 'warning');
      return;
    }
    showPanelNotice('문서 삭제 요청이 승인 완료 처리되었습니다.', 'success');
  };

  const handleConfirmReject = () => {
    if (!rejectTarget) return;
    const trimmed = rejectReasonInput.trim();
    if (!trimmed) {
      setRejectReasonError(true);
      return;
    }
    const result = onRejectRequest(rejectTarget.id, trimmed);
    setRejectTarget(null);
    if (!result.ok) {
      showPanelNotice(result.message, 'warning');
      return;
    }
    showPanelNotice('문서 삭제 요청이 반려 처리되었습니다.', 'success');
  };

  return (
    <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
      {/* Sub-header: Tabs + Back to Docs + Policy Badge */}
      <div className="px-3.5 sm:px-5 py-2.5 sm:py-3 border-b border-ds-border-subtle flex flex-wrap items-center justify-between gap-2.5 shrink-0">
        <div className="flex items-center gap-2 min-w-0 flex-wrap">
          <button
            type="button"
            onClick={onBackToDocs}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-ds-ink/[0.07] hover:bg-ds-ink/[0.14] border border-ds-ink/12 text-xs font-medium text-ds-ink/85 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>문서 목록</span>
          </button>

          {/* Tabs — semantic active styling so count badges remain crisp and legible */}
          <div
            role="tablist"
            aria-label="삭제 요청 관리 탭"
            className="inline-flex items-center gap-1 p-1 rounded-xl bg-ds-ink/[0.05] border border-ds-border-subtle"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'my'}
              onClick={() => {
                setActiveTab('my');
                setStatusFilter('all');
                setSearchQuery('');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                activeTab === 'my'
                  ? 'ds-surface-card-active border-ds-accent/40 text-ds-ink shadow-xs'
                  : 'border-transparent text-ds-ink/65 hover:text-ds-ink hover:bg-ds-ink/[0.08]'
              }`}
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>내 삭제 요청</span>
              {myPendingCount > 0 && (
                <span className="min-w-[18px] h-[18px] px-1 rounded-full ds-badge-warning text-[10px] font-bold tabular-nums inline-flex items-center justify-center">
                  {myPendingCount}
                </span>
              )}
            </button>

            {canApprove && (
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'approval'}
                onClick={() => {
                  setActiveTab('approval');
                  setStatusFilter('all');
                  setSearchQuery('');
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer border ${
                  activeTab === 'approval'
                    ? 'ds-surface-card-active border-ds-accent/40 text-ds-ink shadow-xs'
                    : 'border-transparent text-ds-ink/65 hover:text-ds-ink hover:bg-ds-ink/[0.08]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>승인 관리</span>
                {approvalPendingCount > 0 && (
                  <span className="min-w-[18px] h-[18px] px-1 rounded-full ds-badge-danger text-[10px] font-bold tabular-nums inline-flex items-center justify-center">
                    {approvalPendingCount}
                  </span>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Search Input */}
        <div className="flex items-center gap-1.5 px-2.5 h-8 sm:h-9 w-full sm:w-[240px] rounded-xl ds-input">
          <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              activeTab === 'approval'
                ? '문서명, 요청자, 부서 검색'
                : '문서명 또는 요청 사유 검색'
            }
            aria-label="삭제 요청 검색"
            className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="검색어 지우기"
              className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Inline Action / Concurrency Conflict Feedback Banner */}
      {panelNotice && (
        <div
          role="status"
          aria-live="polite"
          className={`mx-3.5 sm:mx-5 mt-2.5 px-3 py-2 rounded-xl border text-xs font-medium flex items-center justify-between gap-2 shrink-0 ${
            panelNotice.tone === 'warning'
              ? 'bg-status-warning-soft border-status-warning/35 text-status-warning-text'
              : 'bg-status-success-soft border-status-success/35 text-status-success-text'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 min-w-0">
            {panelNotice.tone === 'warning' ? (
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">{panelNotice.message}</span>
          </span>
          <button
            type="button"
            onClick={() => setPanelNotice(null)}
            aria-label="안내 닫기"
            className="p-0.5 rounded hover:bg-ds-ink/10 shrink-0 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Scrollable Body */}
      <div
        data-scroll-area
        className="flex-1 min-h-0 overflow-y-auto mr-scroll flex flex-col"
      >
        {/* Compact Status Filter Strip (replaces bloated 5-card AI KPI grid) */}
        <div className="px-3.5 sm:px-5 py-2.5 border-b border-ds-border-subtle flex flex-wrap items-center justify-between gap-2 shrink-0 bg-ds-ink/[0.015]">
          <div
            role="group"
            aria-label="삭제 요청 상태 필터"
            className="flex flex-wrap items-center gap-1.5"
          >
            {summaryItems.map((item) => {
              const isSelected = statusFilter === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() =>
                    setStatusFilter((prev) =>
                      prev === item.key ? 'all' : item.key
                    )
                  }
                  aria-pressed={isSelected}
                  className={`h-7 px-2.5 rounded-lg text-[11.5px] inline-flex items-center gap-1.5 border transition-colors cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? 'ds-surface-card-active border-ds-accent/40 text-ds-ink font-semibold'
                      : 'bg-ds-ink/[0.04] border-ds-border-subtle text-ds-ink/75 hover:bg-ds-ink/[0.1] hover:text-ds-ink font-medium'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${item.dotClass}`}
                  />
                  <span>{item.label}</span>
                  <span className="text-[11px] font-bold tabular-nums opacity-85">
                    {item.count}
                  </span>
                </button>
              );
            })}
          </div>

          <span className="hidden xl:inline-flex items-center gap-1 text-[11px] text-ds-ink/50">
            <Info className="w-3 h-3 shrink-0" />
            <span>
              {activeTab === 'approval'
                ? '승인 완료 시 상태만 기록되며 원본 파일은 유지됩니다.'
                : '승인 대기 중인 본인 요청만 취소할 수 있습니다.'}
            </span>
          </span>
        </div>

        {/* Request List: Flat Full-Bleed Desktop Table (zero horizontal clipping) + Mobile Cards */}
        {filteredList.length > 0 ? (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block w-full flex-1">
              <div className="w-full overflow-x-auto mr-scroll">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-ds-border-subtle bg-ds-ink/[0.025] text-[11px] font-semibold text-ds-ink/60">
                      <th className="py-2.5 pl-5 pr-2.5 w-[26%]">문서명</th>
                      {activeTab === 'approval' && (
                        <>
                          <th className="py-2.5 px-2.5 whitespace-nowrap">요청자</th>
                          <th className="py-2.5 px-2.5 whitespace-nowrap">부서</th>
                        </>
                      )}
                      <th className="py-2.5 px-2.5">
                        {activeTab === 'approval' ? '요청 사유' : '삭제 요청 사유'}
                      </th>
                      <th className="py-2.5 px-2.5 whitespace-nowrap">요청일</th>
                      {activeTab === 'my' && (
                        <th className="py-2.5 px-2.5 whitespace-nowrap">처리일</th>
                      )}
                      <th className="py-2.5 px-2.5 whitespace-nowrap">상태</th>
                      <th className="py-2.5 pl-2.5 pr-5 text-right whitespace-nowrap">
                        관리
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ds-border-subtle">
                    {filteredList.map((req) => {
                      const liveTitle = docTitleMap.get(req.docId) ?? req.docTitle;
                      const canCancelThis =
                        activeTab === 'my' &&
                        req.status === 'pending' &&
                        req.requestedById === viewerContext.userId;

                      return (
                        <tr
                          key={req.id}
                          className="hover:bg-ds-ink/[0.04] transition-colors align-top"
                        >
                          {/* 문서명 */}
                          <td className="py-3 pl-5 pr-2.5">
                            <div className="flex items-start gap-2 min-w-0">
                              <span className="text-ds-ink/50 shrink-0 mt-0.5">
                                {renderFormatIcon(req.docFileFormat)}
                              </span>
                              <div className="min-w-0">
                                <div className="font-semibold text-ds-ink leading-snug line-clamp-2 break-keep">
                                  {liveTitle}
                                </div>
                                {req.docProject && (
                                  <div className="text-[11px] text-ds-ink/50 truncate mt-0.5">
                                    {req.docProject}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* 승인 관리: 요청자 / 부서 */}
                          {activeTab === 'approval' && (
                            <>
                              <td className="py-3 px-2.5 whitespace-nowrap font-medium text-ds-ink/88">
                                {req.requestedBy}
                              </td>
                              <td className="py-3 px-2.5 whitespace-nowrap text-ds-ink/70">
                                {req.requesterDepartment}
                              </td>
                            </>
                          )}

                          {/* 삭제 요청 사유 (+ 반려 사유 요약) */}
                          <td className="py-3 px-2.5">
                            <p className="text-ds-ink/82 leading-relaxed line-clamp-2 break-keep">
                              {req.reason}
                            </p>
                            {req.status === 'rejected' && req.rejectReason && (
                              <button
                                type="button"
                                onClick={() => setInspectRejectTarget(req)}
                                className="mt-1 inline-flex items-start gap-1 text-[11px] text-status-danger-text hover:underline text-left cursor-pointer"
                              >
                                <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                                <span className="line-clamp-1">
                                  반려 사유: {req.rejectReason}
                                </span>
                              </button>
                            )}
                          </td>

                          {/* 요청일 */}
                          <td className="py-3 px-2.5 whitespace-nowrap tabular-nums text-[11.5px] text-ds-ink/68">
                            {req.requestedAt}
                          </td>

                          {/* 처리일 (내 삭제 요청 탭) */}
                          {activeTab === 'my' && (
                            <td className="py-3 px-2.5 whitespace-nowrap tabular-nums text-[11.5px] text-ds-ink/62">
                              {req.processedAt ? (
                                <div>
                                  <div>{req.processedAt}</div>
                                  {req.processedBy && (
                                    <div className="text-[10.5px] text-ds-ink/48 mt-0.5">
                                      처리: {req.processedBy}
                                    </div>
                                  )}
                                </div>
                              ) : (
                                <span className="text-ds-ink/38">-</span>
                              )}
                            </td>
                          )}

                          {/* 상태 */}
                          <td className="py-3 px-2.5 whitespace-nowrap">
                            <StatusBadge status={req.status} />
                          </td>

                          {/* 관리 */}
                          <td className="py-3 pl-2.5 pr-5 text-right whitespace-nowrap">
                            {activeTab === 'my' ? (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {canCancelThis && (
                                  <button
                                    type="button"
                                    onClick={() => setCancelTarget(req)}
                                    className="px-2.5 py-1.5 rounded-lg bg-ds-ink/[0.08] hover:bg-ds-ink/[0.16] border border-ds-ink/15 text-[11px] font-semibold text-ds-ink transition-colors cursor-pointer inline-flex items-center gap-1"
                                  >
                                    <RotateCcw className="w-3 h-3" />
                                    <span>요청 취소</span>
                                  </button>
                                )}
                                {req.status === 'rejected' && req.rejectReason && (
                                  <button
                                    type="button"
                                    onClick={() => setInspectRejectTarget(req)}
                                    className="px-2.5 py-1.5 rounded-lg ds-badge-danger hover:opacity-90 text-[11px] font-semibold transition-opacity cursor-pointer inline-flex items-center gap-1"
                                  >
                                    <Info className="w-3 h-3" />
                                    <span>반려 사유</span>
                                  </button>
                                )}
                                {!canCancelThis &&
                                  !(req.status === 'rejected' && req.rejectReason) && (
                                    <span className="text-[11px] text-ds-ink/40">-</span>
                                  )}
                              </div>
                            ) : (
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {req.status === 'pending' && canApprove ? (
                                  <>
                                    <button
                                      type="button"
                                      onClick={() => setApproveTarget(req)}
                                      className="px-2.5 py-1.5 rounded-lg ds-btn-accent text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                                    >
                                      <Check className="w-3 h-3" />
                                      <span>승인</span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setRejectTarget(req)}
                                      className="px-2.5 py-1.5 rounded-lg ds-btn-danger-solid text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                                    >
                                      <Ban className="w-3 h-3" />
                                      <span>반려</span>
                                    </button>
                                  </>
                                ) : req.status === 'rejected' && req.rejectReason ? (
                                  <button
                                    type="button"
                                    onClick={() => setInspectRejectTarget(req)}
                                    className="px-2.5 py-1.5 rounded-lg ds-badge-danger hover:opacity-90 text-[11px] font-semibold transition-opacity cursor-pointer inline-flex items-center gap-1"
                                  >
                                    <Info className="w-3 h-3" />
                                    <span>반려 사유</span>
                                  </button>
                                ) : (
                                  <span className="text-[11px] text-ds-ink/50 tabular-nums">
                                    {req.processedAt ?? '-'}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden space-y-2.5">
              {filteredList.map((req) => {
                const liveTitle = docTitleMap.get(req.docId) ?? req.docTitle;
                const canCancelThis =
                  activeTab === 'my' &&
                  req.status === 'pending' &&
                  req.requestedById === viewerContext.userId;

                return (
                  <div
                    key={req.id}
                    className="rounded-2xl ds-card border border-ds-border-subtle p-3.5 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-[13px] text-ds-ink leading-snug">
                          {liveTitle}
                        </div>
                        {activeTab === 'approval' && (
                          <div className="text-[11px] text-ds-ink/60 mt-0.5">
                            {req.requestedBy} · {req.requesterDepartment}
                            {req.requesterTeam ? ` (${req.requesterTeam})` : ''}
                          </div>
                        )}
                      </div>
                      <StatusBadge status={req.status} />
                    </div>

                    <p className="text-xs text-ds-ink/80 leading-relaxed bg-ds-ink/[0.04] rounded-xl px-3 py-2 border border-ds-ink/8">
                      {req.reason}
                    </p>

                    {req.status === 'rejected' && req.rejectReason && (
                      <div className="text-[11.5px] text-status-danger-text bg-status-danger-soft border border-status-danger/25 rounded-xl px-3 py-2">
                        <strong className="font-semibold">반려 사유:</strong>{' '}
                        {req.rejectReason}
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1 text-[11px] text-ds-ink/55 tabular-nums">
                      <div>
                        <span>요청 {req.requestedAt}</span>
                        {req.processedAt && (
                          <span className="ml-2">· 처리 {req.processedAt}</span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        {canCancelThis && (
                          <button
                            type="button"
                            onClick={() => setCancelTarget(req)}
                            className="px-2.5 py-1 rounded-lg bg-ds-ink/[0.08] border border-ds-ink/15 text-[11px] font-semibold text-ds-ink cursor-pointer"
                          >
                            요청 취소
                          </button>
                        )}
                        {activeTab === 'approval' &&
                          req.status === 'pending' &&
                          canApprove && (
                            <>
                              <button
                                type="button"
                                onClick={() => setApproveTarget(req)}
                                className="px-2.5 py-1 rounded-lg ds-btn-accent text-[11px] font-semibold cursor-pointer"
                              >
                                승인
                              </button>
                              <button
                                type="button"
                                onClick={() => setRejectTarget(req)}
                                className="px-2.5 py-1 rounded-lg ds-btn-danger-solid text-[11px] font-semibold cursor-pointer"
                              >
                                반려
                              </button>
                            </>
                          )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-dashed border-ds-ink/16 py-12 px-4 text-center space-y-2">
            <div className="w-11 h-11 rounded-2xl bg-ds-ink/[0.06] border border-ds-ink/10 flex items-center justify-center mx-auto text-ds-ink/45">
              <Trash2 className="w-5 h-5" />
            </div>
            <p className="text-sm font-semibold text-ds-ink/82">
              {searchQuery || statusFilter !== 'all'
                ? '조건에 맞는 삭제 요청이 없습니다.'
                : activeTab === 'approval'
                  ? '처리할 삭제 요청 내역이 없습니다.'
                  : '등록한 문서 삭제 요청 내역이 없습니다.'}
            </p>
            <p className="text-xs text-ds-ink/52">
              {searchQuery || statusFilter !== 'all'
                ? '검색어 또는 상태 필터를 초기화해 전체 내역을 확인해 보세요.'
                : '문서 카드나 리스트의 관리 메뉴(⋮)에서 삭제 요청을 접수할 수 있습니다.'}
            </p>
            {(searchQuery || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                }}
                className="mt-2 px-3 py-1.5 rounded-xl ds-btn-soft text-xs font-semibold cursor-pointer"
              >
                필터 초기화
              </button>
            )}
          </div>
        )}
      </div>

      {/* ==================== 1. CANCEL REQUEST CONFIRMATION MODAL ==================== */}
      <AnimatePresence>
        {cancelTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setCancelTarget(null)}
            className="fixed inset-0 z-[230] ds-modal-scrim flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="삭제 요청 취소 확인"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl ds-modal-shell border border-ds-border shadow-2xl p-5 space-y-4 text-ds-ink"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl ds-badge-warning flex items-center justify-center shrink-0">
                    <RotateCcw className="w-4.5 h-4.5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ds-ink">
                      삭제 요청을 취소하시겠습니까?
                    </h3>
                    <p className="text-[11.5px] text-ds-ink/60 mt-0.5">
                      원본 문서는 유지되며 취소 이력이 남습니다.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  aria-label="닫기"
                  className="w-7 h-7 rounded-lg hover:bg-ds-ink/12 flex items-center justify-center text-ds-ink/60 hover:text-ds-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-ds-ink/[0.05] border border-ds-ink/10 p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-ds-ink">
                  {docTitleMap.get(cancelTarget.docId) ?? cancelTarget.docTitle}
                </div>
                <div className="text-ds-ink/70 leading-relaxed">
                  요청 사유: {cancelTarget.reason}
                </div>
                <div className="text-[11px] text-ds-ink/50 tabular-nums">
                  요청일: {cancelTarget.requestedAt}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setCancelTarget(null)}
                  className="px-3.5 py-2 rounded-xl bg-ds-ink/[0.08] hover:bg-ds-ink/[0.15] text-xs font-semibold text-ds-ink cursor-pointer transition-colors"
                >
                  닫기
                </button>
                <button
                  type="button"
                  onClick={handleConfirmCancel}
                  className="px-3.5 py-2 rounded-xl ds-btn-accent text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>요청 취소 확정</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== 2. APPROVE REQUEST CONFIRMATION MODAL ==================== */}
      <AnimatePresence>
        {approveTarget && canApprove && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setApproveTarget(null)}
            className="fixed inset-0 z-[230] ds-modal-scrim flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="삭제 요청 승인 확인"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl ds-modal-shell border border-ds-border shadow-2xl p-5 space-y-4 text-ds-ink"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl ds-badge-success flex items-center justify-center shrink-0">
                    <CheckCircle2 className="w-4.5 h-4.5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ds-ink">
                      삭제 요청을 승인하시겠습니까?
                    </h3>
                    <p className="text-[11.5px] text-ds-ink/60 mt-0.5">
                      승인 완료로 기록되며 실제 원본 파일은 즉시 영구 삭제되지 않습니다.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setApproveTarget(null)}
                  aria-label="닫기"
                  className="w-7 h-7 rounded-lg hover:bg-ds-ink/12 flex items-center justify-center text-ds-ink/60 hover:text-ds-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-ds-ink/[0.05] border border-ds-ink/10 p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-ds-ink">
                  {docTitleMap.get(approveTarget.docId) ?? approveTarget.docTitle}
                </div>
                <div className="text-ds-ink/70">
                  요청자: {approveTarget.requestedBy} ({approveTarget.requesterDepartment})
                </div>
                <div className="text-ds-ink/75 leading-relaxed">
                  요청 사유: {approveTarget.reason}
                </div>
                <div className="text-[11px] text-ds-ink/50 tabular-nums">
                  요청일: {approveTarget.requestedAt}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setApproveTarget(null)}
                  className="px-3.5 py-2 rounded-xl bg-ds-ink/[0.08] hover:bg-ds-ink/[0.15] text-xs font-semibold text-ds-ink cursor-pointer transition-colors"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleConfirmApprove}
                  className="px-3.5 py-2 rounded-xl ds-btn-accent text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>승인 확정</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== 3. REJECT REQUEST MODAL (MANDATORY REASON) ==================== */}
      <AnimatePresence>
        {rejectTarget && canApprove && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setRejectTarget(null)}
            className="fixed inset-0 z-[230] ds-modal-scrim flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="삭제 요청 반려 확인"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl ds-modal-shell border border-ds-border shadow-2xl p-5 space-y-4 text-ds-ink"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl ds-badge-danger flex items-center justify-center shrink-0">
                    <XCircle className="w-4.5 h-4.5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ds-ink">
                      삭제 요청을 반려하시겠습니까?
                    </h3>
                    <p className="text-[11.5px] text-ds-ink/60 mt-0.5">
                      반려 사유는 요청자가 확인할 수 있도록 필수 입력해야 합니다.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  aria-label="닫기"
                  className="w-7 h-7 rounded-lg hover:bg-ds-ink/12 flex items-center justify-center text-ds-ink/60 hover:text-ds-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-ds-ink/[0.05] border border-ds-ink/10 p-3 space-y-1 text-xs">
                <div className="font-semibold text-ds-ink">
                  {docTitleMap.get(rejectTarget.docId) ?? rejectTarget.docTitle}
                </div>
                <div className="text-ds-ink/65">
                  요청자: {rejectTarget.requestedBy} ({rejectTarget.requesterDepartment})
                </div>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="delete-reject-reason"
                  className="block text-xs font-semibold text-ds-ink/85"
                >
                  반려 사유 <span className="text-status-danger-text">*</span>
                </label>
                <textarea
                  id="delete-reject-reason"
                  rows={3}
                  value={rejectReasonInput}
                  onChange={(e) => {
                    setRejectReasonInput(e.target.value);
                    if (rejectReasonError && e.target.value.trim()) {
                      setRejectReasonError(false);
                    }
                  }}
                  placeholder="예: 법정 보존 기한 내 감사 대상 문서로 삭제할 수 없습니다."
                  className={`w-full rounded-xl ds-input p-3 text-xs text-ds-ink placeholder:text-ds-ink/42 focus:outline-none resize-none ${
                    rejectReasonError ? 'border-status-danger-border ring-1 ring-status-danger' : ''
                  }`}
                />
                {rejectReasonError && (
                  <p className="text-[11px] text-status-danger-text">
                    반려 사유를 입력해 주세요.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setRejectTarget(null)}
                  className="px-3.5 py-2 rounded-xl bg-ds-ink/[0.08] hover:bg-ds-ink/[0.15] text-xs font-semibold text-ds-ink cursor-pointer transition-colors"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={handleConfirmReject}
                  disabled={!rejectReasonInput.trim()}
                  className="px-3.5 py-2 rounded-xl ds-btn-danger-solid disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold cursor-pointer inline-flex items-center gap-1.5"
                >
                  <Ban className="w-3.5 h-3.5" />
                  <span>반려 확정</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ==================== 4. REJECT REASON DETAIL MODAL ==================== */}
      <AnimatePresence>
        {inspectRejectTarget && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInspectRejectTarget(null)}
            className="fixed inset-0 z-[230] ds-modal-scrim flex items-center justify-center p-4"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="반려 사유 상세"
              initial={{ opacity: 0, scale: 0.95, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 10 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl ds-modal-shell border border-ds-border shadow-2xl p-5 space-y-4 text-ds-ink"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="w-9 h-9 rounded-xl ds-badge-danger flex items-center justify-center shrink-0">
                    <AlertTriangle className="w-4.5 h-4.5" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ds-ink">
                      반려 사유 확인
                    </h3>
                    <p className="text-[11.5px] text-ds-ink/60 mt-0.5">
                      승인 권한자가 입력한 반려 사유입니다.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectRejectTarget(null)}
                  aria-label="닫기"
                  className="w-7 h-7 rounded-lg hover:bg-ds-ink/12 flex items-center justify-center text-ds-ink/60 hover:text-ds-ink cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl bg-ds-ink/[0.05] border border-ds-ink/10 p-3 space-y-1.5 text-xs">
                <div className="font-semibold text-ds-ink">
                  {docTitleMap.get(inspectRejectTarget.docId) ??
                    inspectRejectTarget.docTitle}
                </div>
                <div className="text-ds-ink/65">
                  원래 요청 사유: {inspectRejectTarget.reason}
                </div>
              </div>

              <div className="rounded-xl bg-status-danger-soft border border-status-danger/30 p-3.5 space-y-1.5 text-xs">
                <div className="text-[11px] font-semibold text-status-danger-text flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" />
                  <span>
                    반려 사유
                    {inspectRejectTarget.processedBy
                      ? ` · 처리자 ${inspectRejectTarget.processedBy}`
                      : ''}
                    {inspectRejectTarget.processedAt
                      ? ` (${inspectRejectTarget.processedAt})`
                      : ''}
                  </span>
                </div>
                <p className="text-ds-ink leading-relaxed whitespace-pre-wrap">
                  {inspectRejectTarget.rejectReason}
                </p>
              </div>

              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setInspectRejectTarget(null)}
                  className="px-4 py-2 rounded-xl ds-btn-solid text-xs font-semibold cursor-pointer"
                >
                  확인
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
