import { createDatabase } from "../db/client.js";
import Auth from "../modules/auth/index.js";

// NUR FÜR DIE ENTWICKLUNG: E-Mail-Bestätigung überspringen.
//   npm run dev:verify-user -- name@example.com
// Im Docker-Setup: docker compose -f docker-compose.dev.yml run --rm api npm run dev:verify-user -- name@example.com
if (process.env.NODE_ENV === "production") {
  console.error("[dev:verify-user] In Produktion nicht erlaubt.");
  process.exit(1);
}

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL fehlt");

const email = process.argv[2];
if (!email) {
  console.error("Aufruf: npm run dev:verify-user -- name@example.com");
  process.exit(1);
}

const database = createDatabase(url, 1);
const user = await Auth.markEmailVerified(database.db, email);
await database.pool.end();

if (!user) {
  console.error(`[dev:verify-user] Kein Konto mit der E-Mail-Adresse ${email} gefunden.`);
  process.exit(1);
}
console.info(`[dev:verify-user] ${user.email} (${user.username ?? "ohne Benutzername"}) ist jetzt bestätigt.`);
