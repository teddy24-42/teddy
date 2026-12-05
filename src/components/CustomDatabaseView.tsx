import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  PanelRightOpen,
  Plus,
  Search,
  Settings2,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { getMonthGridDays, MONTH_NAMES, toDateKey } from '../lib/dateUtils';
import { createSafeId } from '../lib/seedData';
import {
  CellValue,
  ColumnType,
  CustomDatabase,
  DatabaseColumn,
  DatabaseRow,
  DatabaseViewMode,
} from '../types/workspace';

interface CustomDatabaseViewProps {
  database: CustomDatabase;
  rows: DatabaseRow[];
  onUpdateDatabase: (
    databaseId: string,
    patch: Partial<Pick<CustomDatabase, 'name' | 'description' | 'defaultView' | 'columns'>>,
  ) => Promise<void>;
  onDeleteDatabase: (databaseId: string) => Promise<void>;
  onAddRow: (databaseId: string, title: string, cells?: DatabaseRow['cells']) => Promise<string>;
  onUpdateRow: (
    databaseId: string,
    rowId: string,
    patch: Partial<Pick<DatabaseRow, 'title' | 'cells' | 'notes'>>,
    immediate?: boolean,
  ) => Promise<void>;
  onDeleteRow: (databaseId: string, rowId: string) => Promise<void>;
}

