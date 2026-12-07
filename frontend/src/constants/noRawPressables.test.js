import fs from "fs";
import path from "path";

// Drückbare Elemente laufen über AppPressable, AppButton, BaseCard oder AppIconButton, damit das
// Press-Feedback überall gleich ist (Werte in Motion.js → Press). Dieser Test findet Touchables
// und rohe Pressables im übrigen Code.
const SRC = path.join(__dirname, "..");

const IGNORED = [/\.test\.jsx?$/, /__tests__\//, /__mocks__\//];

// Diese Bausteine bringen ihr eigenes Feedback mit und dürfen Pressable direkt nutzen.
const PRESSABLE_ALLOWED = [
  "components/ui/AppPressable.jsx",
  "components/ui/AppButton.jsx",
  "components/ui/BaseCard.jsx",
  "components/ui/AppIconButton.jsx",
  "components/ui/BaseBottomSheet.jsx" // animierter Hintergrund (Animated.createAnimatedComponent)
];

const TOUCHABLE = /\bTouchable(?:Opacity|Highlight|WithoutFeedback|NativeFeedback)\b/g;
const RAW_PRESSABLE = /import\s*\{[^}]*\bPressable\b[^}]*\}\s*from\s*["']react-native["']/g;

const listSourceFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(full);
    return /\.jsx?$/.test(entry.name) ? [full] : [];
  });

const files = listSourceFiles(SRC)
  .map((file) => path.relative(SRC, file).split(path.sep).join("/"))
  .filter((file) => !IGNORED.some((pattern) => pattern.test(file)));

describe("keine Touchables", () => {
  it.each(files)("%s", (file) => {
    const source = fs.readFileSync(path.join(SRC, file), "utf8");
    expect(source.match(TOUCHABLE) ?? []).toEqual([]);
  });
});

describe("kein rohes Pressable außerhalb der UI-Bausteine", () => {
  it.each(files.filter((file) => !PRESSABLE_ALLOWED.includes(file)))("%s", (file) => {
    const source = fs.readFileSync(path.join(SRC, file), "utf8");
    expect(source.match(RAW_PRESSABLE) ?? []).toEqual([]);
  });
});
