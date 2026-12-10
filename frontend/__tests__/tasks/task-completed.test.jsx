import { render, screen } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";

import { useCompletionReward } from "@/api/runs/useCompletionReward";
import TaskCompletedScreen from "@/app/task-completed";

jest.mock("@/api/runs/useCompletionReward", () => ({ useCompletionReward: jest.fn() }));

jest.mock("@/components/ui/BaseBottomSheet", () => {
  const { View } = require("react-native");
  return function BaseBottomSheet({ children }) {
    return <View>{children}</View>;
  };
});

jest.mock("@/components/ui/AnimatedLpReward", () => {
  const { Text } = require("react-native");
  return function AnimatedLpReward({ points }) {
    return <Text testID="lp-reward">{points}</Text>;
  };
});

describe("TaskCompletedScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useLocalSearchParams.mockReturnValue({ title: "Bed Boost", completionRef: "ref-1" });
  });

  it("shows a placeholder while the server has not answered", async () => {
    useCompletionReward.mockReturnValue({ status: "pending", lifepoints: null });

    await render(<TaskCompletedScreen />);

    expect(useCompletionReward).toHaveBeenCalledWith("ref-1");
    expect(screen.getByTestId("reward-skeleton")).toBeTruthy();
    expect(screen.queryByTestId("lp-reward")).toBeNull();
  });

  // Deckt ab: angezeigt werden die gutgeschriebenen LP (75 × 1,2 Bonus = 90), nicht die Basispunkte
  it("shows the LP the server awarded", async () => {
    useCompletionReward.mockReturnValue({ status: "success", lifepoints: 90 });

    await render(<TaskCompletedScreen />);

    expect(screen.getByTestId("lp-reward")).toHaveTextContent("90");
    expect(screen.queryByTestId("reward-skeleton")).toBeNull();
  });

  // Deckt ab: Neuladen im Web, App-Neustart oder Deep-Link. Kein Platzhalter, der nie verschwindet, kein Fehler.
  it("shows neither a placeholder nor points when the completion is unknown", async () => {
    useCompletionReward.mockReturnValue({ status: "unknown", lifepoints: null });

    await render(<TaskCompletedScreen />);

    expect(screen.queryByTestId("reward-skeleton")).toBeNull();
    expect(screen.queryByTestId("lp-reward")).toBeNull();
    expect(screen.getByText("Task Complete!")).toBeTruthy();
    expect(screen.queryByText("Not counted")).toBeNull();
  });

  it("shows no points when the completion failed", async () => {
    useCompletionReward.mockReturnValue({ status: "error", lifepoints: null });

    await render(<TaskCompletedScreen />);

    expect(screen.queryByTestId("lp-reward")).toBeNull();
    expect(screen.queryByTestId("reward-skeleton")).toBeNull();
    expect(screen.getByText("Bed Boost")).toBeTruthy();
  });

  // Deckt ab: Ablehnung wegen Tageslimit zeigt den Grund statt „Aufgabe erledigt!“ ohne Punkte
  it.each([
    ["daily_task_limit_reached", "You have already completed this task 3 times today. It will count again tomorrow."],
    ["daily_limit_reached", "You have reached today's limit of 30 completed tasks. It will count again tomorrow."]
  ])("explains a rejection with %s", async (errorCode, message) => {
    useCompletionReward.mockReturnValue({ status: "error", lifepoints: null, errorCode });

    await render(<TaskCompletedScreen />);

    expect(screen.getByText(message)).toBeTruthy();
    expect(screen.getByText("Not counted")).toBeTruthy();
    expect(screen.queryByText("Task Complete!")).toBeNull();
    expect(screen.queryByTestId("lp-reward")).toBeNull();
  });

  it("shows a generic message for other errors", async () => {
    useCompletionReward.mockReturnValue({ status: "error", lifepoints: null, errorCode: "internal_error" });

    await render(<TaskCompletedScreen />);

    expect(screen.getByText("Your completion could not be saved. Please try again.")).toBeTruthy();
  });

  it("shows no error message on success", async () => {
    useCompletionReward.mockReturnValue({ status: "success", lifepoints: 90 });

    await render(<TaskCompletedScreen />);

    expect(screen.getByText("Task Complete!")).toBeTruthy();
    expect(screen.queryByText("Not counted")).toBeNull();
    expect(screen.queryByText("Your completion could not be saved. Please try again.")).toBeNull();
  });
});
