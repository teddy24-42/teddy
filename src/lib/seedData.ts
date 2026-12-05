import {
  CustomDatabase,
  DatabaseRow,
  Habit,
  PlannerTask,
  UserSettings,
  WorkspacePage,
} from '../types/workspace';
import { addDays, toDateKey, toMonthKey } from './dateUtils';

export function createSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

export interface InitialSeedBundle {
  settings: UserSettings;
  tasks: PlannerTask[];
  habits: Habit[];
  databases: CustomDatabase[];
  rowsByDb: Record<string, DatabaseRow[]>;
  pages: WorkspacePage[];
}

export function buildInitialSeedBundle(ownerId = 'local'): InitialSeedBundle {
  const now = new Date();
  const today = toDateKey(now);
  const tomorrow = addDays(today, 1);
  const plus2 = addDays(today, 2);
  const plus4 = addDays(today, 4);
  const minus1 = addDays(today, -1);
  const minus2 = addDays(today, -2);
  const minus3 = addDays(today, -3);
  const minus4 = addDays(today, -4);
  const minus5 = addDays(today, -5);
  const currentMonth = toMonthKey(now);
  const currentYear = now.getFullYear();

  const tasks: PlannerTask[] = [
    {
      id: 'task_daily_1',
      ownerId,
      title: 'Finalize Q4 architecture review and milestone sign-off',
      notes: 'Prepare summary of latency improvements and share updated deployment schedule.',
      status: 'in_progress',
      priority: 'high',
      quadrant: 'do_first',
      horizon: 'daily',
      dueDate: today,
      timeBlock: '09:00',
      monthKey: currentMonth,
      quarter: 'Q4',
      year: currentYear,
      progress: 60,
    },
    {
      id: 'task_daily_2',
      ownerId,
      title: 'Deep work block: draft annual retrospective outline',
      notes: 'Review key metrics from Q1–Q4 and extract lessons learned.',
      status: 'todo',
      priority: 'high',
      quadrant: 'do_first',
      horizon: 'daily',
      dueDate: today,
      timeBlock: '11:00',
      monthKey: currentMonth,
      quarter: 'Q4',
      year: currentYear,
      progress: 0,
    },
    {
      id: 'task_daily_3',
      ownerId,
      title: 'Clear inbox & delegate routine vendor renewals',
      notes: 'Assign software license renewals to operations checklist.',
      status: 'done',
      priority: 'medium',
      quadrant: 'delegate',
      horizon: 'daily',
      dueDate: today,
      timeBlock: '14:00',
      monthKey: currentMonth,
      quarter: 'Q4',
      year: currentYear,
      progress: 100,
    },
    {
      id: 'task_daily_4',
      ownerId,
      title: 'Evening 45-minute strength & mobility session',
      notes: 'Focus on compound movements and core stability.',
      status: 'todo',
      priority: 'medium',
      quadrant: 'schedule',
      horizon: 'daily',
      dueDate: today,
      timeBlock: '17:30',
      monthKey: currentMonth,
      quarter: 'Q4',
      year: currentYear,
      progress: 0,
    },
    {
      id: 'task_weekly_1',
      ownerId,
      title: 'Complete weekly sprint deliverables & ship UI polish',
      notes: 'Close all Priority 1 cards before Friday afternoon wrap-up.',
      status: 'in_progress',
      priority: 'high',
      quadrant: 'do_first',
      horizon: 'weekly',
      dueDate: plus2,
      timeBlock: '',
      monthKey: currentMonth,
      quarter: 'Q4',
      year: currentYear,
      progress: 55,
    },
    {
      id: 'task_weekly_2',
      ownerId,
      title: 'Conduct weekly habit & energy audit',
      notes: 'Adjust next week target commitments based on completion rate.',
      status: 'todo',
      priority: 'medium',
      quadrant: 'schedule',
      horizon: 'weekly',
      dueDate: plus4,
      timeBlock: '',
      monthKey: currentMonth,
      quarter: 'Q4',
      year: currentYear,
      progress: 0,
    },
    {
      id: 'task_monthly_1',
      ownerId,
      title: 'Publish 3 long-form technical essays this month',
      notes: 'Draft, peer-edit, and schedule weekly Tuesday releases.',
      status: 'in_progress',
      priority: 'high',
      quadrant: 'schedule',
      horizon: 'monthly',
      dueDate: plus4,
      timeBlock: '',
      monthKey: currentMonth,
      quarter: 'Q4',
      year: currentYear,
      progress: 67,
    },
    {
      id: 'task_monthly_2',
      ownerId,
      title: 'Complete year-end financial & budget audit',
      notes: 'Reconcile recurring subscriptions and set Q1 savings allocation.',
      status: 'todo',
      priority: 'high',
      quadrant: 'do_first',
      horizon: 'monthly',
      dueDate: plus2,
      timeBlock: '',
      monthKey: currentMonth,
      quarter: 'Q4',
      year: currentYear,
      progress: 25,
    },
    {
      id: 'task_monthly_3',
      ownerId,
      title: 'Organize digital archive & cloud backups',
      notes: 'Archive completed project folders and verify backup integrity.',
      status: 'todo',
      priority: 'low',
      quadrant: 'eliminate',
      horizon: 'monthly',
      dueDate: tomorrow,
      timeBlock: '',
      monthKey: currentMonth,
      quarter: 'Q4',
      year: currentYear,
      progress: 10,
    },
    {
      id: 'task_yearly_1',
      ownerId,
      title: 'Ship personal knowledge operating system v1',
      notes: 'Unify daily notes, project pipelines, and quarterly retrospectives.',
      status: 'done',
      priority: 'high',
      quadrant: 'do_first',
      horizon: 'yearly',
      dueDate: `${currentYear}-03-31`,
      timeBlock: '',
      monthKey: `${currentYear}-03`,
      quarter: 'Q1',
      year: currentYear,
      progress: 100,
    },
    {
      id: 'task_yearly_2',
      ownerId,
      title: 'Run a half-marathon under 1h 45m',
      notes: '16-week structured mileage progression and recovery tracking.',
      status: 'done',
      priority: 'medium',
      quadrant: 'schedule',
      horizon: 'yearly',
      dueDate: `${currentYear}-06-15`,
      timeBlock: '',
      monthKey: `${currentYear}-06`,
      quarter: 'Q2',
      year: currentYear,
      progress: 100,
    },
    {
      id: 'task_yearly_3',
      ownerId,
      title: 'Read 24 foundational books across design & systems',
      notes: 'Two books per month with synthesized chapter notes in library.',
      status: 'in_progress',
      priority: 'medium',
      quadrant: 'schedule',
      horizon: 'yearly',
      dueDate: `${currentYear}-09-30`,
      timeBlock: '',
      monthKey: `${currentYear}-09`,
      quarter: 'Q3',
      year: currentYear,
      progress: 88,
    },
    {
      id: 'task_yearly_4',
      ownerId,
      title: 'Launch 2027 Strategic Planning Retreat & Annual Review',
      notes: 'Synthesize yearly metrics, close loose loops, and define Q1 focus.',
      status: 'in_progress',
      priority: 'high',
      quadrant: 'do_first',
      horizon: 'yearly',
      dueDate: `${currentYear}-12-28`,
      timeBlock: '',
      monthKey: `${currentYear}-12`,
      quarter: 'Q4',
      year: currentYear,
      progress: 45,
    },
  ];

  const habits: Habit[] = [
    {
      id: 'habit_deep_work',
      ownerId,
      name: '90m Uninterrupted Deep Work',
      category: 'Focus',
      targetPerWeek: 5,
      completedDates: [minus5, minus4, minus2, minus1, today],
      archived: false,
    },
    {
      id: 'habit_walk',
      ownerId,
      name: 'Morning Sunlight & Walk (25m)',
      category: 'Health',
      targetPerWeek: 7,
      completedDates: [minus5, minus4, minus3, minus2, minus1, today],
      archived: false,
    },
    {
      id: 'habit_reading',
      ownerId,
      name: 'Read 20 Pages Before Sleep',
      category: 'Learning',
      targetPerWeek: 6,
      completedDates: [minus4, minus3, minus1],
      archived: false,
    },
    {
      id: 'habit_hydration',
      ownerId,
      name: '2.5L Water & Electrolytes',
      category: 'Health',
      targetPerWeek: 7,
      completedDates: [minus5, minus3, minus2, minus1, today],
      archived: false,
    },
    {
      id: 'habit_shutdown',
      ownerId,
      name: 'Evening Plan & Desk Shutdown',
      category: 'Systems',
      targetPerWeek: 5,
      completedDates: [minus4, minus2, minus1],
      archived: false,
    },
  ];

  const projectDbId = 'db_project_pipeline';
  const libraryDbId = 'db_reading_library';

  const databases: CustomDatabase[] = [
    {
      id: projectDbId,
      ownerId,
      name: 'Project Pipeline',
      description: 'Track active initiatives across Table, Kanban Board, and Calendar views.',
      defaultView: 'table',
      columns: [
        { id: 'col_status', name: 'Status', type: 'select', options: ['Backlog', 'In Progress', 'Review', 'Shipped'] },
        { id: 'col_area', name: 'Area', type: 'select', options: ['Product', 'Writing', 'Personal', 'Operations'] },
        { id: 'col_due', name: 'Target Date', type: 'date' },
        { id: 'col_hours', name: 'Est. Hours', type: 'number' },
        { id: 'col_impact', name: 'Impact Rating', type: 'rating' },
        { id: 'col_ready', name: 'Milestone Ready', type: 'checkbox' },
      ],
    },
    {
      id: libraryDbId,
      ownerId,
      name: 'Reading & Research Log',
      description: 'Structured catalog of books, papers, and distilled notes.',
      defaultView: 'board',
      columns: [
        { id: 'col_stage', name: 'Stage', type: 'select', options: ['Queued', 'Reading', 'Finished'] },
        { id: 'col_format', name: 'Format', type: 'select', options: ['Book', 'Paper', 'Essay'] },
        { id: 'col_rating', name: 'Rating', type: 'rating' },
        { id: 'col_date', name: 'Finished On', type: 'date' },
        { id: 'col_url', name: 'Reference URL', type: 'url' },
      ],
    },
  ];

  const rowsByDb: Record<string, DatabaseRow[]> = {
    [projectDbId]: [
      {
        id: 'row_proj_1',
        ownerId,
        databaseId: projectDbId,
        title: 'Design System Token Consolidation',
        cells: {
          col_status: 'In Progress',
          col_area: 'Product',
          col_due: today,
          col_hours: 12,
          col_impact: 5,
          col_ready: false,
        },
        notes: 'Audit spacing scales, contrast pairs, and typographic variables across core views.',
      },
      {
        id: 'row_proj_2',
        ownerId,
        databaseId: projectDbId,
        title: 'Annual Systems Essay Series',
        cells: {
          col_status: 'Review',
          col_area: 'Writing',
          col_due: plus2,
          col_hours: 8,
          col_impact: 4,
          col_ready: true,
        },
        notes: 'Drafted three-part series on durable planning rituals and personal databases.',
      },
      {
        id: 'row_proj_3',
        ownerId,
        databaseId: projectDbId,
        title: 'Q1 Budget & Tax Prep Automation',
        cells: {
          col_status: 'Backlog',
          col_area: 'Operations',
          col_due: plus4,
          col_hours: 5,
          col_impact: 4,
          col_ready: false,
        },
        notes: 'Export statements and categorize recurring workspace expenses.',
      },
      {
        id: 'row_proj_4',
        ownerId,
        databaseId: projectDbId,
        title: 'Home Studio Acoustic Treatment',
        cells: {
          col_status: 'Shipped',
          col_area: 'Personal',
          col_due: minus2,
          col_hours: 6,
          col_impact: 3,
          col_ready: true,
        },
        notes: 'Mounted felt wall panels and calibrated desk microphone placement.',
      },
    ],
    [libraryDbId]: [
      {
        id: 'row_lib_1',
        ownerId,
        databaseId: libraryDbId,
        title: 'Thinking in Systems — Donella Meadows',
        cells: {
          col_stage: 'Finished',
          col_format: 'Book',
          col_rating: 5,
          col_date: minus4,
          col_url: 'https://chelseagreen.com',
        },
        notes: 'Key insight: leverage points in feedback loops govern long-term behavior far more than single events.',
      },
      {
        id: 'row_lib_2',
        ownerId,
        databaseId: libraryDbId,
        title: 'The Timeless Way of Building — Christopher Alexander',
        cells: {
          col_stage: 'Reading',
          col_format: 'Book',
          col_rating: 5,
          col_date: today,
          col_url: '',
        },
        notes: 'Studying pattern languages and how modular components adapt to lived habits.',
      },
      {
        id: 'row_lib_3',
        ownerId,
        databaseId: libraryDbId,
        title: 'Tools for Thought — Howard Rheingold',
        cells: {
          col_stage: 'Queued',
          col_format: 'Book',
          col_rating: 4,
          col_date: plus4,
          col_url: '',
        },
        notes: 'Next up for January research sprint.',
      },
    ],
  };

  const pages: WorkspacePage[] = [
    {
      id: 'page_annual_compass',
      ownerId,
      title: `${currentYear} Annual Compass`,
      horizonTag: 'yearly',
      dateRef: `${currentYear}`,
      blocks: [
        {
          id: 'blk_1',
          type: 'callout',
          content: 'North Star: Build calm, compounding systems where daily execution connects effortlessly to quarterly outcomes.',
        },
        {
          id: 'blk_2',
          type: 'heading',
          content: 'Core Principles for the Year',
        },
        {
          id: 'blk_3',
          type: 'bullet',
          content: 'Protect 90 minutes of maker time every morning before opening messages.',
        },
        {
          id: 'blk_4',
          type: 'bullet',
          content: 'Keep weekly commitments to at most 3 high-leverage milestones.',
        },
        {
          id: 'blk_5',
          type: 'divider',
          content: '',
        },
        {
          id: 'blk_6',
          type: 'heading',
          content: 'Year-End Review Checklist',
        },
        {
          id: 'blk_7',
          type: 'todo',
          content: 'Audit all active habits and archive low-value routines',
          checked: true,
        },
        {
          id: 'blk_8',
          type: 'todo',
          content: 'Synthesize top 5 lessons from completed projects',
          checked: false,
        },
      ],
    },
    {
      id: 'page_weekly_reset',
      ownerId,
      title: 'Weekly & Daily Reset Ritual',
      horizonTag: 'daily',
      dateRef: today,
      blocks: [
        {
          id: 'blk_w1',
          type: 'quote',
          content: 'Plans are nothing; planning is everything. Review the horizon, then execute the next block.',
        },
        {
          id: 'blk_w2',
          type: 'heading',
          content: 'Morning Triage',
        },
        {
          id: 'blk_w3',
          type: 'todo',
          content: 'Confirm top 3 tasks in Eisenhower Matrix (Do First quadrant)',
          checked: true,
        },
        {
          id: 'blk_w4',
          type: 'todo',
          content: 'Assign time blocks to deep-work tasks',
          checked: false,
        },
        {
          id: 'blk_w5',
          type: 'text',
          content: 'Use the "/" block switcher or + Add Block below to extend this document with notes, checklists, or callouts.',
        },
      ],
    },
  ];

  return {
    settings: {
      ownerId,
      displayName: 'Personal Workspace',
      yearTheme: 'Calm, Compounding Execution',
    },
    tasks,
    habits,
    databases,
    rowsByDb,
    pages,
  };
}
