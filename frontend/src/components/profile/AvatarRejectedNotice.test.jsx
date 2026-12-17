import { fireEvent, render } from "@testing-library/react-native";

import AvatarRejectedNotice from "@/components/profile/AvatarRejectedNotice";

let mockProfile;

jest.mock("@/hooks/useProfileView", () => ({
  useProfileView: () => ({ data: mockProfile })
}));

const MESSAGE = "Your profile picture could not be used. Please choose a different one.";

describe("AvatarRejectedNotice", () => {
  beforeEach(() => {
    mockProfile = { avatarStatus: null };
  });

  it("shows the hint when the backend rejected the profile picture", async () => {
    mockProfile = { avatarStatus: "rejected" };

    const { getByText } = await render(<AvatarRejectedNotice />);

    expect(getByText(MESSAGE)).toBeTruthy();
  });

  it("shows nothing while the picture is processing, finished or missing", async () => {
    for (const avatarStatus of ["processing", null, undefined]) {
      mockProfile = { avatarStatus };

      const { queryByText, unmount } = await render(<AvatarRejectedNotice />);

      expect(queryByText(MESSAGE)).toBeNull();
      await unmount();
    }
  });

  it("hides the hint once a new picture is chosen in the form", async () => {
    mockProfile = { avatarStatus: "rejected" };

    const { queryByText } = await render(<AvatarRejectedNotice hidden />);

    expect(queryByText(MESSAGE)).toBeNull();
  });

  it("can be dismissed by tapping when dismissible", async () => {
    mockProfile = { avatarStatus: "rejected" };

    const { getByText, queryByText } = await render(<AvatarRejectedNotice dismissible />);
    await fireEvent.press(getByText(MESSAGE));

    expect(queryByText(MESSAGE)).toBeNull();
  });

  it("shows the hint again when a new upload is rejected after dismissing", async () => {
    mockProfile = { avatarStatus: "rejected" };
    const { getByText, queryByText, rerender } = await render(<AvatarRejectedNotice dismissible />);
    await fireEvent.press(getByText(MESSAGE));

    mockProfile = { avatarStatus: "processing" };
    await rerender(<AvatarRejectedNotice dismissible />);
    expect(queryByText(MESSAGE)).toBeNull();

    mockProfile = { avatarStatus: "rejected" };
    await rerender(<AvatarRejectedNotice dismissible />);
    expect(getByText(MESSAGE)).toBeTruthy();
  });
});
