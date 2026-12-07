import { findViolations, listSourceFiles } from "./sourceFiles.testUtils";

// Drückbare Elemente laufen über AppPressable, AppButton, BaseCard oder AppIconButton, damit das
// Press-Feedback überall gleich ist (Werte in Motion.js → Press). Dieser Test findet Touchables
// und rohe Pressables im übrigen Code.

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

const files = listSourceFiles();

describe("drückbare Elemente über die UI-Bausteine", () => {
  it("keine Touchables", () => {
    expect(findViolations(files, (source) => source.match(TOUCHABLE) ?? [])).toEqual([]);
  });

  it("kein rohes Pressable außerhalb der UI-Bausteine", () => {
    const others = files.filter((file) => !PRESSABLE_ALLOWED.includes(file));
    expect(findViolations(others, (source) => source.match(RAW_PRESSABLE) ?? [])).toEqual([]);
  });

  it("Ausnahmeliste enthält nur existierende Dateien", () => {
    expect(PRESSABLE_ALLOWED.filter((file) => !files.includes(file))).toEqual([]);
  });
});
