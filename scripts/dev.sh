#!/usr/bin/env bash
# ╔══════════════════════════════════════════════════════════════════╗
# ║  NUR FÜR DIE LOKALE ENTWICKLUNG – NICHT IN PRODUKTION VERWENDEN  ║
# ╚══════════════════════════════════════════════════════════════════╝
#
# Startet den Dev-Stack mit der aktuellen LAN-IP des Rechners, damit Expo Go auf dem Handy
# (QR-Code) und der Browser am PC gleichzeitig funktionieren, ohne .env-Dateien anzupassen.
#
#   scripts/dev.sh                 # = docker compose -f docker-compose.dev.yml up --build
#   scripts/dev.sh up -d           # eigene Argumente für docker compose
#   LAN_IP=192.168.0.10 scripts/dev.sh   # IP selbst vorgeben
#
# Linux, macOS und WSL (fragt dort die Windows-LAN-IP ab und richtet bei Bedarf die Portweiterleitung
# von Windows nach WSL ein). Unter Windows ohne WSL: scripts/dev.ps1.
# Gesetzte Werte überschreiben die aus .env und backend/.env.
set -euo pipefail

cd "$(dirname "$0")/.."

is_wsl() {
  [ -n "${WSL_DISTRO_NAME:-}" ] || grep -qi microsoft /proc/version 2>/dev/null
}

# Unter WSL hat Linux eine interne VM-Adresse (z. B. 172.x), das Handy erreicht nur die Windows-LAN-IP.
detect_windows_ip() {
  command -v powershell.exe >/dev/null 2>&1 || return 0
  powershell.exe -NoProfile -NonInteractive -Command \
    '$c = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -ne $null -and $_.NetAdapter.Status -eq "Up" } | Select-Object -First 1; if ($c) { $c.IPv4Address[0].IPAddress }' \
    2>/dev/null | tr -d '\r' | head -n 1 || true
}

# Adresse, über die Linux ins Netz geht (unter WSL: die interne VM-Adresse)
linux_ip() {
  command -v ip >/dev/null 2>&1 || return 0
  ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i = 1; i < NF; i++) if ($i == "src") { print $(i + 1); exit }}'
}

detect_ip() {
  local ip=""
  if is_wsl; then
    ip="$(detect_windows_ip)"
    if [ -n "$ip" ]; then
      printf '%s' "$ip"
      return
    fi
  fi
  case "$(uname -s)" in
    Darwin)
      local iface
      iface="$(route -n get default 2>/dev/null | awk '/interface:/{print $2}')"
      [ -n "$iface" ] && ip="$(ipconfig getifaddr "$iface" 2>/dev/null || true)"
      ;;
    *)
      ip="$(linux_ip)"
      if [ -z "$ip" ] && command -v hostname >/dev/null 2>&1; then
        ip="$(hostname -I 2>/dev/null | awk '{print $1}' || true)"
      fi
      ;;
  esac
  printf '%s' "$ip"
}

# ── Docker direkt in WSL (ohne Docker Desktop) ───────────────────────────────────────────────────
# Im Standard-Netzwerkmodus von WSL leitet Windows nur localhost an WSL weiter: Der Browser am PC
# funktioniert, das Handy erreicht die LAN-IP aber nicht. Abhilfe: Windows leitet die Ports von der
# LAN-IP an die WSL-Adresse weiter (netsh portproxy). Die WSL-Adresse ändert sich bei jedem Neustart
# von WSL, deshalb wird die Weiterleitung bei jedem Start geprüft und bei Bedarf neu gesetzt.
# Den WSL-Modus "mirrored" nicht verwenden: Damit war der Stack vom PC aus nicht mehr erreichbar.
FORWARD_PORTS="8081,6767,9000"

uses_docker_desktop() {
  docker info --format '{{.OperatingSystem}}' 2>/dev/null | grep -qi "docker desktop"
}

# Kennt Linux die LAN-IP selbst (WSL im Modus mirrored), ist keine Weiterleitung nötig
linux_has_ip() {
  ip -4 -o addr show 2>/dev/null | grep -q " $1/"
}

