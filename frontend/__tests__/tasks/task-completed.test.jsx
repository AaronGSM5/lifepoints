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

  it("shows no points when the completion failed", async () => {
    useCompletionReward.mockReturnValue({ status: "error", lifepoints: null });

    await render(<TaskCompletedScreen />);

    expect(screen.queryByTestId("lp-reward")).toBeNull();
    expect(screen.queryByTestId("reward-skeleton")).toBeNull();
    expect(screen.getByText("Bed Boost")).toBeTruthy();
  });
});
