$ErrorActionPreference = "Stop"
Set-Location -LiteralPath $PSScriptRoot

$networkFiles = Join-Path $PSScriptRoot "networkFiles"
if (Test-Path -LiteralPath $networkFiles) {
  throw "networkFiles already exists. Move it aside before generating a new local validator set."
}

docker run --rm --entrypoint /opt/besu/bin/besu -v "${PSScriptRoot}:/work" -w /work hyperledger/besu:26.12.1 `
  operator generate-blockchain-config `
  --config-file=qbftConfigFile.json `
  --to=networkFiles `
  --private-key-file-name=key
if ($LASTEXITCODE -ne 0) { throw "Besu failed to generate the QBFT files." }

$keyDirectories = Get-ChildItem -LiteralPath (Join-Path $networkFiles "keys") -Directory | Sort-Object Name
if ($keyDirectories.Count -ne 4) { throw "Expected exactly four generated validator keys." }

$bootnodeKey = (Get-Content -LiteralPath (Join-Path $keyDirectories[0].FullName "key.pub") -Raw).Trim().Replace("0x", "")
$environment = @("BOOTNODE_PUBLIC_KEY=$bootnodeKey")
for ($index = 0; $index -lt 4; $index++) {
  $environment += "VALIDATOR_$($index + 1)=$($keyDirectories[$index].Name)"
}
$environment | Set-Content -LiteralPath (Join-Path $PSScriptRoot ".env") -Encoding ascii
Write-Output "Generated four local QBFT validator keys. Keep networkFiles/keys and .env out of Git."
