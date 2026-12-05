import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  addDays,
  computeHabitStreak,
  formatDisplayDate,
  formatWeekRange,
  getIsoWeekNumber,
  getWeekDates,
  MONTH_NAMES,
  parseDateKey,
  toDateKey,
} from '../lib/dateUtils';
import { EisenhowerQuadrant, Habit, PlannerTask } from '../types/workspace';

interface AnalyticsViewProps {
  tasks: PlannerTask[];
  habits: Habit[];
}

type AnalyticsPeriod = 'daily' | 'weekly' | 'monthly';

const QUADRANT_LABELS: Record<EisenhowerQuadrant, string> = {
  do_first: 'Do First',
  schedule: 'Schedule',
  delegate: 'Delegate',
  eliminate: 'Later / Eliminate',
};

export function AnalyticsView({ tasks, habits }: AnalyticsViewProps) {
  const todayKey = toDateKey(new Date());
  const now = new Date();

  const [period, setPeriod] = useState<AnalyticsPeriod>('weekly');
  const [selectedDay, setSelectedDay] = useState(todayKey);
  const [weekAnchor, setWeekAnchor] = useState(todayKey);
  const [monthCursor, setMonthCursor] = useState({
    year: now.getFullYear(),
    monthIndex: now.getMonth(),
  });

  const activeHabits = useMemo(() => habits.filter((h) => !h.archived), [habits]);

  // --- Shared Date Windows ---
  const weekDates = useMemo(() => getWeekDates(weekAnchor), [weekAnchor]);
  const trailing7Days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(selectedDay, i - 6)),
    [selectedDay],
  );
  const monthKey = `${monthCursor.year}-${String(monthCursor.monthIndex + 1).padStart(2, '0')}`;
  const monthDates = useMemo(() => {
    const daysCount = new Date(monthCursor.year, monthCursor.monthIndex + 1, 0).getDate();
    return Array.from({ length: daysCount }, (_, i) => {
      return `${monthKey}-${String(i + 1).padStart(2, '0')}`;
    });
  }, [monthCursor, monthKey]);

  // --- Period-Scoped Tasks & Metrics ---
  const periodTasks = useMemo(() => {
    if (period === 'daily') {
      return tasks.filter(
        (t) => t.dueDate === selectedDay || (t.horizon === 'daily' && !t.dueDate),
      );
    }
    if (period === 'weekly') {
      const set = new Set(weekDates);
      return tasks.filter((t) => t.dueDate && set.has(t.dueDate));
    }
    return tasks.filter(
      (t) =>
        (t.dueDate && t.dueDate.startsWith(monthKey)) ||
        (t.horizon === 'monthly' && t.monthKey === monthKey),
    );
  }, [period, tasks, selectedDay, weekDates, monthKey]);

  const completedTasks = periodTasks.filter((t) => t.status === 'done').length;
  const taskCompletionPct =
    periodTasks.length > 0 ? Math.round((completedTasks / periodTasks.length) * 100) : 0;

  const highLeverageCount = periodTasks.filter(
    (t) => t.quadrant === 'do_first' || t.quadrant === 'schedule',
  ).length;
  const highLeveragePct =
    periodTasks.length > 0 ? Math.round((highLeverageCount / periodTasks.length) * 100) : 0;

  const periodHabitDates =
    period === 'daily' ? [selectedDay] : period === 'weekly' ? weekDates : monthDates;

  const habitStats = useMemo(() => {
    const totalPossible = activeHabits.length * periodHabitDates.length;
    const totalHits = activeHabits.reduce((sum, h) => {
      const set = new Set(h.completedDates);
      return sum + periodHabitDates.filter((d) => set.has(d)).length;
    }, 0);
    const pct = totalPossible > 0 ? Math.round((totalHits / totalPossible) * 100) : 0;
    const avgStreak =
      activeHabits.length > 0
        ? (
            activeHabits.reduce(
              (sum, h) => sum + computeHabitStreak(h.completedDates, todayKey),
              0,
            ) / activeHabits.length
          ).toFixed(1)
        : '0.0';
    return { totalPossible, totalHits, pct, avgStreak };
  }, [activeHabits, periodHabitDates, todayKey]);

  // --- Daily Chart Series (Trailing 7 days + Time Block Distribution) ---
  const dailyTrendSeries = useMemo(() => {
    return trailing7Days.map((d) => {
      const dayT = tasks.filter((t) => t.dueDate === d);
      const doneT = dayT.filter((t) => t.status === 'done').length;
      const habitHits = activeHabits.filter((h) => h.completedDates.includes(d)).length;
      const dt = parseDateKey(d);
      return {
        dateKey: d,
        label: dt.toLocaleDateString('en-US', { weekday: 'short' }),
        subLabel: String(dt.getDate()),
        tasksDone: doneT,
        tasksTotal: dayT.length,
        habitHits,
      };
    });
  }, [trailing7Days, tasks, activeHabits]);

  const dailyTimeBuckets = useMemo(() => {
    const buckets = [
      { label: 'Morning (06:00–11:59)', total: 0, done: 0 },
      { label: 'Afternoon (12:00–16:59)', total: 0, done: 0 },
      { label: 'Evening (17:00–23:59)', total: 0, done: 0 },
      { label: 'Untimed / Flexible', total: 0, done: 0 },
    ];
    periodTasks.forEach((t) => {
      let idx = 3;
      if (t.timeBlock) {
        const hr = Number(t.timeBlock.slice(0, 2));
        if (!Number.isNaN(hr)) {
          if (hr < 12) idx = 0;
          else if (hr < 17) idx = 1;
          else idx = 2;
        }
      }
      buckets[idx].total += 1;
      if (t.status === 'done') buckets[idx].done += 1;
    });
    return buckets;
  }, [periodTasks]);

  // --- Weekly Chart Series (Mon–Sun) ---
  const weeklySeries = useMemo(() => {
    return weekDates.map((d) => {
      const dayT = tasks.filter((t) => t.dueDate === d);
      const doneT = dayT.filter((t) => t.status === 'done').length;
      const habitHits = activeHabits.filter((h) => h.completedDates.includes(d)).length;
      const dt = parseDateKey(d);
      return {
        dateKey: d,
        label: dt.toLocaleDateString('en-US', { weekday: 'short' }),
        subLabel: String(dt.getDate()),
        tasksDone: doneT,
        tasksTotal: dayT.length,
        habitHits,
      };
    });
  }, [weekDates, tasks, activeHabits]);

  // --- Monthly Chart Series (Day 1..31 + Week-by-Week Buckets) ---
  const monthlyDailySeries = useMemo(() => {
    return monthDates.map((d, idx) => {
      const dayT = tasks.filter((t) => t.dueDate === d);
      const doneT = dayT.filter((t) => t.status === 'done').length;
      const habitHits = activeHabits.filter((h) => h.completedDates.includes(d)).length;
      return {
        dateKey: d,
        dayNum: idx + 1,
        tasksDone: doneT,
        tasksTotal: dayT.length,
        habitHits,
      };
    });
  }, [monthDates, tasks, activeHabits]);

  const monthlyWeekBuckets = useMemo(() => {
    const chunks: { label: string; dates: string[] }[] = [];
    for (let i = 0; i < monthDates.length; i += 7) {
      const slice = monthDates.slice(i, i + 7);
      chunks.push({
        label: `Week ${chunks.length + 1} (${slice[0].slice(8)}–${slice[slice.length - 1].slice(8)})`,
        dates: slice,
      });
    }
    return chunks.map((chunk) => {
      const set = new Set(chunk.dates);
      const cTasks = tasks.filter((t) => t.dueDate && set.has(t.dueDate));
      const cDone = cTasks.filter((t) => t.status === 'done').length;
      const hPossible = activeHabits.length * chunk.dates.length;
      const hHits = activeHabits.reduce(
        (sum, h) => sum + chunk.dates.filter((d) => h.completedDates.includes(d)).length,
        0,
      );
      return {
        label: chunk.label,
        taskDone: cDone,
        taskTotal: cTasks.length,
        taskPct: cTasks.length > 0 ? Math.round((cDone / cTasks.length) * 100) : 0,
        habitPct: hPossible > 0 ? Math.round((hHits / hPossible) * 100) : 0,
      };
    });
  }, [monthDates, tasks, activeHabits]);

  // --- Quadrant & Priority Breakdown for current period ---
  const quadrantBreakdown = useMemo(() => {
    return (['do_first', 'schedule', 'delegate', 'eliminate'] as EisenhowerQuadrant[]).map(
      (q) => {
        const items = periodTasks.filter((t) => t.quadrant === q);
        const done = items.filter((t) => t.status === 'done').length;
        return {
          quadrant: q,
          label: QUADRANT_LABELS[q],
          total: items.length,
          done,
          pct: periodTasks.length > 0 ? Math.round((items.length / periodTasks.length) * 100) : 0,
        };
      },
    );
  }, [periodTasks]);

  const active7DaySeries = period === 'daily' ? dailyTrendSeries : weeklySeries;
  const max7DayBar = Math.max(
    1,
    ...active7DaySeries.map((d) => Math.max(d.tasksTotal, d.habitHits)),
  );
  const maxMonthBar = Math.max(
    1,
    ...monthlyDailySeries.map((d) => d.tasksDone + d.habitHits),
  );

  const isoWeek = getIsoWeekNumber(weekDates[0]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      {/* Header & Timeframe Switcher */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-6">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span>Workspace Analytics</span>
            <span aria-hidden="true">·</span>
            <span className="capitalize">{period} Report</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {period === 'daily'
                ? formatDisplayDate(selectedDay)
                : period === 'weekly'
                  ? `W${isoWeek.week} (${formatWeekRange(weekDates)})`
                  : `${MONTH_NAMES[monthCursor.monthIndex]} ${monthCursor.year}`}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-neutral-900 dark:text-neutral-100">
            Productivity &amp; Habit Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Segmented Timeframe Selector */}
          <div className="flex items-center p-1 bg-neutral-100 dark:bg-neutral-800/80 rounded-lg">
            {(['daily', 'weekly', 'monthly'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPeriod(p)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  period === p
                    ? 'bg-white dark:bg-[#1B1B19] text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {p}
              </button>
            ))}
          </div>

          {/* Period Navigator */}
          {period === 'daily' ? (
            <div className="flex items-center border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#1B1B19]">
              <button
                type="button"
                onClick={() => setSelectedDay((d) => addDays(d, -1))}
                className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-l-lg cursor-pointer"
                aria-label="Previous day"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setSelectedDay(todayKey)}
                className="px-3 py-1.5 text-xs font-mono tabular-nums text-neutral-700 dark:text-neutral-200 border-x border-neutral-200 dark:border-neutral-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {selectedDay}
              </button>
              <button
                type="button"
                onClick={() => setSelectedDay((d) => addDays(d, 1))}
                className="p-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-r-lg cursor-pointer"
                aria-label="Next day"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          ) : period === 'weekly' ? (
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
                W{isoWeek.week} · {weekDates[0].slice(5)}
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
              <button
                type="button"
                onClick={() =>
                  setMonthCursor({ year: now.getFullYear(), monthIndex: now.getMonth() })
                }
                className="px-3 py-1.5 text-xs font-medium text-neutral-700 dark:text-neutral-200 border-x border-neutral-200 dark:border-neutral-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {MONTH_NAMES[monthCursor.monthIndex]} {monthCursor.year}
              </button>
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

      {/* 4-Column KPI Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] divide-y lg:divide-y-0 lg:divide-x divide-neutral-200 dark:divide-neutral-800">
        <div className="p-5 space-y-1">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Task Completion</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
            {taskCompletionPct}%
          </div>
          <div className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
            {completedTasks} of {periodTasks.length} completed
          </div>
        </div>

        <div className="p-5 space-y-1">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Habit Adherence</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
            {habitStats.pct}%
          </div>
          <div className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
            {habitStats.totalHits} of {habitStats.totalPossible} check-ins
          </div>
        </div>

        <div className="p-5 space-y-1">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">
            High-Leverage Focus
          </div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-indigo-600 dark:text-indigo-400">
            {highLeveragePct}%
          </div>
          <div className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
            {highLeverageCount} in Do First / Schedule
          </div>
        </div>

        <div className="p-5 space-y-1">
          <div className="text-xs text-neutral-500 dark:text-neutral-400">Avg Active Streak</div>
          <div className="text-2xl font-semibold font-mono tabular-nums text-neutral-900 dark:text-neutral-100">
            {habitStats.avgStreak}d
          </div>
          <div className="text-xs font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
            Across {activeHabits.length} active habits
          </div>
        </div>
      </div>

      {/* Primary Period Chart */}
      {period === 'monthly' ? (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Daily Output Across {MONTH_NAMES[monthCursor.monthIndex]}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Completed tasks and habit check-ins per calendar day
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-neutral-600 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600 inline-block" />
                Tasks Done
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                Habits Checked
              </span>
            </div>
          </div>

          <div className="pt-2 overflow-x-auto">
            <div className="min-w-[640px] h-48 flex items-end gap-1.5 border-b border-neutral-200 dark:border-neutral-800 pb-2">
              {monthlyDailySeries.map((day) => {
                const taskH = Math.round((day.tasksDone / maxMonthBar) * 140);
                const habitH = Math.round((day.habitHits / maxMonthBar) * 140);
                return (
                  <div
                    key={day.dateKey}
                    className="flex-1 flex flex-col items-center justify-end gap-1 group"
                    title={`${day.dateKey}: ${day.tasksDone} tasks done, ${day.habitHits} habits checked`}
                  >
                    <div className="w-full max-w-[14px] flex flex-col justify-end gap-0.5">
                      {day.habitHits > 0 && (
                        <div
                          className="w-full bg-emerald-600 rounded-t-xs transition-all"
                          style={{ height: `${Math.max(4, habitH)}px` }}
                        />
                      )}
                      {day.tasksDone > 0 && (
                        <div
                          className="w-full bg-indigo-600 rounded-xs transition-all"
                          style={{ height: `${Math.max(4, taskH)}px` }}
                        />
                      )}
                      {day.habitHits === 0 && day.tasksDone === 0 && (
                        <div className="w-full h-[3px] bg-neutral-200 dark:bg-neutral-800 rounded-xs" />
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="min-w-[640px] flex gap-1.5 pt-1.5">
              {monthlyDailySeries.map((day) => (
                <div
                  key={day.dateKey}
                  className={`flex-1 text-center text-[10px] font-mono tabular-nums ${
                    day.dateKey === todayKey
                      ? 'text-indigo-600 dark:text-indigo-400 font-semibold'
                      : 'text-neutral-400'
                  }`}
                >
                  {day.dayNum}
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : (
        <section className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                {period === 'daily'
                  ? 'Trailing 7-Day Daily Momentum'
                  : 'Monday – Sunday Execution Breakdown'}
              </h2>
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                Tasks scheduled vs. completed alongside daily habit check-ins
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-neutral-600 dark:text-neutral-400">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-neutral-300 dark:bg-neutral-700 inline-block" />
                Scheduled
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-indigo-600 inline-block" />
                Tasks Done
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-emerald-600 inline-block" />
                Habits Checked
              </span>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-3 pt-2 items-end h-52 border-b border-neutral-200 dark:border-neutral-800 pb-3">
            {active7DaySeries.map((d) => {
              const schedH = Math.round((d.tasksTotal / max7DayBar) * 145);
              const doneH = Math.round((d.tasksDone / max7DayBar) * 145);
              const habitH = Math.round((d.habitHits / max7DayBar) * 145);
              const isFocus = period === 'daily' ? d.dateKey === selectedDay : d.dateKey === todayKey;
              return (
                <div key={d.dateKey} className="flex flex-col items-center justify-end gap-2 h-full">
                  <div className="flex items-end gap-1.5 h-40">
                    <div className="relative w-4 bg-neutral-200 dark:bg-neutral-800 rounded-t-xs overflow-hidden flex items-end" style={{ height: `${Math.max(4, schedH)}px` }} title={`${d.tasksDone}/${d.tasksTotal} tasks done`}>
                      <div
                        className="w-full bg-indigo-600 rounded-t-xs"
                        style={{ height: `${doneH}px` }}
                      />
                    </div>
                    <div
                      className="w-4 bg-emerald-600 rounded-t-xs"
                      style={{ height: `${Math.max(4, habitH)}px` }}
                      title={`${d.habitHits} habits checked`}
                    />
                  </div>
                  <div className="text-center leading-tight">
                    <div
                      className={`text-xs font-medium ${
                        isFocus
                          ? 'text-indigo-600 dark:text-indigo-400'
                          : 'text-neutral-700 dark:text-neutral-300'
                      }`}
                    >
                      {d.label}
                    </div>
                    <div className="text-[11px] font-mono tabular-nums text-neutral-400">
                      {d.tasksDone}/{d.tasksTotal} · {d.habitHits}h
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Lower 2-Column Analytical Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Period-specific Table (Time Blocks / Habit Targets / Weekly Buckets) */}
        <section className="lg:col-span-7 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-neutral-200 dark:border-neutral-800">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              {period === 'daily'
                ? 'Time-of-Day Execution Breakdown'
                : period === 'weekly'
                  ? 'Weekly Habit Target Attainment'
                  : 'Week-by-Week Monthly Comparison'}
            </h2>
          </div>

          {period === 'daily' ? (
            <div className="divide-y divide-neutral-200 dark:divide-neutral-800">
              {dailyTimeBuckets.map((b) => {
                const pct = b.total > 0 ? Math.round((b.done / b.total) * 100) : 0;
                return (
                  <div key={b.label} className="px-5 py-3.5 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-neutral-800 dark:text-neutral-200">
                        {b.label}
                      </span>
                      <span className="font-mono tabular-nums text-neutral-500">
                        {b.done}/{b.total} done ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : period === 'weekly' ? (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-[#FBFBFA] dark:bg-[#161615] text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  <th className="py-2.5 px-5">Habit</th>
                  <th className="py-2.5 px-3 text-right">Actual / Target</th>
                  <th className="py-2.5 px-5 text-right">Attainment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
                {activeHabits.map((h) => {
                  const set = new Set(h.completedDates);
                  const hits = weekDates.filter((d) => set.has(d)).length;
                  const pct = Math.min(100, Math.round((hits / h.targetPerWeek) * 100));
                  return (
                    <tr key={h.id}>
                      <td className="py-3 px-5 font-medium text-neutral-900 dark:text-neutral-100">
                        {h.name}
                        <span className="block text-[11px] font-normal text-neutral-500">
                          {h.category}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                        {hits} / {h.targetPerWeek}
                      </td>
                      <td className="py-3 px-5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <div className="w-20 h-1.5 bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${
                                hits >= h.targetPerWeek ? 'bg-emerald-600' : 'bg-amber-500'
                              }`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="font-mono tabular-nums w-9 text-right text-neutral-700 dark:text-neutral-300">
                            {pct}%
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-[#FBFBFA] dark:bg-[#161615] text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  <th className="py-2.5 px-5">Segment</th>
                  <th className="py-2.5 px-3 text-right">Tasks Done</th>
                  <th className="py-2.5 px-5 text-right">Habit Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-xs">
                {monthlyWeekBuckets.map((wb) => (
                  <tr key={wb.label}>
                    <td className="py-3 px-5 font-medium text-neutral-900 dark:text-neutral-100">
                      {wb.label}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-neutral-700 dark:text-neutral-300">
                      {wb.taskDone}/{wb.taskTotal} ({wb.taskPct}%)
                    </td>
                    <td className="py-3 px-5 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400">
                      {wb.habitPct}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* Right: Eisenhower Quadrant Workload Distribution */}
        <section className="lg:col-span-5 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] p-5 space-y-4">
          <div className="space-y-0.5">
            <h2 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Prioritization Mix
            </h2>
            <p className="text-xs text-neutral-500 dark:text-neutral-400">
              Share of {period} tasks across Eisenhower quadrants
            </p>
          </div>

          <div className="space-y-3.5">
            {quadrantBreakdown.map((q) => (
              <div key={q.quadrant} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-neutral-800 dark:text-neutral-200">
                    {q.label}
                  </span>
                  <span className="font-mono tabular-nums text-neutral-500">
                    {q.done}/{q.total} done · {q.pct}%
                  </span>
                </div>
                <div className="h-2 w-full bg-neutral-100 dark:bg-neutral-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      q.quadrant === 'do_first'
                        ? 'bg-red-600'
                        : q.quadrant === 'schedule'
                          ? 'bg-indigo-600'
                          : q.quadrant === 'delegate'
                            ? 'bg-amber-500'
                            : 'bg-neutral-400'
                    }`}
                    style={{ width: `${q.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
