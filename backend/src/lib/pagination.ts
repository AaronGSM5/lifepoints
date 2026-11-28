// Cursor-Pagination über die zeitlich sortierbare UUIDv7: limit + 1 laden, um hasNextPage zu bestimmen.
export type Page<T> = {
  readonly data: readonly T[];
  readonly pagination: { readonly nextCursor: string | null; readonly hasNextPage: boolean };
};

export const toPage = <T>(rows: readonly T[], limit: number, cursorOf: (row: T) => string): Page<T> => {
  const hasNextPage = rows.length > limit;
  const data = hasNextPage ? rows.slice(0, limit) : rows;
  const last = data.at(-1);
  return { data, pagination: { nextCursor: hasNextPage && last ? cursorOf(last) : null, hasNextPage } };
};
