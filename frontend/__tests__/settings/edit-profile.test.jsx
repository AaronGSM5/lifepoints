import { fireEvent, render, screen } from "@testing-library/react-native";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";

import EditProfileScreen from "@/app/setting/edit-profile";

const mockUpdateProfile = jest.fn();

jest.mock("@/api/profile/useUpdateProfile", () => ({
  useUpdateProfile: () => ({ mutateAsync: mockUpdateProfile, isPending: false })
}));

const INITIAL_PROFILE = { name: "Anna", username: "anna", description: "Hallo", avatar: null };
// Austauschbar, damit ein Test neue Profildaten vom Server nachstellen kann (z. B. GET /me nach einem Profilbild)
let mockProfile = INITIAL_PROFILE;
jest.mock("@/hooks/useProfileView", () => ({
  useProfileView: () => ({ data: mockProfile, isLoading: false })
}));

jest.mock("expo-image-picker", () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(),
  launchImageLibraryAsync: jest.fn(),
  MediaTypeOptions: { Images: "Images" }
}));

const apiError = (status, code) => Object.assign(new Error(`API error: ${status}`), { status, code });

const changeUsernameAndSave = async (username = "anna_neu") => {
  await fireEvent.changeText(screen.getByDisplayValue("anna"), username);
  await fireEvent.press(screen.getByRole("button", { name: "Save changes" }));
};

