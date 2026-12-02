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
      addLp: jest.fn(),
      addExperience: jest.fn(),
      notifyQuestSystem: jest.fn()
    }))
  };
});

// Backend-Durchläufe: Katalog-Tasks im Test haben keine UUID, daher kein Aufruf
jest.mock("@/api/runs/useRunMutations", () => ({
  useStartRun: () => ({ mutate: jest.fn() }),
  useCompleteRun: () => ({ mutate: jest.fn() })
}));

jest.mock("@/hooks/useTasks", () => ({
  useTasks: () => ({ isLoading: false, isRefreshing: false, refreshTasks: jest.fn() })
}));

jest.mock("@/hooks/useToolbarPadding", () => ({
  useToolbarPadding: () => 50
}));

jest.mock("@/utils/haptics", () => ({
  triggerHaptic: jest.fn()
}));

describe("TodayTab", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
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
    await act(() => useStore.getState().trackTask(1));

    const { getByText } = await render(<TodayTab />);
    expect(getByText("Bed Boost")).toBeTruthy();

    await fireEvent.press(getByText("Finish"));

    expect(useStore.getState().activeTaskIds).toHaveLength(0);
    // completeTask vergibt XP/Quest-Fortschritt genau einmal (nicht zusätzlich im Tab)
    expect(useStore.getState().addExperience).toHaveBeenCalledTimes(1);
    expect(useStore.getState().notifyQuestSystem).toHaveBeenCalledTimes(1);
    expect(router.push).toHaveBeenCalledWith(
      expect.objectContaining({ pathname: "/task-completed", params: expect.objectContaining({ title: "Bed Boost" }) })
    );
  });
});
