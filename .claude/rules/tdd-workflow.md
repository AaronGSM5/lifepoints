# TDD (optional, nur über /tdd)

- Der Skill `tdd` (`.claude/skills/tdd/SKILL.md`) läuft **nur**, wenn der User ihn ausdrücklich mit `/tdd` startet. Nie von selbst starten, auch nicht bei Features oder Bugfixes, und nicht ungefragt vorschlagen.
- Ist `/tdd` gestartet: Tests zuerst, Stopp zum Review, Einfrieren nach Freigabe, dann Implementierung; kein Produktionscode, bevor die Tests vom User freigegeben und mit `TDD-Freeze` committet sind.
- Eingefrorene Dateien (Liste `PROTECTED` in `.claude/hooks/tdd-guard.mjs`) werden während eines aktiven Freezes nur auf ausdrückliche Anweisung des Users geändert, und dann nur über den `TDD-Unfreeze`-Ablauf des Skills. Ein Hook (`.claude/hooks/tdd-guard.mjs`) erzwingt das; ihn nie umgehen oder abschalten. Ohne `TDD-Freeze`-Commit auf dem Branch greift der Hook nicht.
