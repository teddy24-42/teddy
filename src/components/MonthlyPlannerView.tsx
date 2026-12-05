import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { getMonthGridDays, MONTH_NAMES, toDateKey } from '../lib/dateUtils';
import { Habit, PlannerTask } from '../types/workspace';

interface MonthlyPlannerViewProps {
  tasks: PlannerTask[];
  habits: Habit[];
  onToggleTask: (task: PlannerTask) => Promise<void>;
  onEditTask: (task: PlannerTask) => void;
  onOpenNewTaskModal: (defaults: Partial<PlannerTask>) => void;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function MonthlyPlannerView({
  tasks,
  habits,
  onToggleTask,
  onEditTask,
  onOpenNewTaskModal,
}: MonthlyPlannerViewProps) {
  const now = new Date();
  const todayKey = toDateKey(now);
  const [year, setYear] = useState(now.getFullYear());
  const [monthIndex, setMonthIndex] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState(todayKey);

  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const gridDays = useMemo(() => getMonthGridDays(year, monthIndex), [year, monthIndex]);

  const monthTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          (t.horizon === 'monthly' && t.monthKey === monthKey) ||
          (t.dueDate && t.dueDate.startsWith(monthKey)),
      ),
    [tasks, monthKey],
  );

  const monthlyObjectives = useMemo(
    () => tasks.filter((t) => t.horizon === 'monthly' && t.monthKey === monthKey),
    [tasks, monthKey],
  );

  const tasksByDay = useMemo(() => {
    const map: Record<string, PlannerTask[]> = {};
    tasks.forEach((t) => {
      if (t.dueDate) {
        if (!map[t.dueDate]) map[t.dueDate] = [];
        map[t.dueDate].push(t);
      }
    });
    return map;
  }, [tasks]);

  const shiftMonth = (delta: number) => {
    const d = new Date(year, monthIndex + delta, 1);
    setYear(d.getFullYear());
    setMonthIndex(d.getMonth());
  };

  const daysInSelectedMonth = new Date(year, monthIndex + 1, 0).getDate();
  const activeHabits = habits.filter((h) => !h.archived);

  const selectedDayTasks = tasksByDay[selectedDay] || [];

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span>Monthly Planner</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {monthlyObjectives.length} objectives
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {monthTasks.filter((t) => t.status === 'done').length}/{monthTasks.length} scheduled items done
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {MONTH_NAMES[monthIndex]} {year}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#1B1B19]">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-l-lg transition-colors cursor-pointer"
              aria-label="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setYear(now.getFullYear());
                setMonthIndex(now.getMonth());
                setSelectedDay(todayKey);
              }}
              className="px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 border-x border-neutral-200 dark:border-neutral-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              This Month
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-r-lg transition-colors cursor-pointer"
              aria-label="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() =>
              onOpenNewTaskModal({
                horizon: 'monthly',
                monthKey,
                dueDate: selectedDay,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Monthly Goal
          </button>
        </div>
      </div>

      {/* Calendar Grid + Selected Day Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-8 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] overflow-hidden">
          <div className="grid grid-cols-7 border-b border-neutral-200 dark:border-neutral-800 bg-[#FBFBFA] dark:bg-[#161615]">
            {WEEKDAYS.map((w) => (
              <div
                key={w}
                className="px-2 py-2.5 text-center text-xs font-medium text-neutral-500 dark:text-neutral-400"
              >
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 divide-x divide-y divide-neutral-200 dark:divide-neutral-800">
            {gridDays.map((cell) => {
              const items = tasksByDay[cell.dateKey] || [];
              const isToday = cell.dateKey === todayKey;
              const isSelected = cell.dateKey === selectedDay;
              return (
                <button
                  key={cell.dateKey}
                  type="button"
                  onClick={() => setSelectedDay(cell.dateKey)}
                  className={`min-h-[88px] p-2 text-left flex flex-col justify-start gap-1 transition-colors cursor-pointer ${
                    !cell.inMonth
                      ? 'bg-neutral-50/70 dark:bg-[#141413]/70 text-neutral-400 dark:text-neutral-600'
                      : 'hover:bg-neutral-50 dark:hover:bg-neutral-800/30'
                  } ${
                    isSelected ? 'ring-2 ring-inset ring-indigo-500/70 bg-indigo-50/20 dark:bg-indigo-950/20' : ''
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span
                      className={`text-xs font-mono tabular-nums px-1.5 py-0.5 rounded ${
                        isToday
                          ? 'bg-indigo-600 text-white font-semibold'
                          : cell.inMonth
                            ? 'text-neutral-700 dark:text-neutral-300'
                            : 'text-neutral-400 dark:text-neutral-600'
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {items.length > 0 && (
                      <span className="text-[11px] font-mono tabular-nums text-neutral-400">
                        {items.length}
                      </span>
                    )}
                  </div>
                  <div className="w-full space-y-0.5">
                    {items.slice(0, 2).map((item) => (
                      <div
                        key={item.id}
                        className={`text-[11px] truncate px-1.5 py-0.5 rounded ${
                          item.status === 'done'
                            ? 'bg-neutral-100 dark:bg-neutral-800 text-neutral-400 line-through'
                            : 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200'
                        }`}
                      >
                        {item.title}
                      </div>
                    ))}
                    {items.length > 2 && (
                      <div className="text-[10px] font-mono text-neutral-400 px-1">
                        +{items.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Side: Selected Day Agenda & Monthly Objectives */}
        <div className="lg:col-span-4 space-y-6">
          <section className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  Day Focus
                </h2>
                <p className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                  {selectedDay}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  onOpenNewTaskModal({
                    horizon: 'daily',
                    dueDate: selectedDay,
                    monthKey: selectedDay.slice(0, 7),
                  })
                }
                className="px-2.5 py-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 rounded-md transition-colors cursor-pointer"
              >
                + Add
              </button>
            </div>

            {selectedDayTasks.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400 py-3">
                No tasks scheduled on this date.
              </p>
            ) : (
              <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
                {selectedDayTasks.map((t) => (
                  <div key={t.id} className="py-2.5 flex items-start gap-2.5">
                    <button
                      type="button"
                      onClick={() => onToggleTask(t)}
                      className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                        t.status === 'done'
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'border-neutral-300 dark:border-neutral-600'
                      }`}
                    >
                      {t.status === 'done' && <Check className="w-3 h-3" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditTask(t)}
                      className="text-left flex-1 min-w-0 cursor-pointer"
                    >
                      <div
                        className={`text-xs font-medium ${
                          t.status === 'done'
                            ? 'line-through text-neutral-400'
                            : 'text-neutral-900 dark:text-neutral-100'
                        }`}
                      >
                        {t.title}
                      </div>
                      <div className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        {t.horizon} · {t.priority}
                      </div>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] p-4 space-y-3">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {MONTH_NAMES[monthIndex]} Milestones
            </h2>
            {monthlyObjectives.length === 0 ? (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                No monthly milestones set yet.
              </p>
            ) : (
              <div className="space-y-3">
                {monthlyObjectives.map((obj) => (
                  <button
                    key={obj.id}
                    type="button"
                    onClick={() => onEditTask(obj)}
                    className="w-full text-left space-y-1.5 group cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-xs font-medium group-hover:text-indigo-600 dark:group-hover:text-indigo-400 ${
                          obj.status === 'done'
                            ? 'line-through text-neutral-400'
                            : 'text-neutral-800 dark:text-neutral-200'
                        }`}
                      >
                        {obj.title}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-neutral-500 shrink-0">
                        {obj.progress}%
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full transition-all"
                        style={{ width: `${obj.progress}%` }}
                      />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] p-4 space-y-3">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Monthly Habit Consistency
            </h2>
            <div className="space-y-2.5">
              {activeHabits.map((h) => {
                const count = h.completedDates.filter((d) => d.startsWith(monthKey)).length;
                const pct = Math.min(100, Math.round((count / daysInSelectedMonth) * 100));
                return (
                  <div key={h.id} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-neutral-700 dark:text-neutral-300 truncate">
                        {h.name}
                      </span>
                      <span className="font-mono tabular-nums text-neutral-500 shrink-0">
                        {count}/{daysInSelectedMonth}d
                      </span>
                    </div>
                    <div className="h-1.5 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
