import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Building2,
  Check,
  FileSearch,
  FileText,
  FolderOpen,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  DOCUMENT_TYPES,
  DocumentFileFormat,
  PermissionLevelId,
} from '../types/bedroom';
import { UserItem } from '../data/users';
import { matchesProjectQuery, ProjectItem } from '../data/projects';

export type AccessScopeId = 'company' | 'division' | 'team' | 'personal';
export type ClassificationMode = 'auto' | 'manual';

export interface StagedUploadItem {
  id: string;
  file: File;
  folderName: string;
  format: DocumentFileFormat;
  sizeLabel: string;
  autoDocTypes: string[];
  autoProject: string;
  manualDocTypes: string[];
  manualProject: string;
}

export interface QuickUploadRegisterPayload {
  accessScope: AccessScopeId;
  accessScopeLabel: string;
  accessScopeDetail: string;
  minPermission: PermissionLevelId;
  ccUsers: string[];
  ccTeams: string[];
  classificationMode: ClassificationMode;
  prependFolderName: boolean;
  items: Array<{
    fileName: string;
    displayTitle: string;
    format: DocumentFileFormat;
    sizeLabel: string;
    docType: string;
    docTypes: string[];
    project: string;
  }>;
}

interface QuickUploadRegisterModalProps {
  isOpen: boolean;
  initialFiles: File[];
  users: UserItem[];
  projects: ProjectItem[];
  defaultPermissionLevel: PermissionLevelId;
  onClose: () => void;
  onConfirmRegister: (payload: QuickUploadRegisterPayload) => void;
}

const ACCESS_SCOPE_OPTIONS: Array<{
  id: AccessScopeId;
  title: string;
  sub: string;
  minPermission: PermissionLevelId;
}> = [
  {
    id: 'company',
    title: '전사',
    sub: '전 직원 열람',
    minPermission: 1,
  },
  {
    id: 'division',
    title: '본부 (기본)',
    sub: 'AX 연구소 전체',
    minPermission: 1,
  },
  {
    id: 'team',
    title: '팀',
    sub: '서비스기획팀',
    minPermission: 2,
  },
  {
    id: 'personal',
    title: '개인',
    sub: '안현정',
    minPermission: 3,
  },
];

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function detectFormat(name: string): DocumentFileFormat {
  const ext = name.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'pptx' || ext === 'ppt') return 'PPTX';
  if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') return 'XLSX';
  if (ext === 'hwp' || ext === 'hwpx') return 'HWP';
  if (ext === 'docx' || ext === 'doc') return 'DOCX';
  return 'PDF';
}

function inferAutoDocTypes(fileName: string): string[] {
  const lower = fileName.toLowerCase();
  const tags: string[] = [];
  if (lower.includes('제안') || lower.includes('proposal') || lower.endsWith('.pptx')) {
    tags.push('제안서');
  }
  if (lower.includes('계획') || lower.includes('plan')) {
    tags.push('계획서');
  }
  if (lower.includes('회의') || lower.includes('미팅') || lower.includes('minutes')) {
    tags.push('회의록');
  }
  if (lower.includes('망') || lower.includes('구성도') || lower.includes('mpls') || lower.includes('네트워크')) {
    tags.push('망 구성도');
  }
  if (lower.includes('보고') || lower.includes('주간') || lower.includes('월간') || lower.includes('report')) {
    tags.push('보고서');
  }
  if (lower.includes('시험') || lower.includes('성적') || lower.includes('test')) {
    tags.push('시험성적서');
  }
  if (lower.includes('매뉴얼') || lower.includes('가이드') || lower.includes('manual')) {
    tags.push('매뉴얼');
  }
  if (lower.includes('계약') || lower.includes('contract')) {
    tags.push('계약서');
  }
  if (lower.includes('설계') || lower.includes('기술') || lower.includes('아키텍처')) {
    tags.push('기술자료');
  }
  if (tags.length === 0) {
    tags.push('기타산출물');
  }
  return Array.from(new Set(tags)).slice(0, 3);
}