export function CustomDatabaseView({
  database,
  rows,
  onUpdateDatabase,
  onDeleteDatabase,
  onAddRow,
  onUpdateRow,
  onDeleteRow,
}: CustomDatabaseViewProps) {
  const [viewMode, setViewMode] = useState<DatabaseViewMode>(database.defaultView);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectFilterColId, setSelectFilterColId] = useState<string>('');
  const [selectFilterValue, setSelectFilterValue] = useState<string>('ALL');
  const [quickTitle, setQuickTitle] = useState('');
  const [showSchemaEditor, setShowSchemaEditor] = useState(false);
  const [peekRowId, setPeekRowId] = useState<string | null>(null);
  const [draggedRowId, setDraggedRowId] = useState<string | null>(null);

  // Calendar state
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());

  // Sync viewMode if database switches
  React.useEffect(() => {
    setViewMode(database.defaultView);
    setPeekRowId(null);
    setSearchQuery('');
    setSelectFilterValue('ALL');
    const firstSelect = database.columns.find((c) => c.type === 'select');
    setSelectFilterColId(firstSelect?.id || '');
  }, [database.id, database.defaultView, database.columns]);

  const selectColumns = useMemo(
    () => database.columns.filter((c) => c.type === 'select'),
    [database.columns],
  );
  const dateColumn = useMemo(
    () => database.columns.find((c) => c.type === 'date'),
    [database.columns],
  );

  const activeFilterCol =
    selectColumns.find((c) => c.id === selectFilterColId) || selectColumns[0] || null;

  const filteredRows = useMemo(() => {
    return rows.filter((r) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const titleMatch = r.title.toLowerCase().includes(q);
        const notesMatch = (r.notes || '').toLowerCase().includes(q);
        const cellMatch = Object.values(r.cells || {}).some((v) =>
          String(v).toLowerCase().includes(q),
        );
        if (!titleMatch && !notesMatch && !cellMatch) return false;
      }
      if (activeFilterCol && selectFilterValue !== 'ALL') {
        if (String(r.cells?.[activeFilterCol.id] || '') !== selectFilterValue) {
          return false;
        }
      }
      return true;
    });
  }, [rows, searchQuery, activeFilterCol, selectFilterValue]);

  const peekRow = rows.find((r) => r.id === peekRowId) || null;

  const handleCellChange = (
    row: DatabaseRow,
    colId: string,
    value: CellValue,
    immediate = true,
  ) => {
    void onUpdateRow(
      database.id,
      row.id,
      {
        cells: {
          ...(row.cells || {}),
          [colId]: value,
        },
      },
      immediate,
    );
  };

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) return;
    const defaultCells: Record<string, CellValue> = {};
    database.columns.forEach((c) => {
      if (c.type === 'select' && c.options && c.options.length > 0) {
        defaultCells[c.id] = c.options[0];
      } else if (c.type === 'checkbox') {
        defaultCells[c.id] = false;
      } else if (c.type === 'date') {
        defaultCells[c.id] = toDateKey(new Date());
      }
    });
    await onAddRow(database.id, quickTitle.trim(), defaultCells);
    setQuickTitle('');
  };

  const handleAddSchemaColumn = () => {
    if (database.columns.length >= 20) return;
    const nextCols: DatabaseColumn[] = [
      ...database.columns,
      {
        id: createSafeId('col'),
        name: `Property ${database.columns.length + 1}`,
        type: 'text',
      },
    ];
    void onUpdateDatabase(database.id, { columns: nextCols });
  };

  const renderCellInput = (row: DatabaseRow, col: DatabaseColumn) => {
    const val = row.cells?.[col.id];
    switch (col.type) {
      case 'checkbox':
        return (
          <input
            type="checkbox"
            checked={Boolean(val)}
            onChange={(e) => handleCellChange(row, col.id, e.target.checked, true)}
            className="w-4 h-4 rounded accent-indigo-600 cursor-pointer"
          />
        );
      case 'select':
        return (
          <select
            value={String(val || '')}
            onChange={(e) => handleCellChange(row, col.id, e.target.value, true)}
            className="w-full px-2 py-1 text-xs bg-transparent border border-neutral-200 dark:border-neutral-700 rounded text-neutral-800 dark:text-neutral-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="">Select...</option>
            {(col.options || []).map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
        );
      case 'date':
        return (
          <input
            type="date"
            value={String(val || '')}
            onChange={(e) => handleCellChange(row, col.id, e.target.value, true)}
            className="w-full px-1.5 py-1 text-xs font-mono bg-transparent text-neutral-700 dark:text-neutral-300 focus:outline-none"
          />
        );
      case 'number':
        return (
          <input
            type="number"
            value={val !== undefined && val !== '' ? String(val) : ''}
            onChange={(e) =>
              handleCellChange(
                row,
                col.id,
                e.target.value === '' ? '' : Number(e.target.value),
                false,
              )
            }
            placeholder="0"
            className="w-full px-2 py-1 text-xs font-mono tabular-nums text-right bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
          />
        );
      case 'rating': {
        const rating = Number(val) || 0;
        return (
          <div className="flex items-center gap-0.5">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() =>
                  handleCellChange(row, col.id, rating === star ? 0 : star, true)
                }
                className="p-0.5 cursor-pointer"
                aria-label={`Rate ${star} stars`}
              >
                <Star
                  className={`w-3.5 h-3.5 ${
                    star <= rating
                      ? 'fill-amber-500 text-amber-500'
                      : 'text-neutral-300 dark:text-neutral-600'
                  }`}
                />
              </button>
            ))}
          </div>
        );
      }
      case 'url': {
        const urlStr = String(val || '');
        return (
          <div className="flex items-center gap-1">
            <input
              type="url"
              value={urlStr}
              onChange={(e) => handleCellChange(row, col.id, e.target.value, false)}
              placeholder="https://..."
              className="flex-1 min-w-0 px-1.5 py-1 text-xs bg-transparent text-indigo-600 dark:text-indigo-400 focus:outline-none"
            />
            {urlStr.startsWith('http') && (
              <a
                href={urlStr}
                target="_blank"
                rel="noreferrer"
                className="p-1 text-neutral-400 hover:text-indigo-600 shrink-0"
                aria-label="Open URL"
              >
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        );
      }
      default:
        return (
          <input
            type="text"
            value={String(val || '')}
            onChange={(e) => handleCellChange(row, col.id, e.target.value, false)}
            placeholder="—"
            className="w-full px-1.5 py-1 text-xs bg-transparent text-neutral-800 dark:text-neutral-200 focus:outline-none"
          />
        );
    }
  };

  // Calendar helpers
  const calGridDays = useMemo(() => getMonthGridDays(calYear, calMonth), [calYear, calMonth]);
  const rowsByDate = useMemo(() => {
    const map: Record<string, DatabaseRow[]> = {};
    if (!dateColumn) return map;
    filteredRows.forEach((r) => {
      const dk = String(r.cells?.[dateColumn.id] || '');
      if (dk) {
        if (!map[dk]) map[dk] = [];
        map[dk].push(r);
      }
    });
    return map;
  }, [filteredRows, dateColumn]);

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
      {/* Database Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-neutral-200 dark:border-neutral-800 pb-6">
        <div className="space-y-1.5 flex-1 min-w-[240px]">
          <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span>Custom Database</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{rows.length} entries</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{database.columns.length} properties</span>
          </div>
          <input
            type="text"
            maxLength={120}
            value={database.name}
            onChange={(e) => void onUpdateDatabase(database.id, { name: e.target.value })}
            className="w-full text-2xl sm:text-3xl font-semibold tracking-tight bg-transparent text-neutral-900 dark:text-neutral-100 focus:outline-none"
          />
          <input
            type="text"
            maxLength={500}
            value={database.description}
            onChange={(e) =>
              void onUpdateDatabase(database.id, { description: e.target.value })
            }
            placeholder="Add a description for this database..."
            className="w-full text-sm bg-transparent text-neutral-500 dark:text-neutral-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center p-1 bg-neutral-100 dark:bg-neutral-800/80 rounded-lg">
            {(['table', 'board', 'calendar'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => {
                  setViewMode(mode);
                  void onUpdateDatabase(database.id, { defaultView: mode });
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === mode
                    ? 'bg-white dark:bg-[#1B1B19] text-neutral-900 dark:text-neutral-100 shadow-xs'
                    : 'text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowSchemaEditor((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showSchemaEditor
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400 bg-indigo-50/40 dark:bg-indigo-950/30'
                : 'border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 bg-white dark:bg-[#1B1B19] hover:bg-neutral-50 dark:hover:bg-neutral-800'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            Properties
          </button>

          <button
            type="button"
            onClick={() => void onDeleteDatabase(database.id)}
            className="p-2 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#1B1B19] transition-colors cursor-pointer"
            aria-label="Delete database"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Collapsible Schema Builder */}
      {showSchemaEditor && (
        <section className="p-4 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-semibold text-neutral-900 dark:text-neutral-100">
              Database Properties Schema
            </h2>
            <button
              type="button"
              onClick={handleAddSchemaColumn}
              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Add Property
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {database.columns.map((col, idx) => (
              <div
                key={col.id}
                className="flex flex-wrap items-center gap-2 p-2.5 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-[#FBFBFA] dark:bg-[#141413]"
              >
                <input
                  type="text"
                  value={col.name}
                  onChange={(e) => {
                    const nextCols = database.columns.map((c, i) =>
                      i === idx ? { ...c, name: e.target.value } : c,
                    );
                    void onUpdateDatabase(database.id, { columns: nextCols });
                  }}
                  className="flex-1 min-w-[110px] px-2 py-1 text-xs bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded text-neutral-900 dark:text-neutral-100"
                />
                <select
                  value={col.type}
                  onChange={(e) => {
                    const nextType = e.target.value as ColumnType;
                    const nextCols = database.columns.map((c, i) =>
                      i === idx
                        ? {
                            ...c,
                            type: nextType,
                            options:
                              nextType === 'select'
                                ? c.options?.length
                                  ? c.options
                                  : ['To Do', 'In Progress', 'Done']
                                : undefined,
                          }
                        : c,
                    );
                    void onUpdateDatabase(database.id, { columns: nextCols });
                  }}
                  className="px-2 py-1 text-xs bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded text-neutral-700 dark:text-neutral-300"
                >
                  <option value="text">Text</option>
                  <option value="number">Number</option>
                  <option value="select">Select</option>
                  <option value="date">Date</option>
                  <option value="checkbox">Checkbox</option>
                  <option value="rating">Rating</option>
                  <option value="url">URL</option>
                </select>
                {col.type === 'select' && (
                  <input
                    type="text"
                    value={(col.options || []).join(', ')}
                    onChange={(e) => {
                      const opts = e.target.value
                        .split(',')
                        .map((s) => s.trim())
                        .filter(Boolean);
                      const nextCols = database.columns.map((c, i) =>
                        i === idx ? { ...c, options: opts } : c,
                      );
                      void onUpdateDatabase(database.id, { columns: nextCols });
                    }}
                    placeholder="Comma-separated options"
                    className="w-full px-2 py-1 text-xs bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded text-neutral-700 dark:text-neutral-300"
                  />
                )}
                {database.columns.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      const nextCols = database.columns.filter((_, i) => i !== idx);
                      void onUpdateDatabase(database.id, { columns: nextCols });
                    }}
                    className="p-1 text-neutral-400 hover:text-red-600 cursor-pointer"
                    aria-label={`Delete ${col.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Search, Filter & Quick Add Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter rows..."
              className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {activeFilterCol && (
            <div className="flex items-center gap-1.5">
              <select
                value={selectFilterValue}
                onChange={(e) => setSelectFilterValue(e.target.value)}
                className="px-2.5 py-1.5 text-xs bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-700 dark:text-neutral-300"
              >
                <option value="ALL">All {activeFilterCol.name}</option>
                {(activeFilterCol.options || []).map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <form onSubmit={handleQuickAdd} className="flex items-center gap-2">
          <input
            type="text"
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
            placeholder="New entry title..."
            className="px-3 py-1.5 text-xs bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500"
          />
          <button
            type="submit"
            disabled={!quickTitle.trim()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            New Row
          </button>
        </form>
      </div>

      {/* VIEW 1: TABLE */}
      {viewMode === 'table' && (
        <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-[#FBFBFA] dark:bg-[#161615] text-xs font-medium text-neutral-500 dark:text-neutral-400">
                <th className="py-2.5 px-4 min-w-[220px]">Name</th>
                {database.columns.map((col) => (
                  <th
                    key={col.id}
                    className={`py-2.5 px-3 min-w-[130px] whitespace-nowrap ${
                      col.type === 'number' ? 'text-right' : ''
                    }`}
                  >
                    {col.name}
                  </th>
                ))}
                <th className="py-2.5 px-3 w-20 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800 text-sm">
              {filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={database.columns.length + 2}
                    className="py-10 text-center text-xs text-neutral-500"
                  >
                    No entries found. Add a row above to populate this database.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row) => (
                  <tr
                    key={row.id}
                    className="hover:bg-neutral-50/70 dark:hover:bg-neutral-800/20 transition-colors"
                  >
                    <td className="py-2 px-4">
                      <input
                        type="text"
                        value={row.title}
                        onChange={(e) =>
                          void onUpdateRow(database.id, row.id, { title: e.target.value }, false)
                        }
                        className="w-full text-sm font-medium bg-transparent text-neutral-900 dark:text-neutral-100 focus:outline-none"
                      />
                    </td>
                    {database.columns.map((col) => (
                      <td key={col.id} className="py-2 px-3">
                        {renderCellInput(row, col)}
                      </td>
                    ))}
                    <td className="py-2 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setPeekRowId(row.id)}
                          className="p-1.5 text-neutral-400 hover:text-indigo-600 dark:hover:text-indigo-400 rounded cursor-pointer"
                          title="Open row notes & properties"
                        >
                          <PanelRightOpen className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void onDeleteRow(database.id, row.id)}
                          className="p-1.5 text-neutral-400 hover:text-red-600 dark:hover:text-red-400 rounded cursor-pointer"
                          title="Delete row"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* VIEW 2: KANBAN BOARD */}
      {viewMode === 'board' && (
        <>
          {!activeFilterCol ? (
            <div className="border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl p-10 text-center space-y-2">
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Add a Select property in Properties to group entries on a Kanban Board.
              </p>
            </div>
          ) : (
            <div className="flex gap-4 overflow-x-auto pb-2">
              {[...(activeFilterCol.options || []), 'Uncategorized'].map((groupName) => {
                const groupRows = filteredRows.filter((r) => {
                  const val = String(r.cells?.[activeFilterCol.id] || '');
                  if (groupName === 'Uncategorized') {
                    return !val || !(activeFilterCol.options || []).includes(val);
                  }
                  return val === groupName;
                });
                return (
                  <div
                    key={groupName}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      if (!draggedRowId) return;
                      const row = rows.find((r) => r.id === draggedRowId);
                      setDraggedRowId(null);
                      if (row) {
                        handleCellChange(
                          row,
                          activeFilterCol.id,
                          groupName === 'Uncategorized' ? '' : groupName,
                          true,
                        );
                      }
                    }}
                    className="w-72 shrink-0 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-[#FBFBFA] dark:bg-[#161615] flex flex-col"
                  >
                    <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-neutral-200 dark:border-neutral-800">
                      <span className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                        {groupName}
                      </span>
                      <span className="text-xs font-mono tabular-nums text-neutral-400">
                        {groupRows.length}
                      </span>
                    </div>
                    <div className="p-2.5 space-y-2.5 flex-1 min-h-[180px]">
                      {groupRows.map((row) => (
                        <div
                          key={row.id}
                          draggable
                          onDragStart={() => setDraggedRowId(row.id)}
                          onDragEnd={() => setDraggedRowId(null)}
                          onClick={() => setPeekRowId(row.id)}
                          className="p-3 border border-neutral-200 dark:border-neutral-800 rounded-lg bg-white dark:bg-[#1B1B19] hover:border-indigo-400 dark:hover:border-indigo-600 transition-colors cursor-pointer space-y-1.5"
                        >
                          <div className="text-sm font-medium text-neutral-900 dark:text-neutral-100">
                            {row.title}
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                            {database.columns
                              .filter((c) => c.id !== activeFilterCol.id)
                              .slice(0, 2)
                              .map((c) => {
                                const v = row.cells?.[c.id];
                                if (v === undefined || v === '' || v === false) return null;
                                return (
                                  <span key={c.id} className="font-mono text-[11px]">
                                    {c.type === 'checkbox' ? c.name : String(v)}
                                  </span>
                                );
                              })}
                          </div>
                        </div>
                      ))}

                      {groupName !== 'Uncategorized' && (
                        <button
                          type="button"
                          onClick={() =>
                            void onAddRow(database.id, 'New Item', {
                              [activeFilterCol.id]: groupName,
                            })
                          }
                          className="w-full py-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 hover:bg-neutral-200/50 dark:hover:bg-neutral-800 rounded-md transition-colors cursor-pointer"
                        >
                          + Add Card
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}

      {/* VIEW 3: CALENDAR */}
      {viewMode === 'calendar' && (
        <>
          {!dateColumn ? (
            <div className="border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl p-10 text-center space-y-2">
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                Add a Date property in Properties to plot database entries on a Calendar.
              </p>
            </div>
          ) : (
            <div className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#1B1B19] overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-200 dark:border-neutral-800">
                <span className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                  {MONTH_NAMES[calMonth]} {calYear} · by {dateColumn.name}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(calYear, calMonth - 1, 1);
                      setCalYear(d.getFullYear());
                      setCalMonth(d.getMonth());
                    }}
                    className="p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const d = new Date(calYear, calMonth + 1, 1);
                      setCalYear(d.getFullYear());
                      setCalMonth(d.getMonth());
                    }}
                    className="p-1.5 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800 rounded cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 border-b border-neutral-200 dark:border-neutral-800 bg-[#FBFBFA] dark:bg-[#161615] text-xs font-medium text-neutral-500 text-center py-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d}>{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 divide-x divide-y divide-neutral-200 dark:divide-neutral-800">
                {calGridDays.map((cell) => {
                  const dayRows = rowsByDate[cell.dateKey] || [];
                  return (
                    <div
                      key={cell.dateKey}
                      className={`min-h-[86px] p-2 space-y-1 ${
                        !cell.inMonth ? 'bg-neutral-50/60 dark:bg-[#141413]/70 opacity-60' : ''
                      }`}
                    >
                      <div className="text-xs font-mono tabular-nums text-neutral-500">
                        {cell.dayNum}
                      </div>
                      {dayRows.map((r) => (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setPeekRowId(r.id)}
                          className="w-full text-left text-[11px] px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-200 truncate cursor-pointer"
                        >
                          {r.title}
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}

      {/* Row Side-Peek Drawer */}
      {peekRow && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/30 backdrop-blur-[1px]"
          onClick={() => setPeekRowId(null)}
        >
          <div
            className="w-full max-w-lg h-full bg-white dark:bg-[#1B1B19] border-l border-neutral-200 dark:border-neutral-800 flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
              <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
                {database.name}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await onDeleteRow(database.id, peekRow.id);
                    setPeekRowId(null);
                  }}
                  className="p-1.5 text-neutral-400 hover:text-red-600 rounded cursor-pointer"
                  aria-label="Delete row"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPeekRowId(null)}
                  className="p-1.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 rounded cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <input
                type="text"
                maxLength={200}
                value={peekRow.title}
                onChange={(e) =>
                  void onUpdateRow(database.id, peekRow.id, { title: e.target.value }, false)
                }
                className="w-full text-xl font-semibold bg-transparent text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />

              <div className="border-y border-neutral-200 dark:border-neutral-800 divide-y divide-neutral-100 dark:divide-neutral-800/80">
                {database.columns.map((col) => (
                  <div key={col.id} className="py-2.5 flex items-center gap-4">
                    <span className="w-32 text-xs font-medium text-neutral-500 dark:text-neutral-400 shrink-0 truncate">
                      {col.name}
                    </span>
                    <div className="flex-1">{renderCellInput(peekRow, col)}</div>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-neutral-500 dark:text-neutral-400">
                  Page Notes
                </label>
                <textarea
                  rows={8}
                  maxLength={4000}
                  value={peekRow.notes}
                  onChange={(e) =>
                    void onUpdateRow(database.id, peekRow.id, { notes: e.target.value }, false)
                  }
                  placeholder="Write detailed notes, links, or checklists for this entry..."
                  className="w-full p-3 text-sm bg-[#FBFBFA] dark:bg-[#141413] border border-neutral-200 dark:border-neutral-800 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:border-indigo-500 resize-y"
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
