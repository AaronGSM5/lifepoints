# LifePoints

Gamifizierte Social-App, die echte gute Taten belohnt. Zwei unabhängige Projekte: `backend/` (Express + MongoDB) und `frontend/` (Expo / React Native). Details zu Befehlen und Architektur stehen in [CLAUDE.md](CLAUDE.md).

## Feature Flags

MVP und Vollversion sind derselbe Code. Welche Features aktiv sind, steuern Env-Variablen `FEATURE_<NAME>`. Nur der Wert `true` zählt als an. Fehlt eine Variable, gilt der Default aus `backend/src/config/features.ts`.

- **Backend:** Routen deaktivierter Features liefern 404 (Middleware `requireFeature`). Nebeneffekte wie Jobs oder Notifications prüfen `isFeatureEnabled(...)`.
- **Frontend:** Die App lädt die Flags beim Start von `GET /api/config` und blendet deaktivierte Features aus, inklusive Tabs, Einstiegspunkten und Deep Links. Im Frontend sind keine Flag-Werte hart codiert. Ist das Backend nicht erreichbar, gelten alle Features als aus.
- **Migrationen** laufen immer vollständig, unabhängig von den Flags, damit das Schema in MVP und Vollversion identisch bleibt.

### Umschalten

Die Profile liegen in `backend/.env.dev` (alles an) und `backend/.env.mvp` (nur MVP-Features). Lokale Secrets wie `APPWRITE_*` stehen weiter in `backend/.env` (Vorlage: `.env.example`).

```bash
cd backend
npm run dev   # Vollversion: ENV_FILE=.env.dev docker compose up --build
npm run mvp   # MVP:         ENV_FILE=.env.mvp docker compose up --build
```

Oder direkt: `ENV_FILE=.env.mvp docker compose up`. Ohne `ENV_FILE` wird `.env.dev` genutzt.

### Neues Flag anlegen

1. In `backend/src/config/features.ts` einen Eintrag in `FEATURES` ergänzen: Key in camelCase, `env: "FEATURE_<NAME>"`, expliziter `default`.
2. Die Variable in `.env.dev`, `.env.mvp` und `.env.example` eintragen.
3. Backend: Routen mit `requireFeature("<key>")` absichern und Nebeneffekte mit `isFeatureEnabled("<key>")`. Jede neue geflaggte Route kommt in `FLAGGED_ROUTES` in `backend/src/routers/featureFlags.test.ts`.
4. Frontend: Screens über `useFeature("<key>")` / `useFeatureFlags()` ausblenden. Eigene Routen-Segmente in `frontend/src/constants/FeatureRoutes.js` dem Feature zuordnen, dann greift der Redirect in `FeatureGate` automatisch.
5. Tests: `cd backend && npm test` und `cd frontend && npm test`.

### Flags wieder entfernen

Flags sind temporär. Sobald ein Feature überall live ist, also in jedem Profil auf `true` steht, wird das Flag entfernt: Eintrag in `features.ts`, die Env-Zeilen, `requireFeature`/`isFeatureEnabled`-Aufrufe, Frontend-Checks, `FeatureRoutes`-Zuordnungen und Testeinträge.
