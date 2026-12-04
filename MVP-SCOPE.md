# LifePoints – MVP-Scope

Stand: 2026-12-01 · Branch `feature/mvp`

Ziel des MVP: der erste echte Testlauf mit dem Kern-Loop **Anmelden → Task tracken → abhaken → LP/XP/Level → teilen & Freunden folgen**.

Dieser Branch enthält nur den MVP-Umfang. Es gibt keine Feature-Flags: Features außerhalb des MVP sind hier aus dem Code entfernt (Screens, Komponenten, Hooks, Store-Teile, Übersetzungen, Tests). Der Branch `develop` enthält inzwischen denselben MVP-Stand; der volle Funktionsumfang steht nur noch in der Git-Historie vor dem MVP-Umbau.

## DRIN (Core Loop)

| Bereich | Umfang im MVP |
|---|---|
| Einstieg | Onboarding-Slides → Login/Registrierung (better-auth im eigenen Backend) → E-Mail-Verifikation, Passwort vergessen. |
| Tasks › Today | Getrackte Tasks aus dem Store (API- und Katalog-Tasks), „Erledigt“ → Erfolgsscreen |
| Tasks › Catalog | Kategorien-Rails aus `GET /tasks`, Track und Insta-Track |
| Task-Detail | Beschreibung, eigene Historie, „Track now“, Erledigt-Haken |
| Belohnung | LP, XP, Level, LevelUp-Modal, LP-Anzeige im Toolbar |
| Quests | Daily/Weekly-Quests im QuestModal mit echtem Fortschritt und Einlösen. Nur Quests mit automatischem Trigger (`TASK_COMPLETED`) |
| Home-Feed | Bild-Posts, Aktionsleiste „Herz + Like-Zahl“ links und „Teilen“ rechts, eigene Posts zuerst |
| Post erstellen | Bild + Beschreibung + ein in den letzten 24 h erledigter Task |
| Social | „Freunde“: einseitig folgen, Live-Suche (Teil von Name oder Benutzername), Vorschläge, Einladen-Karte (nur hier, nicht im Profil) |
| Profil | Header (Avatar, Name, Level/XP), Journal, Profil bearbeiten |
| Settings | Profil, Sicherheit, Sprache, Hilfe, Datenschutz, AGB, Logout |

## Nicht in diesem Branch

Entfernt, weil sie nicht zum Core Loop gehören (in der Git-Historie vor dem MVP-Umbau vorhanden):

- **Später (V1.1):** Shop und Rewards, Routinen, Trophäen, Customizables (Frames-Screen, Loot), Profil-Statistiken, Onboarding-Checkliste, Push-Benachrichtigungen, Communities, Kommentare, Event-Banner und „For You“, Farbthemes/App-Icon, Task-Vorschläge, „Done Tasks“ im Today-Tab
- **Raus (Over-Engineering für den MVP):** Chats, Video-Posts und Reels, Loot-Truhen, Melden/Löschen-Sheet, Lesezeichen, globale Suche, Catalog-Suchfeld, Substeps, Abo, verknüpfte Dienste, Cache-Eintrag, Onboarding-Fragebogen, Dev-Menü

## Core-Loop-Fixes in diesem Branch

- Eine ID-Welt: `normalizeTask` (`utils/taskHelpers.js`) vereinheitlicht API-Tasks (`_id`, `lifepoints`) und Katalog-Tasks (`id`, `lp`). `trackTask` und `completeTask` nehmen Objekte oder IDs an und speichern Snapshots (`trackedTasks`).
- `completeTask` vergibt zentral LP, XP (ohne eigenes XP gilt XP = LP) und Quest-Fortschritt und gibt den Task zurück. Vorher bekam Insta-Track aus dem Catalog weder LP noch XP.
- Today zeigt die echten getrackten Tasks statt Mock-Daten. Der Empty-State-Bug (`length === 1`) ist behoben.
- QuestModal ist an `questProgress` und `claimQuestReward` angebunden. Daily- und Weekly-Reset laufen clientseitig (`syncQuestPeriods`), der Fortschritt bleibt über App-Neustarts erhalten.
- Registrierung leitet auf die existierende Route `/auth/email-verification`, nicht mehr auf `/auth/verify-email`.
- Feed: kein Platzhalter-Link `task/dasIstNurEinPlatzhalter` mehr. Task-Zeile und LP kommen aus dem Post.
- Profil und Journal nutzen `useProfileView`: Fortschritt aus dem Store, Stammdaten aus `GET /me`. „Profil bearbeiten“ speichert über `PATCH /me` (Name, Benutzername, Bio) und zeigt Fehler wie einen vergebenen Benutzernamen an.

