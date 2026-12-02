import { Alert } from "react-native";

import { fireEvent, render, waitFor } from "@testing-library/react-native";
import { router } from "expo-router";

import { authClient } from "@/api/client/authClient";
import RegisterScreen from "@/app/auth/register";

const setup = async () => {
  const utils = await render(<RegisterScreen />);

  const passwordInputs = utils.getAllByPlaceholderText(/password/i);

  return {
    ...utils,
    nameInput: utils.getByPlaceholderText(/username/i),
    mailInput: utils.getByPlaceholderText(/mail/i),
    passwordInput: passwordInputs[0],
    repeatPasswordInput: passwordInputs[1],
    registerButton: utils.getByRole("button", { name: /register/i })
  };
};

describe("RegisterScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.spyOn(Alert, "alert").mockImplementation(() => {});
    jest.spyOn(console, "log").mockImplementation(() => {});
    jest.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("should render all elements correctly", async () => {
    const { nameInput, mailInput, passwordInput, repeatPasswordInput, registerButton } = await setup();
    expect(nameInput).toBeTruthy();
    expect(mailInput).toBeTruthy();
    expect(passwordInput).toBeTruthy();
    expect(repeatPasswordInput).toBeTruthy();
    expect(registerButton).toBeDisabled();
  });

  it("should keep the register button disabled for an invalid username", async () => {
    const { nameInput, mailInput, passwordInput, repeatPasswordInput, registerButton } = await setup();
    await fireEvent.changeText(nameInput, "ab");
    await fireEvent.changeText(mailInput, "test@test.test");
    await fireEvent.changeText(passwordInput, "Password123!");
    await fireEvent.changeText(repeatPasswordInput, "Password123!");
    expect(registerButton).toBeDisabled();
  });

  it("should enable register button if form is filled correctly", async () => {
    const { nameInput, mailInput, passwordInput, repeatPasswordInput, registerButton } = await setup();
    await fireEvent.changeText(nameInput, "TestUser");
    await fireEvent.changeText(mailInput, "test@test.test");
    expect(registerButton).toBeDisabled();
    await fireEvent.changeText(passwordInput, "weakPW");
    expect(registerButton).toBeDisabled();
    await fireEvent.changeText(passwordInput, "Password123!");
    expect(registerButton).toBeDisabled();
    await fireEvent.changeText(repeatPasswordInput, "Password");
    expect(registerButton).toBeDisabled();
    await fireEvent.changeText(repeatPasswordInput, "Password123!");
    expect(registerButton).toBeEnabled();
  });

  it("should successfully register with valid credentials", async () => {
    const { nameInput, mailInput, passwordInput, repeatPasswordInput, registerButton } = await setup();
    await fireEvent.changeText(nameInput, "TestUser");
    await fireEvent.changeText(mailInput, "test@test.test");
    await fireEvent.changeText(passwordInput, "Password123!");
    await fireEvent.changeText(repeatPasswordInput, "Password123!");
    await fireEvent.press(registerButton);
    await waitFor(() => {
      expect(authClient.signUp.email).toHaveBeenCalledWith(
        expect.objectContaining({
          email: "test@test.test",
          password: "Password123!",
          name: "TestUser",
          username: "TestUser"
        })
      );
      expect(router.replace).toHaveBeenCalledWith({
        pathname: "/auth/email-verification",
        params: { email: "test@test.test" }
      });
    });
  });

  it("should not reroute user on error", async () => {
    authClient.signUp.email.mockResolvedValueOnce({ data: null, error: { code: "USER_ALREADY_EXISTS" } });
    const { nameInput, mailInput, passwordInput, repeatPasswordInput, registerButton } = await setup();
    await fireEvent.changeText(nameInput, "TestUser");
    await fireEvent.changeText(mailInput, "test@test.test");
    await fireEvent.changeText(passwordInput, "Password123!");
    await fireEvent.changeText(repeatPasswordInput, "Password123!");
    await fireEvent.press(registerButton);
    await waitFor(() => {
      expect(Alert.alert).toHaveBeenCalled();
    });
    expect(router.replace).not.toHaveBeenCalled();
  });
});
