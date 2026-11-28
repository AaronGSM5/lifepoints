import { ErrorBody, IdParams, paged } from "../../contracts/common.js";
import { CompleteRunBody, ListRunsQuery, RunDto, RunWithReward, StartRunBody } from "../../contracts/runs.js";
import { type SqlExecutor, type Tx, withResultTransaction } from "../../db/client.js";
import type { App, Deps } from "../../http/deps.js";
import { errorResponses, sendError } from "../../http/errors.js";
import { toPage } from "../../lib/pagination.js";
import Tasks from "../tasks/index.js";
import Runs, { type RunResult } from "./index.js";

const toResponse = (r: RunResult, lang: string) => ({ run: Runs.toRunDto(r.run, r.task, lang), reward: r.reward });

export const runRoutes = (app: App, deps: Deps): void => {
  const ctxFor = (tx: Tx, sql: SqlExecutor, user: { readonly id: string; readonly timezone: string }) => ({
    tx,
    sql,
    send: deps.send,
    now: deps.now(),
    user
  });

  app.post(
    "/runs",
    {
      schema: {
        tags: ["runs"],
        summary: "Task starten (mit complete: true sofort abschließen = Insta-Track)",
        body: StartRunBody,
        response: { 200: RunWithReward, 201: RunWithReward, ...errorResponses(ErrorBody) }
      }
    },
    async (req, reply) => {
      const result = await withResultTransaction(deps.database, (tx, sql) =>
        Runs.startRun(ctxFor(tx, sql, req.user), req.body)
      );
      if (!result.ok) return sendError(reply, result.error);
      return reply.status(201).send(toResponse(result.value, req.user.language));
    }
  );

  app.post(
    "/runs/:id/complete",
    {
      schema: {
        tags: ["runs"],
        summary: "Task abschließen",
        params: IdParams,
        body: CompleteRunBody,
        response: { 200: RunWithReward, ...errorResponses(ErrorBody) }
      }
    },
    async (req, reply) => {
      const result = await withResultTransaction(deps.database, (tx, sql) =>
        Runs.completeRun(ctxFor(tx, sql, req.user), req.params.id, {
          completedAt: req.body.completedAt ? new Date(req.body.completedAt) : undefined,
          inputValue: req.body.inputValue
        })
      );
      if (!result.ok) return sendError(reply, result.error);
      return toResponse(result.value, req.user.language);
    }
  );

  app.post(
    "/runs/:id/abandon",
    {
      schema: {
        tags: ["runs"],
        summary: "Task abbrechen",
        params: IdParams,
        response: { 200: RunDto, ...errorResponses(ErrorBody) }
      }
    },
    async (req, reply) => {
      const result = await withResultTransaction(deps.database, (tx) =>
        Runs.abandonRun({ tx, user: req.user }, req.params.id)
      );
      if (!result.ok) return sendError(reply, result.error);
      const task = await Tasks.getTask(deps.database.db, result.value.taskId);
      return Runs.toRunDto(result.value, task!, req.user.language);
    }
  );

  app.get(
    "/runs",
    {
      schema: {
        tags: ["runs"],
        summary: "Eigene Durchläufe (aktiv: status=active, History/Journal: status=done)",
        querystring: ListRunsQuery,
        response: { 200: paged(RunDto), ...errorResponses(ErrorBody) }
      }
    },
    async (req) => {
      const rows = await Runs.listRuns(deps.database.db, req.user.id, req.query);
      const page = toPage(rows, req.query.limit, (r) => r.id);
      const tasks = await Tasks.getTasksByIds(
        deps.database.db,
        page.data.map((r) => r.taskId)
      );
      return { ...page, data: page.data.map((r) => Runs.toRunDto(r, tasks.get(r.taskId)!, req.user.language)) };
    }
  );

  app.get(
    "/runs/:id",
    { schema: { tags: ["runs"], params: IdParams, response: { 200: RunDto, ...errorResponses(ErrorBody) } } },
    async (req, reply) => {
      const run = await Runs.getRun(deps.database.db, req.user.id, req.params.id);
      if (!run) return sendError(reply, "run_not_found");
      const task = await Tasks.getTask(deps.database.db, run.taskId);
      return Runs.toRunDto(run, task!, req.user.language);
    }
  );
};
