import type { KnittingLibraryData } from "@workspace/api-zod";

export function mergeKnittingLibraryData(
  base: KnittingLibraryData,
  incoming: KnittingLibraryData,
  current: KnittingLibraryData,
): KnittingLibraryData {
  return {
    patterns: mergeCreatedRecords(base.patterns, incoming.patterns, current.patterns),
    yarns: mergeCreatedRecords(base.yarns, incoming.yarns, current.yarns),
    projects: mergeCreatedRecords(base.projects, incoming.projects, current.projects),
  };
}

function mergeCreatedRecords<T extends { id: string; createdAt: number }>(
  baseRecords: T[],
  incomingRecords: T[],
  currentRecords: T[],
): T[] {
  return mergeRecords(baseRecords, incomingRecords, currentRecords).sort(
    (left, right) => right.createdAt - left.createdAt,
  );
}

function mergeRecords<T extends { id: string }>(
  baseRecords: T[],
  incomingRecords: T[],
  currentRecords: T[],
): T[] {
  const baseById = new Map(baseRecords.map((record) => [record.id, record]));
  const incomingById = new Map(incomingRecords.map((record) => [record.id, record]));
  const currentById = new Map(currentRecords.map((record) => [record.id, record]));
  const ids = new Set([
    ...baseById.keys(),
    ...incomingById.keys(),
    ...currentById.keys(),
  ]);
  const merged: T[] = [];

  for (const id of ids) {
    const result = mergeValue(
      baseById.get(id),
      incomingById.get(id),
      currentById.get(id),
    );
    if (result && typeof result === "object" && !Array.isArray(result)) {
      merged.push(result as T);
    }
  }

  return merged;
}

function mergeValue(base: unknown, incoming: unknown, current: unknown): unknown {
  if (base !== undefined && incoming === undefined) {
    return current === undefined || isEqual(current, base) ? undefined : current;
  }
  if (base !== undefined && current === undefined) {
    return incoming === undefined || isEqual(incoming, base) ? undefined : incoming;
  }
  if (isEqual(incoming, base)) return current;
  if (isEqual(current, base) || isEqual(incoming, current)) return incoming;

  if (Array.isArray(base) && Array.isArray(incoming) && Array.isArray(current)) {
    if (
      [...base, ...incoming, ...current].every(
        (item) => item && typeof item === "object" && "id" in item,
      )
    ) {
      return mergeRecords(
        base as Array<{ id: string }>,
        incoming as Array<{ id: string }>,
        current as Array<{ id: string }>,
      );
    }
    return incoming;
  }

  if (isPlainObject(base) && isPlainObject(incoming) && isPlainObject(current)) {
    const result: Record<string, unknown> = {};
    const keys = new Set([
      ...Object.keys(base),
      ...Object.keys(incoming),
      ...Object.keys(current),
    ]);
    for (const key of keys) {
      const value = mergeValue(base[key], incoming[key], current[key]);
      if (value !== undefined) result[key] = value;
    }
    return result;
  }

  // Concurrent edits to the same field use the most recently submitted value.
  return incoming;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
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
        (key, index) =>
          key === rightKeys[index] && isEqual(left[key], right[key]),
      )
    );
  }
  return false;
}
