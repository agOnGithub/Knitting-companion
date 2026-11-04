import type { Yarn } from '@/context/app-data';

export interface YarnFormValues {
  brand: string;
  name: string;
  colourway: string;
  weight: string;
  skeinsInput: string;
  patternId: string;
}

export type AddYarnInput = Omit<Yarn, 'id' | 'createdAt'>;

export type YarnFormResult = { ok: true } | { ok: false; error: string };

export function submitYarnForm(
  values: YarnFormValues,
  saveYarn: (yarn: AddYarnInput) => void,
): YarnFormResult {
  const name = values.name.trim();
  if (!name) {
    return { ok: false, error: 'Add a yarn name or base type.' };
  }

  const skeinsText = values.skeinsInput.trim();
  if (!/^\d+$/.test(skeinsText)) {
    return { ok: false, error: 'Enter at least one skein.' };
  }
  const skeins = Number(skeinsText);
  if (!Number.isSafeInteger(skeins) || skeins < 1) {
    return { ok: false, error: 'Enter at least one skein.' };
  }

  saveYarn({
    brand: values.brand.trim(),
    name,
    colourway: values.colourway.trim(),
    weight: values.weight,
    skeins,
    patternId: values.patternId === 'none' ? null : values.patternId,
  });

  return { ok: true };
}
