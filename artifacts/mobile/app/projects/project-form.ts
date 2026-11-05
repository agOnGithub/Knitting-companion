import type { KnittingProject, Pattern, ProjectStatus, Yarn } from '@/context/app-data';
import { isValidCalendarDate } from '../../context/app-data-core.ts';

export interface ProjectFormValues {
  title: string;
  patternId: string;
  yarnId: string;
  status: ProjectStatus;
  notes?: string;
  targetFinishDate?: string;
}

export type AddProjectInput = Omit<KnittingProject, 'id' | 'createdAt'>;
export type ProjectDetailsChanges = Pick<KnittingProject, 'title' | 'patternId' | 'yarnId'> &
  Partial<Pick<KnittingProject, 'notes' | 'targetFinishDate'>>;

export type ProjectFormResult = { ok: true } | { ok: false; error: string };

type ValidProjectDetails =
  | { ok: true; changes: ProjectDetailsChanges }
  | { ok: false; error: string };

function validateProjectDetails(
  values: Pick<
    ProjectFormValues,
    'title' | 'patternId' | 'yarnId' | 'notes' | 'targetFinishDate'
  >,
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
  const targetFinishDate = values.targetFinishDate?.trim();
  if (targetFinishDate && !isValidCalendarDate(targetFinishDate)) {
    return {
      ok: false,
      error: 'Use a valid target finish date in YYYY-MM-DD format.',
    };
  }

  const changes: ProjectDetailsChanges = {
    title,
    patternId: values.patternId,
    yarnId: values.yarnId,
  };
  if (values.notes !== undefined) changes.notes = values.notes.trim();
  if (values.targetFinishDate !== undefined) {
    changes.targetFinishDate = targetFinishDate || null;
  }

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
    targetFinishDate: details.changes.targetFinishDate ?? null,
  });

  return { ok: true };
}

export function updateProjectForm(
  values: Pick<ProjectFormValues, 'title' | 'patternId' | 'yarnId'> &
    Partial<Pick<ProjectFormValues, 'notes' | 'targetFinishDate'>>,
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
  if (!isValidCalendarDate(normalizedDate)) return 'Use a valid date in YYYY-MM-DD format.';
  return null;
}

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatProjectDate(date: string): string {
  if (!isValidCalendarDate(date)) return date;
  const [year, month, day] = date.split('-');
  return `${Number(day)} ${monthNames[Number(month) - 1]} ${year}`;
}
