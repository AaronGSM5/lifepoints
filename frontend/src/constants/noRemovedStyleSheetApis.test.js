import { StyleSheet } from "react-native";

import { findViolations, listSourceFiles } from "./sourceFiles.testUtils";

// React Native 0.88 hat StyleSheet.absoluteFillObject entfernt. Der Zugriff liefert nativ still `undefined`:
// Ansichten mit `...StyleSheet.absoluteFillObject` haben dann keine Größe (z. B. Bilder, Blur).
// Im Web fällt das nicht auf, weil react-native-web den Wert noch kennt. Stattdessen StyleSheet.absoluteFill nutzen.

const REMOVED = /StyleSheet\.absoluteFillObject\b/g;

describe("keine entfernten StyleSheet-APIs", () => {
  it("StyleSheet.absoluteFill ist ein spreadbares Objekt", () => {
    expect({ ...StyleSheet.absoluteFill }).toMatchObject({
      position: "absolute",
      top: 0,
      right: 0,
      bottom: 0,
      left: 0
    });
  });

  it("kein StyleSheet.absoluteFillObject im Code", () => {
    expect(findViolations(listSourceFiles(), (source) => source.match(REMOVED) ?? [])).toEqual([]);
  });
});
