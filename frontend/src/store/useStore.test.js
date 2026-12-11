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

  it("verwirft beim Laden alter Stände lokal gewählte Profilbilder", () => {
    const { migrate, version } = useStore.persist.getOptions();
    const migrated = (avatar) => migrate({ profile: { name: "Anna", avatar } }, version - 1).profile;

    expect(migrated("file:///data/bild.jpg")).toEqual({ name: "Anna", avatar: null });
    expect(migrated("blob:http://localhost:8081/abc").avatar).toBeNull();
    expect(migrated("").avatar).toBeNull();
    expect(migrated("https://cdn.example/avatar.webp").avatar).toBe("https://cdn.example/avatar.webp");
  });

  it("kommt beim Migrieren auch ohne gespeichertes Profil aus", () => {
    const { migrate } = useStore.persist.getOptions();
    expect(migrate({ needsOnboarding: false }, 2)).toEqual({ needsOnboarding: false });
    expect(migrate(undefined, 2)).toEqual({});
  });
});
