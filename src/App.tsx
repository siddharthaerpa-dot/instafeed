import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { AlertCircle, Plus, RefreshCw, ShieldCheck, Sparkles, X } from 'lucide-react';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import type { Comment, ContentRating, MediaType, Person, Post, RatingFilter } from './types';
import { createHandle, createInitialsAvatar } from './utils/avatar';
import { formatRelativeTime } from './utils/time';
import { Navbar } from './components/Navbar';
import { type DirectoryPerson, PeopleSidebar } from './components/PeopleSidebar';
import { PostCard } from './components/PostCard';
import { ProfileView } from './components/ProfileView';
import { AdminUploadModal, type NewPostPayload } from './components/AdminUploadModal';
import { AdminLoginModal } from './components/AdminLoginModal';
import { AgeGateModal } from './components/AgeGateModal';
import { RatingFilterTabs } from './components/RatingFilterTabs';

const AGE_SESSION_KEY = 'instafeed_age_verified';

type AgeGatePendingAction =
  | { type: 'reveal' }
  | { type: 'filter'; scope: 'feed' | 'profile' }
  | null;

interface DbPersonRow {
  id: string;
  name: string;
  handle: string;
  avatar_url: string;
  bio: string | null;
}

interface DbPostRow {
  id: string;
  person_id: string;
  media_type: MediaType;
  media_url: string;
  storage_path: string | null;
  rating: ContentRating;
  caption: string;
  likes: number;
  created_at: string;
}

interface DbCommentRow {
  id: string;
  post_id: string;
  nickname: string;
  message: string;
  created_at: string;
}

function getErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error && err.message) return err.message;
  if (
    typeof err === 'object' &&
    err !== null &&
    'message' in err &&
    typeof (err as { message: unknown }).message === 'string' &&
    (err as { message: string }).message
  ) {
    return (err as { message: string }).message;
  }
  return fallback;
}

function extractStoragePath(post: Post): string | null {
  if (post.storagePath) return post.storagePath;
  const marker = '/storage/v1/object/public/media/';
  const idx = post.mediaUrl.indexOf(marker);
  if (idx === -1) return null;
  const raw = post.mediaUrl.slice(idx + marker.length).split('?')[0];
  return raw ? decodeURIComponent(raw) : null;
}

