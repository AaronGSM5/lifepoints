import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react-native";

import { apiRequest } from "@/api/client/api";

const { useFeature, useFeatureFlags } = jest.requireActual("./useFeatureFlags");

jest.mock("@/api/client/api", () => ({
  apiRequest: jest.fn()
}));

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  // eslint-disable-next-line react/display-name
  return ({ children }) => <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};

describe("useFeatureFlags", () => {
  beforeEach(() => {
    apiRequest.mockReset();
  });

  it("lädt die Flags öffentlich von /api/config", async () => {
    apiRequest.mockResolvedValue({ features: { shop: true, communities: false } });

    const { result } = await renderHook(() => useFeatureFlags(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(apiRequest).toHaveBeenCalledWith("/config", { auth: false, versioned: false });
    expect(result.current.isEnabled("shop")).toBe(true);
    expect(result.current.isEnabled("communities")).toBe(false);
  });

  it("behandelt unbekannte Features als aus", async () => {
    apiRequest.mockResolvedValue({ features: { shop: true } });

    const { result } = await renderHook(() => useFeature("quests"), { wrapper: createWrapper() });

    await waitFor(() => expect(apiRequest).toHaveBeenCalled());
    expect(result.current).toBe(false);
  });

  it("schaltet bei Fehlern alles aus", async () => {
    apiRequest.mockRejectedValue(new Error("offline"));

    const { result } = await renderHook(() => useFeatureFlags(), { wrapper: createWrapper() });

    // createConfigQueryOptions versucht es einmal erneut (retry: 1, ~1 s Delay).
    await waitFor(() => expect(result.current.isError).toBe(true), { timeout: 4000 });
    expect(result.current.isEnabled("shop")).toBe(false);
  });
});
