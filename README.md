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

| Dienst | Adresse |
|---|---|
| App (Expo/Metro, Web) | http://localhost:8081 |
| API | http://localhost:6767 (OpenAPI: `/docs`) |
| Mailpit (Bestätigungs- und Passwort-Mails) | http://localhost:8025 |
| Speicher-Konsole (RustFS) | http://localhost:9001 |

- **Echtes Handy (Expo Go):** In `.env` die LAN-IP des Rechners für `EXPO_PUBLIC_API_URL` und `REACT_NATIVE_PACKAGER_HOSTNAME` eintragen, in `backend/.env` für `BETTER_AUTH_URL`, `S3_PUBLIC_ENDPOINT` und `MEDIA_PUBLIC_URL`. Dann `exp://<LAN-IP>:8081` in Expo Go öffnen.
- **Anmeldung:** läuft über better-auth im eigenen Backend (kein externer Anbieter). Nach der Registrierung kommt die Bestätigungs-Mail in Mailpit an; erst nach dem Klick auf den Link ist der Login möglich.
- **Expo-Tasten** (z. B. `r` für Reload): `docker attach lifepoints-dev-app-1`, verlassen mit `Ctrl+P Ctrl+Q`.
- **Nach Änderungen an `frontend/package.json`:** `docker compose -f docker-compose.dev.yml up --build -V app`.
- **Firmennetz mit SSL-Inspektion:** Bricht `npm ci` beim Bauen ab (z. B. „Exit handler never called!“ oder Zertifikatsfehler), in `.env` und `backend/.env` `NPM_CONFIG_STRICT_SSL=false` setzen und neu bauen. Das schaltet die Zertifikatsprüfung von npm ab, also nur dort verwenden. Meldet die App zur Laufzeit `TypeError: fetch failed`, in `.env` `EXPO_OFFLINE=true` setzen: Expo startet dann mit `--offline`.
- Nur das Backend ohne App: weiterhin `docker compose up` in `backend/` (siehe `backend/README.md`).
