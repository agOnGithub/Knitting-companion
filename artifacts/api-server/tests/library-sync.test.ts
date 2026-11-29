import assert from "node:assert/strict";
import test from "node:test";
import type { KnittingLibraryData } from "@workspace/api-zod";
import { mergeKnittingLibraryData } from "../src/lib/library-sync";

function sampleLibrary(): KnittingLibraryData {
  return {
    patterns: [
      {
        id: "pattern-1",
        title: "Weekend Cardigan",
        designer: "A. Maker",
        source: "ravelry",
        ravelryUrl: "https://www.ravelry.com/patterns/library/weekend-cardigan",
        createdAt: 10,
      },
    ],
    yarns: [
      {
        id: "yarn-1",
        brand: "North Wool",
        name: "Merino DK",
        colourway: "Moss",
        weight: "DK",
        skeins: 4,
        patternId: "pattern-1",
        createdAt: 20,
      },
    ],
    projects: [
      {
        id: "project-1",
        title: "Green cardigan",
        patternId: "pattern-1",
        yarnId: "yarn-1",
        status: "in_progress",
        targetFinishDate: null,
        notes: "",
        milestones: [],
        createdAt: 30,
      },
    ],
  };
}

test("server sync merges independent edits and additions from both devices", () => {
  const base = sampleLibrary();
  const incoming: KnittingLibraryData = {
    ...base,
    projects: [{ ...base.projects[0], status: "on_hold" }],
  };
  const current: KnittingLibraryData = {
    ...base,
    patterns: [
      ...base.patterns,
      {
        id: "pattern-2",
        title: "Ribbed Hat",
        designer: "",
        source: "ravelry",
        ravelryUrl: "https://www.ravelry.com/patterns/library/ribbed-hat",
        createdAt: 40,
      },
    ],
    yarns: [{ ...base.yarns[0], skeins: 5 }],
    projects: [{ ...base.projects[0], notes: "Use a longer cable." }],
  };

  const merged = mergeKnittingLibraryData(base, incoming, current);

  assert.equal(merged.projects[0].status, "on_hold");
  assert.equal(merged.projects[0].notes, "Use a longer cable.");
  assert.equal(merged.yarns[0].skeins, 5);
  assert.deepEqual(merged.patterns.map((pattern) => pattern.id), ["pattern-2", "pattern-1"]);
});

test("server sync keeps a remote edit when it races with a local deletion", () => {
  const base = sampleLibrary();
  const incoming: KnittingLibraryData = {
    ...base,
    patterns: [],
  };
  const current: KnittingLibraryData = {
    ...base,
    patterns: [{ ...base.patterns[0], title: "Revised Cardigan" }],
  };

  const merged = mergeKnittingLibraryData(base, incoming, current);

  assert.equal(merged.patterns[0].title, "Revised Cardigan");
});
