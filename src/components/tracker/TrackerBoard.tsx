import React, { useMemo, useState } from 'react';
import { TrackerItem, TrackerLane, TrackerPriority } from '../../types';
import { getRelativeDateLabel, getTodayDateString } from '../../utils/dateUtils';
import {
  Plus,
  Check,
  X,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  RotateCcw,
  Trash2,
  Search,
  AlertCircle,
} from 'lucide-react';

interface TrackerBoardProps {
  mode: 'task' | 'event';
  items: TrackerItem[];
  onUpdateItems: (next: TrackerItem[]) => void;
}

const MODE_COPY = {
  task: {
    heading: 'Tasks',
    singular: 'Task',
    addButton: 'Add Task',
    searchPlaceholder: 'Search tasks...',
    dateLabel: 'Due date',
    titlePlaceholder: 'Pay bill, renew passport...',
    emptyArchive: 'No completed tasks yet.',
    archiveLabel: 'Done',
    lanes: {
      todo: 'To Do',
      in_progress: 'Doing',
      blocked: 'Blocked',
    } as Record<Exclude<TrackerLane, 'done'>, string>,
  },
  event: {
    heading: 'Events',
    singular: 'Event',
    addButton: 'Add Event',
    searchPlaceholder: 'Search events...',
    dateLabel: 'Event date',
    titlePlaceholder: 'Dinner with Anna, Concert...',
    emptyArchive: 'No past events yet.',
    archiveLabel: 'Past',
    lanes: {
      todo: 'Upcoming',
      in_progress: 'Planning',
      blocked: 'On Hold',
    } as Record<Exclude<TrackerLane, 'done'>, string>,
  },
};

const ACTIVE_LANES: Exclude<TrackerLane, 'done'>[] = ['todo', 'in_progress', 'blocked'];

const PRIORITY_META: Record<TrackerPriority, { label: string; rank: number; text: string }> = {
  high: { label: 'High', rank: 0, text: 'text-red-400' },
  medium: { label: 'Med', rank: 1, text: 'text-amber-400' },
  low: { label: 'Low', rank: 2, text: 'text-[#8ea095]' },
};

const NEXT_LANE: Record<Exclude<TrackerLane, 'done'>, Exclude<TrackerLane, 'done'>> = {
  todo: 'in_progress',
  in_progress: 'blocked',
  blocked: 'todo',
};

