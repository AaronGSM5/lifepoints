import { act, fireEvent, render } from "@testing-library/react-native";
import { router } from "expo-router";

import TodayTab from "@/components/tasks/TodayTab";
import { FEATURES } from "@/constants/FeatureFlags";
import useStore from "@/store/useStore";

jest.mock("@/constants/FeatureFlags", () => {
  const actual = jest.requireActual("@/constants/FeatureFlags");
  return { ...actual, FEATURES: { ...actual.FEATURES } };
});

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
  const initialDoneTasksFlag = FEATURES.doneTasks;

  beforeEach(async () => {
    jest.clearAllMocks();
    FEATURES.doneTasks = initialDoneTasksFlag;
    await act(() => useStore.setState({ activeTaskIds: [], trackedTasks: {}, completedTaskIds: [], activities: [] }));
  });

  afterAll(() => {
    FEATURES.doneTasks = initialDoneTasksFlag;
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

  it("hides the done tasks section while the feature flag is off", async () => {
    FEATURES.doneTasks = false;
    await act(() => {
      useStore.getState().trackTask(1);
      useStore.getState().completeTask(1);
    });

    const { queryByTestId } = await render(<TodayTab />);
    expect(queryByTestId("done-tasks-section")).toBeNull();
  });

  it("lists only today's completed tasks when the feature flag is on", async () => {
    FEATURES.doneTasks = true;
    await act(() => {
      useStore.getState().trackTask(1);
      useStore.getState().completeTask(1);
      useStore.setState((state) => ({
        activities: [
          ...state.activities,
          { id: "old", taskId: 2, title: "One-Item Tidy", points: 1000, time: "2020-01-01T10:00:00.000Z" }
        ]
      }));
    });

    const { getByTestId, getByText, queryByText } = await render(<TodayTab />);

    expect(getByTestId("done-tasks-section")).toBeTruthy();
    expect(getByText("Done Tasks (1)")).toBeTruthy();
    expect(getByText("Bed Boost")).toBeTruthy();
    expect(queryByText("One-Item Tidy")).toBeNull();
  });
});
