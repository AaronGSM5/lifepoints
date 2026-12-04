import { createStore } from "zustand/vanilla";

import useStore from "@/store/useStore";

import { createPostDraftSlice } from "./createPostDraftSlice";

const EMPTY_DRAFT = { media: null, taskId: null, caption: "" };

describe("createPostDraftSlice", () => {
  let store;

  beforeEach(() => {
    store = createStore((set, get) => ({ ...createPostDraftSlice(set, get) }));
  });

  it("starts with an empty draft", () => {
    expect(store.getState().postDraft).toEqual(EMPTY_DRAFT);
  });

  it("keeps image, task and caption independently", () => {
    store.getState().setPostDraftMedia({ uri: "file://a.jpg", width: 1080, height: 1350 });
    store.getState().setPostDraftTask("t-1");
    store.getState().setPostDraftCaption("Heute 5 km gelaufen");

    expect(store.getState().postDraft).toEqual({
      media: { uri: "file://a.jpg", width: 1080, height: 1350 },
      taskId: "t-1",
      caption: "Heute 5 km gelaufen"
    });

    store.getState().setPostDraftMedia({ uri: "file://b.jpg" });
    expect(store.getState().postDraft.taskId).toBe("t-1");
    expect(store.getState().postDraft.caption).toBe("Heute 5 km gelaufen");
  });

  it("cuts the caption at 500 characters", () => {
    store.getState().setPostDraftCaption("a".repeat(520));
    expect(store.getState().postDraft.caption).toHaveLength(500);

    store.getState().setPostDraftCaption("b".repeat(500));
    expect(store.getState().postDraft.caption).toBe("b".repeat(500));
  });

  it("clears the whole draft", () => {
    store.getState().setPostDraftMedia({ uri: "file://a.jpg" });
    store.getState().setPostDraftTask("t-1");
    store.getState().setPostDraftCaption("Text");

    store.getState().clearPostDraft();

    expect(store.getState().postDraft).toEqual(EMPTY_DRAFT);
  });
});

describe("useStore post draft", () => {
  it("is part of the app store but not persisted", () => {
    expect(useStore.getState().postDraft).toEqual(EMPTY_DRAFT);

    const persisted = useStore.persist.getOptions().partialize(useStore.getState());
    expect(persisted).not.toHaveProperty("postDraft");
  });
});
