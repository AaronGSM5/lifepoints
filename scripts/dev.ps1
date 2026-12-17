# ╔══════════════════════════════════════════════════════════════════╗
# ║  NUR FÜR DIE LOKALE ENTWICKLUNG – NICHT IN PRODUKTION VERWENDEN  ║
# ╚══════════════════════════════════════════════════════════════════╝
#
# Windows-Variante von scripts/dev.sh: startet den Dev-Stack mit der aktuellen LAN-IP des Rechners,
# damit Expo Go auf dem Handy (QR-Code) und der Browser am PC gleichzeitig funktionieren.
#
#   powershell -ExecutionPolicy Bypass -File scripts\dev.ps1            # = docker compose ... up --build
#   powershell -ExecutionPolicy Bypass -File scripts\dev.ps1 up -d      # eigene Argumente
#   $env:LAN_IP = "192.168.0.10"; scripts\dev.ps1                       # IP selbst vorgeben
#
# Gesetzte Werte überschreiben die aus .env und backend/.env.
$ErrorActionPreference = "Stop"
Set-Location (Join-Path $PSScriptRoot "..")

function Get-LanIp {
  # Adapter mit Standard-Gateway = der, über den das Handy den PC erreicht (nicht Docker/WSL/VPN-Adapter ohne Gateway)
  $config = Get-NetIPConfiguration |
    Where-Object { $_.IPv4DefaultGateway -ne $null -and $_.NetAdapter.Status -eq "Up" } |
    Select-Object -First 1
  if ($config) { return $config.IPv4Address[0].IPAddress }
  return $null
}

$ip = if ($env:LAN_IP) { $env:LAN_IP } else { Get-LanIp }

if (-not $ip) {
  Write-Warning "LAN-IP nicht gefunden: Ist der Rechner im WLAN/LAN? Sonst mit `$env:LAN_IP vorgeben. Starte trotzdem, nur Browser am PC (localhost)."
} else {
  $env:REACT_NATIVE_PACKAGER_HOSTNAME = $ip
  $env:BETTER_AUTH_URL = "http://${ip}:6767"
  $env:S3_PUBLIC_ENDPOINT = "http://${ip}:9000"
  $env:MEDIA_PUBLIC_URL = "http://${ip}:9000/lifepoints-media"
  # Browser am PC über localhost und über die LAN-IP
  $env:TRUSTED_ORIGINS = "http://localhost:8081,http://${ip}:8081"

  Write-Host ""
  Write-Host "  LAN-IP: $ip"
  Write-Host "  Handy:  QR-Code scannen oder exp://${ip}:8081 in Expo Go öffnen"
  Write-Host "  PC:     http://localhost:8081"
  Write-Host ""
}

$composeArgs = if ($args.Count -gt 0) { $args } else { @("up", "--build") }
docker compose -f docker-compose.dev.yml @composeArgs
exit $LASTEXITCODE
