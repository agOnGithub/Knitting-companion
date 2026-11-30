export type ProjectStatus = 'new' | 'in_progress' | 'on_hold' | 'finished';

export interface ProjectMilestone {
  id: string;
  title: string;
  date: string;
}

export interface Pattern {
  id: string;
  title: string;
  designer: string;
  source: 'pdf' | 'ravelry';
  pdfUri?: string;
  pdfName?: string;
  pdfObjectPath?: string;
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

export type YarnDetails = Pick<
  Yarn,
  'brand' | 'name' | 'colourway' | 'weight' | 'skeins' | 'patternId'
>;

export interface KnittingProject {
  id: string;
  title: string;
  patternId: string | null;
  yarnId: string | null;
  status: ProjectStatus;
  targetFinishDate: string | null;
  notes: string;
  milestones: ProjectMilestone[];
  createdAt: number;
}

export interface AppData {
  patterns: Pattern[];
  yarns: Yarn[];
  projects: KnittingProject[];
}

export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
}

export type AppDataAction =
  | { type: 'pattern/add'; pattern: Pattern }
  | { type: 'pattern/delete'; id: string }
  | { type: 'yarn/add'; yarn: Yarn }
  | { type: 'yarn/update'; id: string; changes: YarnDetails }
  | { type: 'yarn/delete'; id: string }
  | { type: 'project/add'; project: KnittingProject }
  | { type: 'project/delete'; id: string }
  | {
      type: 'project/update';
      id: string;
      changes: Partial<
        Pick<
          KnittingProject,
          'title' | 'patternId' | 'yarnId' | 'status' | 'notes' | 'targetFinishDate'
        >
      >;
    }
  | {
      type: 'project/milestone/add';
      projectId: string;
      milestone: ProjectMilestone;
    }
  | {
      type: 'project/milestone/update';
      projectId: string;
      milestoneId: string;
      changes: Pick<ProjectMilestone, 'title' | 'date'>;
    }
  | {
      type: 'project/milestone/delete';
      projectId: string;
      milestoneId: string;
    };

export function emptyAppData(): AppData {
  return { patterns: [], yarns: [], projects: [] };
}

export function appDataStorageKey(userId: string): string {
  return `knit-companion:v1:${userId}`;
}

export function appDataSyncBaseStorageKey(userId: string): string {
  return `${appDataStorageKey(userId)}:sync-base`;
}

export function isValidCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) return false;

  const parsedDate = new Date(0);
  parsedDate.setUTCFullYear(year, month - 1, day);
  parsedDate.setUTCHours(0, 0, 0, 0);
  return (
    parsedDate.getUTCFullYear() === year &&
    parsedDate.getUTCMonth() === month - 1 &&
    parsedDate.getUTCDate() === day
  );
}

export function parseAppData(raw: string | null): AppData {
  if (!raw) return emptyAppData();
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
  const yarns = value.yarns.map((savedYarn) => {
    if (!isSavedYarn(savedYarn)) {
      throw new Error('Saved yarn records have an unexpected format.');
    }
    return savedYarn;
  });
  const projects = value.projects.map((savedProject) => {
    if (!savedProject || typeof savedProject !== 'object') {
      throw new Error('Saved project details have an unexpected format.');
    }
    const project = savedProject as Partial<KnittingProject>;
    const notes = project.notes === undefined ? '' : project.notes;
    const milestones = project.milestones === undefined ? [] : project.milestones;
    const targetFinishDate =
      project.targetFinishDate === undefined ? null : project.targetFinishDate;
    if (
      typeof notes !== 'string' ||
      !Array.isArray(milestones) ||
      !milestones.every(isProjectMilestone) ||
      (targetFinishDate !== null &&
        (typeof targetFinishDate !== 'string' || !isValidCalendarDate(targetFinishDate)))
    ) {
      throw new Error('Saved project details have an unexpected format.');
    }
    return { ...project, notes, milestones, targetFinishDate } as KnittingProject;
  });
  return {
    patterns: value.patterns as Pattern[],
    yarns,
    projects,
  };
}

