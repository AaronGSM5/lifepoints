<!--
Fix-PR (`fix/…`). Titel auf Englisch als Conventional Commit, z. B. „fix: …“.
Text auf Deutsch. Nicht zutreffende Abschnitte und Checklistenpunkte löschen, diese Kommentare auch.
-->

Trello: <!-- Link zur Karte; ohne Ticket diese Zeile löschen -->

## Problem

<!-- Was passiert aus Nutzersicht, wo (Screen, Plattform), seit wann? Wie gefunden? -->

## Ursache

<!-- Warum passiert es? Datei und Stelle im Code. -->

## Änderungen

-

## Screenshots

<!-- Nur bei sichtbaren Änderungen. Plattform angeben (Web / Android / iOS). -->

| Vorher | Nachher |
|---|---|
|  |  |

## Checkliste

<!-- Nur was die CI nicht prüft. Nicht Zutreffendes löschen. -->

- [ ] Regressionstest ergänzt, der mit dem alten Code fehlschlägt
- [ ] Gleicher Fehler an anderen Stellen gesucht (ähnliche Hooks, Screens, Module)
- [ ] Schema geändert: Migration mit `npm run db:generate` erzeugt, nichts in `drizzle/` von Hand
- [ ] Neuer Fehlercode: in `src/http/errors.ts` gemappt und im Frontend per `code` behandelt
- [ ] Geänderte Texte in `de` und `en`
- [ ] Persistierter Store betroffen: `partialize` bzw. `version` + `migrate` angepasst
- [ ] Keine neuen npm-Abhängigkeiten ohne Absprache; Lockfile nur mit passenden Zeilen

## Geprüft

<!-- Ergebnis der lokalen Checks ehrlich angeben, auch Fehlschläge (siehe .claude/rules/verification.md). -->

- Backend: `npm run lint`, `npm run typecheck`, `npm test` (mit Integrationstests):
- Frontend: `npm run lint`, `npm run format:check`, `npm test`, `EXPO_OFFLINE=1 npx expo install --check`:
- `npx expo export --platform web` (bei Imports, Routen, Plattform-Code):
- Nicht geprüft:

## Noch zu prüfen (manuell)

<!-- Den ursprünglichen Fehlerweg nachstellen und bestätigen, dass er weg ist. -->

- [ ] Web:
- [ ] Android:
- [ ] iOS:

## Risiko & Rollback

<!-- Was kann der Fix an anderer Stelle beeinflussen? Ist ein Revert gefahrlos? -->

## Bewusst nicht geändert

<!-- Verwandte Probleme, die nicht in diese PR gehören (mit Folgeticket). -->

## Folgeschritte nach dem Merge

- [ ]
