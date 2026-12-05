import { useCallback, useEffect, useRef, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { buildInitialSeedBundle, createSafeId, InitialSeedBundle } from '../lib/seedData';
import {
  CustomDatabase,
  DatabaseRow,
  Habit,
  PlannerTask,
  UserSettings,
  WorkspacePage,
} from '../types/workspace';

const LOCAL_STORAGE_KEY = 'folio_workspace_v1';

function loadLocalBundle(): InitialSeedBundle {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as InitialSeedBundle;
      if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.habits)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to fresh seed
  }
  return buildInitialSeedBundle('local');
}

function saveLocalBundle(bundle: InitialSeedBundle) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(bundle));
  } catch {
    // Ignore storage quota errors in local mode
  }
}

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').slice(0, max);
}

function clampNum(val: number | undefined, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function useWorkspace(activeDatabaseId: string | null) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [syncingCount, setSyncingCount] = useState(0);

  const [localBundle, setLocalBundle] = useState<InitialSeedBundle>(() => loadLocalBundle());

  const [cloudSettings, setCloudSettings] = useState<UserSettings | null>(null);
  const [cloudTasks, setCloudTasks] = useState<PlannerTask[]>([]);
  const [cloudHabits, setCloudHabits] = useState<Habit[]>([]);
  const [cloudDatabases, setCloudDatabases] = useState<CustomDatabase[]>([]);
  const [cloudRowsByDb, setCloudRowsByDb] = useState<Record<string, DatabaseRow[]>>({});
  const [cloudPages, setCloudPages] = useState<WorkspacePage[]>([]);

  // Track whether Firestore initial load finished so we can offer explicit import if empty
  const [cloudHydrated, setCloudHydrated] = useState(false);

  const debounceTimers = useRef<Record<string, number>>({});

  const runDebounced = useCallback((key: string, fn: () => Promise<void>, delayMs = 900) => {
    if (debounceTimers.current[key]) {
      window.clearTimeout(debounceTimers.current[key]);
    }
    debounceTimers.current[key] = window.setTimeout(() => {
      delete debounceTimers.current[key];
      void fn();
    }, delayMs);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        setCloudSettings(null);
        setCloudTasks([]);
        setCloudHabits([]);
        setCloudDatabases([]);
        setCloudRowsByDb({});
        setCloudPages([]);
        setCloudHydrated(false);
      }
    });
    return unsub;
  }, []);

  // Persist local bundle whenever in guest/local mode
  useEffect(() => {
    if (!user) {
      saveLocalBundle(localBundle);
    }
  }, [localBundle, user]);

  // Subscribe to primary Firestore collections when signed in
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;
    setCloudLoading(true);

    let doneCount = 0;
    const markHydrated = () => {
      doneCount += 1;
      if (doneCount >= 4) {
        setCloudLoading(false);
        setCloudHydrated(true);
      }
    };

    const userDocRef = doc(db, 'users', uid);
    const unsubProfile = onSnapshot(
      userDocRef,
      (snap) => {
        if (snap.exists()) {
          const d = snap.data();
          setCloudSettings({
            ownerId: uid,
            displayName: String(d.displayName || user.displayName || 'Workspace'),
            yearTheme: String(d.yearTheme || 'Calm, Compounding Execution'),
          });
        } else {
          setCloudSettings({
            ownerId: uid,
            displayName: user.displayName || 'Personal Workspace',
            yearTheme: 'Calm, Compounding Execution',
          });
        }
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`),
    );

    const tasksPath = `users/${uid}/tasks`;
    const unsubTasks = onSnapshot(
      query(collection(db, tasksPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setCloudTasks(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<PlannerTask, 'id'>),
            id: d.id,
          })),
        );
        markHydrated();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, tasksPath),
    );

    const habitsPath = `users/${uid}/habits`;
    const unsubHabits = onSnapshot(
      query(collection(db, habitsPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setCloudHabits(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<Habit, 'id'>),
            id: d.id,
          })),
        );
        markHydrated();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, habitsPath),
    );

    const dbsPath = `users/${uid}/databases`;
    const unsubDbs = onSnapshot(
      query(collection(db, dbsPath), where('ownerId', '==', uid), limit(50)),
      (snap) => {
        setCloudDatabases(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<CustomDatabase, 'id'>),
            id: d.id,
          })),
        );
        markHydrated();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, dbsPath),
    );

    const pagesPath = `users/${uid}/pages`;
    const unsubPages = onSnapshot(
      query(collection(db, pagesPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        setCloudPages(
          snap.docs.map((d) => ({
            ...(d.data() as Omit<WorkspacePage, 'id'>),
            id: d.id,
          })),
        );
        markHydrated();
      },
      (err) => handleFirestoreError(err, OperationType.LIST, pagesPath),
    );

    return () => {
      unsubProfile();
      unsubTasks();
      unsubHabits();
      unsubDbs();
      unsubPages();
    };
  }, [authReady, user]);

  // Subscribe to rows for the active database when signed in
  useEffect(() => {
    if (!authReady || !user || !activeDatabaseId) return;
    const uid = user.uid;
    const rowsPath = `users/${uid}/databases/${activeDatabaseId}/rows`;
    const unsubRows = onSnapshot(
      query(collection(db, rowsPath), where('ownerId', '==', uid), limit(100)),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          ...(d.data() as Omit<DatabaseRow, 'id'>),
          id: d.id,
        }));
        setCloudRowsByDb((prev) => ({ ...prev, [activeDatabaseId]: rows }));
      },
      (err) => handleFirestoreError(err, OperationType.LIST, rowsPath),
    );
    return unsubRows;
  }, [authReady, user, activeDatabaseId]);

  const isCloud = Boolean(user);
  const settings: UserSettings = isCloud
    ? cloudSettings || {
        ownerId: user!.uid,
        displayName: user!.displayName || 'Personal Workspace',
        yearTheme: 'Calm, Compounding Execution',
      }
    : localBundle.settings;
  const tasks = isCloud ? cloudTasks : localBundle.tasks;
  const habits = isCloud ? cloudHabits : localBundle.habits;
  const databases = isCloud ? cloudDatabases : localBundle.databases;
  const rowsByDb = isCloud ? cloudRowsByDb : localBundle.rowsByDb;
  const pages = isCloud ? cloudPages : localBundle.pages;

  const isCloudEmpty =
    isCloud &&
    cloudHydrated &&
    cloudTasks.length === 0 &&
    cloudHabits.length === 0 &&
    cloudDatabases.length === 0 &&
    cloudPages.length === 0;

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setAuthError(msg);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const importBundleToCloud = useCallback(
    async (source: 'local' | 'starter') => {
      if (!user) return;
      const uid = user.uid;
      const bundle = source === 'local' ? localBundle : buildInitialSeedBundle(uid);
      setSyncingCount((c) => c + 1);
      try {
        const batch = writeBatch(db);
        batch.set(doc(db, 'users', uid), {
          ownerId: uid,
          displayName: clampStr(bundle.settings.displayName || user.displayName || 'Workspace', 120) || 'Workspace',
          yearTheme: clampStr(bundle.settings.yearTheme, 200),
          updatedAt: serverTimestamp(),
        });

        bundle.tasks.slice(0, 40).forEach((t) => {
          const id = createSafeId('task');
          batch.set(doc(db, `users/${uid}/tasks`, id), {
            ownerId: uid,
            title: clampStr(t.title, 200) || 'Untitled task',
            notes: clampStr(t.notes, 2000),
            status: t.status,
            priority: t.priority,
            quadrant: t.quadrant,
            horizon: t.horizon,
            dueDate: clampStr(t.dueDate, 20),
            timeBlock: clampStr(t.timeBlock, 20),
            monthKey: clampStr(t.monthKey, 10),
            quarter: t.quarter,
            year: clampNum(t.year, 2020, 2100, new Date().getFullYear()),
            progress: clampNum(t.progress, 0, 100, 0),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });

        bundle.habits.slice(0, 20).forEach((h) => {
          const id = createSafeId('habit');
          batch.set(doc(db, `users/${uid}/habits`, id), {
            ownerId: uid,
            name: clampStr(h.name, 120) || 'Habit',
            category: clampStr(h.category, 60) || 'General',
            targetPerWeek: clampNum(h.targetPerWeek, 1, 7, 5),
            completedDates: (h.completedDates || []).slice(0, 366),
            archived: Boolean(h.archived),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });

        bundle.databases.slice(0, 10).forEach((database) => {
          const dbId = createSafeId('db');
          batch.set(doc(db, `users/${uid}/databases`, dbId), {
            ownerId: uid,
            name: clampStr(database.name, 120) || 'Database',
            description: clampStr(database.description, 500),
            defaultView: database.defaultView,
            columns: database.columns.slice(0, 20),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          const rows = bundle.rowsByDb[database.id] || [];
          rows.slice(0, 30).forEach((row) => {
            const rowId = createSafeId('row');
            batch.set(doc(db, `users/${uid}/databases/${dbId}/rows`, rowId), {
              ownerId: uid,
              databaseId: dbId,
              title: clampStr(row.title, 200) || 'Untitled',
              cells: row.cells || {},
              notes: clampStr(row.notes, 4000),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          });
        });

        bundle.pages.slice(0, 20).forEach((page) => {
          const pageId = createSafeId('page');
          batch.set(doc(db, `users/${uid}/pages`, pageId), {
            ownerId: uid,
            title: clampStr(page.title, 200) || 'Untitled Page',
            horizonTag: page.horizonTag,
            dateRef: clampStr(page.dateRef, 20),
            blocks: page.blocks.slice(0, 100),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        });

        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
      } finally {
        setSyncingCount((c) => Math.max(0, c - 1));
      }
    },
    [user, localBundle],
  );

  // --- Settings CRUD ---
  const updateSettings = useCallback(
    async (patch: Partial<Pick<UserSettings, 'displayName' | 'yearTheme'>>) => {
      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          settings: { ...prev.settings, ...patch },
        }));
        return;
      }
      const uid = user.uid;
      const next = {
        ownerId: uid,
        displayName: clampStr(patch.displayName ?? settings.displayName, 120) || 'Workspace',
        yearTheme: clampStr(patch.yearTheme ?? settings.yearTheme, 200),
      };
      setCloudSettings(next);
      runDebounced(`profile_${uid}`, async () => {
        try {
          await setDoc(doc(db, 'users', uid), {
            ...next,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
        }
      });
    },
    [user, settings.displayName, settings.yearTheme, runDebounced],
  );

  // --- Tasks CRUD ---
  const addTask = useCallback(
    async (input: Omit<PlannerTask, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>): Promise<string> => {
      const id = createSafeId('task');
      const cleanTitle = clampStr(input.title.trim(), 200) || 'Untitled task';
      const newTask: PlannerTask = {
        ...input,
        id,
        ownerId: user?.uid || 'local',
        title: cleanTitle,
        notes: clampStr(input.notes, 2000),
        dueDate: clampStr(input.dueDate, 20),
        timeBlock: clampStr(input.timeBlock, 20),
        monthKey: clampStr(input.monthKey, 10),
        year: clampNum(input.year, 2020, 2100, new Date().getFullYear()),
        progress: clampNum(input.progress, 0, 100, input.status === 'done' ? 100 : 0),
      };

      if (!user) {
        setLocalBundle((prev) => ({ ...prev, tasks: [newTask, ...prev.tasks] }));
        return id;
      }

      const path = `users/${user.uid}/tasks`;
      try {
        await setDoc(doc(db, path, id), {
          ownerId: user.uid,
          title: newTask.title,
          notes: newTask.notes,
          status: newTask.status,
          priority: newTask.priority,
          quadrant: newTask.quadrant,
          horizon: newTask.horizon,
          dueDate: newTask.dueDate,
          timeBlock: newTask.timeBlock,
          monthKey: newTask.monthKey,
          quarter: newTask.quarter,
          year: newTask.year,
          progress: newTask.progress,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `${path}/${id}`);
      }
      return id;
    },
    [user],
  );

  const updateTask = useCallback(
    async (id: string, patch: Partial<PlannerTask>, immediate = false) => {
      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
        }));
        return;
      }

      setCloudTasks((prev) => prev.map((t) => (t.id === id ? { ...t, ...patch } : t)));
      const path = `users/${user.uid}/tasks/${id}`;
      const exec = async () => {
        try {
          const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.title !== undefined) payload.title = clampStr(patch.title, 200) || 'Untitled task';
          if (patch.notes !== undefined) payload.notes = clampStr(patch.notes, 2000);
          if (patch.status !== undefined) payload.status = patch.status;
          if (patch.priority !== undefined) payload.priority = patch.priority;
          if (patch.quadrant !== undefined) payload.quadrant = patch.quadrant;
          if (patch.horizon !== undefined) payload.horizon = patch.horizon;
          if (patch.dueDate !== undefined) payload.dueDate = clampStr(patch.dueDate, 20);
          if (patch.timeBlock !== undefined) payload.timeBlock = clampStr(patch.timeBlock, 20);
          if (patch.monthKey !== undefined) payload.monthKey = clampStr(patch.monthKey, 10);
          if (patch.quarter !== undefined) payload.quarter = patch.quarter;
          if (patch.year !== undefined) payload.year = clampNum(patch.year, 2020, 2100, new Date().getFullYear());
          if (patch.progress !== undefined) payload.progress = clampNum(patch.progress, 0, 100, 0);
          await updateDoc(doc(db, path), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      };

      if (immediate) {
        await exec();
      } else {
        runDebounced(`task_${id}`, exec);
      }
    },
    [user, runDebounced],
  );

  const deleteTask = useCallback(
    async (id: string) => {
      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== id),
        }));
        return;
      }
      const path = `users/${user.uid}/tasks/${id}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user],
  );

  // --- Habits CRUD ---
  const addHabit = useCallback(
    async (name: string, category: string, targetPerWeek: number) => {
      const id = createSafeId('habit');
      const newHabit: Habit = {
        id,
        ownerId: user?.uid || 'local',
        name: clampStr(name.trim(), 120) || 'New Habit',
        category: clampStr(category.trim(), 60) || 'General',
        targetPerWeek: clampNum(targetPerWeek, 1, 7, 5),
        completedDates: [],
        archived: false,
      };
      if (!user) {
        setLocalBundle((prev) => ({ ...prev, habits: [...prev.habits, newHabit] }));
        return;
      }
      const path = `users/${user.uid}/habits`;
      try {
        await setDoc(doc(db, path, id), {
          ownerId: user.uid,
          name: newHabit.name,
          category: newHabit.category,
          targetPerWeek: newHabit.targetPerWeek,
          completedDates: [],
          archived: false,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `${path}/${id}`);
      }
    },
    [user],
  );

  const toggleHabitDate = useCallback(
    async (habitId: string, dateKey: string) => {
      const habit = habits.find((h) => h.id === habitId);
      if (!habit) return;
      const exists = habit.completedDates.includes(dateKey);
      const nextDates = exists
        ? habit.completedDates.filter((d) => d !== dateKey)
        : [...habit.completedDates, dateKey].sort().slice(-366);

      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          habits: prev.habits.map((h) =>
            h.id === habitId ? { ...h, completedDates: nextDates } : h,
          ),
        }));
        return;
      }

      const path = `users/${user.uid}/habits/${habitId}`;
      try {
        await updateDoc(doc(db, path), {
          completedDates: nextDates,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [habits, user],
  );

  const deleteHabit = useCallback(
    async (habitId: string) => {
      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          habits: prev.habits.filter((h) => h.id !== habitId),
        }));
        return;
      }
      const path = `users/${user.uid}/habits/${habitId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user],
  );

  // --- Custom Databases CRUD ---
  const addDatabase = useCallback(
    async (
      name: string,
      description: string,
      columns: CustomDatabase['columns'],
      defaultView: CustomDatabase['defaultView'] = 'table',
    ): Promise<string> => {
      const id = createSafeId('db');
      const cleanDb: CustomDatabase = {
        id,
        ownerId: user?.uid || 'local',
        name: clampStr(name.trim(), 120) || 'Untitled Database',
        description: clampStr(description.trim(), 500),
        defaultView,
        columns: columns.slice(0, 20),
      };

      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          databases: [...prev.databases, cleanDb],
          rowsByDb: { ...prev.rowsByDb, [id]: [] },
        }));
        return id;
      }

      const path = `users/${user.uid}/databases`;
      try {
        await setDoc(doc(db, path, id), {
          ownerId: user.uid,
          name: cleanDb.name,
          description: cleanDb.description,
          defaultView: cleanDb.defaultView,
          columns: cleanDb.columns,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `${path}/${id}`);
      }
      return id;
    },
    [user],
  );

  const updateDatabase = useCallback(
    async (databaseId: string, patch: Partial<Pick<CustomDatabase, 'name' | 'description' | 'defaultView' | 'columns'>>) => {
      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          databases: prev.databases.map((d) =>
            d.id === databaseId ? { ...d, ...patch } : d,
          ),
        }));
        return;
      }
      const path = `users/${user.uid}/databases/${databaseId}`;
      try {
        const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.name !== undefined) payload.name = clampStr(patch.name, 120) || 'Database';
        if (patch.description !== undefined) payload.description = clampStr(patch.description, 500);
        if (patch.defaultView !== undefined) payload.defaultView = patch.defaultView;
        if (patch.columns !== undefined) payload.columns = patch.columns.slice(0, 20);
        await updateDoc(doc(db, path), payload);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [user],
  );

  const deleteDatabase = useCallback(
    async (databaseId: string) => {
      if (!user) {
        setLocalBundle((prev) => {
          const nextRows = { ...prev.rowsByDb };
          delete nextRows[databaseId];
          return {
            ...prev,
            databases: prev.databases.filter((d) => d.id !== databaseId),
            rowsByDb: nextRows,
          };
        });
        return;
      }
      const path = `users/${user.uid}/databases/${databaseId}`;
      try {
        const existingRows = cloudRowsByDb[databaseId] || [];
        if (existingRows.length > 0) {
          const batch = writeBatch(db);
          existingRows.forEach((r) => {
            batch.delete(doc(db, `${path}/rows/${r.id}`));
          });
          batch.delete(doc(db, path));
          await batch.commit();
        } else {
          await deleteDoc(doc(db, path));
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user, cloudRowsByDb],
  );

  // --- Database Rows CRUD ---
  const addDatabaseRow = useCallback(
    async (databaseId: string, title: string, cells: DatabaseRow['cells'] = {}): Promise<string> => {
      const id = createSafeId('row');
      const newRow: DatabaseRow = {
        id,
        ownerId: user?.uid || 'local',
        databaseId,
        title: clampStr(title.trim(), 200) || 'Untitled entry',
        cells,
        notes: '',
      };

      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          rowsByDb: {
            ...prev.rowsByDb,
            [databaseId]: [newRow, ...(prev.rowsByDb[databaseId] || [])],
          },
        }));
        return id;
      }

      const path = `users/${user.uid}/databases/${databaseId}/rows`;
      try {
        await setDoc(doc(db, path, id), {
          ownerId: user.uid,
          databaseId,
          title: newRow.title,
          cells: newRow.cells,
          notes: '',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `${path}/${id}`);
      }
      return id;
    },
    [user],
  );

  const updateDatabaseRow = useCallback(
    async (
      databaseId: string,
      rowId: string,
      patch: Partial<Pick<DatabaseRow, 'title' | 'cells' | 'notes'>>,
      immediate = false,
    ) => {
      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          rowsByDb: {
            ...prev.rowsByDb,
            [databaseId]: (prev.rowsByDb[databaseId] || []).map((r) =>
              r.id === rowId ? { ...r, ...patch } : r,
            ),
          },
        }));
        return;
      }

      setCloudRowsByDb((prev) => ({
        ...prev,
        [databaseId]: (prev[databaseId] || []).map((r) =>
          r.id === rowId ? { ...r, ...patch } : r,
        ),
      }));

      const path = `users/${user.uid}/databases/${databaseId}/rows/${rowId}`;
      const exec = async () => {
        try {
          const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.title !== undefined) payload.title = clampStr(patch.title, 200) || 'Untitled';
          if (patch.cells !== undefined) payload.cells = patch.cells;
          if (patch.notes !== undefined) payload.notes = clampStr(patch.notes, 4000);
          await updateDoc(doc(db, path), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      };

      if (immediate) {
        await exec();
      } else {
        runDebounced(`row_${rowId}`, exec);
      }
    },
    [user, runDebounced],
  );

  const deleteDatabaseRow = useCallback(
    async (databaseId: string, rowId: string) => {
      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          rowsByDb: {
            ...prev.rowsByDb,
            [databaseId]: (prev.rowsByDb[databaseId] || []).filter((r) => r.id !== rowId),
          },
        }));
        return;
      }
      const path = `users/${user.uid}/databases/${databaseId}/rows/${rowId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user],
  );

  // --- Pages CRUD ---
  const addPage = useCallback(
    async (
      title: string,
      horizonTag: WorkspacePage['horizonTag'] = 'general',
      dateRef = '',
    ): Promise<string> => {
      const id = createSafeId('page');
      const newPage: WorkspacePage = {
        id,
        ownerId: user?.uid || 'local',
        title: clampStr(title.trim(), 200) || 'Untitled Page',
        horizonTag,
        dateRef: clampStr(dateRef, 20),
        blocks: [
          {
            id: createSafeId('blk'),
            type: 'text',
            content: '',
          },
        ],
      };

      if (!user) {
        setLocalBundle((prev) => ({ ...prev, pages: [newPage, ...prev.pages] }));
        return id;
      }

      const path = `users/${user.uid}/pages`;
      try {
        await setDoc(doc(db, path, id), {
          ownerId: user.uid,
          title: newPage.title,
          horizonTag: newPage.horizonTag,
          dateRef: newPage.dateRef,
          blocks: newPage.blocks,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `${path}/${id}`);
      }
      return id;
    },
    [user],
  );

  const updatePage = useCallback(
    async (
      pageId: string,
      patch: Partial<Pick<WorkspacePage, 'title' | 'horizonTag' | 'dateRef' | 'blocks'>>,
      immediate = false,
    ) => {
      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          pages: prev.pages.map((p) => (p.id === pageId ? { ...p, ...patch } : p)),
        }));
        return;
      }

      setCloudPages((prev) => prev.map((p) => (p.id === pageId ? { ...p, ...patch } : p)));
      const path = `users/${user.uid}/pages/${pageId}`;
      const exec = async () => {
        try {
          const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.title !== undefined) payload.title = clampStr(patch.title, 200) || 'Untitled Page';
          if (patch.horizonTag !== undefined) payload.horizonTag = patch.horizonTag;
          if (patch.dateRef !== undefined) payload.dateRef = clampStr(patch.dateRef, 20);
          if (patch.blocks !== undefined) payload.blocks = patch.blocks.slice(0, 100);
          await updateDoc(doc(db, path), payload);
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      };

      if (immediate) {
        await exec();
      } else {
        runDebounced(`page_${pageId}`, exec);
      }
    },
    [user, runDebounced],
  );

  const deletePage = useCallback(
    async (pageId: string) => {
      if (!user) {
        setLocalBundle((prev) => ({
          ...prev,
          pages: prev.pages.filter((p) => p.id !== pageId),
        }));
        return;
      }
      const path = `users/${user.uid}/pages/${pageId}`;
      try {
        await deleteDoc(doc(db, path));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, path);
      }
    },
    [user],
  );

  return {
    user,
    authReady,
    authError,
    cloudLoading,
    syncing: syncingCount > 0,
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
  };
}
