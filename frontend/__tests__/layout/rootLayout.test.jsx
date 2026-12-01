import { act, render, screen } from "@testing-library/react-native";
import * as SplashScreen from "expo-splash-screen";

import { loadFeatureFlags } from "@/api/config/featureFlags";
import RootLayout from "@/app/_layout";
import { applyFeatureFlags, FEATURES, resetFeatureFlags } from "@/constants/FeatureFlags";
import { usePushNotifications } from "@/hooks/usePushNotifications";
import useStore from "@/store/useStore";

const mockReplace = jest.fn();
let mockSegments = ["(tabs)", "home"];

jest.mock("expo-router", () => {
  const { Text: MockText } = jest.requireActual("react-native");
  const Stack = function MockStack() {
    return <MockText>stack</MockText>;
  };
  Stack.Screen = function MockScreen() {
    return null;
  };
  return {
    Stack,
    useRouter: () => ({ replace: mockReplace }),
    useSegments: () => mockSegments
  };
});
jest.mock("expo-splash-screen", () => ({ preventAutoHideAsync: jest.fn(), hideAsync: jest.fn() }));
jest.mock("expo-status-bar", () => ({ StatusBar: () => null }));
jest.mock("expo-navigation-bar", () => ({ setVisibilityAsync: jest.fn(), setBehaviorAsync: jest.fn() }));
jest.mock("@expo-google-fonts/inter", () => ({ useFonts: () => [true, null] }));
jest.mock("@/api/client/appwrite", () => ({ account: { get: jest.fn().mockResolvedValue({}) } }));
jest.mock("@/api/config/featureFlags", () => ({ loadFeatureFlags: jest.fn() }));
jest.mock("@/hooks/usePushNotifications", () => ({ usePushNotifications: jest.fn() }));
jest.mock("@/components/ui/TrophyPopup", () => {
  const { Text: MockText } = jest.requireActual("react-native");
  return function MockTrophyPopup() {
    return <MockText>trophy-popup</MockText>;
  };
});
jest.mock("@/utils/i18n", () => ({}));

const deferred = () => {
  let resolve;
  const promise = new Promise((r) => (resolve = r));
  return { promise, resolve };
};

describe("RootLayout und Feature Flags", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    resetFeatureFlags();
    mockSegments = ["(tabs)", "home"];
  });

  afterAll(() => resetFeatureFlags());

  it("rendert erst, wenn die Flags geladen sind", async () => {
    const load = deferred();
    loadFeatureFlags.mockReturnValue(load.promise);

    await render(<RootLayout />);
    expect(screen.queryByText("stack")).toBeNull();
    expect(SplashScreen.hideAsync).not.toHaveBeenCalled();
    expect(usePushNotifications).toHaveBeenLastCalledWith(false);

    await act(async () => load.resolve("remote"));

    expect(screen.getByText("stack")).toBeTruthy();
    expect(SplashScreen.hideAsync).toHaveBeenCalled();
  });

  it("nutzt die geladenen Flags für Popups und Push", async () => {
    loadFeatureFlags.mockImplementation(async () => {
      applyFeatureFlags({ trophies: true, notifications: true });
      return "remote";
    });

    await render(<RootLayout />);

    expect(screen.getByText("trophy-popup")).toBeTruthy();
    expect(usePushNotifications).toHaveBeenLastCalledWith(true);
  });

  it("leitet von Routen ausgeschalteter Features weg", async () => {
    useStore.setState({ hasCompletedOnboarding: true, isAuthenticated: true });
    mockSegments = ["(tabs)", "shop"];
    loadFeatureFlags.mockResolvedValue("defaults");
    expect(FEATURES.shop).toBe(false);

    await render(<RootLayout />);

    expect(mockReplace).toHaveBeenCalledWith("/(tabs)/home");
  });

  it("lässt Routen zu, die das Backend freischaltet", async () => {
    useStore.setState({ hasCompletedOnboarding: true, isAuthenticated: true });
    mockSegments = ["(tabs)", "shop"];
    loadFeatureFlags.mockImplementation(async () => {
      applyFeatureFlags({ shop: true });
      return "remote";
    });

    await render(<RootLayout />);

    expect(mockReplace).not.toHaveBeenCalled();
  });
});
