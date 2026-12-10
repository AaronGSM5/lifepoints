import { fireEvent, render } from "@testing-library/react-native";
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
  mockActiveRuns = { data: [], isLoading: false, isRefetching: false, refetch: mockRefetchRuns, ...changes };
};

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
});
