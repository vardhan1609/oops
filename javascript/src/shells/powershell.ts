/** Windows PowerShell / pwsh adapter. */

import { getRuntime } from "../platform/runtime.js";
import { GenericShell, type ShellConfiguration } from "./generic.js";

export class PowershellShell extends GenericShell {
  override readonly friendlyName = "PowerShell";

  override appAlias(aliasName: string): string {
    return (
      `function ${aliasName} {\n` +
      "    $history = (Get-History -Count 1).CommandLine;\n" +
      "    if (-not [string]::IsNullOrWhiteSpace($history)) {\n" +
      `        $env:OOPS_ALIAS = '${aliasName}';\n` +
      "        $oops_cmd = $(oops $args $history);\n" +
      "        if (-not [string]::IsNullOrWhiteSpace($oops_cmd)) {\n" +
      '            if ($oops_cmd.StartsWith("echo")) { $oops_cmd = $oops_cmd.Substring(5); }\n' +
      '            else { iex "$oops_cmd"; }\n' +
      "        }\n" +
      "    }\n" +
      "    [Console]::ResetColor()\n" +
      "}\n"
    );
  }

  override and_(...commands: string[]): string {
    return commands.map((c) => `(${c})`).join(" -and ");
  }

  override howToConfigure(): ShellConfiguration {
    return {
      content: 'iex "$(oops --alias)"',
      path: "$profile",
      reload: ". $profile",
      canConfigureAutomatically: false,
    };
  }

  protected override getVersion(): string {
    const rt = getRuntime();
    const winRes = rt.execSync("powershell.exe", ["$PSVersionTable.PSVersion"]);
    if (winRes.status === 0 && winRes.stdout.trim()) {
      const lines = winRes.stdout.trimEnd().split(/\r?\n/);
      return (lines.at(-1) ?? "").trim().split(/\s+/).join(".");
    }
    const pwshRes = rt.execSync("pwsh", ["--version"]);
    return pwshRes.stdout.trim().split(/\s+/).at(-1) ?? "";
  }
}
