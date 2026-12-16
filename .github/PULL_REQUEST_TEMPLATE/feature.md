<!--
Feature-PR (`mvp/…`). Titel auf Englisch als Conventional Commit, z. B. „feat: …“.
Text auf Deutsch. Nicht zutreffende Abschnitte und Checklistenpunkte löschen, diese Kommentare auch.
-->

Trello: <!-- Link zur Karte; ohne Ticket diese Zeile löschen -->

## Warum

<!-- Welches Nutzerproblem oder welcher Schritt im Core Loop wird gelöst? Bezug zu MVP-SCOPE.md. -->

## Änderungen

<!-- Stichpunkte, nach Bereich gruppiert (Backend / Frontend / Doku). Neue Endpoints, Tabellen, Screens nennen. -->

-

## Screenshots

<!-- Nur bei sichtbaren Änderungen. Plattform angeben (Web / Android / iOS). -->

| Vorher | Nachher |
|---|---|
|  |  |

## Checkliste

<!-- Nur was die CI nicht prüft. Nicht Zutreffendes löschen. -->

**Backend**
- [ ] Schema geändert: Migration mit `npm run db:generate` erzeugt, nichts in `drizzle/` von Hand
- [ ] Neue Env-Variable: in `src/config/env.ts` und `.env.example` (Backend bzw. Root für `EXPO_PUBLIC_*`)
- [ ] Neuer Fehlercode: in `src/http/errors.ts` gemappt und im Frontend per `code` behandelt
- [ ] Neuer oder geänderter Endpoint: Endpoint-Liste in `backend/README.md` aktualisiert
- [ ] Fremde Module nur über deren `index.ts`, kein neuer Import-Zyklus, Punkte nur im `points`-Modul

**Frontend**
- [ ] Neue Texte in `de` und `en` (neuer Namespace in `src/utils/i18n.js` registriert)
- [ ] Neue oder geänderte Design-Tokens auch in `DESIGN.md`
- [ ] Neue persistierte Store-Keys in `partialize`; entfernte mit `version` + `migrate`
- [ ] Neue Route sitzt in genau einem `Stack.Protected`-Guard

**Allgemein**
- [ ] Im MVP-Scope; `MVP-SCOPE.md` angepasst, falls sich der Umfang ändert
- [ ] Keine neuen npm-Abhängigkeiten ohne Absprache; Lockfile nur mit passenden Zeilen
- [ ] `CLAUDE.md` / `.claude/rules/` angepasst, falls sich Konventionen ändern

## Geprüft

<!-- Ergebnis der lokalen Checks ehrlich angeben, auch Fehlschläge (siehe .claude/rules/verification.md). -->

- Backend: `npm run lint`, `npm run typecheck`, `npm test` (mit Integrationstests):
- Frontend: `npm run lint`, `npm run format:check`, `npm test`, `EXPO_OFFLINE=1 npx expo install --check`:
- `npx expo export --platform web` (bei Imports, Routen, Plattform-Code):
- Nicht geprüft:

## Noch zu prüfen (manuell)

<!-- Konkrete Klickpfade auf Gerät/Web, Produktentscheidungen. -->

- [ ] Web:
- [ ] Android:
- [ ] iOS:

## Risiko & Rollback

<!-- Was kann kaputtgehen? Ist die Migration umkehrbar? Betrifft es bestehende Daten oder persistierten Store? -->

## Bewusst nicht geändert

<!-- Was ausgeklammert wurde und warum (z. B. Folgeticket). -->

## Folgeschritte nach dem Merge

<!-- z. B. Migration/Seed ausführen, Trello-Karte abhaken, Folgeticket anlegen, Dependabot-PR schließen. -->

- [ ]