export const TrackerBoard: React.FC<TrackerBoardProps> = ({ mode, items, onUpdateItems }) => {
  const copy = MODE_COPY[mode];
  const todayStr = getTodayDateString();

  const [mobileLane, setMobileLane] = useState<Exclude<TrackerLane, 'done'> | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TrackerPriority>('all');
  const [showArchive, setShowArchive] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Modal / bottom sheet state
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editing, setEditing] = useState<TrackerItem | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmClearArchive, setConfirmClearArchive] = useState(false);

  // Minimal form state
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [notes, setNotes] = useState('');
  const [priority, setPriority] = useState<TrackerPriority>('medium');
  const [lane, setLane] = useState<Exclude<TrackerLane, 'done'>>('todo');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2000);
  };

  const openCreate = (initialLane: Exclude<TrackerLane, 'done'> = 'todo') => {
    setEditing(null);
    setTitle('');
    setDate('');
    setLocation('');
    setNotes('');
    setPriority('medium');
    setLane(initialLane);
    setFormError(null);
    setConfirmDelete(false);
    setSheetOpen(true);
  };

  const openEdit = (item: TrackerItem) => {
    setEditing(item);
    setTitle(item.title);
    setDate(item.date || '');
    setLocation(item.location || '');
    setNotes(item.notes || '');
    setPriority(item.priority);
    setLane(item.lane === 'done' ? 'todo' : item.lane);
    setFormError(null);
    setConfirmDelete(false);
    setSheetOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError(`Enter a ${copy.singular.toLowerCase()} title.`);
      return;
    }

    if (editing) {
      const updated: TrackerItem = {
        ...editing,
        title: title.trim(),
        date: date || undefined,
        location: mode === 'event' ? location.trim() || undefined : undefined,
        notes: notes.trim() || undefined,
        priority,
        lane,
        completedAt: undefined,
      };
      onUpdateItems(items.map((it) => (it.id === editing.id ? updated : it)));
      showToast(`${copy.singular} updated`);
    } else {
      const created: TrackerItem = {
        id: `${mode}-${Date.now()}`,
        title: title.trim(),
        date: date || undefined,
        location: mode === 'event' ? location.trim() || undefined : undefined,
        notes: notes.trim() || undefined,
        priority,
        lane,
        createdAt: new Date().toISOString(),
      };
      onUpdateItems([created, ...items]);
      showToast(`${copy.singular} added`);
    }

    setSheetOpen(false);
  };

  const handleComplete = (id: string) => {
    onUpdateItems(
      items.map((it) =>
        it.id === id ? { ...it, lane: 'done', completedAt: new Date().toISOString() } : it
      )
    );
    showToast(`Moved to ${copy.archiveLabel}`);
  };

  const handleReopen = (id: string) => {
    onUpdateItems(
      items.map((it) => (it.id === id ? { ...it, lane: 'todo', completedAt: undefined } : it))
    );
    showToast(`Restored to ${copy.lanes.todo}`);
  };

  const handleCycleLane = (item: TrackerItem) => {
    if (item.lane === 'done') return;
    const next = NEXT_LANE[item.lane];
    onUpdateItems(items.map((it) => (it.id === item.id ? { ...it, lane: next } : it)));
    showToast(`Moved to ${copy.lanes[next]}`);
  };

  const handleDelete = (id: string) => {
    onUpdateItems(items.filter((it) => it.id !== id));
    setSheetOpen(false);
    setConfirmDelete(false);
    showToast(`${copy.singular} deleted`);
  };

  const handleClearArchive = () => {
    onUpdateItems(items.filter((it) => it.lane !== 'done'));
    setConfirmClearArchive(false);
    showToast(`${copy.archiveLabel} cleared`);
  };

  const sortItems = (a: TrackerItem, b: TrackerItem) => {
    if (a.date && b.date && a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.date && !b.date) return -1;
    if (!a.date && b.date) return 1;
    const pDiff = PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank;
    if (pDiff !== 0) return pDiff;
    return b.createdAt.localeCompare(a.createdAt);
  };

  const filtered = useMemo(() => {
    return items.filter((it) => {
      if (priorityFilter !== 'all' && it.priority !== priorityFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const hay = `${it.title} ${it.notes || ''} ${it.location || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, priorityFilter, searchQuery]);

  const byLane = useMemo(() => {
    return {
      todo: filtered.filter((it) => it.lane === 'todo').sort(sortItems),
      in_progress: filtered.filter((it) => it.lane === 'in_progress').sort(sortItems),
      blocked: filtered.filter((it) => it.lane === 'blocked').sort(sortItems),
      done: filtered
        .filter((it) => it.lane === 'done')
        .sort((a, b) => (b.completedAt || b.createdAt).localeCompare(a.completedAt || a.createdAt)),
    };
  }, [filtered]);

  const activeCount = byLane.todo.length + byLane.in_progress.length + byLane.blocked.length;

  return (
    <div className="space-y-5 pb-8">
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-3.5 py-2 rounded-[5px] bg-emerald-400 text-[#0c100e] font-mono text-xs font-bold shadow-xl whitespace-nowrap">
          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Header Row */}
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="font-mono text-xl sm:text-2xl font-bold text-[#f0f5f2] tracking-tight">
            {copy.heading}
          </h1>
          <p className="text-xs font-mono text-[#7c9084] mt-1 tabular-nums">
            {activeCount} active · {byLane.done.length} {copy.archiveLabel.toLowerCase()}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openCreate(mobileLane === 'all' ? 'todo' : mobileLane)}
          className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-[5px] bg-amber-500 hover:bg-amber-400 active:scale-[0.98] text-[#0c100e] font-mono text-xs font-bold transition-colors cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4 stroke-[2.5]" />
          <span>{copy.addButton}</span>
        </button>
      </div>

      {/* Compact Search + Priority Filter */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#6d8075] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={copy.searchPlaceholder}
            className="w-full min-h-[42px] pl-9 pr-3 rounded-[5px] bg-[#131916] border border-[#27342d] text-[#f0f5f2] placeholder:text-[#5d6f64] focus:outline-none focus:border-amber-400"
          />
        </div>
        <select
          value={priorityFilter}
          onChange={(e) => setPriorityFilter(e.target.value as 'all' | TrackerPriority)}
          aria-label="Filter by priority"
          className="min-h-[42px] px-3 rounded-[5px] bg-[#131916] border border-[#27342d] text-[#c8d4cd] font-mono text-xs focus:outline-none focus:border-amber-400 shrink-0"
        >
          <option value="all">All</option>
          <option value="high">High</option>
          <option value="medium">Med</option>
          <option value="low">Low</option>
        </select>
      </div>

      {/* Mobile Lane Switcher */}
      <div className="grid grid-cols-4 p-1 rounded-[5px] bg-[#131916] border border-[#27342d] md:hidden">
        <button
          type="button"
          onClick={() => setMobileLane('all')}
          className={`min-h-[38px] rounded-[3px] font-mono text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
            mobileLane === 'all' ? 'bg-amber-500 text-[#0c100e]' : 'text-[#8ea095]'
          }`}
        >
          All
        </button>
        {ACTIVE_LANES.map((l) => (
          <button
            key={l}
            type="button"
            onClick={() => setMobileLane(l)}
            className={`min-h-[38px] rounded-[3px] font-mono text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              mobileLane === l ? 'bg-amber-500 text-[#0c100e]' : 'text-[#8ea095]'
            }`}
          >
            {copy.lanes[l].split(' ')[0]} ({byLane[l].length})
          </button>
        ))}
      </div>

      {/* 3 Active Lanes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
        {ACTIVE_LANES.map((laneKey) => {
          const laneItems = byLane[laneKey];
          const hiddenOnMobile = mobileLane !== 'all' && mobileLane !== laneKey;

          return (
            <section
              key={laneKey}
              className={`bg-[#131916] border border-[#27342d] rounded-md overflow-hidden ${
                hiddenOnMobile ? 'hidden md:block' : 'block'
              }`}
            >
              <div className="px-4 py-3 border-b border-[#202b25] flex items-center justify-between">
                <div className="flex items-baseline gap-2">
                  <h2 className="font-mono text-xs font-bold text-[#f0f5f2] tracking-wide">
                    {copy.lanes[laneKey]}
                  </h2>
                  <span className="font-mono text-xs text-[#7c9084] tabular-nums">
                    {laneItems.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openCreate(laneKey)}
                  className="min-h-[34px] min-w-[34px] -mr-1.5 flex items-center justify-center rounded-[4px] text-[#7c9084] hover:text-amber-400 hover:bg-[#1a231e] transition-colors cursor-pointer"
                  aria-label={`Add to ${copy.lanes[laneKey]}`}
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {laneItems.length === 0 ? (
                <div className="px-4 py-8 text-center">
                  <p className="font-mono text-xs text-[#5d6f64]">Nothing here</p>
                </div>
              ) : (
                <ul className="divide-y divide-[#202b25]">
                  {laneItems.map((item) => {
                    const rel = item.date ? getRelativeDateLabel(item.date, todayStr) : null;
                    const pMeta = PRIORITY_META[item.priority];

                    return (
                      <li
                        key={item.id}
                        className="flex items-stretch hover:bg-[#1a231e]/60 transition-colors"
                      >
                        {/* Large 44px complete checkbox */}
                        <button
                          type="button"
                          onClick={() => handleComplete(item.id)}
                          className="min-w-[46px] min-h-[56px] flex items-center justify-center shrink-0 cursor-pointer group"
                          aria-label={`Complete ${item.title}`}
                        >
                          <span className="w-5 h-5 rounded-[4px] border border-[#45594e] group-hover:border-emerald-400 group-hover:bg-emerald-500/15 flex items-center justify-center transition-colors">
                            <Check className="w-3.5 h-3.5 text-emerald-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                          </span>
                        </button>

                        {/* Main tap area to edit */}
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="flex-1 min-w-0 py-3 pr-1 text-left cursor-pointer"
                        >
                          <p className="text-sm font-medium text-[#f0f5f2] leading-snug line-clamp-2">
                            {item.title}
                          </p>
                          <p className="font-mono text-[11px] text-[#7c9084] mt-1 tabular-nums truncate">
                            {rel && (
                              <span
                                className={
                                  rel.state === 'overdue'
                                    ? 'text-red-400 font-semibold'
                                    : rel.state === 'today'
                                    ? 'text-amber-400 font-semibold'
                                    : rel.state === 'soon'
                                    ? 'text-emerald-400'
                                    : ''
                                }
                              >
                                {rel.label}
                              </span>
                            )}
                            {rel && <span aria-hidden="true"> · </span>}
                            <span className={pMeta.text}>{pMeta.label}</span>
                            {mode === 'event' && item.location && (
                              <>
                                <span aria-hidden="true"> · </span>
                                <span>{item.location}</span>
                              </>
                            )}
                          </p>
                        </button>

                        {/* One-tap cycle to next lane */}
                        <button
                          type="button"
                          onClick={() => handleCycleLane(item)}
                          className="min-w-[42px] flex items-center justify-center text-[#6d8075] hover:text-amber-400 transition-colors cursor-pointer shrink-0"
                          aria-label={`Move ${item.title} to ${copy.lanes[NEXT_LANE[laneKey]]}`}
                          title={`Move to ${copy.lanes[NEXT_LANE[laneKey]]}`}
                        >
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>

      {/* Collapsible Done / Past Archive */}
      <section className="bg-[#131916] border border-[#27342d] rounded-md overflow-hidden">
        <div className="px-4 py-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setShowArchive((v) => !v)}
            className="flex-1 min-h-[36px] flex items-center gap-2 text-left cursor-pointer"
          >
            <span className="font-mono text-xs font-bold text-[#c8d4cd]">
              {copy.archiveLabel}
            </span>
            <span className="font-mono text-xs text-[#7c9084] tabular-nums">
              {byLane.done.length}
            </span>
            {showArchive ? (
              <ChevronUp className="w-4 h-4 text-[#7c9084] ml-auto" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#7c9084] ml-auto" />
            )}
          </button>

          {showArchive && byLane.done.length > 0 && !confirmClearArchive && (
            <button
              type="button"
              onClick={() => setConfirmClearArchive(true)}
              className="min-h-[34px] px-2.5 rounded-[4px] border border-[#27342d] hover:border-red-500/40 font-mono text-[11px] text-[#8ea095] hover:text-red-300 cursor-pointer shrink-0"
            >
              Clear
            </button>
          )}
          {showArchive && confirmClearArchive && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setConfirmClearArchive(false)}
                className="min-h-[34px] px-2 rounded-[4px] bg-[#1a231e] font-mono text-[11px] text-[#c8d4cd] cursor-pointer"
              >
                No
              </button>
              <button
                type="button"
                onClick={handleClearArchive}
                className="min-h-[34px] px-2.5 rounded-[4px] bg-red-500 font-mono text-[11px] font-bold text-[#0c100e] cursor-pointer"
              >
                Clear All
              </button>
            </div>
          )}
        </div>

        {showArchive && (
          <div className="border-t border-[#202b25]">
            {byLane.done.length === 0 ? (
              <p className="px-4 py-6 text-center font-mono text-xs text-[#5d6f64]">
                {copy.emptyArchive}
              </p>
            ) : (
              <ul className="divide-y divide-[#202b25]">
                {byLane.done.map((item) => (
                  <li
                    key={item.id}
                    className="min-h-[52px] px-4 py-2.5 flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className="text-sm text-[#7c9084] line-through truncate">{item.title}</p>
                      {item.date && (
                        <p className="font-mono text-[11px] text-[#5d6f64] tabular-nums">
                          {item.date}
                          {mode === 'event' && item.location ? ` · ${item.location}` : ''}
                        </p>
                      )}
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleReopen(item.id)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-[5px] text-[#8ea095] hover:text-amber-400 cursor-pointer"
                        aria-label={`Restore ${item.title}`}
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-[5px] text-[#6d8075] hover:text-red-400 cursor-pointer"
                        aria-label={`Delete ${item.title}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>

      {/* Bottom Sheet Modal (Create / Edit) */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-xs p-0 sm:p-4"
          onClick={() => setSheetOpen(false)}
        >
          <div
            className="w-full sm:max-w-md bg-[#131916] border border-[#27342d] rounded-t-xl sm:rounded-lg p-5 space-y-4 text-[#e6ece8] shadow-2xl max-h-[90vh] overflow-y-auto pb-safe"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1 rounded-full bg-[#374a40] mx-auto -mt-1 sm:hidden" />

            <div className="flex items-center justify-between pb-3 border-b border-[#27342d]">
              <h3 className="font-mono text-sm font-bold text-[#f0f5f2]">
                {editing ? `Edit ${copy.singular}` : copy.addButton}
              </h3>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center text-[#8ea095] hover:text-[#f0f5f2] cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {formError && (
              <div className="px-3 py-2.5 rounded-[5px] border border-red-500/40 bg-red-950/35 text-red-300 font-mono text-xs flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-4">
              <div>
                <label htmlFor="tracker-title" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                  Title
                </label>
                <input
                  id="tracker-title"
                  type="text"
                  autoFocus
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={copy.titlePlaceholder}
                  required
                  className="w-full min-h-[46px] px-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] placeholder:text-[#55665c] focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400/30"
                />
              </div>

              <div className={mode === 'event' ? 'grid grid-cols-2 gap-3' : ''}>
                <div>
                  <label htmlFor="tracker-date" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                    {copy.dateLabel}
                  </label>
                  <input
                    id="tracker-date"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full min-h-[46px] px-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] font-mono tabular-nums focus:outline-none focus:border-amber-400"
                  />
                </div>

                {mode === 'event' && (
                  <div>
                    <label htmlFor="tracker-loc" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                      Location
                    </label>
                    <input
                      id="tracker-loc"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      placeholder="Optional"
                      className="w-full min-h-[46px] px-3 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] placeholder:text-[#55665c] focus:outline-none focus:border-amber-400"
                    />
                  </div>
                )}
              </div>

              {/* Tap buttons for Priority */}
              <div>
                <span className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                  Priority
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(['high', 'medium', 'low'] as TrackerPriority[]).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setPriority(p)}
                      className={`min-h-[44px] rounded-[5px] border font-mono text-xs font-semibold transition-colors cursor-pointer ${
                        priority === p
                          ? 'bg-[#1a231e] border-amber-400 text-[#f0f5f2]'
                          : 'bg-[#0c100e] border-[#27342d] text-[#7c9084] hover:text-[#e6ece8]'
                      }`}
                    >
                      {PRIORITY_META[p].label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Tap buttons for Lane */}
              <div>
                <span className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                  Status
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {ACTIVE_LANES.map((l) => (
                    <button
                      key={l}
                      type="button"
                      onClick={() => setLane(l)}
                      className={`min-h-[44px] rounded-[5px] border font-mono text-xs font-semibold transition-colors cursor-pointer ${
                        lane === l
                          ? 'bg-[#1a231e] border-amber-400 text-[#f0f5f2]'
                          : 'bg-[#0c100e] border-[#27342d] text-[#7c9084] hover:text-[#e6ece8]'
                      }`}
                    >
                      {copy.lanes[l]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="tracker-notes" className="block font-mono text-[11px] font-medium text-[#8ea095] mb-1.5">
                  Notes
                </label>
                <textarea
                  id="tracker-notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-3 py-2.5 rounded-[5px] bg-[#0c100e] border border-[#27342d] text-[#f0f5f2] placeholder:text-[#55665c] focus:outline-none focus:border-amber-400 resize-none"
                />
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-[#202b25]">
                {editing && !confirmDelete && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="min-h-[46px] min-w-[46px] flex items-center justify-center rounded-[5px] border border-[#27342d] hover:border-red-500/40 text-[#8ea095] hover:text-red-400 cursor-pointer shrink-0"
                    aria-label={`Delete ${editing.title}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
                {editing && confirmDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(editing.id)}
                    className="min-h-[46px] px-3.5 rounded-[5px] bg-red-500 text-[#0c100e] font-mono text-xs font-bold cursor-pointer shrink-0"
                  >
                    Confirm Delete
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setSheetOpen(false)}
                  className="flex-1 min-h-[46px] rounded-[5px] bg-[#1a231e] border border-[#27342d] font-mono text-xs font-semibold text-[#c8d4cd] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] rounded-[5px] bg-amber-500 hover:bg-amber-400 font-mono text-xs font-bold text-[#0c100e] cursor-pointer"
                >
                  Save
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