export function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [people, setPeople] = useState<Person[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(isSupabaseConfigured);
  const [networkError, setNetworkError] = useState<string | null>(() =>
    isSupabaseConfigured
      ? null
      : 'Supabase is not configured yet. Add your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env and run supabase/schema.sql in your Supabase project.'
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLetter, setSelectedLetter] = useState<string | null>(null);
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [feedRatingFilter, setFeedRatingFilter] = useState<RatingFilter>('all');
  const [profileRatingFilter, setProfileRatingFilter] = useState<RatingFilter>('all');
  const [isAgeVerified, setIsAgeVerified] = useState<boolean>(() => {
    try {
      return window.sessionStorage.getItem(AGE_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [ageGatePending, setAgeGatePending] = useState<AgeGatePendingAction>(null);

  const isAdminMode = Boolean(session);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3200);
  }, []);

  // Listen to Supabase auth state changes
  useEffect(() => {
    if (!supabase) return;

    let active = true;
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;
      if (error) {
        setNetworkError(error.message);
        return;
      }
      setSession(data.session ?? null);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession) {
        setIsUploadOpen(false);
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  // Fetch people, posts, and comments from Supabase
  const fetchGalleryPayload = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      throw new Error(
        'Supabase is not configured yet. Add your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env and run supabase/schema.sql in your Supabase project.'
      );
    }

    const [peopleRes, postsRes, commentsRes] = await Promise.all([
      supabase.from('people').select('*').order('name', { ascending: true }),
      supabase.from('posts').select('*').order('created_at', { ascending: false }),
      supabase.from('comments').select('*').order('created_at', { ascending: true }),
    ]);

    if (peopleRes.error) throw peopleRes.error;
    if (postsRes.error) throw postsRes.error;
    if (commentsRes.error) throw commentsRes.error;

    const commentsByPost = new Map<string, Comment[]>();
    for (const row of (commentsRes.data ?? []) as DbCommentRow[]) {
      const mappedComment: Comment = {
        id: row.id,
        nickname: row.nickname,
        message: row.message,
        timestamp: formatRelativeTime(row.created_at),
      };
      const existingList = commentsByPost.get(row.post_id);
      if (existingList) {
        existingList.push(mappedComment);
      } else {
        commentsByPost.set(row.post_id, [mappedComment]);
      }
    }

    const mappedPeople: Person[] = ((peopleRes.data ?? []) as DbPersonRow[]).map((row) => ({
      id: row.id,
      name: row.name,
      handle: row.handle,
      avatarUrl: row.avatar_url,
      bio: row.bio,
    }));

    const mappedPosts: Post[] = ((postsRes.data ?? []) as DbPostRow[]).map((row) => ({
      id: row.id,
      personId: row.person_id,
      mediaType: row.media_type,
      mediaUrl: row.media_url,
      storagePath: row.storage_path,
      rating: row.rating === '18+' ? '18+' : 'normal',
      caption: row.caption,
      timestamp: formatRelativeTime(row.created_at),
      likes: row.likes ?? 0,
      likedByMe: false,
      comments: commentsByPost.get(row.id) ?? [],
    }));

    return { mappedPeople, mappedPosts };
  }, []);

  const loadGalleryData = useCallback(async () => {
    setIsLoadingData(true);
    setNetworkError(null);
    try {
      const { mappedPeople, mappedPosts } = await fetchGalleryPayload();
      setPeople(mappedPeople);
      setPosts(mappedPosts);
    } catch (err) {
      setNetworkError(
        `Failed to load gallery from Supabase: ${getErrorMessage(err, 'Unknown error')}`
      );
    } finally {
      setIsLoadingData(false);
    }
  }, [fetchGalleryPayload]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let active = true;
    fetchGalleryPayload()
      .then(({ mappedPeople, mappedPosts }) => {
        if (!active) return;
        setPeople(mappedPeople);
        setPosts(mappedPosts);
        setNetworkError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setNetworkError(
          `Failed to load gallery from Supabase: ${getErrorMessage(err, 'Unknown error')}`
        );
      })
      .finally(() => {
        if (active) setIsLoadingData(false);
      });

    return () => {
      active = false;
    };
  }, [fetchGalleryPayload]);

  // Strictly alphabetical list of all people with live post counts
  const sortedDirectoryPeople = useMemo<DirectoryPerson[]>(() => {
    const counts = new Map<string, number>();
    for (const post of posts) {
      counts.set(post.personId, (counts.get(post.personId) ?? 0) + 1);
    }

    return [...people]
      .sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }))
      .map((person) => ({
        ...person,
        postCount: counts.get(person.id) ?? 0,
      }));
  }, [people, posts]);

  // Letters A-Z that currently have at least one matching person
  const availableLetters = useMemo(() => {
    const letters = new Set<string>();
    const q = searchQuery.trim().toLowerCase();
    for (const person of sortedDirectoryPeople) {
      if (
        !q ||
        person.name.toLowerCase().includes(q) ||
        person.handle.toLowerCase().includes(q)
      ) {
        const first = person.name.trim()[0]?.toUpperCase();
        if (first && first >= 'A' && first <= 'Z') {
          letters.add(first);
        }
      }
    }
    return letters;
  }, [sortedDirectoryPeople, searchQuery]);

  // Filtered directory list for sidebar
  const filteredDirectoryPeople = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sortedDirectoryPeople.filter((person) => {
      const matchesSearch =
        !q ||
        person.name.toLowerCase().includes(q) ||
        person.handle.toLowerCase().includes(q);
      const firstLetter = person.name.trim()[0]?.toUpperCase() ?? '';
      const matchesLetter = !selectedLetter || firstLetter === selectedLetter;
      return matchesSearch && matchesLetter;
    });
  }, [sortedDirectoryPeople, searchQuery, selectedLetter]);

  const peopleById = useMemo(() => {
    const map = new Map<string, Person>();
    for (const person of people) {
      map.set(person.id, person);
    }
    return map;
  }, [people]);

  const selectedPerson = selectedPersonId ? peopleById.get(selectedPersonId) ?? null : null;

  const selectedPersonPosts = useMemo(() => {
    if (!selectedPersonId) return [];
    return posts.filter((post) => post.personId === selectedPersonId);
  }, [posts, selectedPersonId]);

  const feedCounts = useMemo(
    () => ({
      all: posts.length,
      normal: posts.filter((p) => p.rating === 'normal').length,
      adult: posts.filter((p) => p.rating === '18+').length,
    }),
    [posts]
  );

  const filteredFeedPosts = useMemo(() => {
    if (feedRatingFilter === 'all') return posts;
    return posts.filter((post) => post.rating === feedRatingFilter);
  }, [posts, feedRatingFilter]);

  const handleSignOut = async () => {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) {
      setNetworkError(`Sign out failed: ${error.message}`);
      return;
    }
    setIsUploadOpen(false);
    showToast('Signed out of Admin Mode');
  };

  const handleSelectRatingFilter = (scope: 'feed' | 'profile', nextFilter: RatingFilter) => {
    if (nextFilter === '18+' && !isAgeVerified) {
      setAgeGatePending({ type: 'filter', scope });
      return;
    }
    if (scope === 'feed') {
      setFeedRatingFilter(nextFilter);
    } else {
      setProfileRatingFilter(nextFilter);
    }
  };

  const handleConfirmAgeGate = () => {
    try {
      window.sessionStorage.setItem(AGE_SESSION_KEY, 'true');
    } catch {
      // Ignore storage failures in restricted contexts
    }
    setIsAgeVerified(true);

    if (ageGatePending?.type === 'filter') {
      if (ageGatePending.scope === 'feed') {
        setFeedRatingFilter('18+');
      } else {
        setProfileRatingFilter('18+');
      }
    }

    setAgeGatePending(null);
    showToast('18+ content unlocked for this browser session');
  };

  const handleToggleLike = async (postId: string) => {
    if (!supabase) {
      setNetworkError('Supabase is not configured. Unable to record like.');
      return;
    }

    const target = posts.find((p) => p.id === postId);
    if (!target) return;

    // Optimistic increment
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, likes: post.likes + 1, likedByMe: true }
          : post
      )
    );

    const { data, error } = await supabase.rpc('increment_post_likes', {
      target_post_id: postId,
    });

    if (error) {
      // Revert on failure
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId
            ? { ...post, likes: target.likes, likedByMe: target.likedByMe }
            : post
        )
      );
      setNetworkError(`Failed to update like: ${error.message}`);
      return;
    }

    if (typeof data === 'number') {
      setPosts((prev) =>
        prev.map((post) =>
          post.id === postId ? { ...post, likes: data, likedByMe: true } : post
        )
      );
    }
  };

  const handleAddComment = async (postId: string, nickname: string, message: string) => {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }

    const { data, error } = await supabase
      .from('comments')
      .insert({
        post_id: postId,
        nickname,
        message,
      })
      .select()
      .single();

    if (error) {
      throw new Error(error.message);
    }

    const inserted = data as DbCommentRow;
    const newComment: Comment = {
      id: inserted.id,
      nickname: inserted.nickname,
      message: inserted.message,
      timestamp: formatRelativeTime(inserted.created_at),
    };

    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? { ...post, comments: [...post.comments, newComment] }
          : post
      )
    );
  };

  const handleTogglePostRating = async (postId: string) => {
    if (!supabase || !isAdminMode) return;
    const target = posts.find((p) => p.id === postId);
    if (!target) return;

    const nextRating: ContentRating = target.rating === '18+' ? 'normal' : '18+';

    const { error } = await supabase
      .from('posts')
      .update({ rating: nextRating })
      .eq('id', postId);

    if (error) {
      setNetworkError(`Failed to update rating: ${error.message}`);
      return;
    }

    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId ? { ...post, rating: nextRating } : post
      )
    );
    showToast(`Post rating updated to ${nextRating === '18+' ? '18+' : 'Normal'}`);
  };

  const handleDeletePost = async (postId: string) => {
    if (!supabase || !isAdminMode) return;
    const target = posts.find((p) => p.id === postId);
    if (!target) return;

    const { error: deleteError } = await supabase.from('posts').delete().eq('id', postId);
    if (deleteError) {
      setNetworkError(`Failed to delete post: ${deleteError.message}`);
      return;
    }

    const storagePath = extractStoragePath(target);
    if (storagePath) {
      const { error: storageError } = await supabase.storage
        .from('media')
        .remove([storagePath]);
      if (storageError) {
        setNetworkError(
          `Post removed from feed, but media cleanup failed: ${storageError.message}`
        );
      }
    }

    setPosts((prev) => prev.filter((post) => post.id !== postId));
    showToast('Post deleted');
  };

  const handleDeleteComment = async (postId: string, commentId: string) => {
    if (!supabase || !isAdminMode) return;

    const { error } = await supabase.from('comments').delete().eq('id', commentId);
    if (error) {
      setNetworkError(`Failed to delete comment: ${error.message}`);
      return;
    }

    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          comments: post.comments.filter((c) => c.id !== commentId),
        };
      })
    );
    showToast('Comment removed');
  };

  const handlePublishPost = async (payload: NewPostPayload) => {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }
    if (!session) {
      throw new Error('Admin login is required to publish posts.');
    }

    const ext =
      payload.file.name.split('.').pop()?.toLowerCase() ||
      (payload.mediaType === 'video' ? 'mp4' : 'jpg');
    const storagePath = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from('media')
      .upload(storagePath, payload.file, {
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      throw new Error(`Media upload failed: ${uploadError.message}`);
    }

    const { data: urlData } = supabase.storage.from('media').getPublicUrl(storagePath);
    const publicUrl = urlData.publicUrl;

    let targetPersonId = payload.existingPersonId ?? '';
    let addedPersonName: string | null = null;

    try {
      if (payload.newPersonName) {
        const cleanName = payload.newPersonName.trim();
        const existing = people.find(
          (p) => p.name.toLowerCase() === cleanName.toLowerCase()
        );
        if (existing) {
          targetPersonId = existing.id;
        } else {
          const { data: personData, error: personError } = await supabase
            .from('people')
            .insert({
              name: cleanName,
              handle: createHandle(cleanName),
              avatar_url: createInitialsAvatar(cleanName),
            })
            .select()
            .single();

          if (personError) {
            throw new Error(`Failed to add person: ${personError.message}`);
          }

          const insertedPerson = personData as DbPersonRow;
          const mappedPerson: Person = {
            id: insertedPerson.id,
            name: insertedPerson.name,
            handle: insertedPerson.handle,
            avatarUrl: insertedPerson.avatar_url,
            bio: insertedPerson.bio,
          };
          setPeople((prev) => [...prev, mappedPerson]);
          targetPersonId = insertedPerson.id;
          addedPersonName = insertedPerson.name;
        }
      }

      const { data: postData, error: postError } = await supabase
        .from('posts')
        .insert({
          person_id: targetPersonId,
          media_type: payload.mediaType,
          media_url: publicUrl,
          storage_path: storagePath,
          rating: payload.rating,
          caption: payload.caption,
          likes: 0,
        })
        .select()
        .single();

      if (postError) {
        throw new Error(`Failed to save post: ${postError.message}`);
      }

      const insertedPost = postData as DbPostRow;
      const newPost: Post = {
        id: insertedPost.id,
        personId: insertedPost.person_id,
        mediaType: insertedPost.media_type,
        mediaUrl: insertedPost.media_url,
        storagePath: insertedPost.storage_path,
        rating: insertedPost.rating === '18+' ? '18+' : 'normal',
        caption: insertedPost.caption,
        timestamp: formatRelativeTime(insertedPost.created_at),
        likes: insertedPost.likes ?? 0,
        likedByMe: false,
        comments: [],
      };

      setPosts((prev) => [newPost, ...prev]);
      setIsUploadOpen(false);
      setSelectedPersonId(null);
      setSelectedLetter(null);
      setSearchQuery('');
      setFeedRatingFilter('all');
      showToast(
        addedPersonName
          ? `Published post & added ${addedPersonName} to directory`
          : 'Published new post to feed'
      );
    } catch (err) {
      // Best-effort cleanup of uploaded file if DB insert failed
      await supabase.storage.from('media').remove([storagePath]);
      throw err;
    }
  };

  const handleResetHome = () => {
    setSelectedPersonId(null);
    setSelectedLetter(null);
    setSearchQuery('');
    setFeedRatingFilter('all');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        isAdminMode={isAdminMode}
        adminEmail={session?.user?.email}
        onOpenLogin={() => setIsLoginOpen(true)}
        onSignOut={() => void handleSignOut()}
        onOpenUpload={() => {
          if (isAdminMode) setIsUploadOpen(true);
        }}
        onResetHome={handleResetHome}
      />

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-40 flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-900 px-4 py-2.5 text-xs font-semibold text-white shadow-lg">
          <Sparkles className="h-3.5 w-3.5 text-amber-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Main Layout */}
      <main className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-6 sm:px-6 lg:flex-row lg:items-start">
        {/* Left Sidebar: People Directory */}
        <PeopleSidebar
          people={filteredDirectoryPeople}
          availableLetters={availableLetters}
          selectedLetter={selectedLetter}
          onSelectLetter={(letter) => setSelectedLetter(letter)}
          selectedPersonId={selectedPersonId}
          onSelectPerson={(personId) => {
            setSelectedPersonId(personId);
            setProfileRatingFilter('all');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          searchQuery={searchQuery}
          isLoading={isLoadingData}
        />

        {/* Right Content Area: Profile View OR Main Feed */}
        <div className="min-w-0 flex-1">
          {networkError && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-900">
              <div className="flex min-w-0 items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <p className="text-xs font-medium leading-relaxed">{networkError}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => void loadGalleryData()}
                  className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-rose-200 transition hover:bg-rose-100"
                >
                  <RefreshCw className="h-3 w-3" />
                  <span>Retry</span>
                </button>
                <button
                  type="button"
                  onClick={() => setNetworkError(null)}
                  aria-label="Dismiss error"
                  className="rounded-full p-1 text-rose-500 transition hover:bg-rose-100"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {isAdminMode && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/75 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-emerald-950">
                    Admin Mode Active{session?.user?.email ? ` (${session.user.email})` : ''}
                  </p>
                  <p className="text-xs text-emerald-700">
                    Upload media to Supabase Storage, switch Normal / 18+ ratings, or delete posts & comments.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsUploadOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-4 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700"
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={2.5} />
                <span>New Post</span>
              </button>
            </div>
          )}

          {isLoadingData ? (
            <section className="mx-auto max-w-xl space-y-6" aria-label="Loading gallery feed">
              <div className="flex items-center justify-between px-1">
                <div className="space-y-2">
                  <div className="h-5 w-32 animate-pulse rounded bg-neutral-200" />
                  <div className="h-3 w-48 animate-pulse rounded bg-neutral-200" />
                </div>
                <div className="h-8 w-52 animate-pulse rounded-2xl bg-neutral-200" />
              </div>

              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xs"
                >
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 animate-pulse rounded-full bg-neutral-200" />
                      <div className="space-y-1.5">
                        <div className="h-3.5 w-28 animate-pulse rounded bg-neutral-200" />
                        <div className="h-2.5 w-20 animate-pulse rounded bg-neutral-100" />
                      </div>
                    </div>
                    <div className="h-5 w-16 animate-pulse rounded-full bg-neutral-100" />
                  </div>
                  <div className="h-80 w-full animate-pulse bg-neutral-200" />
                  <div className="space-y-2.5 px-4 py-4">
                    <div className="h-4 w-24 animate-pulse rounded bg-neutral-200" />
                    <div className="h-3.5 w-3/4 animate-pulse rounded bg-neutral-100" />
                  </div>
                </div>
              ))}
            </section>
          ) : selectedPerson ? (
            <ProfileView
              person={selectedPerson}
              posts={selectedPersonPosts}
              ratingFilter={profileRatingFilter}
              onSelectRatingFilter={(filter) => handleSelectRatingFilter('profile', filter)}
              isAgeVerified={isAgeVerified}
              onRequestAgeVerify={() => setAgeGatePending({ type: 'reveal' })}
              isAdminMode={isAdminMode}
              onToggleRating={(id) => void handleTogglePostRating(id)}
              onDeletePost={(id) => void handleDeletePost(id)}
              onDeleteComment={(postId, commentId) =>
                void handleDeleteComment(postId, commentId)
              }
              onBackToFeed={() => setSelectedPersonId(null)}
              onToggleLike={(id) => void handleToggleLike(id)}
              onAddComment={handleAddComment}
            />
          ) : (
            <section className="mx-auto max-w-xl space-y-6">
              <div className="flex flex-col gap-3 px-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h1 className="text-lg font-bold tracking-tight text-neutral-900">
                    Gallery Feed
                  </h1>
                  <p className="text-xs text-neutral-500">
                    {filteredFeedPosts.length} of {posts.length} posts across {people.length}{' '}
                    {people.length === 1 ? 'creator' : 'creators'}
                  </p>
                </div>

                <RatingFilterTabs
                  activeFilter={feedRatingFilter}
                  onSelectFilter={(filter) => handleSelectRatingFilter('feed', filter)}
                  counts={feedCounts}
                />
              </div>

              {filteredFeedPosts.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-neutral-200 bg-white py-16 text-center">
                  <p className="text-sm font-semibold text-neutral-700">
                    {posts.length === 0
                      ? 'No posts in the gallery yet'
                      : 'No posts in this rating filter'}
                  </p>
                  <p className="mt-1 text-xs text-neutral-400">
                    {posts.length === 0
                      ? isAdminMode
                        ? 'Click "+ New Post" above to upload the first photo or video.'
                        : 'Sign in via Admin Login to publish the first photo or video.'
                      : 'Switch back to All Posts to see the entire gallery.'}
                  </p>
                </div>
              ) : (
                filteredFeedPosts.map((post) => {
                  const person = peopleById.get(post.personId);
                  if (!person) return null;
                  return (
                    <PostCard
                      key={post.id}
                      post={post}
                      person={person}
                      isAgeVerified={isAgeVerified}
                      onRequestAgeVerify={() => setAgeGatePending({ type: 'reveal' })}
                      isAdminMode={isAdminMode}
                      onToggleRating={(id) => void handleTogglePostRating(id)}
                      onDeletePost={(id) => void handleDeletePost(id)}
                      onDeleteComment={(pId, cId) => void handleDeleteComment(pId, cId)}
                      onToggleLike={(id) => void handleToggleLike(id)}
                      onAddComment={handleAddComment}
                      onSelectPerson={(id) => {
                        setSelectedPersonId(id);
                        setProfileRatingFilter('all');
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                    />
                  );
                })
              )}
            </section>
          )}
        </div>
      </main>

      {/* Admin Login Modal */}
      {isLoginOpen && (
        <AdminLoginModal
          onClose={() => setIsLoginOpen(false)}
          onSuccess={() => {
            setIsLoginOpen(false);
            showToast('Signed in as Admin');
          }}
        />
      )}

      {/* Admin Upload Modal — accessible only when a valid Supabase session is active */}
      {isAdminMode && isUploadOpen && (
        <AdminUploadModal
          people={sortedDirectoryPeople}
          onClose={() => setIsUploadOpen(false)}
          onPublish={handlePublishPost}
        />
      )}

      {/* One-time Age Gate Confirmation Modal */}
      {ageGatePending && (
        <AgeGateModal
          onConfirm={handleConfirmAgeGate}
          onCancel={() => setAgeGatePending(null)}
        />
      )}
    </div>
  );
}

export default App;
