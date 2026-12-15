import { type FormEvent, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  Film,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Send,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import type { Person, Post } from '../types';

interface PostCardProps {
  post: Post;
  person: Person;
  isAgeVerified: boolean;
  onRequestAgeVerify: () => void;
  isAdminMode: boolean;
  onToggleRating?: (postId: string) => void;
  onDeletePost?: (postId: string) => void;
  onDeleteComment?: (postId: string, commentId: string) => void;
  onToggleLike: (postId: string) => void | Promise<void>;
  onAddComment: (postId: string, nickname: string, message: string) => Promise<void>;
  onSelectPerson?: (personId: string) => void;
  defaultCommentsOpen?: boolean;
}

export function PostCard({
  post,
  person,
  isAgeVerified,
  onRequestAgeVerify,
  isAdminMode,
  onToggleRating,
  onDeletePost,
  onDeleteComment,
  onToggleLike,
  onAddComment,
  onSelectPerson,
  defaultCommentsOpen = false,
}: PostCardProps) {
  const [commentsOpen, setCommentsOpen] = useState(defaultCommentsOpen);
  const [nickname, setNickname] = useState('');
  const [message, setMessage] = useState('');
  const [commentSubmitting, setCommentSubmitting] = useState(false);
  const [commentError, setCommentError] = useState<string | null>(null);
  const [popping, setPopping] = useState(false);

  const isBlurred = post.rating === '18+' && !isAgeVerified;

  const handleLike = () => {
    setPopping(true);
    onToggleLike(post.id);
    window.setTimeout(() => setPopping(false), 340);
  };

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const cleanNick = nickname.trim();
    const cleanMsg = message.trim();
    if (!cleanNick || !cleanMsg || commentSubmitting) return;
    setCommentError(null);
    setCommentSubmitting(true);
    try {
      await onAddComment(post.id, cleanNick, cleanMsg);
      setMessage('');
      setCommentsOpen(true);
    } catch (err) {
      setCommentError(
        err instanceof Error ? err.message : 'Unable to post comment right now.'
      );
    } finally {
      setCommentSubmitting(false);
    }
  };

  return (
    <article className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xs transition hover:border-neutral-300/80">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => onSelectPerson?.(person.id)}
          disabled={!onSelectPerson}
          className={`flex min-w-0 items-center gap-3 text-left ${
            onSelectPerson ? 'group cursor-pointer' : 'cursor-default'
          }`}
        >
          <span className="shrink-0 rounded-full bg-gradient-to-tr from-amber-400 via-rose-500 to-violet-600 p-[2px]">
            <img
              src={person.avatarUrl}
              alt={person.name}
              className="h-9 w-9 rounded-full border-2 border-white object-cover"
            />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-neutral-900 group-hover:text-rose-600">
              {person.name}
            </p>
            <p className="truncate text-xs text-neutral-400">{person.handle}</p>
          </div>
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {post.rating === '18+' && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-600 ring-1 ring-rose-200">
              <ShieldAlert className="h-3 w-3" />
              18+
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
              post.mediaType === 'video'
                ? 'bg-violet-50 text-violet-700'
                : 'bg-sky-50 text-sky-700'
            }`}
          >
            {post.mediaType === 'video' ? (
              <Film className="h-3 w-3" />
            ) : (
              <ImageIcon className="h-3 w-3" />
            )}
            {post.mediaType === 'video' ? 'Video' : 'Photo'}
          </span>
          <span className="text-xs font-medium text-neutral-400">{post.timestamp}</span>
        </div>
      </div>

      {/* Admin Moderation Bar */}
      {isAdminMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-neutral-100 bg-neutral-50/90 px-4 py-2">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Admin:
            </span>
            <button
              type="button"
              onClick={() => onToggleRating?.(post.id)}
              title="Switch content rating between Normal and 18+"
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                post.rating === '18+'
                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
              }`}
            >
              <span>Rating: {post.rating === '18+' ? '18+' : 'Normal'}</span>
              <span className="text-[10px] opacity-75">
                (Switch to {post.rating === '18+' ? 'Normal' : '18+'})
              </span>
            </button>
          </div>
          <button
            type="button"
            onClick={() => onDeletePost?.(post.id)}
            className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-600 transition hover:bg-rose-50 hover:text-rose-700"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete Post</span>
          </button>
        </div>
      )}

      {/* Media with 18+ Blur & Overlay */}
      <div className="relative overflow-hidden bg-neutral-100">
        {post.mediaType === 'video' ? (
          <video
            src={post.mediaUrl}
            controls={!isBlurred}
            playsInline
            loop
            preload="metadata"
            className={`max-h-[560px] w-full bg-neutral-950 object-contain transition duration-300 ${
              isBlurred ? 'pointer-events-none scale-110 select-none blur-2xl' : ''
            }`}
          />
        ) : (
          <img
            src={post.mediaUrl}
            alt={post.caption}
            loading="lazy"
            className={`max-h-[560px] w-full object-cover transition duration-300 ${
              isBlurred ? 'pointer-events-none scale-110 select-none blur-2xl' : ''
            }`}
          />
        )}

        {isBlurred && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950/45 p-6 text-center backdrop-blur-md">
            <button
              type="button"
              onClick={onRequestAgeVerify}
              className="group inline-flex flex-col items-center gap-2 rounded-2xl border border-white/25 bg-neutral-900/85 px-5 py-4 text-white shadow-xl backdrop-blur-sm transition hover:scale-[1.02] hover:bg-neutral-900 focus:outline-none focus:ring-2 focus:ring-rose-400"
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-rose-500/20 text-rose-300">
                <Eye className="h-5 w-5" />
              </span>
              <span className="text-sm font-semibold tracking-tight">
                18+ Sensitive Content — Click to reveal
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Actions & Caption */}
      <div className="px-4 py-3.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={handleLike}
              aria-pressed={post.likedByMe}
              aria-label={post.likedByMe ? 'Unlike post' : 'Like post'}
              className="group flex items-center gap-1.5 rounded-full py-1 pr-2 text-sm font-semibold transition focus:outline-none"
            >
              <Heart
                className={`h-6 w-6 transition ${
                  popping ? 'animate-heart-pop' : ''
                } ${
                  post.likedByMe
                    ? 'fill-rose-500 text-rose-500'
                    : 'text-neutral-700 group-hover:text-rose-500'
                }`}
                strokeWidth={1.9}
              />
              <span
                className={`tabular-nums ${
                  post.likedByMe ? 'text-rose-600' : 'text-neutral-800'
                }`}
              >
                {post.likes}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setCommentsOpen((prev) => !prev)}
              aria-expanded={commentsOpen}
              className="group flex items-center gap-1.5 rounded-full py-1 pr-2 text-sm font-medium text-neutral-700 transition hover:text-neutral-950 focus:outline-none"
            >
              <MessageCircle
                className="h-5.5 w-5.5 text-neutral-700 transition group-hover:text-neutral-950"
                strokeWidth={1.9}
              />
              <span className="tabular-nums">{post.comments.length}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setCommentsOpen((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500 transition hover:text-neutral-800"
          >
            <span>
              {commentsOpen
                ? 'Hide comments'
                : post.comments.length > 0
                  ? `View all ${post.comments.length} ${
                      post.comments.length === 1 ? 'comment' : 'comments'
                    }`
                  : 'Add a comment'}
            </span>
            {commentsOpen ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* Caption */}
        <p className="mt-2.5 text-sm leading-relaxed text-neutral-800">
          <button
            type="button"
            onClick={() => onSelectPerson?.(person.id)}
            disabled={!onSelectPerson}
            className={`mr-1.5 font-semibold text-neutral-900 ${
              onSelectPerson ? 'hover:text-rose-600 hover:underline' : ''
            }`}
          >
            {person.name}
          </button>
          {post.caption}
        </p>

        {/* Expandable Comments Section */}
        {commentsOpen && (
          <div className="mt-3.5 border-t border-neutral-100 pt-3">
            {post.comments.length === 0 ? (
              <p className="mb-3 text-xs text-neutral-400">
                No comments yet. Be the first to leave a note below.
              </p>
            ) : (
              <ul className="mb-3 max-h-52 space-y-2 overflow-y-auto pr-1">
                {post.comments.map((comment) => (
                  <li
                    key={comment.id}
                    className="flex items-start justify-between gap-2 rounded-xl bg-neutral-50 px-3 py-2 text-sm"
                  >
                    <p className="min-w-0 text-neutral-700">
                      <span className="mr-1.5 font-semibold text-neutral-900">
                        {comment.nickname}
                      </span>
                      <span className="break-words">{comment.message}</span>
                    </p>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="text-[11px] text-neutral-400">
                        {comment.timestamp}
                      </span>
                      {isAdminMode && onDeleteComment && (
                        <button
                          type="button"
                          onClick={() => onDeleteComment(post.id, comment.id)}
                          aria-label={`Delete comment by ${comment.nickname}`}
                          title="Delete comment"
                          className="rounded-md p-1 text-neutral-400 transition hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <form
              onSubmit={handleCommentSubmit}
              className="flex flex-col gap-2 sm:flex-row sm:items-center"
            >
              <input
                type="text"
                value={nickname}
                disabled={commentSubmitting}
                onChange={(e) => setNickname(e.target.value)}
                placeholder="Your nickname"
                maxLength={32}
                required
                className="w-full rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20 sm:w-36"
              />
              <div className="flex flex-1 items-center gap-2">
                <input
                  type="text"
                  value={message}
                  disabled={commentSubmitting}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write a comment..."
                  maxLength={280}
                  required
                  className="flex-1 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20"
                />
                <button
                  type="submit"
                  disabled={commentSubmitting || !nickname.trim() || !message.trim()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-neutral-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{commentSubmitting ? 'Posting...' : 'Post'}</span>
                </button>
              </div>
            </form>
            {commentError && (
              <p className="mt-2 text-xs font-medium text-rose-600">{commentError}</p>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
