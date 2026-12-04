import { act, fireEvent, render } from "@testing-library/react-native";
import { router } from "expo-router";

import { CATALOG_VARIANTS } from "@/components/tasks/catalog/catalogVariants";
import CatalogTab from "@/components/tasks/CatalogTab";
import useStore from "@/store/useStore";

jest.mock("@/store/useStore", () => {
  const { create } = require("zustand");
  const { createDataSlice } = require("@/store/slices/createDataSlice");

  return {
    __esModule: true,
    default: create((set, get) => ({
      ...createDataSlice(set, get),
      catalogVariant: "rails",
      setCatalogVariant: (variant) => set({ catalogVariant: variant }),
      showInstaTrackingModal: false,
      addLp: jest.fn(),
      addExperience: jest.fn(),
      notifyQuestSystem: jest.fn()
    }))
  };
});

const TASKS = [
  {
    id: "t1",
    title: "Bed Boost",
    description: "Make your bed.",
    category: ["selfcare"],
    icon: "bed",
    lifepoints: 50,
    lp: 50
  },
  {
    id: "t2",
    title: "Hydration",
    description: "Drink a glass of water.",
    category: ["health"],
    icon: "water",
    lifepoints: 50,
    lp: 50,
    requiresInput: true,
    inputUnit: "glasses"
  },
  {
    id: "t3",
    title: "Kind Words",
    description: "Send a message.",
    category: ["social", "health"],
    icon: "happy",
    lifepoints: 75,
    lp: 75
  }
];

const mockUseTasks = jest.fn();
jest.mock("@/api/tasks/useTasks", () => ({ useTasks: () => mockUseTasks() }));

jest.mock("@/api/runs/useRunMutations", () => ({
  useStartRun: () => ({ mutate: jest.fn() }),
  useCompleteRun: () => ({ mutate: jest.fn() })
}));

// BaseBottomSheet animiert über ein Modal; hier zählt nur, dass die Auswahl im Store landet
jest.mock("@/components/tasks/catalog/CatalogVariantSheet", () => {
  const { Button, View } = require("react-native");
  const { CATALOG_VARIANTS: variants } = require("@/components/tasks/catalog/catalogVariants");
  return function CatalogVariantSheet({ visible, onSelect }) {
    if (!visible) return null;
    return (
      <View>
        {variants.map((variant) => (
          <Button key={variant.key} title={`pick-${variant.key}`} onPress={() => onSelect(variant.key)} />
        ))}
      </View>
    );
  };
});

jest.mock("@/hooks/useToolbarPadding", () => ({ useToolbarPadding: () => 50 }));
jest.mock("@/utils/haptics", () => ({ triggerHaptic: jest.fn() }));

