import { integer, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const knittingLibrariesTable = pgTable("knitting_libraries", {
  userId: text("user_id").primaryKey(),
  revision: integer("revision").notNull().default(0),
  data: jsonb("data").notNull().$type<Record<string, unknown>>(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export type KnittingLibraryRecord = typeof knittingLibrariesTable.$inferSelect;
