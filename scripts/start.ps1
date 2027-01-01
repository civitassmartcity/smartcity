$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot

$besuDirectory = Join-Path $projectRoot "blockchain/besu"
$networkFiles = Join-Path $besuDirectory "networkFiles"
$validatorEnvironment = Join-Path $besuDirectory ".env"
$generator = Join-Path $besuDirectory "generate.ps1"

if (-not (Test-Path -LiteralPath $validatorEnvironment)) {
  if (Test-Path -LiteralPath $networkFiles) {
    throw "Besu files exist but blockchain/besu/.env is missing. Move the incomplete local networkFiles folder aside, then run this script again."
  }
  & $generator
  if ($LASTEXITCODE -ne 0) { throw "Could not generate local QBFT validators." }
}

$networkSettings = Get-Content -LiteralPath $validatorEnvironment
foreach ($line in $networkSettings) {
  if ($line -match '^([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
    Set-Item -Path "Env:$($Matches[1])" -Value $Matches[2]
  }
}
foreach ($name in @("VALIDATOR_1", "VALIDATOR_2", "VALIDATOR_3", "VALIDATOR_4", "BOOTNODE_PUBLIC_KEY")) {
  if (-not (Get-Item -Path "Env:$name" -ErrorAction SilentlyContinue)) {
    throw "Missing $name in blockchain/besu/.env. Run blockchain/besu/generate.ps1 again after moving aside the incomplete networkFiles directory."
  }
}

$networkName = "smart-city-adaptive-blockchain_besu_network"
docker network inspect $networkName *> $null
if ($LASTEXITCODE -ne 0) {
  docker network create --driver bridge --subnet 172.30.0.0/24 $networkName
  if ($LASTEXITCODE -ne 0) { throw "Could not create the Besu network." }
}

docker compose up --build -d
if ($LASTEXITCODE -ne 0) { throw "Could not start Civitas." }

Write-Host "Civitas: http://localhost:5173"
Write-Host "API:     http://localhost:8000/docs"
Write-Host "Besu:    http://127.0.0.1:8546 (chain ID 1337)"
