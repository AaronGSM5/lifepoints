import { mapMe, mapProgress, toUpdateMeBody } from "./profileMappers";

const me = {
  id: "0190a5c4-7d1e-7c3a-9b2e-1f2a3b4c5d6e",
  email: "test@lifepoints.local",
  emailVerified: true,
  name: "Tester",
  username: "tester",
  image: null,
  bio: "Hallo",
  timezone: "Europe/Berlin",
  language: "de",
  createdAt: "2026-12-01T10:00:00.000Z",
  progress: { lifepoints: 120, totalEarnedLifepoints: 150, level: 3, currentXp: 40, nextLevelXp: 100, streak: 2 },
  counts: { followers: 1, following: 2, posts: 0, completedTasks: 5 }
};

describe("profileMappers", () => {
  it("maps GET /me to the profile shape of the app", () => {
    expect(mapMe(me)).toEqual(
      expect.objectContaining({
        name: "Tester",
        username: "tester",
        description: "Hallo",
        avatar: null,
        level: 3,
        profileXp: 40,
        maxXp: 100,
        lifepoints: 120,
        streak: 2
      })
    );
  });

  it("takes over the avatar status of GET /me and defaults to null", () => {
    expect(mapMe(me).avatarStatus).toBeNull();
    expect(mapMe({ ...me, avatarStatus: "rejected" }).avatarStatus).toBe("rejected");
    expect(mapMe({ ...me, avatarStatus: "processing" }).avatarStatus).toBe("processing");
  });

  it("maps the progress of a run reward like GET /me", () => {
    expect(mapProgress(me.progress)).toEqual({
      level: 3,
      profileXp: 40,
      maxXp: 100,
      lifepoints: 120,
      totalEarnedLifepoints: 150,
      streak: 2
    });
  });

  it("builds the PATCH /me body from the edit form", () => {
    expect(toUpdateMeBody({ name: " Tester ", username: " tester ", description: "Bio", avatar: "file://x" })).toEqual({
      name: "Tester",
      username: "tester",
      bio: "Bio"
    });
  });

  it("adds the avatarMediaId of a new picture to PATCH /me", () => {
    expect(toUpdateMeBody({ name: "Tester", username: "tester", description: "" }, "media-1")).toEqual({
      name: "Tester",
      username: "tester",
      bio: "",
      avatarMediaId: "media-1"
    });
  });
});
