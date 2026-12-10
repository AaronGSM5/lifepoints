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

jest.mock("@/components/post/TaskSelector", () => {
  const { Button, View } = require("react-native");
  return function TaskSelector({ tasks, onSelectTask }) {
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
    mockJournal = [
      { id: "run-1", runId: "run-1", taskId, title: "Bed Boost", icon: "bed", time: new Date().toISOString(), points: 50 }
    ];
    ImagePicker.requestMediaLibraryPermissionsAsync.mockResolvedValue({ status: "granted" });
    ImagePicker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [asset] });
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
