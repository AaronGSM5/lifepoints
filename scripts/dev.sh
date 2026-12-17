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
# Linux, macOS und WSL (fragt dort die Windows-LAN-IP ab). Unter Windows ohne WSL: scripts/dev.ps1.
# Gesetzte Werte überschreiben die aus .env und backend/.env.
set -euo pipefail

cd "$(dirname "$0")/.."

is_wsl() {
  [ -n "${WSL_DISTRO_NAME:-}" ] || grep -qi microsoft /proc/version 2>/dev/null
}

# Unter WSL hat Linux eine interne VM-Adresse (z. B. 172.x), das Handy erreicht nur die Windows-LAN-IP.
# Docker Desktop veröffentlicht die Ports unter Windows, also die IP von Windows abfragen.
detect_windows_ip() {
  command -v powershell.exe >/dev/null 2>&1 || return 0
  powershell.exe -NoProfile -NonInteractive -Command \
    '$c = Get-NetIPConfiguration | Where-Object { $_.IPv4DefaultGateway -ne $null -and $_.NetAdapter.Status -eq "Up" } | Select-Object -First 1; if ($c) { $c.IPv4Address[0].IPAddress }' \
    2>/dev/null | tr -d '\r' | head -n 1 || true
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
      if command -v ip >/dev/null 2>&1; then
        ip="$(ip -4 route get 1.1.1.1 2>/dev/null | awk '{for (i = 1; i < NF; i++) if ($i == "src") { print $(i + 1); exit }}')"
      fi
      if [ -z "$ip" ] && command -v hostname >/dev/null 2>&1; then
        ip="$(hostname -I 2>/dev/null | awk '{print $1}' || true)"
      fi
      ;;
  esac
  printf '%s' "$ip"
}

IP="${LAN_IP:-$(detect_ip)}"

if [ -z "$IP" ]; then
  echo "LAN-IP nicht gefunden: Ist der Rechner im WLAN/LAN? Sonst mit LAN_IP=<ip> scripts/dev.sh vorgeben." >&2
  echo "Starte trotzdem, nur Browser am PC (localhost)." >&2
else
  export REACT_NATIVE_PACKAGER_HOSTNAME="$IP"
  export BETTER_AUTH_URL="http://$IP:6767"
  export S3_PUBLIC_ENDPOINT="http://$IP:9000"
  export MEDIA_PUBLIC_URL="http://$IP:9000/lifepoints-media"
  # Browser am PC über localhost und über die LAN-IP
  export TRUSTED_ORIGINS="http://localhost:8081,http://$IP:8081"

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
