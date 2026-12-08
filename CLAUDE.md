# CLAUDE.md

Stack rules live in `backend/CLAUDE.md` and `frontend/CLAUDE.md`; read both before planning any change that crosses the API boundary.

## Claude Code setup
- Further rules: `.claude/rules/` (TDD workflow, Git/PR workflow, verification, reviews, Trello tickets; `backend.md` / `frontend.md` load only for files in that folder).
- The `tdd` skill (`.claude/skills/tdd/SKILL.md`) is fully optional: run it ONLY when the user invokes `/tdd`. Never start or suggest it on your own, not even for features or bugfixes. A feature started with `/tdd` is also finished with it (`TDD-Done` commit, also when the user cancels it).
- While a `TDD-Freeze` is active (only after `/tdd`), the files in `PROTECTED` (`.claude/hooks/tdd-guard.mjs`: tests, snapshots, mocks, test setup, the guard itself) are frozen; change them only on the user's explicit instruction and only via the skill's `TDD-Unfreeze` flow. The guard blocks edits (PreToolUse) and stopping with changed frozen files (Stop). NEVER bypass or disable it. Without a `TDD-Freeze` on the branch the guard does nothing.
- Shared permissions and hooks: `.claude/settings.json`; personal overrides: `.claude/settings.local.json` (git-ignored, never commit).

## Project
- LifePoints: gamified social app (track good deeds → LP, XP, levels, quests, feed, following).
- Two independent npm projects, no root `package.json`: run npm commands inside `backend/` or `frontend/`.
- MVP scope only (`MVP-SCOPE.md`), no feature flags. Do not re-add removed features.
- Code comments and log messages are German; UI supports `de` and `en`.
- Design system (tokens, components, motion, a11y, product rules): `frontend/DESIGN.md`.

## Docker / Compose (development only)
- Full stack from repo root: `docker compose -f docker-compose.dev.yml up --build` (includes `backend/docker-compose.yml`; network `lifepoints-dev`).
- Ports: app 8081, API 6767 (`/docs` = OpenAPI), Mailpit 8025, RustFS 9000/9001, Postgres 5432.
- After changing `frontend/package.json`: `docker compose -f docker-compose.dev.yml up --build -V app`.
- Env: app values in root `.env` (see `.env.example`), backend values in `backend/.env` (see `backend/.env.example`).
- Use the Docker stack for local testing; do not set up a separate local Postgres.
- NEVER use this compose setup or its secrets for production.
- Sign-up / email-confirmation walkthrough: root `README.md`.

## Git
- NEVER commit or push unless explicitly asked or a step of a `/tdd` run requires it (test, freeze, implementation, unfreeze and done commits).
- Commits: Conventional Commits in English (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`); code comments stay German.
- PRs target `develop`; a fix branch for another branch targets exactly that branch (e.g. `fix/mvp/fix-UI-review` → `mvp/fix-ui`).
- NEVER install new npm dependencies (frontend or backend) without asking first; packages already in `package.json` may be used freely.
- CI (`.github/workflows/backend.yml`) only covers `backend/`: lint → typecheck → test → Docker image build. Frontend has no CI; check it locally.
- `.github/workflows/tdd-guard.yml` runs `node .claude/hooks/tdd-guard.mjs report --require-done` on every PR. Without TDD markers it always passes; it fails if a frozen file changed after `TDD-Freeze` without `TDD-Unfreeze`, or if a `/tdd` run on the branch has no closing `TDD-Done`.

## Architecture
- `backend/`: Fastify modular monolith, one image, three processes (api, worker, migrate), PostgreSQL as the only store (pg-boss jobs live there too).
- `frontend/`: Expo / React Native app (JavaScript), talks to the backend only over HTTP.
- Shared contract: zod schemas in `backend/src/contracts/`; the frontend has no shared package, it maps DTOs itself.

## Auth
- better-auth runs inside the backend under `/api/auth/*` (Expo plugin, email verification required). No external auth provider.
- App routes live under `/api/v1` and require a verified session.
- Frontend derives both base URLs from `EXPO_PUBLIC_API_URL` (`frontend/src/api/client/config.js`); auth base = API URL without `/api/v1`.
- Native: session cookie in `expo-secure-store`; web: browser cookie.

## API & error contract
- `/api/v1` error body: `{ error: "<snake_case_code>" }` (+ optional `message`). better-auth (`/api/auth/*`) returns its own UPPER_CASE codes; the frontend maps them via `authErrorKey` (`frontend/src/api/client/authClient.js`).
- Code → HTTP status map: `backend/src/http/errors.ts` (unknown codes → 422; schema validation → 400 `validation_failed`; unexpected → 500 `internal_error`).
- Frontend `apiRequest` throws an `Error` with `status` and `code` from that body; 401 clears the local session.
- When adding an error code: add it to the status map AND handle it in the frontend by `code`, never by message text.
- Frontend calls only endpoints that exist in `backend/src/modules/*/routes.ts`; endpoint list in `backend/README.md`.
- Lists are cursor-paginated: `{ data, pagination: { nextCursor, hasNextPage } }` (`backend/src/lib/pagination.ts`).

## Self-improvement
After structural or repeated corrections by the user: at the end of the reply, propose a one-line rule for the matching CLAUDE.md (or `.claude/rules/*.md`) and, if needed, name an outdated rule to delete.
