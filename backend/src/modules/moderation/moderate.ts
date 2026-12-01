// Automatische Prüfung öffentlicher Inhalte (Bilder und Texte) vor der Veröffentlichung.
// Bei einer jungen Zielgruppe ab 16 soll nichts ungeprüft öffentlich erscheinen.
export type ModerationInput = {
  readonly text?: string;
  readonly image?: { readonly data: Buffer; readonly mime: string };
};
export type ModerationResult = { readonly flagged: boolean; readonly categories: readonly string[] };
export type Moderate = (input: ModerationInput) => Promise<ModerationResult>;

const allowAll: Moderate = async () => ({ flagged: false, categories: [] });

// OpenAI Moderation API (kostenlos, prüft Text und Bild). Ohne API-Key wird nichts gesperrt.
export const createModerator = (apiKey: string | undefined, fetchFn: typeof fetch = fetch): Moderate => {
  if (!apiKey) return allowAll;
  return async (input) => {
    const parts: unknown[] = [];
    if (input.text && input.text.trim()) parts.push({ type: "text", text: input.text });
    if (input.image) {
      parts.push({
        type: "image_url",
        image_url: { url: `data:${input.image.mime};base64,${input.image.data.toString("base64")}` }
      });
    }
    if (parts.length === 0) return { flagged: false, categories: [] };
    const res = await fetchFn("https://api.openai.com/v1/moderations", {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({ model: "omni-moderation-latest", input: parts })
    });
    // Fehler führen zu einem Wiederholversuch des Jobs statt zu einer ungeprüften Veröffentlichung.
    if (!res.ok) throw new Error(`Moderation fehlgeschlagen: ${res.status}`);
    const body = (await res.json()) as { results: { flagged: boolean; categories: Record<string, boolean> }[] };
    const flagged = body.results.some((r) => r.flagged);
    const categories = body.results.flatMap((r) => Object.keys(r.categories).filter((k) => r.categories[k]));
    return { flagged, categories };
  };
};