function isSavedYarn(value: unknown): value is Yarn {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const yarn = value as Partial<Yarn>;
  return (
    typeof yarn.id === 'string' &&
    yarn.id.trim().length > 0 &&
    typeof yarn.brand === 'string' &&
    typeof yarn.name === 'string' &&
    yarn.name.trim().length > 0 &&
    typeof yarn.colourway === 'string' &&
    typeof yarn.weight === 'string' &&
    yarn.weight.trim().length > 0 &&
    typeof yarn.skeins === 'number' &&
    Number.isSafeInteger(yarn.skeins) &&
    yarn.skeins >= 1 &&
    (yarn.patternId === null ||
      (typeof yarn.patternId === 'string' && yarn.patternId.trim().length > 0)) &&
    typeof yarn.createdAt === 'number' &&
    Number.isFinite(yarn.createdAt)
  );
}

function isProjectMilestone(value: unknown): value is ProjectMilestone {
  if (!value || typeof value !== 'object') return false;
  const milestone = value as Partial<ProjectMilestone>;
  return (
    typeof milestone.id === 'string' &&
    typeof milestone.title === 'string' &&
    typeof milestone.date === 'string'
  );
}

export async function loadUserAppData(
  storage: KeyValueStorage,
  userId: string,
): Promise<AppData> {
  return parseAppData(await storage.getItem(appDataStorageKey(userId)));
}

export async function loadUserAppDataSyncBase(
  storage: KeyValueStorage,
  userId: string,
): Promise<AppData> {
  return parseAppData(await storage.getItem(appDataSyncBaseStorageKey(userId)));
}

export async function saveUserAppData(
  storage: KeyValueStorage,
  userId: string,
  data: AppData,
): Promise<void> {
  await storage.setItem(appDataStorageKey(userId), JSON.stringify(data));
}

export async function saveUserAppDataSyncBase(
  storage: KeyValueStorage,
  userId: string,
  data: AppData,
): Promise<void> {
  await storage.setItem(appDataSyncBaseStorageKey(userId), JSON.stringify(data));
}

export function mergeAppData(base: AppData, local: AppData, remote: AppData): AppData {
  return {
    patterns: mergeCreatedRecords(base.patterns, local.patterns, remote.patterns),
    yarns: mergeCreatedRecords(base.yarns, local.yarns, remote.yarns),
    projects: mergeCreatedRecords(base.projects, local.projects, remote.projects),
  };
}

function mergeCreatedRecords<T extends { id: string; createdAt: number }>(
  baseRecords: T[],
  localRecords: T[],
  remoteRecords: T[],
): T[] {
  return mergeRecords(baseRecords, localRecords, remoteRecords).sort(
    (left, right) => right.createdAt - left.createdAt,
  );
}

export function appDataEquals(left: AppData, right: AppData): boolean {
  return isEqual(left, right);
}

function mergeRecords<T extends { id: string }>(
  baseRecords: T[],
  localRecords: T[],
  remoteRecords: T[],
): T[] {
  const baseById = new Map(baseRecords.map((record) => [record.id, record]));
  const localById = new Map(localRecords.map((record) => [record.id, record]));
  const remoteById = new Map(remoteRecords.map((record) => [record.id, record]));
  const ids = new Set([...baseById.keys(), ...localById.keys(), ...remoteById.keys()]);
  const merged: T[] = [];

  for (const id of ids) {
    const baseRecord = baseById.get(id);
    const localRecord = localById.get(id);
    const remoteRecord = remoteById.get(id);
    const result = mergeValue(baseRecord, localRecord, remoteRecord);
    if (result && typeof result === 'object' && !Array.isArray(result)) {
      merged.push(result as T);
    }
  }

  return merged;
}

