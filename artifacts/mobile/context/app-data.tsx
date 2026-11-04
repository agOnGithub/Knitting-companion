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

export type ProjectStatus = 'new' | 'in_progress' | 'on_hold' | 'finished';

export interface Pattern {
  id: string;
  title: string;
  designer: string;
  source: 'pdf' | 'ravelry';
  pdfUri?: string;
  pdfName?: string;
  ravelryUrl?: string;
  createdAt: number;
}

export interface Yarn {
  id: string;
  brand: string;
  name: string;
  colourway: string;
  weight: string;
  skeins: number;
  patternId: string | null;
  createdAt: number;
}

export interface KnittingProject {
  id: string;
  title: string;
  patternId: string | null;
  yarnId: string | null;
  status: ProjectStatus;
  createdAt: number;
}

interface AppData {
  patterns: Pattern[];
  yarns: Yarn[];
  projects: KnittingProject[];
}

interface AddPatternInput extends Omit<Pattern, 'id' | 'createdAt'> {}
interface AddYarnInput extends Omit<Yarn, 'id' | 'createdAt'> {}
interface AddProjectInput extends Omit<KnittingProject, 'id' | 'createdAt'> {}

interface AppDataContextValue extends AppData {
  isReady: boolean;
  storageError: string | null;
  addPattern: (pattern: AddPatternInput) => void;
  deletePattern: (id: string) => void;
  addYarn: (yarn: AddYarnInput) => void;
  deleteYarn: (id: string) => void;
  addProject: (project: AddProjectInput) => void;
  updateProject: (
    id: string,
    changes: Partial<
      Pick<KnittingProject, 'title' | 'patternId' | 'yarnId' | 'status'>
    >,
  ) => void;
}

const emptyData: AppData = { patterns: [], yarns: [], projects: [] };
const AppDataContext = createContext<AppDataContextValue | null>(null);

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

function readData(raw: string | null): AppData {
  if (!raw) return { patterns: [], yarns: [], projects: [] };
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Saved knitting data could not be read.');
  }
  const value = parsed as Partial<AppData>;
  if (
    !Array.isArray(value.patterns) ||
    !Array.isArray(value.yarns) ||
    !Array.isArray(value.projects)
  ) {
    throw new Error('Saved knitting data has an unexpected format.');
  }
  return {
    patterns: value.patterns as Pattern[],
    yarns: value.yarns as Yarn[],
    projects: value.projects as KnittingProject[],
  };
}

export function AppDataProvider({
  userId,
  children,
}: {
  userId: string | null;
  children: ReactNode;
}) {
  const [data, setData] = useState<AppData>(emptyData);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const key = userId ? `knit-companion:v1:${userId}` : null;
  const isReady = loadedUserId === userId;

  useEffect(() => {
    let cancelled = false;
    setStorageError(null);

    if (!userId || !key) {
      setData(emptyData);
      setLoadedUserId(null);
      return () => {
        cancelled = true;
      };
    }

    setLoadedUserId(null);
    AsyncStorage.getItem(key)
      .then((raw) => readData(raw))
      .then((saved) => {
        if (!cancelled) {
          setData(saved);
          setLoadedUserId(userId);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setData(emptyData);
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
    if (!key || loadedUserId !== userId || storageError) return;
    AsyncStorage.setItem(key, JSON.stringify(data)).catch(() => {
      setStorageError(
        'Your latest changes could not be saved on this device. Please check available storage.',
      );
    });
  }, [data, key, loadedUserId, storageError, userId]);

  const addPattern = useCallback((pattern: AddPatternInput) => {
    setData((current) => ({
      ...current,
      patterns: [{ ...pattern, id: makeId(), createdAt: Date.now() }, ...current.patterns],
    }));
  }, []);

  const deletePattern = useCallback((id: string) => {
    setData((current) => ({
      patterns: current.patterns.filter((pattern) => pattern.id !== id),
      yarns: current.yarns.map((yarn) =>
        yarn.patternId === id ? { ...yarn, patternId: null } : yarn,
      ),
      projects: current.projects.map((project) =>
        project.patternId === id ? { ...project, patternId: null } : project,
      ),
    }));
  }, []);

  const addYarn = useCallback((yarn: AddYarnInput) => {
    setData((current) => ({
      ...current,
      yarns: [{ ...yarn, id: makeId(), createdAt: Date.now() }, ...current.yarns],
    }));
  }, []);

  const deleteYarn = useCallback((id: string) => {
    setData((current) => ({
      patterns: current.patterns,
      yarns: current.yarns.filter((yarn) => yarn.id !== id),
      projects: current.projects.map((project) =>
        project.yarnId === id ? { ...project, yarnId: null } : project,
      ),
    }));
  }, []);

  const addProject = useCallback((project: AddProjectInput) => {
    setData((current) => ({
      ...current,
      projects: [{ ...project, id: makeId(), createdAt: Date.now() }, ...current.projects],
    }));
  }, []);

  const updateProject = useCallback(
    (
      id: string,
      changes: Partial<
        Pick<KnittingProject, 'title' | 'patternId' | 'yarnId' | 'status'>
      >,
    ) => {
      setData((current) => ({
        ...current,
        projects: current.projects.map((project) =>
          project.id === id ? { ...project, ...changes } : project,
        ),
      }));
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
      deleteYarn,
      addProject,
      updateProject,
    }),
    [
      data,
      isReady,
      storageError,
      addPattern,
      deletePattern,
      addYarn,
      deleteYarn,
      addProject,
      updateProject,
    ],
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
}

export function useAppData(): AppDataContextValue {
  const value = useContext(AppDataContext);
  if (!value) throw new Error('useAppData must be used inside AppDataProvider.');
  return value;
}
