import { useQuery } from "@tanstack/react-query";

import { createTaskQueryOptions } from "./tasksOptions";

export const useTask = (id) => useQuery(createTaskQueryOptions(id));
