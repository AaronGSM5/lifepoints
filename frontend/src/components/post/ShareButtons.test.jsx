import { fireEvent, render } from "@testing-library/react-native";

import ShareButtons from "./ShareButtons";

// Ticket Screen 2 „Teilen-Buttons“: „Freunde“ und „Öffentlich“ posten sofort mit ihrer Sichtbarkeit.
describe("ShareButtons", () => {
  // Deckt ab: „Freunde“ postet nur für Freunde.
  // Ablauf: Tippen auf „Friends“ → onShare("friends").
  it("posts for friends only", async () => {
    const onShare = jest.fn();
    const { getByRole } = await render(<ShareButtons onShare={onShare} loadingVisibility={null} />);

    await fireEvent.press(getByRole("button", { name: "Friends" }));

    expect(onShare).toHaveBeenCalledWith("friends");
  });

  // Deckt ab: „Öffentlich“ postet für alle.
  // Ablauf: Tippen auf „Public“ → onShare("public").
  it("posts publicly", async () => {
    const onShare = jest.fn();
    const { getByRole } = await render(<ShareButtons onShare={onShare} loadingVisibility={null} />);

    await fireEvent.press(getByRole("button", { name: "Public" }));

    expect(onShare).toHaveBeenCalledWith("public");
  });

  // Deckt ab: Ladezustand: nur der gedrückte Button lädt, beide sind gesperrt.
  // Ablauf: Für beide Varianten: beide deaktiviert, nur der gedrückte ist busy, erneutes Tippen ruft nichts auf.
  it.each(["friends", "public"])("locks both buttons while posting (%s)", async (visibility) => {
    const onShare = jest.fn();
    const { getByRole } = await render(<ShareButtons onShare={onShare} loadingVisibility={visibility} />);

    const friends = getByRole("button", { name: "Friends" });
    const pub = getByRole("button", { name: "Public" });
    expect(friends).toBeDisabled();
    expect(pub).toBeDisabled();

    // Nur der gedrückte Button zeigt den Ladezustand
    const pressed = visibility === "friends" ? friends : pub;
    const other = visibility === "friends" ? pub : friends;
    expect(pressed).toHaveAccessibilityState({ busy: true });
    expect(other).not.toHaveAccessibilityState({ busy: true });

    await fireEvent.press(friends);
    await fireEvent.press(pub);
    expect(onShare).not.toHaveBeenCalled();
  });
});
