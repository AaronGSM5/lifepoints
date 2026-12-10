import { render, screen } from "@testing-library/react-native";

import FeedItem from "@/components/home/FeedItem";

jest.mock("@/store/useStore", () => {
  const state = { profile: { username: "mira.lp", name: "Mira" }, trackEvent: jest.fn() };
  return { __esModule: true, default: (selector) => selector(state) };
});

const post = {
  id: "p1",
  username: "mira.lp",
  description: "Bett gemacht",
  image: null,
  initialLikes: 0,
  taskId: "task-1",
  taskName: "Bed Boost",
  taskPoints: 50,
  createdAt: "2026-12-10T09:00:00.000Z",
  now: new Date("2026-12-10T10:00:00.000Z").getTime()
};

describe("FeedItem", () => {
  // Direkt nach POST /posts: das Bild wird noch geprüft, nur der Autor sieht den Post
  it("tells the author that a new post is still being checked", async () => {
    await render(<FeedItem {...post} status="processing" />);

    expect(screen.getByText("Your post is being checked and will be visible to others shortly.")).toBeTruthy();
  });

  // Bild abgelehnt (kaputt, falsches Format oder Moderation): nur der Autor sieht den Post
  it("tells the author that the image of a hidden post could not be published", async () => {
    await render(<FeedItem {...post} status="hidden" />);

    expect(screen.getByText("Your image could not be published. Only you can see this post.")).toBeTruthy();
  });

  it("shows no hint for published posts", async () => {
    await render(<FeedItem {...post} status="published" />);

    expect(screen.queryByText("Your image could not be published. Only you can see this post.")).toBeNull();
    expect(screen.queryByText("Your post is being checked and will be visible to others shortly.")).toBeNull();
  });
});
