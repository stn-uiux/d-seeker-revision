import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertTriangle,
  Building2,
  Check,
  FileText,
  FolderKanban,
  FolderPlus,
  Lock,
  MoreVertical,
  Pencil,
  Search,
  Shield,
  Trash2,
  UserCheck,
  UserX,
  X,
} from 'lucide-react';
import {
  ArchiveDocument,
  CustomFolderNode,
  DOCUMENT_TYPES,
  DocumentVisibilityScope,
  getDocumentTypes,
} from '../types/bedroom';
import {
  makeDeptScopeId,
  makeTeamScopeId,
  ORG_DEPARTMENT_TREE,
  UserItem,
} from '../data/users';
import { matchesProjectQuery, ProjectItem } from '../data/projects';
import {
  DOCUMENT_VISIBILITY_MAP,
  DOCUMENT_VISIBILITY_OPTIONS,
  DocumentViewerContext,
  getDocumentManagementCapabilities,
  inferDocumentVisibilityScope,
  isDocumentOwner,
  isUserCoveredByDefaultScope,
} from '../utils/documentAccess';

/* ============================================================================
   1. PER-DOCUMENT MANAGEMENT ACTION MENU (⋮) — SHARED BY LIST & CARD VIEWS
   ============================================================================ */
interface DocumentActionMenuProps {
  doc: ArchiveDocument;
  viewer: DocumentViewerContext;
  onEditInfo: (doc: ArchiveDocument) => void;
  onManageScope: (doc: ArchiveDocument) => void;
  onAddToUserFolder: (doc: ArchiveDocument) => void;
  onRequestDelete: (doc: ArchiveDocument) => void;
  size?: 'sm' | 'md';
}

