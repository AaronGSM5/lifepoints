import { Platform } from "react-native";

import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import * as MediaLibrary from "expo-media-library";
import { router } from "expo-router";

import CreatePostScreen from "@/app/post/create";
import useStore from "@/store/useStore";

jest.mock("expo-media-library", () => ({
  MediaType: { photo: "photo" },
  SortBy: { creationTime: "creationTime" },
  requestPermissionsAsync: jest.fn(),
  getPermissionsAsync: jest.fn(),
  getAssetsAsync: jest.fn()
}));

jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(() => Promise.resolve({ status: "granted", granted: true })),
  launchImageLibraryAsync: jest.fn()
}));

const mockCatalog = [
  { id: "t-1", title: "Joggen", icon: "run", lp: 15 },
  { id: "t-2", title: "Müll sammeln", icon: "trash", lp: 40 },
  { id: "t-3", title: "Fahrrad statt Auto", icon: "bike", lp: 30 }
];
jest.mock("@/api/tasks/useTasks", () => ({
  useTasks: () => ({ data: mockCatalog, isLoading: false, isError: false })
}));

const EMPTY_DRAFT = { media: null, taskId: null, caption: "" };
const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();

const asset = (id) => ({ id, uri: `file://photos/${id}.jpg`, width: 1080, height: 1350, creationTime: 0 });
const PAGE_1 = { assets: [asset("p1"), asset("p2"), asset("p3")], endCursor: "c1", hasNextPage: true };
const PAGE_2 = { assets: [asset("p4")], endCursor: "c2", hasNextPage: false };

const grantAccess = () => {
  MediaLibrary.getPermissionsAsync.mockResolvedValue({ status: "granted", granted: true });
  MediaLibrary.requestPermissionsAsync.mockResolvedValue({ status: "granted", granted: true });
};

const openTaskMenu = async () => {
  await fireEvent.press(screen.getByRole("button", { name: "Select task" }));
  return screen.findByTestId("task-picker-header");
};

