$ErrorActionPreference = "Stop"
& (Join-Path $PSScriptRoot "scripts/start.ps1")
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
