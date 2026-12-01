# LifePoints – MVP-Scope

Stand: 2026-11-26 · Branch `mvp`

Ziel des MVP: der erste echte Testlauf mit dem Kern-Loop **Anmelden → Task tracken → abhaken → LP/XP/Level → teilen & Freunden folgen**.
Alles andere bleibt im Code, ist aber über Feature-Flags aus Navigation und UI genommen.

## So funktioniert das Ausblenden

- Quelle der Wahrheit ist das Backend: `backend/src/config/features.ts` (Defaults = MVP), pro Flag
  überschreibbar per `FEATURE_<NAME>` (z. B. `FEATURE_SHOP=true`, Vollversion: `FEATURES=full docker compose up`).
  Die App lädt die Flags beim Start über `GET /api/v1/config`; Änderungen greifen beim nächsten App-Start.
  Es wird kein Code gelöscht.
- `frontend/src/constants/FeatureFlags.js` (`FEATURES`) liest die App überall; die Werte dort sind nur der
  Fallback, wenn das Backend nicht erreichbar ist und noch keine Flags zwischengespeichert sind.
- `ROUTE_FEATURES` ordnet Routen den Flags zu. Der Root-Guard in `src/app/_layout.jsx` leitet Deep-Links auf deaktivierte Routen nach `/home` um.
- Tabs: `Navbar.jsx` filtert über `TAB_FEATURES`, `(tabs)/_layout.jsx` setzt `href: null`.
- Sub-Tabs, Toolbar-Icons, Settings-Einträge (`feature`-Feld in `SettingsConfig.js`) und Profil-Sektionen lesen dieselben Flags.
- Tests: Die bestehenden Screen-Tests laufen mit allen Flags auf `true` und sichern damit den vollen Umfang ab. `__tests__/screens/mvp-scope.test.jsx` prüft das MVP-Verhalten mit den echten Flags.

## DRIN (Core Loop)

| Bereich | Umfang im MVP |
|---|---|
| Einstieg | Onboarding-Slides → Login/Registrierung (Appwrite) → E-Mail-Verifikation. Die Survey wird übersprungen. |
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

## SPÄTER (V1.1) – per Flag ausgeblendet

| Flag | Was |
|---|---|
| `shop` | Shop-Tab, `reward/[id]`, LP-Icon → Shop |
| `routines` | Routinen-Tab, `routine/*`, öffentliche Routinen |
| `trophies` | Trophäen-Sektion, `trophies`, `trophy/[id]`, TrophyPopup |
| `customizables` | Frames, Status-Badges, `customizables` |
| `profileStats` | Streak/Statistik-Kacheln |
| `onboardingGuide` | Onboarding-Checkliste im Profil |
| `notifications`, `notificationSettings` | Push-Prompt, Notifications-Screen, Glocke, Push-Settings |
| `communities` | Explore, `community/[id]`, `mycommunity/*`, Community erstellen |
| `comments` | CommentSheet |
| `heroCarousel`, `forYouTasks` | Event-Banner, „For You“-Empfehlungen |
| `appearance` | Farbthemes und App-Icon (Dark Mode bleibt Default) |
| `suggestTask` | Task-Vorschlag im Catalog |

## RAUS (Over-Engineering für den MVP) – per Flag ausgeblendet

| Flag | Was | Grund |
|---|---|---|
| `chat` | 1:1- und Community-Chat | Echtzeit-Infrastruktur, Moderation |
| `videoPosts`, `feedInfiniteScroll` | Video-Posts, Reels, künstliches Nachladen | Media-Pipeline |
| `lootGame` | Loot-Truhen im Feed | serverseitiger RNG, Anti-Cheat |
| `postOptions` | Melden/Löschen-Sheet | Moderations-Workflow |
| `savePosts` | Lesezeichen im Feed | ohne „Gespeichert“-Ansicht wirkungslos, bräuchte eigene Sammlung im Backend |
| `search` | globale Suche | Volltextindex |
| `taskSearch` | Catalog-Suchfeld (ohne Funktion) | Dummy |
| `taskSubsteps` | Substeps an aktiven Tasks | Sub-Entities pro Activity |
| `subscription`, `linkedServices`, `clearCache` | Abo, verknüpfte Dienste, Cache | Payments bzw. Dummy |
| `onboardingSurvey` | Fragebogen | Daten ungenutzt, wirkt wie Marktforschung |
| `devTools` | Logo → `/dev`, Profil-Reset | nur im Dev-Build aktiv |

## Core-Loop-Fixes in diesem Branch

- Eine ID-Welt: `normalizeTask` (`utils/taskHelpers.js`) vereinheitlicht API-Tasks (`_id`, `lifepoints`) und Katalog-Tasks (`id`, `lp`). `trackTask` und `completeTask` nehmen Objekte oder IDs an und speichern Snapshots (`trackedTasks`).
- `completeTask` vergibt zentral LP, XP (ohne eigenes XP gilt XP = LP) und Quest-Fortschritt und gibt den Task zurück. Vorher bekam Insta-Track aus dem Catalog weder LP noch XP.
- Today zeigt die echten getrackten Tasks statt Mock-Daten. Der Empty-State-Bug (`length === 1`) ist behoben.
- QuestModal ist an `questProgress` und `claimQuestReward` angebunden. Daily- und Weekly-Reset laufen clientseitig (`syncQuestPeriods`), der Fortschritt bleibt über App-Neustarts erhalten.
- Registrierung leitet auf die existierende Route `/auth/email-verification`, nicht mehr auf `/auth/verify-email`.
- Feed: kein Platzhalter-Link `task/dasIstNurEinPlatzhalter` mehr. Task-Zeile und LP kommen aus dem Post.
- Profil und Journal nutzen `useProfileView`: Fortschritt aus dem Store, Stammdaten aus `/pages/user`, falls das Backend erreichbar ist. „Profil bearbeiten“ speichert lokal und synchronisiert best effort.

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

Nächster Schritt in der App: Appwrite durch den better-auth-Expo-Client ersetzen und die Hooks auf die neuen Endpunkte umstellen.

## Bekannte Restpunkte

- Die App spricht noch Appwrite und die alten Endpunkte an; bis zur Umstellung auf das neue Backend sind Login und Catalog ohne `.env` (Appwrite) nicht nutzbar. Freunde-Vorschläge und Feed basieren bis zum Backend auf Mock-Daten (`mocks/PublicProfile.js`, `mocks/FeedData.js`).
- Der Text im Post-Formular nennt noch „Bild oder Video“, obwohl nur Bilder wählbar sind.
- Schon vorhanden und nicht Teil dieses Branches: 2 zeitzonenabhängige Tests in `dateHelpers.test.js` sowie 3 ESLint-Fehler (fehlende `react-hooks`-Regeldefinitionen, Import-Sortierung in `community/[id].jsx`).
