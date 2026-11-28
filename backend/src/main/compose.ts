import type { Env } from "../config/env.js";
import { createDatabase, type Database } from "../db/client.js";
import type { Deps } from "../http/deps.js";
import type { SendJob } from "../jobs/queue.js";
import Auth from "../modules/auth/index.js";
import Media, { type Storage } from "../modules/media/index.js";
import Moderation from "../modules/moderation/index.js";

// Setzt die Abhängigkeiten der API zusammen. Tests nutzen dieselbe Funktion mit eigenem Speicher.
export const composeDeps = (
  env: Env,
  opts: { readonly send: SendJob; readonly storage?: Storage; readonly database?: Database }
): Deps => {
  const database = opts.database ?? createDatabase(env.DATABASE_URL, env.DATABASE_POOL_SIZE);
  const storage = opts.storage ?? Media.createS3Storage(env);
  const auth = Auth.createAuth({
    env,
    database,
    // E-Mails verschickt der worker, damit Registrierung und Reset nicht auf den SMTP-Server warten
    sendEmail: (to, mail) => opts.send("email.send", { to, ...mail }),
    collectUserFiles: (userId) => Media.filesOfUser(database.db, userId),
    deleteFiles: (keys) => opts.send("media.delete", { keys })
  });
  return {
    env,
    database,
    send: opts.send,
    storage,
    auth,
    moderate: Moderation.createModerator(env.OPENAI_API_KEY),
    now: () => new Date()
  };
};
