import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  appDataStorageKey,
  emptyAppData,
  loadUserAppData,
  persistUserAppData,
  reduceAppData,
  type AppData,
  type KnittingProject,
  type ProjectMilestone,
  type Pattern,
  type ProjectStatus,
  type Yarn,
  type YarnDetails,
} from './app-data-core';

export type {
  KnittingProject,
  Pattern,
  ProjectMilestone,
  ProjectStatus,
  Yarn,
  YarnDetails,
} from './app-data-core';

interface AddPatternInput extends Omit<Pattern, 'id' | 'createdAt'> {}
interface AddYarnInput extends YarnDetails {}
interface AddProjectInput extends Omit<KnittingProject, 'id' | 'createdAt'> {}

interface AppDataContextValue extends AppData {
  isReady: boolean;
  storageError: string | null;
  addPattern: (pattern: AddPatternInput) => void;
  deletePattern: (id: string) => void;
  addYarn: (yarn: AddYarnInput) => void;
  updateYarn: (id: string, changes: YarnDetails) => void;
  deleteYarn: (id: string) => void;
  addProject: (project: AddProjectInput) => void;
  deleteProject: (id: string) => void;
  updateProject: (
    id: string,
    changes: Partial<
      Pick<
        KnittingProject,
        'title' | 'patternId' | 'yarnId' | 'status' | 'notes' | 'targetFinishDate'
      >
    >,
  ) => void;
  addProjectMilestone: (
    projectId: string,
    milestone: Omit<ProjectMilestone, 'id'>,
  ) => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function AppDataProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: ReactNode;
}) {
  const [data, setData] = useState<AppData>(emptyAppData);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const key = userId ? appDataStorageKey(userId) : null;
  const isReady = loadedUserId === userId;

  useEffect(() => {
    let cancelled = false;
    setStorageError(null);

    if (!userId || !key) {
      setData(emptyAppData());
      setLoadedUserId(null);
      return () => {
        cancelled = true;
      };
    }

    setLoadedUserId(null);
    loadUserAppData(AsyncStorage, userId)
      .then((saved) => {
        if (!cancelled) {
          setData(saved);
          setLoadedUserId(userId);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setData(emptyAppData());
          setStorageError(
            'Your saved library could not be loaded. Changes will not be saved until this is resolved.',
          );
          setLoadedUserId(userId);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [key, userId]);

  useEffect(() => {
    if (!key || !userId || loadedUserId !== userId || storageError) return;
    void persistUserAppData(AsyncStorage, userId, data, (message) => {
      setStorageError(message);
    });
  }, [data, key, loadedUserId, storageError, userId]);

  const addPattern = useCallback((pattern: AddPatternInput) => {
    setData((current) =>
      reduceAppData(current, {
        type: 'pattern/add',
        pattern: { ...pattern, id: makeId(), createdAt: Date.now() },
      }),
    );
  }, []);

  const deletePattern = useCallback((id: string) => {
    setData((current) => reduceAppData(current, { type: 'pattern/delete', id }));
  }, []);

  const addYarn = useCallback((yarn: AddYarnInput) => {
    setData((current) =>
      reduceAppData(current, {
        type: 'yarn/add',
        yarn: { ...yarn, id: makeId(), createdAt: Date.now() },
      }),
    );
  }, []);

  const updateYarn = useCallback((id: string, changes: YarnDetails) => {
    setData((current) => reduceAppData(current, { type: 'yarn/update', id, changes }));
  }, []);

  const deleteYarn = useCallback((id: string) => {
    setData((current) => reduceAppData(current, { type: 'yarn/delete', id }));
  }, []);

  const addProject = useCallback((project: AddProjectInput) => {
    setData((current) =>
      reduceAppData(current, {
        type: 'project/add',
        project: { ...project, id: makeId(), createdAt: Date.now() },
      }),
    );
  }, []);

  const deleteProject = useCallback((id: string) => {
    setData((current) => reduceAppData(current, { type: 'project/delete', id }));
  }, []);

  const updateProject = useCallback(
    (
      id: string,
      changes: Partial<
        Pick<
          KnittingProject,
          'title' | 'patternId' | 'yarnId' | 'status' | 'notes' | 'targetFinishDate'
        >
      >,
    ) => {
      setData((current) => reduceAppData(current, { type: 'project/update', id, changes }));
    },
    [],
  );

  const addProjectMilestone = useCallback(
    (projectId: string, milestone: Omit<ProjectMilestone, 'id'>) => {
      setData((current) =>
        reduceAppData(current, {
          type: 'project/milestone/add',
          projectId,
          milestone: { ...milestone, id: makeId() },
        }),
      );
    },
    [],
  );

  const value = useMemo(
    () => ({
      ...data,
      isReady,
      storageError,
      addPattern,
      deletePattern,
      addYarn,
      updateYarn,
      deleteYarn,
      addProject,
      deleteProject,
      updateProject,
      addProjectMilestone,
    }),
    [
      data,
      isReady,
      storageError,
      addPattern,
      deletePattern,
      addYarn,
      updateYarn,
      deleteYarn,
      addProject,
      deleteProject,
      updateProject,
      addProjectMilestone,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const value = useContext(AppDataContext);
  if (!value) throw new Error('useAppData must be used inside AppDataProvider.');
  return value;
}
