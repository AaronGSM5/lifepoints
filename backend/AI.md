## Code rules (Backend)

Siehe `README.md` für Architektur und Befehle.

- Nur ES-Module (`import` / `export`), relative Importe mit `.js`-Endung.
- Funktionaler Stil ohne Klassen; reine Funktionen für Regeln und Berechnungen, Effekte als Parameter (`db`/`tx`, `sql`, `now`, `storage`).
- Modulübergreifende Aufrufe nur über das Default-Export-Objekt in `modules/<modul>/index.ts`
  (z. B. `import Points from "../points/index.js"`). Typen per `import type`. Innerhalb eines Moduls sind benannte Importe erlaubt.
- Erwartbare Fehler als `Result` zurückgeben, nicht werfen. Exceptions nur für Unerwartetes.
- Punkte schreibt nur das Modul `points`.
- Neue Tabellen: im `schema.ts` des Moduls, danach `npm run db:generate`.

## Frontend
    - All API Calls must go through the apiRequest(endpoint, options) function.