describe("CreatePostScreen (Bild und Task wählen)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    MediaLibrary.getAssetsAsync.mockReset();
    MediaLibrary.getAssetsAsync.mockResolvedValueOnce(PAGE_1).mockResolvedValueOnce(PAGE_2);
    useStore.setState({
      postDraft: EMPTY_DRAFT,
      activities: [
        { id: "a1", taskId: "t-1", title: "Joggen", points: 15, type: "gain", icon: "run", time: hoursAgo(1) },
        { id: "a2", taskId: "t-2", title: "Müll sammeln", points: 40, type: "gain", icon: "trash", time: hoursAgo(30) }
      ]
    });
  });

  describe("gallery", () => {
    it("loads photos and preselects the newest one", async () => {
      grantAccess();
      await render(<CreatePostScreen />);

      await waitFor(() => expect(useStore.getState().postDraft.media?.uri).toBe("file://photos/p1.jpg"));
      expect(MediaLibrary.getAssetsAsync).toHaveBeenCalledWith(expect.objectContaining({ mediaType: "photo" }));
      expect(screen.getByTestId("gallery-tile-p1")).toHaveAccessibilityState({ selected: true });
      expect(screen.getByTestId("gallery-tile-p2")).not.toHaveAccessibilityState({ selected: true });
    });

    it("selects another photo when it is tapped", async () => {
      grantAccess();
      await render(<CreatePostScreen />);
      await screen.findByTestId("gallery-tile-p3");

      await fireEvent.press(screen.getByTestId("gallery-tile-p3"));

      expect(useStore.getState().postDraft.media).toEqual(
        expect.objectContaining({ uri: "file://photos/p3.jpg", width: 1080, height: 1350 })
      );
      expect(screen.getByTestId("gallery-tile-p3")).toHaveAccessibilityState({ selected: true });
      expect(screen.getByTestId("gallery-tile-p1")).not.toHaveAccessibilityState({ selected: true });
    });

    it("loads the next page when scrolled to the end", async () => {
      grantAccess();
      await render(<CreatePostScreen />);
      await screen.findByTestId("gallery-tile-p3");

      await act(async () => {
        fireEvent(screen.getByTestId("gallery-grid"), "onEndReached");
      });

      expect(await screen.findByTestId("gallery-tile-p4")).toBeTruthy();
      expect(MediaLibrary.getAssetsAsync).toHaveBeenLastCalledWith(expect.objectContaining({ after: "c1" }));
    });

    it("keeps an image the user already picked instead of preselecting the newest", async () => {
      grantAccess();
      useStore.setState({ postDraft: { ...EMPTY_DRAFT, media: { uri: "file://photos/p2.jpg" } } });
      await render(<CreatePostScreen />);
      await screen.findByTestId("gallery-tile-p2");

      expect(useStore.getState().postDraft.media.uri).toBe("file://photos/p2.jpg");
      expect(screen.getByTestId("gallery-tile-p2")).toHaveAccessibilityState({ selected: true });
    });

    it("asks for access when the gallery permission is missing", async () => {
      MediaLibrary.getPermissionsAsync.mockResolvedValue({ status: "denied", granted: false, canAskAgain: true });
      MediaLibrary.requestPermissionsAsync.mockResolvedValue({ status: "denied", granted: false, canAskAgain: true });
      await render(<CreatePostScreen />);

      expect(await screen.findByText("Allow access to your photos to choose an image.")).toBeTruthy();
      expect(MediaLibrary.getAssetsAsync).not.toHaveBeenCalled();

      MediaLibrary.requestPermissionsAsync.mockResolvedValue({ status: "granted", granted: true });
      await fireEvent.press(screen.getByRole("button", { name: "Allow access" }));

      expect(await screen.findByTestId("gallery-tile-p1")).toBeTruthy();
    });

    it("uses the system picker on the web, where there is no photo library", async () => {
      jest.replaceProperty(Platform, "OS", "web");
      ImagePicker.launchImageLibraryAsync.mockResolvedValue({
        canceled: false,
        assets: [{ uri: "blob:web-image", width: 800, height: 1000 }]
      });
      await render(<CreatePostScreen />);

      await fireEvent.press(screen.getByRole("button", { name: "Choose image" }));

      await waitFor(() => expect(useStore.getState().postDraft.media?.uri).toBe("blob:web-image"));
      expect(MediaLibrary.getAssetsAsync).not.toHaveBeenCalled();
    });
  });

  describe("task and continue", () => {
    it("keeps the arrow disabled until a task is chosen", async () => {
      grantAccess();
      await render(<CreatePostScreen />);
      await waitFor(() => expect(useStore.getState().postDraft.media).not.toBeNull());

      expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    });

    it("chooses a completed task in the menu and continues to the description", async () => {
      grantAccess();
      await render(<CreatePostScreen />);
      await waitFor(() => expect(useStore.getState().postDraft.media).not.toBeNull());

      const header = await openTaskMenu();
      await fireEvent.press(screen.getByRole("button", { name: "Joggen" }));

      expect(useStore.getState().postDraft.taskId).toBe("t-1");
      const arrow = within(header).getByRole("button", { name: "Continue" });
      expect(arrow).toBeEnabled();

      await fireEvent.press(arrow);
      expect(router.push).toHaveBeenCalledWith("/post/details");
    });

    it("shows tasks that were not completed in the last 24 h only as disabled", async () => {
      grantAccess();
      await render(<CreatePostScreen />);
      await openTaskMenu();

      // t-2 liegt 30 h zurück, t-3 wurde nie erledigt
      for (const title of ["Müll sammeln", "Fahrrad statt Auto"]) {
        const row = screen.getByRole("button", { name: title });
        expect(row).toBeDisabled();
        await fireEvent.press(row);
      }
      expect(useStore.getState().postDraft.taskId).toBeNull();
    });

    it("leads to the catalog when nothing was completed", async () => {
      grantAccess();
      useStore.setState({ activities: [] });
      await render(<CreatePostScreen />);
      await openTaskMenu();

      await fireEvent.press(screen.getByRole("button", { name: "Go to catalog" }));

      expect(router.push).toHaveBeenCalledWith("/tasks");
    });

    it("does not continue without an image", async () => {
      MediaLibrary.getPermissionsAsync.mockResolvedValue({ status: "granted", granted: true });
      MediaLibrary.getAssetsAsync.mockReset();
      MediaLibrary.getAssetsAsync.mockResolvedValue({ assets: [], endCursor: null, hasNextPage: false });
      useStore.setState({ postDraft: { ...EMPTY_DRAFT, taskId: "t-1" } });
      await render(<CreatePostScreen />);

      await waitFor(() => expect(MediaLibrary.getAssetsAsync).toHaveBeenCalled());
      expect(screen.getByRole("button", { name: "Continue" })).toBeDisabled();
    });
  });

  describe("cancel", () => {
    it("closes right away and clears the draft when no task was chosen", async () => {
      grantAccess();
      await render(<CreatePostScreen />);
      await waitFor(() => expect(useStore.getState().postDraft.media).not.toBeNull());

      await fireEvent.press(screen.getByRole("button", { name: "Close" }));

      expect(router.back).toHaveBeenCalledTimes(1);
      expect(useStore.getState().postDraft).toEqual(EMPTY_DRAFT);
    });

    it("asks before discarding a post with a chosen task", async () => {
      grantAccess();
      useStore.setState({ postDraft: { ...EMPTY_DRAFT, taskId: "t-1" } });
      await render(<CreatePostScreen />);
      await waitFor(() => expect(useStore.getState().postDraft.media).not.toBeNull());

      await fireEvent.press(screen.getByRole("button", { name: "Close" }));
      expect(screen.getByText("Discard post?")).toBeTruthy();
      expect(router.back).not.toHaveBeenCalled();

      await fireEvent.press(screen.getByRole("button", { name: "Keep editing" }));
      expect(screen.queryByText("Discard post?")).toBeNull();
      expect(useStore.getState().postDraft.taskId).toBe("t-1");

      await fireEvent.press(screen.getByRole("button", { name: "Close" }));
      await fireEvent.press(screen.getByRole("button", { name: "Discard" }));
      expect(router.back).toHaveBeenCalledTimes(1);
      expect(useStore.getState().postDraft).toEqual(EMPTY_DRAFT);
    });
  });
});
