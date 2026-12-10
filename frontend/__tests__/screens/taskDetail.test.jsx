import { render, screen } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";

import TaskDetailScreen from "@/app/task/[id]";
import { formatHistoryDate } from "@/utils/dateHelpers";

const TASK_ID = "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e";

// GET /tasks/:id (Form von mapTask)
jest.mock("@/api/tasks/useTask", () => ({
  useTask: () => ({
    data: {
      id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e",
      title: "Bed Boost",
      description: "Make your bed",
      category: ["home"],
      lifepoints: 75,
      isLocked: false
    },
    isLoading: false
  })
}));

// Eigene erledigte Durchläufe (GET /runs?status=done&taskId=…, Form von mapDoneRun)
let mockHistory;
jest.mock("@/api/runs/useRuns", () => ({
  useTaskHistory: () => ({ data: mockHistory })
}));

jest.mock("@/hooks/useTaskActions", () => ({
  useTaskActions: () => ({ trackTask: jest.fn(), completeTask: jest.fn() })
}));

jest.mock("@/utils/haptics", () => ({ triggerHaptic: jest.fn() }));

describe("TaskDetailScreen", () => {
  beforeEach(() => {
    useLocalSearchParams.mockReturnValue({ id: TASK_ID });
    mockHistory = [];
  });

  // Deckt ab (Regression): mit erledigten Durchläufen stürzte die Seite ab, weil `subtitle` eine Funktion war
  // („Functions are not valid as a React child“)
  it("shows the date of every completed run in the history", async () => {
    mockHistory = [{ id: "run-1", runId: "run-1", taskId: TASK_ID, time: "2026-12-09T08:30:00.000Z", points: 75 }];

    await render(<TaskDetailScreen />);

    expect(screen.getByText("Bed Boost")).toBeTruthy();
    expect(screen.getByText(formatHistoryDate("2026-12-09T08:30:00.000Z"))).toBeTruthy();
  });
});
