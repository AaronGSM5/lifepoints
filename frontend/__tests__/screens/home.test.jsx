import { render, screen } from "@testing-library/react-native";

import HomeScreen from "@/app/(tabs)/home";
import { useHome } from "@/hooks/useHome";

const mockSetShowLevelUpModal = jest.fn();
const mockRefreshHomeData = jest.fn();

let mockStoreState;

jest.mock("@/store/useStore", () => {
  return {
    __esModule: true,
    default: jest.fn((selector) => selector(mockStoreState))
  };
});

// Level für das LevelUp-Modal kommt aus GET /me
jest.mock("@/api/profile/useMyProfile", () => ({
  useMyProfile: () => ({ data: { level: 5 } })
}));

jest.mock("@/hooks/useHome", () => ({
  useHome: jest.fn()
}));

jest.mock("@/components/layout/ScreenWrapper", () => {
  const { View } = require("react-native");
  return function ScreenWrapper({ children }) {
    return <View testID="screen-wrapper">{children}</View>;
  };
});

jest.mock("@/components/layout/AnimatedScreenList", () => {
  const { FlatList } = require("react-native");
  return function AnimatedScreenList(props) {
    return <FlatList {...props} testID="animated-screen-list" />;
  };
});

jest.mock("@/components/ui/SectionHeader", () => {
  const { Text } = require("react-native");
  return function SectionHeader({ title }) {
    return <Text testID="section-header">{title}</Text>;
  };
});

jest.mock("@/components/home/FeedItem", () => {
  const { View } = require("react-native");
  return function FeedItem({ id }) {
    return <View testID={`feed-item-${id}`} />;
  };
});

jest.mock("@/components/LevelUpModal", () => {
  const { View, Button, Text } = require("react-native");
  return function LevelUpModal({ visible, level, onTransitionEnd }) {
    if (!visible) return null;
    return (
      <View testID="level-up-modal">
        <Text testID="level-up-level">{level}</Text>
        <Button testID="close-level-up" title="Close" onPress={onTransitionEnd} />
      </View>
    );
  };
});

const setMockHomeData = (changes = {}) => {
  useHome.mockReturnValue({
    isLoading: false,
    isRefreshing: false,
    feedItems: [],
    refreshHomeData: mockRefreshHomeData,
    ...changes
  });
};

describe("HomeScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockStoreState = {
      showLevelUpModal: false,
      setShowLevelUpModal: mockSetShowLevelUpModal
    };

    setMockHomeData({ isLoading: true });
  });

  it("should render the feed list while isLoading is true", async () => {
    await render(<HomeScreen />);

    expect(screen.getByTestId("animated-screen-list")).toBeTruthy();
  });

  it("should render the feed items correctly when data is loaded", async () => {
    setMockHomeData({
      feedItems: [
        { id: "1", title: "First Post" },
        { id: "2", title: "Second Post" }
      ]
    });

    await render(<HomeScreen />);

    expect(screen.getByTestId("feed-item-1")).toBeTruthy();
    expect(screen.getByTestId("feed-item-2")).toBeTruthy();
  });

  it("should render the LevelUpModal when showLevelUpModal is true in the global store", async () => {
    mockStoreState.showLevelUpModal = true;
    setMockHomeData();

    await render(<HomeScreen />);

    expect(screen.getByTestId("level-up-modal")).toBeTruthy();
    expect(screen.getByTestId("level-up-level")).toHaveTextContent("5");
  });
});
