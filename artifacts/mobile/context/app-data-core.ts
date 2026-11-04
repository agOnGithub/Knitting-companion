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
  | {
      type: 'project/update';
      id: string;
      changes: Partial<Pick<KnittingProject, 'title' | 'patternId' | 'yarnId' | 'status'>>;
    };

export function emptyAppData(): AppData {
  return { patterns: [], yarns: [], projects: [] };
}

export function appDataStorageKey(userId: string): string {
  return `knit-companion:v1:${userId}`;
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
  return {
    patterns: value.patterns as Pattern[],
    yarns: value.yarns as Yarn[],
    projects: value.projects as KnittingProject[],
  };
}

export async function loadUserAppData(
  storage: KeyValueStorage,
  userId: string,
): Promise<AppData> {
  return parseAppData(await storage.getItem(appDataStorageKey(userId)));
}

export async function saveUserAppData(
  storage: KeyValueStorage,
  userId: string,
  data: AppData,
): Promise<void> {
  await storage.setItem(appDataStorageKey(userId), JSON.stringify(data));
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
    case 'project/update':
      return {
        ...data,
        projects: data.projects.map((project) =>
          project.id === action.id ? { ...project, ...action.changes } : project,
        ),
      };
  }
}
