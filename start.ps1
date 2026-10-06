# One-command start for Windows PowerShell (Docker Desktop required).
Set-Location $PSScriptRoot
if (-not (Test-Path .env)) { Copy-Item .env.example .env; Write-Host "Created .env - edit secrets before going live." }
docker compose up --build -d
Write-Host "Waiting for the API..."
for ($i = 0; $i -lt 60; $i++) {
  try { Invoke-RestMethod http://localhost:8080/api/health | Out-Null; break } catch { Start-Sleep 3 }
}
Write-Host "`n  Customer store : http://localhost:3000"
Write-Host "  Owner portal   : http://localhost:3001  (login: ADMIN_EMAIL / ADMIN_PASSWORD from .env)"
Write-Host "  API health     : http://localhost:8080/api/health"
