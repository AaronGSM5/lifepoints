// Öffentliche Schnittstelle des Moduls moderation (MVP: automatische Prüfung; Meldungen und Sperren folgen).
import { createModerator } from "./moderate.js";

export type { Moderate, ModerationInput, ModerationResult } from "./moderate.js";

export default { createModerator };
