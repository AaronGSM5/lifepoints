import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";

import * as schema from "./schema.js";

export type Schema = typeof schema;
// Db ist entweder der Pool-basierte Client oder ein an eine Transaktion gebundener Client (Tx).
// Funktionen mit Seiteneffekten bekommen ihn als Parameter.
export type Db = NodePgDatabase<Schema>;
export type Tx = Db;

// Rohe SQL-Ausführung auf derselben Verbindung, z. B. damit pg-boss Jobs in der laufenden Transaktion anlegt (Outbox).
export type SqlExecutor = { executeSql: (text: string, values?: unknown[]) => Promise<{ rows: unknown[] }> };

export type Database = {
  readonly pool: pg.Pool;
  readonly db: Db;
};

const forClient = (client: pg.Pool | pg.PoolClient): Db => drizzle({ client, schema, casing: "snake_case" });

export const createDatabase = (connectionString: string, max = 10): Database => {
  const pool = new pg.Pool({ connectionString, max });
  return { pool, db: forClient(pool) };
};

// Führt `fn` in einer Transaktion aus. `sql` erlaubt anderen Bibliotheken (pg-boss), dieselbe Transaktion zu nutzen.
export const withTransaction = async <T>(
  database: Database,
  fn: (tx: Tx, sql: SqlExecutor) => Promise<T>
): Promise<T> => {
  const client = await database.pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(forClient(client), {
      executeSql: async (text, values) => {
        const res = await client.query(text, values);
        return { rows: res.rows };
      }
    });
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    client.release();
  }
};

// Wie withTransaction, rollt aber auch zurück, wenn `fn` einen erwartbaren Fehler ({ ok: false }) zurückgibt.
export const withResultTransaction = async <R extends { readonly ok: boolean }>(
  database: Database,
  fn: (tx: Tx, sql: SqlExecutor) => Promise<R>
): Promise<R> => {
  const rollback = Symbol("rollback");
  let failed: R | undefined;
  try {
    return await withTransaction(database, async (tx, sql) => {
      const result = await fn(tx, sql);
      if (!result.ok) {
        failed = result;
        throw rollback;
      }
      return result;
    });
  } catch (error) {
    if (error === rollback && failed) return failed;
    throw error;
  }
};
