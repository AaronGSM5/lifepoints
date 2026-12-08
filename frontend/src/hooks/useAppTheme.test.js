import { renderHook } from "@testing-library/react-native";

import { Colors } from "@/constants/Colors";

import { useAppTheme } from "./useAppTheme";

describe("useAppTheme", () => {
  it("liefert das feste Dark-Theme", async () => {
    const { result } = await renderHook(() => useAppTheme());

    expect(result.current).toBe(Colors);
    expect(result.current.accent).toBe("rgb(47, 196, 146)");
  });
});
