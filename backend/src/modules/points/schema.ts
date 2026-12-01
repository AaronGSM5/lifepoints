import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

import { users } from "../auth/schema.js";

export const pointKind = pgEnum("point_kind", ["task_completed", "quest_reward", "spend", "adjustment"]);

export type PointBreakdown = Readonly<Record<string, unknown>>;

// Das Punkte-Ledger: jede Gutschrift und Ausgabe ist eine neue Zeile, die nie geändert wird
// (ein Trigger in der Migration verbietet UPDATE). Nur das Modul points schreibt hier.
export const pointTransactions = pgTable(
  "point_transactions",
  {
    id: uuid().primaryKey(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    amount: integer().notNull(),
    kind: pointKind().notNull(),
    // Bezug, z. B. die Run-ID oder die Quest-ID
    refId: text(),
    // Verhindert doppelte Buchungen, z. B. „run:<runId>“ beim wiederholten Sync
    idempotencyKey: text().notNull().unique(),
    breakdown: jsonb().$type<PointBreakdown>(),
    // Fachlicher Zeitpunkt (z. B. completed_at des Runs), nicht der Sync-Zeitpunkt
    occurredAt: timestamp({ withTimezone: true }).notNull(),
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow()
  },
  (t) => [
    check("point_transactions_amount_not_zero", sql`${t.amount} <> 0`),
    index("point_transactions_user_idx").on(t.userId, t.id)
  ]
);
