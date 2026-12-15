import { ShieldAlert, X } from 'lucide-react';

interface AgeGateModalProps {
  onConfirm: () => void;
  onCancel: () => void;
}

export function AgeGateModal({ onConfirm, onCancel }: AgeGateModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="age-gate-title"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-2xl border border-neutral-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close age verification"
            className="rounded-full p-1.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2 id="age-gate-title" className="mt-4 text-lg font-bold text-neutral-900">
          Are you 18 or older?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-neutral-600">
          This post or section contains content rated <span className="font-semibold text-rose-600">18+</span>.
          Confirming once unlocks all 18+ posts for your current browser session.
        </p>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-semibold text-neutral-700 transition hover:bg-neutral-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-rose-700 active:scale-[0.98]"
          >
            Yes, I am 18+
          </button>
        </div>
      </div>
    </div>
  );
}