function mergeValue(base: unknown, local: unknown, remote: unknown): unknown {
  if (base !== undefined && local === undefined) {
    return remote === undefined || isEqual(remote, base) ? undefined : remote;
  }
  if (base !== undefined && remote === undefined) {
    return local === undefined || isEqual(local, base) ? undefined : local;
  }
  if (isEqual(local, base)) return remote;
  if (isEqual(remote, base) || isEqual(local, remote)) return local;

  if (Array.isArray(base) && Array.isArray(local) && Array.isArray(remote)) {
    if (
      [...base, ...local, ...remote].every(
        (item) => item && typeof item === 'object' && 'id' in item,
      )
    ) {
      return mergeRecords(
        base as Array<{ id: string }>,
        local as Array<{ id: string }>,
        remote as Array<{ id: string }>,
      );
    }
    return local;
  }

  if (isPlainObject(base) && isPlainObject(local) && isPlainObject(remote)) {
    const result: Record<string, unknown> = {};
    const keys = new Set([
      ...Object.keys(base),
      ...Object.keys(local),
      ...Object.keys(remote),
    ]);
    for (const key of keys) {
      const value = mergeValue(base[key], local[key], remote[key]);
      if (value !== undefined) result[key] = value;
    }
    return result;
  }

  // Same-field concurrent edits use the most recently submitted local value.
  return local;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function isEqual(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (Array.isArray(left) && Array.isArray(right)) {
    return (
      left.length === right.length &&
      left.every((value, index) => isEqual(value, right[index]))
    );
  }
  if (isPlainObject(left) && isPlainObject(right)) {
    const leftKeys = Object.keys(left).sort();
    const rightKeys = Object.keys(right).sort();
    return (
      leftKeys.length === rightKeys.length &&
      leftKeys.every(
        (key, index) => key === rightKeys[index] && isEqual(left[key], right[key]),
      )
    );
  }
  return false;
}

export const APP_DATA_SAVE_ERROR =
  'Your latest changes could not be saved on this device. Please check available storage.';

export async function persistUserAppData(
  storage: KeyValueStorage,
  userId: string,
  data: AppData,
  reportWriteError: (message: string) => void,
): Promise<void> {
  try {
    await saveUserAppData(storage, userId, data);
  } catch {
    reportWriteError(APP_DATA_SAVE_ERROR);
  }
}

export function reduceAppData(data: AppData, action: AppDataAction): AppData {
  switch (action.type) {
    case 'pattern/add':
      return { ...data, patterns: [action.pattern, ...data.patterns] };
    case 'pattern/delete':
      return {
        patterns: data.patterns.filter((pattern) => pattern.id !== action.id),
        yarns: data.yarns.map((yarn) =>
          yarn.patternId === action.id ? { ...yarn, patternId: null } : yarn,
        ),
        projects: data.projects.map((project) =>
          project.patternId === action.id ? { ...project, patternId: null } : project,
        ),
      };
    case 'yarn/add':
      return { ...data, yarns: [action.yarn, ...data.yarns] };
    case 'yarn/update':
      return {
        ...data,
        yarns: data.yarns.map((yarn) =>
          yarn.id === action.id ? { ...yarn, ...action.changes } : yarn,
        ),
      };
    case 'yarn/delete':
      return {
        patterns: data.patterns,
        yarns: data.yarns.filter((yarn) => yarn.id !== action.id),
        projects: data.projects.map((project) =>
          project.yarnId === action.id ? { ...project, yarnId: null } : project,
        ),
      };
    case 'project/add':
      return { ...data, projects: [action.project, ...data.projects] };
    case 'project/delete':
      return {
        ...data,
        projects: data.projects.filter((project) => project.id !== action.id),
      };
    case 'project/update':
      return {
        ...data,
        projects: data.projects.map((project) =>
          project.id === action.id ? { ...project, ...action.changes } : project,
        ),
      };
    case 'project/milestone/add':
      return {
        ...data,
        projects: data.projects.map((project) =>
          project.id === action.projectId
            ? { ...project, milestones: [...project.milestones, action.milestone] }
            : project,
        ),
      };
    case 'project/milestone/update':
      return {
        ...data,
        projects: data.projects.map((project) =>
          project.id === action.projectId
            ? {
                ...project,
                milestones: project.milestones.map((milestone) =>
                  milestone.id === action.milestoneId
                    ? { ...milestone, ...action.changes }
                    : milestone,
                ),
              }
            : project,
        ),
      };
    case 'project/milestone/delete':
      return {
        ...data,
        projects: data.projects.map((project) =>
          project.id === action.projectId
            ? {
                ...project,
                milestones: project.milestones.filter(
                  (milestone) => milestone.id !== action.milestoneId,
                ),
              }
            : project,
        ),
      };
  }
}
