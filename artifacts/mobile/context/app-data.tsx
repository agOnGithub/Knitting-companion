import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  useCompletePdfUpload,
  useGetKnittingLibrary,
  useRequestPdfUploadUrl,
  useSyncKnittingLibrary,
} from '@workspace/api-client-react';
import { File } from 'expo-file-system';
import {
  createContext,
  createElement,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  appDataStorageKey,
  appDataEquals,
  emptyAppData,
  loadUserAppData,
  loadUserAppDataSyncBase,
  mergeAppData,
  persistUserAppData,
  reduceAppData,
  saveUserAppDataSyncBase,
  type AppData,
  type KnittingProject,
  type ProjectMilestone,
  type Pattern,
  type ProjectStatus,
  type KeyValueStorage,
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
  syncError: string | null;
  syncStatus: string;
  addPattern: (pattern: AddPatternInput) => Promise<void>;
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
  updateProjectMilestone: (
    projectId: string,
    milestoneId: string,
    changes: Pick<ProjectMilestone, 'title' | 'date'>,
  ) => void;
  deleteProjectMilestone: (projectId: string, milestoneId: string) => void;
}

const AppDataContext = createContext<AppDataContextValue | null>(null);
const MAX_PDF_BYTES = 50 * 1024 * 1024;

function withoutLocalPdfUris(data: AppData): AppData {
  return {
    patterns: data.patterns.map(({ pdfUri: _localUri, ...pattern }) => pattern),
    yarns: data.yarns,
    projects: data.projects,
  };
}

function hasUnbackedPdf(data: AppData): boolean {
  return data.patterns.some(
    (pattern) => pattern.source === 'pdf' && !pattern.pdfObjectPath,
  );
}

function keepLocalPdfUris(remote: AppData, local: AppData): AppData {
  const localPatterns = new Map(local.patterns.map((pattern) => [pattern.id, pattern]));
  return {
    ...remote,
    patterns: remote.patterns.map((pattern) => {
      const localPattern = localPatterns.get(pattern.id);
      return localPattern?.pdfUri
        ? { ...pattern, pdfUri: localPattern.pdfUri }
        : pattern;
    }),
  };
}