export const DocumentActionMenu: React.FC<DocumentActionMenuProps> = ({
  doc,
  viewer,
  onEditInfo,
  onManageScope,
  onAddToUserFolder,
  onRequestDelete,
  size = 'md',
}) => {
  const [open, setOpen] = useState(false);
  const [menuPos, setMenuPos] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  const capabilities = useMemo(
    () => getDocumentManagementCapabilities(doc, viewer),
    [doc, viewer]
  );

  const isPendingDelete = doc.deleteRequest?.status === 'pending';
  const isApprovedDelete = doc.deleteRequest?.status === 'approved';
  const isDeleteLocked = isPendingDelete || isApprovedDelete;

  const openMenu = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (open) {
      setOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) {
      const menuW = 196;
      const menuH = 188;
      const left = Math.max(
        10,
        Math.min(rect.right - menuW, window.innerWidth - menuW - 10)
      );
      const openAbove = rect.bottom + menuH + 10 > window.innerHeight;
      const top = openAbove
        ? Math.max(10, rect.top - menuH - 6)
        : Math.min(rect.bottom + 6, window.innerHeight - menuH - 10);
      setMenuPos({ top, left });
    }
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent | PointerEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      setOpen(false);
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
      }
    };
    const handleScroll = () => setOpen(false);

    window.addEventListener('pointerdown', handleOutside, true);
    window.addEventListener('keydown', handleKey, true);
    window.addEventListener('scroll', handleScroll, true);
    window.addEventListener('resize', handleScroll);
    return () => {
      window.removeEventListener('pointerdown', handleOutside, true);
      window.removeEventListener('keydown', handleKey, true);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('resize', handleScroll);
    };
  }, [open]);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={openMenu}
        aria-label={`${doc.title} 관리 메뉴`}
        aria-haspopup="menu"
        aria-expanded={open}
        title="문서 관리"
        className={`${
          size === 'sm' ? 'w-7 h-7 rounded-lg' : 'w-7 h-7 rounded-lg'
        } flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
          open
            ? 'bg-ds-ink/16 text-ds-ink'
            : 'text-ds-ink/55 hover:text-ds-ink hover:bg-ds-ink/12'
        }`}
      >
        <MoreVertical className="w-3.5 h-3.5" />
      </button>

      {open &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            ref={menuRef}
            role="menu"
            data-ui-chrome
            onClick={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            style={{ top: menuPos.top, left: menuPos.left }}
            className="fixed z-[230] w-[196px] rounded-xl ds-modal-shell border border-ds-ink/18 shadow-2xl p-1.5 text-ds-ink flex flex-col gap-0.5"
          >
            {/* 1. 문서 정보 수정 */}
            <button
              type="button"
              role="menuitem"
              disabled={!capabilities.canEditInfo}
              title={
                capabilities.canEditInfo
                  ? '문서명, 문서 유형, 프로젝트를 수정합니다'
                  : capabilities.deniedReason
              }
              onClick={() => {
                setOpen(false);
                if (capabilities.canEditInfo) onEditInfo(doc);
              }}
              className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                capabilities.canEditInfo
                  ? 'text-ds-ink hover:bg-ds-ink/10 cursor-pointer'
                  : 'text-ds-ink/35 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Pencil className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">문서 정보 수정</span>
              </span>
              {!capabilities.canEditInfo && (
                <Lock className="w-3 h-3 shrink-0 opacity-60" />
              )}
            </button>

            {/* 2. 열람 범위 관리 */}
            <button
              type="button"
              role="menuitem"
              disabled={!capabilities.canManageScope}
              title={
                capabilities.canManageScope
                  ? '기본 열람 범위 및 개별 허용/차단 대상을 관리합니다'
                  : capabilities.deniedReason
              }
              onClick={() => {
                setOpen(false);
                if (capabilities.canManageScope) onManageScope(doc);
              }}
              className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                capabilities.canManageScope
                  ? 'text-ds-ink hover:bg-ds-ink/10 cursor-pointer'
                  : 'text-ds-ink/35 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">열람 범위 관리</span>
              </span>
              {!capabilities.canManageScope && (
                <Lock className="w-3 h-3 shrink-0 opacity-60" />
              )}
            </button>

            {/* 3. 사용자 폴더에 추가 */}
            <button
              type="button"
              role="menuitem"
              disabled={!capabilities.canAddToUserFolder}
              title="원본 이동·복제 없이 사용자 폴더에 링크를 추가합니다"
              onClick={() => {
                setOpen(false);
                if (capabilities.canAddToUserFolder) onAddToUserFolder(doc);
              }}
              className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                capabilities.canAddToUserFolder
                  ? 'text-ds-ink hover:bg-ds-ink/10 cursor-pointer'
                  : 'text-ds-ink/35 cursor-not-allowed'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <FolderPlus className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">사용자 폴더에 추가</span>
              </span>
            </button>

            <div className="my-1 border-t border-ds-ink/10" />

            {/* 4. 삭제 요청 */}
            <button
              type="button"
              role="menuitem"
              disabled={!capabilities.canRequestDelete || isDeleteLocked}
              title={
                isPendingDelete
                  ? `이미 삭제 요청됨 (${doc.deleteRequest?.requestedAt})`
                  : isApprovedDelete
                    ? `삭제 승인 완료됨 (${doc.deleteRequest?.processedAt ?? doc.deleteRequest?.requestedAt})`
                    : capabilities.canRequestDelete
                      ? '사유를 입력해 삭제를 요청합니다 (즉시 삭제되지 않음)'
                      : capabilities.deniedReason
              }
              onClick={() => {
                setOpen(false);
                if (capabilities.canRequestDelete && !isDeleteLocked) {
                  onRequestDelete(doc);
                }
              }}
              className={`w-full px-2.5 py-2 rounded-lg text-left text-xs font-medium flex items-center justify-between gap-2 transition-colors ${
                !capabilities.canRequestDelete || isDeleteLocked
                  ? 'text-ds-ink/35 cursor-not-allowed'
                  : 'text-status-danger-text hover:bg-status-danger-soft cursor-pointer'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {isPendingDelete
                    ? '삭제 요청됨'
                    : isApprovedDelete
                      ? '삭제 승인됨'
                      : '삭제 요청'}
                </span>
              </span>
              {!capabilities.canRequestDelete && !isDeleteLocked && (
                <Lock className="w-3 h-3 shrink-0 opacity-60" />
              )}
            </button>
          </div>,
          document.body
        )}
    </>
  );
};

/* ============================================================================
   2. DOCUMENT INFO EDIT DRAWER (RIGHT SLIDE DRAWER)
   ============================================================================ */
interface DocumentInfoEditDrawerProps {
  doc: ArchiveDocument | null;
  projects: ProjectItem[];
  onClose: () => void;
  onSave: (
    docId: string,
    patch: { title: string; docType: string; docTypes: string[]; project: string }
  ) => void;
}

export const DocumentInfoEditDrawer: React.FC<DocumentInfoEditDrawerProps> = ({
  doc,
  projects,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [typeSearch, setTypeSearch] = useState('');
  const [selectedProject, setSelectedProject] = useState('');
  const [projectSearch, setProjectSearch] = useState('');

  useEffect(() => {
    if (!doc) return;
    setTitle(doc.title);
    setSelectedTypes(getDocumentTypes(doc));
    setTypeSearch('');
    setSelectedProject(doc.project === '-' ? '' : doc.project);
    setProjectSearch('');
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [doc, onClose]);

  const filteredTypes = useMemo(() => {
    const q = typeSearch.trim().toLowerCase();
    if (!q) return DOCUMENT_TYPES;
    return DOCUMENT_TYPES.filter((t) => t.toLowerCase().includes(q));
  }, [typeSearch]);

  const allProjectItems = useMemo(() => {
    const byName = new Map<string, { name: string; code?: string }>();
    projects.forEach((p) => {
      if (p.name && !byName.has(p.name)) {
        byName.set(p.name, { name: p.name, code: p.code });
      }
    });
    if (doc?.project && doc.project !== '-' && !byName.has(doc.project)) {
      byName.set(doc.project, { name: doc.project });
    }
    return Array.from(byName.values());
  }, [projects, doc]);

  const filteredProjects = useMemo(() => {
    return allProjectItems.filter((p) =>
      matchesProjectQuery(p.name, p.code, projectSearch)
    );
  }, [allProjectItems, projectSearch]);

  const toggleDocType = (typeName: string) => {
    setSelectedTypes((prev) => {
      if (prev.includes(typeName)) {
        return prev.length > 1 ? prev.filter((t) => t !== typeName) : prev;
      }
      return [...prev, typeName];
    });
  };

  const canSave = Boolean(doc && title.trim().length > 0 && selectedTypes.length > 0);

  return (
    <AnimatePresence>
      {doc && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          onPointerDown={(e) => e.stopPropagation()}
          data-ui-chrome
          className="fixed inset-0 z-[220] ds-modal-scrim flex justify-end"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="문서 정보 수정"
            className="w-full max-w-[460px] h-full ds-modal-shell border-l border-ds-ink/16 shadow-2xl text-ds-ink flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-ds-ink/10 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Pencil className="w-4 h-4 ds-accent-icon shrink-0" />
                  <h2 className="font-display text-base font-bold text-ds-ink">
                    문서 정보 수정
                  </h2>
                </div>
                <p className="text-[11px] text-ds-ink/55 mt-1 truncate">
                  {doc.docCode} · 원본 파일({doc.fileFormat}, {doc.fileSize}) 및 판 이력은 유지됩니다.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="문서 정보 수정 닫기"
                className="w-8 h-8 rounded-xl ds-btn-ghost flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto mr-scroll p-5 flex flex-col gap-5">
              {/* Read-only original file banner */}
              <div className="rounded-xl ds-surface-deep border border-ds-ink/10 px-3.5 py-2.5 flex items-center gap-2.5 text-xs">
                <FileText className="w-4 h-4 ds-accent-icon shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[11.5px] font-medium text-ds-ink truncate">
                    {doc.fileName}
                  </div>
                  <div className="text-[10.5px] text-ds-ink/50 tabular-nums">
                    등록일 {doc.date} · 게시자 {doc.author} · 판 이력{' '}
                    {doc.revisions?.length ?? 1}건 보존
                  </div>
                </div>
              </div>

              {/* 1. 문서명 */}
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="edit-doc-title"
                  className="text-xs font-semibold text-ds-ink/85"
                >
                  문서명 <span className="text-status-danger-text">*</span>
                </label>
                <input
                  id="edit-doc-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="문서명을 입력하세요"
                  className="ds-input h-10 px-3 text-xs sm:text-[13px]"
                />
              </div>

              {/* 2. 문서 유형 (복수 선택) */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ds-ink/85">
                    문서 유형 (복수 선택)
                  </span>
                  <span className="text-[11px] ds-accent-text font-semibold tabular-nums">
                    {selectedTypes.length}개 선택
                  </span>
                </div>

                {/* Selected type chips */}
                <div className="flex flex-wrap gap-1.5 min-h-[30px]">
                  {selectedTypes.map((typeName, idx) => (
                    <span
                      key={typeName}
                      className="inline-flex items-center gap-1 pl-2.5 pr-1.5 py-1 rounded-lg bg-ds-accent/15 border border-ds-accent/35 text-[11px] font-semibold text-ds-ink"
                    >
                      {idx === 0 && (
                        <span className="text-[9.5px] px-1 py-0.2 rounded bg-ds-accent/25 ds-accent-text">
                          대표
                        </span>
                      )}
                      <span>{typeName}</span>
                      {selectedTypes.length > 1 && (
                        <button
                          type="button"
                          onClick={() => toggleDocType(typeName)}
                          aria-label={`${typeName} 해제`}
                          className="w-4 h-4 rounded hover:bg-ds-ink/15 flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      )}
                    </span>
                  ))}
                </div>

                {/* Type search */}
                <div className="flex items-center gap-2 px-3 h-8 rounded-xl ds-input">
                  <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                  <input
                    type="text"
                    value={typeSearch}
                    onChange={(e) => setTypeSearch(e.target.value)}
                    placeholder="문서 유형 검색"
                    className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                  />
                  {typeSearch && (
                    <button
                      type="button"
                      onClick={() => setTypeSearch('')}
                      className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                {/* Type checkboxes grid */}
                <div className="max-h-[156px] overflow-y-auto mr-scroll rounded-xl ds-surface-card border border-ds-ink/12 p-2 grid grid-cols-2 gap-1">
                  {filteredTypes.map((typeName) => {
                    const checked = selectedTypes.includes(typeName);
                    return (
                      <button
                        key={typeName}
                        type="button"
                        onClick={() => toggleDocType(typeName)}
                        className={`px-2.5 py-1.5 rounded-lg text-left text-[11.5px] flex items-center justify-between gap-1.5 transition-colors cursor-pointer border ${
                          checked
                            ? 'bg-ds-accent/14 border-ds-accent/40 text-ds-ink font-semibold'
                            : 'border-transparent text-ds-ink/75 hover:bg-ds-ink/[0.06] hover:text-ds-ink'
                        }`}
                      >
                        <span className="truncate">{typeName}</span>
                        {checked && (
                          <Check className="w-3 h-3 ds-accent-icon shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. 프로젝트 지정 / 변경 / 해제 */}
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-ds-ink/85">
                    연결 프로젝트
                  </span>
                  {selectedProject && (
                    <button
                      type="button"
                      onClick={() => setSelectedProject('')}
                      className="text-[11px] font-medium text-status-danger-text hover:underline cursor-pointer"
                    >
                      프로젝트 지정 해제
                    </button>
                  )}
                </div>

                <div className="rounded-xl ds-surface-deep border border-ds-ink/10 px-3 py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 min-w-0">
                    <FolderKanban className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                    <span className="truncate font-medium">
                      {selectedProject || '미지정 (-)'}
                    </span>
                  </span>
                  {selectedProject && (
                    <button
                      type="button"
                      onClick={() => setSelectedProject('')}
                      aria-label="프로젝트 지정 해제"
                      className="w-5 h-5 rounded hover:bg-ds-ink/12 flex items-center justify-center text-ds-ink/60 hover:text-ds-ink cursor-pointer shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 px-3 h-8 rounded-xl ds-input">
                  <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                  <input
                    type="text"
                    value={projectSearch}
                    onChange={(e) => setProjectSearch(e.target.value)}
                    placeholder="프로젝트명 또는 프로젝트 코드 검색"
                    className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                  />
                  {projectSearch && (
                    <button
                      type="button"
                      onClick={() => setProjectSearch('')}
                      className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="max-h-[168px] overflow-y-auto mr-scroll rounded-xl ds-surface-card border border-ds-ink/12 p-1.5 flex flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => setSelectedProject('')}
                    className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[11.5px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      !selectedProject
                        ? 'bg-ds-accent/14 text-ds-ink font-semibold'
                        : 'text-ds-ink/65 hover:bg-ds-ink/[0.06]'
                    }`}
                  >
                    <span>미지정 (-)</span>
                    {!selectedProject && (
                      <Check className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                    )}
                  </button>
                  {filteredProjects.map((proj) => {
                    const isPicked = selectedProject === proj.name;
                    return (
                      <button
                        key={proj.name}
                        type="button"
                        onClick={() => setSelectedProject(proj.name)}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[11.5px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isPicked
                            ? 'bg-ds-accent/14 text-ds-ink font-semibold'
                            : 'text-ds-ink/85 hover:bg-ds-ink/[0.06]'
                        }`}
                      >
                        <span className="min-w-0 flex-1 flex flex-col">
                          <span className="truncate">{proj.name}</span>
                          {proj.code && (
                            <span className="text-[10px] font-mono text-ds-ink/50 tabular-nums truncate">
                              {proj.code}
                            </span>
                          )}
                        </span>
                        {isPicked && (
                          <Check className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                        )}
                      </button>
                    );
                  })}
                  {filteredProjects.length === 0 && (
                    <div className="py-4 text-center text-[11px] text-ds-ink/45">
                      검색 결과가 없습니다.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-ds-ink/10 flex items-center justify-end gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={!canSave}
                onClick={() => {
                  if (!doc || !canSave) return;
                  onSave(doc.id, {
                    title: title.trim(),
                    docType: selectedTypes[0],
                    docTypes: selectedTypes,
                    project: selectedProject.trim(),
                  });
                }}
                className="h-9 px-5 rounded-xl ds-btn-accent text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>저장</span>
              </button>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ============================================================================
   3. DOCUMENT VIEWING SCOPE MANAGEMENT DRAWER (RIGHT SLIDE DRAWER, 3 SECTIONS)
   ============================================================================ */
interface DocumentScopeDrawerProps {
  doc: ArchiveDocument | null;
  users: UserItem[];
  onClose: () => void;
  onSave: (
    docId: string,
    patch: {
      visibilityScope: DocumentVisibilityScope;
      minPermission: ArchiveDocument['minPermission'];
      viewOrgScopes: string[];
      allowedUserIds: string[];
      blockedUserIds: string[];
    }
  ) => void;
}

export const DocumentScopeDrawer: React.FC<DocumentScopeDrawerProps> = ({
  doc,
  users,
  onClose,
  onSave,
}) => {
  const [visibilityScope, setVisibilityScope] =
    useState<DocumentVisibilityScope>('company');
  const [viewOrgScopes, setViewOrgScopes] = useState<string[]>([]);
  const [orgSearch, setOrgSearch] = useState('');
  const [allowedUserIds, setAllowedUserIds] = useState<string[]>([]);
  const [blockedUserIds, setBlockedUserIds] = useState<string[]>([]);
  const [allowSearch, setAllowSearch] = useState('');
  const [blockSearch, setBlockSearch] = useState('');

  useEffect(() => {
    if (!doc) return;
    setVisibilityScope(inferDocumentVisibilityScope(doc));
    setViewOrgScopes(doc.viewOrgScopes ?? []);
    setOrgSearch('');
    setAllowedUserIds(doc.allowedUserIds ?? []);
    setBlockedUserIds(doc.blockedUserIds ?? []);
    setAllowSearch('');
    setBlockSearch('');
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [doc, onClose]);

  const userById = useMemo(() => {
    const map = new Map<string, UserItem>();
    for (const u of users) map.set(u.id, u);
    return map;
  }, [users]);

  // Simulated draft doc to accurately partition users into default-covered vs outside-default
  const draftDoc = useMemo<ArchiveDocument | null>(() => {
    if (!doc) return null;
    return {
      ...doc,
      visibilityScope,
      minPermission: DOCUMENT_VISIBILITY_MAP[visibilityScope].minPermission,
      viewOrgScopes,
    };
  }, [doc, visibilityScope, viewOrgScopes]);

  // ② 열람 허용 대상 후보: 기본 열람 범위에 포함되지 않은 사용자
  const allowCandidates = useMemo(() => {
    if (!draftDoc) return [];
    const q = allowSearch.trim().toLowerCase();
    const list: UserItem[] = [];
    for (const u of users) {
      if (isDocumentOwner(draftDoc, u)) continue;
      if (isUserCoveredByDefaultScope(draftDoc, u)) continue;
      if (
        q &&
        !(
          u.name.toLowerCase().includes(q) ||
          u.department.toLowerCase().includes(q) ||
          (u.team && u.team.toLowerCase().includes(q)) ||
          u.rank.toLowerCase().includes(q)
        )
      ) {
        continue;
      }
      list.push(u);
      if (list.length >= 40) break;
    }
    return list;
  }, [draftDoc, users, allowSearch]);

  // ③ 열람 차단 대상 후보: 기본 열람 범위에 포함된 사용자 중 작성자 제외
  const blockCandidates = useMemo(() => {
    if (!draftDoc) return [];
    const q = blockSearch.trim().toLowerCase();
    const list: UserItem[] = [];
    for (const u of users) {
      if (isDocumentOwner(draftDoc, u)) continue;
      if (!isUserCoveredByDefaultScope(draftDoc, u)) continue;
      if (
        q &&
        !(
          u.name.toLowerCase().includes(q) ||
          u.department.toLowerCase().includes(q) ||
          (u.team && u.team.toLowerCase().includes(q)) ||
          u.rank.toLowerCase().includes(q)
        )
      ) {
        continue;
      }
      list.push(u);
      if (list.length >= 40) break;
    }
    return list;
  }, [draftDoc, users, blockSearch]);

  const filteredOrgTree = useMemo(() => {
    const q = orgSearch.trim().toLowerCase();
    if (!q) return ORG_DEPARTMENT_TREE;
    return ORG_DEPARTMENT_TREE.map((node) => {
      if (node.department.toLowerCase().includes(q)) return node;
      const teams = node.teams.filter((t) => t.toLowerCase().includes(q));
      return teams.length > 0 ? { department: node.department, teams } : null;
    }).filter((n): n is (typeof ORG_DEPARTMENT_TREE)[number] => Boolean(n));
  }, [orgSearch]);

  // Mutual exclusivity: adding to allow removes from block; adding to block removes from allow
  const toggleAllowUser = (userId: string) => {
    setAllowedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
    setBlockedUserIds((prev) => prev.filter((id) => id !== userId));
  };

  const toggleBlockUser = (userId: string) => {
    setBlockedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
    setAllowedUserIds((prev) => prev.filter((id) => id !== userId));
  };

  const toggleOrgScope = (scopeId: string) => {
    setViewOrgScopes((prev) =>
      prev.includes(scopeId)
        ? prev.filter((id) => id !== scopeId)
        : [...prev, scopeId]
    );
  };

  return (
    <AnimatePresence>
      {doc && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          onPointerDown={(e) => e.stopPropagation()}
          data-ui-chrome
          className="fixed inset-0 z-[220] ds-modal-scrim flex justify-end"
        >
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="문서 열람 범위 관리"
            className="w-full max-w-[500px] h-full ds-modal-shell border-l border-ds-ink/16 shadow-2xl text-ds-ink flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="px-5 py-4 border-b border-ds-ink/10 flex items-start justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Shield className="w-4 h-4 ds-accent-icon shrink-0" />
                  <h2 className="font-display text-base font-bold text-ds-ink">
                    열람 범위 관리
                  </h2>
                </div>
                <p className="text-[11.5px] text-ds-ink/60 mt-0.5 truncate">
                  {doc.title} · 게시자 {doc.author}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="열람 범위 관리 닫기"
                className="w-8 h-8 rounded-xl ds-btn-ghost flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 min-h-0 overflow-y-auto mr-scroll p-5 flex flex-col gap-5">
              {/* ① 기본 열람 범위 */}
              <section className="flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-ds-ink flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-ds-accent/15 ds-accent-text text-[11px] flex items-center justify-center font-bold">
                      1
                    </span>
                    <span>기본 열람 범위</span>
                  </h3>
                  <span className="text-[10.5px] text-ds-ink/50">
                    문서 등록 공개 범위 정책 재사용
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  {DOCUMENT_VISIBILITY_OPTIONS.map((opt) => {
                    const active = visibilityScope === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setVisibilityScope(opt.id);
                          if (opt.id === 'company' || opt.id === 'personal') {
                            setViewOrgScopes([]);
                          }
                        }}
                        className={`rounded-xl p-2.5 text-left border transition-all cursor-pointer flex flex-col gap-0.5 ${
                          active
                            ? 'bg-ds-accent/14 border-ds-accent/50 shadow-xs'
                            : 'bg-ds-ink/[0.03] hover:bg-ds-ink/[0.07] border-ds-ink/12'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-semibold text-ds-ink">
                            {opt.title}
                          </span>
                          {active && (
                            <Check className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                          )}
                        </div>
                        <span className="text-[10.5px] text-ds-ink/55 leading-snug">
                          {opt.description}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Optional org-level scoping when 본부 / 팀 is selected */}
                {(visibilityScope === 'division' ||
                  visibilityScope === 'team') && (
                  <div className="rounded-xl ds-surface-card border border-ds-ink/12 p-3 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-ds-ink/75 flex items-center gap-1.5">
                        <Building2 className="w-3.5 h-3.5 text-ds-ink/55" />
                        <span>대상 조직 추가 선택 ({viewOrgScopes.length}개)</span>
                      </span>
                      {viewOrgScopes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setViewOrgScopes([])}
                          className="text-[10.5px] text-ds-ink/55 hover:text-ds-ink cursor-pointer"
                        >
                          초기화
                        </button>
                      )}
                    </div>
                    <div className="flex items-center gap-2 px-2.5 h-8 rounded-lg ds-input">
                      <Search className="w-3 h-3 text-ds-ink/45 shrink-0" />
                      <input
                        type="text"
                        value={orgSearch}
                        onChange={(e) => setOrgSearch(e.target.value)}
                        placeholder="본부, 부서, 팀 검색"
                        className="flex-1 min-w-0 bg-transparent text-[11.5px] text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                      />
                    </div>
                    <div className="max-h-[120px] overflow-y-auto mr-scroll flex flex-col gap-1 pr-0.5">
                      {filteredOrgTree.map((node) => {
                        const deptId = makeDeptScopeId(node.department);
                        const deptChecked = viewOrgScopes.includes(deptId);
                        return (
                          <div key={node.department} className="flex flex-col gap-0.5">
                            <label className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-ds-ink/[0.06] cursor-pointer text-[11.5px]">
                              <input
                                type="checkbox"
                                checked={deptChecked}
                                onChange={() => toggleOrgScope(deptId)}
                                className="w-3.5 h-3.5 accent-[var(--fd-accent)] cursor-pointer"
                              />
                              <span className="font-medium text-ds-ink truncate">
                                {node.department}
                              </span>
                            </label>
                            {node.teams.length > 0 && (
                              <div className="ml-5 pl-2 border-l border-ds-ink/12 flex flex-wrap gap-1 py-0.5">
                                {node.teams.map((team) => {
                                  const teamId = makeTeamScopeId(
                                    node.department,
                                    team
                                  );
                                  const checked =
                                    viewOrgScopes.includes(teamId);
                                  return (
                                    <button
                                      key={teamId}
                                      type="button"
                                      onClick={() => toggleOrgScope(teamId)}
                                      className={`px-2 py-0.5 rounded-md text-[10.5px] border transition-colors cursor-pointer ${
                                        checked
                                          ? 'bg-ds-accent/15 border-ds-accent/40 text-ds-ink font-medium'
                                          : 'bg-ds-ink/[0.04] border-ds-ink/10 text-ds-ink/65 hover:text-ds-ink'
                                      }`}
                                    >
                                      {team}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </section>

              {/* ② 열람 허용 대상 */}
              <section className="flex flex-col gap-2 pt-3 border-t border-ds-ink/10">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-ds-ink flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-ds-accent/15 ds-accent-text text-[11px] flex items-center justify-center font-bold">
                      2
                    </span>
                    <UserCheck className="w-3.5 h-3.5 ds-accent-icon" />
                    <span>열람 허용 대상</span>
                  </h3>
                  <span className="text-[11px] ds-accent-text font-semibold tabular-nums">
                    {allowedUserIds.length}명 선택
                  </span>
                </div>
                <p className="text-[10.5px] text-ds-ink/55">
                  기본 열람 범위에 포함되지 않은 사용자를 검색하여 개별 열람을 허용합니다.
                </p>

                {allowedUserIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {allowedUserIds.map((id) => {
                      const u = userById.get(id);
                      if (!u) return null;
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg bg-ds-accent/14 border border-ds-accent/35 text-[11px] text-ds-ink"
                        >
                          <span className="font-medium">{u.name}</span>
                          <span className="text-ds-ink/55 text-[10px]">
                            {u.department}·{u.rank}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleAllowUser(id)}
                            aria-label={`${u.name} 허용 해제`}
                            className="w-4 h-4 rounded hover:bg-ds-ink/15 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center gap-2 px-3 h-8 rounded-xl ds-input">
                  <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                  <input
                    type="text"
                    value={allowSearch}
                    onChange={(e) => setAllowSearch(e.target.value)}
                    placeholder="이름, 부서, 직급으로 열람 허용 사용자 검색"
                    className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                  />
                  {allowSearch && (
                    <button
                      type="button"
                      onClick={() => setAllowSearch('')}
                      className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="max-h-[136px] overflow-y-auto mr-scroll rounded-xl ds-surface-card border border-ds-ink/12 p-1.5 flex flex-col gap-0.5">
                  {allowCandidates.length === 0 ? (
                    <div className="py-4 text-center text-[11px] text-ds-ink/45">
                      {visibilityScope === 'company'
                        ? '전사 공개 상태이므로 모든 구성원이 기본 열람 범위에 포함됩니다.'
                        : '추가 가능한 사용자가 없습니다.'}
                    </div>
                  ) : (
                    allowCandidates.map((u) => {
                      const checked = allowedUserIds.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                            checked
                              ? 'bg-ds-accent/14'
                              : 'hover:bg-ds-ink/[0.06]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAllowUser(u.id)}
                              className="w-3.5 h-3.5 accent-[var(--fd-accent)] cursor-pointer shrink-0"
                            />
                            <span className="text-xs font-medium text-ds-ink truncate">
                              {u.name}
                            </span>
                            <span className="text-[10.5px] text-ds-ink/55 truncate">
                              {u.department}
                              {u.team ? ` · ${u.team}` : ''}
                            </span>
                          </span>
                          <span className="text-[10.5px] text-ds-ink/60 shrink-0">
                            {u.rank}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </section>

              {/* ③ 열람 차단 대상 */}
              <section className="flex flex-col gap-2 pt-3 border-t border-ds-ink/10">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-ds-ink flex items-center gap-1.5">
                    <span className="w-5 h-5 rounded-md bg-status-danger-soft text-status-danger-text text-[11px] flex items-center justify-center font-bold">
                      3
                    </span>
                    <UserX className="w-3.5 h-3.5 text-status-danger-text" />
                    <span>열람 차단 대상</span>
                  </h3>
                  <span className="text-[11px] text-status-danger-text font-semibold tabular-nums">
                    {blockedUserIds.length}명 차단
                  </span>
                </div>
                <p className="text-[10.5px] text-ds-ink/55">
                  기본 열람 범위에 포함된 사용자 중 특정 사용자의 열람을 차단합니다. 문서 작성자({doc.author})는 차단할 수 없습니다.
                </p>

                {blockedUserIds.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {blockedUserIds.map((id) => {
                      const u = userById.get(id);
                      if (!u) return null;
                      return (
                        <span
                          key={id}
                          className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg bg-status-danger-soft border border-status-danger-border text-[11px] text-status-danger-text"
                        >
                          <span className="font-medium">{u.name}</span>
                          <span className="opacity-75 text-[10px]">
                            {u.department}·{u.rank}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleBlockUser(id)}
                            aria-label={`${u.name} 차단 해제`}
                            className="w-4 h-4 rounded hover:bg-ds-ink/15 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-2.5 h-2.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="flex items-center gap-2 px-3 h-8 rounded-xl ds-input">
                  <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                  <input
                    type="text"
                    value={blockSearch}
                    onChange={(e) => setBlockSearch(e.target.value)}
                    placeholder="이름, 부서, 직급으로 열람 차단 사용자 검색"
                    className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                  />
                  {blockSearch && (
                    <button
                      type="button"
                      onClick={() => setBlockSearch('')}
                      className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="max-h-[136px] overflow-y-auto mr-scroll rounded-xl ds-surface-card border border-ds-ink/12 p-1.5 flex flex-col gap-0.5">
                  {blockCandidates.length === 0 ? (
                    <div className="py-4 text-center text-[11px] text-ds-ink/45">
                      {visibilityScope === 'personal'
                        ? '개인 비공개 문서에는 차단할 기본 열람 대상이 없습니다.'
                        : '차단 가능한 사용자가 없습니다.'}
                    </div>
                  ) : (
                    blockCandidates.map((u) => {
                      const checked = blockedUserIds.includes(u.id);
                      return (
                        <label
                          key={u.id}
                          className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer transition-colors ${
                            checked
                              ? 'bg-status-danger-soft'
                              : 'hover:bg-ds-ink/[0.06]'
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleBlockUser(u.id)}
                              className="w-3.5 h-3.5 accent-rose-500 cursor-pointer shrink-0"
                            />
                            <span className="text-xs font-medium text-ds-ink truncate">
                              {u.name}
                            </span>
                            <span className="text-[10.5px] text-ds-ink/55 truncate">
                              {u.department}
                              {u.team ? ` · ${u.team}` : ''}
                            </span>
                          </span>
                          <span className="text-[10.5px] text-ds-ink/60 shrink-0">
                            {u.rank}
                          </span>
                        </label>
                      );
                    })
                  )}
                </div>
              </section>
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-ds-ink/10 flex items-center justify-between gap-2 shrink-0">
              <span className="text-[10.5px] text-ds-ink/50">
                허용·차단 대상은 중복 지정되지 않습니다.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-9 px-4 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
                >
                  취소
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!doc) return;
                    // Guarantee mutual exclusivity and never block author
                    const cleanBlocked = blockedUserIds.filter((id) => {
                      const u = userById.get(id);
                      return u ? !isDocumentOwner(doc, u) : true;
                    });
                    const blockedSet = new Set(cleanBlocked);
                    const cleanAllowed = allowedUserIds.filter(
                      (id) => !blockedSet.has(id)
                    );
                    onSave(doc.id, {
                      visibilityScope,
                      minPermission:
                        DOCUMENT_VISIBILITY_MAP[visibilityScope].minPermission,
                      viewOrgScopes,
                      allowedUserIds: cleanAllowed,
                      blockedUserIds: cleanBlocked,
                    });
                  }}
                  className="h-9 px-5 rounded-xl ds-btn-accent text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>저장</span>
                </button>
              </div>
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ============================================================================
   4. ADD TO USER FOLDER MODAL (LINK-ONLY, NO MOVE/DUPLICATE, PREVENTS DUPLICATES)
   ============================================================================ */
interface AddToUserFolderModalProps {
  doc: ArchiveDocument | null;
  customFolders: CustomFolderNode[];
  onClose: () => void;
  onConfirm: (docId: string, targetFolderId: string) => void;
}

export const AddToUserFolderModal: React.FC<AddToUserFolderModalProps> = ({
  doc,
  customFolders,
  onClose,
  onConfirm,
}) => {
  const [selectedFolderId, setSelectedFolderId] = useState<string>('');

  const folderById = useMemo(() => {
    const map = new Map<string, CustomFolderNode>();
    for (const f of customFolders) map.set(f.id, f);
    return map;
  }, [customFolders]);

  const folderRows = useMemo(() => {
    const buildPath = (node: CustomFolderNode): string => {
      const parts = [node.name];
      let curr = node.parentId;
      let guard = 0;
      while (curr && curr !== 'user' && curr !== 'root' && guard < 8) {
        const parent = folderById.get(curr);
        if (!parent) break;
        parts.unshift(parent.name);
        curr = parent.parentId;
        guard++;
      }
      return parts.join(' / ');
    };
    return [
      { id: 'user', label: '사용자 폴더 (최상위)', path: '사용자 폴더' },
      ...customFolders.map((f) => ({
        id: f.id,
        label: f.name,
        path: `사용자 폴더 / ${buildPath(f)}`,
      })),
    ];
  }, [customFolders, folderById]);

  const existingFolderIds = useMemo(() => {
    if (!doc) return new Set<string>();
    const set = new Set<string>(doc.linkedCustomFolderIds ?? []);
    if (doc.customFolderId) set.add(doc.customFolderId);
    if (doc.isUserUpload && !doc.customFolderId) set.add('user');
    return set;
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    const firstAvailable = folderRows.find(
      (f) => !existingFolderIds.has(f.id)
    );
    setSelectedFolderId(firstAvailable?.id ?? '');
  }, [doc, folderRows, existingFolderIds]);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [doc, onClose]);

  return (
    <AnimatePresence>
      {doc && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          onPointerDown={(e) => e.stopPropagation()}
          data-ui-chrome
          className="fixed inset-0 z-[220] ds-modal-scrim flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="사용자 폴더에 추가"
            className="ds-modal-shell border border-ds-ink/16 shadow-2xl w-full max-w-[440px] max-h-[82dvh] rounded-2xl p-5 text-ds-ink flex flex-col gap-4 overflow-hidden"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-ds-ink/10 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <FolderPlus className="w-4 h-4 ds-accent-icon shrink-0" />
                  <h2 className="font-display text-base font-bold">
                    사용자 폴더에 추가
                  </h2>
                </div>
                <p className="text-[11.5px] text-ds-ink/60 mt-1 truncate">
                  {doc.title}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="닫기"
                className="w-7 h-7 rounded-lg ds-btn-ghost flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto mr-scroll rounded-xl ds-surface-card border border-ds-ink/12 p-1.5 flex flex-col gap-1">
              {folderRows.map((folder) => {
                const alreadyAdded = existingFolderIds.has(folder.id);
                const isSelected = selectedFolderId === folder.id;
                return (
                  <button
                    key={folder.id}
                    type="button"
                    disabled={alreadyAdded}
                    onClick={() => setSelectedFolderId(folder.id)}
                    className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center justify-between gap-2 border transition-colors ${
                      alreadyAdded
                        ? 'opacity-55 border-transparent cursor-not-allowed'
                        : isSelected
                          ? 'bg-ds-accent/14 border-ds-accent/45 cursor-pointer'
                          : 'border-transparent hover:bg-ds-ink/[0.06] cursor-pointer'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-ds-ink truncate">
                        {folder.label}
                      </div>
                      <div className="text-[10.5px] text-ds-ink/50 truncate">
                        {folder.path}
                      </div>
                    </div>
                    {alreadyAdded ? (
                      <span className="px-2 py-0.5 rounded-md bg-ds-ink/10 text-[10px] font-medium text-ds-ink/65 shrink-0">
                        이미 추가됨
                      </span>
                    ) : isSelected ? (
                      <Check className="w-4 h-4 ds-accent-icon shrink-0" />
                    ) : null}
                  </button>
                );
              })}
            </div>

            <p className="text-[10.5px] text-ds-ink/55 leading-relaxed shrink-0">
              ※ 원본 문서를 이동하거나 복제하지 않고 선택한 사용자 폴더에 연결만 추가합니다. 기존 문서 열람 권한은 변경되지 않습니다.
            </p>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-ds-ink/10 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={!selectedFolderId}
                onClick={() => {
                  if (!doc || !selectedFolderId) return;
                  onConfirm(doc.id, selectedFolderId);
                }}
                className="h-9 px-5 rounded-xl ds-btn-accent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                폴더에 추가
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ============================================================================
   5. DELETE REQUEST MODAL (CONFIRMATION + REASON, NO IMMEDIATE DELETE)
   ============================================================================ */
interface DeleteRequestModalProps {
  doc: ArchiveDocument | null;
  onClose: () => void;
  onSubmit: (docId: string, reason: string) => void;
}

export const DeleteRequestModal: React.FC<DeleteRequestModalProps> = ({
  doc,
  onClose,
  onSubmit,
}) => {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (!doc) return;
    setReason('');
  }, [doc]);

  useEffect(() => {
    if (!doc) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [doc, onClose]);

  const isAlreadyPending =
    doc?.deleteRequest?.status === 'pending' ||
    doc?.deleteRequest?.status === 'approved';

  return (
    <AnimatePresence>
      {doc && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          onPointerDown={(e) => e.stopPropagation()}
          data-ui-chrome
          className="fixed inset-0 z-[220] ds-modal-scrim flex items-center justify-center p-4"
        >
          <motion.form
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              e.preventDefault();
              if (!doc || isAlreadyPending || !reason.trim()) return;
              onSubmit(doc.id, reason.trim());
            }}
            role="dialog"
            aria-modal="true"
            aria-label="문서 삭제 요청"
            className="ds-modal-shell border border-ds-ink/16 shadow-2xl w-full max-w-[440px] rounded-2xl p-5 text-ds-ink flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-ds-ink/10">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-8 h-8 rounded-xl ds-badge-danger flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-display text-base font-bold">
                    문서 삭제 요청
                  </h2>
                  <p className="text-[11px] text-ds-ink/55 truncate">
                    {doc.docCode} · {doc.author}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="닫기"
                className="w-7 h-7 rounded-lg ds-btn-ghost flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl ds-surface-deep border border-ds-ink/10 px-3.5 py-2.5 text-xs">
              <div className="font-semibold text-ds-ink line-clamp-2">
                {doc.title}
              </div>
              <div className="text-[11px] text-ds-ink/55 mt-0.5">
                {doc.fileName} ({doc.fileSize})
              </div>
            </div>

            {isAlreadyPending ? (
              <div className="rounded-xl bg-status-danger-soft border border-status-danger-border p-3 text-xs text-status-danger-text">
                이미 삭제 요청이 접수된 문서입니다. ({doc.deleteRequest?.requestedAt}, 요청자: {doc.deleteRequest?.requestedBy})
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="delete-request-reason"
                    className="text-xs font-semibold text-ds-ink/85"
                  >
                    삭제 요청 사유 <span className="text-status-danger-text">*</span>
                  </label>
                  <textarea
                    id="delete-request-reason"
                    required
                    rows={3}
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="예: 최신 개정판으로 대체되어 구버전 문서 정리가 필요합니다."
                    className="ds-input p-3 text-xs resize-none leading-relaxed"
                  />
                </div>
                <p className="text-[10.5px] text-ds-ink/55 leading-relaxed">
                  ※ 삭제 요청을 제출해도 원본 문서는 즉시 삭제되지 않으며, 중복 요청 방지를 위해 요청 접수 상태로 표시됩니다.
                </p>
              </>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-ds-ink/10">
              <button
                type="button"
                onClick={onClose}
                className="h-9 px-4 rounded-xl ds-btn-ghost text-xs font-medium cursor-pointer"
              >
                취소
              </button>
              {!isAlreadyPending && (
                <button
                  type="submit"
                  disabled={!reason.trim()}
                  className="h-9 px-4 rounded-xl ds-btn-danger-solid text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>삭제 요청 제출</span>
                </button>
              )}
            </div>
          </motion.form>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
