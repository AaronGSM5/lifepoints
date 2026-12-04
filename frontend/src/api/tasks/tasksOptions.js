import { queryOptions } from "@tanstack/react-query";

import { isServerId, mapTask } from "./tasksMappers";
import { apiRequest } from "../client/api";

export const tasksKeys = {
  all: ["tasks"],
  detail: (id) => ["tasks", "detail", String(id)]
};

// GET /tasks (Katalog, max. 200 Einträge)
export const createTasksQueryOptions = () =>
  queryOptions({
    queryKey: tasksKeys.all,
    queryFn: async () => {
      const page = await apiRequest("/tasks?limit=200");
      return (page?.data || []).map(mapTask);
    }
  });

// GET /tasks/:id
export const createTaskQueryOptions = (id) =>
  queryOptions({
    queryKey: tasksKeys.detail(id),
    queryFn: async () => mapTask(await apiRequest(`/tasks/${id}`)),
    enabled: isServerId(id)
  });
