import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  EisenhowerQuadrant,
  PlannerTask,
  PlanningHorizon,
  Quarter,
  TaskPriority,
  TaskStatus,
} from '../types/workspace';
import { toDateKey, toMonthKey } from '../lib/dateUtils';

interface TaskDrawerModalProps {
  open: boolean;
  initialTask?: PlannerTask | null;
  defaults?: Partial<PlannerTask>;
  onClose: () => void;
  onSave: (data: Omit<PlannerTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function TaskDrawerModal({
  open,
  initialTask,
  defaults,
  onClose,
  onSave,
  onDelete,
}: TaskDrawerModalProps) {
  const today = toDateKey(new Date());
  const currentMonth = toMonthKey(new Date());
  const currentYear = new Date().getFullYear();

  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [quadrant, setQuadrant] = useState<EisenhowerQuadrant>('do_first');
  const [horizon, setHorizon] = useState<PlanningHorizon>('daily');
  const [dueDate, setDueDate] = useState(today);
  const [timeBlock, setTimeBlock] = useState('');
  const [monthKey, setMonthKey] = useState(currentMonth);
  const [quarter, setQuarter] = useState<Quarter>('Q4');
  const [year, setYear] = useState(currentYear);
  const [progress, setProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    const src = initialTask || defaults || {};
    setTitle(src.title || '');
    setNotes(src.notes || '');
    setStatus(src.status || 'todo');
    setPriority(src.priority || 'medium');
    setQuadrant(src.quadrant || 'do_first');
    setHorizon(src.horizon || 'daily');
    setDueDate(src.dueDate !== undefined ? src.dueDate : today);
    setTimeBlock(src.timeBlock || '');
    setMonthKey(src.monthKey || currentMonth);
    setQuarter(src.quarter || 'Q4');
    setYear(src.year || currentYear);
    setProgress(src.progress ?? (src.status === 'done' ? 100 : 0));
  }, [open, initialTask, defaults, today, currentMonth, currentYear]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const derivedMonth = dueDate ? dueDate.slice(0, 7) : monthKey;
      const derivedYear = dueDate ? Number(dueDate.slice(0, 4)) || year : year;
      await onSave(
        {
          title: title.trim(),
          notes,
          status,
          priority,
          quadrant,
          horizon,
          dueDate,
          timeBlock,
          monthKey: derivedMonth,
          quarter,
          year: derivedYear,
          progress: status === 'done' ? 100 : progress,
        },
        initialTask?.id,
      );
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/30 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg h-full bg-white dark:bg-[#1B1B19] border-l border-neutral-200 dark:border-neutral-800 flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            {initialTask ? 'Edit Task & Goal' : 'New Task & Goal'}
          </span>
          <div className="flex items-center gap-2">
            {initialTask && onDelete && (
              <button
                type="button"
                onClick={async () => {
                  await onDelete(initialTask.id);
                  onClose();
                }}
                className="p-2 text-neutral-500 hover:text-red-600 dark:text-neutral-400 dark:hover:text-red-400 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
                aria-label="Delete task"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-neutral-500 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-100 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
              aria-label="Close panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          <div>
            <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
              Title
            </label>
            <input
              type="text"
              required
              autoFocus
              maxLength={200}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be accomplished?"
              className="w-full px-3 py-2.5 text-base font-medium bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
                Planning Horizon
              </label>
              <select
                value={horizon}
                onChange={(e) => setHorizon(e.target.value as PlanningHorizon)}
                className="w-full px-3 py-2 text-sm bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="daily">Daily Activity</option>
                <option value="weekly">Weekly Goal</option>
                <option value="monthly">Monthly Milestone</option>
                <option value="yearly">Yearly Objective</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
                Status
              </label>
              <select
                value={status}
                onChange={(e) => {
                  const next = e.target.value as TaskStatus;
                  setStatus(next);
                  if (next === 'done') setProgress(100);
                }}
                className="w-full px-3 py-2 text-sm bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="done">Completed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
                Eisenhower Quadrant
              </label>
              <select
                value={quadrant}
                onChange={(e) => setQuadrant(e.target.value as EisenhowerQuadrant)}
                className="w-full px-3 py-2 text-sm bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="do_first">Do First (Urgent & Important)</option>
                <option value="schedule">Schedule (Important)</option>
                <option value="delegate">Delegate (Urgent)</option>
                <option value="eliminate">Later / Eliminate</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
                Priority Level
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2 text-sm bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
                Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
                Time Block
              </label>
              <input
                type="time"
                value={timeBlock}
                onChange={(e) => setTimeBlock(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
                Quarter
              </label>
              <select
                value={quarter}
                onChange={(e) => setQuarter(e.target.value as Quarter)}
                className="w-full px-3 py-2 text-sm bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="">None</option>
                <option value="Q1">Q1</option>
                <option value="Q2">Q2</option>
                <option value="Q3">Q3</option>
                <option value="Q4">Q4</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Progress
              </label>
              <span className="text-xs font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                {progress}%
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1.5">
              Notes & Context
            </label>
            <textarea
              rows={5}
              maxLength={2000}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add acceptance criteria, links, or session notes..."
              className="w-full px-3 py-2.5 text-sm bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 resize-y"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || !title.trim()}
              className="px-4 py-2 text-sm font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {saving ? 'Saving...' : initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
