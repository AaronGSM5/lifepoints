import { ErrorBody, IdParams, paged } from "../../contracts/common.js";
import { ListTasksQuery, TaskDto } from "../../contracts/tasks.js";
import type { App, Deps } from "../../http/deps.js";
import { errorResponses, sendError } from "../../http/errors.js";
import { toPage } from "../../lib/pagination.js";
import Tasks from "./index.js";

export const taskRoutes = (app: App, deps: Deps): void => {
  app.get(
    "/tasks",
    {
      schema: {
        tags: ["tasks"],
        summary: "Task-Katalog",
        querystring: ListTasksQuery,
        response: { 200: paged(TaskDto), ...errorResponses(ErrorBody) }
      }
    },
    async (req) => {
      const rows = await Tasks.listTasks(deps.database.db, req.query);
      const page = toPage(rows, req.query.limit, (t) => t.id);
      return { ...page, data: page.data.map((t) => Tasks.toTaskDto(t, req.user.language)) };
    }
  );

  app.get(
    "/tasks/:id",
    { schema: { tags: ["tasks"], params: IdParams, response: { 200: TaskDto, ...errorResponses(ErrorBody) } } },
    async (req, reply) => {
      const task = await Tasks.getTask(deps.database.db, req.params.id);
      if (!task) return sendError(reply, "task_not_found");
      return Tasks.toTaskDto(task, req.user.language);
    }
  );
};
