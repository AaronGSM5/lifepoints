import useStore from "./useStore";

describe("useStore persist", () => {
  afterEach(() => {
    jest.restoreAllMocks();
    useStore.setState({ hydrationFailed: false });
  });

  it("markiert eine fehlgeschlagene Hydration, damit die App trotzdem startet", () => {
    jest.spyOn(console, "error").mockImplementation(() => {});
    const onFinished = useStore.persist.getOptions().onRehydrateStorage();

    onFinished(undefined, new SyntaxError("kaputtes JSON"));

    expect(useStore.getState().hydrationFailed).toBe(true);
  });

  it("lässt das Flag bei erfolgreicher Hydration unverändert", () => {
    const onFinished = useStore.persist.getOptions().onRehydrateStorage();

    onFinished(useStore.getState(), undefined);

    expect(useStore.getState().hydrationFailed).toBe(false);
  });

  it("speichert das Flag nicht", () => {
    const persisted = useStore.persist.getOptions().partialize({ ...useStore.getState(), hydrationFailed: true });
    expect(persisted).not.toHaveProperty("hydrationFailed");
  });
});
