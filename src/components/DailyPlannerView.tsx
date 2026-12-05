import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Clock, Plus } from 'lucide-react';
import { addDays, formatDisplayDate, toDateKey } from '../lib/dateUtils';
import { Habit, PlannerTask } from '../types/workspace';

interface DailyPlannerViewProps {
  tasks: PlannerTask[];
  habits: Habit[];
  onToggleTask: (task: PlannerTask) => Promise<void>;
  onEditTask: (task: PlannerTask) => void;
  onQuickAddTask: (defaults: Partial<PlannerTask>) => Promise<void>;
  onOpenNewTaskModal: (defaults: Partial<PlannerTask>) => void;
  onToggleHabitDate: (habitId: string, dateKey: string) => Promise<void>;
}

const TIME_SLOTS = [
  '07:00',
  '08:00',
  '09:00',
  '10:00',
  '11:00',
  '12:00',
  '13:00',
  '14:00',
  '15:00',
  '16:00',
  '17:00',
  '18:00',
  '19:00',
  '20:00',
];

export function DailyPlannerView({
  tasks,
  habits,
  onToggleTask,
  onEditTask,
  onQuickAddTask,
  onOpenNewTaskModal,
  onToggleHabitDate,
}: DailyPlannerViewProps) {
  const todayKey = toDateKey(new Date());
  const [selectedDate, setSelectedDate] = useState(todayKey);
  const [quickTitle, setQuickTitle] = useState('');
  const [quickTime, setQuickTime] = useState('09:00');
  const [quickQuadrant, setQuickQuadrant] = useState<'do_first' | 'schedule'>('do_first');

  const dayTasks = useMemo(() => {
    return tasks
      .filter((t) => t.dueDate === selectedDate || (t.horizon === 'daily' && !t.dueDate))
      .sort((a, b) => {
        if (a.status === 'done' && b.status !== 'done') return 1;
        if (a.status !== 'done' && b.status === 'done') return -1;
        if (a.timeBlock && b.timeBlock) return a.timeBlock.localeCompare(b.timeBlock);
        if (a.timeBlock) return -1;
        if (b.timeBlock) return 1;
        return 0;
      });
  }, [tasks, selectedDate]);

  const completedCount = dayTasks.filter((t) => t.status === 'done').length;
  const activeHabits = habits.filter((h) => !h.archived);
  const habitsCompletedToday = activeHabits.filter((h) =>
    h.completedDates.includes(selectedDate),
  ).length;

  const handleQuickSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    await onQuickAddTask({
      title: quickTitle.trim(),
      horizon: 'daily',
      dueDate: selectedDate,
      timeBlock: quickTime,
      quadrant: quickQuadrant,
      priority: quickQuadrant === 'do_first' ? 'high' : 'medium',
      status: 'todo',
    });
    setQuickTitle('');
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      {/* Header & Date Controls */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span>Daily Activity</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {completedCount}/{dayTasks.length} tasks done
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {habitsCompletedToday}/{activeHabits.length} habits checked
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            {formatDisplayDate(selectedDate)}
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#1B1B19]">
            <button
              type="button"
              onClick={() => setSelectedDate((d) => addDays(d, -1))}
              className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-l-lg transition-colors cursor-pointer"
              aria-label="Previous day"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate(todayKey)}
              className="px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-800 border-x border-neutral-200 dark:border-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => setSelectedDate((d) => addDays(d, 1))}
              className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-r-lg transition-colors cursor-pointer"
              aria-label="Next day"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            className="px-3 py-1.5 text-xs font-mono bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-800 dark:text-neutral-200"
          />
        </div>
      </div>

      {/* Quick Capture Bar */}
      <form
        onSubmit={handleQuickSubmit}
        className="flex flex-wrap items-center gap-3 p-3 bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded-xl"
      >
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder="Capture a task or time-block for this day..."
          className="flex-1 min-w-[220px] px-3 py-2 text-sm bg-transparent text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
        />
        <div className="flex items-center gap-2">
          <input
            type="time"
            value={quickTime}
            onChange={(e) => setQuickTime(e.target.value)}
            className="px-2.5 py-1.5 text-xs font-mono bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-200"
          />
          <select
            value={quickQuadrant}
            onChange={(e) => setQuickQuadrant(e.target.value as 'do_first' | 'schedule')}
            className="px-2.5 py-1.5 text-xs bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-200"
          >
            <option value="do_first">Do First</option>
            <option value="schedule">Schedule</option>
          </select>
          <button
            type="submit"
            disabled={!quickTitle.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Activity
          </button>
        </div>
      </form>

      {/* Main 2-column Workspace: Priority List + Habits on Left, Hourly Schedule on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-8">
          {/* Daily Tasks */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Daily Task Queue
              </h2>
              <button
                type="button"
                onClick={() =>
                  onOpenNewTaskModal({
                    horizon: 'daily',
                    dueDate: selectedDate,
                    quadrant: 'do_first',
                  })
                }
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                + Detailed Task
              </button>
            </div>

            {dayTasks.length === 0 ? (
              <div className="border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl p-8 text-center space-y-2">
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  No tasks scheduled for {formatDisplayDate(selectedDate)}.
                </p>
                <button
                  type="button"
                  onClick={() =>
                    onOpenNewTaskModal({
                      horizon: 'daily',
                      dueDate: selectedDate,
                    })
                  }
                  className="px-4 py-2 text-xs font-medium bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
                >
                  Schedule First Task
                </button>
              </div>
            ) : (
              <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] divide-y divide-neutral-200 dark:divide-neutral-800">
                {dayTasks.map((task) => {
                  const done = task.status === 'done';
                  return (
                    <div
                      key={task.id}
                      className="flex items-start gap-3 px-4 py-3 hover:bg-neutral-50/80 dark:hover:bg-neutral-800/30 transition-colors"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task)}
                        className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                          done
                            ? 'bg-indigo-600 border-indigo-600 text-white'
                            : 'border-neutral-300 dark:border-neutral-600 hover:border-indigo-500'
                        }`}
                        aria-label={`Mark ${task.title} as ${done ? 'incomplete' : 'complete'}`}
                      >
                        {done && <Check className="w-3.5 h-3.5" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className="flex-1 text-left min-w-0 cursor-pointer"
                      >
                        <div
                          className={`text-sm font-medium ${
                            done
                              ? 'line-through text-neutral-400 dark:text-neutral-500'
                              : 'text-neutral-900 dark:text-neutral-100'
                          }`}
                        >
                          {task.title}
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                          {task.timeBlock && (
                            <>
                              <span className="font-mono tabular-nums">{task.timeBlock}</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span
                            className={
                              task.priority === 'high'
                                ? 'text-amber-700 dark:text-amber-400 font-medium'
                                : ''
                            }
                          >
                            {task.priority === 'high'
                              ? 'High Priority'
                              : task.priority === 'medium'
                                ? 'Medium Priority'
                                : 'Low Priority'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {task.quadrant === 'do_first'
                              ? 'Do First'
                              : task.quadrant === 'schedule'
                                ? 'Schedule'
                                : task.quadrant === 'delegate'
                                  ? 'Delegate'
                                  : 'Later'}
                          </span>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Daily Habit Check-In */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Daily Habits Check-In
              </h2>
              <span className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                {habitsCompletedToday} of {activeHabits.length} completed
              </span>
            </div>

            <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] divide-y divide-neutral-200 dark:divide-neutral-800">
              {activeHabits.map((habit) => {
                const checked = habit.completedDates.includes(selectedDate);
                return (
                  <button
                    key={habit.id}
                    type="button"
                    onClick={() => onToggleHabitDate(habit.id, selectedDate)}
                    className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-neutral-50/80 dark:hover:bg-neutral-800/30 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                          checked
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'border-neutral-300 dark:border-neutral-600'
                        }`}
                      >
                        {checked && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={`text-sm truncate ${
                          checked
                            ? 'text-neutral-500 dark:text-neutral-400 line-through'
                            : 'text-neutral-900 dark:text-neutral-100 font-medium'
                        }`}
                      >
                        {habit.name}
                      </span>
                    </div>
                    <span className="text-xs text-neutral-500 dark:text-neutral-400 whitespace-nowrap shrink-0">
                      {habit.category}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Right Column: Time-Blocked Day Schedule */}
        <section className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100 flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-neutral-500" />
              Time-Block Schedule
            </h2>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              Click a slot to schedule
            </span>
          </div>

          <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] divide-y divide-neutral-200 dark:divide-neutral-800">
            {TIME_SLOTS.map((slot) => {
              const hourPrefix = slot.slice(0, 2);
              const slotTasks = dayTasks.filter(
                (t) => t.timeBlock && t.timeBlock.startsWith(hourPrefix),
              );
              return (
                <div key={slot} className="flex items-stretch min-h-[44px]">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenNewTaskModal({
                        horizon: 'daily',
                        dueDate: selectedDate,
                        timeBlock: slot,
                      })
                    }
                    className="w-16 px-3 py-2.5 text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400 border-r border-neutral-200 dark:border-neutral-800 hover:bg-neutral-50 dark:hover:bg-neutral-800/40 text-left shrink-0 cursor-pointer"
                    title={`Add task at ${slot}`}
                  >
                    {slot}
                  </button>
                  <div className="flex-1 px-3 py-1.5 flex flex-col justify-center gap-1">
                    {slotTasks.length === 0 ? (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenNewTaskModal({
                            horizon: 'daily',
                            dueDate: selectedDate,
                            timeBlock: slot,
                          })
                        }
                        className="text-left text-xs text-transparent hover:text-neutral-400 dark:hover:text-neutral-500 py-1 transition-colors cursor-pointer"
                      >
                        + Schedule block
                      </button>
                    ) : (
                      slotTasks.map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => onEditTask(t)}
                          className={`text-left px-2.5 py-1 rounded-md text-xs font-medium border transition-colors cursor-pointer ${
                            t.status === 'done'
                              ? 'bg-neutral-100 dark:bg-neutral-800/50 border-neutral-200 dark:border-neutral-700 text-neutral-400 line-through'
                              : 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-200 dark:border-indigo-900 text-indigo-900 dark:text-indigo-200'
                          }`}
                        >
                          <span className="font-mono tabular-nums mr-1.5 text-[11px] opacity-75">
                            {t.timeBlock}
                          </span>
                          {t.title}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
