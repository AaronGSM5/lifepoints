---
paths:
  - "backend/**"
---

# Backend-Regeln

- Erwartete Fehler als `Result` (`lib/result.ts`) zurückgeben, nicht werfen; HTTP-Status über `sendError`.
- Auth-Anpassungen gehören in den `before`-Hook in `src/modules/auth/auth.ts` (`createAuthMiddleware`, Fehler mit `APIError.from(...)`). Jede Regel bekommt einen Integrationstest in `src/test/app.int.test.ts`.
- better-auth ist auf eine exakte Version gepinnt, weil der Hook interne Details nutzt (z. B. den Verification-Key `reset-password:<token>`). Beim Anheben: Frontend mitziehen, Changelog prüfen, Integrationstests laufen lassen.
- Integrationstests lokal: Postgres 16/17 starten und `TEST_DATABASE_URL=postgres://<user>@localhost:5432/postgres npx vitest run` ausführen; die Test-DB `lifepoints_test` wird dabei angelegt.
- Kommentare im Code auf Deutsch.
