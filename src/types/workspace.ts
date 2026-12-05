export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type TaskPriority = 'high' | 'medium' | 'low';
export type EisenhowerQuadrant = 'do_first' | 'schedule' | 'delegate' | 'eliminate';
export type PlanningHorizon = 'daily' | 'weekly' | 'monthly' | 'yearly';
export type Quarter = '' | 'Q1' | 'Q2' | 'Q3' | 'Q4';

export interface PlannerTask {
  id: string;
  ownerId: string;
  title: string;
  notes: string;
  status: TaskStatus;
  priority: TaskPriority;
  quadrant: EisenhowerQuadrant;
  horizon: PlanningHorizon;
  dueDate: string; // YYYY-MM-DD or ''
  timeBlock: string; // e.g. '09:00' or ''
  monthKey: string; // YYYY-MM or ''
  quarter: Quarter;
  year: number;
  progress: number; // 0..100
  createdAt?: string;
  updatedAt?: string;
}

export interface Habit {
  id: string;
  ownerId: string;
  name: string;
  category: string;
  targetPerWeek: number;
  completedDates: string[]; // YYYY-MM-DD
  archived: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export type ColumnType = 'text' | 'number' | 'select' | 'date' | 'checkbox' | 'url' | 'rating';
export type DatabaseViewMode = 'table' | 'board' | 'calendar';

export interface DatabaseColumn {
  id: string;
  name: string;
  type: ColumnType;
  options?: string[];
}

export interface CustomDatabase {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  defaultView: DatabaseViewMode;
  columns: DatabaseColumn[];
  createdAt?: string;
  updatedAt?: string;
}

export type CellValue = string | number | boolean;

export interface DatabaseRow {
  id: string;
  ownerId: string;
  databaseId: string;
  title: string;
  cells: Record<string, CellValue>;
  notes: string;
  createdAt?: string;
  updatedAt?: string;
}

export type BlockType = 'heading' | 'text' | 'todo' | 'bullet' | 'quote' | 'callout' | 'divider';
export type PageHorizonTag = 'general' | 'daily' | 'monthly' | 'yearly';

export interface PageBlock {
  id: string;
  type: BlockType;
  content: string;
  checked?: boolean;
}

export interface WorkspacePage {
  id: string;
  ownerId: string;
  title: string;
  horizonTag: PageHorizonTag;
  dateRef: string;
  blocks: PageBlock[];
  createdAt?: string;
  updatedAt?: string;
}

export interface UserSettings {
  ownerId: string;
  displayName: string;
  yearTheme: string;
  updatedAt?: string;
}

export type ActiveSection =
  | { kind: 'daily' }
  | { kind: 'weekly' }
  | { kind: 'monthly' }
  | { kind: 'yearly' }
  | { kind: 'matrix' }
  | { kind: 'habits' }
  | { kind: 'analytics' }
  | { kind: 'database'; databaseId: string }
  | { kind: 'page'; pageId: string };
