import { ShieldAlert } from 'lucide-react';
import type { RatingFilter } from '../types';

interface RatingFilterTabsProps {
  activeFilter: RatingFilter;
  onSelectFilter: (filter: RatingFilter) => void;
  counts: {
    all: number;
    normal: number;
    adult: number;
  };
}

export function RatingFilterTabs({
  activeFilter,
  onSelectFilter,
  counts,
}: RatingFilterTabsProps) {
  const tabs: Array<{ id: RatingFilter; label: string; count: number; isAdult?: boolean }> = [
    { id: 'all', label: 'All Posts', count: counts.all },
    { id: 'normal', label: 'Normal', count: counts.normal },
    { id: '18+', label: '18+', count: counts.adult, isAdult: true },
  ];

  return (
    <div
      className="inline-flex flex-wrap items-center gap-1 rounded-2xl border border-neutral-200 bg-white p-1 shadow-2xs"
      role="tablist"
      aria-label="Filter posts by content rating"
    >
      {tabs.map((tab) => {
        const isActive = activeFilter === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelectFilter(tab.id)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              isActive
                ? tab.isAdult
                  ? 'bg-rose-600 text-white shadow-2xs'
                  : 'bg-neutral-900 text-white shadow-2xs'
                : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
            }`}
          >
            {tab.isAdult && (
              <ShieldAlert
                className={`h-3.5 w-3.5 ${isActive ? 'text-white' : 'text-rose-500'}`}
              />
            )}
            <span>{tab.label}</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[11px] tabular-nums ${
                isActive
                  ? 'bg-white/20 text-white'
                  : 'bg-neutral-100 text-neutral-500'
              }`}
            >
              {tab.count}
            </span>
          </button>
        );
      })}
    </div>
  );
}
