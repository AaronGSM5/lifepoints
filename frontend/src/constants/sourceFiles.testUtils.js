import fs from "fs";
import path from "path";

// Gemeinsame Hilfen für die Guard-Tests in src/constants/*.test.js.
// Der Dateiname endet nicht auf .test.js, damit Jest ihn nicht als Testdatei ausführt.

const SRC = path.join(__dirname, "..");

// Tests und Mocks prüfen die Guards nie
const ALWAYS_IGNORED = [/\.test\.jsx?$/, /__tests__\//, /__mocks__\//, /^constants\/sourceFiles\.testUtils\.js$/];

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });

/**
 * Alle Quelldateien unter src/ als Pfade relativ zu src/ (z. B. "components/ui/AppButton.jsx").
 * extension: Muster für die Dateiendung (Standard .js und .jsx); ignore: zusätzliche Ausnahmen.
 */
export const listSourceFiles = ({ extension = /\.jsx?$/, ignore = [] } = {}) =>
  walk(SRC)
    .filter((file) => extension.test(file))
    .map((file) => path.relative(SRC, file).split(path.sep).join("/"))
    .filter((file) => ![...ALWAYS_IGNORED, ...ignore].some((pattern) => pattern.test(file)))
    .sort();

export const readSource = (file) => fs.readFileSync(path.join(SRC, file), "utf8");

/**
 * Wendet check auf jede Datei an und liefert nur die Dateien mit Fund: [{ file, found }].
 * check gibt ein Array zurück; ein leeres Array heißt "in Ordnung".
 */
export const findViolations = (files, check) =>
  files.map((file) => ({ file, found: check(readSource(file), file) })).filter(({ found }) => found.length > 0);
