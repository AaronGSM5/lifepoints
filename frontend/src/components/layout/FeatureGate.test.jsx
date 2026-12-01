import { render } from "@testing-library/react-native";
import { router, useSegments } from "expo-router";

import { useFeatureFlags } from "@/api/config/useFeatureFlags";
import { usePushNotifications } from "@/hooks/usePushNotifications";

import FeatureGate from "./FeatureGate";

jest.mock("@/hooks/usePushNotifications", () => ({
  usePushNotifications: jest.fn()
}));

jest.mock("@/components/ui/TrophyPopup", () => {
  const { Text } = require("react-native");
  return function TrophyPopup() {
    return <Text>trophy-popup</Text>;
  };
});

const mockFlags = (enabled, { isLoading = false } = {}) => {
  useFeatureFlags.mockReturnValue({
    features: {},
    isEnabled: (feature) => enabled.includes(feature),
    isLoading,
    isError: false
  });
};

describe("FeatureGate", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useSegments.mockReturnValue(["(tabs)", "home"]);
  });

  it("leitet von der Route eines deaktivierten Features auf Home um", async () => {
    mockFlags([]);
    useSegments.mockReturnValue(["(tabs)", "shop"]);

    await render(<FeatureGate />);

    expect(router.replace).toHaveBeenCalledWith("/(tabs)/home");
  });

  it("lässt Routen aktiver Features in Ruhe", async () => {
    mockFlags(["shop"]);
    useSegments.mockReturnValue(["(tabs)", "shop"]);

    await render(<FeatureGate />);

    expect(router.replace).not.toHaveBeenCalled();
  });

  it("leitet nicht um, solange die Flags laden", async () => {
    mockFlags([], { isLoading: true });
    useSegments.mockReturnValue(["community", "[id]"]);

    await render(<FeatureGate />);

    expect(router.replace).not.toHaveBeenCalled();
  });

  it("registriert Push nur bei aktivem Notifications-Feature", async () => {
    mockFlags([]);
    await render(<FeatureGate />);
    expect(usePushNotifications).toHaveBeenLastCalledWith(false);

    mockFlags(["notifications"]);
    await render(<FeatureGate />);
    expect(usePushNotifications).toHaveBeenLastCalledWith(true);
  });

  it("zeigt das Trophäen-Popup nur bei aktivem Trophies-Feature", async () => {
    mockFlags([]);
    const { queryByText, rerender } = await render(<FeatureGate />);
    expect(queryByText("trophy-popup")).toBeNull();

    mockFlags(["trophies"]);
    await rerender(<FeatureGate />);
    expect(queryByText("trophy-popup")).not.toBeNull();
  });
});
