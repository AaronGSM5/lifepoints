#!/usr/bin/env bash
# NUR FÜR DIE LOKALE ENTWICKLUNG (docker-compose.dev.yml, Profil "android").
#
# 1. Baut den Android-Dev-Build (Debug-APK ohne JS-Bundle) aus ./frontend, aber nur,
#    wenn sich native Abhängigkeiten geändert haben (package-lock.json, app.json, App-Icons).
# 2. Wartet auf den Emulator-Container, installiert die App und legt Fotos in die Galerie.
# 3. Leitet Metro (8081), API (6767) und Speicher (9000) per "adb reverse" in den Emulator,
#    damit die App dort wie im Browser "localhost" verwenden kann.
# 4. Startet die App und hält die Verbindung zum Emulator aufrecht.
set -euo pipefail

PACKAGE=com.lifepoints.app
SERIAL="${ANDROID_EMULATOR_HOST:-android-emulator}:5555"
METRO_HOST=${METRO_HOST:-app}
API_HOST=${API_HOST:-api}
STORAGE_HOST=${STORAGE_HOST:-storage}
SRC=/app
WORK=/build/project
APK=/build/app-debug.apk
DEVICE_GALLERY=/sdcard/Pictures/Lifepoints
# Erhöhen, wenn sich der Build-Ablauf ändert, damit der Dev-Build neu gebaut wird
BUILD_REV=1

log() { echo "[android-dev] $*"; }
adb_s() { adb -s "$SERIAL" "$@"; }

native_hash() {
  {
    echo "$BUILD_REV"
    cat "$SRC/package-lock.json" "$SRC/app.json"
    find "$SRC/public/assets/appIcons" -type f -exec sha256sum {} + 2>/dev/null | sort
  } | sha256sum | cut -d' ' -f1
}

build_apk() {
  local hash
  hash=$(native_hash)
  if [[ -f $APK && -f /build/apk.hash && "$(cat /build/apk.hash)" == "$hash" ]]; then
    log "Dev-Build ist aktuell."
    return
  fi

  log "Baue den Android-Dev-Build. Beim ersten Mal dauert das 10 bis 20 Minuten ..."
  mkdir -p "$WORK"
  rsync -a --delete \
    --exclude node_modules --exclude android --exclude ios --exclude .expo \
    --exclude coverage --exclude '.env*' \
    "$SRC/" "$WORK/"
  cd "$WORK"

  local lock_hash
  lock_hash=$(sha256sum package-lock.json | cut -d' ' -f1)
  if [[ ! -f node_modules/.lock-hash || "$(cat node_modules/.lock-hash)" != "$lock_hash" ]]; then
    log "Installiere node_modules (npm ci) ..."
    npm ci --no-audit --no-fund
    echo "$lock_hash" > node_modules/.lock-hash
  fi

  npx expo prebuild --platform android --clean --no-install
  # Nur x86_64: Das ist die Architektur des Emulators, und der Build geht deutlich schneller
  (cd android && ./gradlew assembleDebug -PreactNativeArchitectures=x86_64 --no-daemon)

  cp android/app/build/outputs/apk/debug/app-debug.apk "$APK"
  echo "$hash" > /build/apk.hash
  cd /build
  log "Dev-Build fertig."
}

wait_for_device() {
  log "Warte auf den Emulator ($SERIAL). Bildschirm: http://localhost:6080"
  local tries=0
  until adb connect "$SERIAL" >/dev/null 2>&1 \
    && [[ "$(adb_s shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" == 1 ]]; do
    tries=$((tries + 1))
    if (( tries % 12 == 0 )); then log "Emulator startet noch ..."; fi
    sleep 5
  done
  log "Emulator ist bereit."
}

setup_reverse() {
  local port
  for port in 8081 6767 9000; do
    adb_s reverse "tcp:$port" "tcp:$port" >/dev/null
  done
}

install_app() {
  local hash installed
  hash=$(cat /build/apk.hash)
  installed=$(adb_s shell cat /data/local/tmp/lifepoints-apk.hash 2>/dev/null | tr -d '\r' || true)
  if [[ "$installed" == "$hash" && -n "$(adb_s shell pm path "$PACKAGE" 2>/dev/null)" ]]; then
    log "App ist bereits installiert."
    return
  fi

  log "Installiere die App ..."
  if ! adb_s install -r -t "$APK"; then
    # z. B. andere Signatur: neu installieren (App-Daten gehen dabei verloren)
    adb_s uninstall "$PACKAGE" >/dev/null 2>&1 || true
    adb_s install -t "$APK"
  fi
  adb_s shell "echo $hash > /data/local/tmp/lifepoints-apk.hash"
}

