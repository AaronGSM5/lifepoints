import fs from "fs";
import path from "path";

// Schriftgrößen, Zeilenhöhen und Schnitte kommen aus Typography.js (über AppText type).
// Dieser Test findet eigene Werte im übrigen Code. Werte aus Typography (z. B. Typography.body.fontSize) sind erlaubt.
const SRC = path.join(__dirname, "..");

const IGNORED = [/^constants\/Typography\.js$/, /\.test\.jsx?$/, /__tests__\//];

// Erlaubte Stellen je Datei: Emojis als Illustration, keine Schrift
const ALLOWED = {
  "components/onboarding/OnboardingItem.jsx": ["fontSize: 80", "lineHeight: 100"],
  "components/profile/InviteFriendCard.jsx": ["fontSize: 28"],
  "app/setting/privacy.jsx": ["fontSize: 48"],
  "app/setting/language.jsx": ["fontSize: 36"]
};

const INLINE_TYPOGRAPHY =
  /\b(?:fontSize|lineHeight|fontWeight|fontFamily)\s*:\s*(?!\s|Typography\.|FontFamily\.)[^,}\n]+/g;

const listSourceFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(full);
    return /\.jsx?$/.test(entry.name) ? [full] : [];
  });

const files = listSourceFiles(SRC)
  .map((file) => path.relative(SRC, file).split(path.sep).join("/"))
  .filter((file) => !IGNORED.some((pattern) => pattern.test(file)));

const sorted = (list) => [...list].sort();

describe("keine eigene Typografie außerhalb von Typography.js", () => {
  it.each(files)("%s", (file) => {
    const source = fs.readFileSync(path.join(SRC, file), "utf8");
    const found = (source.match(INLINE_TYPOGRAPHY) ?? []).map((match) => match.trim());
    expect(sorted(found)).toEqual(sorted(ALLOWED[file] ?? []));
  });

  it("Allowlist enthält nur existierende Dateien", () => {
    Object.keys(ALLOWED).forEach((file) => expect(files).toContain(file));
  });
});
