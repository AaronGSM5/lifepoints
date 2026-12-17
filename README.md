# LifePoints

## Lokale Entwicklung mit Docker (nur Development)

> **Achtung:** `docker-compose.dev.yml` ist ausschließlich für die lokale Entwicklung gedacht
> (unsichere Standard-Secrets, Testdaten, Mailpit statt echtem Mailversand). Nicht in Produktion verwenden.

```bash
scripts/dev.sh                         # startet den Stack mit der LAN-IP (Handy + PC-Browser), Windows: siehe unten
# oder ohne Handy: docker compose -f docker-compose.dev.yml up --build
docker compose -f docker-compose.dev.yml run --rm api npm run seed   # Task-Katalog einspielen
```

Alle Container laufen im Netzwerk `lifepoints-dev` und heißen `lifepoints-dev-*`.

| Dienst                                     | Adresse                                  |
| ------------------------------------------ | ---------------------------------------- |
| App (Expo/Metro, Web)                      | http://localhost:8081                    |
| API                                        | http://localhost:6767 (OpenAPI: `/docs`) |
| Mailpit (Bestätigungs- und Passwort-Mails) | http://localhost:8025                    |
| Speicher-Konsole (RustFS)                  | http://localhost:9001                    |

- **Echtes Handy (Expo Go) und Browser gleichzeitig:** Stack mit `scripts/dev.sh` starten (Linux/macOS/WSL) bzw. unter Windows mit `powershell -ExecutionPolicy Bypass -File scripts\dev.ps1`. Das Skript ermittelt die LAN-IP und setzt `REACT_NATIVE_PACKAGER_HOSTNAME`, `BETTER_AUTH_URL`, `S3_PUBLIC_ENDPOINT`, `MEDIA_PUBLIC_URL` und `TRUSTED_ORIGINS` (überschreibt dafür `.env` und `backend/.env`); Argumente gehen an `docker compose` (Standard `up --build`), eine IP lässt sich mit `LAN_IP=…` vorgeben. Dann den QR-Code mit Expo Go scannen, am PC http://localhost:8081 öffnen. Die API-Adresse ermittelt die App selbst. Handy und PC müssen im selben WLAN sein; die Firewall des PCs muss die Ports 8081, 6767 und 9000 im privaten Netz zulassen.
- **Anmeldung:** läuft über better-auth im eigenen Backend (kein externer Anbieter), siehe [Benutzer registrieren](#benutzer-registrieren-development).
- **Expo-Tasten** (z. B. `r` für Reload): `docker attach lifepoints-dev-app-1`, verlassen mit `Ctrl+P Ctrl+Q`.
- **Nach Änderungen an `frontend/package.json`:** `docker compose -f docker-compose.dev.yml up --build -V app`.
- **Firmennetz mit SSL-Inspektion:** Bricht `npm ci` beim Bauen ab (z. B. „Exit handler never called!“ oder Zertifikatsfehler), in `.env` und `backend/.env` `NPM_CONFIG_STRICT_SSL=false` setzen und neu bauen. Das schaltet die Zertifikatsprüfung von npm ab, also nur dort verwenden. Meldet die App zur Laufzeit `TypeError: fetch failed`, in `.env` `EXPO_OFFLINE=true` setzen: Expo startet dann mit `--offline`.
- Nur das Backend ohne App: weiterhin `docker compose up` in `backend/` (siehe `backend/README.md`).

## Benutzer registrieren (Development)

Konten liegen in der eigenen Postgres-Datenbank (better-auth). Ein neues Konto muss seine E-Mail-Adresse bestätigen, bevor der Login klappt. Im Development-Setup werden keine echten Mails verschickt: Mailpit fängt alle ab.

Voraussetzung: Der Stack läuft (`docker compose -f docker-compose.dev.yml up --build`).

### 1. Konto anlegen

**In der App** (http://localhost:8081 oder Expo Go):

1. Auf dem Login-Screen auf **Registrieren**. (Das Onboarding kommt erst nach dem ersten Login eines neuen Kontos.)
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
3. **Web:** Der Link meldet direkt an; die App öffnet beim ersten Mal das Onboarding und danach Home.
   **iOS/Android:** In der App auf **Bestätigt – zum Login** tippen und anmelden; danach folgt das Onboarding.

Auf einem echten Handy funktioniert der Link nur, wenn `BETTER_AUTH_URL` in `backend/.env` auf die LAN-IP des Rechners zeigt (sonst zeigt er auf `localhost`). Kein Link angekommen? Im Screen „E-Mail bestätigen“ auf **E-Mail erneut senden** tippen.

### 3. Anmelden

In der App mit E-Mail und Passwort anmelden. Mit noch unbestätigter E-Mail leitet die App automatisch zum Screen „E-Mail bestätigen“.

### Passwort vergessen

Auf dem Login-Screen **Passwort vergessen?** → E-Mail eingeben → die Mail in Mailpit öffnen → Link klicken → in der App ein neues Passwort setzen.

### Konto löschen

In der App unter **Einstellungen → Sicherheit**: oben das aktuelle Passwort eingeben, dann **Konto dauerhaft löschen**. Zum Zurücksetzen aller Konten und Daten: `docker compose -f docker-compose.dev.yml down -v` (löscht die Datenbank).
