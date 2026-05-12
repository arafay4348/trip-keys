# Trip Keys — rename project folders (run when Cursor/IDE is CLOSED so files are not locked).
# From PowerShell:
#   cd C:\xampp\htdocs\car_rental_api
#   .\scripts\rename-to-tripkeys.ps1
#
# Result:
#   C:\xampp\htdocs\car_rental_api\car_rental_react  ->  ...\tripkeys_frontend
#   C:\xampp\htdocs\car_rental_api                  ->  C:\xampp\htdocs\tripkeys_backend

$ErrorActionPreference = 'Stop'
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$htdocs = Split-Path $repoRoot -Parent

$reactOld = Join-Path $repoRoot 'car_rental_react'
$reactNew = Join-Path $repoRoot 'tripkeys_frontend'
$apiOldName = 'car_rental_api'
$apiNewName = 'tripkeys_backend'

if (-not (Test-Path $repoRoot)) {
  Write-Error "Expected repo at: $repoRoot"
  exit 1
}

if (Test-Path $reactOld) {
  if (Test-Path $reactNew) {
    Write-Error "Already exists: $reactNew (remove or rename it first)"
    exit 1
  }
  Write-Host "Renaming React folder..."
  Rename-Item -LiteralPath $reactOld -NewName 'tripkeys_frontend'
  Write-Host "OK: tripkeys_frontend"
} elseif (Test-Path $reactNew) {
  Write-Host "Skip: tripkeys_frontend already present"
} else {
  Write-Warning "Neither car_rental_react nor tripkeys_frontend found under $repoRoot"
}

$apiOldPath = Join-Path $htdocs $apiOldName
$apiNewPath = Join-Path $htdocs $apiNewName

if (Test-Path $apiOldPath) {
  if (Test-Path $apiNewPath) {
    Write-Error "Already exists: $apiNewPath (remove or rename it first)"
    exit 1
  }
  Write-Host "Renaming API root folder..."
  Rename-Item -LiteralPath $apiOldPath -NewName $apiNewName
  Write-Host "OK: $apiNewPath"
} elseif (Test-Path $apiNewPath) {
  Write-Host "Skip: $apiNewName already present under $htdocs"
} else {
  Write-Warning "API folder not found at $apiOldPath (maybe already renamed?)"
}

Write-Host ""
Write-Host "Done. Open the workspace folder: $apiNewPath"
Write-Host "Frontend dev: cd tripkeys_frontend && npm run dev"
