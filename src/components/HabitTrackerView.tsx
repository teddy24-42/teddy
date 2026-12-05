import React, { useMemo, useState } from 'react';
import { Check, ChevronLeft, ChevronRight, Flame, Plus, Trash2 } from 'lucide-react';
import {
  addDays,
  computeHabitStreak,
  getWeekDates,
  MONTH_NAMES,
  parseDateKey,
  toDateKey,
} from '../lib/dateUtils';
import { Habit } from '../types/workspace';

interface HabitTrackerViewProps {
  habits: Habit[];
  onToggleHabitDate: (habitId: string, dateKey: string) => Promise<void>;
  onAddHabit: (name: string, category: string, targetPerWeek: number) => Promise<void>;
  onDeleteHabit: (habitId: string) => Promise<void>;
}

export function HabitTrackerView({
  habits,
  onToggleHabitDate,
  onAddHabit,
  onDeleteHabit,
}: HabitTrackerViewProps) {
  const todayKey = toDateKey(new Date());
  const [rangeMode, setRangeMode] = useState<'week' | 'month'>('week');
  const [weekAnchor, setWeekAnchor] = useState(todayKey);
  const [monthCursor, setMonthCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), monthIndex: d.getMonth() };
  });

  const [newName, setNewName] = useState('');
  const [newCategory, setNewCategory] = useState('Focus');
  const [newTarget, setNewTarget] = useState(5);

  const activeHabits = habits.filter((h) => !h.archived);

  const weekDates = useMemo(() => getWeekDates(weekAnchor), [weekAnchor]);

  const monthDates = useMemo(() => {
    const daysInMonth = new Date(
      monthCursor.year,
      monthCursor.monthIndex + 1,
      0,
    ).getDate();
    const mStr = String(monthCursor.monthIndex + 1).padStart(2, '0');
    return Array.from({ length: daysInMonth }, (_, i) => {
      const dStr = String(i + 1).padStart(2, '0');
      return `${monthCursor.year}-${mStr}-${dStr}`;
    });
  }, [monthCursor]);

  const visibleDates = rangeMode === 'week' ? weekDates : monthDates;

  const totalPossible = activeHabits.length * visibleDates.length;
  const totalChecked = activeHabits.reduce((sum, h) => {
    const set = new Set(h.completedDates);
    return sum + visibleDates.filter((d) => set.has(d)).length;
  }, 0);
  const overallRate = totalPossible > 0 ? Math.round((totalChecked / totalPossible) * 100) : 0;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    await onAddHabit(newName.trim(), newCategory, newTarget);
    setNewName('');
  };

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span>Habit Tracker</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{activeHabits.length} active habits</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{overallRate}% period completion</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Consistency &amp; Streak Matrix
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-1 bg-neutral-100 dark:bg-neutral-800/80 rounded-lg">
            <button
              type="button"
              onClick={() => setRangeMode('week')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                rangeMode === 'week'
                  ? 'bg-white dark:bg-[#1B1B19] text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              7-Day Week
            </button>
            <button
              type="button"
              onClick={() => setRangeMode('month')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                rangeMode === 'month'
                  ? 'bg-white dark:bg-[#1B1B19] text-neutral-900 dark:text-neutral-100 shadow-xs'
                  : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
              }`}
            >
              Monthly Matrix
            </button>
          </div>

          {rangeMode === 'week' ? (
            <div className="flex items-center border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#1B1B19]">
              <button
                type="button"
                onClick={() => setWeekAnchor((d) => addDays(d, -7))}
                className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-l-lg cursor-pointer"
                aria-label="Previous week"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setWeekAnchor(todayKey)}
                className="px-3 py-1.5 text-xs font-mono tabular-nums text-neutral-700 dark:text-neutral-200 border-x border-neutral-200 dark:border-neutral-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {weekDates[0].slice(5)} – {weekDates[6].slice(5)}
              </button>
              <button
                type="button"
                onClick={() => setWeekAnchor((d) => addDays(d, 7))}
                className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-r-lg cursor-pointer"
                aria-label="Next week"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#1B1B19]">
              <button
                type="button"
                onClick={() =>
                  setMonthCursor((prev) => {
                    const d = new Date(prev.year, prev.monthIndex - 1, 1);
                    return { year: d.getFullYear(), monthIndex: d.getMonth() };
                  })
                }
                className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-l-lg cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 border-x border-neutral-200 dark:border-neutral-800 whitespace-nowrap shrink-0">
                {MONTH_NAMES[monthCursor.monthIndex]} {monthCursor.year}
              </span>
              <button
                type="button"
                onClick={() =>
                  setMonthCursor((prev) => {
                    const d = new Date(prev.year, prev.monthIndex + 1, 1);
                    return { year: d.getFullYear(), monthIndex: d.getMonth() };
                  })
                }
                className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-r-lg cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Add Habit Bar */}
      <form
        onSubmit={handleCreate}
        className="flex flex-wrap items-center gap-3 p-3 bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded-xl"
      >
        <input
          type="text"
          maxLength={120}
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="Add a daily or weekly habit (e.g., 30m Deep Reading)..."
          className="flex-1 min-w-[220px] px-3 py-2 text-sm bg-transparent text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none"
        />
        <div className="flex items-center gap-2">
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            className="px-2.5 py-1.5 text-xs bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-200"
          >
            <option value="Focus">Focus</option>
            <option value="Health">Health</option>
            <option value="Learning">Learning</option>
            <option value="Systems">Systems</option>
            <option value="Mindfulness">Mindfulness</option>
          </select>
          <select
            value={newTarget}
            onChange={(e) => setNewTarget(Number(e.target.value))}
            className="px-2.5 py-1.5 text-xs font-mono bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-200"
          >
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <option key={n} value={n}>
                {n}d / wk
              </option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!newName.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Habit
          </button>
        </div>
      </form>

      {/* Habit Grid Table */}
      <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] overflow-x-auto">
        {activeHabits.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              No habits tracked yet. Add your first habit above to start building streaks.
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-[#FBFBFA] dark:bg-[#161615] text-xs font-medium text-neutral-500 dark:text-neutral-400">
                <th className="py-3 px-4 min-w-[220px]">Habit</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Streak</th>
                <th className="py-3 px-3 text-right whitespace-nowrap">Target</th>
                {visibleDates.map((d) => {
                  const dt = parseDateKey(d);
                  const isToday = d === todayKey;
                  return (
                    <th
                      key={d}
                      className={`py-2 px-1 text-center font-mono tabular-nums ${
                        rangeMode === 'week' ? 'min-w-[56px]' : 'min-w-[30px]'
                      } ${isToday ? 'text-indigo-600 dark:text-indigo-400 font-semibold' : ''}`}
                    >
                      {rangeMode === 'week' ? (
                        <div className="flex flex-col items-center leading-tight">
                          <span className="text-[10px] font-sans">
                            {dt.toLocaleDateString('en-US', { weekday: 'short' })}
                          </span>
                          <span>{dt.getDate()}</span>
                        </div>
                      ) : (
                        <span className="text-[11px]">{dt.getDate()}</span>
                      )}
                    </th>
                  );
                })}
                <th className="py-3 px-3 w-10" aria-label="Actions" />
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {activeHabits.map((habit) => {
                const streak = computeHabitStreak(habit.completedDates, todayKey);
                const set = new Set(habit.completedDates);
                const periodHits = visibleDates.filter((d) => set.has(d)).length;
                return (
                  <tr
                    key={habit.id}
                    className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/20 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                        {habit.name}
                      </div>
                      <div className="text-xs text-neutral-500 dark:text-neutral-400">
                        {habit.category} ·{' '}
                        <span className="font-mono tabular-nums">
                          {periodHits}/{visibleDates.length}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums font-medium text-amber-700 dark:text-amber-400">
                        <Flame className="w-3.5 h-3.5" />
                        {streak}d
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400 whitespace-nowrap">
                      {habit.targetPerWeek}/wk
                    </td>
                    {visibleDates.map((d) => {
                      const done = set.has(d);
                      return (
                        <td key={d} className="py-2 px-1 text-center">
                          <button
                            type="button"
                            onClick={() => onToggleHabitDate(habit.id, d)}
                            aria-label={`${habit.name} on ${d}`}
                            className={`mx-auto flex items-center justify-center rounded transition-colors cursor-pointer ${
                              rangeMode === 'week' ? 'w-7 h-7' : 'w-6 h-6'
                            } ${
                              done
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                : 'border border-neutral-200 dark:border-neutral-700 hover:border-emerald-500 bg-transparent'
                            }`}
                          >
                            {done && <Check className="w-3.5 h-3.5" />}
                          </button>
                        </td>
                      );
                    })}
                    <td className="py-2 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteHabit(habit.id)}
                        className="p-1.5 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 rounded transition-colors cursor-pointer"
                        aria-label={`Delete ${habit.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
