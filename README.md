# LifePoints

## Lokale Entwicklung mit Docker (nur Development)

> **Achtung:** `docker-compose.dev.yml` ist ausschließlich für die lokale Entwicklung gedacht
> (unsichere Standard-Secrets, Testdaten, Mailpit statt echtem Mailversand). Nicht in Produktion verwenden.

```bash
cp .env.example .env                   # optional: LAN-IP für ein echtes Gerät
docker compose -f docker-compose.dev.yml up --build
docker compose -f docker-compose.dev.yml run --rm api npm run seed   # Task-Katalog einspielen
```

Alle Container laufen im Netzwerk `lifepoints-dev` und heißen `lifepoints-dev-*`.

| Dienst                                     | Adresse                                  |
| ------------------------------------------ | ---------------------------------------- |
| App (Expo/Metro, Web)                      | http://localhost:8081                    |
| API                                        | http://localhost:6767 (OpenAPI: `/docs`) |
| Mailpit (Bestätigungs- und Passwort-Mails) | http://localhost:8025                    |
| Speicher-Konsole (RustFS)                  | http://localhost:9001                    |

- **Echtes Handy (Expo Go):** In `.env` die LAN-IP des Rechners für `EXPO_PUBLIC_API_URL` und `REACT_NATIVE_PACKAGER_HOSTNAME` eintragen, in `backend/.env` für `BETTER_AUTH_URL`, `S3_PUBLIC_ENDPOINT` und `MEDIA_PUBLIC_URL`. Dann `exp://<LAN-IP>:8081` in Expo Go öffnen.
- **Anmeldung:** läuft über better-auth im eigenen Backend (kein externer Anbieter), siehe [Benutzer registrieren](#benutzer-registrieren-development).
- **Expo-Tasten** (z. B. `r` für Reload): `docker attach lifepoints-dev-app-1`, verlassen mit `Ctrl+P Ctrl+Q`.
- **Nach Änderungen an `frontend/package.json`:** `docker compose -f docker-compose.dev.yml up --build -V app`.
- **Firmennetz mit SSL-Inspektion:** Bricht `npm ci` beim Bauen ab (z. B. „Exit handler never called!“ oder Zertifikatsfehler), in `.env` und `backend/.env` `NPM_CONFIG_STRICT_SSL=false` setzen und neu bauen. Das schaltet die Zertifikatsprüfung von npm ab, also nur dort verwenden. Meldet die App zur Laufzeit `TypeError: fetch failed`, in `.env` `EXPO_OFFLINE=true` setzen: Expo startet dann mit `--offline`.
- Nur das Backend ohne App: weiterhin `docker compose up` in `backend/` (siehe `backend/README.md`).

### Android-Emulator in Docker (optional)

Ein Android-14-Emulator samt Dev-Build der App, ohne Android Studio. Der Bildschirm läuft im Browser.

**Voraussetzung:** Docker muss auf KVM zugreifen können. Prüfen mit `docker run --rm --device /dev/kvm busybox ls -l /dev/kvm`
(unter WSL2 nur mit Windows 11 und `nestedVirtualization=true` in `%UserProfile%\.wslconfig`). Dazu rund 4 GB freier Arbeitsspeicher und etwa 15 GB Platz für Images und Volumes.

```bash
docker compose -f docker-compose.dev.yml --profile android up --build
```

Den Emulator gibt es unter **http://localhost:6080**. Mit `COMPOSE_PROFILES=android` in `.env` startet er bei jedem `up` automatisch mit.

- **Erster Start:** Der Container `android-dev` baut den Dev-Build. Das dauert 10 bis 20 Minuten, Fortschritt in `docker compose -f docker-compose.dev.yml logs -f android-dev`. Danach installiert er die App im Emulator und startet sie. Beim Bauen des Images werden die Lizenzen des Android SDK akzeptiert.
- **Danach:** JS-Änderungen kommen per Hot Reload. Neu gebaut wird nur, wenn sich `frontend/package-lock.json`, `frontend/app.json` oder die App-Icons ändern (beim nächsten Start von `android-dev`).
- **Netzwerk:** Die App im Emulator erreicht Metro, API und Speicher über `localhost` (8081, 6767, 9000), wie im Browser. In `.env` und `backend/.env` muss dafür nichts eingetragen werden. Steht dort eine LAN-IP für ein echtes Gerät, muss sie vom Emulator aus erreichbar sein.
- **Galerie:** Bilder aus `docker/android/gallery/` landen in der Galerie des Emulators (`Pictures/Lifepoints`). Ohne eigene Bilder werden 18 Beispielbilder angelegt.
- **Entwicklermenü:** `docker compose -f docker-compose.dev.yml exec android-dev adb -s android-emulator:5555 shell input keyevent 82`. Neu laden mit `r` in Metro (`docker attach lifepoints-dev-app-1`).
- **Emulator zurücksetzen** (neues Gerät, App und Fotos weg): `docker compose -f docker-compose.dev.yml --profile android down` und dann `docker volume rm lifepoints-dev_android-emulator`. Dasselbe nach einem Update des Emulator-Images.

## Benutzer registrieren (Development)

Konten liegen in der eigenen Postgres-Datenbank (better-auth). Ein neues Konto muss seine E-Mail-Adresse bestätigen, bevor der Login klappt. Im Development-Setup werden keine echten Mails verschickt: Mailpit fängt alle ab.

Voraussetzung: Der Stack läuft (`docker compose -f docker-compose.dev.yml up --build`).

### 1. Konto anlegen

**In der App** (http://localhost:8081 oder Expo Go):

1. Onboarding durchklicken, dann auf **Registrieren**.
2. Benutzername (3–30 Zeichen: Buchstaben, Zahlen, Punkt, Unterstrich), E-Mail und Passwort eingeben. Das Passwort braucht mindestens 8 Zeichen, einen Großbuchstaben, eine Zahl und eines der Sonderzeichen `!@#$%^&*`.
3. Die App wechselt zum Screen „E-Mail bestätigen“.

**Alternativ per API** (ohne App, z. B. für Testkonten):

```bash
curl -X POST http://localhost:6767/api/auth/sign-up/email \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:8081" \
  -d '{"email":"test@lifepoints.local","password":"Passwort123!","name":"tester","username":"tester"}'
```

### 2. E-Mail bestätigen

Über Mailpit:

1. http://localhost:8025 öffnen und die Mail „Bestätige deine E-Mail-Adresse“ öffnen.
2. Auf den Link klicken. Das Backend bestätigt die Adresse und leitet zurück zur App.
3. In der App auf **Bestätigt – zum Login** tippen und anmelden.

Auf einem echten Handy funktioniert der Link nur, wenn `BETTER_AUTH_URL` in `backend/.env` auf die LAN-IP des Rechners zeigt (sonst zeigt er auf `localhost`). Kein Link angekommen? Im Screen „E-Mail bestätigen“ auf **E-Mail erneut senden** tippen.

### 3. Anmelden

In der App mit E-Mail und Passwort anmelden. Mit noch unbestätigter E-Mail leitet die App automatisch zum Screen „E-Mail bestätigen“.

### Passwort vergessen

Auf dem Login-Screen **Passwort vergessen?** → E-Mail eingeben → die Mail in Mailpit öffnen → Link klicken → in der App ein neues Passwort setzen.

### Konto löschen

In der App unter **Einstellungen → Sicherheit**: oben das aktuelle Passwort eingeben, dann **Konto dauerhaft löschen**. Zum Zurücksetzen aller Konten und Daten: `docker compose -f docker-compose.dev.yml down -v` (löscht die Datenbank).