# React Native verbindet sich im Emulator sonst mit 10.0.2.2:8081, also mit dem
# Emulator-Container selbst. "localhost:8081" führt über adb reverse zu Metro.
set_dev_server() {
  local prefs="shared_prefs/${PACKAGE}_preferences.xml"
  if adb_s shell "run-as $PACKAGE cat $prefs" 2>/dev/null | grep -q debug_http_host; then
    return
  fi
  cat > /tmp/rn-prefs.xml <<'XML'
<?xml version='1.0' encoding='utf-8' standalone='yes' ?>
<map>
    <string name="debug_http_host">localhost:8081</string>
</map>
XML
  adb_s push /tmp/rn-prefs.xml /data/local/tmp/rn-prefs.xml >/dev/null
  adb_s shell am force-stop "$PACKAGE"
  adb_s shell "run-as $PACKAGE sh -c 'mkdir -p shared_prefs && cp /data/local/tmp/rn-prefs.xml $prefs'"
  log "Metro-Adresse in der App gesetzt (localhost:8081)."
}

make_sample_photos() {
  local dir=$1 i colors
  colors=("#55e0ac" "#ff4f9a" "#f5c451" "#4f8bff" "#9b6bff" "#ff8a4f")
  mkdir -p "$dir"
  for i in $(seq 1 18); do
    local c1=${colors[$((i % ${#colors[@]}))]}
    local c2=${colors[$(((i + 2) % ${#colors[@]}))]}
    convert -size 1080x1350 "gradient:${c1}-${c2}" \
      -gravity center -font /usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf \
      -pointsize 220 -fill white -annotate +0+0 "$i" \
      "$dir/sample-$(printf '%02d' "$i").jpg"
  done
}

sync_gallery() {
  local src=/gallery
  if [[ -z "$(find "$src" -maxdepth 1 -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' -o -iname '*.heic' \) 2>/dev/null)" ]]; then
    src=/build/sample-photos
    if [[ ! -d $src ]]; then make_sample_photos "$src"; fi
  fi

  adb_s shell mkdir -p "$DEVICE_GALLERY"
  local file name
  while IFS= read -r -d '' file; do
    name=$(basename "$file")
    adb_s push --sync "$file" "$DEVICE_GALLERY/$name" >/dev/null
    # Galerie-Index aktualisieren (Android 11+ erkennt neue Dateien meist auch von selbst)
    adb_s shell am broadcast -a android.intent.action.MEDIA_SCANNER_SCAN_FILE \
      -d "file://$DEVICE_GALLERY/$name" >/dev/null 2>&1 || true
  done < <(find "$src" -maxdepth 1 -type f \( -iname '*.jpg' -o -iname '*.jpeg' -o -iname '*.png' -o -iname '*.webp' -o -iname '*.heic' \) -print0)
  log "Galerie: Fotos aus $src liegen unter Pictures/Lifepoints."
}

wait_for_metro() {
  until curl -fs "http://$METRO_HOST:8081/status" >/dev/null 2>&1; do
    log "Warte auf Metro ($METRO_HOST:8081) ..."
    sleep 5
  done
}

launch_app() {
  adb_s shell am start -n "$PACKAGE/.MainActivity" >/dev/null
  log "App gestartet. Bildschirm: http://localhost:6080"
}

setup_device() {
  wait_for_device
  setup_reverse
  install_app
  set_dev_server
  sync_gallery
  wait_for_metro
  launch_app
}

# Weiterleitungen für adb reverse: localhost im Emulator -> dieser Container -> Docker-Dienst
socat TCP-LISTEN:8081,bind=127.0.0.1,fork,reuseaddr "TCP:$METRO_HOST:8081" &
socat TCP-LISTEN:6767,bind=127.0.0.1,fork,reuseaddr "TCP:$API_HOST:6767" &
socat TCP-LISTEN:9000,bind=127.0.0.1,fork,reuseaddr "TCP:$STORAGE_HOST:9000" &

adb start-server >/dev/null
build_apk
setup_device

# Verbindung halten: nach einem Neustart des Emulators neu verbinden und einrichten
while sleep 15; do
  if [[ "$(adb_s get-state 2>/dev/null)" != device ]]; then
    log "Verbindung zum Emulator verloren, verbinde neu ..."
    setup_device || log "Einrichten fehlgeschlagen, neuer Versuch in 15 s."
  elif ! adb_s reverse --list 2>/dev/null | grep -q 'tcp:8081'; then
    setup_reverse || true
  fi
done
