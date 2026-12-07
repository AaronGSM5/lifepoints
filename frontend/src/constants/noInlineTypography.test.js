import { findViolations, listSourceFiles } from "./sourceFiles.testUtils";

// Schriftgrößen, Zeilenhöhen und Schnitte kommen aus Typography.js (über AppText type).
// Dieser Test findet eigene Werte im übrigen Code. Werte aus Typography (z. B. Typography.body.fontSize) sind erlaubt.

const IGNORED = [/^constants\/Typography\.js$/];

// Erlaubte Stellen je Datei: Emojis als Illustration, keine Schrift
const ALLOWED = {
  "components/onboarding/OnboardingItem.jsx": ["fontSize: 80", "lineHeight: 100"],
  "components/profile/InviteFriendCard.jsx": ["fontSize: 28"],
  "app/setting/privacy.jsx": ["fontSize: 48"],
  "app/setting/language.jsx": ["fontSize: 36"]
};

const INLINE_TYPOGRAPHY =
  /\b(?:fontSize|lineHeight|fontWeight|fontFamily)\s*:\s*(?!\s|Typography\.|FontFamily\.)[^,}\n]+/g;

const files = listSourceFiles({ ignore: IGNORED });
const sorted = (list) => [...list].sort();

describe("keine eigene Typografie außerhalb von Typography.js", () => {
  it("keine Schriftwerte außerhalb der Allowlist", () => {
    const violations = findViolations(files, (source, file) => {
      const found = sorted((source.match(INLINE_TYPOGRAPHY) ?? []).map((match) => match.trim()));
      const allowed = sorted(ALLOWED[file] ?? []);
      return JSON.stringify(found) === JSON.stringify(allowed) ? [] : found;
    });
    expect(violations).toEqual([]);
  });

  it("Allowlist enthält nur existierende Dateien", () => {
    expect(Object.keys(ALLOWED).filter((file) => !files.includes(file))).toEqual([]);
  });
});
