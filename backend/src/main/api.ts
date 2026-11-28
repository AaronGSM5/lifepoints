import { parseEnv } from "../config/env.js";
import { buildApp } from "../http/app.js";
import { startJobs } from "../jobs/queue.js";
import { composeDeps } from "./compose.js";

const env = parseEnv(process.env);
const jobs = await startJobs(env.DATABASE_URL, { supervise: false });
const deps = composeDeps(env, { send: jobs.send });
const app = await buildApp(deps);

const shutdown = async (signal: string) => {
  app.log.info(`${signal} empfangen, fahre herunter`);
  await app.close();
  await jobs.stop();
  await deps.database.pool.end();
  process.exit(0);
};
process.once("SIGTERM", () => void shutdown("SIGTERM"));
process.once("SIGINT", () => void shutdown("SIGINT"));

await app.listen({ port: env.PORT, host: env.HOST });
