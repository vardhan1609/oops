$ErrorActionPreference = 'Continue'

$pythonExe = Get-Command python -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
if (-not $pythonExe) {
    $pythonExe = Get-Command py -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
}

if ($pythonExe) {
    Write-Host "Uninstalling oops-fix Python package..."
    & $pythonExe -m pip uninstall -y oops-fix
}

Write-Host "If you added `oops --alias` initialization to your `$PROFILE, remember to remove that line."
