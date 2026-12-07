import fs from "fs";
import path from "path";

// Wer zeitgesteuert animiert, muss "Bewegung reduzieren" beachten (useReducedMotion).
// Ausgenommen sind Animationen, die direkt am Scrollen oder am Finger hängen (Animated.event):
// sie folgen der Bewegung des Nutzers und laufen nicht von selbst.
const SRC = path.join(__dirname, "..");

const IGNORED = [/\.test\.jsx?$/, /__tests__\//, /__mocks__\//, /^hooks\/useReducedMotion\.js$/];

const ANIMATES =
  /Animated\.(?:timing|spring|sequence|parallel|loop|decay)\(|LayoutAnimation\.configureNext\(|\bwith(?:Timing|Spring|Repeat|Sequence|Delay)\(|animationType=(?!"none")|<Skeleton\b|\btransition=\{/;

const listSourceFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listSourceFiles(full);
    return /\.jsx?$/.test(entry.name) ? [full] : [];
  });

const animatingFiles = listSourceFiles(SRC)
  .map((file) => path.relative(SRC, file).split(path.sep).join("/"))
  .filter((file) => !IGNORED.some((pattern) => pattern.test(file)))
  .filter((file) => ANIMATES.test(fs.readFileSync(path.join(SRC, file), "utf8")));

describe("Animationen beachten Reduce Motion", () => {
  it("findet animierende Dateien", () => {
    expect(animatingFiles.length).toBeGreaterThan(0);
  });

  it.each(animatingFiles)("%s", (file) => {
    const source = fs.readFileSync(path.join(SRC, file), "utf8");
    expect(source).toMatch(/\buseReducedMotion\(/);
  });
});
