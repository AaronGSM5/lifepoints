import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import JournalPreview from "./JournalPreview";

const EMPTY_TITLE = "Your journal is still empty";

const makeActivity = (i) => ({
  id: `a${i}`,
  title: `Activity ${i}`,
  time: new Date(2026, 11, 1, 10, 0).toISOString(),
  points: 10,
  type: "earn"
});

describe("JournalPreview", () => {
  beforeEach(() => jest.clearAllMocks());

  it("should show the section with an empty state when there are no entries", async () => {
    await render(<JournalPreview activities={[]} isLoading={false} />);

    expect(screen.getByText("My Impact Journal")).toBeTruthy();
    expect(screen.getByText(EMPTY_TITLE)).toBeTruthy();
    expect(screen.getByText("Complete your first task to fill this section.")).toBeTruthy();
    expect(screen.queryByText("More")).toBeNull();
  });

  it("should show the empty state when activities are undefined", async () => {
    await render(<JournalPreview isLoading={false} />);

    expect(screen.getByText(EMPTY_TITLE)).toBeTruthy();
  });

  it("should navigate to the tasks page from the empty state CTA", async () => {
    await render(<JournalPreview activities={[]} isLoading={false} />);

    await fireEvent.press(screen.getByText("Browse tasks"));

    expect(router.push).toHaveBeenCalledWith("/tasks");
  });

  it("should show at most three entries and the More link when entries exist", async () => {
    const activities = [1, 2, 3, 4].map(makeActivity);
    await render(<JournalPreview activities={activities} isLoading={false} />);

    expect(screen.getByText("Activity 1")).toBeTruthy();
    expect(screen.getByText("Activity 3")).toBeTruthy();
    expect(screen.queryByText("Activity 4")).toBeNull();
    expect(screen.queryByText(EMPTY_TITLE)).toBeNull();

    await fireEvent.press(screen.getByText("More"));
    expect(router.push).toHaveBeenCalledWith("/journal");
  });

  it("should not show the empty state while loading", async () => {
    await render(<JournalPreview activities={[]} isLoading />);

    expect(screen.queryByText(EMPTY_TITLE)).toBeNull();
  });

  // Deckt ab: kann GET /runs?status=done nicht laden, kein „Logbuch leer“, sondern ein Fehler mit neuem Versuch
  it("should show an error with retry instead of the empty state when loading fails", async () => {
    const onRetry = jest.fn();
    await render(<JournalPreview activities={[]} isLoading={false} isError onRetry={onRetry} />);

    expect(screen.getByText("Could not load your journal")).toBeTruthy();
    expect(screen.queryByText(EMPTY_TITLE)).toBeNull();

    await fireEvent.press(screen.getByText("Try again"));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("should keep the loaded entries when a reload fails", async () => {
    await render(<JournalPreview activities={[makeActivity(1)]} isLoading={false} isError onRetry={jest.fn()} />);

    expect(screen.getByText("Activity 1")).toBeTruthy();
    expect(screen.queryByText("Could not load your journal")).toBeNull();
  });
});
