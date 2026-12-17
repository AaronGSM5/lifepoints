# CLAUDE.md

Stack rules live in `backend/CLAUDE.md` and `frontend/CLAUDE.md`; read both before planning any change that crosses the API boundary.

## Project
- LifePoints: gamified social app (track good deeds → LP, XP, levels, quests, feed, following).
- Two independent npm projects, no root `package.json`: run npm commands inside `backend/` or `frontend/`.
- MVP scope only (`MVP-SCOPE.md`), no feature flags. Do not re-add removed features.
- Code comments and log messages are German; UI supports `de` and `en`.
- Design system (tokens, components, motion, a11y, product rules): `frontend/DESIGN.md`.

## Docker / Compose (development only)
- Full stack from repo root: `docker compose -f docker-compose.dev.yml up --build` (includes `backend/docker-compose.yml`; network `lifepoints-dev`). With a real phone: `scripts/dev.sh` / `scripts/dev.ps1` (detects the LAN IP and sets the device-facing URLs).
- Ports: app 8081, API 6767 (`/docs` = OpenAPI), Mailpit 8025, RustFS 9000/9001, Postgres 5432.
- After changing `frontend/package.json`: `docker compose -f docker-compose.dev.yml up --build -V app`.
- Env: app values in root `.env` (see `.env.example`), backend values in `backend/.env` (see `backend/.env.example`).
- Use the Docker stack for local testing; do not set up a separate local Postgres.
- NEVER use this compose setup or its secrets for production.
- Sign-up / email-confirmation walkthrough: root `README.md`.

## Git
- Branches, commit messages, PR targets: `.claude/rules/git-workflow.md`.
- NEVER install new npm dependencies (frontend or backend) without asking first; packages already in `package.json` may be used freely.
- Backend CI (`.github/workflows/backend.yml`) only covers `backend/`: lint → typecheck → test → Docker image build.
- Frontend CI (`.github/workflows/frontend.yml`) only covers `frontend/`: lint → Prettier check → test → Expo SDK version check (`EXPO_OFFLINE=1 npx expo install --check`, against the installed `expo`), in parallel web + Android bundle (`expo export`).
- `.github/workflows/tdd-guard.yml` runs on every PR and only checks `/tdd` runs (details in `.claude/rules/tdd-workflow.md`).

## Architecture
- `backend/`: Fastify modular monolith, one image, three processes (api, worker, migrate), PostgreSQL as the only store (pg-boss jobs live there too).
- `frontend/`: Expo / React Native app (JavaScript), talks to the backend only over HTTP.
- Shared contract: zod schemas in `backend/src/contracts/`; the frontend has no shared package, it maps DTOs itself.

## Auth
- better-auth runs inside the backend under `/api/auth/*` (Expo plugin, email verification required). No external auth provider.
- App routes live under `/api/v1` and require a verified session.
- Frontend derives both base URLs in `frontend/src/api/client/config.js`: `EXPO_PUBLIC_API_URL` if set, otherwise in dev the dev-server host (web: page host, Expo Go: `hostUri`) on port 6767; auth base = API URL without `/api/v1`.
- Native: session cookie in `expo-secure-store`; web: browser cookie.

## API & error contract
- `/api/v1` error body: `{ error: "<snake_case_code>" }` (+ optional `message`). better-auth (`/api/auth/*`) returns its own UPPER_CASE codes; the frontend maps them via `authErrorKey` (`frontend/src/api/client/authClient.js`).
- Code → HTTP status map: `backend/src/http/errors.ts` (unknown codes → 422; schema validation → 400 `validation_failed`; unexpected → 500 `internal_error`).
- Frontend `apiRequest` throws an `Error` with `status` and `code` from that body; 401 clears the local session.
- When adding an error code: add it to the status map AND handle it in the frontend by `code`, never by message text.
- Frontend calls only endpoints that exist in `backend/src/modules/*/routes.ts`; endpoint list in `backend/README.md`.
- Lists are cursor-paginated: `{ data, pagination: { nextCursor, hasNextPage } }` (`backend/src/lib/pagination.ts`).

## Claude Code setup
- More rules in `.claude/rules/` (always loaded; `backend.md` / `frontend.md` only for files in that folder).
- Shared permissions and hooks: `.claude/settings.json`; personal overrides: `.claude/settings.local.json` (git-ignored).
- TDD (only via `/tdd`) and the TDD guard: `.claude/rules/tdd-workflow.md`.

## Self-improvement
After structural or repeated corrections by the user: at the end of the reply, propose a one-line rule for the matching CLAUDE.md (or `.claude/rules/*.md`) and, if needed, name an outdated rule to delete.
