import { findViolations, listSourceFiles } from "./sourceFiles.testUtils";

// Radien, Schatten und Animationswerte kommen aus Radius.js, Shadows.js und Motion.js.
// Dieser Test findet eigene Werte im übrigen Code. 0 ist erlaubt (z. B. radius={0}, duration: 0).

const IGNORED = [/^constants\/(Radius|Shadows|Motion)\.js$/];

const RULES = {
  Radius: /\b(?:border\w*Radius|radius)\s*[:=]\s*\{?\s*(?!0\b)\d+/g,
  Schatten: /\bboxShadow\s*:\s*["'`]|\bshadow(?:Color|Offset|Opacity|Radius)\s*:/g,
  Dauer: /\b(?:duration|delay)\s*:\s*(?!0\b)\d+|Animated\.delay\(\s*\d+/g,
  Feder: /\b(?:tension|friction|speed|bounciness|stiffness|damping|mass)\s*:\s*\d+/g,
  Kurve: /Easing\.(?:bezier|in|out|inOut)\(/g
};

const files = listSourceFiles({ ignore: IGNORED });

describe("keine eigenen Design-Werte", () => {
  it.each(Object.entries(RULES))("%s", (_, pattern) => {
    expect(findViolations(files, (source) => source.match(pattern) ?? [])).toEqual([]);
  });
});