# Weiterleitung eingetragen (LAN-IP → WSL-Adresse, alle Ports) und aktiv (Windows lauscht auf der LAN-IP)?
portproxy_ok() {
  local lan="$1" wsl_ip="$2" table port listening
  table="$(netsh.exe interface portproxy show v4tov4 2>/dev/null | tr -d '\r')" || return 1
  for port in ${FORWARD_PORTS//,/ }; do
    printf '%s\n' "$table" |
      awk -v a="$lan" -v p="$port" -v c="$wsl_ip" '$1 == a && $2 == p && $3 == c && $4 == p { found = 1 } END { exit !found }' ||
      return 1
  done
  # Der IP-Hilfsdienst übernimmt neue Einträge teils erst nach einem Neustart: deshalb auch prüfen, ob er lauscht
  listening="$(powershell.exe -NoProfile -NonInteractive -Command \
    "@(Get-NetTCPConnection -State Listen -LocalAddress '$lan' -ErrorAction SilentlyContinue | Where-Object { \$_.LocalPort -in $FORWARD_PORTS } | Select-Object -ExpandProperty LocalPort -Unique).Count" \
    2>/dev/null | tr -d '\r' | head -n 1)" || return 1
  [ "${listening:-0}" -eq "$(echo "${FORWARD_PORTS//,/ }" | wc -w)" ] 2>/dev/null
}

# PowerShell-Befehl (als Administrator): Weiterleitung setzen, Firewall-Regel (nur private Netze) einmalig anlegen,
# IP-Hilfsdienst neu starten, damit Windows auf der LAN-IP lauscht
portproxy_command() {
  local lan="$1" wsl_ip="$2"
  printf '%s' "foreach (\$p in $FORWARD_PORTS) { netsh interface portproxy delete v4tov4 listenaddress=$lan listenport=\$p *> \$null; netsh interface portproxy add v4tov4 listenaddress=$lan listenport=\$p connectaddress=$wsl_ip connectport=\$p }; if (-not (Get-NetFirewallRule -DisplayName 'LifePoints Dev' -ErrorAction SilentlyContinue)) { New-NetFirewallRule -DisplayName 'LifePoints Dev' -Direction Inbound -Protocol TCP -LocalPort $FORWARD_PORTS -Profile Private -Action Allow | Out-Null }; Restart-Service iphlpsvc"
}

run_as_admin() {
  local encoded
  # -EncodedCommand (UTF-16LE, Base64) umgeht jedes Quoting zwischen bash, PowerShell und Start-Process
  encoded="$(printf '%s' "$1" | iconv -f UTF-8 -t UTF-16LE | base64 -w 0)"
  powershell.exe -NoProfile -NonInteractive -Command \
    "Start-Process powershell -Verb RunAs -Wait -WindowStyle Hidden -ArgumentList '-NoProfile','-NonInteractive','-EncodedCommand','$encoded'" \
    >/dev/null 2>&1
}

setup_wsl_forwarding() {
  local lan="$1" wsl_ip cmd answer=""
  is_wsl || return 0
  command -v powershell.exe >/dev/null 2>&1 && command -v netsh.exe >/dev/null 2>&1 || return 0
  linux_has_ip "$lan" && return 0
  uses_docker_desktop && return 0
  wsl_ip="$(linux_ip)"
  [ -n "$wsl_ip" ] || return 0
  portproxy_ok "$lan" "$wsl_ip" && return 0

  cmd="$(portproxy_command "$lan" "$wsl_ip")"
  echo "  WSL: Fürs Handy muss Windows die Ports $FORWARD_PORTS von $lan an WSL ($wsl_ip) weiterleiten."
  if [ -t 0 ]; then
    read -r -p "  Jetzt einrichten? Windows fragt nach Administratorrechten. [J/n] " answer || answer="n"
  else
    answer="n"
  fi
  case "$answer" in
    "" | [JjYy]*)
      if run_as_admin "$cmd"; then
        # Nach dem Neustart des IP-Hilfsdienstes kann das Lauschen einen Moment dauern
        for _ in 1 2 3 4 5; do
          if portproxy_ok "$lan" "$wsl_ip"; then
            echo "  WSL: Weiterleitung aktiv."
            echo ""
            return 0
          fi
          sleep 1
        done
      fi
      echo "  WSL: Weiterleitung nicht aktiv (abgebrochen oder fehlgeschlagen)." >&2
      ;;
  esac
  echo "  Ohne Weiterleitung startet der Stack nur für den Browser am PC (localhost)." >&2
  echo "  Weiterleitung von Hand in einer PowerShell als Administrator einrichten, dann neu starten:" >&2
  echo "" >&2
  echo "  $cmd" >&2
  echo "" >&2
  return 1
}

# Adressen für Gerät und Browser setzen (überschreibt .env und backend/.env)
use_host() {
  local host="$1" packager="$2"
  export REACT_NATIVE_PACKAGER_HOSTNAME="$packager"
  export BETTER_AUTH_URL="http://$host:6767"
  export S3_PUBLIC_ENDPOINT="http://$host:9000"
  export MEDIA_PUBLIC_URL="http://$host:9000/lifepoints-media"
  if [ "$host" = "localhost" ]; then
    export TRUSTED_ORIGINS="http://localhost:8081"
  else
    # Browser am PC über localhost und über die LAN-IP
    export TRUSTED_ORIGINS="http://localhost:8081,http://$host:8081"
  fi
}

IP="${LAN_IP:-$(detect_ip)}"

if [ -z "$IP" ]; then
  echo "LAN-IP nicht gefunden: Ist der Rechner im WLAN/LAN? Sonst mit LAN_IP=<ip> scripts/dev.sh vorgeben." >&2
  echo "Starte trotzdem, nur Browser am PC (localhost)." >&2
elif ! setup_wsl_forwarding "$IP"; then
  # Unter WSL lauscht ohne Weiterleitung nichts auf der LAN-IP: Links, Bilder und Uploads müssen über localhost laufen,
  # sonst wäre auch der Browser am PC nur halb nutzbar
  use_host localhost 127.0.0.1
  echo ""
  echo "  PC:     http://localhost:8081 (Handy nicht verfügbar)"
  echo ""
else
  use_host "$IP" "$IP"
  echo ""
  echo "  LAN-IP: $IP"
  echo "  Handy:  QR-Code scannen oder exp://$IP:8081 in Expo Go öffnen"
  echo "  PC:     http://localhost:8081"
  echo ""
fi

if [ "$#" -eq 0 ]; then
  set -- up --build
fi

exec docker compose -f docker-compose.dev.yml "$@"
