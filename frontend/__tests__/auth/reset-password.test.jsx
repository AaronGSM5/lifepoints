import { fireEvent, render } from "@testing-library/react-native";
import { router, useLocalSearchParams } from "expo-router";

import { authClient, authErrorKey } from "@/api/client/authClient";
import ResetPasswordScreen from "@/app/auth/reset-password";
import useStore from "@/store/useStore";

const setup = async () => {
  const utils = await render(<ResetPasswordScreen />);
  const passwordInputs = utils.getAllByPlaceholderText(/password/i);
  return {
    ...utils,
    passwordInput: passwordInputs[0],
    repeatPasswordInput: passwordInputs[1],
    saveButton: utils.getByRole("button", { name: /save password/i })
  };
};

const fillAndSubmit = async ({ passwordInput, repeatPasswordInput, saveButton }) => {
  await fireEvent.changeText(passwordInput, "Password123!");
  await fireEvent.changeText(repeatPasswordInput, "Password123!");
  await fireEvent.press(saveButton);
};

describe("ResetPasswordScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useLocalSearchParams.mockReturnValue({ token: "valid-token" });
    // Frisches Gerät: Onboarding nie abgeschlossen (Reset-Link aus der Mail auf einem anderen Gerät)
    useStore.setState({ hasCompletedOnboarding: false });
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should offer a new link if the link already arrived invalid", async () => {
    useLocalSearchParams.mockReturnValue({ error: "INVALID_TOKEN" });
    const { saveButton, getByRole } = await setup();
    expect(saveButton).toBeDisabled();
    expect(getByRole("button", { name: /request a new link/i })).toBeTruthy();
  });

  it("should show the success on the screen without redirecting", async () => {
    const utils = await setup();
    await fillAndSubmit(utils);

    expect(await utils.findByText("You can now log in with your new password.")).toBeTruthy();
    expect(authClient.resetPassword).toHaveBeenCalledWith({ newPassword: "Password123!", token: "valid-token" });
    expect(router.replace).not.toHaveBeenCalled();

    await fireEvent.press(utils.getByRole("button", { name: /back to login/i }));
    expect(router.replace).toHaveBeenCalledWith("/auth/login");
  });

  // Ticket osC1u9UE: Wer sein Passwort zurücksetzt, hat ein Konto, also kein Onboarding mehr danach
  it("should mark the onboarding as completed after a successful reset", async () => {
    const utils = await setup();
    await fillAndSubmit(utils);

    expect(await utils.findByText("You can now log in with your new password.")).toBeTruthy();
    expect(useStore.getState().hasCompletedOnboarding).toBe(true);
  });

  // Ticket osC1u9UE: Nur ein erfolgreicher Reset überspringt das Onboarding, ein abgelehnter Link nicht
  it.each([
    [
      "rejected token",
      () =>
        authClient.resetPassword.mockResolvedValueOnce({ data: null, error: { code: "INVALID_TOKEN", status: 400 } })
    ],
    ["other error", () => authClient.resetPassword.mockResolvedValueOnce({ data: null, error: { status: 429 } })],
    ["network error", () => authClient.resetPassword.mockRejectedValueOnce(new Error("Network Error"))]
  ])("should keep the onboarding open after a failed reset (%s)", async (_label, arrange) => {
    arrange();
    const utils = await setup();
    await fillAndSubmit(utils);

    expect(await utils.findByRole("button", { name: /save password/i })).toBeTruthy();
    expect(utils.queryByText("You can now log in with your new password.")).toBeNull();
    expect(useStore.getState().hasCompletedOnboarding).toBe(false);
  });

  it("should switch to the invalid-link state if the backend rejects the token", async () => {
    authClient.resetPassword.mockResolvedValueOnce({ data: null, error: { code: "INVALID_TOKEN", status: 400 } });
    const utils = await setup();
    await fillAndSubmit(utils);

    expect(await utils.findByRole("button", { name: /request a new link/i })).toBeTruthy();
    expect(utils.getByText("The link is invalid or has expired.")).toBeTruthy();
    expect(utils.getByRole("button", { name: /save password/i })).toBeDisabled();
  });

  it("should explain that the old password cannot be reused and keep the form", async () => {
    authClient.resetPassword.mockResolvedValueOnce({ data: null, error: { code: "PASSWORD_REUSED", status: 400 } });
    authErrorKey.mockReturnValueOnce("Your new password must be different from your old one.");
    const utils = await setup();
    await fillAndSubmit(utils);

    expect(await utils.findByText("Your new password must be different from your old one.")).toBeTruthy();
    expect(utils.queryByRole("button", { name: /request a new link/i })).toBeNull();

    // Verschwindet, sobald ein anderes Passwort eingegeben wird
    await fireEvent.changeText(utils.passwordInput, "Another123!");
    expect(utils.queryByText("Your new password must be different from your old one.")).toBeNull();
  });

  it("should show other errors inline", async () => {
    authClient.resetPassword.mockResolvedValueOnce({ data: null, error: { status: 429 } });
    authErrorKey.mockReturnValueOnce("Too many attempts. Please wait a moment and try again.");
    const utils = await setup();
    await fillAndSubmit(utils);

    expect(await utils.findByText("Too many attempts. Please wait a moment and try again.")).toBeTruthy();
    expect(utils.queryByRole("button", { name: /request a new link/i })).toBeNull();
  });

  it("should show an inline error if the request fails", async () => {
    authClient.resetPassword.mockRejectedValueOnce(new Error("Network Error"));
    const utils = await setup();
    await fillAndSubmit(utils);

    expect(await utils.findByText("Something went wrong. Please try again.")).toBeTruthy();
  });
});
