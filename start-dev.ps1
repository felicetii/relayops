$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$python = Join-Path $root "backend\.venv\Scripts\python.exe"
if (-not (Test-Path $python)) { throw "Runtime not found. Run .\setup.ps1 first." }

$backend = Start-Process -FilePath $python -ArgumentList @("-m","uvicorn","app.main:app","--app-dir",(Join-Path $root "backend"),"--host","127.0.0.1","--port","8001") -WorkingDirectory $root -PassThru
Write-Host "RelayOps API starting (PID $($backend.Id)) at http://127.0.0.1:8001" -ForegroundColor Cyan
Start-Sleep -Seconds 2
Push-Location (Join-Path $root "frontend")
try { npm run dev -- --host 127.0.0.1 }
finally { Pop-Location; Stop-Process -Id $backend.Id -ErrorAction SilentlyContinue }
