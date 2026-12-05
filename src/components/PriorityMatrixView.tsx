import React, { useMemo, useState } from 'react';
import { Check, GripVertical, Plus } from 'lucide-react';
import {
  EisenhowerQuadrant,
  PlannerTask,
  PlanningHorizon,
  TaskPriority,
} from '../types/workspace';

interface PriorityMatrixViewProps {
  tasks: PlannerTask[];
  onToggleTask: (task: PlannerTask) => Promise<void>;
  onUpdateTask: (id: string, patch: Partial<PlannerTask>, immediate?: boolean) => Promise<void>;
  onEditTask: (task: PlannerTask) => void;
  onOpenNewTaskModal: (defaults: Partial<PlannerTask>) => void;
}

const QUADRANTS: {
  id: EisenhowerQuadrant;
  title: string;
  subtitle: string;
  accentText: string;
}[] = [
  {
    id: 'do_first',
    title: 'Do First',
    subtitle: 'Urgent & Important',
    accentText: 'text-red-700 dark:text-red-400',
  },
  {
    id: 'schedule',
    title: 'Schedule',
    subtitle: 'Important, Not Urgent',
    accentText: 'text-indigo-700 dark:text-indigo-400',
  },
  {
    id: 'delegate',
    title: 'Delegate',
    subtitle: 'Urgent, Low Leverage',
    accentText: 'text-amber-700 dark:text-amber-400',
  },
  {
    id: 'eliminate',
    title: 'Backlog / Eliminate',
    subtitle: 'Not Urgent, Not Important',
    accentText: 'text-neutral-600 dark:text-neutral-400',
  },
];

const PRIORITY_WEIGHT: Record<TaskPriority, number> = {
  high: 3,
  medium: 2,
  low: 1,
};

const QUADRANT_WEIGHT: Record<EisenhowerQuadrant, number> = {
  do_first: 4,
  schedule: 3,
  delegate: 2,
  eliminate: 1,
};

