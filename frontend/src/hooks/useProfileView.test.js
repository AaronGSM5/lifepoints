import { renderHook } from "@testing-library/react-native";

import { useMyProfile } from "@/api/profile/useMyProfile";
import { useProfileView } from "@/hooks/useProfileView";

jest.mock("@/api/profile/useMyProfile", () => ({ useMyProfile: jest.fn() }));

let mockAvatarUpload;
jest.mock("@/api/profile/useAvatarUpload", () => ({ useAvatarUpload: () => mockAvatarUpload }));

let mockStoreState;
jest.mock("@/store/useStore", () => ({
  __esModule: true,
  default: jest.fn((selector) => selector(mockStoreState))
}));

describe("useProfileView", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAvatarUpload = undefined;
    mockStoreState = {
      profile: { name: "Local Name", username: "local", activeFrame: "frame_default" }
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

  it("takes the avatar only from GET /me, also null, never an old local one", async () => {
    mockStoreState.profile.avatar = "file://alt.jpg";
    useMyProfile.mockReturnValue({ data: { name: "Tester", avatar: null }, isLoading: false, isError: false });

    const { result } = await renderHook(() => useProfileView());

    expect(result.current.data.avatar).toBeNull();
  });

  it("uses the last synced avatar while GET /me has not loaded", async () => {
    mockStoreState.profile.avatar = "https://cdn/alt.webp";
    useMyProfile.mockReturnValue({ data: undefined, isLoading: true, isError: false });

    const { result } = await renderHook(() => useProfileView());

    expect(result.current.data.avatar).toBe("https://cdn/alt.webp");
  });

  it("shows a just saved picture until the backend has processed it", async () => {
    mockAvatarUpload = { uri: "file://neu.jpg", previousAvatar: "https://cdn/alt.webp", startedAt: Date.now() };
    useMyProfile.mockReturnValue({ data: { avatar: "https://cdn/alt.webp" }, isLoading: false, isError: false });

    const { result, rerender } = await renderHook(() => useProfileView());
    expect(result.current.data.avatar).toBe("file://neu.jpg");

    useMyProfile.mockReturnValue({ data: { avatar: "https://cdn/neu.webp" }, isLoading: false, isError: false });
    await rerender();
    expect(result.current.data.avatar).toBe("https://cdn/neu.webp");
  });
});
