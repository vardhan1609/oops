"""Windows PowerShell / pwsh adapter."""

from __future__ import annotations

from subprocess import PIPE, Popen

from ..utils import DEVNULL
from .generic import Generic, ShellConfiguration


class Powershell(Generic):
    friendly_name = "PowerShell"

    def app_alias(self, alias_name: str) -> str:
        return (
            f"function {alias_name} {{\n"
            "    $history = (Get-History -Count 1).CommandLine;\n"
            "    if (-not [string]::IsNullOrWhiteSpace($history)) {\n"
            f"        $env:OOPS_ALIAS = '{alias_name}';\n"
            "        $oops_cmd = $(oops $args $history);\n"
            "        if (-not [string]::IsNullOrWhiteSpace($oops_cmd)) {\n"
            '            if ($oops_cmd.StartsWith("echo")) { $oops_cmd = $oops_cmd.Substring(5); }\n'
            '            else { iex "$oops_cmd"; }\n'
            "        }\n"
            "    }\n"
            "    [Console]::ResetColor()\n"
            "}\n"
        )

    def and_(self, *commands: str) -> str:
        return " -and ".join(f"({c})" for c in commands)

    def how_to_configure(self) -> ShellConfiguration:
        return ShellConfiguration(
            content='iex "$(oops --alias)"',
            path="$profile",
            reload=". $profile",
            can_configure_automatically=False,
        )

    def _get_version(self) -> str:
        try:
            proc = Popen(
                ["powershell.exe", "$PSVersionTable.PSVersion"],
                stdout=PIPE,
                stderr=DEVNULL,
            )
            assert proc.stdout is not None
            try:
                version = (
                    proc.stdout.read().decode("utf-8", errors="replace").rstrip().split("\n")
                )
                return ".".join(version[-1].split())
            finally:
                proc.stdout.close()
                proc.wait()
        except OSError:
            proc = Popen(["pwsh", "--version"], stdout=PIPE, stderr=DEVNULL)
            assert proc.stdout is not None
            try:
                return proc.stdout.read().decode("utf-8", errors="replace").split()[-1]
            finally:
                proc.stdout.close()
                proc.wait()
