$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$runtime = Join-Path $root ".tools\python312"
$python = Join-Path $runtime "python.exe"
$installer = Join-Path $root ".tools\python-installer.exe"

New-Item -ItemType Directory -Force -Path (Split-Path $runtime -Parent) | Out-Null
if (-not (Test-Path $python)) {
    Write-Host "Downloading official Python 3.12.10 runtime..." -ForegroundColor Cyan
    Invoke-WebRequest "https://www.python.org/ftp/python/3.12.10/python-3.12.10-amd64.exe" -OutFile $installer
    Write-Host "Installing Python locally inside this project..." -ForegroundColor Cyan
    $installerArgs = @("/quiet", "InstallAllUsers=0", "TargetDir=$runtime", "Include_pip=1", "Include_launcher=0", "Include_test=0", "PrependPath=0", "Shortcuts=0")
    $process = Start-Process -FilePath $installer -ArgumentList $installerArgs -Wait -PassThru
    if ($process.ExitCode -ne 0) { throw "Python installer failed with exit code $($process.ExitCode)" }
}

$venv = Join-Path $root "backend\.venv"
if (-not (Test-Path (Join-Path $venv "Scripts\python.exe"))) {
    & $python -m venv $venv
}
& (Join-Path $venv "Scripts\python.exe") -m pip install --upgrade pip
& (Join-Path $venv "Scripts\python.exe") -m pip install -r (Join-Path $root "backend\requirements-dev.txt")
Push-Location (Join-Path $root "frontend")
npm install
Pop-Location
Write-Host "Setup complete. Run .\start-dev.ps1" -ForegroundColor Green
