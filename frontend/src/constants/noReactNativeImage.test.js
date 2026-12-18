import { findViolations, listSourceFiles } from "./sourceFiles.testUtils";

// Image aus react-native lädt auf iOS keine Mediathek-URLs (ph://): seit Expo SDK 58 fehlt in Expo Go der passende
// Loader ("No suitable image URL loader found for ph://…" beim Öffnen von „Beitrag erstellen“).
// expo-image bringt einen eigenen Loader für ph:// mit, deshalb Bilder immer über expo-image (oder AppImage) zeigen.
// Ausnahme: LpLogo zeigt nur ein eingebettetes data:-Bild.

const RN_IMAGE_IMPORT = /import\s*\{[^}]*\bImage\b[^}]*\}\s*from\s*"react-native"/g;
const ALLOWED = ["components/ui/LpLogo.jsx"];

describe("Bilder nur über expo-image", () => {
  it("kein Image aus react-native im Code", () => {
    const files = listSourceFiles().filter((file) => !ALLOWED.includes(file));
    expect(findViolations(files, (source) => source.match(RN_IMAGE_IMPORT) ?? [])).toEqual([]);
  });
});
