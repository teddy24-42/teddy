import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, GripVertical, Plus } from 'lucide-react';
import {
  addDays,
  formatWeekRange,
  getIsoWeekNumber,
  getWeekDates,
  parseDateKey,
  toDateKey,
} from '../lib/dateUtils';
import { Habit, PlannerTask } from '../types/workspace';

interface WeeklyPlannerViewProps {
  tasks: PlannerTask[];
  habits: Habit[];
  onToggleTask: (task: PlannerTask) => Promise<void>;
  onUpdateTask: (id: string, patch: Partial<PlannerTask>, immediate?: boolean) => Promise<void>;
  onEditTask: (task: PlannerTask) => void;
  onQuickAddTask: (defaults: Partial<PlannerTask>) => Promise<void>;
  onOpenNewTaskModal: (defaults: Partial<PlannerTask>) => void;
  onToggleHabitDate: (habitId: string, dateKey: string) => Promise<void>;
}

export function WeeklyPlannerView({
  tasks,
  habits,
  onToggleTask,
  onUpdateTask,
  onEditTask,
  onQuickAddTask,
  onOpenNewTaskModal,
  onToggleHabitDate,
}: WeeklyPlannerViewProps) {
  const todayKey = toDateKey(new Date());
  const [weekAnchor, setWeekAnchor] = useState(todayKey);
  const [quickGoalTitle, setQuickGoalTitle] = useState('');
  const [quickGoalDay, setQuickGoalDay] = useState(todayKey);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dropDayKey, setDropDayKey] = useState<string | null>(null);

  const weekDates = useMemo(() => getWeekDates(weekAnchor), [weekAnchor]);
  const weekDateSet = useMemo(() => new Set(weekDates), [weekDates]);
  const isoInfo = useMemo(() => getIsoWeekNumber(weekDates[0]), [weekDates]);

  const weeklyGoals = useMemo(() => {
    return tasks.filter(
      (t) => t.horizon === 'weekly' && (!t.dueDate || weekDateSet.has(t.dueDate)),
    );
  }, [tasks, weekDateSet]);

  const tasksByDay = useMemo(() => {
    const map: Record<string, PlannerTask[]> = {};
    weekDates.forEach((d) => {
      map[d] = [];
    });
    tasks.forEach((t) => {
      if (t.dueDate && map[t.dueDate]) {
        map[t.dueDate].push(t);
      }
    });
    Object.values(map).forEach((list) =>
      list.sort((a, b) => {
        if (a.status === 'done' && b.status !== 'done') return 1;
        if (a.status !== 'done' && b.status === 'done') return -1;
        return (a.timeBlock || '99:99').localeCompare(b.timeBlock || '99:99');
      }),
    );
    return map;
  }, [tasks, weekDates]);

  const weekTasksAll = useMemo(
    () => tasks.filter((t) => t.dueDate && weekDateSet.has(t.dueDate)),
    [tasks, weekDateSet],
  );
  const weekDoneCount = weekTasksAll.filter((t) => t.status === 'done').length;

  const activeHabits = habits.filter((h) => !h.archived);

  const handleQuickGoalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickGoalTitle.trim()) return;
    const targetDay = weekDateSet.has(quickGoalDay) ? quickGoalDay : weekDates[0];
    await onQuickAddTask({
      title: quickGoalTitle.trim(),
      horizon: 'weekly',
      dueDate: targetDay,
      priority: 'high',
      quadrant: 'do_first',
      status: 'todo',
    });
    setQuickGoalTitle('');
  };

  const handleDropToDay = async (targetDayKey: string) => {
    setDropDayKey(null);
    if (!draggedTaskId) return;
    const task = tasks.find((t) => t.id === draggedTaskId);
    setDraggedTaskId(null);
    if (!task || task.dueDate === targetDayKey) return;
    await onUpdateTask(
      task.id,
      {
        dueDate: targetDayKey,
        monthKey: targetDayKey.slice(0, 7),
        year: Number(targetDayKey.slice(0, 4)) || task.year,
      },
      true,
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span>Weekly Planning</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              Week {isoInfo.week}, {isoInfo.year}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {weekDoneCount}/{weekTasksAll.length} scheduled done
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {formatWeekRange(weekDates)}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#1B1B19]">
            <button
              type="button"
              onClick={() => setWeekAnchor((d) => addDays(d, -7))}
              className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-l-lg transition-colors cursor-pointer"
              aria-label="Previous week"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setWeekAnchor(todayKey);
                setQuickGoalDay(todayKey);
              }}
              className="px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 border-x border-neutral-200 dark:border-neutral-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              This Week
            </button>
            <button
              type="button"
              onClick={() => setWeekAnchor((d) => addDays(d, 7))}
              className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-r-lg transition-colors cursor-pointer"
              aria-label="Next week"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              onOpenNewTaskModal({
                horizon: 'weekly',
                dueDate: weekDates[0],
                priority: 'high',
                quadrant: 'do_first',
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Weekly Goal
          </button>
        </div>
      </div>

      {/* Quick Weekly Goal Capture */}
      <form
        onSubmit={handleQuickGoalSubmit}
        className="flex flex-wrap items-center gap-3 p-3 bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded-xl"
      >
        <input
          type="text"
          value={quickGoalTitle}
          onChange={(e) => setQuickGoalTitle(e.target.value)}
          placeholder="Add a key weekly outcome or sprint milestone..."
          className="flex-1 min-w-[220px] px-3 py-2 text-sm bg-transparent text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
        />
        <div className="flex items-center gap-2">
          <select
            value={weekDateSet.has(quickGoalDay) ? quickGoalDay : weekDates[0]}
            onChange={(e) => setQuickGoalDay(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-mono bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-200"
          >
            {weekDates.map((d) => {
              const dt = parseDateKey(d);
              return (
                <option key={d} value={d}>
                  {dt.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                </option>
              );
            })}
          </select>
          <button
            type="submit"
            disabled={!quickGoalTitle.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Weekly Goal
          </button>
        </div>
      </form>

      {/* Weekly Outcomes + Weekly Habit Targets */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-6 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Weekly Sprint Outcomes
            </h2>
            <span className="text-xs font-mono tabular-nums text-neutral-500">
              {weeklyGoals.filter((g) => g.status === 'done').length}/{weeklyGoals.length} done
            </span>
          </div>
          {weeklyGoals.length === 0 ? (
            <div className="p-6 text-center text-xs text-neutral-500 dark:text-neutral-400">
              No weekly outcomes set for this week yet. Add one above to anchor your Mon–Sun schedule.
            </div>
          ) : (
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {weeklyGoals.map((goal) => {
                const done = goal.status === 'done';
                return (
                  <div
                    key={goal.id}
                    className="px-4 py-3 flex items-center justify-between gap-3 hover:bg-neutral-50/70 dark:hover:bg-neutral-800/20"
                  >
                    <div className="flex items-start gap-2.5 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => onToggleTask(goal)}
                        className={`mt-0.5 w-4 h-4 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                          done
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-neutral-300 dark:border-neutral-600'
                        }`}
                      >
                        {done && <Check className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => onEditTask(goal)}
                        className="text-left min-w-0 flex-1 cursor-pointer"
                      >
                        <div
                          className={`text-sm font-medium truncate ${
                            done
                              ? 'line-through text-neutral-400'
                              : 'text-neutral-900 dark:text-neutral-100'
                          }`}
                        >
                          {goal.title}
                        </div>
                        <div className="text-xs text-neutral-500 dark:text-neutral-400">
                          {goal.priority} priority ·{' '}
                          <span className="font-mono tabular-nums">{goal.dueDate || 'Unscheduled'}</span>
                        </div>
                      </button>
                    </div>
                    <div className="flex items-center gap-2 w-28 shrink-0">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={10}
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
                      <span className="text-xs font-mono tabular-nums text-neutral-500 w-8 text-right">
                        {goal.progress}%
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Weekly Habit Scoreboard
            </h2>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">Mon – Sun</span>
          </div>
          <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {activeHabits.map((habit) => {
              const set = new Set(habit.completedDates);
              const hits = weekDates.filter((d) => set.has(d)).length;
              const met = hits >= habit.targetPerWeek;
              return (
                <div
                  key={habit.id}
                  className="px-4 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-neutral-900 dark:text-neutral-100 truncate">
                      {habit.name}
                    </div>
                    <div
                      className={`text-[11px] font-mono tabular-nums ${
                        met
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-neutral-500 dark:text-neutral-400'
                      }`}
                    >
                      {hits}/{habit.targetPerWeek} target
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {weekDates.map((d) => {
                      const checked = set.has(d);
                      const dt = parseDateKey(d);
                      const letter = dt.toLocaleDateString('en-US', { weekday: 'narrow' });
                      return (
                        <button
                          key={d}
                          type="button"
                          onClick={() => onToggleHabitDate(habit.id, d)}
                          title={`${habit.name} · ${d}`}
                          className={`w-6 h-6 rounded text-[10px] font-mono flex items-center justify-center transition-colors cursor-pointer ${
                            checked
                              ? 'bg-emerald-600 text-white'
                              : 'border border-neutral-200 dark:border-neutral-700 text-neutral-400 hover:border-emerald-500'
                          }`}
                        >
                          {checked ? <Check className="w-3 h-3" /> : letter}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 7-Column Monday–Sunday Schedule Board */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
            Monday – Sunday Schedule Board
          </h2>
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            Drag tasks between days to reschedule
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3">
          {weekDates.map((dayKey) => {
            const dt = parseDateKey(dayKey);
            const isToday = dayKey === todayKey;
            const dayTasks = tasksByDay[dayKey] || [];
            const isOver = dropDayKey === dayKey;
            return (
              <div
                key={dayKey}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDropDayKey(dayKey);
                }}
                onDragLeave={() => setDropDayKey(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleDropToDay(dayKey);
                }}
                className={`border rounded-xl bg-white dark:bg-[#1B1B19] flex flex-col min-h-[260px] transition-colors ${
                  isOver
                    ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                    : isToday
                      ? 'border-indigo-400 dark:border-indigo-700'
                      : 'border-neutral-200 dark:border-neutral-800'
                }`}
              >
                <div className="px-3 py-2.5 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`text-xs font-semibold ${
                        isToday
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-neutral-800 dark:text-neutral-200'
                      }`}
                    >
                      {dt.toLocaleDateString('en-US', { weekday: 'short' })}
                    </span>
                    <span className="text-xs font-mono tabular-nums text-neutral-400">
                      {dt.getDate()}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onOpenNewTaskModal({
                        horizon: 'daily',
                        dueDate: dayKey,
                      })
                    }
                    className="p-1 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 rounded cursor-pointer"
                    aria-label={`Add task for ${dayKey}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex-1 p-2 space-y-2">
                  {dayTasks.length === 0 ? (
                    <div className="py-6 text-center text-[11px] text-neutral-400 dark:text-neutral-600">
                      Open day
                    </div>
                  ) : (
                    dayTasks.map((t) => {
                      const done = t.status === 'done';
                      return (
                        <div
                          key={t.id}
                          draggable
                          onDragStart={() => setDraggedTaskId(t.id)}
                          onDragEnd={() => {
                            setDraggedTaskId(null);
                            setDropDayKey(null);
                          }}
                          className="p-2 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-[#FBFBFA] dark:bg-[#141413] hover:border-indigo-400 dark:hover:border-indigo-700 transition-colors space-y-1"
                        >
                          <div className="flex items-start gap-1.5">
                            <GripVertical className="w-3 h-3 mt-0.5 text-neutral-300 dark:text-neutral-600 shrink-0 cursor-grab" />
                            <button
                              type="button"
                              onClick={() => onToggleTask(t)}
                              className={`mt-0.5 w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                                done
                                  ? 'bg-indigo-600 border-indigo-600 text-white'
                                  : 'border-neutral-300 dark:border-neutral-600'
                              }`}
                            >
                              {done && <Check className="w-2.5 h-2.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditTask(t)}
                              className={`text-left text-xs font-medium leading-snug flex-1 min-w-0 cursor-pointer ${
                                done
                                  ? 'line-through text-neutral-400'
                                  : 'text-neutral-800 dark:text-neutral-200'
                              }`}
                            >
                              {t.title}
                            </button>
                          </div>
                          <div className="pl-5 flex items-center gap-1.5 text-[10px] text-neutral-500 dark:text-neutral-400">
                            {t.timeBlock && (
                              <span className="font-mono tabular-nums">{t.timeBlock}</span>
                            )}
                            {t.timeBlock && <span aria-hidden="true">·</span>}
                            <span className="capitalize">{t.horizon}</span>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
