import { render } from "@testing-library/react-native";

import CreatePost from "@/app/post/create";

// Erledigte Durchläufe aus GET /runs?status=done (Form von mapDoneRun, neueste zuerst)
let mockEntries;
jest.mock("@/api/runs/useRuns", () => ({
  useJournal: () => ({ entries: mockEntries })
}));

// POST /posts (Bild-Upload + Post); hier geht es nur um die Taskauswahl
jest.mock("@/api/posts/usePosts", () => ({
  useCreatePost: () => ({ mutate: jest.fn(), isPending: false })
}));

jest.mock("@/store/useStore", () => {
  const store = jest.fn((selector) => selector({ profile: { username: "mira.lp" }, addPost: jest.fn() }));
  return { __esModule: true, default: store };
});

jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn()
}));

jest.mock("@/components/layout/ScreenWrapper", () => {
  const { View } = require("react-native");
  return function ScreenWrapper({ children }) {
    return <View>{children}</View>;
  };
});

jest.mock("@/components/layout/ScreenFooter", () => {
  const { View } = require("react-native");
  return function ScreenFooter({ children }) {
    return <View>{children}</View>;
  };
});

jest.mock("@/components/post/MediaUploader", () => () => null);

// Hält die angebotenen Tasks fest
let mockSelectableTasks;
jest.mock("@/components/post/TaskSelector", () => {
  return function TaskSelector({ tasks }) {
    mockSelectableTasks = tasks;
    return null;
  };
});

const HOUR = 60 * 60 * 1000;
const done = (runId, taskId, hoursAgo) => ({
  id: runId,
  runId,
  taskId,
  title: `Task ${taskId}`,
  icon: "bed",
  time: new Date(Date.now() - hoursAgo * HOUR).toISOString(),
  points: 75,
  type: "earn"
});

describe("CreatePost", () => {
  beforeEach(() => {
    mockSelectableTasks = undefined;
  });

  // Deckt ab: Auswahl aus dem Journal (Server), nur Tasks der letzten 24 h, je Task der neueste Durchlauf
  it("offers each task completed in the last 24 hours once, with its newest run", async () => {
    mockEntries = [
      done("run-3", "task-a", 1),
      done("run-2", "task-b", 2),
      done("run-1", "task-a", 5),
      done("run-0", "task-c", 30)
    ];

    await render(<CreatePost />);

    expect(mockSelectableTasks).toEqual([
      { id: "task-a", runId: "run-3", title: "Task task-a", icon: "bed", points: 75 },
      { id: "task-b", runId: "run-2", title: "Task task-b", icon: "bed", points: 75 }
    ]);
  });

  it("offers no task without a completion in the last 24 hours", async () => {
    mockEntries = [done("run-0", "task-c", 30)];

    const { getByText } = await render(<CreatePost />);

    expect(mockSelectableTasks).toBeUndefined();
    expect(getByText("No available tasks")).toBeTruthy();
  });
});
