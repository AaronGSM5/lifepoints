# Prüfen vor Commit und PR

Nach jeder Änderung gilt der „Minimal check“ aus `backend/CLAUDE.md` bzw. `frontend/CLAUDE.md`. Vor jedem Commit zusätzlich die vollen Checks des betroffenen Projekts ausführen und das Ergebnis ehrlich berichten (auch Fehlschläge):

- **Backend**: wie die CI (`.github/workflows/backend.yml`) `npm run lint`, `npm run typecheck` und `npm test` inklusive Integrationstests (Befehl mit `TEST_DATABASE_URL` in `backend/CLAUDE.md`). Ohne erreichbares Postgres nur `npm run test:unit` und das im Bericht sagen.
- **Frontend**: wie die CI (`.github/workflows/frontend.yml`) `npm run lint`, `npm run format:check`, `npm test` und `EXPO_OFFLINE=1 npx expo install --check`; bei Änderungen an Imports, Routen oder Plattform-Code zusätzlich `npx expo export --platform web`.

Regeln:
- Nur wenn der User `/tdd` gestartet hat, gilt zusätzlich der TDD-Ablauf (`.claude/rules/tdd-workflow.md`): Der Test schlägt vor der Implementierung nachweislich fehl.
- Klar sagen, was nicht geprüft wurde, z. B. „App nicht auf iOS/Android/Web gestartet“.
- Tests, die schon vorher rot waren, nicht stillschweigend übergehen: reparieren oder benennen.
