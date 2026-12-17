import { fireEvent, render, screen } from "@testing-library/react-native";

import LevelUpModal from "@/components/LevelUpModal";

describe("LevelUpModal", () => {
  it("shows only the title, the new level and a continue button", async () => {
    const onTransitionEnd = jest.fn();

    await render(<LevelUpModal visible level={7} onTransitionEnd={onTransitionEnd} />);

    expect(screen.getByText("LEVEL UP!")).toBeTruthy();
    expect(screen.getByText("7")).toBeTruthy();
    expect(screen.queryByText("You unlocked:")).toBeNull();
    expect(screen.queryByText("Collect")).toBeNull();

    await fireEvent.press(screen.getByText("Continue"));
    expect(onTransitionEnd).toHaveBeenCalledTimes(1);
  });
});
