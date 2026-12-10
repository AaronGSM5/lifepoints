import { fireEvent, render } from "@testing-library/react-native";

import QuestModal from "@/components/tasks/QuestModal";
import { triggerHaptic } from "@/utils/haptics";

// Quests aus GET /quests (Form von mapQuest)
let mockQuests;
let mockQuestsOptions;
const mockRefetch = jest.fn();
let mockClaim;
const mockClaimQuest = jest.fn();
jest.mock("@/api/quests/useQuests", () => ({
  useQuests: (options) => {
    mockQuestsOptions = options;
    return mockQuests;
  },
  useClaimQuest: () => mockClaim
}));

jest.mock("@/utils/haptics", () => ({ triggerHaptic: jest.fn() }));

jest.mock("@/components/ui/BaseBottomSheet", () => {
  const { View } = require("react-native");
  return function BaseBottomSheet({ isVisible, children }) {
    return isVisible ? <View testID="quest-sheet">{children}</View> : null;
  };
});

const quest = (overrides = {}) => ({
  id: "q_daily_01",
  title: "Log 2 tasks",
  period: "day",
  target: 2,
  currentProgress: 1,
  points: 50,
  completed: false,
  collected: false,
  ...overrides
});
const weekly = quest({ id: "q_weekly_03", title: "Complete 3 tasks", period: "week", target: 3, points: 300 });

const setQuests = (changes = {}) => {
  mockQuests = { data: [quest(), weekly], isError: false, refetch: mockRefetch, ...changes };
};

const renderModal = (props = {}) => render(<QuestModal visible onClose={jest.fn()} {...props} />);

describe("QuestModal", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setQuests();
    mockClaim = { mutate: mockClaimQuest, isPending: false, variables: undefined };
  });

  // Deckt ab: GET /quests läuft erst, wenn das Modal offen ist
  it("only loads the quests while visible", async () => {
    await renderModal({ visible: false });
    expect(mockQuestsOptions).toEqual({ enabled: false });

    await renderModal();
    expect(mockQuestsOptions).toEqual({ enabled: true });
  });

  it("shows the daily quests with the progress from the server and the weekly ones in the second tab", async () => {
    const { getByText, queryByText } = await renderModal();

    expect(getByText("Log 2 tasks")).toBeTruthy();
    expect(getByText("1/2")).toBeTruthy();
    expect(queryByText("Complete 3 tasks")).toBeNull();

    await fireEvent.press(getByText("This Week"));

    expect(getByText("Complete 3 tasks")).toBeTruthy();
    expect(getByText("1/3")).toBeTruthy();
  });

  it("shows a spinner while loading instead of an empty list", async () => {
    setQuests({ data: undefined });
    const { queryByText } = await renderModal();

    expect(queryByText("Log 2 tasks")).toBeNull();
    expect(queryByText("Could not load challenges")).toBeNull();
  });

  it("shows an error with a retry when the quests could not be loaded", async () => {
    setQuests({ data: undefined, isError: true });
    const { getByText } = await renderModal();

    expect(getByText("Could not load challenges")).toBeTruthy();
    await fireEvent.press(getByText("Try again"));
    expect(mockRefetch).toHaveBeenCalledTimes(1);
  });

  // Deckt ab: Einlösen geht an POST /quests/:id/claim, nicht an eine lokale Rechnung
  it("claims a completed quest on the server", async () => {
    setQuests({ data: [quest({ currentProgress: 2, completed: true })] });
    mockClaimQuest.mockImplementation((_id, { onSuccess }) => onSuccess());
    const onClose = jest.fn();
    const { getByText } = await renderModal({ onClose });

    await fireEvent.press(getByText("+50 LP"));

    expect(mockClaimQuest).toHaveBeenCalledWith("q_daily_01", expect.any(Object));
    expect(triggerHaptic).toHaveBeenCalledWith("success");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows an inline error when claiming fails unexpectedly", async () => {
    setQuests({ data: [quest({ currentProgress: 2, completed: true })] });
    jest.spyOn(console, "error").mockImplementation(() => {});
    mockClaimQuest.mockImplementation((_id, { onError }) => onError({ code: "internal_error" }));
    const { getByText } = await renderModal();

    await fireEvent.press(getByText("+50 LP"));

    expect(getByText("The reward could not be claimed. Please try again.")).toBeTruthy();
    console.error.mockRestore();
  });

  // Schon eingelöst (z. B. auf einem anderen Gerät): kein Fehler, die neu geladene Liste zeigt „Erledigt“
  it("shows no error when the quest was already claimed", async () => {
    setQuests({ data: [quest({ currentProgress: 2, completed: true })] });
    jest.spyOn(console, "error").mockImplementation(() => {});
    mockClaimQuest.mockImplementation((_id, { onError }) => onError({ code: "quest_already_claimed" }));
    const { getByText, queryByText } = await renderModal();

    await fireEvent.press(getByText("+50 LP"));

    expect(queryByText("The reward could not be claimed. Please try again.")).toBeNull();
    console.error.mockRestore();
  });

  it("does not claim a quest that is not completed and closes the modal instead", async () => {
    const onClose = jest.fn();
    const { getByText } = await renderModal({ onClose });

    await fireEvent.press(getByText("Start"));

    expect(mockClaimQuest).not.toHaveBeenCalled();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("disables a claimed quest", async () => {
    setQuests({ data: [quest({ currentProgress: 2, completed: true, collected: true })] });
    const { getByText } = await renderModal();

    await fireEvent.press(getByText("Done"));

    expect(mockClaimQuest).not.toHaveBeenCalled();
  });
});
