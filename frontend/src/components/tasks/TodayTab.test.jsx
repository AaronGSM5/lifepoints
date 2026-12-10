import { act, fireEvent, render } from "@testing-library/react-native";
import { router } from "expo-router";

import TodayTab from "@/components/tasks/TodayTab";

// Laufende Tasks aus GET /runs?status=active (Form von mapActiveRun)
let mockActiveRuns;
const mockRefetchRuns = jest.fn();
jest.mock("@/api/runs/useRuns", () => ({
  useActiveRuns: () => mockActiveRuns
}));

const mockRefetchProfile = jest.fn();
jest.mock("@/api/profile/useMyProfile", () => ({
  useMyProfile: () => ({ refetch: mockRefetchProfile })
}));

const mockCompleteTask = jest.fn();
jest.mock("@/hooks/useTaskActions", () => ({
  useTaskActions: () => ({ completeTask: mockCompleteTask, trackTask: jest.fn() })
}));

// Schlanke Liste statt AnimatedScreenList: hält die Props für die Pull-to-Refresh-Prüfung fest
let mockListProps;
jest.mock("@/components/layout/AnimatedScreenList", () => {
  const { FlatList } = require("react-native");
  return function MockAnimatedScreenList({ scrollY: _scrollY, withTopPadding: _withTopPadding, ...props }) {
    mockListProps = props;
    return <FlatList {...props} />;
  };
});

jest.mock("@/hooks/useToolbarPadding", () => ({
  useToolbarPadding: () => 50
}));

jest.mock("@/utils/haptics", () => ({
  triggerHaptic: jest.fn()
}));

const activeRun = {
  id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e",
  runId: "run-1",
  title: "Bed Boost",
  icon: "bed",
  category: "selfcare"
};

const setActiveRuns = (changes = {}) => {
  mockActiveRuns = {
    data: [],
    isLoading: false,
    isError: false,
    isRefetching: false,
    refetch: mockRefetchRuns,
    ...changes
  };
};
// Props der Liste (refreshing, onRefresh) aus dem letzten Render
const getList = () => ({ props: mockListProps });

describe("TodayTab", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setActiveRuns();
  });

  it("shows the empty state with a catalog shortcut without active runs", async () => {
    const onOpenCatalog = jest.fn();
    const { getByText } = await render(<TodayTab onOpenCatalog={onOpenCatalog} />);

    expect(getByText("No Active Tasks")).toBeTruthy();

    await fireEvent.press(getByText("Browse tasks"));
    expect(onOpenCatalog).toHaveBeenCalledTimes(1);
  });

  // Deckt ab: nach dem Login kein „Keine aktiven Tasks“, solange GET /runs lädt
  it("shows a placeholder instead of the empty state while loading", async () => {
    setActiveRuns({ data: undefined, isLoading: true });

    const { getByTestId, queryByText } = await render(<TodayTab />);

    expect(getByTestId("active-tasks-loading")).toBeTruthy();
    expect(queryByText("No Active Tasks")).toBeNull();
  });

  // Deckt ab: laufende Tasks kommen aus dem Backend (auch nach Logout, auf einem zweiten Gerät)
  it("shows the active runs from the backend and completes them", async () => {
    setActiveRuns({ data: [activeRun] });
    mockCompleteTask.mockReturnValue({ ...activeRun, completionRef: "ref-1" });

    const { getByText } = await render(<TodayTab />);
    expect(getByText("Bed Boost")).toBeTruthy();

    await fireEvent.press(getByText("Finish"));

    expect(mockCompleteTask).toHaveBeenCalledWith(activeRun.id);
    expect(router.push).toHaveBeenCalledWith({
      pathname: "/task-completed",
      params: { title: "Bed Boost", completionRef: "ref-1", redirectUrl: "/(tabs)/tasks" }
    });
  });

  // Deckt ab: kann GET /runs nicht laden, kein „Keine aktiven Tasks“ (die Tasks laufen vielleicht), sondern ein Fehler
  it("shows an error with retry instead of the empty state when loading fails", async () => {
    setActiveRuns({ data: undefined, isError: true });

    const { getByText, queryByText } = await render(<TodayTab />);

    expect(getByText("Could not load your active tasks")).toBeTruthy();
    expect(queryByText("No Active Tasks")).toBeNull();

    await fireEvent.press(getByText("Try again"));
    expect(mockRefetchRuns).toHaveBeenCalledTimes(1);
  });

  // Schlägt nur ein Nachladen fehl, bleibt der letzte Stand stehen
  it("keeps the loaded runs when a reload fails", async () => {
    setActiveRuns({ data: [activeRun], isError: true });

    const { getByText, queryByText } = await render(<TodayTab />);

    expect(getByText("Bed Boost")).toBeTruthy();
    expect(queryByText("Could not load your active tasks")).toBeNull();
  });

  // Deckt ab: der Pull-to-Refresh-Spinner erscheint nur beim Ziehen, nicht beim Nachladen nach Tracken/Abschließen
  it("shows the refresh spinner only while pulling to refresh", async () => {
    setActiveRuns({ isRefetching: true });
    let finishRefetch;
    mockRefetchRuns.mockReturnValue(new Promise((resolve) => (finishRefetch = resolve)));
    mockRefetchProfile.mockResolvedValue();

    await render(<TodayTab />);
    expect(getList().props.refreshing).toBe(false);

    await act(async () => {
      getList().props.onRefresh();
    });
    expect(getList().props.refreshing).toBe(true);
    expect(mockRefetchRuns).toHaveBeenCalledTimes(1);
    expect(mockRefetchProfile).toHaveBeenCalledTimes(1);

    await act(async () => finishRefetch());
    expect(getList().props.refreshing).toBe(false);
  });
});