describe("EditProfileScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUpdateProfile.mockReset();
    mockProfile = INITIAL_PROFILE;
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("saves without a picture upload and closes the screen", async () => {
    mockUpdateProfile.mockResolvedValueOnce({});
    await render(<EditProfileScreen />);

    await changeUsernameAndSave();

    expect(mockUpdateProfile).toHaveBeenCalledWith({
      name: "Anna",
      username: "anna_neu",
      description: "Hallo",
      avatarImage: null
    });
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["username_taken", "This username is already taken."],
    ["invalid_username", "Username: 3–30 characters, letters, numbers, dot and underscore."]
  ])("shows %s directly at the username field and keeps the screen open", async (code, message) => {
    mockUpdateProfile.mockRejectedValueOnce(apiError(code === "username_taken" ? 409 : 422, code));
    await render(<EditProfileScreen />);

    await changeUsernameAndSave("bob");

    // AppInput hängt seinen Fehlertext als accessibilityHint an das Feld: so steht er am Benutzernamen, nicht im Footer
    expect(await screen.findByText(message)).toBeTruthy();
    expect(screen.getAllByText(message)).toHaveLength(1);
    expect(screen.getByDisplayValue("bob").props.accessibilityHint).toBe(message);
    expect(router.back).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("shows errors without a matching field above the save button", async () => {
    mockUpdateProfile.mockRejectedValueOnce(apiError(422, "content_flagged"));
    await render(<EditProfileScreen />);

    await changeUsernameAndSave();

    expect(await screen.findByText("Name or bio contains content that is not allowed.")).toBeTruthy();
    expect(screen.getByDisplayValue("anna_neu").props.accessibilityHint).toBeUndefined();
  });

  it("shows the fallback text for unknown errors and network errors", async () => {
    mockUpdateProfile.mockRejectedValueOnce(apiError(500, "internal_error"));
    await render(<EditProfileScreen />);

    await changeUsernameAndSave();
    expect(await screen.findByText("Profile could not be saved.")).toBeTruthy();

    mockUpdateProfile.mockRejectedValueOnce(new TypeError("Network request failed"));
    await fireEvent.press(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("Profile could not be saved.")).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
  });

  it("hides the save error as soon as the input changes", async () => {
    mockUpdateProfile.mockRejectedValueOnce(apiError(409, "username_taken"));
    await render(<EditProfileScreen />);

    await changeUsernameAndSave("bob");
    expect(await screen.findByText("This username is already taken.")).toBeTruthy();

    await fireEvent.changeText(screen.getByDisplayValue("bob"), "bob2");
    expect(screen.queryByText("This username is already taken.")).toBeNull();
  });

  describe("new profile data from the server", () => {
    it("keeps typed, unsaved text", async () => {
      const { rerender } = await render(<EditProfileScreen />);
      await fireEvent.changeText(screen.getByDisplayValue("Hallo"), "Neue Bio");

      mockProfile = { ...INITIAL_PROFILE, avatar: "https://cdn.example/avatar.webp" };
      await rerender(<EditProfileScreen />);

      expect(screen.getByDisplayValue("Neue Bio")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Save changes" })).toBeEnabled();
    });

    it("shows the new values when nothing was changed", async () => {
      const { rerender } = await render(<EditProfileScreen />);

      mockProfile = { ...INITIAL_PROFILE, name: "Anna B.", description: "Neu vom Server" };
      await rerender(<EditProfileScreen />);

      expect(screen.getByDisplayValue("Anna B.")).toBeTruthy();
      expect(screen.getByDisplayValue("Neu vom Server")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    });

    it("updates untouched fields and keeps edited ones", async () => {
      mockUpdateProfile.mockResolvedValueOnce({});
      const { rerender } = await render(<EditProfileScreen />);
      await fireEvent.changeText(screen.getByDisplayValue("Hallo"), "Neue Bio");

      mockProfile = { ...INITIAL_PROFILE, name: "Anna B." };
      await rerender(<EditProfileScreen />);

      expect(screen.getByDisplayValue("Anna B.")).toBeTruthy();
      expect(screen.getByDisplayValue("Neue Bio")).toBeTruthy();

      await fireEvent.press(screen.getByRole("button", { name: "Save changes" }));
      expect(mockUpdateProfile).toHaveBeenCalledWith({
        name: "Anna B.",
        username: "anna",
        description: "Neue Bio",
        avatarImage: null
      });
    });
  });

  it("shows a denied photo permission inline", async () => {
    ImagePicker.requestMediaLibraryPermissionsAsync.mockResolvedValueOnce({ status: "denied" });
    await render(<EditProfileScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "common:Change profile picture" }));

    expect(await screen.findByText("We need access to your photos to change your profile picture.")).toBeTruthy();
    expect(ImagePicker.launchImageLibraryAsync).not.toHaveBeenCalled();
  });

  it("passes the picked photo to the save, which uploads it", async () => {
    ImagePicker.requestMediaLibraryPermissionsAsync.mockResolvedValueOnce({ status: "granted" });
    ImagePicker.launchImageLibraryAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: "file://bild.jpg", mimeType: "image/jpeg", fileSize: 1000, width: 400 }]
    });
    mockUpdateProfile.mockResolvedValueOnce({});
    await render(<EditProfileScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "common:Change profile picture" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Save changes" }));

    expect(screen.queryByText("We need access to your photos to change your profile picture.")).toBeNull();
    expect(mockUpdateProfile).toHaveBeenCalledWith(
      expect.objectContaining({ avatarImage: { uri: "file://bild.jpg", mimeType: "image/jpeg", fileSize: 1000 } })
    );
    expect(router.back).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["unsupported_image_type", "This image format is not supported. Please use JPG, PNG or WebP."],
    ["image_too_large", "The image is too large (max. 10 MB)."],
    ["upload_failed", "The profile picture could not be uploaded. Please try again."],
    ["media_not_uploaded", "The profile picture could not be uploaded. Please try again."]
  ])("shows the upload error %s above the save button and keeps the screen open", async (code, message) => {
    ImagePicker.requestMediaLibraryPermissionsAsync.mockResolvedValueOnce({ status: "granted" });
    ImagePicker.launchImageLibraryAsync.mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: "file://bild.heic" }]
    });
    mockUpdateProfile.mockRejectedValueOnce(Object.assign(new Error(code), { code }));
    await render(<EditProfileScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "common:Change profile picture" }));
    await fireEvent.press(await screen.findByRole("button", { name: "Save changes" }));

    expect(await screen.findByText(message)).toBeTruthy();
    expect(router.back).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });
});
