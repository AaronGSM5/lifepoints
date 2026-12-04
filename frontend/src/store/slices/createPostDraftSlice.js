import { CAPTION_MAX_LENGTH } from "@/utils/postHelpers";

// Entwurf für „Post erstellen“: verbindet Screen 1 (Bild und Task) mit Screen 2 (Beschreiben und teilen).
// Wird bewusst nicht gespeichert (fehlt in partialize), ein App-Neustart beginnt mit leerem Entwurf.
const EMPTY_DRAFT = { media: null, taskId: null, caption: "" };

export const createPostDraftSlice = (set) => ({
  postDraft: EMPTY_DRAFT,
  setPostDraftMedia: (media) => set((state) => ({ postDraft: { ...state.postDraft, media } })),
  setPostDraftTask: (taskId) => set((state) => ({ postDraft: { ...state.postDraft, taskId } })),
  setPostDraftCaption: (caption) =>
    set((state) => ({ postDraft: { ...state.postDraft, caption: (caption ?? "").slice(0, CAPTION_MAX_LENGTH) } })),
  clearPostDraft: () => set({ postDraft: EMPTY_DRAFT })
});
