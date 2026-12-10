import { renderHook } from "@testing-library/react-native";

import { useMyProfile } from "@/api/profile/useMyProfile";
import { useProfileView } from "@/hooks/useProfileView";

jest.mock("@/api/profile/useMyProfile", () => ({ useMyProfile: jest.fn() }));

let mockStoreState;
jest.mock("@/store/useStore", () => ({
  __esModule: true,
  default: jest.fn((selector) => selector(mockStoreState))
}));

describe("useProfileView", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockStoreState = {
      profile: { name: "Local Name", username: "local", activeFrame: "frame_default" },
      activities: [{ id: "a1", title: "Bed Boost", time: "2026-12-10T08:00:00.000Z", points: 50 }]
    };
  });

  it("takes level, XP and LP from GET /me", async () => {
    useMyProfile.mockReturnValue({
      data: { name: "Tester", username: "tester", level: 3, profileXp: 40, maxXp: 100, lifepoints: 120 },
      isLoading: false,
      isError: false
    });

    const { result } = await renderHook(() => useProfileView());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.data).toMatchObject({
      name: "Tester",
      level: 3,
      profileXp: 40,
      maxXp: 100,
      lifepoints: 120,
      activeFrame: "frame_default"
    });
    expect(result.current.data.activities).toEqual([
      { id: "a1", title: "Bed Boost", time: "2026-12-10T08:00:00.000Z", points: 50, type: "earn" }
    ]);
  });

  // Deckt ab: ohne GET /me kein geratener Fortschritt (Level 1 / 0 XP), sondern Ladezustand
  it("stays loading without GET /me and shows no progress", async () => {
    useMyProfile.mockReturnValue({ data: undefined, isLoading: true, isError: false });

    const { result } = await renderHook(() => useProfileView());

    expect(result.current.isLoading).toBe(true);
    expect(result.current.data.level).toBeUndefined();
    expect(result.current.data.profileXp).toBeUndefined();
    // Stammdaten aus dem letzten Abgleich dürfen schon da sein
    expect(result.current.data.name).toBe("Local Name");
  });

  it("reports an error without data and stops loading", async () => {
    useMyProfile.mockReturnValue({ data: undefined, isLoading: false, isError: true });

    const { result } = await renderHook(() => useProfileView());

    expect(result.current.isLoading).toBe(false);
    expect(result.current.isError).toBe(true);
  });
});
