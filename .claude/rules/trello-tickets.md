# Trello-Tickets

Board „Lifepoints“, neue Tickets in die Liste „Backlog“.

- Arbeit an einem Ticket beginnen: als allerersten Schritt die Karte nach „In Progress“ verschieben, vor Code, Branch oder Analyse.
- Titel: MVP-relevante Tickets beginnen mit `MVP: `. Reworks mit `REWORK: `. Titel nennt das Problem, nicht die Lösung allein.
- Labels: `Frontend` und/oder `Backend`, dazu `Bug` oder `Improvement`.
- Beschreibung auf Deutsch, Aufbau:
  1. `## Problem`: was passiert, wo im Code (Dateipfade), welche Folgen.
  2. `## Vorschlag`: nummerierte Schritte, wo sinnvoll mit Code-Skizze.
  3. `## Akzeptanzkriterien`: Checkliste `- [ ]`, prüfbar formuliert, inkl. Tests.
  4. `## Kontext`: Herkunft (z. B. PR-Link, Review-Punkt), Abhängigkeiten.
- Wenn der User „keine Änderungen im Code“ sagt: nur das Ticket schreiben, nichts im Repo ändern.
- Bilder (Mockups) kann das Trello-Tool nicht hochladen: im Repo-Branch ablegen und per commit-gepinnter `raw.githubusercontent.com`-URL einbetten.
- Rückmeldung an den User nach dem Anlegen oder Verschieben: nur eine Zeile pro Karte, z. B. „Ticket für Punkt 1 erstellt: [Trello 268](https://trello.com/c/i9IMAFmc)“. Titel, Liste, Labels und Inhalt nicht nacherzählen; Abweichungen vom Auftrag oder offene Fragen trotzdem nennen.
