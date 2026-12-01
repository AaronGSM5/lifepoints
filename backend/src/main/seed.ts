import { readFile } from "node:fs/promises";
import path from "node:path";

import { createDatabase } from "../db/client.js";
import Tasks from "../modules/tasks/index.js";

// Spielt den Task-Katalog ein: npm run seed [-- pfad/zur/datei.json]
const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL fehlt");
const file = path.resolve(process.argv[2] ?? "seed/tasks.json");
const catalog = Tasks.CatalogSchema.parse(JSON.parse(await readFile(file, "utf8")));
const database = createDatabase(url, 1);
const summary = await Tasks.importCatalog(database.db, catalog);
await database.pool.end();
console.info(`[seed] ${summary.upserted} Tasks eingespielt, ${summary.archived} archiviert (${file})`);
