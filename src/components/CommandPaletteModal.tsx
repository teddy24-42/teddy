import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, CalendarDays, CalendarRange, CheckSquare, Database, FileText, Flame, Search, Target } from 'lucide-react';
import {
  ActiveSection,
  CustomDatabase,
  Habit,
  PlannerTask,
  WorkspacePage,
} from '../types/workspace';

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  tasks: PlannerTask[];
  habits: Habit[];
  databases: CustomDatabase[];
  pages: WorkspacePage[];
  onNavigate: (section: ActiveSection) => void;
  onEditTask: (task: PlannerTask) => void;
}

export function CommandPaletteModal({
  open,
  onClose,
  tasks,
  habits,
  databases,
  pages,
  onNavigate,
  onEditTask,
}: CommandPaletteModalProps) {
  const [queryText, setQueryText] = useState('');

  useEffect(() => {
    if (open) setQueryText('');
  }, [open]);

  const results = useMemo(() => {
    const q = queryText.trim().toLowerCase();
    const views = [
      { id: 'v_daily', label: 'Daily Planner', kind: 'View', icon: CalendarDays, action: () => onNavigate({ kind: 'daily' }) },
      { id: 'v_weekly', label: 'Weekly Planner', kind: 'View', icon: CalendarRange, action: () => onNavigate({ kind: 'weekly' }) },
      { id: 'v_monthly', label: 'Monthly Planner', kind: 'View', icon: CalendarDays, action: () => onNavigate({ kind: 'monthly' }) },
      { id: 'v_yearly', label: 'Yearly Roadmap', kind: 'View', icon: Target, action: () => onNavigate({ kind: 'yearly' }) },
      { id: 'v_matrix', label: 'Task Prioritization Matrix', kind: 'View', icon: CheckSquare, action: () => onNavigate({ kind: 'matrix' }) },
      { id: 'v_habits', label: 'Habit Tracker', kind: 'View', icon: Flame, action: () => onNavigate({ kind: 'habits' }) },
      { id: 'v_analytics', label: 'Daily, Weekly & Monthly Analytics', kind: 'View', icon: BarChart3, action: () => onNavigate({ kind: 'analytics' }) },
    ];

    const dbItems = databases.map((d) => ({
      id: d.id,
      label: d.name,
      kind: 'Database',
      icon: Database,
      action: () => onNavigate({ kind: 'database', databaseId: d.id }),
    }));

    const pageItems = pages.map((p) => ({
      id: p.id,
      label: p.title || 'Untitled Page',
      kind: 'Page',
      icon: FileText,
      action: () => onNavigate({ kind: 'page', pageId: p.id }),
    }));

    const taskItems = tasks.map((t) => ({
      id: t.id,
      label: t.title,
      kind: `Task · ${t.horizon}`,
      icon: CheckSquare,
      action: () => onEditTask(t),
    }));

    const habitItems = habits.map((h) => ({
      id: h.id,
      label: h.name,
      kind: `Habit · ${h.category}`,
      icon: Flame,
      action: () => onNavigate({ kind: 'habits' }),
    }));

    const all = [...views, ...dbItems, ...pageItems, ...taskItems, ...habitItems];
    if (!q) return all.slice(0, 12);
    return all.filter((item) => item.label.toLowerCase().includes(q) || item.kind.toLowerCase().includes(q)).slice(0, 14);
  }, [queryText, tasks, habits, databases, pages, onNavigate, onEditTask]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-black/35 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
          <Search className="w-4 h-4 text-neutral-400 shrink-0" />
          <input
            type="text"
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Jump to view, database, page, task, or habit..."
            className="flex-1 text-sm bg-transparent text-neutral-900 dark:text-neutral-100 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-mono text-neutral-400 px-1.5 py-0.5 border border-neutral-200 dark:border-neutral-700 rounded cursor-pointer"
          >
            ESC
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800/60">
          {results.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500">
              No matching workspace items found.
            </div>
          ) : (
            results.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 text-neutral-400 shrink-0" />
                    <span className="text-sm font-medium text-neutral-800 dark:text-neutral-200 truncate">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-xs text-neutral-400 whitespace-nowrap shrink-0">
                    {item.kind}
                  </span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
