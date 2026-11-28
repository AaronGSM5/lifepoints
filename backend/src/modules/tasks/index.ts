// Öffentliche Schnittstelle des Moduls tasks (Task-Katalog, nur lesbar).
import {
  getTask,
  getTasksByIds,
  listTasks,
  pointsForTier,
  tasksChangedSince,
  toTaskDto,
  toTaskSummary
} from "./catalog.js";
import { Catalog as CatalogSchema, importCatalog } from "./import.js";

export type { TaskRow } from "./catalog.js";
export type { Catalog } from "./import.js";

export default {
  getTask,
  getTasksByIds,
  listTasks,
  pointsForTier,
  tasksChangedSince,
  toTaskDto,
  toTaskSummary,
  importCatalog,
  CatalogSchema
};
