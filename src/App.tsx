import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Calendar,
  CalendarDays,
  CalendarRange,
  Cloud,
  Database,
  FileText,
  Flame,
  LayoutGrid,
  LogIn,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { AnalyticsView } from './components/AnalyticsView';
import { CommandPaletteModal } from './components/CommandPaletteModal';
import { CustomDatabaseView } from './components/CustomDatabaseView';
import { DailyPlannerView } from './components/DailyPlannerView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HabitTrackerView } from './components/HabitTrackerView';
import { MonthlyPlannerView } from './components/MonthlyPlannerView';
import { NewDatabaseModal } from './components/NewDatabaseModal';
import { PageEditorView } from './components/PageEditorView';
import { PriorityMatrixView } from './components/PriorityMatrixView';
import { TaskDrawerModal } from './components/TaskDrawerModal';
import { WeeklyPlannerView } from './components/WeeklyPlannerView';
import { YearlyRoadmapView } from './components/YearlyRoadmapView';
import { useWorkspace } from './hooks/useWorkspace';
import { ActiveSection, PlannerTask } from './types/workspace';

function WorkspaceApp() {
  const [activeSection, setActiveSection] = useState<ActiveSection>({ kind: 'daily' });
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('folio_theme') === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('folio_theme', darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage error
    }
  }, [darkMode]);

  const activeDatabaseId =
    activeSection.kind === 'database' ? activeSection.databaseId : null;

  const {
    user,
    authError,
    cloudLoading,
    syncing,
    isCloud,
    isCloudEmpty,
    settings,
    tasks,
    habits,
    databases,
    rowsByDb,
    pages,
    signInWithGoogle,
    signOutUser,
    importBundleToCloud,
    updateSettings,
    addTask,
    updateTask,
    deleteTask,
    addHabit,
    toggleHabitDate,
    deleteHabit,
    addDatabase,
    updateDatabase,
    deleteDatabase,
    addDatabaseRow,
    updateDatabaseRow,
    deleteDatabaseRow,
    addPage,
    updatePage,
    deletePage,
  } = useWorkspace(activeDatabaseId);

  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<PlannerTask | null>(null);
  const [taskDefaults, setTaskDefaults] = useState<Partial<PlannerTask>>({});
  const [newDbModalOpen, setNewDbModalOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setCmdOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const openNewTaskModal = (defaults: Partial<PlannerTask> = {}) => {
    setEditingTask(null);
    setTaskDefaults(defaults);
    setTaskModalOpen(true);
  };

  const openEditTaskModal = (task: PlannerTask) => {
    setEditingTask(task);
    setTaskDefaults({});
    setTaskModalOpen(true);
  };

  const handleToggleTask = async (task: PlannerTask) => {
    const nextDone = task.status !== 'done';
    await updateTask(
      task.id,
      {
        status: nextDone ? 'done' : 'todo',
        progress: nextDone ? 100 : 0,
      },
      true,
    );
  };

  const handleSaveTask = async (
    data: Omit<PlannerTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>,
    existingId?: string,
  ) => {
    if (existingId) {
      await updateTask(existingId, data, true);
    } else {
      await addTask(data);
    }
  };

  const navigate = (section: ActiveSection) => {
    setActiveSection(section);
    setMobileMenuOpen(false);
  };

  const activeDb =
    activeSection.kind === 'database'
      ? databases.find((d) => d.id === activeSection.databaseId) || null
      : null;

  const activePage =
    activeSection.kind === 'page'
      ? pages.find((p) => p.id === activeSection.pageId) || null
      : null;

  const breadcrumbLabel = (() => {
    switch (activeSection.kind) {
      case 'daily':
        return 'Daily Planner';
      case 'weekly':
        return 'Weekly Planner';
      case 'monthly':
        return 'Monthly Planner';
      case 'yearly':
        return 'Yearly Roadmap';
      case 'matrix':
        return 'Task Prioritization';
      case 'habits':
        return 'Habit Tracker';
      case 'analytics':
        return 'Analytics';
      case 'database':
        return activeDb ? `Databases / ${activeDb.name}` : 'Databases';
      case 'page':
        return activePage ? `Pages / ${activePage.title || 'Untitled Page'}` : 'Pages';
    }
  })();

  const navItemClass = (active: boolean) =>
    `w-full flex items-center gap-2.5 px-2.5 py-1.5 text-sm rounded-lg transition-colors text-left cursor-pointer ${
      active
        ? 'bg-neutral-200/75 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 font-medium'
        : 'text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200/40 dark:hover:bg-neutral-800/50 hover:text-neutral-900 dark:hover:text-neutral-100'
    }`;

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Workspace Brand */}
      <div className="px-4 py-3.5 flex items-center justify-between border-b border-neutral-200 dark:border-neutral-800">
        <span className="font-display text-base font-bold tracking-tight text-neutral-900 dark:text-neutral-100 whitespace-nowrap shrink-0">
          Folio
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setCmdOpen(true)}
            className="p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-md hover:bg-neutral-200/50 dark:hover:bg-neutral-800 cursor-pointer"
            title="Search workspace (Ctrl+K)"
            aria-label="Search workspace"
          >
            <Search className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="hidden lg:inline-flex p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-md hover:bg-neutral-200/50 dark:hover:bg-neutral-800 cursor-pointer"
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-100 rounded-md cursor-pointer"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Navigation Sections */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          <div className="px-2.5 pb-1 text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
            Planning Horizons
          </div>
          <button
            type="button"
            onClick={() => navigate({ kind: 'daily' })}
            className={navItemClass(activeSection.kind === 'daily')}
          >
            <CalendarDays className="w-4 h-4 shrink-0" />
            <span className="truncate">Daily Planner</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ kind: 'weekly' })}
            className={navItemClass(activeSection.kind === 'weekly')}
          >
            <CalendarRange className="w-4 h-4 shrink-0" />
            <span className="truncate">Weekly Planner</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ kind: 'monthly' })}
            className={navItemClass(activeSection.kind === 'monthly')}
          >
            <Calendar className="w-4 h-4 shrink-0" />
            <span className="truncate">Monthly Planner</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ kind: 'yearly' })}
            className={navItemClass(activeSection.kind === 'yearly')}
          >
            <Target className="w-4 h-4 shrink-0" />
            <span className="truncate">Yearly Roadmap</span>
          </button>
        </div>

        <div className="space-y-1">
          <div className="px-2.5 pb-1 text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
            Systems &amp; Focus
          </div>
          <button
            type="button"
            onClick={() => navigate({ kind: 'matrix' })}
            className={navItemClass(activeSection.kind === 'matrix')}
          >
            <LayoutGrid className="w-4 h-4 shrink-0" />
            <span className="truncate">Task Prioritization</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ kind: 'habits' })}
            className={navItemClass(activeSection.kind === 'habits')}
          >
            <Flame className="w-4 h-4 shrink-0" />
            <span className="truncate">Habit Tracker</span>
          </button>
          <button
            type="button"
            onClick={() => navigate({ kind: 'analytics' })}
            className={navItemClass(activeSection.kind === 'analytics')}
          >
            <BarChart3 className="w-4 h-4 shrink-0" />
            <span className="truncate">Analytics</span>
          </button>
        </div>

        <div className="space-y-1">
          <div className="px-2.5 pb-1 flex items-center justify-between">
            <span className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
              Custom Databases
            </span>
            <button
              type="button"
              onClick={() => setNewDbModalOpen(true)}
              className="p-0.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 rounded cursor-pointer"
              title="New Custom Database"
              aria-label="New Custom Database"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          {databases.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => navigate({ kind: 'database', databaseId: d.id })}
              className={navItemClass(
                activeSection.kind === 'database' && activeSection.databaseId === d.id,
              )}
            >
              <Database className="w-4 h-4 shrink-0" />
              <span className="truncate">{d.name}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setNewDbModalOpen(true)}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>New Database</span>
          </button>
        </div>

        <div className="space-y-1">
          <div className="px-2.5 pb-1 flex items-center justify-between">
            <span className="text-[11px] font-medium text-neutral-400 dark:text-neutral-500">
              Pages &amp; Notes
            </span>
            <button
              type="button"
              onClick={async () => {
                const id = await addPage('Untitled Page', 'general', '');
                navigate({ kind: 'page', pageId: id });
              }}
              className="p-0.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 rounded cursor-pointer"
              title="New Page"
              aria-label="New Page"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
          {pages.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => navigate({ kind: 'page', pageId: p.id })}
              className={navItemClass(
                activeSection.kind === 'page' && activeSection.pageId === p.id,
              )}
            >
              <FileText className="w-4 h-4 shrink-0" />
              <span className="truncate">{p.title || 'Untitled Page'}</span>
            </button>
          ))}
          <button
            type="button"
            onClick={async () => {
              const id = await addPage('Untitled Page', 'general', '');
              navigate({ kind: 'page', pageId: id });
            }}
            className="w-full flex items-center gap-2 px-2.5 py-1.5 text-xs text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 shrink-0" />
            <span>New Page</span>
          </button>
        </div>
      </div>

      {/* Footer: Theme & Cloud Sync */}
      <div className="p-3 border-t border-neutral-200 dark:border-neutral-800 space-y-2">
        <button
          type="button"
          onClick={() => setDarkMode((v) => !v)}
          className="w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-neutral-800 rounded-lg transition-colors cursor-pointer"
        >
          <span className="flex items-center gap-2">
            {darkMode ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {darkMode ? 'Light Appearance' : 'Dark Appearance'}
          </span>
        </button>

        {user ? (
          <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#1B1B19] border border-neutral-200 dark:border-neutral-800">
            <div className="min-w-0">
              <div className="text-xs font-medium text-neutral-800 dark:text-neutral-200 truncate">
                {user.displayName || user.email}
              </div>
              <div className="text-[11px] text-neutral-500 dark:text-neutral-400 flex items-center gap-1">
                <Cloud className="w-3 h-3" />
                {syncing || cloudLoading ? 'Syncing...' : 'Cloud Synced'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => void signOutUser()}
              className="p-1.5 text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-100 rounded cursor-pointer"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
          >
            <LogIn className="w-3.5 h-3.5" />
            Sign in to Sync Cloud
          </button>
        )}

        {authError && (
          <p className="text-[11px] text-red-600 dark:text-red-400 px-1 break-words">
            {authError}
          </p>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#FBFBFA] dark:bg-[#141413] text-[#1A1A19] dark:text-[#F2F2EF]">
      {/* Desktop Sidebar */}
      {sidebarOpen && (
        <aside className="hidden lg:block w-64 shrink-0 border-r border-neutral-200 dark:border-neutral-800 bg-[#F4F4F2] dark:bg-[#181817] h-screen sticky top-0">
          {renderSidebarContent()}
        </aside>
      )}

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/35"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            className="w-72 max-w-[85vw] h-full bg-[#F4F4F2] dark:bg-[#181817] border-r border-neutral-200 dark:border-neutral-800"
            onClick={(e) => e.stopPropagation()}
          >
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar Contract: Left Breadcrumb — Right Primary Action */}
        <header className="h-14 px-4 sm:px-6 border-b border-neutral-200 dark:border-neutral-800 bg-[#FBFBFA]/90 dark:bg-[#141413]/90 backdrop-blur-xs sticky top-0 z-30 flex items-center justify-between gap-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-neutral-800 rounded-lg cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            {!sidebarOpen && (
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="hidden lg:inline-flex p-2 -ml-2 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200/50 dark:hover:bg-neutral-800 rounded-lg cursor-pointer"
                aria-label="Expand sidebar"
              >
                <PanelLeftOpen className="w-4 h-4" />
              </button>
            )}
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-neutral-400 dark:text-neutral-500 whitespace-nowrap shrink-0">
                Folio
              </span>
              <span className="text-neutral-300 dark:text-neutral-700">/</span>
              <span className="font-medium text-neutral-800 dark:text-neutral-200 truncate">
                {breadcrumbLabel}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => openNewTaskModal()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              New Task
            </button>
          </div>
        </header>

        {/* Empty Cloud Sync Banner (Explicit user action only) */}
        {isCloudEmpty && !cloudLoading && (
          <div className="mx-6 mt-6 p-4 border border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/30 rounded-xl flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Your cloud workspace is empty
              </div>
              <p className="text-xs text-neutral-600 dark:text-neutral-400">
                Import your current local plan or load starter templates into your synced Firestore account.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void importBundleToCloud('local')}
                className="px-3.5 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap cursor-pointer"
              >
                Import Local Workspace
              </button>
              <button
                type="button"
                onClick={() => void importBundleToCloud('starter')}
                className="px-3.5 py-2 text-xs font-medium border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#1B1B19] text-neutral-800 dark:text-neutral-200 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                Load Starter Templates
              </button>
            </div>
          </div>
        )}

        {/* Active View Viewport */}
        <main className="flex-1 pb-16">
          {isCloud && cloudLoading && tasks.length === 0 ? (
            <div className="max-w-5xl mx-auto px-6 py-10 space-y-4">
              <div className="h-8 w-56 bg-neutral-200 dark:bg-neutral-800 rounded animate-pulse" />
              <div className="h-44 w-full bg-neutral-200/70 dark:bg-neutral-800/60 rounded-xl animate-pulse" />
              <div className="h-44 w-full bg-neutral-200/70 dark:bg-neutral-800/60 rounded-xl animate-pulse" />
            </div>
          ) : activeSection.kind === 'daily' ? (
            <DailyPlannerView
              tasks={tasks}
              habits={habits}
              onToggleTask={handleToggleTask}
              onEditTask={openEditTaskModal}
              onQuickAddTask={async (defaults) => {
                await addTask({
                  title: defaults.title || 'New Activity',
                  notes: '',
                  status: defaults.status || 'todo',
                  priority: defaults.priority || 'medium',
                  quadrant: defaults.quadrant || 'do_first',
                  horizon: defaults.horizon || 'daily',
                  dueDate: defaults.dueDate || '',
                  timeBlock: defaults.timeBlock || '',
                  monthKey: (defaults.dueDate || '').slice(0, 7),
                  quarter: 'Q4',
                  year: new Date().getFullYear(),
                  progress: 0,
                });
              }}
              onOpenNewTaskModal={openNewTaskModal}
              onToggleHabitDate={toggleHabitDate}
            />
          ) : activeSection.kind === 'weekly' ? (
            <WeeklyPlannerView
              tasks={tasks}
              habits={habits}
              onToggleTask={handleToggleTask}
              onUpdateTask={updateTask}
              onEditTask={openEditTaskModal}
              onQuickAddTask={async (defaults) => {
                await addTask({
                  title: defaults.title || 'Weekly Outcome',
                  notes: '',
                  status: defaults.status || 'todo',
                  priority: defaults.priority || 'high',
                  quadrant: defaults.quadrant || 'do_first',
                  horizon: defaults.horizon || 'weekly',
                  dueDate: defaults.dueDate || '',
                  timeBlock: '',
                  monthKey: (defaults.dueDate || '').slice(0, 7),
                  quarter: 'Q4',
                  year: new Date().getFullYear(),
                  progress: 0,
                });
              }}
              onOpenNewTaskModal={openNewTaskModal}
              onToggleHabitDate={toggleHabitDate}
            />
          ) : activeSection.kind === 'monthly' ? (
            <MonthlyPlannerView
              tasks={tasks}
              habits={habits}
              onToggleTask={handleToggleTask}
              onEditTask={openEditTaskModal}
              onOpenNewTaskModal={openNewTaskModal}
            />
          ) : activeSection.kind === 'yearly' ? (
            <YearlyRoadmapView
              settings={settings}
              tasks={tasks}
              habits={habits}
              onUpdateSettings={updateSettings}
              onUpdateTask={updateTask}
              onEditTask={openEditTaskModal}
              onOpenNewTaskModal={openNewTaskModal}
            />
          ) : activeSection.kind === 'matrix' ? (
            <PriorityMatrixView
              tasks={tasks}
              onToggleTask={handleToggleTask}
              onUpdateTask={updateTask}
              onEditTask={openEditTaskModal}
              onOpenNewTaskModal={openNewTaskModal}
            />
          ) : activeSection.kind === 'habits' ? (
            <HabitTrackerView
              habits={habits}
              onToggleHabitDate={toggleHabitDate}
              onAddHabit={addHabit}
              onDeleteHabit={deleteHabit}
            />
          ) : activeSection.kind === 'analytics' ? (
            <AnalyticsView tasks={tasks} habits={habits} />
          ) : activeSection.kind === 'database' ? (
            activeDb ? (
              <CustomDatabaseView
                database={activeDb}
                rows={rowsByDb[activeDb.id] || []}
                onUpdateDatabase={updateDatabase}
                onDeleteDatabase={async (dbId) => {
                  await deleteDatabase(dbId);
                  setActiveSection({ kind: 'daily' });
                }}
                onAddRow={addDatabaseRow}
                onUpdateRow={updateDatabaseRow}
                onDeleteRow={deleteDatabaseRow}
              />
            ) : (
              <div className="max-w-3xl mx-auto px-6 py-16 text-center space-y-3">
                <p className="text-sm text-neutral-500">
                  Select a database from the sidebar or create a new one.
                </p>
                <button
                  type="button"
                  onClick={() => setNewDbModalOpen(true)}
                  className="px-4 py-2 text-xs font-medium bg-indigo-600 text-white rounded-lg cursor-pointer"
                >
                  Create Custom Database
                </button>
              </div>
            )
          ) : activePage ? (
            <PageEditorView
              page={activePage}
              onUpdatePage={updatePage}
              onDeletePage={async (pageId) => {
                await deletePage(pageId);
                setActiveSection({ kind: 'daily' });
              }}
            />
          ) : (
            <div className="max-w-3xl mx-auto px-6 py-16 text-center space-y-3">
              <p className="text-sm text-neutral-500">Page not found or deleted.</p>
            </div>
          )}
        </main>
      </div>

      {/* Modals & Drawers */}
      <TaskDrawerModal
        open={taskModalOpen}
        initialTask={editingTask}
        defaults={taskDefaults}
        onClose={() => setTaskModalOpen(false)}
        onSave={handleSaveTask}
        onDelete={deleteTask}
      />

      <NewDatabaseModal
        open={newDbModalOpen}
        onClose={() => setNewDbModalOpen(false)}
        onCreate={async (name, description, columns, defaultView) => {
          const id = await addDatabase(name, description, columns, defaultView);
          setActiveSection({ kind: 'database', databaseId: id });
        }}
      />

      <CommandPaletteModal
        open={cmdOpen}
        onClose={() => setCmdOpen(false)}
        tasks={tasks}
        habits={habits}
        databases={databases}
        pages={pages}
        onNavigate={navigate}
        onEditTask={openEditTaskModal}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
