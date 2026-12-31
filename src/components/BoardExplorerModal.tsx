import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Eye,
  Maximize,
  MessageSquare,
  Minimize,
  Pencil,
  PenLine,
  Search,
  Send,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  BoardCategory,
  BoardWidgetState,
  canBoardCategoryBeAnonymous,
  getBoardPostDisplayAuthor,
  matchesBoardPostQuery,
  RoomColorTheme,
} from '../types/bedroom';

const BOARD_CATEGORIES: BoardCategory[] = ['공지', '업무', '자료', 'Q&A', '자유'];
const MODAL_PAGE_SIZE = 10;

interface BoardExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
  boardState: BoardWidgetState;
  theme: RoomColorTheme;
  currentUserId?: string;
  onUpdateBoard: (patch: Partial<BoardWidgetState>) => void;
  onAddBoardPost: (
    category: BoardCategory,
    title: string,
    content: string,
    isAnonymous?: boolean
  ) => void;
  onUpdateBoardPost: (
    postId: string,
    category: BoardCategory,
    title: string,
    content: string,
    isAnonymous?: boolean
  ) => void;
  onDeleteBoardPost: (postId: string) => void;
  onToggleBoardBookmark: (postId: string) => void;
  onOpenBoardPost: (postId: string) => void;
  onAddBoardComment: (postId: string, text: string) => void;
  isFullscreenWorkspace?: boolean;
}

