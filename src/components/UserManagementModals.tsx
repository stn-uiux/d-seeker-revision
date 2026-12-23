import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  FolderKanban,
  Lock,
  Pencil,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ProjectItem } from '../data/projects';
import {
  formatViewScopeSummary,
  makeDeptScopeId,
  makeTeamScopeId,
  ORG_DEPARTMENT_TREE,
  ORG_SCOPE_MAP,
  SYSTEM_ROLE_CONFIG_MAP,
  UserItem,
} from '../data/users';

/* ============================================================================
   1. VIEW SCOPE INLINE BADGE (Primary Org + "+N" Hover Tooltip + Admin Edit)
   ============================================================================ */
interface ViewScopeBadgeProps {
  scopeIds: string[];
  canInspect: boolean;
  canEdit?: boolean;
  onEdit?: () => void;
  compact?: boolean;
}

export const ViewScopeBadge: React.FC<ViewScopeBadgeProps> = ({
  scopeIds,
  canInspect,
  canEdit = false,
  onEdit,
  compact = false,
}) => {
  const [tooltipOpen, setTooltipOpen] = useState(false);
  const summary = useMemo(() => formatViewScopeSummary(scopeIds), [scopeIds]);

  if (!canInspect) {
    return (
      <span
        className="inline-flex items-center gap-1 text-ds-ink/45 text-[11px]"
        title="현재 권한으로는 해당 사용자의 상세 열람 범위를 조회할 수 없습니다."
      >
        <Lock className="w-3 h-3 shrink-0" />
        <span className="truncate">열람 제한</span>
      </span>
    );
  }

  return (
    <div className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
      <span
        className={`truncate ${
          summary.allLabels.length === 0
            ? 'text-ds-ink/45'
            : 'text-ds-ink/90 font-medium'
        } ${compact ? 'text-[11px]' : 'text-[11.5px]'}`}
        title={summary.allLabels.join(', ') || '미지정'}
      >
        {summary.primaryLabel}
      </span>

      {summary.remainingCount > 0 && (
        <span
          className="relative inline-flex shrink-0"
          onMouseEnter={() => setTooltipOpen(true)}
          onMouseLeave={() => setTooltipOpen(false)}
          onFocus={() => setTooltipOpen(true)}
          onBlur={() => setTooltipOpen(false)}
        >
          <button
            type="button"
            tabIndex={0}
            aria-label={`나머지 열람 가능 조직 ${summary.remainingCount}개 보기: ${summary.remainingLabels.join(', ')}`}
            onClick={(e) => {
              e.stopPropagation();
              setTooltipOpen((prev) => !prev);
            }}
            className="px-1.5 py-0.5 rounded-md bg-ds-accent/14 hover:bg-ds-accent/24 border border-ds-accent/30 text-[10px] font-semibold ds-accent-text tabular-nums leading-none cursor-pointer transition-colors"
          >
            +{summary.remainingCount}
          </button>

          {tooltipOpen && (
            <div
              role="tooltip"
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 z-[120] min-w-[180px] max-w-[260px] rounded-xl ds-modal-shell border border-ds-ink/18 shadow-2xl p-2.5 text-left text-ds-ink pointer-events-auto"
            >
              <div className="text-[10px] font-semibold text-ds-ink/55 mb-1.5 pb-1 border-b border-ds-ink/10 flex items-center justify-between gap-2">
                <span>추가 열람 가능 조직</span>
                <span className="tabular-nums">{summary.remainingCount}개</span>
              </div>
              <ul className="flex flex-col gap-1 max-h-[150px] overflow-y-auto mr-scroll">
                {summary.remainingLabels.map((label) => (
                  <li
                    key={label}
                    className="text-[11px] text-ds-ink/90 flex items-center gap-1.5 leading-snug"
                  >
                    <Building2 className="w-3 h-3 text-ds-ink/45 shrink-0" />
                    <span className="truncate">{label}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </span>
      )}

      {canEdit && onEdit && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit();
          }}
          aria-label="열람 범위 편집"
          title="열람 범위 편집"
          className="w-5 h-5 rounded-md bg-ds-ink/[0.07] hover:bg-ds-ink/[0.16] border border-ds-ink/14 flex items-center justify-center text-ds-ink/70 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
        >
          <Pencil className="w-2.5 h-2.5" />
        </button>
      )}
    </div>
  );
};

/* ============================================================================
   2. VIEW SCOPE EDITOR MODAL (Admin-Only Multi-Select Org Editor)
   ============================================================================ */
interface ViewScopeEditorModalProps {
  user: UserItem | null;
  onClose: () => void;
  onSave: (userId: string, nextScopes: string[]) => void;
}

export const ViewScopeEditorModal: React.FC<ViewScopeEditorModalProps> = ({
  user,
  onClose,
  onSave,
}) => {
  const [query, setQuery] = useState('');
  const [draftScopes, setDraftScopes] = useState<string[]>([]);

  useEffect(() => {
    if (!user) return;
    setQuery('');
    setDraftScopes(Array.from(new Set(user.viewScopes)));
  }, [user]);

  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [user, onClose]);

  const filteredTree = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ORG_DEPARTMENT_TREE;
    return ORG_DEPARTMENT_TREE.map((node) => {
      const deptHit = node.department.toLowerCase().includes(q);
      const matchingTeams = node.teams.filter((t) =>
        t.toLowerCase().includes(q)
      );
      if (deptHit) return node;
      if (matchingTeams.length > 0) {
        return { department: node.department, teams: matchingTeams };
      }
      return null;
    }).filter((n): n is (typeof ORG_DEPARTMENT_TREE)[number] => Boolean(n));
  }, [query]);

  const toggleScope = (scopeId: string) => {
    setDraftScopes((prev) =>
      prev.includes(scopeId)
        ? prev.filter((id) => id !== scopeId)
        : [...prev, scopeId]
    );
  };

  const removeScope = (scopeId: string) => {
    setDraftScopes((prev) => prev.filter((id) => id !== scopeId));
  };

  return (
    <AnimatePresence>
      {user && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[210] ds-modal-scrim flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`${user.name} 문서 열람 범위 수정`}
            className="ds-modal-shell border border-ds-ink/16 shadow-2xl w-full max-w-[540px] max-h-[86dvh] rounded-2xl p-5 sm:p-6 text-ds-ink flex flex-col gap-4 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-ds-ink/10 shrink-0">
              <div className="min-w-0">
                <h2 className="font-display text-base font-bold text-ds-ink">
                  문서 열람 범위 수정
                </h2>
                <p className="text-[11.5px] text-ds-ink/60 mt-0.5 truncate">
                  {user.name} · {user.rank} · 권한 {user.systemRole} ({user.department}
                  {user.team ? ` · ${user.team}` : ''})
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="열람 범위 편집 닫기"
                className="w-7 h-7 rounded-lg ds-btn-ghost flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Search Input */}
            <div className="flex items-center gap-2 px-3 h-9 rounded-xl ds-input shrink-0">
              <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="본부, 실, 연구소 또는 팀 이름으로 검색"
                aria-label="열람 범위 조직 검색"
                className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="검색어 지우기"
                  className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Selected Scope Chips */}
            <div className="flex flex-col gap-1.5 shrink-0">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-ds-ink/65">
                  선택된 조직 ({draftScopes.length}개)
                </span>
                {draftScopes.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setDraftScopes([])}
                    className="text-[10.5px] text-ds-ink/55 hover:text-ds-ink cursor-pointer"
                  >
                    전체 해제
                  </button>
                )}
              </div>
              <div className="min-h-[36px] max-h-[82px] overflow-y-auto mr-scroll rounded-xl ds-surface-deep border border-ds-ink/10 p-2 flex flex-wrap gap-1.5 items-center">
                {draftScopes.length === 0 ? (
                  <span className="text-[11px] text-ds-ink/45 px-1">
                    선택된 조직이 없습니다. 아래 목록에서 열람 허용 조직을 선택하세요.
                  </span>
                ) : (
                  draftScopes.map((scopeId) => {
                    const opt = ORG_SCOPE_MAP[scopeId];
                    if (!opt) return null;
                    return (
                      <span
                        key={scopeId}
                        className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-lg bg-ds-accent/14 border border-ds-accent/35 text-[11px] font-medium text-ds-ink"
                      >
                        <span className="truncate max-w-[180px]">{opt.label}</span>
                        <button
                          type="button"
                          onClick={() => removeScope(scopeId)}
                          aria-label={`${opt.label} 선택 해제`}
                          className="w-4 h-4 rounded hover:bg-ds-ink/14 flex items-center justify-center text-ds-ink/65 hover:text-ds-ink cursor-pointer"
                        >
                          <X className="w-2.5 h-2.5" />
                        </button>
                      </span>
                    );
                  })
                )}
              </div>
            </div>

            {/* Grouped Organization Checkbox List */}
            <div className="flex-1 min-h-0 overflow-y-auto mr-scroll rounded-xl border border-ds-ink/12 ds-surface-card p-2 flex flex-col gap-1">
              {filteredTree.length === 0 ? (
                <div className="py-10 text-center text-xs text-ds-ink/50">
                  검색어와 일치하는 조직이 없습니다.
                </div>
              ) : (
                filteredTree.map((node) => {
                  const deptId = makeDeptScopeId(node.department);
                  const deptChecked = draftScopes.includes(deptId);
                  return (
                    <div
                      key={node.department}
                      className="rounded-xl border border-ds-ink/[0.08] bg-ds-ink/[0.02] p-1.5"
                    >
                      <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg hover:bg-ds-ink/[0.06] cursor-pointer">
                        <span className="flex items-center gap-2 min-w-0">
                          <input
                            type="checkbox"
                            checked={deptChecked}
                            onChange={() => toggleScope(deptId)}
                            className="w-3.5 h-3.5 rounded accent-[var(--fd-accent)] cursor-pointer shrink-0"
                          />
                          <Building2 className="w-3.5 h-3.5 text-ds-ink/55 shrink-0" />
                          <span className="text-xs font-semibold text-ds-ink truncate">
                            {node.department}
                          </span>
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-ds-ink/[0.07] text-ds-ink/60 shrink-0">
                          본부/부서
                        </span>
                      </label>

                      {node.teams.length > 0 && (
                        <div className="mt-0.5 ml-5 pl-2.5 border-l border-ds-ink/14 flex flex-col gap-0.5">
                          {node.teams.map((team) => {
                            const teamId = makeTeamScopeId(
                              node.department,
                              team
                            );
                            const teamChecked = draftScopes.includes(teamId);
                            return (
                              <label
                                key={teamId}
                                className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg hover:bg-ds-ink/[0.06] cursor-pointer"
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={teamChecked}
                                    onChange={() => toggleScope(teamId)}
                                    className="w-3.5 h-3.5 rounded accent-[var(--fd-accent)] cursor-pointer shrink-0"
                                  />
                                  <span className="text-[11.5px] text-ds-ink/85 truncate">
                                    {team}
                                  </span>
                                </span>
                                <span className="text-[10px] text-ds-ink/45 shrink-0">
                                  팀
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>

            <p className="text-[10.5px] text-ds-ink/50 leading-relaxed shrink-0">
              ※ 문서별 공개 범위 및 보안 등급 제한 정책은 그대로 유지되며, 열람 범위 변경은 저장 즉시 반영됩니다.
            </p>

            {/* Footer */}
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
                onClick={() => onSave(user.id, draftScopes)}
                className="h-9 px-5 rounded-xl ds-btn-accent text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>저장</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* ============================================================================
   3. 2-STEP PROJECT ADMIN ASSIGNMENT MODAL (Project Selection -> Final Confirm)
   ============================================================================ */
interface ProjectAdminAssignModalProps {
  user: UserItem | null;
  projects: ProjectItem[];
  initialAssignedIds: string[];
  onClose: () => void;
  onConfirm: (user: UserItem, nextProjectIds: string[]) => void;
}

export const ProjectAdminAssignModal: React.FC<ProjectAdminAssignModalProps> = ({
  user,
  projects,
  initialAssignedIds,
  onClose,
  onConfirm,
}) => {
  const [step, setStep] = useState<'select' | 'confirm'>('select');
  const [query, setQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'assigned' | 'unassigned'>('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!user) return;
    setStep('select');
    setQuery('');
    setFilterMode('all');
    setSelectedIds(Array.from(new Set(initialAssignedIds)));
  }, [user, initialAssignedIds]);

  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [user, onClose]);

  const initialSet = useMemo(
    () => new Set(initialAssignedIds),
    [initialAssignedIds]
  );
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const addedProjects = useMemo(
    () => projects.filter((p) => selectedSet.has(p.id) && !initialSet.has(p.id)),
    [projects, selectedSet, initialSet]
  );
  const removedProjects = useMemo(
    () => projects.filter((p) => !selectedSet.has(p.id) && initialSet.has(p.id)),
    [projects, selectedSet, initialSet]
  );
  const hasChanges = addedProjects.length > 0 || removedProjects.length > 0;

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      const isChecked = selectedSet.has(p.id);
      if (filterMode === 'assigned' && !isChecked) return false;
      if (filterMode === 'unassigned' && isChecked) return false;
      if (q) {
        const hit =
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q) ||
          p.partnerName.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [projects, query, filterMode, selectedSet]);

  const toggleProject = (projectId: string) => {
    setSelectedIds((prev) =>
      prev.includes(projectId)
        ? prev.filter((id) => id !== projectId)
        : [...prev, projectId]
    );
  };

  return (
    <AnimatePresence>
      {user && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[210] ds-modal-scrim flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`${user.name} 프로젝트 관리자 지정`}
            className="ds-modal-shell border border-ds-ink/16 shadow-2xl w-full max-w-[580px] max-h-[86dvh] rounded-2xl p-5 sm:p-6 text-ds-ink flex flex-col gap-4 overflow-hidden"
          >
            {/* Header + Step Indicator */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-ds-ink/10 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 ds-accent-icon shrink-0" />
                  <h2 className="font-display text-base font-bold text-ds-ink">
                    프로젝트 관리자 지정
                  </h2>
                  <span className="px-2 py-0.5 rounded-full bg-ds-ink/[0.08] text-[10.5px] font-semibold text-ds-ink/75 tabular-nums">
                    {step === 'select' ? '1 / 2 프로젝트 선택' : '2 / 2 최종 확인'}
                  </span>
                </div>
                <p className="text-[11.5px] text-ds-ink/60 mt-1 truncate">
                  대상: <strong className="text-ds-ink">{user.name}</strong> ({user.rank} · 시스템 권한{' '}
                  <span
                    className="font-semibold"
                    style={{
                      color: SYSTEM_ROLE_CONFIG_MAP[user.systemRole].colorHex,
                    }}
                  >
                    {user.systemRole}
                  </span>
                  )
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="프로젝트 관리자 지정 닫기"
                className="w-7 h-7 rounded-lg ds-btn-ghost flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {step === 'select' ? (
              <>
                <div className="rounded-xl ds-surface-deep border border-ds-ink/10 px-3 py-2 text-[11px] text-ds-ink/70 flex items-center gap-2 shrink-0">
                  <AlertCircle className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                  <span>
                    프로젝트 관리자는 시스템 권한({user.systemRole})과 별개로 관리되며, 선택한 프로젝트에 한해 편집 권한이 부여됩니다.
                  </span>
                </div>

                {/* Search + Filter Bar */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
                  <div className="flex-1 flex items-center gap-2 px-3 h-9 rounded-xl ds-input">
                    <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="프로젝트명, 코드, 담당 부서 검색"
                      aria-label="프로젝트 검색"
                      className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                    />
                    {query && (
                      <button
                        type="button"
                        onClick={() => setQuery('')}
                        aria-label="검색어 지우기"
                        className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1 bg-ds-ink/[0.06] border border-ds-ink/12 p-1 rounded-xl shrink-0">
                    {(
                      [
                        { id: 'all', label: `전체 ${projects.length}` },
                        { id: 'assigned', label: `선택 ${selectedIds.length}` },
                        {
                          id: 'unassigned',
                          label: `미선택 ${projects.length - selectedIds.length}`,
                        },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setFilterMode(tab.id)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer tabular-nums ${
                          filterMode === tab.id
                            ? 'ds-btn-solid shadow-xs'
                            : 'text-ds-ink/70 hover:text-ds-ink'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Project Checklist */}
                <div className="flex-1 min-h-0 overflow-y-auto mr-scroll rounded-xl border border-ds-ink/12 ds-surface-card p-2 flex flex-col gap-1">
                  {filteredProjects.length === 0 ? (
                    <div className="py-10 text-center text-xs text-ds-ink/50">
                      조건에 해당하는 프로젝트가 없습니다.
                    </div>
                  ) : (
                    filteredProjects.map((project) => {
                      const checked = selectedSet.has(project.id);
                      const wasAssigned = initialSet.has(project.id);
                      return (
                        <label
                          key={project.id}
                          className={`flex items-center justify-between gap-3 px-3 py-2 rounded-xl border transition-colors cursor-pointer ${
                            checked
                              ? 'bg-ds-accent/10 border-ds-accent/35'
                              : 'border-transparent hover:bg-ds-ink/[0.06]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleProject(project.id)}
                              className="w-3.5 h-3.5 rounded accent-[var(--fd-accent)] cursor-pointer shrink-0"
                            />
                            <FolderKanban className="w-3.5 h-3.5 text-ds-ink/50 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-ds-ink truncate">
                                {project.name}
                              </div>
                              <div className="text-[10.5px] text-ds-ink/55 truncate mt-0.5 tabular-nums">
                                {project.code} · {project.department} · {project.status}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {wasAssigned && checked && (
                              <span className="px-2 py-0.5 rounded-md bg-ds-ink/[0.08] text-[10px] font-medium text-ds-ink/70">
                                기존 지정
                              </span>
                            )}
                            {!wasAssigned && checked && (
                              <span className="px-2 py-0.5 rounded-md bg-ds-accent/18 ds-accent-text text-[10px] font-semibold">
                                신규 추가
                              </span>
                            )}
                            {wasAssigned && !checked && (
                              <span className="px-2 py-0.5 rounded-md bg-status-danger-soft text-status-danger-text text-[10px] font-semibold">
                                해제 예정
                              </span>
                            )}
                          </div>
                        </label>
                      );
                    })
                  )}
                </div>

                {/* Step 1 Footer */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-ds-ink/10 shrink-0">
                  <span className="text-[11px] text-ds-ink/60 tabular-nums">
                    변경 예정: 추가 {addedProjects.length}건 · 해제{' '}
                    {removedProjects.length}건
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
                      disabled={!hasChanges}
                      onClick={() => setStep('confirm')}
                      className="h-9 px-4 rounded-xl ds-btn-accent text-xs font-semibold disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    >
                      다음 (변경 확인)
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Step 2: Final Confirmation Summary */}
                <div className="flex-1 min-h-0 overflow-y-auto mr-scroll flex flex-col gap-3">
                  <div className="rounded-xl ds-surface-deep border border-ds-ink/12 p-3.5 flex flex-col gap-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-ds-ink/55">대상 사용자</span>
                      <span className="font-semibold text-ds-ink">
                        {user.name} ({user.employeeNo})
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-ds-ink/55">인사 직급 / 소속</span>
                      <span className="text-ds-ink/85">
                        {user.rank} · {user.department}
                        {user.team ? ` · ${user.team}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-ds-ink/55">시스템 권한 (유지)</span>
                      <span className="font-semibold text-ds-ink">
                        {user.systemRole} (변경 없음)
                      </span>
                    </div>
                    <div className="flex items-center justify-between pt-1.5 border-t border-ds-ink/10">
                      <span className="text-ds-ink/55">최종 담당 프로젝트</span>
                      <span className="font-semibold ds-accent-text tabular-nums">
                        총 {selectedIds.length}건
                      </span>
                    </div>
                  </div>

                  {addedProjects.length > 0 && (
                    <div className="rounded-xl border border-ds-accent/30 bg-ds-accent/[0.06] p-3 flex flex-col gap-1.5">
                      <div className="text-[11.5px] font-semibold ds-accent-text flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>프로젝트 관리자 추가 지정 ({addedProjects.length}건)</span>
                      </div>
                      <ul className="flex flex-col gap-1 text-[11.5px] text-ds-ink/90">
                        {addedProjects.map((p) => (
                          <li key={p.id} className="truncate">
                            · {p.name} ({p.code})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {removedProjects.length > 0 && (
                    <div className="rounded-xl border border-status-danger-border bg-status-danger-soft p-3 flex flex-col gap-1.5">
                      <div className="text-[11.5px] font-semibold text-status-danger-text flex items-center gap-1.5">
                        <AlertCircle className="w-3.5 h-3.5" />
                        <span>프로젝트 관리자 지정 해제 ({removedProjects.length}건)</span>
                      </div>
                      <ul className="flex flex-col gap-1 text-[11.5px] text-ds-ink/90">
                        {removedProjects.map((p) => (
                          <li key={p.id} className="truncate">
                            · {p.name} ({p.code})
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <p className="text-[11px] text-ds-ink/55 leading-relaxed">
                    최종 적용을 누르면 위 프로젝트의 관리자 목록에 즉시 반영되며, 프로젝트 관리 화면과 연동됩니다. 사용자의 시스템 권한 및 직급은 변경되지 않습니다.
                  </p>
                </div>

                {/* Step 2 Footer */}
                <div className="flex items-center justify-between gap-2 pt-3 border-t border-ds-ink/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => setStep('select')}
                    className="h-9 px-3.5 rounded-xl ds-btn-ghost text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>이전</span>
                  </button>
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
                      onClick={() => onConfirm(user, selectedIds)}
                      className="h-9 px-5 rounded-xl ds-btn-accent text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>최종 적용</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
