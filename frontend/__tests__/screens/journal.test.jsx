import { fireEvent, render, screen } from "@testing-library/react-native";

import JournalPage from "@/app/journal";

// Journal aus GET /runs?status=done (useJournal: zusammengeführte Seiten + Infinite-Query-Status)
let mockJournal;
jest.mock("@/api/runs/useRuns", () => ({
  useJournal: () => mockJournal
}));

const entry = (id, time) => ({ id, runId: id, taskId: "task-1", title: `Task ${id}`, time, points: 75, type: "earn" });

const setJournal = (changes = {}) => {
  mockJournal = {
    entries: [],
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: jest.fn(),
    hasNextPage: false,
    isFetchingNextPage: false,
    fetchNextPage: jest.fn(),
    ...changes
  };
};

describe("JournalPage", () => {
  beforeEach(() => setJournal());

  // Deckt ab: ohne geladene Seite und mit Fehler kein „Noch nichts erledigt“, sondern ein neuer Versuch
  it("shows an error with retry when the journal cannot be loaded", async () => {
    setJournal({ isError: true });

    await render(<JournalPage />);

    expect(screen.getByText("Could not load your journal")).toBeTruthy();
    expect(screen.queryByText("No activity recorded")).toBeNull();

    await fireEvent.press(screen.getByText("Try again"));
    expect(mockJournal.refetch).toHaveBeenCalledTimes(1);
  });

  // Deckt ab: Cursor-Paginierung, am Listenende lädt die nächste Seite (nur wenn es eine gibt und keine schon lädt)
  it("loads the next page at the end of the list", async () => {
    const entries = [entry("run-1", "2026-12-10T08:00:00.000Z")];
    setJournal({ entries, data: { pages: [{ entries }] }, hasNextPage: true });

    await render(<JournalPage />);
    expect(screen.getByText("Task run-1")).toBeTruthy();

    await fireEvent(screen.getByTestId("journal-list"), "endReached");
    expect(mockJournal.fetchNextPage).toHaveBeenCalledTimes(1);
  });

  it("does not load more without a next page", async () => {
    const entries = [entry("run-1", "2026-12-10T08:00:00.000Z")];
    setJournal({ entries, data: { pages: [{ entries }] }, hasNextPage: false });

    await render(<JournalPage />);
    await fireEvent(screen.getByTestId("journal-list"), "endReached");

    expect(mockJournal.fetchNextPage).not.toHaveBeenCalled();
  });
});
