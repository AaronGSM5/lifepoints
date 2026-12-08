# Prüfen vor Commit und PR

Vor jedem Commit die Checks des betroffenen Projekts ausführen und das Ergebnis ehrlich berichten (auch Fehlschläge):

- **Backend** (`backend/`), wie in der CI (`.github/workflows/backend.yml`):
  - `npm run lint`
  - `npm run typecheck`
  - `npm test`: Integrationstests (`*.int.test.ts`) laufen nur mit `TEST_DATABASE_URL`. Ohne Postgres nur `npm run test:unit` und das im Bericht sagen.
- **Frontend** (`frontend/`), wie in `frontend/CLAUDE.md`: nach jeder Änderung `npx eslint .` und `npx jest <geänderte oder betroffene Testdateien>`; vor dem Abschluss größerer Änderungen `npm test`.

Regeln:
- Nur wenn der User `/tdd` gestartet hat, gilt zusätzlich der TDD-Ablauf (`.claude/rules/tdd-workflow.md`): Der Test schlägt vor der Implementierung nachweislich fehl.
- Klar sagen, was nicht geprüft wurde, z. B. „App nicht auf iOS/Android/Web gestartet“.
- Tests, die schon vorher rot waren, nicht stillschweigend übergehen: reparieren oder benennen.
