import { useState } from 'react';
import {
  ArrowLeft,
  Eye,
  Film,
  Heart,
  Image as ImageIcon,
  MessageCircle,
  Play,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type { Person, Post, RatingFilter } from '../types';
import { PostCard } from './PostCard';
import { RatingFilterTabs } from './RatingFilterTabs';

interface ProfileViewProps {
  person: Person;
  posts: Post[];
  ratingFilter: RatingFilter;
  onSelectRatingFilter: (filter: RatingFilter) => void;
  isAgeVerified: boolean;
  onRequestAgeVerify: () => void;
  isAdminMode: boolean;
  onToggleRating: (postId: string) => void;
  onDeletePost: (postId: string) => void;
  onDeleteComment: (postId: string, commentId: string) => void;
  onBackToFeed: () => void;
  onToggleLike: (postId: string) => void | Promise<void>;
  onAddComment: (postId: string, nickname: string, message: string) => Promise<void>;
}

export function ProfileView({
  person,
  posts,
  ratingFilter,
  onSelectRatingFilter,
  isAgeVerified,
  onRequestAgeVerify,
  isAdminMode,
  onToggleRating,
  onDeletePost,
  onDeleteComment,
  onBackToFeed,
  onToggleLike,
  onAddComment,
}: ProfileViewProps) {
  const [activePostId, setActivePostId] = useState<string | null>(null);

  const photoCount = posts.filter((p) => p.mediaType === 'photo').length;
  const videoCount = posts.filter((p) => p.mediaType === 'video').length;

  const counts = {
    all: posts.length,
    normal: posts.filter((p) => p.rating === 'normal').length,
    adult: posts.filter((p) => p.rating === '18+').length,
  };

  const visiblePosts = posts.filter((post) => {
    if (ratingFilter === 'all') return true;
    return post.rating === ratingFilter;
  });

  const activePost = activePostId ? posts.find((p) => p.id === activePostId) ?? null : null;

  return (
    <section className="space-y-6">
      {/* Back Button */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBackToFeed}
          className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 shadow-2xs transition hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-950"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All Feed</span>
        </button>
      </div>

      {/* Profile Header */}
      <div className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xs">
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
          <span className="shrink-0 rounded-full bg-gradient-to-tr from-amber-500 via-rose-500 to-violet-600 p-[3px] shadow-sm">
            <img
              src={person.avatarUrl}
              alt={person.name}
              className="h-22 w-22 rounded-full border-4 border-white object-cover sm:h-24 sm:w-24"
            />
          </span>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-col items-center gap-1 sm:flex-row sm:gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-neutral-900">
                {person.name}
              </h1>
              <span className="text-sm font-medium text-neutral-400">{person.handle}</span>
            </div>

            {person.bio && (
              <p className="mt-2 max-w-xl text-sm text-neutral-600">{person.bio}</p>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-neutral-100 px-3 py-1 text-xs font-semibold text-neutral-800">
                {posts.length} {posts.length === 1 ? 'post' : 'posts'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-medium text-sky-700">
                <ImageIcon className="h-3.5 w-3.5" />
                {photoCount} {photoCount === 1 ? 'photo' : 'photos'}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">
                <Film className="h-3.5 w-3.5" />
                {videoCount} {videoCount === 1 ? 'video' : 'videos'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <RatingFilterTabs
          activeFilter={ratingFilter}
          onSelectFilter={onSelectRatingFilter}
          counts={counts}
        />
      </div>

      {/* 3-Column Photo/Video Grid */}
      {visiblePosts.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-200 bg-white py-16 text-center">
          <p className="text-sm font-semibold text-neutral-700">
            {posts.length === 0
              ? 'No posts yet'
              : `No ${ratingFilter === '18+' ? '18+' : 'Normal'} posts for ${person.name}`}
          </p>
          <p className="mt-1 text-xs text-neutral-400">
            {posts.length === 0
              ? `Posts uploaded for ${person.name} will appear in this 3-column gallery.`
              : 'Try switching to All Posts to view the full gallery.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1.5 sm:gap-3">
          {visiblePosts.map((post) => {
            const isBlurred = post.rating === '18+' && !isAgeVerified;
            return (
              <div
                key={post.id}
                role="button"
                tabIndex={0}
                onClick={() => {
                  if (isBlurred) {
                    onRequestAgeVerify();
                  } else {
                    setActivePostId(post.id);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isBlurred) {
                      onRequestAgeVerify();
                    } else {
                      setActivePostId(post.id);
                    }
                  }
                }}
                className="group relative aspect-square cursor-pointer overflow-hidden rounded-lg bg-neutral-200 focus:outline-none focus:ring-2 focus:ring-rose-500 sm:rounded-xl"
              >
                {post.mediaType === 'video' ? (
                  <>
                    <video
                      src={post.mediaUrl}
                      muted
                      playsInline
                      preload="metadata"
                      className={`h-full w-full object-cover transition duration-300 ${
                        isBlurred
                          ? 'pointer-events-none scale-110 select-none blur-2xl'
                          : 'group-hover:scale-105'
                      }`}
                    />
                    {!isBlurred && (
                      <span className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs">
                        <Play className="h-3.5 w-3.5 fill-white" />
                      </span>
                    )}
                  </>
                ) : (
                  <img
                    src={post.mediaUrl}
                    alt={post.caption}
                    loading="lazy"
                    className={`h-full w-full object-cover transition duration-300 ${
                      isBlurred
                        ? 'pointer-events-none scale-110 select-none blur-2xl'
                        : 'group-hover:scale-105'
                    }`}
                  />
                )}

                {/* 18+ Badge when unblurred */}
                {!isBlurred && post.rating === '18+' && (
                  <span className="absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-rose-600/90 px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                    <ShieldAlert className="h-3 w-3" />
                    18+
                  </span>
                )}

                {/* Blur Overlay when 18+ & unverified */}
                {isBlurred ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-neutral-950/50 p-2 text-center backdrop-blur-md">
                    <span className="mb-1.5 flex h-7 w-7 items-center justify-center rounded-full bg-rose-500/25 text-rose-200 sm:h-8 sm:w-8">
                      <Eye className="h-4 w-4" />
                    </span>
                    <span className="rounded-lg bg-neutral-900/80 px-2 py-1 text-[10px] font-semibold leading-tight text-white shadow-sm sm:text-xs">
                      18+ Sensitive Content — Click to reveal
                    </span>
                  </div>
                ) : (
                  /* Hover Stats Overlay */
                  <div className="absolute inset-0 flex items-center justify-center gap-4 bg-black/45 opacity-0 transition duration-200 group-hover:opacity-100">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                      <Heart className="h-4 w-4 fill-white" />
                      {post.likes}
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                      <MessageCircle className="h-4 w-4 fill-white" />
                      {post.comments.length}
                    </span>
                  </div>
                )}

                {/* Admin Quick Controls on Grid Tile */}
                {isAdminMode && (
                  <div
                    className="absolute bottom-2 left-2 right-2 z-10 flex items-center justify-between gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleRating(post.id)}
                      className={`rounded-md px-2 py-1 text-[10px] font-bold shadow-sm transition ${
                        post.rating === '18+'
                          ? 'bg-rose-600 text-white hover:bg-rose-700'
                          : 'bg-white/95 text-neutral-800 hover:bg-white'
                      }`}
                      title={`Switch to ${post.rating === '18+' ? 'Normal' : '18+'}`}
                    >
                      {post.rating === '18+' ? '18+' : 'Normal'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeletePost(post.id)}
                      aria-label="Delete post"
                      title="Delete post"
                      className="flex h-6 w-6 items-center justify-center rounded-md bg-white/95 text-rose-600 shadow-sm transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Lightbox Modal for inspecting any grid post */}
      {activePost && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          onClick={() => setActivePostId(null)}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActivePostId(null)}
              aria-label="Close post detail"
              className="absolute right-3 top-3 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900/75 text-white shadow-sm transition hover:bg-neutral-900"
            >
              <X className="h-4 w-4" />
            </button>
            <PostCard
              post={activePost}
              person={person}
              isAgeVerified={isAgeVerified}
              onRequestAgeVerify={onRequestAgeVerify}
              isAdminMode={isAdminMode}
              onToggleRating={onToggleRating}
              onDeletePost={onDeletePost}
              onDeleteComment={onDeleteComment}
              onToggleLike={onToggleLike}
              onAddComment={onAddComment}
              defaultCommentsOpen={true}
            />
          </div>
        </div>
      )}
    </section>
  );
}
