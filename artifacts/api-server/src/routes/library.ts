import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import { db, knittingLibrariesTable } from "@workspace/db";
import {
  GetKnittingLibraryResponse,
  SyncKnittingLibraryBody,
  SyncKnittingLibraryResponse,
  type KnittingLibraryData,
} from "@workspace/api-zod";
import { emptyAppData } from "./library-data";
import { mergeKnittingLibraryData } from "../lib/library-sync";
import { requireUserId } from "./auth";

const router: IRouter = Router();

router.get("/library", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const [record] = await db
    .select()
    .from(knittingLibrariesTable)
    .where(eq(knittingLibrariesTable.userId, userId))
    .limit(1);

  const response = GetKnittingLibraryResponse.parse({
    revision: record?.revision ?? 0,
    data: record?.data ?? emptyAppData(),
  });
  res.json(response);
});

router.put("/library", async (req, res): Promise<void> => {
  const userId = requireUserId(req, res);
  if (!userId) return;

  const parsed = SyncKnittingLibraryBody.safeParse(req.body);
  if (!parsed.success) {
    req.log.warn({ errors: parsed.error.message }, "Rejected invalid knitting library");
    res.status(400).json({ error: "The knitting library data is invalid." });
    return;
  }

  const input = parsed.data;
  const response = await db.transaction(async (transaction) => {
    await transaction
      .insert(knittingLibrariesTable)
      .values({
        userId,
        revision: 0,
        data: emptyAppData() as unknown as Record<string, unknown>,
      })
      .onConflictDoNothing();

    const [record] = await transaction
      .select()
      .from(knittingLibrariesTable)
      .where(eq(knittingLibrariesTable.userId, userId))
      .for("update")
      .limit(1);

    if (!record) throw new Error("Could not lock the knitting library.");

    const currentData = GetKnittingLibraryResponse.shape.data.parse(record.data) as KnittingLibraryData;
    const nextData =
      record.revision === input.baseRevision
        ? input.data
        : mergeKnittingLibraryData(input.baseData, input.data, currentData);

    const [updated] = await transaction
      .update(knittingLibrariesTable)
      .set({
        revision: record.revision + 1,
        data: nextData as unknown as Record<string, unknown>,
        updatedAt: new Date(),
      })
      .where(eq(knittingLibrariesTable.userId, userId))
      .returning({
        revision: knittingLibrariesTable.revision,
        data: knittingLibrariesTable.data,
      });

    return SyncKnittingLibraryResponse.parse(updated);
  });

  res.json(response);
});

export default router;
