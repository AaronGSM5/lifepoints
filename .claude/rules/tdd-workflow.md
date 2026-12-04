# TDD-Pflicht

- Jede Feature-Anfrage und jeder Bugfix im Code läuft über den Skill `tdd` (`.claude/skills/tdd/SKILL.md`): Tests zuerst, Stopp zum Review, Einfrieren nach Freigabe, dann Implementierung. Ausnahme nur, wenn der User ausdrücklich „ohne TDD“ sagt, oder bei reiner Doku/Konfiguration/Tickets.
- Kein Produktionscode, bevor die Tests vom User freigegeben und mit `TDD-Freeze` committet sind.
- Eingefrorene Dateien (Tests, Mocks, Test-Setup, der Wächter selbst) werden nach dem Freeze nur auf ausdrückliche Anweisung des Users geändert. Ein Hook (`.claude/hooks/tdd-guard.mjs`) erzwingt das; ihn nie umgehen oder abschalten.