export function PriorityMatrixView({
  tasks,
  onToggleTask,
  onUpdateTask,
  onEditTask,
  onOpenNewTaskModal,
}: PriorityMatrixViewProps) {
  const [viewMode, setViewMode] = useState<'matrix' | 'ranked'>('matrix');
  const [horizonFilter, setHorizonFilter] = useState<'all' | PlanningHorizon>('all');
  const [showCompleted, setShowCompleted] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<EisenhowerQuadrant | null>(null);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (!showCompleted && t.status === 'done') return false;
      if (horizonFilter !== 'all' && t.horizon !== horizonFilter) return false;
      return true;
    });
  }, [tasks, horizonFilter, showCompleted]);

  const rankedTasks = useMemo(() => {
    return [...filteredTasks].sort((a, b) => {
      if (a.status === 'done' && b.status !== 'done') return 1;
      if (a.status !== 'done' && b.status === 'done') return -1;
      const scoreA = PRIORITY_WEIGHT[a.priority] * 10 + QUADRANT_WEIGHT[a.quadrant];
      const scoreB = PRIORITY_WEIGHT[b.priority] * 10 + QUADRANT_WEIGHT[b.quadrant];
      if (scoreB !== scoreA) return scoreB - scoreA;
      return (a.dueDate || '9999').localeCompare(b.dueDate || '9999');
    });
  }, [filteredTasks]);

  const handleDropToQuadrant = async (quadrant: EisenhowerQuadrant) => {
    setDropTarget(null);
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!task || task.quadrant === quadrant) return;
    await onUpdateTask(task.id, { quadrant }, true);
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span>Task Prioritization</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{filteredTasks.length} tasks in view</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Eisenhower Matrix &amp; Priority Stack
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-1 bg-neutral-100 dark:bg-neutral-800/80 rounded-lg">
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'matrix'
                  ? 'bg-white dark:bg-[#1B1B19] text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              2x2 Matrix
            </button>
            <button
              type="button"
              onClick={() => setViewMode('ranked')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                viewMode === 'ranked'
                  ? 'bg-white dark:bg-[#1B1B19] text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              Priority Table
            </button>
          </div>

          <button
            type="button"
            onClick={() => onOpenNewTaskModal({ quadrant: 'do_first', priority: 'high' })}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Priority Task
          </button>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800/80 rounded-lg">
          {(['all', 'daily', 'weekly', 'monthly', 'yearly'] as const).map((h) => (
            <button
              key={h}
              type="button"
              onClick={() => setHorizonFilter(h)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                horizonFilter === h
                  ? 'bg-white dark:bg-[#1B1B19] text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              {h === 'all' ? 'All Horizons' : h}
            </button>
          ))}
        </div>

        <label className="inline-flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={showCompleted}
            onChange={(e) => setShowCompleted(e.target.checked)}
            className="rounded border-neutral-300 dark:border-neutral-700 accent-indigo-600"
          />
          Show completed tasks
        </label>
      </div>

      {viewMode === 'matrix' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {QUADRANTS.map((q) => {
            const qTasks = filteredTasks.filter((t) => t.quadrant === q.id);
            const isOver = dropTarget === q.id;
            return (
              <section
                key={q.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropTarget(q.id);
                }}
                onDragLeave={() => setDropTarget(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleDropToQuadrant(q.id);
                }}
                className={`border rounded-xl bg-white dark:bg-[#1B1B19] flex flex-col min-h-[260px] transition-colors ${
                  isOver
                    ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                    : 'border-neutral-200 dark:border-neutral-800'
                }`}
              >
                <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
                  <div>
                    <h2 className={`text-sm font-semibold ${q.accentText}`}>{q.title}</h2>
                    <p className="text-xs text-neutral-500 dark:text-neutral-400">{q.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono tabular-nums text-neutral-400">
                      {qTasks.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenNewTaskModal({
                          quadrant: q.id,
                          priority: q.id === 'do_first' ? 'high' : q.id === 'schedule' ? 'medium' : 'low',
                        })
                      }
                      className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                      aria-label={`Add task to ${q.title}`}
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="flex-1 divide-y divide-neutral-100 dark:divide-neutral-800/80">
                  {qTasks.length === 0 ? (
                    <div className="p-6 text-center text-xs text-neutral-400 dark:text-neutral-500">
                      Drag a task here or click + to add
                    </div>
                  ) : (
                    qTasks.map((t) => {
                      const done = t.status === 'done';
                      return (
                        <div
                          key={t.id}
                          draggable
                          onDragStart={() => setDraggedTaskId(t.id)}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDropTarget(null);
                          }}
                          className="flex items-start gap-2.5 px-4 py-3 hover:bg-neutral-50 dark:hover:bg-neutral-800/30 transition-colors"
                        >
                          <GripVertical className="w-3.5 h-3.5 mt-1 text-neutral-300 dark:text-neutral-600 shrink-0 cursor-grab" />
                          <button
                            type="button"
                            onClick={() => onToggleTask(t)}
                            className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                              done
                                ? 'bg-indigo-600 border-indigo-600 text-white'
                                : 'border-neutral-300 dark:border-neutral-600'
                            }`}
                          >
                            {done && <Check className="w-3 h-3" />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <button
                              type="button"
                              onClick={() => onEditTask(t)}
                              className={`text-left text-sm font-medium w-full truncate cursor-pointer ${
                                done
                                  ? 'line-through text-neutral-400'
                                  : 'text-neutral-900 dark:text-neutral-100'
                              }`}
                            >
                              {t.title}
                            </button>
                            <div className="mt-0.5 flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                              <span className="capitalize">{t.horizon}</span>
                              <span aria-hidden="true">·</span>
                              <span className="capitalize">{t.priority}</span>
                              {t.dueDate && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-mono tabular-nums">{t.dueDate}</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            );
          })}
        </div>
      ) : (
        /* Ranked Priority Table */
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 text-xs font-medium text-neutral-500 dark:text-neutral-400 bg-[#FBFBFA] dark:bg-[#161615]">
                <th className="py-2.5 px-4 w-10">Done</th>
                <th className="py-2.5 px-4">Task</th>
                <th className="py-2.5 px-4 w-36">Quadrant</th>
                <th className="py-2.5 px-4 w-28">Priority</th>
                <th className="py-2.5 px-4 w-28">Horizon</th>
                <th className="py-2.5 px-4 w-32 text-right">Due Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-sm">
              {rankedTasks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-xs text-neutral-500">
                    No tasks match the current filter.
                  </td>
                </tr>
              ) : (
                rankedTasks.map((task) => {
                  const done = task.status === 'done';
                  return (
                    <tr
                      key={task.id}
                      className="hover:bg-neutral-50 dark:hover:bg-neutral-800/30 transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => onToggleTask(task)}
                          className={`w-4 h-4 rounded border flex items-center justify-center cursor-pointer ${
                            done
                              ? 'bg-indigo-600 border-indigo-600 text-white'
                              : 'border-neutral-300 dark:border-neutral-600'
                          }`}
                        >
                          {done && <Check className="w-3 h-3" />}
                        </button>
                      </td>
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() => onEditTask(task)}
                          className={`text-left font-medium hover:text-indigo-600 dark:hover:text-indigo-400 cursor-pointer ${
                            done ? 'line-through text-neutral-400' : 'text-neutral-900 dark:text-neutral-100'
                          }`}
                        >
                          {task.title}
                        </button>
                      </td>
                      <td className="py-2.5 px-4">
                        <select
                          value={task.quadrant}
                          onChange={(e) =>
                            void onUpdateTask(
                              task.id,
                              { quadrant: e.target.value as EisenhowerQuadrant },
                              true,
                            )
                          }
                          className="text-xs bg-transparent border border-neutral-200 dark:border-neutral-700 rounded px-2 py-1 text-neutral-700 dark:text-neutral-300"
                        >
                          <option value="do_first">Do First</option>
                          <option value="schedule">Schedule</option>
                          <option value="delegate">Delegate</option>
                          <option value="eliminate">Eliminate</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-4">
                        <select
                          value={task.priority}
                          onChange={(e) =>
                            void onUpdateTask(
                              task.id,
                              { priority: e.target.value as TaskPriority },
                              true,
                            )
                          }
                          className={`text-xs bg-transparent border border-neutral-200 dark:border-neutral-700 rounded px-2 py-1 font-medium ${
                            task.priority === 'high'
                              ? 'text-red-700 dark:text-red-400'
                              : task.priority === 'medium'
                                ? 'text-amber-700 dark:text-amber-400'
                                : 'text-neutral-600 dark:text-neutral-400'
                          }`}
                        >
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-4 text-xs capitalize text-neutral-600 dark:text-neutral-400">
                        {task.horizon}
                      </td>
                      <td className="py-2.5 px-4 text-xs font-mono tabular-nums text-right text-neutral-500 dark:text-neutral-400">
                        {task.dueDate || '—'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
