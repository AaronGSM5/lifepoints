import { act, fireEvent, render } from "@testing-library/react-native";
import { router } from "expo-router";

import TodayTab from "@/components/tasks/TodayTab";
import useStore from "@/store/useStore";

jest.mock("@/store/useStore", () => {
  const { create } = require("zustand");
  const { createDataSlice } = require("@/store/slices/createDataSlice");

  return {
    __esModule: true,
    default: create((set, get) => ({
      ...createDataSlice(set, get),
      notifyQuestSystem: jest.fn()
    }))
  };
});

const mockCompleteRun = jest.fn();
const mockStartRun = jest.fn();
jest.mock("@/api/runs/useRunMutations", () => ({
  useStartRun: () => ({ mutateAsync: mockStartRun }),
  useCompleteRun: () => ({ mutateAsync: mockCompleteRun })
}));

const mockRefetchProfile = jest.fn();
jest.mock("@/api/profile/useMyProfile", () => ({
  useMyProfile: () => ({ refetch: mockRefetchProfile, isRefetching: false })
}));

// Form von mapTask (GET /tasks)
const serverTask = {
  id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e",
  title: "Bed Boost",
  lifepoints: 50,
  lp: 50,
  category: ["selfcare"],
  icon: "bed"
};

jest.mock("@/hooks/useToolbarPadding", () => ({
  useToolbarPadding: () => 50
}));

jest.mock("@/utils/haptics", () => ({
  triggerHaptic: jest.fn()
}));

describe("TodayTab", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockStartRun.mockResolvedValue({ run: { id: "run-1" } });
    mockCompleteRun.mockResolvedValue({ run: { id: "run-1" } });
    await act(() => useStore.setState({ activeTaskIds: [], trackedTasks: {}, completedTaskIds: [], activities: [] }));
  });

  it("shows the empty state with a catalog shortcut without tracked tasks", async () => {
    const onOpenCatalog = jest.fn();
    const { getByText } = await render(<TodayTab onOpenCatalog={onOpenCatalog} />);

    expect(getByText("No Active Tasks")).toBeTruthy();

    await fireEvent.press(getByText("Browse tasks"));
    expect(onOpenCatalog).toHaveBeenCalledTimes(1);
  });

  it("shows tracked tasks from the store and completes them", async () => {
    await act(() => useStore.getState().trackTask(serverTask));

    const { getByText } = await render(<TodayTab />);
    expect(getByText("Bed Boost")).toBeTruthy();

    await fireEvent.press(getByText("Finish"));

    expect(useStore.getState().activeTaskIds).toHaveLength(0);
    // Abschluss geht genau einmal ans Backend (Punkte vom Server), Quest-Fortschritt genau einmal
    expect(mockStartRun).toHaveBeenCalledTimes(1);
    expect(mockStartRun).toHaveBeenCalledWith({ taskId: serverTask.id, complete: true, completionRef: expect.any(String) });
    expect(useStore.getState().notifyQuestSystem).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith(
      expect.objectContaining({
        pathname: "/task-completed",
        params: expect.objectContaining({ title: "Bed Boost", completionRef: expect.any(String) })
      })
    );
  });

  // Deckt ab: Einträge aus dem früheren lokalen Mock-Katalog (Zahlen-IDs) erscheinen nicht mehr
  it("hides old tracked tasks from the removed local catalog", async () => {
    await act(() =>
      useStore.setState({ activeTaskIds: [1], trackedTasks: { 1: { id: 1, title: "Old Mock Task", lp: 1000 } } })
    );

    const { getByText, queryByText } = await render(<TodayTab />);

    expect(queryByText("Old Mock Task")).toBeNull();
    expect(getByText("No Active Tasks")).toBeTruthy();
  });
});
