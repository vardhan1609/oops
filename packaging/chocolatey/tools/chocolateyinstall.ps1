$ErrorActionPreference = 'Stop'

$toolsDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$pp = Get-PackageParameters
$aliasName = if ($pp.ContainsKey('AliasName') -and $pp['AliasName']) { $pp['AliasName'] } else { 'oops' }

# Prefer Python installed by Chocolatey python3 dependency or system PATH
$pythonExe = Get-Command python -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
if (-not $pythonExe) {
    $pythonExe = Get-Command py -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
}
if (-not $pythonExe) {
    throw "Python 3.10+ was not found on PATH. Ensure the 'python3' Chocolatey package is installed and refreshed."
}

$bundledWheels = Get-ChildItem -Path $toolsDir -Filter 'oops*.whl' -ErrorAction SilentlyContinue
if ($bundledWheels) {
    $wheelPath = $bundledWheels | Select-Object -First 1 -ExpandProperty FullName
    Write-Host "Installing oops-fix from bundled wheel: $wheelPath"
    & $pythonExe -m pip install --upgrade --no-warn-script-location $wheelPath
} else {
    Write-Host "Installing oops-fix 1.0.0 from PyPI..."
    & $pythonExe -m pip install --upgrade --no-warn-script-location "oops-fix==1.0.0"
}
if ($LASTEXITCODE -ne 0) {
    throw "pip install failed with exit code $LASTEXITCODE"
}

Write-Host ""
Write-Host "oops installed successfully (default alias: '$aliasName')."
Write-Host "Add the following to your PowerShell `$PROFILE (`$PROFILE = $PROFILE):"
Write-Host "  `$env:PYTHONIOENCODING = 'utf-8'"
Write-Host "  iex `"`$(oops --alias $aliasName)`""
