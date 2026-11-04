import type { KnittingProject, Pattern, ProjectStatus, Yarn } from '@/context/app-data';

export interface ProjectFormValues {
  title: string;
  patternId: string;
  yarnId: string;
  status: ProjectStatus;
}

export type AddProjectInput = Omit<KnittingProject, 'id' | 'createdAt'>;

export type ProjectFormResult = { ok: true } | { ok: false; error: string };

export function submitProjectForm(
  values: ProjectFormValues,
  patterns: Pick<Pattern, 'id'>[],
  yarns: Pick<Yarn, 'id'>[],
  addProject: (project: AddProjectInput) => void,
): ProjectFormResult {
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

  addProject({
    title,
    patternId: values.patternId,
    yarnId: values.yarnId,
    status: values.status,
  });

  return { ok: true };
}
