import { ErrorBody } from "../../contracts/common.js";
import { PullQuery, PullResponse, PushBody, PushResponse, RawTaskRun } from "../../contracts/sync.js";
import type { App, Deps } from "../../http/deps.js";
import { errorResponses } from "../../http/errors.js";
import Sync from "./index.js";

const MAX_PUSH_RECORDS = 500;

export const syncRoutes = (app: App, deps: Deps): void => {
  app.get(
    "/sync/pull",
    {
      schema: {
        tags: ["sync"],
        summary: "WatermelonDB Pull: Task-Katalog und eigene Durchläufe",
        querystring: PullQuery,
        response: { 200: PullResponse, ...errorResponses(ErrorBody) }
      }
    },
    async (req) => Sync.pull(deps.database, req.user, req.query.lastPulledAt, deps.now())
  );

  app.post(
    "/sync/push",
    {
      schema: {
        tags: ["sync"],
        summary: "WatermelonDB Push: offline erstellte oder abgeschlossene Durchläufe",
        body: PushBody,
        response: { 200: PushResponse, ...errorResponses(ErrorBody) }
      },
      bodyLimit: 1024 * 1024
    },
    async (req, reply) => {
      const changes = req.body.changes.task_runs;
      const records = [...(changes?.created ?? []), ...(changes?.updated ?? [])];
      if (records.length > MAX_PUSH_RECORDS) return reply.status(422).send({ error: "too_many_records" });
      const rejected: { id: string; reason: string }[] = [];
      const ctx = { database: deps.database, send: deps.send, now: deps.now(), user: req.user };
      // Nach Startzeit sortiert, damit Tageslimits und Streaks in der richtigen Reihenfolge greifen
      const parsed = records.map((r) => RawTaskRun.safeParse(r));
      parsed.forEach((p, i) => {
        if (!p.success)
          rejected.push({
            id: String((records[i] as { id?: unknown } | null)?.id ?? "unknown"),
            reason: "invalid_record"
          });
      });
      const valid = parsed
        .flatMap((p) => (p.success ? [p.data] : []))
        .sort((a, b) => (a.completed_at ?? a.started_at) - (b.completed_at ?? b.started_at));
      for (const raw of valid) {
        const r = await Sync.pushRun(ctx, raw);
        if (r) rejected.push(r);
      }
      return { rejected };
    }
  );
};
