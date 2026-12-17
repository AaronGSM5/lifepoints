import React from "react";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, fireEvent, render, waitFor } from "@testing-library/react-native";

import { profileKeys } from "@/api/profile/profileOptions";
import AvatarRejectedNotice from "@/components/profile/AvatarRejectedNotice";

let mockProfile;

jest.mock("@/hooks/useProfileView", () => ({
  useProfileView: () => ({ data: mockProfile })
}));

const MESSAGE = "Your profile picture could not be used. Please choose a different one.";

describe("AvatarRejectedNotice", () => {
  let queryClient;

  const renderNotice = (props = {}) =>
    render(
      <QueryClientProvider client={queryClient}>
        <AvatarRejectedNotice {...props} />
      </QueryClientProvider>
    );

  beforeEach(() => {
    mockProfile = { avatarStatus: null };
    // gcTime Infinity: keine Aufräum-Timer, die Jest nach den Tests offen halten
    queryClient = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    // Standard: in dieser Sitzung wurde ein Profilbild hochgeladen
    queryClient.setQueryData(profileKeys.avatarAttempt, true);
  });

  afterEach(() => {
    queryClient.clear();
  });

  it("shows the hint when the backend rejected a picture uploaded in this session", async () => {
    mockProfile = { avatarStatus: "rejected" };

    const { getByText } = await renderNotice();

    expect(getByText(MESSAGE)).toBeTruthy();
  });

  it("shows nothing without an upload in this session (e.g. after an app restart)", async () => {
    mockProfile = { avatarStatus: "rejected" };
    queryClient.clear();

    const { queryByText } = await renderNotice();

    expect(queryByText(MESSAGE)).toBeNull();
  });

  it("shows nothing while the picture is processing, finished or missing", async () => {
    for (const avatarStatus of ["processing", null, undefined]) {
      mockProfile = { avatarStatus };

      const { queryByText, unmount } = await renderNotice();

      expect(queryByText(MESSAGE)).toBeNull();
      await unmount();
    }
  });

  it("hides the hint once a new picture is chosen in the form", async () => {
    mockProfile = { avatarStatus: "rejected" };

    const { queryByText } = await renderNotice({ hidden: true });

    expect(queryByText(MESSAGE)).toBeNull();
  });

  it("can be dismissed by tapping when dismissible", async () => {
    mockProfile = { avatarStatus: "rejected" };

    const { getByText, queryByText } = await renderNotice({ dismissible: true });
    await fireEvent.press(getByText(MESSAGE));

    await waitFor(() => expect(queryByText(MESSAGE)).toBeNull());
  });

  it("shows the hint again when a new upload is rejected after dismissing", async () => {
    mockProfile = { avatarStatus: "rejected" };
    const { getByText, queryByText } = await renderNotice({ dismissible: true });
    await fireEvent.press(getByText(MESSAGE));
    await waitFor(() => expect(queryByText(MESSAGE)).toBeNull());

    // useUpdateProfile setzt das nach dem nächsten Upload wieder
    await act(async () => queryClient.setQueryData(profileKeys.avatarAttempt, true));

    await waitFor(() => expect(getByText(MESSAGE)).toBeTruthy());
  });
});
