import { fireEvent, render } from "@testing-library/react-native";
import { usePathname } from "expo-router";

import TasksScreen from "@/app/(tabs)/tasks";
import Navbar from "@/components/layout/Navbar";

// Prüft den MVP-Umfang der Navigation (siehe MVP-SCOPE.md)

const mockNavigationRow = jest.fn();

jest.mock("@/store/useStore", () => {
  const store = jest.fn((selector) =>
    selector({
      disableInstaTrackingModal: jest.fn(),
      completeTask: jest.fn(),
      profile: { profileLp: 100, friends: [], username: "me" }
    })
  );
  return { __esModule: true, default: store };
});

jest.mock("@/hooks/useTasks", () => ({ useTasks: () => ({ quests: { today: [], week: [] } }) }));
jest.mock("@/hooks/useTaskActions", () => ({
  useTaskActions: () => ({ completeTask: jest.fn(), trackTask: jest.fn() })
}));
jest.mock("@/hooks/useToolbarPadding", () => ({ useToolbarPadding: () => 50 }));

jest.mock("@/components/tasks/NavigationRow", () => {
  const { View } = require("react-native");
  return function NavigationRow(props) {
    mockNavigationRow(props);
    return <View testID="navigation-row" />;
  };
});

jest.mock("@/components/tasks/TodayTab", () => {
  const { View } = require("react-native");
  return function MockComponent() {
    return <View testID="today-tab" />;
  };
});
jest.mock("@/components/tasks/CatalogTab", () => {
  const { View } = require("react-native");
  return function MockComponent() {
    return <View testID="catalog-tab" />;
  };
});
jest.mock("@/components/tasks/QuestModal", () => {
  const { View } = require("react-native");
  return function MockComponent() {
    return <View testID="quest-modal" />;
  };
});
jest.mock("@/components/home/InstaTrackingModal", () => {
  const { View } = require("react-native");
  return function MockComponent() {
    return <View testID="insta-modal" />;
  };
});

jest.mock("@/components/layout/NavbarItem", () => {
  const { Pressable } = require("react-native");
  return function NavbarItem({ route, onPress }) {
    return <Pressable testID={`navbar-item-${route.name}`} onPress={onPress} />;
  };
});

describe("MVP scope", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    usePathname.mockReturnValue("/tasks");
  });

  it("Tasks: shows the Today and Catalog sub-tabs", async () => {
    const { getByTestId } = await render(<TasksScreen />);

    expect(getByTestId("today-tab")).toBeTruthy();
    expect(mockNavigationRow).toHaveBeenLastCalledWith(expect.objectContaining({ tabs: ["Today", "Catalog"] }));
  });

  it("Navbar: renders the four MVP tabs in a fixed order", async () => {
    const routes = ["profile", "social", "home", "tasks"].map((name) => ({ key: `${name}-key`, name }));
    const { getAllByTestId } = await render(
      <Navbar state={{ routes, index: 0 }} emitter={{ emit: jest.fn(() => ({})) }} navigateToTab={jest.fn()} />
    );

    expect(getAllByTestId(/^navbar-item-/).map((item) => item.props.testID)).toEqual([
      "navbar-item-home",
      "navbar-item-tasks",
      "navbar-item-social",
      "navbar-item-profile"
    ]);
  });

  it("Navbar: switches tabs via the emitter and navigateToTab", async () => {
    const routes = ["home", "tasks"].map((name) => ({ key: `${name}-key`, name }));
    const emitter = { emit: jest.fn(() => ({ defaultPrevented: false })) };
    const navigateToTab = jest.fn();
    const { getByTestId } = await render(
      <Navbar state={{ routes, index: 0 }} emitter={emitter} navigateToTab={navigateToTab} />
    );

    await fireEvent.press(getByTestId("navbar-item-tasks"));

    expect(emitter.emit).toHaveBeenCalledWith({ type: "tabPress", target: "tasks-key", canPreventDefault: true });
    expect(navigateToTab).toHaveBeenCalledWith("tasks-key");
  });
});
