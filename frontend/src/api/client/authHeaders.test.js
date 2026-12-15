import { Platform } from "react-native";

// Der globale Mock (jest.setup.js) ersetzt authClient.js, hier wird das echte Modul geprüft.
jest.mock("@better-auth/expo/client", () => ({ expoClient: jest.fn(() => ({})) }));
jest.mock("better-auth/client/plugins", () => ({ usernameClient: jest.fn(() => ({})) }));
jest.mock("better-auth/react", () => ({ createAuthClient: jest.fn(() => ({ getCookie: jest.fn() })) }));
jest.mock("expo-linking", () => ({ createURL: jest.fn() }));
jest.mock("expo-secure-store", () => ({}));
jest.mock("react-native-url-polyfill/auto", () => ({}));

const { authClient, authHeaders } = jest.requireActual("./authClient");

describe("authHeaders", () => {
  const originalOS = Platform.OS;

  afterEach(() => {
    jest.clearAllMocks();
    Platform.OS = originalOS;
  });

  it("returns the cookie string after awaiting getCookie", async () => {
    Platform.OS = "android";
    authClient.getCookie.mockResolvedValue("lifepoints.session_token=abc");
    await expect(authHeaders()).resolves.toEqual({ Cookie: "lifepoints.session_token=abc" });
  });

  it("returns no header without a stored cookie", async () => {
    Platform.OS = "android";
    authClient.getCookie.mockResolvedValue("");
    await expect(authHeaders()).resolves.toEqual({});
  });

  it("returns no header on web", async () => {
    Platform.OS = "web";
    await expect(authHeaders()).resolves.toEqual({});
    expect(authClient.getCookie).not.toHaveBeenCalled();
  });
});
