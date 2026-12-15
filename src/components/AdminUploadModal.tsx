import { type ChangeEvent, type DragEvent, type FormEvent, useEffect, useRef, useState } from 'react';
import { Film, Image as ImageIcon, Loader2, ShieldAlert, ShieldCheck, UploadCloud, UserPlus, Users, X } from 'lucide-react';
import type { ContentRating, MediaType, Person } from '../types';

export interface NewPostPayload {
  file: File;
  mediaType: MediaType;
  rating: ContentRating;
  caption: string;
  existingPersonId?: string;
  newPersonName?: string;
}

interface AdminUploadModalProps {
  people: Person[];
  onClose: () => void;
  onPublish: (payload: NewPostPayload) => Promise<void>;
}

export function AdminUploadModal({ people, onClose, onPublish }: AdminUploadModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<MediaType>('photo');
  const [rating, setRating] = useState<ContentRating>('normal');

  const [personMode, setPersonMode] = useState<'existing' | 'new'>(
    people.length > 0 ? 'existing' : 'new'
  );
  const [selectedPersonId, setSelectedPersonId] = useState<string>(people[0]?.id ?? '');
  const [newPersonName, setNewPersonName] = useState<string>('');
  const [caption, setCaption] = useState<string>('');
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleFile = (file: File) => {
    setError('');
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    if (!isVideo && !isImage) {
      setError('Please select a valid image or video file.');
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    const objectUrl = URL.createObjectURL(file);
    setSelectedFile(file);
    setPreviewUrl(objectUrl);
    setMediaType(isVideo ? 'video' : 'photo');
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) handleFile(file);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const clearSelectedFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleClose = () => {
    if (isPublishing) return;
    clearSelectedFile();
    onClose();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedFile || !previewUrl) {
      setError('Please drop or select a photo or video first.');
      return;
    }

    if (personMode === 'new') {
      const trimmedName = newPersonName.trim();
      if (!trimmedName) {
        setError('Please enter the new person name.');
        return;
      }
      setIsPublishing(true);
      try {
        await onPublish({
          file: selectedFile,
          mediaType,
          rating,
          caption: caption.trim() || `Shared a new ${mediaType}`,
          newPersonName: trimmedName,
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to upload post.');
      } finally {
        setIsPublishing(false);
      }
      return;
    }

    if (!selectedPersonId) {
      setError('Please select a person or add a new person.');
      return;
    }

    setIsPublishing(true);
    try {
      await onPublish({
        file: selectedFile,
        mediaType,
        rating,
        caption: caption.trim() || `Shared a new ${mediaType}`,
        existingPersonId: selectedPersonId,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload post.');
    } finally {
      setIsPublishing(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-upload-title"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-neutral-100 px-5 py-4">
          <div>
            <h2 id="admin-upload-title" className="text-base font-bold text-neutral-900">
              Upload New Post
            </h2>
            <p className="text-xs text-neutral-500">
              Uploads to Supabase Storage & publishes to the live gallery
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isPublishing}
            aria-label="Close upload modal"
            className="rounded-full p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="max-h-[82vh] space-y-4 overflow-y-auto p-5">
          {/* Drag & Drop Media Zone */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Media File
            </label>
            {!previewUrl || !selectedFile ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-9 text-center transition ${
                  isDragging
                    ? 'border-rose-400 bg-rose-50/70'
                    : 'border-neutral-300 bg-neutral-50 hover:border-neutral-400 hover:bg-neutral-100/70'
                }`}
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-rose-500 shadow-xs">
                  <UploadCloud className="h-6 w-6" />
                </div>
                <p className="text-sm font-semibold text-neutral-800">
                  Drag & drop a photo or video here
                </p>
                <p className="mt-1 text-xs text-neutral-400">
                  or click to browse from your device (JPG, PNG, WebP, MP4, WebM)
                </p>
              </div>
            ) : (
              <div className="relative overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-950">
                {mediaType === 'video' ? (
                  <video
                    src={previewUrl}
                    controls
                    playsInline
                    className="max-h-60 w-full object-contain"
                  />
                ) : (
                  <img
                    src={previewUrl}
                    alt="Upload preview"
                    className="max-h-60 w-full bg-neutral-100 object-contain"
                  />
                )}
                <div className="flex items-center justify-between border-t border-neutral-200 bg-white px-3 py-2">
                  <span className="truncate text-xs font-medium text-neutral-600">
                    {selectedFile.name}
                  </span>
                  <button
                    type="button"
                    onClick={clearSelectedFile}
                    disabled={isPublishing}
                    className="shrink-0 text-xs font-semibold text-rose-600 hover:text-rose-700 disabled:opacity-50"
                  >
                    Replace file
                  </button>
                </div>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*,video/*"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {/* Media Type Picker */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Post Type
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isPublishing}
                onClick={() => setMediaType('photo')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  mediaType === 'photo'
                    ? 'border-sky-300 bg-sky-50 text-sky-700'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                }`}
              >
                <ImageIcon className="h-4 w-4" />
                <span>Photo</span>
              </button>
              <button
                type="button"
                disabled={isPublishing}
                onClick={() => setMediaType('video')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  mediaType === 'video'
                    ? 'border-violet-300 bg-violet-50 text-violet-700'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                }`}
              >
                <Film className="h-4 w-4" />
                <span>Video</span>
              </button>
            </div>
          </div>

          {/* Content Rating Picker */}
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-500">
              Content Rating <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={isPublishing}
                aria-pressed={rating === 'normal'}
                onClick={() => setRating('normal')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  rating === 'normal'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                }`}
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Normal</span>
              </button>
              <button
                type="button"
                disabled={isPublishing}
                aria-pressed={rating === '18+'}
                onClick={() => setRating('18+')}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-semibold transition ${
                  rating === '18+'
                    ? 'border-rose-300 bg-rose-50 text-rose-700'
                    : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                }`}
              >
                <ShieldAlert className="h-4 w-4" />
                <span>18+</span>
              </button>
            </div>
          </div>

          {/* Person Selector or New Person */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
                Tag Person
              </label>
              <div className="inline-flex rounded-lg bg-neutral-100 p-0.5 text-xs font-medium">
                <button
                  type="button"
                  disabled={isPublishing || people.length === 0}
                  onClick={() => setPersonMode('existing')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition disabled:opacity-40 ${
                    personMode === 'existing'
                      ? 'bg-white text-neutral-900 shadow-2xs'
                      : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  <Users className="h-3 w-3" />
                  <span>Existing</span>
                </button>
                <button
                  type="button"
                  disabled={isPublishing}
                  onClick={() => setPersonMode('new')}
                  className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition ${
                    personMode === 'new'
                      ? 'bg-white text-neutral-900 shadow-2xs'
                      : 'text-neutral-500 hover:text-neutral-800'
                  }`}
                >
                  <UserPlus className="h-3 w-3" />
                  <span>New Person</span>
                </button>
              </div>
            </div>

            {personMode === 'existing' ? (
              <select
                value={selectedPersonId}
                disabled={isPublishing}
                onChange={(e) => setSelectedPersonId(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 focus:border-neutral-300 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              >
                {people.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.handle})
                  </option>
                ))}
              </select>
            ) : (
              <input
                type="text"
                value={newPersonName}
                disabled={isPublishing}
                onChange={(e) => setNewPersonName(e.target.value)}
                placeholder="Enter full name (e.g. Oliver Bennett)"
                className="w-full rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-300 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
              />
            )}
          </div>

          {/* Caption */}
          <div>
            <label
              htmlFor="upload-caption"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-500"
            >
              Caption
            </label>
            <textarea
              id="upload-caption"
              rows={3}
              disabled={isPublishing}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write a caption for this post..."
              className="w-full resize-none rounded-xl border border-neutral-200 bg-white px-3 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-300 focus:outline-none focus:ring-2 focus:ring-rose-500/20"
            />
          </div>

          {error && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {error}
            </p>
          )}

          {/* Footer Buttons */}
          <div className="flex items-center justify-end gap-2 border-t border-neutral-100 pt-3">
            <button
              type="button"
              onClick={handleClose}
              disabled={isPublishing}
              className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPublishing}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-rose-500 to-amber-500 px-5 py-2 text-sm font-semibold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isPublishing && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isPublishing ? 'Publishing...' : 'Publish Post'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
