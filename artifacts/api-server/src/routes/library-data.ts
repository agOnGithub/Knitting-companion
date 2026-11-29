import type { KnittingLibraryData } from "@workspace/api-zod";

export function emptyAppData(): KnittingLibraryData {
  return { patterns: [], yarns: [], projects: [] };
}
