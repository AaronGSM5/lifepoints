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

- **Echtes Handy (Expo Go) und Browser gleichzeitig:** Stack mit `scripts/dev.sh` starten (Linux/macOS/WSL) bzw. unter Windows mit `powershell -ExecutionPolicy Bypass -File scripts\dev.ps1`. Das Skript ermittelt die LAN-IP und setzt `REACT_NATIVE_PACKAGER_HOSTNAME`, `BETTER_AUTH_URL`, `S3_PUBLIC_ENDPOINT`, `MEDIA_PUBLIC_URL` und `TRUSTED_ORIGINS` (überschreibt dafür `.env` und `backend/.env`); Argumente gehen an `docker compose` (Standard `up --build`), eine IP lässt sich mit `LAN_IP=…` vorgeben. Dann den QR-Code mit Expo Go scannen, am PC http://localhost:8081 öffnen. Die API-Adresse ermittelt die App selbst. Handy und PC müssen im selben WLAN sein; die Firewall des PCs muss die Ports 8081, 6767 und 9000 im privaten Netz zulassen. Docker direkt in WSL (ohne Docker Desktop): siehe [Echtes Handy mit Docker in WSL](#echtes-handy-mit-docker-in-wsl-windows).
- **Anmeldung:** läuft über better-auth im eigenen Backend (kein externer Anbieter), siehe [Benutzer registrieren](#benutzer-registrieren-development).
- **iPhone mit Expo Go:** braucht einmalig einen Expo-Login im Container, siehe [iPhone mit Expo Go](#iphone-mit-expo-go).
- **Expo-Tasten** (z. B. `r` für Reload): `docker attach lifepoints-dev-app-1`, verlassen mit `Ctrl+P Ctrl+Q`.
- **Nach Änderungen an `frontend/package.json`:** `docker compose -f docker-compose.dev.yml up --build -V app`.
- **Firmennetz mit SSL-Inspektion:** Bricht `npm ci` beim Bauen ab (z. B. „Exit handler never called!“ oder Zertifikatsfehler), in `.env` und `backend/.env` `NPM_CONFIG_STRICT_SSL=false` setzen und neu bauen. Das schaltet die Zertifikatsprüfung von npm ab, also nur dort verwenden. Meldet die App zur Laufzeit `TypeError: fetch failed`, in `.env` `EXPO_OFFLINE=true` setzen: Expo startet dann mit `--offline`.
- Nur das Backend ohne App: weiterhin `docker compose up` in `backend/` (siehe `backend/README.md`).

### Echtes Handy mit Docker in WSL (Windows)

Läuft Docker direkt in Ubuntu unter WSL (ohne Docker Desktop), leitet Windows nur `localhost` an WSL weiter: Der Browser am PC funktioniert, das Handy erreicht den Stack nicht. Dafür muss Windows die Ports 8081, 6767 und 9000 von der LAN-IP an die interne WSL-Adresse weiterleiten (`netsh interface portproxy`).

`scripts/dev.sh` erledigt das unter WSL selbst: Es prüft bei jedem Start, ob die Weiterleitung zur aktuellen WSL-Adresse passt und aktiv ist. Wenn nicht, fragt es nach und richtet sie mit Administratorrechten ein (Windows fragt nach). Dabei legt es einmalig die Firewall-Regel „LifePoints Dev“ an (nur private Netze) und startet den IP-Hilfsdienst neu, damit Windows die Weiterleitung übernimmt. Weil sich die WSL-Adresse bei jedem Neustart von WSL oder Windows ändert, kommt die Rückfrage danach wieder. Wird die Weiterleitung abgelehnt oder schlägt sie fehl, startet das Skript den Stack mit `localhost`-Adressen: Der Browser am PC funktioniert dann vollständig (Login, Bilder, Uploads, Mail-Links), das Handy nicht.

Den WSL-Netzwerkmodus `mirrored` nicht verwenden: Damit war der Stack auf einem Testrechner vom PC aus weder über `localhost` noch über die LAN-IP erreichbar. Steht `networkingMode=mirrored` in `%USERPROFILE%\.wslconfig`, die Zeile entfernen und `wsl --shutdown` ausführen.

Von Hand (PowerShell **als Administrator**; `<LAN-IP>` wie von `scripts/dev.sh` angezeigt, `<WSL-IP>` = erste Adresse von `wsl hostname -I`):

```powershell
foreach ($p in 8081,6767,9000) { netsh interface portproxy add v4tov4 listenaddress=<LAN-IP> listenport=$p connectaddress=<WSL-IP> connectport=$p }
New-NetFirewallRule -DisplayName "LifePoints Dev" -Direction Inbound -Protocol TCP -LocalPort 8081,6767,9000 -Profile Private -Action Allow
Restart-Service iphlpsvc
```

Der erste Start auf dem Handy dauert länger, weil Metro das Android-/iOS-Bundle erst baut.

Fehlersuche (PowerShell):

- **Antwortet die Weiterleitung?** `curl.exe -m 5 http://<LAN-IP>:8081/status` muss `packager-status:running` liefern. Kommt `Could not connect`: `netstat -ano | findstr "<LAN-IP>:8081"` zeigt dann keine lauschende Zeile, der IP-Hilfsdienst hat die Weiterleitung nicht übernommen. Abhilfe: als Administrator `Restart-Service iphlpsvc`. `netsh interface portproxy show v4tov4` zeigt die Einträge; rechts muss die aktuelle WSL-Adresse stehen.
- **Am PC geht es, am Handy nicht:** Netzwerkprofil in Windows auf „Privat“ stellen (`Get-NetConnectionProfile`), Handy im selben WLAN (kein Gäste-WLAN, kein VPN).
- **`address already in use` für Port 8081:** `docker compose -f docker-compose.dev.yml down`, dann `scripts/dev.sh` neu starten. Hilft das nicht: `sudo ss -ltnp | grep 8081` (Ubuntu).
- **Expo Go zeigt eine `172.x`-Adresse:** Das ist die interne WSL-Adresse; die IP mit `LAN_IP=<LAN-IP> scripts/dev.sh` vorgeben.
- **Weiterleitung entfernen:** `netsh interface portproxy delete v4tov4 listenaddress=<LAN-IP> listenport=8081` (je Port, als Administrator).

### iPhone mit Expo Go

Seit Expo SDK 58 öffnet Expo Go auf einem echten iPhone das Projekt nur, wenn Expo CLI und Expo Go mit demselben Expo-Konto angemeldet sind ([Expo-Doku](https://docs.expo.dev/troubleshooting/expo-go-sign-in-required/)). Android, Simulatoren und Web brauchen keinen Login.

Die Expo CLI läuft im Container `app`, deshalb muss der Login dort passieren (`npx expo login` auf dem Rechner hilft nicht). Bei laufendem Stack einmalig:

```bash
docker compose -f docker-compose.dev.yml exec app npx expo login --no-browser
```

Benutzername und Passwort im Terminal eingeben, danach Expo Go auf dem iPhone mit demselben Konto anmelden. Der Browser-Login (ohne `--no-browser`) funktioniert im Container nicht: expo.dev leitet nach „Approve“ auf `localhost` zurück, und der Browser erreicht den Container dort nicht.

Der Login liegt im Volume `lifepoints-dev_expo-login` und bleibt bei `down`, `up --build` und `-V` erhalten.

- **Abmelden:** `docker compose -f docker-compose.dev.yml exec app npx expo logout`, danach `docker compose -f docker-compose.dev.yml restart app`. Der laufende Expo-Server merkt sich den Benutzer bis zum Neustart.
- **Nicht mit `EXPO_OFFLINE=true`:** Im Offline-Modus gibt die Expo CLI den Login nicht an Expo Go weiter, das iPhone öffnet das Projekt dann auch mit Login nicht. Für das iPhone `EXPO_OFFLINE` in `.env` auf `false` lassen.
- `docker compose -f docker-compose.dev.yml down -v` entfernt den Login ebenfalls, löscht aber auch Datenbank und Bild-Speicher.
- Kein `EXPO_TOKEN` in `.env` ablegen: Das ist ein langlebiges Zugangstoken im Klartext.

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
3. **Web:** Der Link meldet direkt an; die App öffnet beim ersten Mal das Onboarding und danach Home. Mit `scripts/dev.sh` gestartet zeigt der Link auf die LAN-IP: Dann im Browser unter http://localhost:8081 noch normal anmelden, oder die App von vornherein unter `http://<LAN-IP>:8081` öffnen, dann meldet der Link direkt an.
   **iOS/Android:** In der App auf **Bestätigt – zum Login** tippen und anmelden; danach folgt das Onboarding.

Auf einem echten Handy funktioniert der Link nur, wenn der Stack mit `scripts/dev.sh` läuft (oder `BETTER_AUTH_URL` in `backend/.env` auf die LAN-IP zeigt); sonst zeigt er auf `localhost`. Kein Link angekommen? Im Screen „E-Mail bestätigen“ auf **E-Mail erneut senden** tippen.

### 3. Anmelden

In der App mit E-Mail und Passwort anmelden. Mit noch unbestätigter E-Mail leitet die App automatisch zum Screen „E-Mail bestätigen“.

### Passwort vergessen

Auf dem Login-Screen **Passwort vergessen?** → E-Mail eingeben → die Mail in Mailpit öffnen → Link klicken → in der App ein neues Passwort setzen.

### Konto löschen

In der App unter **Einstellungen → Sicherheit**: oben das aktuelle Passwort eingeben, dann **Konto dauerhaft löschen**. Zum Zurücksetzen aller Konten und Daten: `docker compose -f docker-compose.dev.yml down -v` (löscht die Datenbank).
