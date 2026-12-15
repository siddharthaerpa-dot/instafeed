import { Users } from 'lucide-react';
import type { Person } from '../types';

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export interface DirectoryPerson extends Person {
  postCount: number;
}

interface PeopleSidebarProps {
  people: DirectoryPerson[];
  availableLetters: Set<string>;
  selectedLetter: string | null;
  onSelectLetter: (letter: string | null) => void;
  selectedPersonId: string | null;
  onSelectPerson: (personId: string) => void;
  searchQuery: string;
  isLoading?: boolean;
}

export function PeopleSidebar({
  people,
  availableLetters,
  selectedLetter,
  onSelectLetter,
  selectedPersonId,
  onSelectPerson,
  searchQuery,
  isLoading = false,
}: PeopleSidebarProps) {
  return (
    <aside className="w-full shrink-0 lg:w-80">
      <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-2xs lg:sticky lg:top-20">
        {/* Header */}
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-rose-500" />
            <h2 className="text-sm font-semibold tracking-tight text-neutral-900">
              People Directory
            </h2>
          </div>
          <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600">
            {people.length} {people.length === 1 ? 'person' : 'people'}
          </span>
        </div>

        {/* A–Z Letter Filter Bar */}
        <div className="mb-3 rounded-xl border border-neutral-100 bg-neutral-50/80 p-2">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
              Filter A–Z
            </span>
            <button
              type="button"
              onClick={() => onSelectLetter(null)}
              className={`rounded-md px-2 py-0.5 text-xs font-semibold transition ${
                selectedLetter === null
                  ? 'bg-neutral-900 text-white'
                  : 'text-neutral-600 hover:bg-neutral-200/70'
              }`}
            >
              All
            </button>
          </div>
          <div className="grid grid-cols-9 gap-1 sm:grid-cols-13 lg:grid-cols-7">
            {ALPHABET.map((letter) => {
              const hasPeople = availableLetters.has(letter);
              const isActive = selectedLetter === letter;
              return (
                <button
                  key={letter}
                  type="button"
                  onClick={() => onSelectLetter(isActive ? null : letter)}
                  aria-pressed={isActive}
                  title={
                    hasPeople
                      ? `Show people starting with ${letter}`
                      : `No people starting with ${letter}`
                  }
                  className={`flex h-7 items-center justify-center rounded-md text-xs font-semibold transition ${
                    isActive
                      ? 'bg-rose-500 text-white shadow-2xs'
                      : hasPeople
                        ? 'text-neutral-800 hover:bg-white hover:shadow-2xs'
                        : 'text-neutral-300 hover:bg-neutral-100'
                  }`}
                >
                  {letter}
                </button>
              );
            })}
          </div>
        </div>

        {/* Alphabetical People List */}
        <div className="max-h-[340px] space-y-1 overflow-y-auto pr-1 lg:max-h-[calc(100vh-19rem)]">
          {isLoading ? (
            <div className="space-y-2 py-1" aria-label="Loading people directory">
              {[1, 2, 3, 4, 5].map((i) => (
                <div
                  key={i}
                  className="flex animate-pulse items-center justify-between rounded-xl px-2.5 py-2"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-neutral-200" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-28 rounded bg-neutral-200" />
                      <div className="h-2.5 w-20 rounded bg-neutral-100" />
                    </div>
                  </div>
                  <div className="h-5 w-6 rounded-full bg-neutral-100" />
                </div>
              ))}
            </div>
          ) : people.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-200 py-8 text-center">
              <p className="text-sm font-medium text-neutral-600">No matching people</p>
              <p className="mt-1 text-xs text-neutral-400">
                {searchQuery
                  ? `No names match "${searchQuery}"`
                  : selectedLetter
                    ? `No creators under "${selectedLetter}" yet`
                    : 'Directory is empty'}
              </p>
              {(selectedLetter || searchQuery) && (
                <button
                  type="button"
                  onClick={() => onSelectLetter(null)}
                  className="mt-3 rounded-full bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700 transition hover:bg-neutral-200"
                >
                  Reset letter filter
                </button>
              )}
            </div>
          ) : (
            people.map((person) => {
              const isSelected = selectedPersonId === person.id;
              return (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => onSelectPerson(person.id)}
                  className={`group flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left transition ${
                    isSelected
                      ? 'bg-rose-50/90 ring-1 ring-rose-200'
                      : 'hover:bg-neutral-100/80'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`shrink-0 rounded-full p-[2px] ${
                        isSelected
                          ? 'bg-gradient-to-tr from-amber-500 via-rose-500 to-violet-600'
                          : 'bg-neutral-200 group-hover:bg-gradient-to-tr group-hover:from-amber-400 group-hover:to-rose-500'
                      }`}
                    >
                      <img
                        src={person.avatarUrl}
                        alt={person.name}
                        className="h-9 w-9 rounded-full border-2 border-white object-cover"
                      />
                    </span>
                    <div className="min-w-0">
                      <p
                        className={`truncate text-sm font-semibold ${
                          isSelected ? 'text-rose-700' : 'text-neutral-900'
                        }`}
                      >
                        {person.name}
                      </p>
                      <p className="truncate text-xs text-neutral-400">{person.handle}</p>
                    </div>
                  </div>
                  <span
                    className={`ml-2 shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${
                      isSelected
                        ? 'bg-rose-100 text-rose-700'
                        : 'bg-neutral-100 text-neutral-600 group-hover:bg-white'
                    }`}
                  >
                    {person.postCount}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}
