import { findViolations, listSourceFiles, readSource } from "./sourceFiles.testUtils";

// Wer zeitgesteuert animiert, muss "Bewegung reduzieren" beachten (useReducedMotion).
// Ausgenommen sind Animationen, die direkt am Scrollen oder am Finger hängen (Animated.event):
// sie folgen der Bewegung des Nutzers und laufen nicht von selbst.

const IGNORED = [/^hooks\/useReducedMotion\.js$/];

const ANIMATES =
  /Animated\.(?:timing|spring|sequence|parallel|loop|decay)\(|LayoutAnimation\.configureNext\(|\bwith(?:Timing|Spring|Repeat|Sequence|Delay)\(|animationType=(?!"none")|<Skeleton\b|\btransition=\{/;

const animatingFiles = listSourceFiles({ ignore: IGNORED }).filter((file) => ANIMATES.test(readSource(file)));

describe("Animationen beachten Reduce Motion", () => {
  it("findet animierende Dateien", () => {
    expect(animatingFiles.length).toBeGreaterThan(0);
  });

  it("jede animierende Datei nutzt useReducedMotion", () => {
    const violations = findViolations(animatingFiles, (source) =>
      /\buseReducedMotion\(/.test(source) ? [] : ["useReducedMotion fehlt"]
    );
    expect(violations).toEqual([]);
  });
});
