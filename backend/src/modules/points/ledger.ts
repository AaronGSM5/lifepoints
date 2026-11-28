import { and, desc, eq, gte, inArray, lt, sql } from "drizzle-orm";

import type { Db, Tx } from "../../db/client.js";
import { newId } from "../../lib/ids.js";
import { err, ok, type Result } from "../../lib/result.js";
import { users } from "../auth/schema.js";
import { type PointBreakdown, pointTransactions } from "./schema.js";

export type Balance = {
  readonly lifepoints: number;
  readonly totalEarnedLifepoints: number;
  readonly seasonLifepoints: number;
};

export type CreditInput = {
  readonly userId: string;
  readonly amount: number;
  readonly kind: "task_completed" | "quest_reward" | "adjustment";
  readonly refId: string | null;
  readonly idempotencyKey: string;
  readonly breakdown: PointBreakdown | null;
  readonly occurredAt: Date;
};

export type Credited = { readonly transactionId: string; readonly balance: Balance };

const balanceColumns = {
  lifepoints: users.lifepoints,
  totalEarnedLifepoints: users.totalEarnedLifepoints,
  seasonLifepoints: users.seasonLifepoints
};

// Gutschrift: neue Ledger-Zeile und Summen am User in derselben Transaktion.
// Ein bereits gebuchter idempotency_key ergibt „duplicate“ statt doppelter Punkte.
export const credit = async (tx: Tx, input: CreditInput): Promise<Result<Credited, "duplicate" | "invalid_amount">> => {
  if (!Number.isInteger(input.amount) || input.amount <= 0) return err("invalid_amount");
  const [row] = await tx
    .insert(pointTransactions)
    .values({ id: newId(), ...input })
    .onConflictDoNothing({ target: pointTransactions.idempotencyKey })
    .returning({ id: pointTransactions.id });
  if (!row) return err("duplicate");
  const [balance] = await tx
    .update(users)
    .set({
      lifepoints: sql`${users.lifepoints} + ${input.amount}`,
      totalEarnedLifepoints: sql`${users.totalEarnedLifepoints} + ${input.amount}`,
      seasonLifepoints: sql`${users.seasonLifepoints} + ${input.amount}`
    })
    .where(eq(users.id, input.userId))
    .returning(balanceColumns);
  if (!balance) throw new Error(`User ${input.userId} nicht gefunden`);
  return ok({ transactionId: row.id, balance });
};

export type SpendInput = {
  readonly userId: string;
  readonly amount: number;
  readonly refId: string | null;
  readonly idempotencyKey: string;
  readonly breakdown: PointBreakdown | null;
};

// Ausgabe ohne Minusstand: die bedingte Aktualisierung trifft keine Zeile, wenn das Guthaben nicht reicht.
// So können zwei gleichzeitige Käufe nie mehr ausgeben, als da ist. (Shop folgt nach dem MVP.)
export const spend = async (
  tx: Tx,
  input: SpendInput
): Promise<Result<Credited, "insufficient_funds" | "duplicate" | "invalid_amount">> => {
  if (!Number.isInteger(input.amount) || input.amount <= 0) return err("invalid_amount");
  if ((await existingKeys(tx, [input.idempotencyKey])).size > 0) return err("duplicate");
  const [balance] = await tx
    .update(users)
    .set({ lifepoints: sql`${users.lifepoints} - ${input.amount}` })
    .where(and(eq(users.id, input.userId), gte(users.lifepoints, input.amount)))
    .returning(balanceColumns);
  if (!balance) return err("insufficient_funds");
  // Ein gleichzeitiger Doppel-Request scheitert hier am Unique-Index und rollt die ganze Transaktion zurück.
  const [row] = await tx
    .insert(pointTransactions)
    .values({
      id: newId(),
      userId: input.userId,
      amount: -input.amount,
      kind: "spend",
      refId: input.refId,
      idempotencyKey: input.idempotencyKey,
      breakdown: input.breakdown,
      occurredAt: new Date()
    })
    .returning({ id: pointTransactions.id });
  return ok({ transactionId: row!.id, balance });
};

export const getBalance = async (db: Db, userId: string): Promise<Balance | null> => {
  const [row] = await db.select(balanceColumns).from(users).where(eq(users.id, userId));
  return row ?? null;
};

export const existingKeys = async (db: Db, keys: readonly string[]): Promise<ReadonlySet<string>> => {
  if (keys.length === 0) return new Set();
  const rows = await db
    .select({ key: pointTransactions.idempotencyKey })
    .from(pointTransactions)
    .where(inArray(pointTransactions.idempotencyKey, [...keys]));
  return new Set(rows.map((r) => r.key));
};

export type LedgerEntry = {
  readonly id: string;
  readonly amount: number;
  readonly kind: "task_completed" | "quest_reward" | "spend" | "adjustment";
  readonly refId: string | null;
  readonly breakdown: PointBreakdown | null;
  readonly occurredAt: Date;
};

export const listTransactions = async (
  db: Db,
  userId: string,
  page: { readonly cursor?: string | undefined; readonly limit: number }
): Promise<readonly LedgerEntry[]> =>
  db
    .select({
      id: pointTransactions.id,
      amount: pointTransactions.amount,
      kind: pointTransactions.kind,
      refId: pointTransactions.refId,
      breakdown: pointTransactions.breakdown,
      occurredAt: pointTransactions.occurredAt
    })
    .from(pointTransactions)
    .where(and(eq(pointTransactions.userId, userId), page.cursor ? lt(pointTransactions.id, page.cursor) : undefined))
    .orderBy(desc(pointTransactions.id))
    .limit(page.limit + 1);

// Summen jederzeit aus dem Ledger neu berechnen (Kontrolle bei Abweichungen).
export const recomputeBalance = async (tx: Tx, userId: string): Promise<Balance> => {
  const [sums] = await tx
    .select({
      lifepoints: sql<number>`coalesce(sum(${pointTransactions.amount}), 0)::int`,
      totalEarnedLifepoints: sql<number>`coalesce(sum(${pointTransactions.amount}) filter (where ${pointTransactions.amount} > 0), 0)::int`
    })
    .from(pointTransactions)
    .where(eq(pointTransactions.userId, userId));
  const [balance] = await tx
    .update(users)
    .set({ lifepoints: sums?.lifepoints ?? 0, totalEarnedLifepoints: sums?.totalEarnedLifepoints ?? 0 })
    .where(eq(users.id, userId))
    .returning(balanceColumns);
  if (!balance) throw new Error(`User ${userId} nicht gefunden`);
  return balance;
};

// Serialisiert alle punkterelevanten Vorgänge eines Users (Tageslimits, Quest-Einlösung) innerhalb der Transaktion.
export const lockAccount = async (tx: Tx, userId: string): Promise<void> => {
  await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
};