describe("CatalogTab", () => {
  beforeEach(async () => {
    jest.clearAllMocks();
    mockUseTasks.mockReturnValue({ data: TASKS, isLoading: false, isError: false, refetch: jest.fn() });
    await act(() =>
      useStore.setState({ catalogVariant: "rails", trackedTasks: {}, activeTaskIds: [], completedTaskIds: [] })
    );
  });

  it.each(CATALOG_VARIANTS.map((variant) => variant.key))(
    "renders the %s variant with the catalog tasks",
    async (key) => {
      await act(() => useStore.setState({ catalogVariant: key }));
      const { getAllByText, queryAllByText, queryAllByLabelText } = await render(<CatalogTab />);

      expect(getAllByText(`catalogVariants.${key}.name`).length).toBeGreaterThan(0);
      // Orbit zeigt Titel zunächst nur als Bedienhilfe-Label, das Glücksrad erst nach dem Drehen,
      // die Türchen am Monatsersten erst nach dem Öffnen
      const titles = /Bed Boost|Hydration|Kind Words/;
      const visible =
        queryAllByText(titles).length +
        queryAllByLabelText(titles).length +
        queryAllByText("catalogVariants.shuffleSpin").length +
        queryAllByText("catalogVariants.doorsToday").length;
      expect(visible).toBeGreaterThan(0);
    }
  );

  it("lands the wheel of fortune on a task after spinning", async () => {
    jest.useFakeTimers();
    await act(() => useStore.setState({ catalogVariant: "shuffle" }));
    const { getByText, getAllByText } = await render(<CatalogTab />);

    await fireEvent.press(getByText("catalogVariants.shuffleSpin"));
    await act(() => jest.runAllTimers());

    expect(getByText("catalogVariants.shuffleAgain")).toBeTruthy();
    expect(getAllByText(/Bed Boost|Hydration|Kind Words/).length).toBeGreaterThan(0);
    jest.useRealTimers();
  });

  it("fills the time budget and adds all planned tasks to Today", async () => {
    await act(() => useStore.setState({ catalogVariant: "budget" }));
    const { getAllByLabelText, getByText, queryByText } = await render(<CatalogTab />);

    // 5 Minuten: nur ein 50-LP-Task passt
    await fireEvent.press(getAllByLabelText("catalogVariants.minutes")[0]);
    expect(getByText("catalogVariants.budgetTrackAll")).toBeTruthy();
    await fireEvent.press(getByText("catalogVariants.budgetTrackAll"));
    expect(Object.keys(useStore.getState().trackedTasks)).toHaveLength(1);
    expect(queryByText("catalogVariants.budgetTrackAll")).toBeNull();
  });

  it("runs a duel until a favorite is found", async () => {
    await act(() => useStore.setState({ catalogVariant: "duel" }));
    const { getAllByLabelText, getByText } = await render(<CatalogTab />);

    await fireEvent.press(getAllByLabelText("catalogVariants.duelPick")[0]);
    await fireEvent.press(getAllByLabelText("catalogVariants.duelPick")[1]);
    expect(getByText("catalogVariants.duelFavorite")).toBeTruthy();
  });

  it("lets the coach suggest another task and tracks an accepted one", async () => {
    await act(() => useStore.setState({ catalogVariant: "chat" }));
    const { getByText, getAllByText } = await render(<CatalogTab />);

    await fireEvent.press(getByText("catalogVariants.chatReply.another"));
    expect(getAllByText("catalogVariants.chatLeadAnother").length).toBe(1);
    await fireEvent.press(getAllByText("catalogVariants.chatAccept")[0]);
    expect(Object.keys(useStore.getState().trackedTasks)).toHaveLength(1);
    expect(getByText("catalogVariants.chatAccepted")).toBeTruthy();
  });

  it("filters the catalog in the search variant", async () => {
    await act(() => useStore.setState({ catalogVariant: "search" }));
    const { getByLabelText, queryAllByText, getByText } = await render(<CatalogTab />);

    await fireEvent.changeText(getByLabelText("catalogVariants.searchPlaceholder"), "hydr");
    expect(queryAllByText(/Bed Boost/)).toHaveLength(0);
    expect(queryAllByText(/Hydr/).length).toBeGreaterThan(0);

    await fireEvent.changeText(getByLabelText("catalogVariants.searchPlaceholder"), "xyz");
    expect(getByText("catalogVariants.searchNothing")).toBeTruthy();
  });

  it("puts tasks on the receipt and redeems them", async () => {
    await act(() => useStore.setState({ catalogVariant: "receipt" }));
    const { getByLabelText, getByText } = await render(<CatalogTab />);

    await fireEvent.press(getByLabelText("Bed Boost"));
    await fireEvent.press(getByLabelText("Kind Words"));
    expect(getByText("125 LP")).toBeTruthy();
    await fireEvent.press(getByText("catalogVariants.receiptRedeem"));
    expect(Object.keys(useStore.getState().trackedTasks).sort()).toEqual(["t1", "t3"]);
    expect(getByText("catalogVariants.receiptEmpty")).toBeTruthy();
  });

  it("switches the variant through the bottom sheet and keeps the choice in the store", async () => {
    const { getByLabelText, getByText, queryByText, getAllByText } = await render(<CatalogTab />);
    expect(queryByText("pick-magazine")).toBeNull();

    await fireEvent.press(getByLabelText("catalogVariants.switchLabel"));
    await fireEvent.press(getByText("pick-magazine"));

    expect(useStore.getState().catalogVariant).toBe("magazine");
    expect(queryByText("pick-magazine")).toBeNull();
    expect(getAllByText("catalogVariants.magazine.name").length).toBeGreaterThan(0);
  });

  it("falls back to the first variant for an unknown key", async () => {
    await act(() => useStore.setState({ catalogVariant: "gone" }));
    const { getAllByText } = await render(<CatalogTab />);
    expect(getAllByText("catalogVariants.rails.name").length).toBeGreaterThan(0);
  });

  it("tracks a task from the compact list and opens details on press", async () => {
    await act(() => useStore.setState({ catalogVariant: "list" }));
    const { getAllByLabelText, getAllByText } = await render(<CatalogTab />);

    await fireEvent.press(getAllByLabelText("catalogVariants.addToToday")[0]);
    expect(Object.keys(useStore.getState().trackedTasks)).toContain("t1");

    await fireEvent.press(getAllByText("Hydration")[0]);
    expect(router.push).toHaveBeenCalledWith("/task/t2");
  });

  it("shows the error state", async () => {
    mockUseTasks.mockReturnValue({ data: undefined, isLoading: false, isError: true, refetch: jest.fn() });
    const { getByText } = await render(<CatalogTab />);
    expect(getByText("Could not load tasks")).toBeTruthy();
  });
});
