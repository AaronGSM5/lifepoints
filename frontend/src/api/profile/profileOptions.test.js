import { AVATAR_PROCESSING_MAX_AGE_MS, isAvatarProcessing } from "./profileOptions";

describe("isAvatarProcessing", () => {
  const now = 1_000_000;
  const upload = { uri: "file://neu.jpg", previousAvatar: "https://cdn/alt.webp", startedAt: now - 1000 };

  it("is true while GET /me still returns the previous picture", () => {
    expect(isAvatarProcessing(upload, { avatar: "https://cdn/alt.webp" }, now)).toBe(true);
  });

  it("is false once the backend returns a different picture", () => {
    expect(isAvatarProcessing(upload, { avatar: "https://cdn/neu.webp" }, now)).toBe(false);
  });

  it("is false as soon as the backend reports the picture as rejected", () => {
    expect(isAvatarProcessing(upload, { avatar: "https://cdn/alt.webp", avatarStatus: "rejected" }, now)).toBe(false);
  });

  it("is false after the maximum processing time", () => {
    const old = { ...upload, startedAt: now - AVATAR_PROCESSING_MAX_AGE_MS };
    expect(isAvatarProcessing(old, { avatar: "https://cdn/alt.webp" }, now)).toBe(false);
  });

  it("is false without an upload or without a profile", () => {
    expect(isAvatarProcessing(undefined, { avatar: null }, now)).toBe(false);
    expect(isAvatarProcessing(null, { avatar: null }, now)).toBe(false);
    expect(isAvatarProcessing(upload, undefined, now)).toBe(false);
  });
});
