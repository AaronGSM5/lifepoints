import { renderHook } from "@testing-library/react-native";

import { useSyncProfile } from "@/hooks/useSyncProfile";
import useStore from "@/store/useStore";

let mockProfileData;

jest.mock("@/api/profile/useMyProfile", () => ({
  useMyProfile: () => ({ data: mockProfileData })
}));

const mockUpdateProfile = jest.fn();

jest.mock("@/store/useStore", () => {
  const { create } = require("zustand");

  return {
    __esModule: true,
    default: create(() => ({
      updateProfile: (...args) => mockUpdateProfile(...args)
    }))
  };
});

describe("useSyncProfile", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockProfileData = undefined;
  });

  it("does nothing while /me has not loaded", async () => {
    await renderHook(() => useSyncProfile());

    expect(mockUpdateProfile).not.toHaveBeenCalled();
  });

  it("writes name, username and bio from /me into the store", async () => {
    mockProfileData = { name: "Tom", username: "tom_h", description: "Hi", avatar: null };

    await renderHook(() => useSyncProfile());

    expect(mockUpdateProfile).toHaveBeenCalledWith({ name: "Tom", username: "tom_h", description: "Hi" });
    expect(useStore.getState().updateProfile).toBeDefined();
  });

  it("takes over the avatar only when the backend has one", async () => {
    mockProfileData = { name: "Tom", username: "tom_h", description: null, avatar: "https://cdn/a.png" };

    await renderHook(() => useSyncProfile());

    expect(mockUpdateProfile).toHaveBeenCalledWith({
      name: "Tom",
      username: "tom_h",
      description: "",
      avatar: "https://cdn/a.png"
    });
  });
});
