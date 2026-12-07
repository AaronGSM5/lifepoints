---
paths:
  - "backend/**"
---

# Backend-Regeln

- Erwartete Fehler als `Result` (`lib/result.ts`) zurückgeben, nicht werfen; HTTP-Status über `sendError`.
- Auth-Anpassungen gehören in den `before`-Hook in `src/modules/auth/auth.ts` (`createAuthMiddleware`, Fehler mit `APIError.from(...)`). Jede Regel bekommt einen Integrationstest in `src/test/app.int.test.ts`.
- better-auth ist auf eine exakte Version gepinnt, weil der Hook interne Details nutzt (z. B. den Verification-Key `reset-password:<token>`). Beim Anheben: Frontend mitziehen, Changelog prüfen, Integrationstests laufen lassen.
- Integrationstests lokal: Postgres aus dem Docker-Stack nutzen (kein eigener lokaler Postgres), Vitest läuft auf dem Host: `TEST_DATABASE_URL=postgres://lifepoints:lifepoints@localhost:5432/postgres npm test`. Dabei wird die separate DB `lifepoints_test` neu angelegt, die Entwicklungsdaten bleiben unberührt. Die CI nutzt dafür einen eigenen Postgres-17-Service-Container.
- Kommentare im Code auf Deutsch.
