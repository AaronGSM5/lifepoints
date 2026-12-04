import { fireEvent, render, screen } from "@testing-library/react-native";
import { router } from "expo-router";

import PostDetailsScreen from "@/app/post/details";
import { useKeyboardVisible } from "@/hooks/useKeyboardVisible";
import useStore from "@/store/useStore";

jest.mock("@/hooks/useKeyboardVisible", () => ({ useKeyboardVisible: jest.fn(() => false) }));

const EMPTY_DRAFT = { media: null, taskId: null, caption: "" };
const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();

const DRAFT = { media: { uri: "file://photos/p1.jpg", width: 1080, height: 1350 }, taskId: "t-2", caption: "" };
const ACTIVITIES = [
  { id: "a1", taskId: "t-1", title: "Joggen", points: 15, type: "gain", icon: "run", time: hoursAgo(1) },
  { id: "a2", taskId: "t-2", title: "Müll sammeln", points: 40, type: "gain", icon: "trash", time: hoursAgo(3) }
];

// Ticket Screen 2 „Beschreiben und teilen“ (src/app/post/details.jsx). Scope „Nur UI und Flow“: Posten bleibt lokal über addPost.
describe("PostDetailsScreen (Beschreiben und teilen)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    useKeyboardVisible.mockReturnValue(false);
    useStore.setState({
      postDraft: DRAFT,
      activities: ACTIVITIES,
      myPosts: [],
      profile: { ...useStore.getState().profile, username: "mira.lp", name: "Mira" }
    });
  });

  // Deckt ab: Bildkarte mit Task-Chip (Titel, +LP) und Beschreibungskarte mit Benutzername.
  // Ablauf: Entwurf mit t-2 → Bild, „Müll sammeln“, „+40 LP“ und „mira.lp“ sichtbar, der andere Task nicht.
  it("shows the image with a chip for the chosen task", async () => {
    await render(<PostDetailsScreen />);

    expect(screen.getByTestId("post-image")).toBeTruthy();
    expect(screen.getByText("Müll sammeln")).toBeTruthy();
    expect(screen.getByText("+40 LP")).toBeTruthy();
    expect(screen.queryByText("Joggen")).toBeNull();
    expect(screen.getByText("mira.lp")).toBeTruthy();
  });

  // Deckt ab: Zähler „x / 500“, höchstens 500 Zeichen.
  // Ablauf: Start „0 / 500“; „Hallo“ tippen → „5 / 500“, Text im Entwurf, Eingabefeld mit maxLength 500.
  it("counts the caption characters up to 500", async () => {
    await render(<PostDetailsScreen />);
    expect(screen.getByText("0 / 500")).toBeTruthy();

    await fireEvent.changeText(screen.getByPlaceholderText("Write a caption..."), "Hallo");

    expect(screen.getByText("5 / 500")).toBeTruthy();
    expect(useStore.getState().postDraft.caption).toBe("Hallo");
    expect(screen.getByPlaceholderText("Write a caption...")).toHaveProp("maxLength", 500);
  });

  // Deckt ab: Zurück und wieder vor: Beschreibung bleibt.
  // Ablauf: Entwurf mit Text → Feld zeigt ihn, Zähler „8 / 500“.
  it("keeps a caption that was already written", async () => {
    useStore.setState({ postDraft: { ...DRAFT, caption: "Schon da" } });
    await render(<PostDetailsScreen />);

    expect(screen.getByDisplayValue("Schon da")).toBeTruthy();
    expect(screen.getByText("8 / 500")).toBeTruthy();
  });

  // Deckt ab: Jeder Button postet sofort mit seiner Sichtbarkeit; danach zurück zum Feed (Entscheidung: /home).
  // Ablauf: Für „Friends“ (isPublic false) und „Public“ (true): Post mit Bild, getrimmter Beschreibung, Task-Daten und Username; Entwurf leer; Stack geschlossen und /home.
  it.each([
    ["Friends", false],
    ["Public", true]
  ])("posts via „%s“ and goes back to the feed", async (button, isPublic) => {
    // Vorbereitung: Beschreibung mit Leerzeichen am Rand
    useStore.setState({ postDraft: { ...DRAFT, caption: "  5 kg Müll gesammelt  " } });
    await render(<PostDetailsScreen />);

    // Aktion: Teilen-Button drücken
    await fireEvent.press(screen.getByRole("button", { name: button }));

    // Erwartung: genau ein Post mit allen Daten, Entwurf leer, zurück zum Feed
    const [post] = useStore.getState().myPosts;
    expect(post).toEqual(
      expect.objectContaining({
        type: "image",
        image: "file://photos/p1.jpg",
        description: "5 kg Müll gesammelt",
        taskId: "t-2",
        taskName: "Müll sammeln",
        taskPoints: 40,
        username: "mira.lp",
        isPublic
      })
    );
    expect(useStore.getState().myPosts).toHaveLength(1);
    expect(useStore.getState().postDraft).toEqual(EMPTY_DRAFT);
    expect(router.dismissAll).toHaveBeenCalled();
    expect(router.replace).toHaveBeenCalledWith("/home");
  });

  // Deckt ab: Beschreibung ist optional.
  // Ablauf: Ohne Text „Public“ → Post mit leerer Beschreibung.
  it("allows posting without a caption", async () => {
    await render(<PostDetailsScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Public" }));

    expect(useStore.getState().myPosts[0].description).toBe("");
  });

  // Deckt ab: Topbar „←“: zurück zu Screen 1, Bild und Task bleiben gewählt.
  // Ablauf: „Back“ → router.back, Entwurf unverändert, kein Post.
  it("goes back to the image selection and keeps image, task and caption", async () => {
    useStore.setState({ postDraft: { ...DRAFT, caption: "Entwurf" } });
    await render(<PostDetailsScreen />);

    await fireEvent.press(screen.getByRole("button", { name: "Back" }));

    expect(router.back).toHaveBeenCalledTimes(1);
    expect(useStore.getState().postDraft).toEqual({ ...DRAFT, caption: "Entwurf" });
    expect(useStore.getState().myPosts).toHaveLength(0);
  });

  // Deckt ab: Tastatur offen: Bild schrumpft zur kleinen Vorschau, die Buttons bleiben sichtbar.
  // Ablauf: useKeyboardVisible true → kompaktes Bild statt großem, beide Buttons da.
  it("shrinks the image next to the text while the keyboard is open and keeps the share buttons", async () => {
    useKeyboardVisible.mockReturnValue(true);
    await render(<PostDetailsScreen />);

    expect(screen.getByTestId("post-image-compact")).toBeTruthy();
    expect(screen.queryByTestId("post-image")).toBeNull();
    expect(screen.getByRole("button", { name: "Friends" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Public" })).toBeTruthy();
  });

  // Deckt ab: Edge-Case: Screen 2 ohne vollständigen Entwurf (z. B. Deep Link, App-Neustart).
  // Ablauf: Ohne Bild bzw. ohne Task → zurück zu /post/create, keine Buttons.
  it.each([
    ["without an image", { ...DRAFT, media: null }],
    ["without a task", { ...DRAFT, taskId: null }]
  ])("sends the user back to the selection when opened %s", async (_, draft) => {
    useStore.setState({ postDraft: draft });
    await render(<PostDetailsScreen />);

    expect(router.replace).toHaveBeenCalledWith("/post/create");
    expect(screen.queryByRole("button", { name: "Public" })).toBeNull();
  });

  // Deckt ab: Edge-Case: Task ist beim Schreiben älter als 24 h geworden (Backend würde ablehnen).
  // Ablauf: Erledigung 25 h alt → zurück zu /post/create, kein Post.
  it("does not post a task that is no longer within the last 24 h", async () => {
    useStore.setState({
      activities: [{ ...ACTIVITIES[1], time: hoursAgo(25) }]
    });
    await render(<PostDetailsScreen />);

    expect(router.replace).toHaveBeenCalledWith("/post/create");
    expect(useStore.getState().myPosts).toHaveLength(0);
  });
});
