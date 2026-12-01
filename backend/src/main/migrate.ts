import path from "node:path";

import { migrate } from "drizzle-orm/node-postgres/migrator";

import { createDatabase } from "../db/client.js";

// Führt die versionierten Drizzle-Migrationen aus (Ordner drizzle/) und beendet sich.
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL fehlt");
const database = createDatabase(url, 1);
await migrate(database.db, { migrationsFolder: path.resolve(process.env.MIGRATIONS_DIR ?? "drizzle") });
await database.pool.end();
console.info("[migrate] Datenbank ist aktuell");
