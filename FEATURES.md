### READONLY: NOT WRITTEN BY CLAUDE, CLAUDE IS NOT ALLOWED TO EDIT OR CHANGE THIS FILE

# Features:

- Docker setup for development: Alles nötige um alle apps in ihren containern laufen zu lassen
- Better-Auth: Appwrite wurde komplett durch Better-Auth ersetzt, Auth läuft jetzt lokal in unserer datenbank

# Anti-Features:

- Zum Testen habe ich ein workaround erstellt die email verifzierung zu umgehen, muss DRINGEND vor dem merge entfernt werden
- Workaround company firewall: läuft über .env für expo und npm um zertifikat verification zu umgehen, kann so gemerged werden, weil das weiterhin zum testen benötigt wird.
