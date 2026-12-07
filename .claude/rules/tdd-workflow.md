# TDD-Pflicht

- Jedes Feature und jeder Bugfix, der Logik ändert, läuft über den Skill `tdd` (`.claude/skills/tdd/SKILL.md`): Tests zuerst, Stopp zum Review, Einfrieren nach Freigabe, dann Implementierung. Was als Logik zählt und was ausgenommen ist (u. a. reine Darstellung), steht dort im Abschnitt „Wann TDD gilt“.
- Kein Produktionscode, bevor die Tests vom User freigegeben und mit `TDD-Freeze` committet sind.
- Eingefrorene Dateien (Liste `PROTECTED` in `.claude/hooks/tdd-guard.mjs`) werden nach dem Freeze nur auf ausdrückliche Anweisung des Users geändert, und dann nur über den `TDD-Unfreeze`-Ablauf des Skills. Ein Hook (`.claude/hooks/tdd-guard.mjs`) erzwingt das; ihn nie umgehen oder abschalten.
