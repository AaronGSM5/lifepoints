import { QueryClient } from "@tanstack/react-query";

import { queryClient, shouldRetryQuery } from "./queryClient";

const httpError = (status) => Object.assign(new Error(`API error: ${status}`), { status });

describe("shouldRetryQuery", () => {
  it.each([400, 401, 403, 404, 409, 422, 429])("wiederholt %i nicht", (status) => {
    expect(shouldRetryQuery(0, httpError(status))).toBe(false);
  });

  it.each([
    ["500", httpError(500)],
    ["503", httpError(503)],
    ["Netzwerkfehler ohne Status", new TypeError("Network request failed")]
  ])("wiederholt %s bis zu dreimal", (_label, error) => {
    expect(shouldRetryQuery(0, error)).toBe(true);
    expect(shouldRetryQuery(2, error)).toBe(true);
    expect(shouldRetryQuery(3, error)).toBe(false);
  });

  it("ist die Standard-Retry-Regel des app-weiten QueryClient", () => {
    expect(queryClient.getDefaultOptions().queries.retry).toBe(shouldRetryQuery);
  });
});

describe("Anzahl Anfragen mit shouldRetryQuery", () => {
  let client;

  beforeEach(() => {
    client = new QueryClient({
      defaultOptions: { queries: { retry: shouldRetryQuery, retryDelay: 0, gcTime: Infinity } }
    });
  });

  afterEach(() => {
    client.clear();
  });

  it.each([401, 403, 404])("schickt bei %i genau eine Anfrage", async (status) => {
    const queryFn = jest.fn().mockRejectedValue(httpError(status));

    await expect(client.fetchQuery({ queryKey: ["test", status], queryFn })).rejects.toMatchObject({ status });

    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("schickt bei 500 die erste Anfrage plus drei Wiederholungen", async () => {
    const queryFn = jest.fn().mockRejectedValue(httpError(500));

    await expect(client.fetchQuery({ queryKey: ["test", 500], queryFn })).rejects.toMatchObject({ status: 500 });

    expect(queryFn).toHaveBeenCalledTimes(4);
  });
});
