import { readFile } from "node:fs/promises";
import path from "node:path";

import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

import { createDatabase } from "../db/client.js";
import Tasks from "../modules/tasks/index.js";

// Legt vor den Integrationstests eine frische Datenbank an, migriert sie und spielt den Katalog ein.
// TEST_DATABASE_URL zeigt auf einen Postgres-Server mit Rechten zum Anlegen von Datenbanken.
export default async function setup(): Promise<void> {
  const admin = process.env.TEST_DATABASE_URL ?? "postgres://lifepoints:lifepoints@localhost:5432/postgres";
  const url = new URL(admin);
  const testDb = "lifepoints_test";
  const client = new pg.Client({ connectionString: admin });
  await client.connect();
  await client.query(`drop database if exists ${testDb} with (force)`);
  await client.query(`create database ${testDb}`);
  await client.end();

  url.pathname = `/${testDb}`;
  process.env.DATABASE_URL = url.toString();
  const database = createDatabase(url.toString(), 1);
  await migrate(database.db, { migrationsFolder: path.resolve("drizzle") });
  const catalog = Tasks.CatalogSchema.parse(JSON.parse(await readFile(path.resolve("seed/tasks.json"), "utf8")));
  await Tasks.importCatalog(database.db, catalog);
  await database.pool.end();
}
