# Git- und PR-Workflow

- `develop` ist der MVP-Stand. Neue Arbeit startet von `develop` oder dem jeweiligen `mvp/*`-Branch, nie direkt auf `develop` committen.
- Branch-Namen: `mvp/<thema>` für MVP-Features, `fix/<thema>` für Fixes, `chore/<thema>` für Tooling/Doku. Gibt der User einen Namen vor, genau diesen verwenden.
- Cloud-Sessions: Den automatisch vergebenen `claude/…`-Branch nicht verwenden. Sobald committet wird, auf einem Branch nach den Namensregeln oben arbeiten (`fix/`/`mvp/`/`chore/<thema>` oder der vom User genannte Branch, auch ein bestehender, z. B. der einer offenen PR). Pushes auf solche Branches sind hiermit ausdrücklich erlaubt. `develop`, `main` und `feature-pool` bleiben tabu.
- PRs zielen auf `develop`. Ausnahme: Ein Fix-Branch für einen anderen Branch zielt mit seiner PR auf genau diesen Branch (z. B. `fix/mvp/fix-UI-review` → `mvp/fix-ui`).
- Commit-Messages auf Englisch als Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`), Betreff kurz und konkret („fix: use shared clearLocalSession for every logout path“), Details als Liste im Body.
- Keine PR erstellen, wenn der User nicht ausdrücklich danach fragt.
- Nie `.env`-Dateien, Zugangsdaten oder `.claude/settings.local.json` committen.
- Lockfiles: Nur die Zeilen ändern, die zur Änderung gehören. `npm install --package-lock-only` erzeugt hier große fremde Diffs; danach mit `npm ci --dry-run` prüfen.
- Dependabot (`.github/dependabot.yml`) öffnet monatlich (am Monatsersten) PRs auf `develop` (`dependabot/…`-Branches, `chore(deps)`). Merge erst bei grüner CI (Backend bzw. Frontend); bei Frontend-PRs zusätzlich lokal `npx expo install --check`, das die CI nicht prüft. Für die an das Expo SDK gebundenen Pakete kommen von Dependabot nur Patch-Updates (für exakt gepinnte wie `react`, `react-native` gar keine); Patches sind ok, wenn `npx expo install --check` sauber ist. Minor-/Major-Sprünge nur per `npx expo install --fix` beim SDK-Upgrade. `better-auth` und `@better-auth/*` ignoriert Dependabot: in Backend und Frontend gemeinsam auf dieselbe Version anheben.
