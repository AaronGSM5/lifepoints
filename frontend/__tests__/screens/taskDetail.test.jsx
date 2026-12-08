import { render } from "@testing-library/react-native";
import { useLocalSearchParams } from "expo-router";

import { useTask } from "@/api/tasks/useTask";
import TaskDetailScreen from "@/app/task/[id]";
import useStore from "@/store/useStore";
import { formatHistoryDate } from "@/utils/dateHelpers";

jest.mock("@/api/tasks/useTask", () => ({ useTask: jest.fn() }));
jest.mock("@/hooks/useTaskActions", () => ({
  useTaskActions: () => ({ trackTask: jest.fn(), completeTask: jest.fn() })
}));

const TASK_ID = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const TRACKED_AT = "2026-12-08T10:15:00.000Z";

describe("Task detail", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useLocalSearchParams.mockReturnValue({ id: TASK_ID });
    useTask.mockReturnValue({
      data: { id: TASK_ID, title: "Water plants", description: "Water the plants", lifepoints: 10 },
      isLoading: false
    });
    useStore.setState({ activities: [{ id: "a1", taskId: TASK_ID, time: TRACKED_AT, points: 10 }] });
  });

  it("shows the formatted date of each history entry as text", async () => {
    const { getByText } = await render(<TaskDetailScreen />);

    expect(getByText(formatHistoryDate(TRACKED_AT))).toBeTruthy();
  });
});
