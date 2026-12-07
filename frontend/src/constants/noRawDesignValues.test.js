import fs from "fs";
import path from "path";

// Radien, Schatten und Animationswerte kommen aus Radius.js, Shadows.js und Motion.js.
// Dieser Test findet eigene Werte im übrigen Code. 0 ist erlaubt (z. B. radius={0}, duration: 0).
const SRC = path.join(__dirname, "..");

const IGNORED = [/^constants\/(Radius|Shadows|Motion)\.js$/, /\.test\.jsx?$/, /__tests__\//];

const RULES = {
  Radius: /\b(?:border\w*Radius|radius)\s*[:=]\s*\{?\s*(?!0\b)\d+/g,
  Schatten: /\bboxShadow\s*:\s*["'`]|\bshadow(?:Color|Offset|Opacity|Radius)\s*:/g,
  Dauer: /\b(?:duration|delay)\s*:\s*(?!0\b)\d+|Animated\.delay\(\s*\d+/g,
  Feder: /\b(?:tension|friction|speed|bounciness|stiffness|damping|mass)\s*:\s*\d+/g,
  Kurve: /Easing\.(?:bezier|in|out|inOut)\(/g
};

const listSourceFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(full);
    return /\.jsx?$/.test(entry.name) ? [full] : [];
  });

const files = listSourceFiles(SRC)
  .map((file) => path.relative(SRC, file).split(path.sep).join("/"))
  .filter((file) => !IGNORED.some((pattern) => pattern.test(file)));

describe.each(Object.entries(RULES))("keine eigenen Werte: %s", (_, pattern) => {
  it.each(files)("%s", (file) => {
    const source = fs.readFileSync(path.join(SRC, file), "utf8");
    expect(source.match(pattern) ?? []).toEqual([]);
  });
});
