import { listSourceFiles, readSource } from "./sourceFiles.testUtils";

// Reanimated (withTiming) akzeptiert nur sein eigenes Easing. Curve.standard und Curve.anticipate stammen aus
// react-native und lassen die App beim Rendern abstürzen ("The easing function is not a worklet").
// Die Jest-Mocks von Reanimated prüfen das nicht, deshalb schaut dieser Test in den Quelltext.

const IGNORED = [/^constants\/Motion\.js$/];

const reanimatedFiles = listSourceFiles({ ignore: IGNORED }).filter((file) =>
  /from "react-native-reanimated"/.test(readSource(file))
);

describe("Reanimated-Animationen nutzen ein Reanimated-Easing", () => {
  it("findet Dateien mit Reanimated", () => {
    expect(reanimatedFiles.length).toBeGreaterThan(0);
  });

  it.each(reanimatedFiles)("%s nutzt kein react-native-Easing aus Curve", (file) => {
    expect(readSource(file)).not.toMatch(/Curve\.(standard|anticipate)\b(?!Worklet)/);
  });
});
