import type { KnittingProject, Pattern, ProjectStatus, Yarn } from '@/context/app-data';

export interface ProjectFormValues {
  title: string;
  patternId: string;
  yarnId: string;
  status: ProjectStatus;
  notes?: string;
}

export type AddProjectInput = Omit<KnittingProject, 'id' | 'createdAt'>;
export type ProjectDetailsChanges = Pick<KnittingProject, 'title' | 'patternId' | 'yarnId'> &
  Partial<Pick<KnittingProject, 'notes'>>;

export type ProjectFormResult = { ok: true } | { ok: false; error: string };

type ValidProjectDetails =
  | { ok: true; changes: ProjectDetailsChanges }
  | { ok: false; error: string };

function validateProjectDetails(
  values: Pick<ProjectFormValues, 'title' | 'patternId' | 'yarnId' | 'notes'>,
  patterns: Pick<Pattern, 'id'>[],
  yarns: Pick<Yarn, 'id'>[],
): ValidProjectDetails {
  const title = values.title.trim();
  if (!title) {
    return { ok: false, error: 'Add a title for this project.' };
  }
  if (!patterns.some((pattern) => pattern.id === values.patternId)) {
    return { ok: false, error: 'Choose a pattern from your library.' };
  }
  if (!yarns.some((yarn) => yarn.id === values.yarnId)) {
    return { ok: false, error: 'Choose yarn from your inventory.' };
  }

  const changes: ProjectDetailsChanges = {
    title,
    patternId: values.patternId,
    yarnId: values.yarnId,
  };
  if (values.notes !== undefined) changes.notes = values.notes.trim();

  return {
    ok: true,
    changes,
  };
}

export function submitProjectForm(
  values: ProjectFormValues,
  patterns: Pick<Pattern, 'id'>[],
  yarns: Pick<Yarn, 'id'>[],
  addProject: (project: AddProjectInput) => void,
): ProjectFormResult {
  const details = validateProjectDetails(values, patterns, yarns);
  if (!details.ok) return details;

  addProject({
    ...details.changes,
    status: values.status,
    notes: details.changes.notes ?? '',
    milestones: [],
  });

  return { ok: true };
}

export function updateProjectForm(
  values: Pick<ProjectFormValues, 'title' | 'patternId' | 'yarnId'> &
    Partial<Pick<ProjectFormValues, 'notes'>>,
  patterns: Pick<Pattern, 'id'>[],
  yarns: Pick<Yarn, 'id'>[],
  updateProject: (changes: ProjectDetailsChanges) => void,
): ProjectFormResult {
  const details = validateProjectDetails(values, patterns, yarns);
  if (!details.ok) return details;

  updateProject(details.changes);

  return { ok: true };
}

export function milestoneFormError(title: string, date: string): string | null {
  if (!title.trim()) return 'Give this milestone a name.';
  const normalizedDate = date.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(normalizedDate)) {
    return 'Use a valid date in YYYY-MM-DD format.';
  }
  const [year, month, day] = normalizedDate.split('-').map(Number);
  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31) {
    return 'Use a valid date in YYYY-MM-DD format.';
  }
  const parsedDate = new Date(0);
  parsedDate.setUTCFullYear(year, month - 1, day);
  parsedDate.setUTCHours(0, 0, 0, 0);
  if (
    parsedDate.getUTCFullYear() !== year ||
    parsedDate.getUTCMonth() !== month - 1 ||
    parsedDate.getUTCDate() !== day
  ) {
    return 'Use a valid date in YYYY-MM-DD format.';
  }
  return null;
}
