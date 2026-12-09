import { act, renderHook } from "@testing-library/react-native";

import useStore from "@/store/useStore";

import { useStoreHydrated } from "./useStoreHydrated";

describe("useStoreHydrated", () => {
  let finishListeners;
  let hydrated;

  beforeEach(() => {
    finishListeners = [];
    hydrated = false;
    useStore.setState({ hydrationFailed: false });
    jest.spyOn(useStore.persist, "hasHydrated").mockImplementation(() => hydrated);
    jest.spyOn(useStore.persist, "onFinishHydration").mockImplementation((listener) => {
      finishListeners.push(listener);
      return () => {
        finishListeners = finishListeners.filter((l) => l !== listener);
      };
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("liefert false, solange die Hydration läuft, und true danach", async () => {
    const { result } = await renderHook(() => useStoreHydrated());
    expect(result.current).toBe(false);

    await act(async () => {
      hydrated = true;
      finishListeners.forEach((listener) => listener(useStore.getState()));
    });

    expect(result.current).toBe(true);
  });

  it("liefert sofort true, wenn der Store schon geladen ist", async () => {
    hydrated = true;
    const { result } = await renderHook(() => useStoreHydrated());
    expect(result.current).toBe(true);
  });

  it("liefert true, wenn das Laden des gespeicherten Zustands fehlgeschlagen ist", async () => {
    const { result } = await renderHook(() => useStoreHydrated());
    expect(result.current).toBe(false);

    await act(async () => {
      useStore.setState({ hydrationFailed: true });
    });

    expect(result.current).toBe(true);
  });

  it("meldet den Listener beim Unmount ab", async () => {
    const { unmount } = await renderHook(() => useStoreHydrated());
    expect(finishListeners).toHaveLength(1);
    await unmount();
    expect(finishListeners).toHaveLength(0);
  });
});
