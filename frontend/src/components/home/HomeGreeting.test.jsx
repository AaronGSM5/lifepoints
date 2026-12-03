import { render, screen } from "@testing-library/react-native";

import HomeGreeting, { getFirstName, GREETING_LINE_KEYS } from "./HomeGreeting";

let mockStoreState;

jest.mock("@/store/useStore", () => ({
  __esModule: true,
  default: jest.fn((selector) => selector(mockStoreState))
}));

jest.mock("@/hooks/useToolbarPadding", () => ({
  useToolbarPadding: () => 64
}));

jest.mock("@/hooks/useReducedMotion", () => ({
  useReducedMotion: () => true
}));

// Lokaler Mock mit Interpolation, damit der Name im Text geprüft werden kann
jest.mock("react-i18next", () => ({
  useTranslation: () => ({
    t: (key, options) => key.replace(/\{\{(\w+)\}\}/g, (_, name) => options?.[name] ?? "")
  })
}));

describe("getFirstName", () => {
  it("returns the first word of the name", () => {
    expect(getFirstName("  Anna Maria Schmidt ")).toBe("Anna");
  });

  it("returns null for empty names and the placeholder", () => {
    expect(getFirstName("")).toBeNull();
    expect(getFirstName(undefined)).toBeNull();
    expect(getFirstName("New User")).toBeNull();
  });
});

describe("HomeGreeting", () => {
  beforeEach(() => {
    mockStoreState = { profile: { name: "Lena Berg" } };
  });

  it("greets the user by first name", async () => {
    await render(<HomeGreeting />);

    expect(screen.getByText(/Hello, Lena/)).toBeTruthy();
  });

  it("falls back to a generic greeting without a real name", async () => {
    mockStoreState = { profile: { name: "New User" } };

    await render(<HomeGreeting />);

    expect(screen.getByText(/Hello!/)).toBeTruthy();
  });

  it("shows one of the motivation lines", async () => {
    await render(<HomeGreeting />);

    const shown = GREETING_LINE_KEYS.filter((key) => screen.queryByText(key));
    expect(shown).toHaveLength(1);
  });
});
