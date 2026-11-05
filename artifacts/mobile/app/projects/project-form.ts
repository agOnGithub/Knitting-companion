import type { KnittingProject, Pattern, ProjectStatus, Yarn } from '@/context/app-data';

export interface ProjectFormValues {
  title: string;
  patternId: string;
  yarnId: string;
  status: ProjectStatus;
}

export type AddProjectInput = Omit<KnittingProject, 'id' | 'createdAt'>;
export type ProjectDetailsChanges = Pick<
  KnittingProject,
  'title' | 'patternId' | 'yarnId'
>;

export type ProjectFormResult = { ok: true } | { ok: false; error: string };

type ValidProjectDetails =
  | { ok: true; changes: ProjectDetailsChanges }
  | { ok: false; error: string };

function validateProjectDetails(
  values: Pick<ProjectFormValues, 'title' | 'patternId' | 'yarnId'>,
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

  return {
    ok: true,
    changes: {
    title,
    patternId: values.patternId,
    yarnId: values.yarnId,
    },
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

  addProject({ ...details.changes, status: values.status });

  return { ok: true };
}

export function updateProjectForm(
  values: Pick<ProjectFormValues, 'title' | 'patternId' | 'yarnId'>,
  patterns: Pick<Pattern, 'id'>[],
  yarns: Pick<Yarn, 'id'>[],
  updateProject: (changes: ProjectDetailsChanges) => void,
): ProjectFormResult {
  const details = validateProjectDetails(values, patterns, yarns);
  if (!details.ok) return details;

  updateProject(details.changes);

  return { ok: true };
}
