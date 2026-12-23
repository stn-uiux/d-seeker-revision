import React, { useEffect, useMemo } from 'react';
import { ChevronRight, Clock, FileText, X } from 'lucide-react';
import { ArchiveDocument, PermissionLevelId } from '../types/bedroom';
import {
  canUserAccessDocument,
  DocumentViewerContext,
} from '../utils/documentAccess';

interface RecentDocumentsModalProps {
  isOpen: boolean;
  documents: ArchiveDocument[];
  permissionLevel: PermissionLevelId;
  viewerContext?: DocumentViewerContext;
  onSelectDocumentById: (docId: string) => void;
  onClose: () => void;
}

export const RecentDocumentsModal: React.FC<RecentDocumentsModalProps> = ({
  isOpen,
  documents,
  permissionLevel,
  viewerContext,
  onSelectDocumentById,
  onClose,
}) => {
  const recentDocs = useMemo(() => {
    return documents
      .filter((doc) =>
        viewerContext
          ? canUserAccessDocument(doc, viewerContext)
          : doc.minPermission <= permissionLevel
      )
      .map((doc, idx) => ({ doc, idx }))
      .sort((a, b) => {
        const dateCmp = b.doc.date.localeCompare(a.doc.date);
        return dateCmp !== 0 ? dateCmp : a.idx - b.idx;
      })
      .slice(0, 5)
      .map((entry) => entry.doc);
  }, [documents, permissionLevel, viewerContext]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      data-ui-chrome
      role="dialog"
      aria-modal="true"
      aria-labelledby="recent-docs-modal-title"
      className="fixed inset-0 z-[120] ds-modal-scrim flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="mr-glass-card w-[min(480px,94vw)] max-h-[80dvh] rounded-3xl p-5 text-ds-ink flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Clock className="w-4 h-4 ds-accent-icon shrink-0" />
            <h2
              id="recent-docs-modal-title"
              className="font-display text-base font-semibold truncate"
            >
              최근 등록 문서
            </h2>
            <span className="text-[11px] font-medium text-ds-ink/55 tabular-nums shrink-0">
              최대 5건
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="최근 등록 문서 닫기"
            className="p-1.5 rounded-full hover:bg-ds-ink/12 text-ds-ink/65 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto mr-scroll flex flex-col gap-2 pr-0.5">
          {recentDocs.length > 0 ? (
            recentDocs.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => onSelectDocumentById(doc.id)}
                className="w-full rounded-xl ds-surface-card px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer group"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="w-8 h-8 rounded-lg ds-accent-badge flex items-center justify-center shrink-0">
                    <FileText className="w-3.5 h-3.5" />
                  </span>
                  <span
                    title={doc.title}
                    className="text-xs font-semibold text-ds-ink/90 group-hover:text-ds-ink truncate block min-w-0 flex-1"
                  >
                    {doc.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] text-ds-ink/60 tabular-nums whitespace-nowrap">
                    {doc.date}
                  </span>
                  <ChevronRight className="w-3.5 h-3.5 text-ds-ink/40 group-hover:text-ds-ink/85 group-hover:translate-x-0.5 transition-all" />
                </div>
              </button>
            ))
          ) : (
            <div className="rounded-xl ds-surface-deep px-4 py-8 text-center flex flex-col items-center gap-2">
              <FileText className="w-5 h-5 text-ds-ink/40" />
              <p className="text-xs text-ds-ink/65">
                현재 권한으로 열람 가능한 최근 등록 문서가 없습니다.
              </p>
            </div>
          )}
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="ds-btn-solid px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};
