# Git- und PR-Workflow

- `develop` ist der MVP-Stand. Neue Arbeit startet von `develop` oder dem jeweiligen `mvp/*`-Branch, nie direkt auf `develop` committen.
- Branch-Namen: `mvp/<thema>` für MVP-Features, `fix/<thema>` für Fixes, `chore/<thema>` für Tooling/Doku. Gibt der User einen Namen vor, genau diesen verwenden.
- Ein Fix-Branch für einen anderen Branch zielt mit seiner PR auf genau diesen Branch (z. B. `fix/mvp/fix-UI-review` → `mvp/fix-ui`), nicht auf `develop`.
- Commit-Messages auf Englisch als Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`), Betreff kurz und konkret („fix: use shared clearLocalSession for every logout path“), Details als Liste im Body. Code-Kommentare bleiben deutsch.
- Keine PR erstellen, wenn der User nicht ausdrücklich danach fragt.
- Nie `.env`-Dateien, Zugangsdaten oder `.claude/settings.local.json` committen.
- Lockfiles: Nur die Zeilen ändern, die zur Änderung gehören. `npm install --package-lock-only` erzeugt hier große fremde Diffs; danach mit `npm ci --dry-run` prüfen.
