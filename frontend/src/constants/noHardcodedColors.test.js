import fs from "fs";
import path from "path";

// Farben kommen aus Colors.js (über useAppTheme). Dieser Test findet Farbliterale im übrigen Code.
const SRC = path.join(__dirname, "..");

// Datenpaletten und Hilfsfunktionen, keine Theme-Farben (siehe docs/design-audit.md §2.4)
const IGNORED = [
  /^mocks\//,
  /^constants\/(Colors|Progression|MockData)\.js$/,
  /^hooks\/useAvatarFrames\.js$/,
  /^utils\/colorHelpers\.js$/,
  /\.test\.jsx?$/,
  /__tests__\//
];

// Erlaubte Literale je Datei. Schatten, Scrims und Glas laufen über Tokens (Colors.js, Shadows.js).
const ALLOWED = {};

const COLOR_LITERAL = /#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)|["'](?:white|black|gray|grey|red)["']/g;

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

describe("keine hardcodierten Farben", () => {
  it.each(files)("%s", (file) => {
    const source = fs.readFileSync(path.join(SRC, file), "utf8");
    const found = source.match(COLOR_LITERAL) ?? [];
    expect(sorted(found)).toEqual(sorted(ALLOWED[file] ?? []));
  });

  it("Allowlist enthält nur existierende Dateien", () => {
    Object.keys(ALLOWED).forEach((file) => expect(files).toContain(file));
  });
});