## Backend für den MVP (Branch `mvp-backend`)

Das Backend ist nach den Architekturentscheidungen neu aufgebaut (Fastify, PostgreSQL, Drizzle, better-auth, pg-boss); Details in `backend/README.md`.
Die früher hier gelisteten Lücken sind abgedeckt:

| Bedarf | Umsetzung |
|---|---|
| Activities: Abschluss inkl. LP/XP, Journal | `POST /runs`, `POST /runs/:id/complete` (Server berechnet LP, Level, Streak), `GET /runs?status=done`, `GET /me/points` |
| Profil bearbeiten, Avatar-Upload | `PATCH /me`, `POST /media/uploads` (signierter Direkt-Upload) |
| Posts mit Bild, Feed, Likes | `POST /posts`, `GET /feed` (eigene + gefolgte, chronologisch, Cursor), `POST/DELETE /posts/:id/like` |
| Folgen, Suche, Vorschläge | `POST/DELETE /users/:id/follow`, `GET /users/:id/following`, `GET /users/by-username/:name`, `GET /users/search`, `GET /users/suggestions` |
| Quests serverseitig | `GET /quests`, `POST /quests/:id/claim` (Fortschritt aus erledigten Tasks, Daily/Weekly nach Kalender des Users) |
| Konto löschen | better-auth `deleteUser` (Kaskade über alle Daten, Dateien räumt der worker auf) |
| Offline-Fähigkeit | WatermelonDB-Sync: `GET /sync/pull`, `POST /sync/push` |

Die App meldet sich über den better-auth-Expo-Client an (Appwrite ist entfernt) und ruft nur Endpunkte auf, die das Backend hat:

| App | Endpunkt |
|---|---|
| Catalog, Task-Detail | `GET /tasks`, `GET /tasks/:id` |
| Tracken, Abschließen, Insta-Track (`hooks/useTaskActions.js`) | `POST /runs`, `POST /runs/:id/complete`, `POST /runs` mit `complete: true` |
| Profil, Profil bearbeiten | `GET /me`, `PATCH /me` |

Noch nicht angebunden (die App nutzt dafür weiter Store oder Mock-Daten): Feed, Posts und Likes, Folgen/Suche/Vorschläge, Quests, Journal (`GET /runs`), Avatar-Upload (`POST /media/uploads`).

## Bekannte Restpunkte

- Freunde-Vorschläge und Feed basieren noch auf Mock-Daten (`mocks/PublicProfile.js`, `mocks/FeedData.js`), obwohl die Endpunkte existieren.
- LP, XP und Quests rechnet die App beim Abschluss weiterhin lokal; das Backend vergibt parallel seine eigenen Punkte (`GET /me` zeigt diese). Tasks aus dem lokalen Katalog (ohne UUID) werden nicht ans Backend geschickt.
- Der Store führt noch Trophäen-Zähler (`trackEvent`) und Frame-/Badge-Felder im Profil; sie haben im MVP keine sichtbare Wirkung.
- Schon vorhanden und nicht Teil dieses Branches: 2 zeitzonenabhängige Tests in `dateHelpers.test.js` sowie 3 ESLint-Fehler (fehlende `react-hooks`-Regeldefinitionen, Import-Sortierung in `community/[id].jsx`).
