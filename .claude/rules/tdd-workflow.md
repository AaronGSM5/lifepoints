# TDD (optional, nur über /tdd)

- Der Skill `tdd` (`.claude/skills/tdd/SKILL.md`) läuft **nur**, wenn der User ihn ausdrücklich mit `/tdd` startet. Nie ungefragt vorschlagen, auch nicht bei Features oder Bugfixes.
- Ist `/tdd` gestartet: Tests zuerst, Stopp zum Review, Einfrieren nach Freigabe, dann Implementierung; kein Produktionscode, bevor die Tests vom User freigegeben und mit `TDD-Freeze` committet sind. Die Commits und Pushes, die der Skill vorsieht, sind damit erlaubt.
- Ein Freeze ist aktiv vom `TDD-Freeze`-Commit bis zum `TDD-Done`-Commit. Solange sind Tests, Mocks, Test-Setup und das TDD-Tooling eingefroren, **auch `.claude/settings.json`**. Die vollständige Liste steht nur in `PROTECTED` (`.claude/hooks/tdd-guard.mjs`). Schlägt ein Test fehl, den Produktionscode ändern. Eingefrorene Dateien nur auf ausdrückliche Anweisung des Users ändern, und dann nur über den `TDD-Unfreeze`-Ablauf des Skills.
- Der Wächter `.claude/hooks/tdd-guard.mjs` blockiert Änderungen (PreToolUse) und das Beenden mit geänderten eingefrorenen Dateien (Stop). Nie umgehen oder abschalten. Ohne aktiven Freeze tut er nichts.
- Ein mit `/tdd` begonnenes Feature wird auch damit beendet: immer mit einem `TDD-Done`-Commit, nach der Abnahme oder bei ausdrücklichem Abbruch durch den User (`TDD-Done: <Feature> (abgebrochen)`).
- CI: `.github/workflows/tdd-guard.yml` führt bei jeder PR `tdd-guard.mjs report --require-done` aus. Ohne TDD-Marker besteht der Check immer; er schlägt fehl, wenn eine eingefrorene Datei ohne `TDD-Unfreeze` geändert wurde oder ein Freeze ohne `TDD-Done` offen ist.
