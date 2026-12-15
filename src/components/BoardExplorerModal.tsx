import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Eye,
  MessageSquare,
  PenLine,
  Search,
  Send,
  X,
} from 'lucide-react';
import {
  BoardCategory,
  BoardWidgetState,
  RoomColorTheme,
} from '../types/bedroom';

const BOARD_CATEGORIES: BoardCategory[] = ['공지', '업무', '자료', 'Q&A', '자유'];
const MODAL_PAGE_SIZE = 10;

interface BoardExplorerModalProps {
  isOpen: boolean;
  onClose: () => void;
  boardState: BoardWidgetState;
  theme: RoomColorTheme;
  onUpdateBoard: (patch: Partial<BoardWidgetState>) => void;
  onAddBoardPost: (
    category: BoardCategory,
    title: string,
    content: string
  ) => void;
  onToggleBoardBookmark: (postId: string) => void;
  onOpenBoardPost: (postId: string) => void;
  onAddBoardComment: (postId: string, text: string) => void;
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
  onUpdateBoard,
  onAddBoardPost,
  onToggleBoardBookmark,
  onOpenBoardPost,
  onAddBoardComment,
}) => {
  const [modalPage, setModalPage] = useState<number>(1);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const bookmarkedCount = useMemo(
    () => boardState.posts.filter((p) => p.bookmarked).length,
    [boardState.posts]
  );

  const filteredPosts = useMemo(() => {
    const q = boardState.query.trim().toLowerCase();
    return boardState.posts
      .filter((p) => {
        if (boardState.bookmarkOnly && !p.bookmarked) return false;
        if (
          boardState.categoryFilter !== '전체' &&
          p.category !== boardState.categoryFilter
        ) {
          return false;
        }
        if (!q) return true;
        return (
          p.title.toLowerCase().includes(q) ||
          p.author.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.content.toLowerCase().includes(q)
        );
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

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="board-explorer-modal"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-[130] bg-black/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="ds-modal-shell border border-ds-ink/18 rounded-3xl w-full max-w-[920px] h-[min(86dvh,740px)] flex flex-col overflow-hidden text-ds-ink shadow-2xl"
          >
            {/* Header */}
            <div className="px-5 sm:px-6 py-4 border-b border-ds-ink/12 flex items-center justify-between gap-3 shrink-0 bg-ds-ink/[0.03]">
              <div className="flex items-center gap-2.5 min-w-0">
                {(activePost || boardState.isComposing) && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBoard({
                        selectedPostId: null,
                        isComposing: false,
                      })
                    }
                    aria-label="게시판 목록으로 돌아가기"
                    className="w-8 h-8 rounded-full bg-ds-ink/10 hover:bg-ds-ink/20 border border-ds-ink/15 flex items-center justify-center text-ds-ink/85 transition-colors cursor-pointer shrink-0"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                )}
                <h2 className="font-display text-base sm:text-lg font-bold tracking-tight text-ds-ink truncate">
                  {boardState.isComposing
                    ? '새 글 작성'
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
                        selectedPostId: null,
                      })
                    }
                    className="ds-btn-solid px-3.5 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-sm"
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

            {/* Body */}
            {boardState.isComposing ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const title = boardState.draftTitle.trim();
                  if (!title) return;
                  onAddBoardPost(
                    boardState.draftCategory,
                    title,
                    boardState.draftContent.trim() ||
                      '상세 내용이 등록되었습니다.'
                  );
                  setModalPage(1);
                }}
                className="flex-1 min-h-0 p-5 sm:p-6 flex flex-col gap-3.5"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  {BOARD_CATEGORIES.map((cat) => {
                    const selected = boardState.draftCategory === cat;
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => onUpdateBoard({ draftCategory: cat })}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                          selected
                            ? 'ds-btn-solid'
                            : 'bg-ds-ink/8 text-ds-ink/70 hover:bg-ds-ink/16 hover:text-ds-ink'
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
                  className="w-full rounded-xl bg-ds-ink/10 border border-ds-ink/18 px-4 py-2.5 text-sm text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-ink/55"
                />
                <textarea
                  value={boardState.draftContent}
                  onChange={(e) =>
                    onUpdateBoard({ draftContent: e.target.value })
                  }
                  placeholder="공유할 내용을 작성해 주세요..."
                  className="flex-1 min-h-0 resize-none rounded-xl bg-ds-ink/10 border border-ds-ink/18 px-4 py-3 text-sm text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-ink/55 mr-scroll"
                />
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBoard({
                        isComposing: false,
                        draftTitle: '',
                        draftContent: '',
                      })
                    }
                    className="px-4 py-2 rounded-full bg-ds-ink/10 hover:bg-ds-ink/18 text-xs font-semibold text-ds-ink/80 cursor-pointer"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={!boardState.draftTitle.trim()}
                    className="px-5 py-2 rounded-full ds-btn-solid disabled:opacity-40 text-xs font-bold cursor-pointer"
                  >
                    등록하기
                  </button>
                </div>
              </form>
            ) : activePost ? (
              <div className="flex-1 min-h-0 flex flex-col p-5 sm:p-6 gap-4 overflow-hidden">
                <div className="flex flex-col gap-2 shrink-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold border ${
                        activePost.category === '공지'
                          ? 'ds-accent-badge'
                          : 'bg-ds-ink/10 border-ds-ink/18 text-ds-ink/85'
                      }`}
                    >
                      {activePost.category}
                    </span>
                    <span className="text-xs text-ds-ink/55">
                      {activePost.author} · {activePost.date}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs text-ds-ink/50 ml-auto tabular-nums">
                      <Eye className="w-3.5 h-3.5" />
                      {activePost.views}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-bold text-ds-ink leading-snug">
                    {activePost.title}
                  </h3>
                </div>

                <div
                  data-scroll-area
                  className="flex-1 min-h-0 overflow-y-auto mr-scroll space-y-4 pr-1"
                >
                  <div className="rounded-2xl bg-ds-ink/[0.05] border border-ds-ink/12 p-4 text-sm text-ds-ink/88 leading-relaxed whitespace-pre-wrap">
                    {activePost.content}
                  </div>

                  <div className="space-y-2">
                    <div className="text-xs font-semibold text-ds-ink/70">
                      댓글 {activePost.comments.length}
                    </div>
                    {activePost.comments.length > 0 ? (
                      <div className="space-y-2">
                        {activePost.comments.map((c) => (
                          <div
                            key={c.id}
                            className="rounded-xl bg-ds-ink/[0.05] border border-ds-ink/10 px-3.5 py-2.5"
                          >
                            <div className="flex items-center justify-between text-[11px] text-ds-ink/55 mb-1">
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
                      <p className="text-xs text-ds-ink/45">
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
                  className="flex items-center gap-2 shrink-0 pt-2 border-t border-ds-ink/12"
                >
                  <input
                    type="text"
                    value={boardState.draftComment}
                    onChange={(e) =>
                      onUpdateBoard({ draftComment: e.target.value })
                    }
                    placeholder="댓글을 입력하세요..."
                    className="flex-1 rounded-xl bg-ds-ink/10 border border-ds-ink/18 px-3.5 py-2 text-xs text-ds-ink placeholder:text-ds-ink/45 focus:outline-none focus:border-ds-ink/55"
                  />
                  <button
                    type="submit"
                    disabled={!boardState.draftComment.trim()}
                    className="h-9 px-3.5 rounded-xl ds-btn-solid disabled:opacity-40 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>등록</span>
                  </button>
                </form>
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {/* Filter & Search Bar */}
                <div className="px-5 sm:px-6 py-3.5 border-b border-ds-ink/10 flex flex-col gap-2.5 shrink-0 bg-ds-ink/[0.02]">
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
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                            active
                              ? 'ds-btn-solid'
                              : 'bg-ds-ink/8 text-ds-ink/70 hover:bg-ds-ink/15 hover:text-ds-ink'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Paginated Post Table */}
                <div
                  data-scroll-area
                  className="flex-1 min-h-0 overflow-y-auto mr-scroll px-5 sm:px-6 divide-y divide-ds-ink/10"
                >
                  {pagedPosts.length > 0 ? (
                    pagedPosts.map((post) => {
                      const isNotice = post.category === '공지';
                      return (
                        <div
                          key={post.id}
                          className="py-3 px-2 -mx-2 rounded-xl hover:bg-ds-ink/[0.07] transition-colors flex items-center justify-between gap-3 group"
                        >
                          <button
                            type="button"
                            onClick={() => onOpenBoardPost(post.id)}
                            className="flex items-center gap-2.5 min-w-0 flex-1 text-left cursor-pointer"
                          >
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border shrink-0 ${
                                isNotice
                                  ? 'ds-accent-badge'
                                  : 'bg-ds-ink/10 border-ds-ink/18 text-ds-ink/82'
                              }`}
                            >
                              {post.category}
                            </span>
                            <span className="text-[13px] font-medium text-ds-ink/92 group-hover:text-ds-ink truncate">
                              {post.title}
                            </span>
                            {post.comments.length > 0 && (
                              <span className="inline-flex items-center gap-0.5 text-[11px] text-ds-ink/50 shrink-0 tabular-nums">
                                <MessageSquare className="w-3 h-3" />
                                {post.comments.length}
                              </span>
                            )}
                          </button>

                          <div className="flex items-center gap-3 shrink-0">
                            <span className="text-xs text-ds-ink/55 whitespace-nowrap">
                              {post.author}
                            </span>
                            <span className="text-xs text-ds-ink/45 whitespace-nowrap tabular-nums w-11 text-right">
                              {post.date}
                            </span>
                            <span className="inline-flex items-center justify-end gap-1 text-xs text-ds-ink/45 tabular-nums w-11">
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              {post.views}
                            </span>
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

                {/* Pagination Footer */}
                <div className="px-5 sm:px-6 py-3 border-t border-ds-ink/12 flex items-center justify-between gap-2 shrink-0 bg-ds-ink/[0.02]">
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
                            className={`min-w-8 h-8 px-2 rounded-lg text-xs font-semibold tabular-nums transition-colors cursor-pointer ${
                              item === safePage
                                ? 'ds-btn-solid'
                                : 'bg-ds-ink/6 hover:bg-ds-ink/14 text-ds-ink/75'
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
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
