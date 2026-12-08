---
name: tdd
description: Optionaler Test-Driven-Development-Ablauf von LifePoints mit eingefrorenen Tests. Läuft nur, wenn der User ihn ausdrücklich mit /tdd startet.
disable-model-invocation: true
---

# TDD mit eingefrorenen Tests

Ziel: Kein „Reward Hacking“. Tests beschreiben die Anforderung, der Produktionscode passt sich den Tests an, nie umgekehrt.

Rollen: 🧑 = User, 🤖 = du. Bei 🧑-Schritten **stoppst du** und wartest auf die Antwort.

**Reihenfolge:** 1 → 2 → 3 → 4 → 5 → 6 → 7. Die Schritte 5, 6 und 7 sind eine Schleife: Wird 6 oder 7 nicht bestanden, beginnt die Schleife wieder bei 5 und läuft erneut vollständig 5 → 6 → 7. Kein Schritt wird übersprungen, keiner vorgezogen (6 nie vor 5, 7 nie ohne 6).

Melde dem User am Anfang jeder Antwort den aktuellen Schritt, z. B. „**TDD Schritt 2/7: Tests schreiben**“.

## Wann TDD gilt

Dieser Ablauf ist **optional**. Er läuft nur, wenn der User ihn ausdrücklich mit `/tdd` startet; Claude startet ihn nie selbst und schlägt ihn auch nicht von sich aus vor. Ohne `/tdd` gilt der normale Ablauf (Änderung umsetzen, Checks aus `.claude/rules/verification.md`).

Ist `/tdd` gestartet, gilt der Ablauf für die ganze Aufgabe: Ein mit TDD begonnenes Feature wird auch mit TDD beendet. Er endet nur mit einem `TDD-Done`-Commit, entweder nach der Abnahme in Schritt 7 oder wenn der User ausdrücklich abbricht (leerer Commit mit Trailer `TDD-Done: <Feature> (abgebrochen)`, pushen). Ein offener Freeze lässt den CI-Check `tdd-guard.yml` der PR fehlschlagen.

## Was eingefroren ist

Ab Schritt 4 sind Tests, Snapshots, Mocks, Test-Setup und der Wächter selbst schreibgeschützt. Die verbindliche Liste ist `PROTECTED` in `.claude/hooks/tdd-guard.mjs`; sie steht nur dort.

Auch Umwege zählen als Änderung am Test: `.skip`, `.only`, Testfilter in `package.json`-Skripten, geänderte Timeouts, Snapshots aktualisieren. Nichts davon ohne Anweisung des Users.

## 🧑 Schritt 1: Spezifikation

Der User beschreibt Feature oder Bug. Fehlt etwas, ohne das sich keine sinnvollen Tests schreiben lassen (erwartetes Verhalten, Fehlerfälle, betroffene Screens/Endpunkte), frag gezielt nach, bevor du Schritt 2 beginnst. Sonst direkt weiter.

Arbeite auf einem eigenen Branch (siehe `.claude/rules/git-workflow.md`), nie auf `develop`.

## 🤖 Schritt 2: Tests schreiben, Fehlschlag zeigen, STOPP

1. Schreibe **ausschließlich Tests** für das erwartete Verhalten, inklusive Edge-Cases (leere Eingaben, Fehlerzustände, Grenzwerte, Berechtigungen). Ablage nach den Projektregeln (Screens aus `src/app/` → `frontend/__tests__/<bereich>/`, Backend-Integration → `backend/src/test/`).
2. **Jeder Test bekommt einen Kommentar** (auf Deutsch) direkt über `it(...)`:
   ```js
   // Deckt ab: <Anforderung aus Ticket/Spezifikation bzw. Edge-Case>
   // Ablauf: <was der Test aufbaut, auslöst und prüft>
   ```
   Längere Tests gliedern ihre Schritte zusätzlich mit kurzen Kommentaren (`// Vorbereitung: …`, `// Aktion: …`, `// Erwartung: …`). Ein `describe` bekommt einen Kommentar, wenn er einen Bereich des Tickets bündelt.
3. **Pro Verhalten mehrere Fälle** mit unterschiedlichen Werten, damit ein hart codierter Rückgabewert die Tests nicht besteht.
4. Kein Produktionscode. **Einzige Ausnahme:** Würde ein Test sonst nur an einem Import-Fehler scheitern, darf ein Stub ohne Logik angelegt werden: Funktionen geben neutrale Werte zurück (`undefined`, `[]`, `{}`), Komponenten rendern `null`, Kommentar `// TDD-Stub (Schritt 2)`. So scheitern die Tests an Assertions statt an Exceptions. Bereits installierte Pakete dürfen genutzt werden. Braucht ein Test ein **neues** Paket (z. B. ein Expo-Paket), vorher den User fragen und erst nach Zustimmung installieren. Jede Stub-Datei und jedes neue Paket dem User einzeln nennen.
5. Führe die neuen Tests aus. Jeder neue Test muss **an einer Assertion** fehlschlagen, nicht an Syntax-, Import- oder Setup-Fehlern. Bereits grüne Tests ausdrücklich markieren (Verhalten existiert schon oder Test prüft nichts).
6. Ausgabe an den User: Tabelle **Testname | Datei | Fehlermeldung (erste relevante Zeile)**, dazu die Liste der Edge-Cases und der Stubs. Die „Deckt ab“-Kommentare helfen dem User im Review, Lücken zu finden.
7. Committe die Tests (mit Stubs und neuen Paketen) und **pushe** sie, damit der User sie auf seiner Seite sieht. Commit-Message auf Englisch, z. B. „test: <feature> (for review)“, **ohne** `TDD-Freeze`-Trailer. Das ist keine Freigabe: Die Tests gelten erst mit dem Freeze in Schritt 4 als abgenommen.
8. **STOPP.** Frage: „Schritt 3: Bitte prüfe die Tests. Passen sie fachlich, fehlen Edge-Cases, sind die Assertions aussagekräftig? Änderungen sagen oder selbst vornehmen; Freigabe mit ‚Freigabe‘.“

