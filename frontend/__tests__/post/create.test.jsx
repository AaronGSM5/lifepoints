import { fireEvent, render, screen } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";

import CreatePost from "@/app/post/create";

jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn()
}));

const mockCreatePost = jest.fn();
let mockIsPosting = false;
jest.mock("@/api/posts/usePosts", () => ({
  useCreatePost: () => ({ mutate: mockCreatePost, isPending: mockIsPosting })
}));

// Journal aus GET /runs?status=done (Form von mapDoneRun)
let mockJournal = [];
jest.mock("@/api/runs/useRuns", () => ({
  useJournal: () => ({ entries: mockJournal })
}));

jest.mock("@/components/layout/ScreenWrapper", () => {
  const { View } = require("react-native");
  return function ScreenWrapper({ children }) {
    return <View>{children}</View>;
  };
});

// Hält die angebotenen Tasks fest und macht sie per Button wählbar
let mockSelectableTasks;
jest.mock("@/components/post/TaskSelector", () => {
  const { Button, View } = require("react-native");
  return function TaskSelector({ tasks, onSelectTask }) {
    mockSelectableTasks = tasks;
    return (
      <View>
        {tasks.map((task) => (
          <Button key={task.id} title={`select ${task.title}`} onPress={() => onSelectTask(task.id)} />
        ))}
      </View>
    );
  };
});

jest.mock("@/components/post/MediaUploader", () => {
  const { Button } = require("react-native");
  return function MediaUploader({ pickMedia }) {
    return <Button title="pick image" onPress={pickMedia} />;
  };
});

const taskId = "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e";
const HOUR = 60 * 60 * 1000;
const done = (runId, doneTaskId, hoursAgo) => ({
  id: runId,
  runId,
  taskId: doneTaskId,
  title: `Task ${doneTaskId}`,
  icon: "bed",
  time: new Date(Date.now() - hoursAgo * HOUR).toISOString(),
  points: 75,
  type: "earn"
});
const asset = { uri: "file:///photo.jpg", mimeType: "image/jpeg", fileSize: 2000 };

const fillForm = async () => {
  await fireEvent.press(screen.getByText("select Bed Boost"));
  await fireEvent.changeText(screen.getByPlaceholderText("What did you achieve today?"), "Bett gemacht");
  await fireEvent.press(screen.getByText("pick image"));
};

describe("CreatePost", () => {
  // Globaler expo-router-Mock: useRouter() liefert immer dieselben jest.fn()
  const mockBack = useRouter().back;

  beforeEach(() => {
    jest.clearAllMocks();
    mockIsPosting = false;
    mockSelectableTasks = undefined;
    mockJournal = [
      { id: "run-1", runId: "run-1", taskId, title: "Bed Boost", icon: "bed", time: new Date().toISOString(), points: 50 }
    ];
    ImagePicker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ status: "granted" });
    ImagePicker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset] });
  });

  // Deckt ab: Auswahl aus dem Journal (Server), nur Tasks der letzten 24 h, je Task der neueste Durchlauf
  it("offers each task completed in the last 24 hours once, with its newest run", async () => {
    mockJournal = [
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
    mockJournal = [done("run-0", "task-c", 30)];

    await render(<CreatePost />);

    expect(mockSelectableTasks).toBeUndefined();
    expect(screen.getByText("No available tasks")).toBeTruthy();
  });

  // Das Backend nimmt höchstens 500 Zeichen an (CreatePostBody.caption); längere Texte lässt das Feld gar nicht zu
  it("limits the description to 500 characters", async () => {
    await render(<CreatePost />);

    expect(screen.getByPlaceholderText("What did you achieve today?").props.maxLength).toBe(500);
  });

  // Entscheidung: kein „Öffentlich teilen“-Schalter, jeder Post ist öffentlich
  it("has no switch for public sharing", async () => {
    await render(<CreatePost />);

    expect(screen.queryByText("Share publicly")).toBeNull();
  });

  // Deckt ab: der Post geht an den Server (Bild, Beschreibung, runId des erledigten Durchlaufs)
  it("creates the post on the server with the run of the selected task", async () => {
    mockCreatePost.mockImplementation((_vars, { onSuccess }) => onSuccess());
    await render(<CreatePost />);
    await fillForm();

    await fireEvent.press(screen.getByText("Post"));

    expect(mockCreatePost).toHaveBeenCalledWith(
      { image: expect.objectContaining(asset), taskRunId: "run-1", caption: "Bett gemacht" },
      expect.any(Object)
    );
    expect(mockBack).toHaveBeenCalledTimes(1);
  });

  it("requires an image", async () => {
    await render(<CreatePost />);
    await fireEvent.press(screen.getByText("select Bed Boost"));
    await fireEvent.changeText(screen.getByPlaceholderText("What did you achieve today?"), "Bett gemacht");

    await fireEvent.press(screen.getByText("Post"));

    expect(mockCreatePost).not.toHaveBeenCalled();
  });

  it("shows the reason inline when the server rejects the post and stays on the screen", async () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    mockCreatePost.mockImplementation((_vars, { onError }) => onError({ code: "run_already_posted" }));
    await render(<CreatePost />);
    await fillForm();

    await fireEvent.press(screen.getByText("Post"));

    expect(screen.getByText("You have already posted this task.")).toBeTruthy();
    expect(mockBack).not.toHaveBeenCalled();
    console.error.mockRestore();
  });

  it("shows an inline hint instead of an alert without gallery access", async () => {
    ImagePicker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ status: "denied" });
    await render(<CreatePost />);

    await fireEvent.press(screen.getByText("pick image"));

    expect(screen.getByText("We need access to your gallery so you can post pictures!")).toBeTruthy();
  });
});
