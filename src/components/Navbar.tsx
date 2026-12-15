import { Camera, LogOut, Plus, Search, ShieldCheck, ShieldOff, X } from 'lucide-react';

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  isAdminMode: boolean;
  adminEmail?: string | null;
  onOpenLogin: () => void;
  onSignOut: () => void;
  onOpenUpload: () => void;
  onResetHome: () => void;
}

export function Navbar({
  searchQuery,
  onSearchChange,
  isAdminMode,
  adminEmail,
  onOpenLogin,
  onSignOut,
  onOpenUpload,
  onResetHome,
}: NavbarProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        {/* Left: Logo */}
        <button
          type="button"
          onClick={onResetHome}
          className="group flex shrink-0 items-center gap-2.5 rounded-xl py-1 pr-2 text-left transition hover:opacity-85 focus:outline-none"
          title="Back to All Feed"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-violet-600 text-white shadow-sm">
            <Camera className="h-5 w-5" strokeWidth={2.2} />
          </span>
          <span className="hidden text-lg font-bold tracking-tight text-neutral-900 sm:inline">
            InstaFeed
          </span>
        </button>

        {/* Center: Live Search Bar */}
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search people (A–Z)..."
            aria-label="Search people (A–Z)"
            className="w-full rounded-full border border-neutral-200 bg-neutral-100/80 py-2 pl-10 pr-9 text-sm text-neutral-900 placeholder:text-neutral-400 transition focus:border-neutral-300 focus:bg-white focus:outline-none focus:ring-2 focus:ring-rose-500/20"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 text-neutral-400 transition hover:bg-neutral-200/70 hover:text-neutral-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Right: Admin Login / Authenticated Admin Controls */}
        <div className="flex shrink-0 items-center gap-2">
          {isAdminMode ? (
            <>
              <button
                type="button"
                onClick={onOpenUpload}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-rose-500 to-amber-500 px-3.5 py-1.5 text-sm font-semibold text-white shadow-sm transition hover:brightness-105 active:scale-[0.98]"
              >
                <Plus className="h-4 w-4" strokeWidth={2.4} />
                <span>Upload</span>
              </button>
              <span
                title={adminEmail ? `Signed in as ${adminEmail}` : 'Admin Mode active'}
                className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 md:inline-flex"
              >
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Admin</span>
              </span>
              <button
                type="button"
                onClick={onSignOut}
                title="Sign out of Admin Mode"
                className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-700 transition hover:border-neutral-300 hover:bg-neutral-50"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 text-sm font-medium text-neutral-700 shadow-2xs transition hover:border-neutral-300 hover:bg-neutral-50 hover:text-neutral-900 active:scale-[0.98]"
            >
              <ShieldOff className="h-4 w-4 text-neutral-500" />
              <span>Admin Login</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
