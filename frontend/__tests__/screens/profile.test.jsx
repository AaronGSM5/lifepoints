import { render, screen } from "@testing-library/react-native";

import { useMyProfile } from "@/api/profile/useMyProfile";
import ProfileScreen from "@/app/(tabs)/profile";

jest.mock("@/api/profile/useMyProfile", () => ({
  useMyProfile: jest.fn()
}));

// Journal aus GET /runs?status=done
const mockJournal = { entries: [], isLoading: false };
jest.mock("@/api/runs/useRuns", () => ({
  useJournal: () => mockJournal
}));

jest.mock("@/components/layout/ScreenWrapper", () => {
  const { View } = require("react-native");
  return function ScreenWrapper({ children }) {
    return <View testID="screen-wrapper">{children}</View>;
  };
});

jest.mock("@/components/profile/ProfileHeader", () => {
  const { View } = require("react-native");
  return function ProfileHeader({ isLoading }) {
    return <View testID="profile-header" accessibilityState={{ busy: isLoading }} />;
  };
});

jest.mock("@/components/journal/JournalPreview", () => {
  const { Text } = require("react-native");
  return function JournalPreview({ activities, isLoading }) {
    return (
      <Text testID="journal-preview" accessibilityState={{ busy: isLoading }}>
        {(activities || []).map((entry) => entry.title).join(",")}
      </Text>
    );
  };
});

jest.mock("@/components/profile/InviteFriendCard", () => {
  const { View, Text } = require("react-native");
  return function InviteFriendCard({ referralCode }) {
    return (
      <View testID="invite-friend-card">
        <Text testID="referral-code">{referralCode}</Text>
      </View>
    );
  };
});

const setMockProfileData = (overrides = {}) => {
  useMyProfile.mockReturnValue({
    data: undefined,
    isLoading: false,
    ...overrides
  });
};

describe("ProfileScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockJournal.entries = [];
    mockJournal.isLoading = false;
  });

  // Deckt ab: die Journal-Vorschau zeigt die erledigten Durchläufe vom Server, nicht lokale Daten
  it("passes the journal from GET /runs to the preview", async () => {
    setMockProfileData({ data: { username: "TestUser", level: 2 } });
    mockJournal.entries = [{ id: "run-1", title: "Bed Boost", time: "2026-12-10T08:00:00.000Z", points: 90 }];

    await render(<ProfileScreen />);

    expect(screen.getByTestId("journal-preview")).toHaveTextContent("Bed Boost");
  });

  it("should render loading state when profile data is being fetched", async () => {
    setMockProfileData({ isLoading: true });

    await render(<ProfileScreen />);

    expect(screen.getByTestId("screen-wrapper")).toBeTruthy();
    expect(screen.getByTestId("profile-header")).toBeTruthy();
  });

  it("should render all profile child components with correct data when profile data is loaded", async () => {
    setMockProfileData({
      isLoading: false,
      data: {
        username: "TestUser",
        level: 2,
        activities: []
      }
    });

    await render(<ProfileScreen />);

    ["profile-header", "journal-preview"].forEach((testId) => {
      expect(screen.getByTestId(testId)).toBeTruthy();
    });
  });

  it("should not render the invite friend card (it lives on /social)", async () => {
    setMockProfileData({
      isLoading: false,
      data: {
        username: "TestUser"
      }
    });

    await render(<ProfileScreen />);

    expect(screen.queryByTestId("invite-friend-card")).toBeNull();
  });
});
