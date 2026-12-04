import { fireEvent, render } from "@testing-library/react-native";

import PostActionBar from "./PostActionBar";

const setup = (props = {}) =>
  render(
    <PostActionBar taskTitle={null} canContinue={false} onPressTask={jest.fn()} onContinue={jest.fn()} {...props} />
  );

describe("PostActionBar", () => {
  it("asks for a task while none is selected", async () => {
    const { getByRole } = await setup();
    expect(getByRole("button", { name: "Select task" })).toBeTruthy();
  });

  it("shows the title of the selected task", async () => {
    const { getByRole, queryByRole } = await setup({ taskTitle: "Müll sammeln" });
    expect(getByRole("button", { name: "Müll sammeln" })).toBeTruthy();
    expect(queryByRole("button", { name: "Select task" })).toBeNull();
  });

  it("opens the task menu when the task selection is pressed", async () => {
    const onPressTask = jest.fn();
    const { getByRole } = await setup({ onPressTask });
    await fireEvent.press(getByRole("button", { name: "Select task" }));
    expect(onPressTask).toHaveBeenCalledTimes(1);
  });

  it("disables the arrow until it can continue", async () => {
    const onContinue = jest.fn();
    const { getByRole } = await setup({ onContinue });
    const arrow = getByRole("button", { name: "Continue" });

    expect(arrow).toBeDisabled();
    await fireEvent.press(arrow);
    expect(onContinue).not.toHaveBeenCalled();
  });

  it("continues when image and task are set", async () => {
    const onContinue = jest.fn();
    const { getByRole } = await setup({ taskTitle: "Joggen", canContinue: true, onContinue });
    const arrow = getByRole("button", { name: "Continue" });

    expect(arrow).toBeEnabled();
    await fireEvent.press(arrow);
    expect(onContinue).toHaveBeenCalledTimes(1);
  });
});