function inferAutoProject(fileName: string, projects: ProjectItem[]): string {
  const lower = fileName.toLowerCase();
  for (const p of projects) {
    const tokens = [p.name, p.partnerName, p.department]
      .join(' ')
      .toLowerCase()
      .split(/[\s,/()-]+/)
      .filter((t) => t.length >= 2);
    if (tokens.some((tok) => lower.includes(tok))) {
      return p.name;
    }
  }
  if (lower.includes('철도') || lower.includes('mpls')) {
    return '한국철도공사 IP-MPLS 전송망 구축';
  }
  if (lower.includes('보안') || lower.includes('권한')) {
    return '전사 Zero-Trust 권한 고도화';
  }
  return projects[0]?.name ?? 'ICT 스마트 공간 고도화 프로젝트';
}

function buildStagedItems(
  files: File[],
  projects: ProjectItem[]
): StagedUploadItem[] {
  return files.map((file, idx) => {
    const relPath =
      (file as File & { webkitRelativePath?: string }).webkitRelativePath || '';
    const segments = relPath.split('/').filter(Boolean);
    const folderName = segments.length > 1 ? segments[segments.length - 2] : '';
    const autoDocTypes = inferAutoDocTypes(file.name);
    const autoProject = inferAutoProject(file.name, projects);
    return {
      id: `stg-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      file,
      folderName,
      format: detectFormat(file.name),
      sizeLabel: formatBytes(file.size),
      autoDocTypes,
      autoProject,
      manualDocTypes: [...autoDocTypes],
      manualProject: autoProject,
    };
  });
}

export const QuickUploadRegisterModal: React.FC<
  QuickUploadRegisterModalProps
> = ({
  isOpen,
  initialFiles,
  users,
  projects,
  defaultPermissionLevel,
  onClose,
  onConfirmRegister,
}) => {
  const [stagedItems, setStagedItems] = useState<StagedUploadItem[]>([]);
  const [accessScope, setAccessScope] = useState<AccessScopeId>('division');
  const [ccUsers, setCcUsers] = useState<string[]>([]);
  const [ccTeams, setCcTeams] = useState<string[]>([]);
  const [ccPickerMode, setCcPickerMode] = useState<'user' | 'team' | null>(
    null
  );
  const [ccSearch, setCcSearch] = useState<string>('');
  const [classificationMode, setClassificationMode] =
    useState<ClassificationMode>('auto');
  const [reviewAutoOpen, setReviewAutoOpen] = useState<boolean>(false);
  const [prependFolderName, setPrependFolderName] = useState<boolean>(false);
  const [batchDocTypes, setBatchDocTypes] = useState<string[]>(['제안서']);
  const [batchProject, setBatchProject] = useState<string>(
    projects[0]?.name ?? 'ICT 스마트 공간 고도화 프로젝트'
  );
  const [batchProjectSearch, setBatchProjectSearch] = useState<string>('');

  const fileAddInputRef = useRef<HTMLInputElement>(null);
  const folderAddInputRef = useRef<HTMLInputElement>(null);

  // Sync whenever modal opens with newly dropped files
  useEffect(() => {
    if (!isOpen) return;
    setStagedItems(buildStagedItems(initialFiles, projects));
    setAccessScope('division');
    setCcUsers([]);
    setCcTeams([]);
    setCcPickerMode(null);
    setCcSearch('');
    setClassificationMode('auto');
    setReviewAutoOpen(false);
    setPrependFolderName(false);
  }, [isOpen, initialFiles, projects]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (ccPickerMode) setCcPickerMode(null);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, ccPickerMode, onClose]);

  const availableTeams = useMemo(() => {
    const set = new Set<string>([
      'AX 연구소',
      '서비스기획팀',
      'ICT사업본부',
      'ICT수행팀',
      '네트워크사업본부',
      '정보보안팀',
    ]);
    users.forEach((u) => {
      if (u.department) set.add(u.department);
    });
    return Array.from(set);
  }, [users]);

  const projectOptions = useMemo(() => {
    const byName = new Map<string, { name: string; code?: string }>();
    projects.forEach((p) => {
      if (p.name && !byName.has(p.name)) {
        byName.set(p.name, { name: p.name, code: p.code });
      }
    });
    if (!byName.has('ICT 스마트 공간 고도화 프로젝트')) {
      byName.set('ICT 스마트 공간 고도화 프로젝트', {
        name: 'ICT 스마트 공간 고도화 프로젝트',
      });
    }
    return Array.from(byName.values());
  }, [projects]);

  const filteredBatchProjects = useMemo(
    () =>
      projectOptions.filter((p) =>
        matchesProjectQuery(p.name, p.code, batchProjectSearch)
      ),
    [projectOptions, batchProjectSearch]
  );

  const handleAppendFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const added = buildStagedItems(Array.from(fileList), projects);
    setStagedItems((prev) => [...prev, ...added]);
  };

  const handleToggleItemDocType = (
    itemId: string,
    docType: string,
    target: 'auto' | 'manual'
  ) => {
    setStagedItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        const field = target === 'auto' ? 'autoDocTypes' : 'manualDocTypes';
        const cur = item[field];
        const exists = cur.includes(docType);
        const next = exists
          ? cur.length > 1
            ? cur.filter((t) => t !== docType)
            : cur
          : [...cur, docType];
        return { ...item, [field]: next };
      })
    );
  };

  const handleChangeItemProject = (
    itemId: string,
    project: string,
    target: 'auto' | 'manual'
  ) => {
    setStagedItems((prev) =>
      prev.map((item) =>
        item.id === itemId
          ? {
              ...item,
              [target === 'auto' ? 'autoProject' : 'manualProject']: project,
            }
          : item
      )
    );
  };

  const handleApplyBatchManual = () => {
    if (batchDocTypes.length === 0) return;
    setStagedItems((prev) =>
      prev.map((item) => ({
        ...item,
        manualDocTypes: [...batchDocTypes],
        manualProject: batchProject,
      }))
    );
  };

  const selectedScopeMeta =
    ACCESS_SCOPE_OPTIONS.find((opt) => opt.id === accessScope) ??
    ACCESS_SCOPE_OPTIONS[1];

  const handleSubmit = () => {
    if (stagedItems.length === 0) return;
    const minPerm = Math.max(
      selectedScopeMeta.minPermission,
      accessScope === 'company' ? 1 : defaultPermissionLevel
    ) as PermissionLevelId;

    const payload: QuickUploadRegisterPayload = {
      accessScope,
      accessScopeLabel: selectedScopeMeta.title.replace(' (기본)', ''),
      accessScopeDetail: selectedScopeMeta.sub,
      minPermission: minPerm,
      ccUsers,
      ccTeams,
      classificationMode,
      prependFolderName,
      items: stagedItems.map((item) => {
        const baseName = item.file.name.replace(/\.[^.]+$/, '') || item.file.name;
        const displayTitle =
          prependFolderName && item.folderName
            ? `[${item.folderName}] ${baseName}`
            : baseName;
        const types =
          classificationMode === 'auto'
            ? item.autoDocTypes
            : item.manualDocTypes;
        const proj =
          classificationMode === 'auto' ? item.autoProject : item.manualProject;
        return {
          fileName: item.file.name,
          displayTitle,
          format: item.format,
          sizeLabel: item.sizeLabel,
          docType: types[0] ?? '기타산출물',
          docTypes: types.length > 0 ? types : ['기타산출물'],
          project: proj,
        };
      }),
    };

    onConfirmRegister(payload);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="quick-upload-register-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[140] bg-black/72 backdrop-blur-md flex items-center justify-center p-3 sm:p-5"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="ds-modal-shell border border-ds-ink/18 rounded-3xl w-full max-w-[960px] max-h-[90dvh] flex flex-col overflow-hidden text-ds-ink shadow-2xl"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-ds-ink/12 flex items-center justify-between gap-3 shrink-0 bg-ds-ink/[0.03]">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Upload className="w-4 h-4 ds-accent-icon shrink-0" />
                  <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-ds-ink">
                    문서 등록
                  </h2>
                  <span className="px-2 py-0.5 rounded-full ds-accent-badge text-[10.5px] font-bold tabular-nums">
                    {stagedItems.length}개 파일
                  </span>
                </div>
                <p className="text-xs text-ds-ink/60 mt-0.5 truncate">
                  접근 범위와 문서 분류를 확인해 등록합니다. 등록된 문서는 통합 검색·AI 챗봇에 즉시 반영됩니다.
                </p>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="문서 등록 창 닫기"
                className="w-9 h-9 rounded-full bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/14 flex items-center justify-center text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Scrollable Settings Body */}
            <div
              data-scroll-area
              className="flex-1 min-h-0 overflow-y-auto mr-scroll p-5 sm:p-6 space-y-5"
            >
              {/* 1. File / Folder Add Toolbar + Format Info */}
              <div className="rounded-2xl bg-ds-ink/[0.04] border border-ds-ink/14 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      ref={fileAddInputRef}
                      type="file"
                      multiple
                      className="hidden"
                      onChange={(e) => {
                        handleAppendFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={folderAddInputRef}
                      type="file"
                      multiple
                      webkitdirectory=""
                      className="hidden"
                      onChange={(e) => {
                        handleAppendFiles(e.target.files);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => fileAddInputRef.current?.click()}
                      className="h-8 px-3 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/16 text-xs font-semibold text-ds-ink flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>파일 추가</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => folderAddInputRef.current?.click()}
                      className="h-8 px-3 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/16 text-xs font-semibold text-ds-ink flex items-center gap-1.5 cursor-pointer"
                    >
                      <FolderOpen className="w-3.5 h-3.5" />
                      <span>폴더 선택</span>
                    </button>
                    <label className="inline-flex items-center gap-1.5 text-xs text-ds-ink/75 cursor-pointer select-none pl-1">
                      <input
                        type="checkbox"
                        checked={prependFolderName}
                        onChange={(e) => setPrependFolderName(e.target.checked)}
                        className="rounded border-ds-ink/30 accent-sky-400 cursor-pointer"
                      />
                      <span>폴더 이름을 문서 이름 앞에 붙이기</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-1.5 text-[10.5px]">
                    <span className="px-2 py-0.5 rounded-md bg-ds-ink/8 border border-ds-ink/12 text-ds-ink/75 flex items-center gap-1">
                      <FileText className="w-3 h-3 ds-accent-icon" />
                      한글(HWP) 지원
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-ds-ink/8 border border-ds-ink/12 text-ds-ink/75 flex items-center gap-1">
                      <FileSearch className="w-3 h-3 ds-accent-icon" />
                      PDF·이미지 자동 OCR
                    </span>
                  </div>
                </div>

                <div className="rounded-xl bg-ds-surface-deep/80 border border-ds-ink/10 px-3 py-2 text-[11px] text-ds-ink/60 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="font-semibold text-ds-ink/80">지원 형식</span>
                  <span>HWP · HWPX · DOC · DOCX · XLS · XLSX · PPT · PPTX · PDF · HTML · 이미지(JPG·PNG·GIF)</span>
                </div>
              </div>

              {/* 2. 문서 접근 범위 (4 Cards) + 참조 (CC) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-ds-ink">
                    문서 접근 범위
                  </h3>
                  <span className="text-[11px] text-ds-ink/50">
                    귀속 본부: AX 연구소
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {ACCESS_SCOPE_OPTIONS.map((opt) => {
                    const selected = accessScope === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAccessScope(opt.id)}
                        className={`text-left rounded-2xl p-3 border transition-all cursor-pointer flex items-start gap-2.5 ${
                          selected
                            ? 'ds-surface-card-active border-ds-accent shadow-sm'
                            : 'bg-ds-ink/[0.04] border-ds-ink/14 hover:bg-ds-ink/[0.09] hover:border-ds-ink/25'
                        }`}
                      >
                        <span
                          className={`mt-0.5 w-3.5 h-3.5 rounded-full border flex items-center justify-center shrink-0 ${
                            selected ? 'border-ds-accent' : 'border-ds-ink/40'
                          }`}
                        >
                          {selected && (
                            <span className="w-1.5 h-1.5 rounded-full bg-ds-accent" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-ds-ink truncate">
                            {opt.title}
                          </div>
                          <div
                            className={`text-[11px] mt-0.5 truncate ${
                              selected ? 'ds-accent-text font-medium' : 'text-ds-ink/55'
                            }`}
                          >
                            {opt.sub}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* 참조 (CC) Section */}
                <div className="rounded-2xl bg-ds-ink/[0.03] border border-ds-ink/12 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] text-ds-ink/65">
                      <b className="text-ds-ink/90">참조</b> — 공개 범위와 무관하게 특정 개인이나 본부·팀 전체를 열람 대상으로 추가 지정
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setCcPickerMode((m) => (m === 'user' ? null : 'user'));
                          setCcSearch('');
                        }}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                          ccPickerMode === 'user'
                            ? 'ds-btn-solid'
                            : 'bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/14 text-ds-ink/85'
                        }`}
                      >
                        <UserPlus className="w-3 h-3" />
                        <span>참조 대상 선택</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCcPickerMode((m) => (m === 'team' ? null : 'team'));
                          setCcSearch('');
                        }}
                        className={`h-7 px-2.5 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                          ccPickerMode === 'team'
                            ? 'ds-btn-solid'
                            : 'bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/14 text-ds-ink/85'
                        }`}
                      >
                        <Building2 className="w-3 h-3" />
                        <span>참조 본부/팀 선택</span>
                      </button>
                    </div>
                  </div>

                  {/* Selected CC Chips */}
                  {ccUsers.length > 0 || ccTeams.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {ccUsers.map((name) => (
                        <span
                          key={`u-${name}`}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full ds-accent-badge text-[11px] font-semibold"
                        >
                          <Users className="w-3 h-3" />
                          {name}
                          <button
                            type="button"
                            onClick={() =>
                              setCcUsers((prev) => prev.filter((x) => x !== name))
                            }
                            className="hover:opacity-70 cursor-pointer ml-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                      {ccTeams.map((team) => (
                        <span
                          key={`t-${team}`}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full ds-badge-info text-[11px] font-semibold"
                        >
                          <Building2 className="w-3 h-3" />
                          {team}
                          <button
                            type="button"
                            onClick={() =>
                              setCcTeams((prev) => prev.filter((x) => x !== team))
                            }
                            className="hover:opacity-70 cursor-pointer ml-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ) : (
                    <div className="text-[11px] text-ds-ink/45">참조 없음</div>
                  )}

                  {/* Inline CC Picker */}
                  {ccPickerMode && (
                    <div className="pt-2 border-t border-ds-ink/10 space-y-2">
                      <input
                        type="text"
                        value={ccSearch}
                        onChange={(e) => setCcSearch(e.target.value)}
                        placeholder={
                          ccPickerMode === 'user'
                            ? '이름 또는 부서 검색...'
                            : '본부·팀 이름 검색...'
                        }
                        className="w-full rounded-lg bg-ds-surface-deep border border-ds-ink/16 px-3 py-1.5 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-accent"
                      />
                      <div className="flex flex-wrap gap-1.5 max-h-[110px] overflow-y-auto mr-scroll">
                        {ccPickerMode === 'user'
                          ? users
                              .filter((u) => {
                                const q = ccSearch.trim().toLowerCase();
                                if (!q) return true;
                                return (
                                  u.name.toLowerCase().includes(q) ||
                                  u.department.toLowerCase().includes(q)
                                );
                              })
                              .slice(0, 18)
                              .map((u) => {
                                const label = `${u.name} (${u.department})`;
                                const picked = ccUsers.includes(label);
                                return (
                                  <button
                                    key={u.id}
                                    type="button"
                                    onClick={() =>
                                      setCcUsers((prev) =>
                                        picked
                                          ? prev.filter((x) => x !== label)
                                          : [...prev, label]
                                      )
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                                      picked
                                        ? 'ds-btn-solid'
                                        : 'bg-ds-ink/8 hover:bg-ds-ink/16 text-ds-ink/80'
                                    }`}
                                  >
                                    {label}
                                  </button>
                                );
                              })
                          : availableTeams
                              .filter((t) =>
                                t.toLowerCase().includes(ccSearch.trim().toLowerCase())
                              )
                              .map((team) => {
                                const picked = ccTeams.includes(team);
                                return (
                                  <button
                                    key={team}
                                    type="button"
                                    onClick={() =>
                                      setCcTeams((prev) =>
                                        picked
                                          ? prev.filter((x) => x !== team)
                                          : [...prev, team]
                                      )
                                    }
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                                      picked
                                        ? 'ds-btn-solid'
                                        : 'bg-ds-ink/8 hover:bg-ds-ink/16 text-ds-ink/80'
                                    }`}
                                  >
                                    {team}
                                  </button>
                                );
                              })}
                      </div>
                    </div>
                  )}

                  <p className="text-[10.5px] text-ds-ink/45 leading-relaxed">
                    등록 시 귀속 본부는 게시자의 본부(AX 연구소)로 자동 지정됩니다. 본부=귀속 본부 전체, 팀=내 팀만, 개인=본인만 열람하며 작성자는 항상 열람할 수 있습니다.
                  </p>
                </div>
              </div>

              {/* 3. 문서 분류 (수동 분류 | 자동 분류) + Staged File List */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <h3 className="text-xs font-bold text-ds-ink">문서 분류</h3>
                    <span className="px-2 py-0.5 rounded-md bg-ds-ink/8 border border-ds-ink/12 text-[10.5px] text-ds-ink/70">
                      AI 자동 분류 · 직접 지정도 가능
                    </span>
                  </div>

                  <div className="inline-flex rounded-xl bg-ds-surface-deep border border-ds-ink/14 p-0.5">
                    <button
                      type="button"
                      onClick={() => setClassificationMode('manual')}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                        classificationMode === 'manual'
                          ? 'ds-btn-solid shadow-sm'
                          : 'text-ds-ink/65 hover:text-ds-ink'
                      }`}
                    >
                      수동 분류
                    </button>
                    <button
                      type="button"
                      onClick={() => setClassificationMode('auto')}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 transition-all cursor-pointer ${
                        classificationMode === 'auto'
                          ? 'ds-btn-accent shadow-sm'
                          : 'text-ds-ink/65 hover:text-ds-ink'
                      }`}
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>자동 분류</span>
                    </button>
                  </div>
                </div>

                {classificationMode === 'auto' ? (
                  <div className="rounded-xl bg-ds-accent-soft/60 border border-ds-accent/30 px-3.5 py-2.5 text-[11.5px] text-ds-ink/85 leading-relaxed">
                    <b>자동 분류</b>로 등록합니다 — AI가 문서명·형식을 분석해 유형(복수 가능)과 프로젝트를 자동으로 지정합니다. 하단 <b>자동 분류 확인</b>으로 미리 검토·수정하거나, 바로 <b>문서 등록</b>을 누르면 완료됩니다.
                  </div>
                ) : (
                  <div className="rounded-2xl bg-ds-ink/[0.04] border border-ds-ink/14 p-3.5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-ds-ink/85">
                        수동 분류 일괄 적용 (파일별 개별 수정도 가능)
                      </span>
                      <button
                        type="button"
                        onClick={handleApplyBatchManual}
                        className="px-2.5 py-1 rounded-lg ds-btn-solid text-[11px] font-bold cursor-pointer"
                      >
                        전체 파일에 적용
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {DOCUMENT_TYPES.map((dt) => {
                        const picked = batchDocTypes.includes(dt);
                        return (
                          <button
                            key={dt}
                            type="button"
                            onClick={() =>
                              setBatchDocTypes((prev) =>
                                picked
                                  ? prev.length > 1
                                    ? prev.filter((t) => t !== dt)
                                    : prev
                                  : [...prev, dt]
                              )
                            }
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                              picked
                                ? 'ds-btn-accent'
                                : 'bg-ds-ink/8 hover:bg-ds-ink/16 text-ds-ink/75'
                            }`}
                          >
                            {dt}
                          </button>
                        );
                      })}
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <span className="text-[11px] text-ds-ink/60 shrink-0">
                          프로젝트
                        </span>
                        <div className="flex-1 flex items-center gap-1.5 px-2.5 h-8 rounded-lg ds-input">
                          <Search className="w-3.5 h-3.5 text-ds-ink/45 shrink-0" />
                          <input
                            type="text"
                            value={batchProjectSearch}
                            onChange={(e) =>
                              setBatchProjectSearch(e.target.value)
                            }
                            placeholder="프로젝트명 또는 프로젝트 코드 검색"
                            aria-label="프로젝트명 또는 프로젝트 코드 검색"
                            className="flex-1 min-w-0 bg-transparent text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                          />
                          {batchProjectSearch && (
                            <button
                              type="button"
                              onClick={() => setBatchProjectSearch('')}
                              aria-label="프로젝트 검색어 지우기"
                              className="text-ds-ink/45 hover:text-ds-ink cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="max-h-[124px] overflow-y-auto mr-scroll rounded-xl border border-ds-ink/12 bg-ds-surface-deep/60 p-1 space-y-0.5">
                        {filteredBatchProjects.length > 0 ? (
                          filteredBatchProjects.map((proj) => {
                            const selected = batchProject === proj.name;
                            return (
                              <button
                                key={proj.name}
                                type="button"
                                onClick={() => setBatchProject(proj.name)}
                                className={`w-full px-2.5 py-1.5 rounded-lg text-left text-[11.5px] flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-ds-accent/15 text-ds-ink font-semibold'
                                    : 'text-ds-ink/82 hover:bg-ds-ink/[0.07]'
                                }`}
                              >
                                <span className="min-w-0 flex-1 flex items-center gap-2">
                                  <span className="truncate">{proj.name}</span>
                                  {proj.code && (
                                    <span className="text-[10.5px] font-mono text-ds-ink/50 tabular-nums shrink-0">
                                      {proj.code}
                                    </span>
                                  )}
                                </span>
                                {selected && (
                                  <Check className="w-3.5 h-3.5 ds-accent-icon shrink-0" />
                                )}
                              </button>
                            );
                          })
                        ) : (
                          <div className="py-3 text-center text-[11px] text-ds-ink/45">
                            검색 결과가 없습니다.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Staged Files List */}
                <div className="space-y-2">
                  {stagedItems.length > 0 ? (
                    stagedItems.map((item) => {
                      const baseName =
                        item.file.name.replace(/\.[^.]+$/, '') || item.file.name;
                      const previewName =
                        prependFolderName && item.folderName
                          ? `[${item.folderName}] ${baseName}`
                          : item.file.name;
                      const activeTypes =
                        classificationMode === 'auto'
                          ? item.autoDocTypes
                          : item.manualDocTypes;
                      const activeProj =
                        classificationMode === 'auto'
                          ? item.autoProject
                          : item.manualProject;
                      const showInlineEditor =
                        classificationMode === 'manual' || reviewAutoOpen;

                      return (
                        <div
                          key={item.id}
                          className="rounded-2xl bg-ds-ink/[0.04] border border-ds-ink/14 p-3 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0 flex-1">
                              <span className="w-10 h-10 rounded-xl bg-ds-surface-deep border border-ds-ink/16 flex items-center justify-center text-[10px] font-mono font-bold ds-accent-text shrink-0">
                                {item.format}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-ds-ink truncate">
                                  {previewName}
                                </div>
                                <div className="text-[11px] text-ds-ink/55 flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                                  <span className="tabular-nums">{item.sizeLabel}</span>
                                  <span>·</span>
                                  <span className="truncate">{activeProj}</span>
                                  {activeTypes.map((dt) => (
                                    <span
                                      key={dt}
                                      className="px-1.5 py-0.5 rounded bg-ds-ink/10 text-[10px] font-semibold text-ds-ink/85"
                                    >
                                      {dt}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold ${
                                  classificationMode === 'auto'
                                    ? 'ds-accent-badge'
                                    : 'bg-ds-ink/12 text-ds-ink/80'
                                }`}
                              >
                                {classificationMode === 'auto'
                                  ? '자동 분류'
                                  : '수동 지정'}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setStagedItems((prev) =>
                                    prev.filter((x) => x.id !== item.id)
                                  )
                                }
                                aria-label={`${item.file.name} 제거`}
                                className="w-7 h-7 rounded-lg bg-ds-ink/8 hover:bg-status-danger/20 hover:text-status-danger-text flex items-center justify-center text-ds-ink/60 transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Expandable Tag & Project Editor (Manual mode OR Auto-Classification Review) */}
                          {showInlineEditor && (
                            <div className="pt-2.5 border-t border-ds-ink/10 space-y-2">
                              <div className="flex flex-wrap items-center gap-1">
                                <span className="text-[10.5px] text-ds-ink/55 mr-1">
                                  유형:
                                </span>
                                {DOCUMENT_TYPES.map((dt) => {
                                  const picked = activeTypes.includes(dt);
                                  return (
                                    <button
                                      key={dt}
                                      type="button"
                                      onClick={() =>
                                        handleToggleItemDocType(
                                          item.id,
                                          dt,
                                          classificationMode
                                        )
                                      }
                                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                                        picked
                                          ? 'ds-btn-solid'
                                          : 'bg-ds-ink/6 hover:bg-ds-ink/14 text-ds-ink/65'
                                      }`}
                                    >
                                      {dt}
                                    </button>
                                  );
                                })}
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-[10.5px] text-ds-ink/55 shrink-0">
                                  프로젝트:
                                </span>
                                <select
                                  value={activeProj}
                                  onChange={(e) =>
                                    handleChangeItemProject(
                                      item.id,
                                      e.target.value,
                                      classificationMode
                                    )
                                  }
                                  className="flex-1 rounded-lg bg-ds-surface-deep border border-ds-ink/14 px-2.5 py-1 text-[11px] text-ds-ink focus:outline-none focus:border-ds-accent"
                                >
                                  {projectOptions.map((proj) => (
                                    <option
                                      key={proj.name}
                                      value={proj.name}
                                      className="bg-ds-surface-deep text-ds-ink"
                                    >
                                      {proj.code
                                        ? `${proj.name} (${proj.code})`
                                        : proj.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })
                  ) : (
                    <div className="rounded-2xl border border-dashed border-ds-ink/18 py-8 text-center text-xs text-ds-ink/55">
                      등록할 파일이 없습니다. 상단 &lsquo;파일 추가&rsquo; 또는 &lsquo;폴더 선택&rsquo;으로 파일을 추가하세요.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Footer Action Bar */}
            <div className="px-5 sm:px-6 py-3.5 border-t border-ds-ink/12 bg-ds-ink/[0.03] flex flex-wrap items-center justify-between gap-2.5 shrink-0">
              <div className="text-xs text-ds-ink/65 tabular-nums">
                <b className="text-ds-ink">{stagedItems.length}개 파일</b> ·{' '}
                {selectedScopeMeta.title.replace(' (기본)', '')} ({selectedScopeMeta.sub})
                {ccUsers.length + ccTeams.length > 0 && (
                  <span> · 참조 {ccUsers.length + ccTeams.length}곳</span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {classificationMode === 'auto' && stagedItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setReviewAutoOpen((v) => !v)}
                    className={`h-9 px-3.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      reviewAutoOpen
                        ? 'ds-btn-accent'
                        : 'bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/16 text-ds-ink'
                    }`}
                  >
                    {reviewAutoOpen ? '자동 분류 닫기' : '자동 분류 확인'}
                  </button>
                )}

                <button
                  type="button"
                  disabled={stagedItems.length === 0}
                  onClick={() => setStagedItems([])}
                  className="h-9 px-3.5 rounded-xl bg-ds-ink/8 hover:bg-ds-ink/16 disabled:opacity-35 border border-ds-ink/14 text-xs font-semibold text-ds-ink/80 transition-colors cursor-pointer whitespace-nowrap"
                >
                  목록 비우기
                </button>

                <button
                  type="button"
                  disabled={stagedItems.length === 0}
                  onClick={handleSubmit}
                  className="h-9 px-5 rounded-xl ds-btn-solid disabled:opacity-40 text-xs font-bold flex items-center gap-1.5 transition-all active:scale-[0.98] cursor-pointer shadow-md whitespace-nowrap"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>문서 등록</span>
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
