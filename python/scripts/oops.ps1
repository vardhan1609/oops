param(
    [string]$AliasName = $(if ($env:OOPS_ALIAS) { $env:OOPS_ALIAS } else { "oops" })
)

if ((Get-Command $AliasName -ErrorAction Ignore).CommandType -eq "Function") {
    & $AliasName @args
    [Console]::ResetColor()
    exit
}

Write-Output "First time use of oops detected (alias: $AliasName)."

if ((Get-Content $PROFILE -Raw -ErrorAction Ignore) -like "*oops*") {
} else {
    Write-Output "  - Adding oops initialization to user `$PROFILE"
    $script = "`n`$env:PYTHONIOENCODING='utf-8'`niex `"`$(oops --alias $AliasName)`""
    Write-Output $script | Add-Content $PROFILE
}

Write-Output "  - Adding $AliasName() function to current session..."
$env:PYTHONIOENCODING = 'utf-8'
iex "$($(oops --alias $AliasName).Replace("function $AliasName", "function global:$AliasName"))"

Write-Output "  - Invoking $AliasName()`n"
& $AliasName @args
[Console]::ResetColor()
