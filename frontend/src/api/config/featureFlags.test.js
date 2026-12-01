import AsyncStorage from "@react-native-async-storage/async-storage";

import { apiRequest } from "@/api/client/api";
import { DEFAULT_FEATURES, FEATURES, resetFeatureFlags } from "@/constants/FeatureFlags";

import { FEATURE_FLAGS_CACHE_KEY, loadFeatureFlags } from "./featureFlags";

jest.mock("@/api/client/api", () => ({ apiRequest: jest.fn() }));

describe("loadFeatureFlags", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    resetFeatureFlags();
    await AsyncStorage.clear();
  });

  afterAll(() => resetFeatureFlags());

  it("übernimmt die Flags vom Backend und speichert sie zwischen", async () => {
    apiRequest.mockResolvedValue({ features: { shop: true, quests: false } });

    await expect(loadFeatureFlags()).resolves.toBe("remote");

    expect(apiRequest).toHaveBeenCalledWith("/config", expect.objectContaining({ auth: false }));
    expect(FEATURES.shop).toBe(true);
    expect(FEATURES.quests).toBe(false);
    expect(JSON.parse(await AsyncStorage.getItem(FEATURE_FLAGS_CACHE_KEY))).toEqual({ shop: true, quests: false });
  });

  it("nutzt offline die zuletzt gespeicherten Flags", async () => {
    await AsyncStorage.setItem(FEATURE_FLAGS_CACHE_KEY, JSON.stringify({ chat: true }));
    apiRequest.mockRejectedValue(new Error("offline"));

    await expect(loadFeatureFlags()).resolves.toBe("cache");
    expect(FEATURES.chat).toBe(true);
  });

  it("fällt ohne Backend und Cache auf die Defaults zurück", async () => {
    apiRequest.mockRejectedValue(new Error("offline"));

    await expect(loadFeatureFlags()).resolves.toBe("defaults");
    expect(FEATURES).toEqual(DEFAULT_FEATURES);
  });

  it("bricht nach dem Timeout ab", async () => {
    apiRequest.mockImplementation(
      (_endpoint, { signal }) =>
        new Promise((_resolve, reject) => signal.addEventListener("abort", () => reject(new Error("aborted"))))
    );

    await expect(loadFeatureFlags({ timeoutMs: 10 })).resolves.toBe("defaults");
  });

  it("verwirft eine Antwort ohne Flags", async () => {
    apiRequest.mockResolvedValue({ unexpected: true });

    await expect(loadFeatureFlags()).resolves.toBe("defaults");
    expect(FEATURES).toEqual(DEFAULT_FEATURES);
  });
});
