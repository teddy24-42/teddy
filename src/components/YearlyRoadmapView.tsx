import React, { useMemo, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { MONTH_SHORT_NAMES } from '../lib/dateUtils';
import { Habit, PlannerTask, Quarter, UserSettings } from '../types/workspace';

interface YearlyRoadmapViewProps {
  settings: UserSettings;
  tasks: PlannerTask[];
  habits: Habit[];
  onUpdateSettings: (patch: Partial<Pick<UserSettings, 'yearTheme'>>) => Promise<void>;
  onUpdateTask: (id: string, patch: Partial<PlannerTask>, immediate?: boolean) => Promise<void>;
  onEditTask: (task: PlannerTask) => void;
  onOpenNewTaskModal: (defaults: Partial<PlannerTask>) => void;
}

const QUARTERS: { id: 'ALL' | Quarter; label: string }[] = [
  { id: 'ALL', label: 'All Quarters' },
  { id: 'Q1', label: 'Q1 · Jan–Mar' },
  { id: 'Q2', label: 'Q2 · Apr–Jun' },
  { id: 'Q3', label: 'Q3 · Jul–Sep' },
  { id: 'Q4', label: 'Q4 · Oct–Dec' },
];

export function YearlyRoadmapView({
  settings,
  tasks,
  habits,
  onUpdateSettings,
  onUpdateTask,
  onEditTask,
  onOpenNewTaskModal,
}: YearlyRoadmapViewProps) {
  const currentYear = new Date().getFullYear();
  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [quarterFilter, setQuarterFilter] = useState<'ALL' | Quarter>('ALL');

  const yearlyObjectives = useMemo(() => {
    return tasks.filter(
      (t) =>
        t.horizon === 'yearly' &&
        t.year === selectedYear &&
        (quarterFilter === 'ALL' || t.quarter === quarterFilter),
    );
  }, [tasks, selectedYear, quarterFilter]);

  const allYearTasks = useMemo(
    () => tasks.filter((t) => t.year === selectedYear),
    [tasks, selectedYear],
  );

  const completedGoals = yearlyObjectives.filter((t) => t.status === 'done').length;
  const avgProgress =
    yearlyObjectives.length > 0
      ? Math.round(
          yearlyObjectives.reduce((sum, g) => sum + (g.progress || 0), 0) /
            yearlyObjectives.length,
        )
      : 0;
  const activeHabits = habits.filter((h) => !h.archived);
  const yearHabitCheckins = activeHabits.reduce(
    (sum, h) =>
      sum + h.completedDates.filter((d) => d.startsWith(String(selectedYear))).length,
    0,
  );

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-6">
        <div className="space-y-2 flex-1 min-w-[260px]">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span>Yearly Roadmap</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{selectedYear} Annual Plan</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
              {selectedYear} Vision &amp; Milestones
            </h1>
          </div>
          <div className="flex items-center gap-2 max-w-xl">
            <span className="text-xs text-neutral-500 dark:text-neutral-400 shrink-0">
              Annual Theme:
            </span>
            <input
              type="text"
              maxLength={200}
              value={settings.yearTheme}
              onChange={(e) => onUpdateSettings({ yearTheme: e.target.value })}
              placeholder="Define your guiding theme for the year..."
              className="flex-1 text-sm font-medium bg-transparent border-b border-transparent hover:border-neutral-300 focus:border-indigo-500 dark:hover:border-neutral-700 text-neutral-800 dark:text-neutral-200 focus:outline-none py-0.5"
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center p-1 bg-neutral-100 dark:bg-neutral-800/80 rounded-lg">
            {[currentYear - 1, currentYear, currentYear + 1].map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`px-3 py-1.5 text-xs font-mono tabular-nums font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedYear === yr
                    ? 'bg-white dark:bg-[#1B1B19] text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenNewTaskModal({
                horizon: 'yearly',
                year: selectedYear,
                quarter: quarterFilter === 'ALL' ? 'Q4' : quarterFilter,
                dueDate: `${selectedYear}-12-31`,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Yearly Goal
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] divide-y lg:divide-y-0 lg:divide-x divide-neutral-200 dark:divide-neutral-800">
        <div className="p-4 space-y-1">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Yearly Goals Done</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
            {completedGoals}/{yearlyObjectives.length}
          </div>
        </div>
        <div className="p-4 space-y-1">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Average Progress</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
            {avgProgress}%
          </div>
        </div>
        <div className="p-4 space-y-1">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Total Year Activities
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
            {allYearTasks.length}
          </div>
        </div>
        <div className="p-4 space-y-1">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            Habit Check-Ins ({selectedYear})
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
            {yearHabitCheckins}
          </div>
        </div>
      </div>

      {/* 12-Month Activity Overview Strip */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
          12-Month Horizon Overview
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-2">
          {MONTH_SHORT_NAMES.map((mName, idx) => {
            const mKey = `${selectedYear}-${String(idx + 1).padStart(2, '0')}`;
            const mTasks = allYearTasks.filter(
              (t) => t.monthKey === mKey || (t.dueDate && t.dueDate.startsWith(mKey)),
            );
            const doneCount = mTasks.filter((t) => t.status === 'done').length;
            return (
              <div
                key={mKey}
                className="border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#1B1B19] p-3 space-y-1.5"
              >
                <div className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                  {mName}
                </div>
                <div className="text-lg font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
                  {mTasks.length}
                </div>
                <div className="text-[11px] font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                  {doneCount} done
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Quarterly Filter + Yearly Goals Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Quarterly &amp; Annual Objectives
          </h2>
          <div className="flex items-center gap-1 p-1 bg-neutral-100 dark:bg-neutral-800/80 rounded-lg overflow-x-auto">
            {QUARTERS.map((q) => (
              <button
                key={q.id}
                type="button"
                onClick={() => setQuarterFilter(q.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  quarterFilter === q.id
                    ? 'bg-white dark:bg-[#1B1B19] text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {q.label}
              </button>
            ))}
          </div>
        </div>

        {yearlyObjectives.length === 0 ? (
          <div className="border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl p-10 text-center space-y-2">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              No yearly objectives recorded for {selectedYear}
              {quarterFilter !== 'ALL' ? ` (${quarterFilter})` : ''}.
            </p>
            <button
              type="button"
              onClick={() =>
                onOpenNewTaskModal({
                  horizon: 'yearly',
                  year: selectedYear,
                  quarter: quarterFilter === 'ALL' ? 'Q1' : quarterFilter,
                })
              }
              className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer"
            >
              Add Annual Objective
            </button>
          </div>
        ) : (
          <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] divide-y divide-neutral-200 dark:divide-neutral-800">
            {yearlyObjectives.map((goal) => {
              const done = goal.status === 'done';
              return (
                <div
                  key={goal.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-neutral-50/70 dark:hover:bg-neutral-800/30 transition-colors"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateTask(
                          goal.id,
                          {
                            status: done ? 'in_progress' : 'done',
                            progress: done ? 50 : 100,
                          },
                          true,
                        )
                      }
                      className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        done
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'border-neutral-300 dark:border-neutral-600 hover:border-indigo-500'
                      }`}
                    >
                      {done && <Check className="w-3.5 h-3.5" />}
                    </button>

                    <button
                      type="button"
                      onClick={() => onEditTask(goal)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div
                        className={`text-sm font-semibold ${
                          done
                            ? 'line-through text-neutral-400'
                            : 'text-neutral-900 dark:text-neutral-100'
                        }`}
                      >
                        {goal.title}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                        <span className="font-mono">{goal.quarter || 'Annual'}</span>
                        {goal.dueDate && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">Target {goal.dueDate}</span>
                          </>
                        )}
                        {goal.notes && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="truncate max-w-md">{goal.notes}</span>
                          </>
                        )}
                      </div>
                    </button>
                  </div>

                  <div className="flex items-center gap-3 sm:w-56 shrink-0">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={goal.progress}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        void onUpdateTask(goal.id, {
                          progress: val,
                          status: val === 100 ? 'done' : val > 0 ? 'in_progress' : 'todo',
                        });
                      }}
                      className="flex-1 accent-indigo-600 cursor-pointer"
                      aria-label={`Progress for ${goal.title}`}
                    />
                    <span className="w-10 text-right text-xs font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                      {goal.progress}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