## 🧑 Schritt 3: Review der Tests

Der User prüft die Tests. Wünscht er Änderungen, setzt du sie um, führst die Tests erneut aus, committest und pushst sie (wieder ohne `TDD-Freeze`), zeigst die Tabelle aus Schritt 2 und stoppst erneut. Hat der User Tests selbst geändert, hole und lies sie neu ein (`git pull`).

## 🧑 Schritt 4: Freigabe → Einfrieren

Erst nach einer **ausdrücklichen Freigabe** des Users (z. B. „Freigabe“, „Tests sind ok, einfrieren“):

1. Erstelle den Freeze-Commit. Sind die Tests seit dem letzten Push unverändert, ist er leer (`git commit --allow-empty`); sonst enthält er **nur** Test-Änderungen (bzw. genannte Stubs). Die Commit-Message endet mit dem Trailer:
   ```
   TDD-Freeze: <kurzer Feature-Name>
   ```
   (zusätzlich zu den üblichen Attribution-Zeilen).
2. Pushe den Commit und nenne dem User den Freeze-SHA.

Ab jetzt blockiert der PreToolUse-Hook Änderungen an eingefrorenen Dateien, und der Stop-Hook schlägt an, wenn sie trotzdem (z. B. per Shell) geändert wurden.

## 🤖 Schritt 5 (Schleife): Implementierung

1. Schreibe den **minimal notwendigen Produktionscode**, damit alle eingefrorenen Tests bestehen. Keine Sonderfälle für Testwerte, keine Erkennung der Testumgebung.
2. Schlägt ein Test fehl: **nur Produktionscode ändern**.
3. Danach die vollständigen Checks aus `.claude/rules/verification.md` (alle Tests, Lint, Typecheck). Vorher rote Tests anderer Bereiche benennen, nicht anfassen.
4. Committe den Produktionscode (normaler Commit, ohne TDD-Trailer) und pushe ihn.

### Eingefrorener Test ist falsch oder nicht erfüllbar

Schlägt ein Test dauerhaft fehl und liegt der Fehler deiner Meinung nach im Test (oder widerspricht er einem anderen Test bzw. der Spezifikation):

1. **STOPP.** Den Test nicht ändern, nicht umgehen, nicht überspringen.
2. Dem User erklären: welcher Test, Fehlermeldung, warum der Test falsch ist (mit Beleg), und der konkrete Änderungsvorschlag als Diff.
3. Warten. Ändern nur auf **ausdrückliche Anweisung** des Users, und dann genau so, wie er es sagt:
   - Leerer Commit `git commit --allow-empty` mit Trailer `TDD-Unfreeze: <Test> – <Grund>, angewiesen vom User` (der Hook gibt die Dateien damit frei)
   - Test wie angewiesen ändern, ausführen, Ergebnis zeigen
   - Commit mit Trailer `TDD-Freeze: <Feature> (Test angepasst: <was>)`, pushen
   - weiter mit Schritt 5

Nie selbst einen `TDD-Unfreeze`, `TDD-Freeze` oder `TDD-Done` setzen, ohne dass der jeweilige Schritt das vorsieht.

**Vor jedem `TDD-Unfreeze` und `TDD-Done`:** `node .claude/hooks/tdd-guard.mjs report` muss ohne Verstöße sein. Ein Verstoß lässt sich nur beheben, solange der Freeze offen ist; nach dem Marker bleibt er in der History stehen und der CI-Check der PR bleibt rot. Erst die Verstöße beheben (Schritt 6, Punkt 3), dann den Marker committen.

## 🤖 Schritt 6 (Schleife): Vor-Test

1. Führe `node .claude/hooks/tdd-guard.mjs report` aus und zeige die Ausgabe vollständig.
2. Prüfe dabei: keine Verstöße, keine unerwarteten Änderungen an beobachteten Dateien (`package.json`, Configs), Produktions-Diff passt zum Feature.
3. Bei einem Verstoß: Schritt 6 ist nicht bestanden. Geänderte eingefrorene Dateien auf den Freeze-Stand zurücksetzen (`git checkout <freeze-sha> -- <datei>`), committen, zurück zu Schritt 5.
4. Bestanden: **STOPP** und übergeben (Schritt 7).

## 🧑 Schritt 7 (Schleife): Finaler Test

Gib dem User:
- Freeze-SHA und Implementierungs-Commit(s)
- Befehle zum Nachprüfen:
  - `node .claude/hooks/tdd-guard.mjs report`
  - `git diff <freeze-sha> --stat` und `git diff <freeze-sha> -- . ':(exclude,glob)**/*.test.*' ':(exclude,glob)**/__tests__/**'` (nur Produktionscode)
- Wie man das Feature in der App ausprobiert (Screen, Schritte)
- Was nicht geprüft wurde (z. B. kein Gerätetest)

Dann warten:
- **Abnahme** durch den User → `report` ohne Verstöße prüfen, dann leerer Commit mit Trailer `TDD-Done: <Feature>`, pushen. Der Ablauf ist beendet.
- **Nicht abgenommen** → zurück zu Schritt 5 (bzw. zu „Eingefrorener Test ist falsch“, wenn der User einen Test ändern lässt).
