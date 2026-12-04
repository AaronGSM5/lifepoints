# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Further rules live in `.claude/rules/` (TDD workflow, Git/PR workflow, verification, frontend, backend, Trello tickets, reviews). Every feature or bugfix follows the `tdd` skill (`.claude/skills/tdd/SKILL.md`), enforced by hooks in `.claude/hooks/tdd-guard.mjs`; shared permissions in `.claude/settings.json`. Personal overrides go in `.claude/settings.local.json` (git-ignored).

## Project

LifePoints: a gamified social app rewarding real-world good deeds (tasks → LP points, levels, quests, feed, following friends). `develop` (and the `mvp/*` branches based on it) contains only the MVP scope; it was branched from `feature/mvp`. Features outside the MVP were removed from the code and only exist in the git history from before the MVP rework. Two independent npm projects, no root package.json — run commands inside `backend/` or `frontend/`. Code comments and some log messages are in German; the UI supports `de` and `en`.

## Commands

### Development stack (repo root, development only)
- `docker compose -f docker-compose.dev.yml up --build`: backend (includes `backend/docker-compose.yml`) plus the Expo dev server (`app`, :8081) in one network `lifepoints-dev`; all containers are named `lifepoints-dev-*` and print a development-only notice on start. App values (LAN IP for a real device) go in the root `.env` (see `.env.example`), backend values in `backend/.env`.
- Registration guide (sign-up, email confirmation via Mailpit): root `README.md`.
- After changing `frontend/package.json`: `docker compose -f docker-compose.dev.yml up --build -V app` (renews the anonymous `node_modules` volume).
- Optional Android emulator (needs `/dev/kvm`): `docker compose -f docker-compose.dev.yml --profile android up --build` adds `android-emulator` (budtmo/docker-android, screen at http://localhost:6080) and `android-dev` (`docker/android/`: builds the debug APK, installs it, `adb reverse` for 8081/6767/9000, gallery photos from `docker/android/gallery/`). See root `README.md`.
- Never use this setup for production.

### Backend (`backend/`): Fastify 5 + PostgreSQL 17 + Drizzle + better-auth + pg-boss, TypeScript (ESM)
- `docker compose up`: postgres, migrate (exits), RustFS (S3), storage-init, api on :6767, worker, Mailpit (:8025). Then `docker compose run --rm api npm run seed` loads `seed/tasks.json`.
- `npm run dev:api` / `npm run dev:worker`: tsx watch (needs `DATABASE_URL` etc., see `src/config/env.ts`)
- `npm test`: Vitest. Unit tests (`*.test.ts`) need nothing; integration tests (`*.int.test.ts`) need `TEST_DATABASE_URL` pointing at a Postgres server where a `lifepoints_test` DB can be created. `npm run test:unit` for unit only. Single file: `npx vitest run src/modules/runs/rules.test.ts`.
- `npm run typecheck`, `npm run lint`, `npm run db:generate` (new Drizzle migration after schema changes)

### Frontend (`frontend/`): Expo 54 / React Native 0.81 / expo-router, JavaScript
- `npm start` (or `npm run web|android|ios`)
- `npm test`: Jest (`jest-expo` preset); `npm run test:coverage`
- Single test: `npx jest src/store/slices/createQuestSlice.test.js` or `npx jest -t "test name"`
- `npx eslint .`: lint
- Env: optional `.env` (see `.env.example`). The backend URL comes from `EXPO_PUBLIC_API_URL` and falls back to `http://localhost:6767/api/v1`; better-auth uses the same host under `/api/auth`.

## Architecture

### Backend architecture (see `backend/README.md`)
Modular monolith, one image, three processes: api, worker (pg-boss jobs), migrate. Auth is **better-auth** (accounts in our Postgres, `/api/auth/*`, Expo plugin, email verification required); the app uses the better-auth client (no external auth provider). App routes live under `/api/v1` and require a verified session (`request.user`).
- `src/modules/<module>/`: `schema.ts` (the module's own Drizzle tables), logic files, `routes.ts`, `index.ts` (default-exported public API object). Modules call each other only through `index.ts` (`import Points from "../points/index.js"`); foreign tables are imported only for FK references. Keep the dependency graph acyclic.
- Functional style, no classes (ESLint enforces it). Pure core (points formula, level, streak, quests, run rules) with unit tests; effectful functions take `db`/`tx`, the outbox executor `sql`, `now` and `storage` as parameters. `src/main/compose.ts` wires dependencies.
- Expected errors are `Result` values (`lib/result.ts`); use `withResultTransaction` so `{ ok: false }` rolls back, and `sendError` (`http/errors.ts`) maps codes to HTTP status.
- Points are written only by the `points` module (append-only ledger `point_transactions` with `idempotency_key`; cached sums on `users`). Events are pg-boss jobs sent inside the same transaction (outbox).
- Request/response schemas are zod contracts in `src/contracts/` (only depend on zod); OpenAPI at `/docs`.
- UUIDv7 primary keys, `timestamptz`, snake_case columns via Drizzle `casing`, cursor pagination over the id (`limit + 1`, `lib/pagination.ts`). Relative imports with `.js` extensions (nodenext), no path alias.

### Frontend data layers
- **Auth**: `src/api/client/authClient.js` (better-auth client with the Expo plugin; the session cookie lives in `expo-secure-store` on native, as a browser cookie on web). Screens call `authClient.signIn/signUp/signOut/...` directly and map error codes with `authErrorKey`. Email links (verification, password reset) open the app via `appLink(path)`. Tests use the manual mock in `src/api/client/__mocks__/authClient.js`, enabled globally in `jest.setup.js`.
- **Server state**: TanStack Query, under `src/api/<domain>/`. Each domain has a `*Options.js` with query keys and `queryOptions` factories, plus `use*.js` hooks for queries and mutations that invalidate keys on success. All HTTP goes through `apiRequest(endpoint, options)` in `src/api/client/api.js`, which attaches the better-auth session and, on 401, calls `clearLocalSession()` (`src/api/client/session.js`: empties the query cache, clears the profile identity, logs out). Every logout path uses `clearLocalSession()`; the app-wide `QueryClient` lives in `src/api/client/queryClient.js`. Errors carry `status` and the backend's `code` (e.g. `username_taken`). Only call endpoints that exist in `backend/src/modules/*/routes.ts`; map DTOs in `src/api/<domain>/*Mappers.js` (`tasks`: `GET /tasks`, `/tasks/:id`; `runs`: `POST /runs`, `/runs/:id/complete`; `profile`: `GET/PATCH /me`). Task tracking/completion goes through `hooks/useTaskActions.js` (store first, then the run in the backend for UUID tasks).
- **Client state**: a single Zustand store, `src/store/useStore.js`, composed from slices in `src/store/slices/` (UI, Data, Profile, Quest, Feed) and persisted to AsyncStorage. Only the keys listed in `partialize` are persisted, so add new keys there if they must survive restarts. Slices call each other through `get()` (for example, quest progress calls `addLp`).
- MVP scope (see `MVP-SCOPE.md`): this branch has no feature flags. Features outside the MVP were removed from the code, not hidden; do not re-add them here.
- Much of the UI still runs on mock and static data from `src/mocks/` and `src/constants/` (catalogs for tasks, quests, progression). Game logic (XP, tasks) is in `src/utils/*Helpers.js`.
- Routing: expo-router file-based routes in `src/app/`, with the groups `(tabs)` (home, tasks, social, profile), `(onboarding)`, `auth/`, `setting/`. The root `_layout.jsx` sets up the QueryClient, fonts, the theme, and auth/onboarding redirects.
- i18n: `src/utils/i18n.js` statically imports the namespaces from `public/locales/{de,en}/*.json`. A new namespace must be added for both languages and registered there.
- Screen layout: wrap screens in `ScreenWrapper` with a fixed `variant` (`tab`, `list`, `stack`, `plain`, `immersive`; see `SCREEN_VARIANTS` in `src/components/layout/ScreenWrapper.jsx`) instead of per-screen padding/toolbar flags. Tabs with a segment switch use `SegmentedTabScreen`; image-hero detail pages use `DetailScreen`, which also handles the loading and not-found states. Set section spacing on the parent with `gap`, not with margins inside each section.
- Theming: `useAppTheme()` plus `src/constants/Colors.js`, `Spacing.js`, `Typography.js`. Reusable primitives (`AppText`, `AppButton`, `BaseCard`, and others) are in `src/components/ui/`.

### Testing
Tests live next to their source (`*.test.js[x]`) or in `__tests__/`. `jest.globalSetup.js` pins `TZ=Europe/Berlin` so date tests behave the same on every machine; expected times in tests are Berlin local time. `jest.setup.js` mocks the better-auth client and auto-mocks AsyncStorage, safe-area-context, react-i18next and expo-router (manual mocks are in `__mocks__/`). Slice tests build an isolated store with `createStore` from `zustand/vanilla` and spread the slice into it, stubbing cross-slice functions such as `addLp` with `jest.fn()`.

Tests für Screens aus src/app/ liegen in frontend/__tests__/<bereich>/ (z. B. frontend/__tests__/community/), nie in src/app/. expo-router liest jede .js/.jsx-Datei in src/app/ als Route ein, auch Testdateien. Tests für Komponenten, Hooks, Slices und Utils liegen weiterhin direkt neben ihrer Quelldatei.

## Code rules
- ES modules only (`import` / `export` / `export default`).
- **Backend modules**: cross-module calls only via the module's default-exported `index.ts` object (`import Runs from "../runs/index.js"`, then `Runs.completeRun(...)`); types may be imported by name (`import type`). Named imports are allowed inside a module and everywhere else.
- **Frontend**: all backend calls go through `apiRequest`.
- Backend code comments are German, like the rest of the project.
- ESLint enforces `simple-import-sort` with groups react/react-native → packages → `@/` → relative → assets. Import UI components via `@/components/ui/...`, never through relative paths. Use Unix line endings.

## Design (see `frontend/DESIGN.md` for the full tokens)
Dark "glassmorphic" theme: deep navy surfaces, mint-green primary (#55e0ac) for CTAs and success, neon pink secondary for badges and alerts, gold tertiary for premium. Use Inter only, an 8px spacing grid, and rounded shapes. Product constraints: the app must never look like a survey or market-research app, and monetization or ads must never be aggressive, flashing or intrusive.
