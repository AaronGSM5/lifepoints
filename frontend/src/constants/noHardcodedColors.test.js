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

// Erlaubte Literale je Datei. Schatten, Scrims und Navbar-Glas bekommen in Schritt 4 eigene Tokens.
const ALLOWED = {
  "components/post/MediaUploader.jsx": ["rgba(0,0,0,0.7)"],
  "components/ui/AppPopupMenu.jsx": ["#000"],
  "components/ui/AppIconButton.jsx": ["rgba(150, 150, 150, 0.2)", "rgba(0,0,0,0.4)"],
  "components/ui/AppModal.jsx": ["rgba(0,0,0,0.5)"],
  "components/ui/AppInput.jsx": ["rgba(0, 0, 0, 0.25)"],
  "components/ui/SelectableOptionCard.jsx": ["rgba(0, 0, 0, 0.05)"],
  "components/ui/BaseCard.jsx": ["rgba(0, 0, 0, 0.2)"],
  "components/ui/BaseBottomSheet.jsx": ["rgba(0, 0, 0, 0.6)"],
  "components/LevelUpModal.jsx": ["rgba(0,0,0,0.8)"],
  "components/tasks/ActiveTaskHeader.jsx": ["rgba(0, 0, 0, 0.15)"],
  "components/tasks/NavigationRow.jsx": ["rgba(0, 0, 0, 0.15)"],
  "components/layout/DetailScreen.jsx": ["rgba(18,18,18,0.6)"],
  "components/layout/Toolbar.jsx": ["rgba(0, 0, 0, 0.45)"],
  "components/layout/Navbar.jsx": [
    "rgba(255,255,255,0.05)",
    "rgba(255,255,255,0.02)",
    "rgba(255,255,255,0.05)",
    "rgba(255,255,255,0.05)",
    "rgba(0,0,0,0.08)",
    "rgba(0,0,0,0.1)",
    "rgba(0,0,0,0.1)",
    "rgba(0, 0, 0, 0.4)",
    "rgba(255, 255, 255, 0.1)",
    "rgba(255, 255, 255, 0.075)",
    "rgba(255, 255, 255, 0.075)",
    "rgba(255, 255, 255, 0.04)"
  ],
  // Markenfarbe von Spotify
  "components/icons/iconMap.jsx": ["#1DB954"]
};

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
