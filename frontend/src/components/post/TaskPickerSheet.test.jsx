import { fireEvent, render, within } from "@testing-library/react-native";

import TaskPickerSheet from "./TaskPickerSheet";

const recent = [
  { id: "t-1", title: "Joggen", icon: "run", points: 15, completedAt: "2026-12-04T10:00:00.000Z", disabled: false },
  { id: "t-2", title: "Müll sammeln", icon: "trash", points: 40, completedAt: "2026-12-04T08:00:00.000Z", disabled: false }
];
const all = [
  { id: "t-3", title: "Fahrrad statt Auto", icon: "bike", points: 30, disabled: true },
  { id: "t-4", title: "Joga am Morgen", icon: "leaf", points: 10, disabled: true }
];

const setup = (props = {}) => {
  const handlers = {
    onClose: jest.fn(),
    onSelectTask: jest.fn(),
    onContinue: jest.fn(),
    onBrowseCatalog: jest.fn()
  };
  const utils = render(
    <TaskPickerSheet
      isVisible
      recent={recent}
      all={all}
      selectedTaskId={null}
      canContinue={false}
      {...handlers}
      {...props}
    />
  );
  return utils.then((rendered) => ({ ...rendered, ...handlers }));
};

describe("TaskPickerSheet", () => {
  it("lists recently completed tasks on top and all other tasks below", async () => {
    const { getByText, getByRole } = await setup();

    expect(getByText("Recently completed · 24 h")).toBeTruthy();
    expect(getByText("All tasks")).toBeTruthy();
    for (const task of [...recent, ...all]) {
      expect(getByRole("button", { name: task.title })).toBeTruthy();
    }
  });

  it("shows the earned LP of a completed task", async () => {
    const { getByRole } = await setup();
    expect(within(getByRole("button", { name: "Müll sammeln" })).getByText("+40 LP")).toBeTruthy();
  });

  it("selects a completed task and stays open", async () => {
    const { getByRole, onSelectTask, onClose } = await setup();

    await fireEvent.press(getByRole("button", { name: "Müll sammeln" }));

    expect(onSelectTask).toHaveBeenCalledWith("t-2");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("greys out tasks that were not completed and does not select them", async () => {
    const { getByRole, onSelectTask } = await setup();
    const row = getByRole("button", { name: "Fahrrad statt Auto" });

    expect(row).toBeDisabled();
    await fireEvent.press(row);
    expect(onSelectTask).not.toHaveBeenCalled();
  });

  it("marks the selected task", async () => {
    const { getByRole } = await setup({ selectedTaskId: "t-1" });

    expect(getByRole("button", { name: "Joggen" })).toHaveAccessibilityState({ selected: true });
    expect(getByRole("button", { name: "Müll sammeln" })).not.toHaveAccessibilityState({ selected: true });
  });

  it("filters both sections with the search field", async () => {
    const { getByPlaceholderText, getByRole, queryByRole } = await setup();

    await fireEvent.changeText(getByPlaceholderText("Search tasks"), "jo");

    expect(getByRole("button", { name: "Joggen" })).toBeTruthy();
    expect(getByRole("button", { name: "Joga am Morgen" })).toBeTruthy();
    expect(queryByRole("button", { name: "Müll sammeln" })).toBeNull();
    expect(queryByRole("button", { name: "Fahrrad statt Auto" })).toBeNull();
  });

  it("says so when the search finds nothing", async () => {
    const { getByPlaceholderText, getByText } = await setup();
    await fireEvent.changeText(getByPlaceholderText("Search tasks"), "schwimmen");
    expect(getByText("No matching tasks")).toBeTruthy();
  });

  it("points to the catalog when nothing was completed in the last 24 h", async () => {
    const { getByText, getByRole, onBrowseCatalog } = await setup({ recent: [] });

    expect(getByText("You haven't completed a task in the last 24 hours.")).toBeTruthy();
    await fireEvent.press(getByRole("button", { name: "Go to catalog" }));
    expect(onBrowseCatalog).toHaveBeenCalledTimes(1);
  });

  it("has the task bar with the arrow as its header", async () => {
    const { getByTestId, onContinue } = await setup({ selectedTaskId: "t-1", canContinue: true });
    const header = getByTestId("task-picker-header");

    expect(within(header).getByRole("button", { name: "Joggen" })).toBeTruthy();
    await fireEvent.press(within(header).getByRole("button", { name: "Continue" }));
    expect(onContinue).toHaveBeenCalledTimes(1);
  });

  it("disables the arrow in the header while it cannot continue", async () => {
    const { getByTestId, onContinue } = await setup();
    const arrow = within(getByTestId("task-picker-header")).getByRole("button", { name: "Continue" });

    expect(arrow).toBeDisabled();
    await fireEvent.press(arrow);
    expect(onContinue).not.toHaveBeenCalled();
  });
});
