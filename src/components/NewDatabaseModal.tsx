import React, { useState } from 'react';
import { Plus, Trash2, X } from 'lucide-react';
import { createSafeId } from '../lib/seedData';
import { ColumnType, CustomDatabase, DatabaseColumn, DatabaseViewMode } from '../types/workspace';

interface NewDatabaseModalProps {
  open: boolean;
  onClose: () => void;
  onCreate: (
    name: string,
    description: string,
    columns: DatabaseColumn[],
    defaultView: DatabaseViewMode,
  ) => Promise<void>;
}

const TEMPLATES: {
  label: string;
  name: string;
  description: string;
  defaultView: DatabaseViewMode;
  columns: Omit<DatabaseColumn, 'id'>[];
}[] = [
  {
    label: 'Blank Custom Database',
    name: 'Untitled Database',
    description: 'Custom structured table, board, and calendar.',
    defaultView: 'table',
    columns: [
      { name: 'Status', type: 'select', options: ['To Do', 'In Progress', 'Done'] },
      { name: 'Due Date', type: 'date' },
      { name: 'Notes', type: 'text' },
    ],
  },
  {
    label: 'CRM & Contacts',
    name: 'Network & CRM',
    description: 'Track relationships, follow-up dates, and priority outreach.',
    defaultView: 'table',
    columns: [
      { name: 'Stage', type: 'select', options: ['New', 'Active', 'Follow Up', 'Archived'] },
      { name: 'Organization', type: 'text' },
      { name: 'Next Follow-up', type: 'date' },
      { name: 'Priority', type: 'rating' },
      { name: 'Connected', type: 'checkbox' },
    ],
  },
  {
    label: 'Expense & Budget Ledger',
    name: 'Monthly Budget Ledger',
    description: 'Categorize expenses, amounts, and recurring subscriptions.',
    defaultView: 'table',
    columns: [
      { name: 'Category', type: 'select', options: ['Software', 'Living', 'Travel', 'Health'] },
      { name: 'Amount', type: 'number' },
      { name: 'Date', type: 'date' },
      { name: 'Reconciled', type: 'checkbox' },
    ],
  },
  {
    label: 'Content Calendar',
    name: 'Content & Publishing Calendar',
    description: 'Plan drafts across ideation, review, and publish dates.',
    defaultView: 'board',
    columns: [
      { name: 'Stage', type: 'select', options: ['Idea', 'Drafting', 'Review', 'Published'] },
      { name: 'Channel', type: 'select', options: ['Blog', 'Newsletter', 'Video'] },
      { name: 'Publish Date', type: 'date' },
      { name: 'URL', type: 'url' },
    ],
  },
];

export function NewDatabaseModal({ open, onClose, onCreate }: NewDatabaseModalProps) {
  const [name, setName] = useState('Untitled Database');
  const [description, setDescription] = useState('');
  const [defaultView, setDefaultView] = useState<DatabaseViewMode>('table');
  const [columns, setColumns] = useState<DatabaseColumn[]>([
    { id: createSafeId('col'), name: 'Status', type: 'select', options: ['To Do', 'In Progress', 'Done'] },
    { id: createSafeId('col'), name: 'Date', type: 'date' },
    { id: createSafeId('col'), name: 'Done', type: 'checkbox' },
  ]);
  const [creating, setCreating] = useState(false);

  if (!open) return null;

  const applyTemplate = (tpl: (typeof TEMPLATES)[number]) => {
    setName(tpl.name);
    setDescription(tpl.description);
    setDefaultView(tpl.defaultView);
    setColumns(
      tpl.columns.map((c) => ({
        ...c,
        id: createSafeId('col'),
      })),
    );
  };

  const addColumn = () => {
    if (columns.length >= 15) return;
    setColumns((prev) => [
      ...prev,
      { id: createSafeId('col'), name: `Property ${prev.length + 1}`, type: 'text' },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || columns.length === 0) return;
    setCreating(true);
    try {
      await onCreate(name.trim(), description.trim(), columns, defaultView);
      onClose();
    } finally {
      setCreating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
          <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
            Create Custom Database
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-5">
          <div className="space-y-2">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Start from a template
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TEMPLATES.map((tpl) => (
                <button
                  key={tpl.label}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="px-3 py-2 text-left text-xs font-medium border border-neutral-200 dark:border-neutral-800 rounded-lg hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-indigo-950/30 text-neutral-700 dark:text-neutral-300 transition-colors cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                Database Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">
                Default View
              </label>
              <select
                value={defaultView}
                onChange={(e) => setDefaultView(e.target.value as DatabaseViewMode)}
                className="w-full px-3 py-2 text-sm bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100"
              >
                <option value="table">Table</option>
                <option value="board">Kanban Board</option>
                <option value="calendar">Calendar</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">
              Description
            </label>
            <input
              type="text"
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What does this database organize?"
              className="w-full px-3 py-2 text-sm bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                Properties / Columns
              </span>
              <button
                type="button"
                onClick={addColumn}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add Column
              </button>
            </div>

            <div className="space-y-2">
              {columns.map((col, idx) => (
                <div
                  key={col.id}
                  className="flex flex-wrap items-center gap-2 p-2.5 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-[#FBFBFA] dark:bg-[#141413]"
                >
                  <input
                    type="text"
                    required
                    value={col.name}
                    onChange={(e) =>
                      setColumns((prev) =>
                        prev.map((c, i) => (i === idx ? { ...c, name: e.target.value } : c)),
                      )
                    }
                    placeholder="Column name"
                    className="flex-1 min-w-[130px] px-2.5 py-1.5 text-xs bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded text-neutral-900 dark:text-neutral-100"
                  />
                  <select
                    value={col.type}
                    onChange={(e) => {
                      const nextType = e.target.value as ColumnType;
                      setColumns((prev) =>
                        prev.map((c, i) =>
                          i === idx
                            ? {
                                ...c,
                                type: nextType,
                                options:
                                  nextType === 'select'
                                    ? c.options && c.options.length > 0
                                      ? c.options
                                      : ['Option A', 'Option B', 'Option C']
                                    : undefined,
                              }
                            : c,
                        ),
                      );
                    }}
                    className="px-2.5 py-1.5 text-xs bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded text-neutral-700 dark:text-neutral-300"
                  >
                    <option value="text">Text</option>
                    <option value="number">Number</option>
                    <option value="select">Select</option>
                    <option value="date">Date</option>
                    <option value="checkbox">Checkbox</option>
                    <option value="rating">Rating (1–5)</option>
                    <option value="url">URL</option>
                  </select>
                  {col.type === 'select' && (
                    <input
                      type="text"
                      value={(col.options || []).join(', ')}
                      onChange={(e) =>
                        setColumns((prev) =>
                          prev.map((c, i) =>
                            i === idx
                              ? {
                                  ...c,
                                  options: e.target.value
                                    .split(',')
                                    .map((s) => s.trim())
                                    .filter(Boolean),
                                }
                              : c,
                          ),
                        )
                      }
                      placeholder="Options (comma-separated)"
                      className="flex-1 min-w-[160px] px-2.5 py-1.5 text-xs bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded text-neutral-700 dark:text-neutral-300"
                    />
                  )}
                  {columns.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setColumns((prev) => prev.filter((_, i) => i !== idx))}
                      className="p-1.5 text-neutral-400 hover:text-red-600 cursor-pointer"
                      aria-label="Remove column"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating || !name.trim()}
              className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 cursor-pointer"
            >
              {creating ? 'Creating...' : 'Create Database'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