export function buildPaginationRange(
  current: number,
  total: number
): Array<number | 'ellipsis'> {
  if (total <= 5) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('ellipsis');
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export const BoardExplorerModal: React.FC<BoardExplorerModalProps> = ({
  isOpen,
  onClose,
  boardState,
  theme,
  currentUserId = 'current-user',
  onUpdateBoard,
  onAddBoardPost,
  onUpdateBoardPost,
  onDeleteBoardPost,
  onToggleBoardBookmark,
  onOpenBoardPost,
  onAddBoardComment,
  isFullscreenWorkspace = false,
}) => {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const effectiveFullscreen = isFullscreenWorkspace || isFullscreen;
  const [modalPage, setModalPage] = useState<number>(1);
  const [deleteConfirmPostId, setDeleteConfirmPostId] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (deleteConfirmPostId) {
          setDeleteConfirmPostId(null);
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose, deleteConfirmPostId]);

  const bookmarkedCount = useMemo(
    () => boardState.posts.filter((p) => p.bookmarked).length,
    [boardState.posts]
  );

  const filteredPosts = useMemo(() => {
    return boardState.posts
      .filter((p) => {
        if (boardState.bookmarkOnly && !p.bookmarked) return false;
        if (
          boardState.categoryFilter !== '전체' &&
          p.category !== boardState.categoryFilter
        ) {
          return false;
        }
        return matchesBoardPostQuery(p, boardState.query, true);
      })
      .sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        if (boardState.sortBy === 'views') return b.views - a.views;
        return 0;
      });
  }, [
    boardState.posts,
    boardState.query,
    boardState.bookmarkOnly,
    boardState.categoryFilter,
    boardState.sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredPosts.length / MODAL_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, modalPage), totalPages);
  const pagedPosts = filteredPosts.slice(
    (safePage - 1) * MODAL_PAGE_SIZE,
    safePage * MODAL_PAGE_SIZE
  );

  const activePost = boardState.selectedPostId
    ? boardState.posts.find((p) => p.id === boardState.selectedPostId) ?? null
    : null;

  const getCategoryBadgeClass = (category: BoardCategory): string => {
    switch (category) {
      case '공지':
        return 'ds-accent-badge';
      case '자료':
        return 'ds-badge-success';
      case 'Q&A':
        return 'ds-badge-warning';
      case '업무':
        return 'bg-ds-ink/[0.08] border-ds-border text-ds-ink/85';
      default:
        return 'bg-ds-ink/[0.04] border-ds-border-subtle text-ds-ink/70';
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="board-explorer-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.08 } }}
          transition={{ duration: 0.14 }}
          onClick={effectiveFullscreen ? undefined : onClose}
          className={`fixed inset-0 z-[130] flex justify-center ${
            effectiveFullscreen
              ? 'items-stretch p-0 bg-ds-base'
              : 'items-center ds-modal-scrim backdrop-blur-md p-3 sm:p-6'
          }`}
        >
          <motion.div
            initial={
              effectiveFullscreen
                ? false
                : { opacity: 0, scale: 0.96, y: 14 }
            }
            animate={
              effectiveFullscreen
                ? { opacity: 1 }
                : { opacity: 1, scale: 1, y: 0 }
            }
            exit={
              effectiveFullscreen
                ? { opacity: 0, transition: { duration: 0.08 } }
                : { opacity: 0, scale: 0.96, y: 12 }
            }
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            style={
              effectiveFullscreen
                ? { backgroundColor: 'var(--ds-bg-base)' }
                : undefined
            }
            className={`ds-modal-shell flex flex-col overflow-hidden text-ds-ink transition-all duration-200 ${
              effectiveFullscreen
                ? 'ds-modal-shell-opaque w-full h-full max-h-full pt-[56px] md:pt-0 rounded-none border-0 shadow-none'
                : 'border border-ds-border rounded-3xl w-full max-w-[920px] h-[min(86dvh,740px)] shadow-2xl'
            }`}
          >
            {/* Header */}
            <div className="px-4 sm:px-6 py-3 sm:py-3.5 border-b border-ds-border-subtle shrink-0 bg-ds-ink/[0.02]">
              <div className="w-full max-w-[1080px] mx-auto flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                {(activePost || boardState.isComposing) && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBoard({
                        selectedPostId: null,
                        isComposing: false,
                        editingPostId: null,
                        draftAnonymous: false,
                      })
                    }
                    aria-label="게시판 목록으로 돌아가기"
                    className="w-8 h-8 rounded-full ds-btn-ghost flex items-center justify-center text-ds-ink/85 transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-ds-ink truncate">
                  {boardState.isComposing
                    ? boardState.editingPostId
                      ? '게시글 수정'
                      : '새 글 작성'
                    : activePost
                      ? '게시글 상세'
                      : '사내 게시판'}
                </h2>
                {!boardState.isComposing && !activePost && (
                  <span className="text-xs text-ds-ink/55 tabular-nums whitespace-nowrap">
                    총 {filteredPosts.length}건
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {!boardState.isComposing && !activePost && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBoard({
                        isComposing: true,
                        editingPostId: null,
                        selectedPostId: null,
                        draftTitle: '',
                        draftContent: '',
                        draftAnonymous: false,
                      })
                    }
                    className="ds-btn-accent px-3.5 py-1.5 sm:py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-sm"
                  >
                    <PenLine className="w-3.5 h-3.5" />
                    <span>새 글 작성</span>
                  </button>
                )}
                {activePost && (
                  <button
                    type="button"
                    onClick={() => onToggleBoardBookmark(activePost.id)}
                    className="px-3 py-1.5 rounded-full bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/16 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                    style={
                      activePost.bookmarked
                        ? {
                            borderColor: `${theme.accentSlider}70`,
                            color: theme.accentSlider,
                            backgroundColor: `${theme.accentSlider}1c`,
                          }
                        : undefined
                    }
                  >
                    <Bookmark
                      className="w-3.5 h-3.5"
                      style={
                        activePost.bookmarked
                          ? { fill: theme.accentSlider }
                          : undefined
                      }
                    />
                    <span>{activePost.bookmarked ? '북마크됨' : '북마크'}</span>
                  </button>
                )}
                {!isFullscreenWorkspace && (
                  <button
                    type="button"
                    onClick={() => setIsFullscreen((prev) => !prev)}
                    title={isFullscreen ? '원래 크기로 축소' : '전체 화면'}
                    aria-label={isFullscreen ? '원래 크기로 축소' : '전체 화면으로 확대'}
                    aria-pressed={isFullscreen}
                    className="w-9 h-9 rounded-full bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/14 flex items-center justify-center text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer"
                  >
                    {isFullscreen ? (
                      <Minimize className="w-4 h-4" />
                    ) : (
                      <Maximize className="w-4 h-4" />
                    )}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="게시판 창 닫기"
                  className="w-9 h-9 rounded-full bg-ds-ink/8 hover:bg-ds-ink/16 border border-ds-ink/14 flex items-center justify-center text-ds-ink/80 hover:text-ds-ink transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              </div>
            </div>

            {/* Body */}
            {boardState.isComposing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const title = boardState.draftTitle.trim();
                  if (!title) return;
                  const allowAnon = canBoardCategoryBeAnonymous(
                    boardState.draftCategory
                  );
                  const isAnon = allowAnon && Boolean(boardState.draftAnonymous);
                  const content =
                    boardState.draftContent.trim() ||
                    '상세 내용이 등록되었습니다.';
                  if (boardState.editingPostId) {
                    onUpdateBoardPost(
                      boardState.editingPostId,
                      boardState.draftCategory,
                      title,
                      content,
                      isAnon
                    );
                  } else {
                    onAddBoardPost(
                      boardState.draftCategory,
                      title,
                      content,
                      isAnon
                    );
                    setModalPage(1);
                  }
                }}
                className="flex-1 min-h-0 w-full max-w-[820px] mx-auto p-4 sm:p-6 flex flex-col gap-3.5"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  {BOARD_CATEGORIES.map((cat) => {
                    const selected = boardState.draftCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() =>
                          onUpdateBoard({
                            draftCategory: cat,
                            ...(canBoardCategoryBeAnonymous(cat)
                              ? {}
                              : { draftAnonymous: false }),
                          })
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer border ${
                          selected
                            ? 'ds-surface-card-active border-ds-accent/40 text-ds-ink'
                            : 'bg-ds-ink/[0.05] border-ds-border-subtle text-ds-ink/70 hover:bg-ds-ink/[0.12] hover:text-ds-ink'
                        }`}
                      >
                        {cat}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="text"
                  value={boardState.draftTitle}
                  onChange={(e) => onUpdateBoard({ draftTitle: e.target.value })}
                  placeholder="게시글 제목을 입력하세요"
                  className="w-full rounded-xl ds-input px-4 py-2.5 text-sm text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                />
                <textarea
                  value={boardState.draftContent}
                  onChange={(e) =>
                    onUpdateBoard({ draftContent: e.target.value })
                  }
                  placeholder="공유할 내용을 작성해 주세요..."
                  className="flex-1 min-h-0 resize-none rounded-xl ds-input px-4 py-3 text-sm text-ds-ink placeholder:text-ds-ink/45 focus:outline-none mr-scroll"
                />
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  {/* Left: Anonymous Option Checkbox (disabled for 공지) */}
                  <div className="flex flex-col gap-1 min-w-0">
                    <label
                      className={`inline-flex items-center gap-2 text-xs font-medium select-none ${
                        canBoardCategoryBeAnonymous(boardState.draftCategory)
                          ? 'text-ds-ink/85 cursor-pointer'
                          : 'text-ds-ink/40 cursor-not-allowed'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={
                          canBoardCategoryBeAnonymous(boardState.draftCategory) &&
                          Boolean(boardState.draftAnonymous)
                        }
                        disabled={
                          !canBoardCategoryBeAnonymous(boardState.draftCategory)
                        }
                        onChange={(e) =>
                          onUpdateBoard({ draftAnonymous: e.target.checked })
                        }
                        className="w-3.5 h-3.5 accent-[var(--fd-accent)] cursor-pointer disabled:cursor-not-allowed"
                      />
                      <span>익명으로 작성</span>
                    </label>
                    {!canBoardCategoryBeAnonymous(boardState.draftCategory) ? (
                      <p className="text-[11px] text-ds-ink/45 pl-5">
                        공지사항은 익명으로 작성할 수 없습니다.
                      </p>
                    ) : boardState.draftAnonymous ? (
                      <p className="text-[11px] text-ds-ink/60 pl-5">
                        작성자 정보가 다른 사용자에게 표시되지 않습니다.
                      </p>
                    ) : null}
                  </div>

                  {/* Right: Existing Cancel & Submit Buttons */}
                  <div className="flex items-center justify-end gap-2 ml-auto shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBoard({
                          isComposing: false,
                          editingPostId: null,
                          draftTitle: '',
                          draftContent: '',
                          draftAnonymous: false,
                        })
                      }
                      className="px-4 py-2 rounded-full bg-ds-ink/10 hover:bg-ds-ink/18 text-xs font-semibold text-ds-ink/80 cursor-pointer"
                    >
                      취소
                    </button>
                    <button
                      type="submit"
                      disabled={!boardState.draftTitle.trim()}
                      className="px-5 py-2 rounded-full ds-btn-accent disabled:opacity-40 text-xs font-bold cursor-pointer"
                    >
                      {boardState.editingPostId ? '수정 저장' : '등록하기'}
                    </button>
                  </div>
                </div>
              </form>
            ) : activePost ? (
              <div className="flex-1 min-h-0 w-full max-w-[880px] mx-auto flex flex-col p-4 sm:p-6 gap-4 overflow-hidden">
                <div className="flex flex-col gap-2.5 pb-4 border-b border-ds-border-subtle shrink-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${getCategoryBadgeClass(
                        activePost.category
                      )}`}
                    >
                      {activePost.category}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs text-ds-ink/65 tabular-nums">
                      {activePost.isAnonymous && (
                        <span
                          aria-hidden="true"
                          className="w-4.5 h-4.5 rounded-full bg-ds-ink/12 border border-ds-ink/16 inline-flex items-center justify-center text-ds-ink/65 shrink-0"
                        >
                          <User className="w-2.5 h-2.5" />
                        </span>
                      )}
                      <span className="font-medium text-ds-ink/80">
                        {getBoardPostDisplayAuthor(activePost)}
                      </span>
                      <span aria-hidden="true" className="text-ds-ink/30">·</span>
                      <span>{activePost.date}</span>
                      <span aria-hidden="true" className="text-ds-ink/30">·</span>
                      <span className="inline-flex items-center gap-1 text-ds-ink/55">
                        <Eye className="w-3.5 h-3.5" />
                        {activePost.views}
                      </span>
                    </span>
                    <div className="ml-auto flex items-center gap-1.5">
                      {(activePost.authorId === currentUserId ||
                        (!activePost.authorId && activePost.author === '나')) && (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateBoard({
                                isComposing: true,
                                editingPostId: activePost.id,
                                draftCategory: activePost.category,
                                draftTitle: activePost.title,
                                draftContent: activePost.content,
                                draftAnonymous: Boolean(activePost.isAnonymous),
                              })
                            }
                            className="px-2.5 py-1 rounded-lg ds-btn-ghost text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>수정</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteConfirmPostId(activePost.id)}
                            className="px-2.5 py-1 rounded-lg ds-badge-danger hover:opacity-90 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-opacity"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>삭제</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-ds-ink leading-snug break-keep">
                    {activePost.title}
                  </h3>
                </div>

                <div
                  data-scroll-area
                  className="flex-1 min-h-0 overflow-y-auto mr-scroll space-y-5 pr-1"
                >
                  <div className="text-sm text-ds-ink/90 leading-7 whitespace-pre-wrap break-keep">
                    {activePost.content}
                  </div>

                  <div className="pt-4 border-t border-ds-border-subtle space-y-2.5">
                    <div className="text-xs font-semibold text-ds-ink/75 tabular-nums">
                      댓글 {activePost.comments.length}
                    </div>
                    {activePost.comments.length > 0 ? (
                      <div className="divide-y divide-ds-border-subtle rounded-xl bg-ds-ink/[0.03] border border-ds-border-subtle px-3.5">
                        {activePost.comments.map((c) => (
                          <div key={c.id} className="py-2.5">
                            <div className="flex items-center justify-between text-[11px] text-ds-ink/55 mb-1 tabular-nums">
                              <span className="font-semibold text-ds-ink/85">
                                {c.author}
                              </span>
                              <span>{c.date}</span>
                            </div>
                            <p className="text-xs text-ds-ink/85 leading-relaxed">
                              {c.text}
                            </p>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-ds-ink/50">
                        첫 댓글을 남겨보세요.
                      </p>
                    )}
                  </div>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = boardState.draftComment.trim();
                    if (!text) return;
                    onAddBoardComment(activePost.id, text);
                  }}
                  className="flex items-center gap-2 shrink-0 pt-3 pb-[max(0.25rem,env(safe-area-inset-bottom))] border-t border-ds-border-subtle"
                >
                  <input
                    type="text"
                    value={boardState.draftComment}
                    onChange={(e) =>
                      onUpdateBoard({ draftComment: e.target.value })
                    }
                    placeholder="댓글을 입력하세요..."
                    className="flex-1 rounded-xl ds-input px-3.5 py-2 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={!boardState.draftComment.trim()}
                    className="h-9 px-3.5 rounded-xl ds-btn-accent disabled:opacity-40 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>등록</span>
                  </button>
                </form>
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {/* Filter & Search Bar */}
                <div className="px-4 sm:px-6 py-3 border-b border-ds-border-subtle shrink-0 bg-ds-ink/[0.015]">
                  <div className="w-full max-w-[1080px] mx-auto flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px] flex items-center">
                      <Search className="w-3.5 h-3.5 text-ds-ink/50 absolute left-3 pointer-events-none" />
                      <input
                        type="text"
                        value={boardState.query}
                        onChange={(e) => {
                          onUpdateBoard({
                            query: e.target.value,
                            currentPage: 1,
                          });
                          setModalPage(1);
                        }}
                        placeholder="제목, 내용, 작성자 검색..."
                        className="w-full rounded-xl bg-ds-ink/10 border border-ds-ink/18 pl-9 pr-3 py-2 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-ink/55"
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onUpdateBoard({
                          sortBy:
                            boardState.sortBy === 'latest' ? 'views' : 'latest',
                          currentPage: 1,
                        });
                        setModalPage(1);
                      }}
                      className="h-9 px-3 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/16 text-xs font-semibold text-ds-ink/85 transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {boardState.sortBy === 'latest' ? '최신순' : '조회순'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        onUpdateBoard({
                          bookmarkOnly: !boardState.bookmarkOnly,
                          currentPage: 1,
                        });
                        setModalPage(1);
                      }}
                      className="h-9 px-3 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 border border-ds-ink/16 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                      style={
                        boardState.bookmarkOnly
                          ? {
                              borderColor: `${theme.accentSlider}75`,
                              color: theme.accentSlider,
                              backgroundColor: `${theme.accentSlider}20`,
                            }
                          : undefined
                      }
                    >
                      <Bookmark
                        className="w-3.5 h-3.5"
                        style={
                          boardState.bookmarkOnly
                            ? { fill: theme.accentSlider }
                            : undefined
                        }
                      />
                      <span>북마크</span>
                      <span className="text-[11px] opacity-80 tabular-nums">
                        {bookmarkedCount}
                      </span>
                    </button>
                  </div>

                  {/* Category Filter Tabs */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(['전체', ...BOARD_CATEGORIES] as const).map((cat) => {
                      const active = boardState.categoryFilter === cat;
                      return (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => {
                            onUpdateBoard({
                              categoryFilter: cat,
                              currentPage: 1,
                            });
                            setModalPage(1);
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer border ${
                            active
                              ? 'ds-surface-card-active border-ds-accent/40 text-ds-ink'
                              : 'bg-ds-ink/[0.05] border-ds-border-subtle text-ds-ink/70 hover:bg-ds-ink/[0.12] hover:text-ds-ink'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                  </div>
                </div>

                {/* Paginated Post Table — Centered max-w-[1080px] for effortless scanning */}
                <div
                  data-scroll-area
                  className="flex-1 min-h-0 overflow-y-auto mr-scroll px-4 sm:px-6"
                >
                  <div className="w-full max-w-[1080px] mx-auto divide-y divide-ds-border-subtle">
                  {pagedPosts.length > 0 ? (
                    pagedPosts.map((post) => {
                      return (
                        <div
                          key={post.id}
                          className="py-3 px-2 -mx-2 rounded-xl hover:bg-ds-ink/[0.06] transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-4 group"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenBoardPost(post.id)}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border shrink-0 ${getCategoryBadgeClass(
                                post.category
                              )}`}
                            >
                              {post.category}
                            </span>
                            <span className="text-[13.5px] font-medium text-ds-ink group-hover:text-ds-accent-text truncate transition-colors">
                              {post.title}
                            </span>
                            {post.comments.length > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] text-ds-ink/55 shrink-0 tabular-nums">
                                <MessageSquare className="w-3 h-3" />
                                {post.comments.length}
                              </span>
                            )}
                          </button>

                          <div className="flex items-center justify-between sm:justify-end gap-3 pl-0.5 sm:pl-0 shrink-0">
                            <div className="flex items-center gap-3 text-xs tabular-nums">
                              <span className="inline-flex items-center gap-1.5 text-ds-ink/65 whitespace-nowrap">
                                {post.isAnonymous && (
                                  <span
                                    aria-hidden="true"
                                    className="w-4 h-4 rounded-full bg-ds-ink/12 border border-ds-ink/16 inline-flex items-center justify-center text-ds-ink/60 shrink-0"
                                  >
                                    <User className="w-2.5 h-2.5" />
                                  </span>
                                )}
                                <span>{getBoardPostDisplayAuthor(post)}</span>
                              </span>
                              <span className="text-ds-ink/50 whitespace-nowrap sm:w-11 sm:text-right">
                                {post.date}
                              </span>
                              <span className="inline-flex items-center sm:justify-end gap-1 text-ds-ink/50 sm:w-12">
                                <Eye className="w-3.5 h-3.5 shrink-0" />
                                {post.views}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => onToggleBoardBookmark(post.id)}
                              aria-label={`${post.title} 북마크`}
                              className="p-1.5 rounded-lg hover:bg-ds-ink/12 transition-colors cursor-pointer"
                              style={
                                post.bookmarked
                                  ? { color: theme.accentSlider }
                                  : undefined
                              }
                            >
                              <Bookmark
                                className={`w-4 h-4 transition-colors ${
                                  post.bookmarked
                                    ? ''
                                    : 'text-ds-ink/35 hover:text-ds-ink/75'
                                }`}
                                style={
                                  post.bookmarked
                                    ? { fill: theme.accentSlider }
                                    : undefined
                                }
                              />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="py-16 text-center text-sm text-ds-ink/55">
                      {boardState.bookmarkOnly
                        ? '북마크한 게시글이 없습니다.'
                        : '조건에 맞는 게시글이 없습니다.'}
                    </div>
                  )}
                  </div>
                </div>

                {/* Pagination Footer */}
                <div className="px-4 sm:px-6 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-ds-border-subtle shrink-0 bg-ds-ink/[0.015]">
                  <div className="w-full max-w-[1080px] mx-auto flex items-center justify-between gap-2">
                  <span className="text-xs text-ds-ink/55 tabular-nums">
                    {filteredPosts.length > 0
                      ? `${(safePage - 1) * MODAL_PAGE_SIZE + 1}–${Math.min(
                          safePage * MODAL_PAGE_SIZE,
                          filteredPosts.length
                        )} / 총 ${filteredPosts.length}건`
                      : '총 0건'}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setModalPage((p) => Math.max(1, p - 1))}
                      aria-label="이전 페이지"
                      className="w-8 h-8 rounded-lg bg-ds-ink/8 hover:bg-ds-ink/16 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-ds-ink cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {buildPaginationRange(safePage, totalPages).map(
                      (item, idx) =>
                        item === 'ellipsis' ? (
                          <span
                            key={`el-${idx}`}
                            className="px-1.5 text-xs text-ds-ink/40"
                          >
                            …
                          </span>
                        ) : (
                          <button
                            key={item}
                            type="button"
                            onClick={() => setModalPage(item)}
                            className={`min-w-8 h-8 px-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer border ${
                              item === safePage
                                ? 'ds-surface-card-active border-ds-accent/40 text-ds-ink'
                                : 'bg-ds-ink/[0.05] border-transparent hover:bg-ds-ink/[0.12] text-ds-ink/75'
                            }`}
                          >
                            {item}
                          </button>
                        )
                    )}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() =>
                        setModalPage((p) => Math.min(totalPages, p + 1))
                      }
                      aria-label="다음 페이지"
                      className="w-8 h-8 rounded-lg bg-ds-ink/8 hover:bg-ds-ink/16 disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center text-ds-ink cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  </div>
                </div>
              </div>
            )}

            {/* Post Delete Confirmation Overlay */}
            <AnimatePresence>
              {deleteConfirmPostId && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setDeleteConfirmPostId(null)}
                  className="fixed inset-0 z-[150] ds-modal-scrim flex items-center justify-center p-4"
                >
                  <motion.div
                    role="dialog"
                    aria-modal="true"
                    aria-label="게시글 삭제 확인"
                    initial={{ opacity: 0, scale: 0.95, y: 8 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.95, y: 8 }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[360px] rounded-2xl ds-modal-shell border border-ds-border shadow-2xl p-5 text-ds-ink space-y-4"
                  >
                    <div className="flex items-start gap-2.5">
                      <span className="w-9 h-9 rounded-xl ds-badge-danger flex items-center justify-center shrink-0">
                        <Trash2 className="w-4 h-4" />
                      </span>
                      <div>
                        <h3 className="text-sm font-semibold text-ds-ink">
                          이 게시글을 삭제하시겠습니까?
                        </h3>
                        <p className="text-[11.5px] text-ds-ink/60 mt-0.5">
                          삭제된 게시글은 목록에서 즉시 제거됩니다.
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setDeleteConfirmPostId(null)}
                        className="px-3.5 py-2 rounded-xl bg-ds-ink/10 hover:bg-ds-ink/18 text-xs font-semibold text-ds-ink cursor-pointer"
                      >
                        취소
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteBoardPost(deleteConfirmPostId);
                          setDeleteConfirmPostId(null);
                        }}
                        className="px-3.5 py-2 rounded-xl ds-btn-danger-solid text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>삭제</span>
                      </button>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