function makeId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function AppDataProvider({
  userId,
  children,
  storage: storageAdapter = AsyncStorage,
}: {
  userId: string | null;
  children: ReactNode;
  storage?: KeyValueStorage;
}) {
  const [data, setData] = useState<AppData>(emptyAppData);
  const [loadedUserId, setLoadedUserId] = useState<string | null>(null);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncBase, setSyncBase] = useState<AppData>(emptyAppData);
  const [syncRevision, setSyncRevision] = useState(0);
  const [syncInitializedUserId, setSyncInitializedUserId] = useState<string | null>(null);
  const [syncRetryNonce, setSyncRetryNonce] = useState(0);
  const dataRef = useRef(data);
  const syncBaseRef = useRef<AppData>(emptyAppData());
  const syncRevisionRef = useRef(0);
  const syncInFlightRef = useRef(false);
  const activeUserIdRef = useRef(userId);
  dataRef.current = data;
  activeUserIdRef.current = userId;
  const key = userId ? appDataStorageKey(userId) : null;
  const isReady = loadedUserId === userId;
  const libraryQuery = useGetKnittingLibrary({
    query: {
      enabled: Boolean(userId),
      queryKey: ['knitting-library', userId],
      retry: false,
      refetchInterval: 30_000,
      refetchOnReconnect: true,
    },
  });
  const syncMutation = useSyncKnittingLibrary();
  const syncLibrary = syncMutation.mutateAsync;
  const requestPdfUpload = useRequestPdfUploadUrl();
  const completePdfUpload = useCompletePdfUpload();

  const rememberSyncBase = useCallback((nextBase: AppData) => {
    syncBaseRef.current = nextBase;
    setSyncBase(nextBase);
  }, []);

  const rememberSyncRevision = useCallback((nextRevision: number) => {
    syncRevisionRef.current = nextRevision;
    setSyncRevision(nextRevision);
  }, []);

  const uploadPdf = useCallback(
    async (uri: string, fileName: string): Promise<string> => {
      const file = new File(uri);
      if (!file.exists) {
        throw new Error('This device can no longer access the selected PDF.');
      }
      const size = file.size;
      if (!Number.isSafeInteger(size) || size < 1 || size > MAX_PDF_BYTES) {
        throw new Error('Choose a PDF file that is smaller than 50 MB.');
      }
      if (!fileName.toLowerCase().endsWith('.pdf')) {
        throw new Error('Choose a PDF file to back up this pattern.');
      }

      const upload = await requestPdfUpload.mutateAsync({
        data: { fileName, size, contentType: 'application/pdf' },
      });
      const uploaded = await fetch(upload.uploadURL, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/pdf' },
        body: await file.arrayBuffer(),
      });
      if (!uploaded.ok) {
        throw new Error('The PDF could not be uploaded. Please try again.');
      }
      await completePdfUpload.mutateAsync({
        data: {
          objectPath: upload.objectPath,
          fileName,
          size,
          contentType: 'application/pdf',
        },
      });
      return upload.objectPath;
    },
    [completePdfUpload.mutateAsync, requestPdfUpload.mutateAsync],
  );

  const uploadUnbackedPdfs = useCallback(
    async (library: AppData, forUserId: string): Promise<void> => {
      for (const pattern of library.patterns) {
        if (pattern.source !== 'pdf' || pattern.pdfObjectPath) continue;
        if (!pattern.pdfUri) {
          throw new Error(
            `“${pattern.title}” has no cloud backup or accessible local PDF.`,
          );
        }
        const objectPath = await uploadPdf(
          pattern.pdfUri,
          pattern.pdfName ?? 'Pattern.pdf',
        );
        if (activeUserIdRef.current !== forUserId) return;
        setData((current) => ({
          ...current,
          patterns: current.patterns.map((currentPattern) =>
            currentPattern.id === pattern.id
              ? { ...currentPattern, pdfObjectPath: objectPath }
              : currentPattern,
          ),
        }));
      }
    },
    [uploadPdf],
  );

  useEffect(() => {
    let cancelled = false;
    setStorageError(null);
    setSyncError(null);
    setSyncInitializedUserId(null);
    syncBaseRef.current = emptyAppData();
    syncRevisionRef.current = 0;
    setSyncBase(emptyAppData());
    setSyncRevision(0);

    if (!userId || !key) {
      setData(emptyAppData());
      setLoadedUserId(null);
      return () => {
        cancelled = true;
      };
    }

    setLoadedUserId(null);
    Promise.all([
      loadUserAppData(storageAdapter, userId),
      loadUserAppDataSyncBase(storageAdapter, userId).catch(() => emptyAppData()),
    ])
      .then(([saved, savedBase]) => {
        if (!cancelled) {
          setData(saved);
          syncBaseRef.current = savedBase;
          setSyncBase(savedBase);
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
  }, [key, storageAdapter, userId]);

  useEffect(() => {
    if (!key || !userId || loadedUserId !== userId) return;
    void persistUserAppData(storageAdapter, userId, data, (message) => {
      setStorageError(message);
    });
  }, [data, key, loadedUserId, storageAdapter, userId]);

  useEffect(() => {
    const response = libraryQuery.data;
    if (!userId || loadedUserId !== userId || !response) return;
    const remoteData = response.data as AppData;

    if (syncInitializedUserId !== userId) {
      const merged = mergeAppData(syncBaseRef.current, dataRef.current, remoteData);
      const nextBase = withoutLocalPdfUris(remoteData);
      setData(keepLocalPdfUris(merged, dataRef.current));
      rememberSyncBase(nextBase);
      rememberSyncRevision(response.revision);
      setSyncInitializedUserId(userId);
      void saveUserAppDataSyncBase(storageAdapter, userId, nextBase).catch(() => {
        setSyncError('Your library reached the server, but this device could not save its sync checkpoint.');
      });
      void uploadUnbackedPdfs(merged, userId)
        .then(() => {
          if (activeUserIdRef.current === userId && !hasUnbackedPdf(dataRef.current)) {
            setSyncError(null);
          }
        })
        .catch((error: unknown) => {
          if (activeUserIdRef.current === userId) {
            setSyncError(
              error instanceof Error
                ? `A pattern PDF still needs a backup: ${error.message}`
                : 'A pattern PDF still needs a backup.',
            );
          }
        });
      return;
    }

    if (response.revision <= syncRevisionRef.current || syncInFlightRef.current) return;
    const merged = mergeAppData(syncBaseRef.current, dataRef.current, remoteData);
    const nextBase = withoutLocalPdfUris(remoteData);
    setData(keepLocalPdfUris(merged, dataRef.current));
    rememberSyncBase(nextBase);
    rememberSyncRevision(response.revision);
    void saveUserAppDataSyncBase(storageAdapter, userId, nextBase).catch(() => {
      setSyncError('Your library reached the server, but this device could not save its sync checkpoint.');
    });
  }, [
    libraryQuery.data,
    loadedUserId,
    rememberSyncBase,
    rememberSyncRevision,
    syncInitializedUserId,
    storageAdapter,
    uploadUnbackedPdfs,
    userId,
  ]);

  useEffect(() => {
    if (!userId || loadedUserId !== userId || syncInitializedUserId !== userId) return;
    if (!hasUnbackedPdf(data)) return;
    const retry = setTimeout(() => {
      void uploadUnbackedPdfs(dataRef.current, userId)
        .then(() => {
          if (activeUserIdRef.current === userId && !hasUnbackedPdf(dataRef.current)) {
            setSyncError(null);
          }
        })
        .catch((error: unknown) => {
          if (activeUserIdRef.current === userId) {
            setSyncError(
              error instanceof Error
                ? `A pattern PDF still needs a backup: ${error.message}`
                : 'A pattern PDF still needs a backup.',
            );
          }
        });
    }, 60_000);
    return () => clearTimeout(retry);
  }, [data, loadedUserId, syncInitializedUserId, syncRetryNonce, uploadUnbackedPdfs, userId]);

  useEffect(() => {
    if (libraryQuery.isError && userId && loadedUserId === userId) {
      setSyncError('Your library is saved on this device, but could not connect to your account.');
    }
  }, [libraryQuery.isError, loadedUserId, userId]);

  useEffect(() => {
    if (
      !userId ||
      loadedUserId !== userId ||
      syncInitializedUserId !== userId ||
      hasUnbackedPdf(data) ||
      syncInFlightRef.current
    ) {
      return;
    }

    const outgoing = withoutLocalPdfUris(data);
    const baseAtSchedule = withoutLocalPdfUris(syncBaseRef.current);
    const revisionAtSchedule = syncRevisionRef.current;
    if (appDataEquals(outgoing, withoutLocalPdfUris(syncBase))) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      if (syncInFlightRef.current || activeUserIdRef.current !== userId) return;
      syncInFlightRef.current = true;
      setSyncError(null);
      void syncLibrary({
          data: {
            baseRevision: revisionAtSchedule,
            baseData: baseAtSchedule,
            data: outgoing,
          },
        })
        .then(async (result) => {
          if (cancelled || activeUserIdRef.current !== userId) return;
          const serverData = result.data as AppData;
          const nextBase = withoutLocalPdfUris(serverData);
          const currentData = dataRef.current;
          const reconciled = mergeAppData(
            outgoing,
            withoutLocalPdfUris(currentData),
            serverData,
          );
          rememberSyncBase(nextBase);
          rememberSyncRevision(result.revision);
          setData(keepLocalPdfUris(reconciled, currentData));
          setSyncError(null);
          try {
            await saveUserAppDataSyncBase(storageAdapter, userId, nextBase);
          } catch {
            setSyncError('Your library synced, but this device could not save its sync checkpoint.');
          }
          if (!appDataEquals(reconciled, nextBase)) {
            setSyncRetryNonce((current) => current + 1);
          }
        })
        .catch(() => {
          if (!cancelled && activeUserIdRef.current === userId) {
            setSyncError('Your library is saved on this device, but could not sync yet.');
            setTimeout(() => {
              if (activeUserIdRef.current === userId) {
                setSyncRetryNonce((current) => current + 1);
              }
            }, 10_000);
          }
        })
        .finally(() => {
          syncInFlightRef.current = false;
        });
    }, 450);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [
    data,
    loadedUserId,
    rememberSyncBase,
    rememberSyncRevision,
    syncBase,
    syncLibrary,
    syncInitializedUserId,
    syncRevision,
    syncRetryNonce,
    storageAdapter,
    userId,
  ]);

  const addPattern = useCallback(async (pattern: AddPatternInput) => {
    const pdfObjectPath =
      pattern.source === 'pdf' && pattern.pdfUri
        ? await uploadPdf(pattern.pdfUri, pattern.pdfName ?? 'Pattern.pdf')
        : undefined;
    setData((current) =>
      reduceAppData(current, {
        type: 'pattern/add',
        pattern: {
          ...pattern,
          ...(pdfObjectPath ? { pdfObjectPath } : {}),
          id: makeId(),
          createdAt: Date.now(),
        },
      }),
    );
  }, [uploadPdf]);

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

  const updateProjectMilestone = useCallback(
    (
      projectId: string,
      milestoneId: string,
      changes: Pick<ProjectMilestone, 'title' | 'date'>,
    ) => {
      setData((current) =>
        reduceAppData(current, {
          type: 'project/milestone/update',
          projectId,
          milestoneId,
          changes,
        }),
      );
    },
    [],
  );

  const deleteProjectMilestone = useCallback(
    (projectId: string, milestoneId: string) => {
      setData((current) =>
        reduceAppData(current, {
          type: 'project/milestone/delete',
          projectId,
          milestoneId,
        }),
      );
    },
    [],
  );

  const syncStatus = !userId
    ? 'Sign in to back up your library'
    : !isReady || (!libraryQuery.data && libraryQuery.isLoading)
      ? 'Connecting your account'
      : syncMutation.isPending
        ? 'Syncing your library'
        : syncError
          ? 'Saved on this device · waiting to sync'
          : hasUnbackedPdf(data)
            ? 'Backing up pattern PDFs'
          : syncInitializedUserId === userId &&
              !appDataEquals(withoutLocalPdfUris(data), withoutLocalPdfUris(syncBase))
            ? 'Syncing your library'
            : syncInitializedUserId === userId
              ? 'Backed up to your account'
              : 'Preparing your backup';

  const value = useMemo(
    () => ({
      ...(isReady ? data : emptyAppData()),
      isReady,
      storageError,
      syncError,
      syncStatus,
      addPattern,
      deletePattern,
      addYarn,
      updateYarn,
      deleteYarn,
      addProject,
      deleteProject,
      updateProject,
      addProjectMilestone,
      updateProjectMilestone,
      deleteProjectMilestone,
    }),
    [
      data,
      isReady,
      storageError,
      syncError,
      syncStatus,
      addPattern,
      deletePattern,
      addYarn,
      updateYarn,
      deleteYarn,
      addProject,
      deleteProject,
      updateProject,
      addProjectMilestone,
      updateProjectMilestone,
      deleteProjectMilestone,
    ],
  );

  return createElement(AppDataContext.Provider, { value }, children);
}

export function useAppData(): AppDataContextValue {
  const value = useContext(AppDataContext);
  if (!value) throw new Error('useAppData must be used inside AppDataProvider.');
  return value;
}
