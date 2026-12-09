import { fireEvent, render } from "@testing-library/react-native";
import { router } from "expo-router";

import OnboardingScreen from "@/app/onboarding";

const mockSetHasCompletedOnboarding = jest.fn();
let mockSlides;

jest.mock("@/store/useStore", () => {
  const store = jest.fn((selector) => selector({ setHasCompletedOnboarding: mockSetHasCompletedOnboarding }));
  store.getState = () => ({ setHasCompletedOnboarding: mockSetHasCompletedOnboarding });
  return { __esModule: true, default: store };
});

// Folienanzahl pro Test steuerbar: bei einer Folie zeigt der Button sofort "Let's go"
jest.mock("@/constants/OnboardingContent", () => ({
  get onboardingSlides() {
    return mockSlides;
  }
}));

const slide = (id) => ({ id, title: `Slide ${id}`, description: `Text ${id}`, icon: "🌍" });

// Ticket: Statuswechsel ohne eigene Navigation (Onboarding fertig → Guard leitet zum Login)
describe("OnboardingScreen", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSlides = [slide("1"), slide("2"), slide("3")];
  });

  // Deckt ab: Onboarding liegt unter src/app/onboarding.jsx und zeigt die Folien
  // Ablauf: Screen mit drei Folien rendern, erste Folie und "Continue" sichtbar
  it("zeigt die Folien und den Weiter-Button", async () => {
    const { getByText, getByRole } = await render(<OnboardingScreen />);

    expect(getByText("Slide 1")).toBeTruthy();
    expect(getByRole("button", { name: "Continue" })).toBeTruthy();
  });

  // Deckt ab: Vor der letzten Folie wird das Onboarding nicht abgeschlossen und nicht navigiert
  // Ablauf: drei Folien, "Continue" drücken, kein setHasCompletedOnboarding, keine Navigation
  it("schließt vor der letzten Folie nicht ab", async () => {
    const { getByRole } = await render(<OnboardingScreen />);
    await fireEvent.press(getByRole("button", { name: "Continue" }));

    expect(mockSetHasCompletedOnboarding).not.toHaveBeenCalled();
    expect(router.replace).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });

  // Deckt ab: Letzte Folie setzt nur den Status, die Umleitung zum Login übernimmt der Guard (keine doppelte Navigation)
  // Ablauf: je eine Folie mit anderem Inhalt (Button steht auf der letzten Folie), "Let's go" drücken, Status true, kein router.replace/push
  it.each([
    ["Folie A", [slide("A")]],
    ["Folie B", [slide("B")]]
  ])("letzte Folie setzt nur den Status (%s)", async (_label, slides) => {
    mockSlides = slides;
    const { getByRole } = await render(<OnboardingScreen />);
    await fireEvent.press(getByRole("button", { name: "Let's go" }));

    expect(mockSetHasCompletedOnboarding).toHaveBeenCalledTimes(1);
    expect(mockSetHasCompletedOnboarding).toHaveBeenCalledWith(true);
    expect(router.replace).not.toHaveBeenCalled();
    expect(router.push).not.toHaveBeenCalled();
  });
});
