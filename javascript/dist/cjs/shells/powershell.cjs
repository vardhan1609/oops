"use strict";
/** Windows PowerShell / pwsh adapter. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.PowershellShell = void 0;
const runtime_js_1 = require("../platform/runtime.cjs");
const generic_js_1 = require("./generic.cjs");
class PowershellShell extends generic_js_1.GenericShell {
    friendlyName = "PowerShell";
    appAlias(aliasName) {
        return (`function ${aliasName} {\n` +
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
            "}\n");
    }
    and_(...commands) {
        return commands.map((c) => `(${c})`).join(" -and ");
    }
    howToConfigure() {
        return {
            content: 'iex "$(oops --alias)"',
            path: "$profile",
            reload: ". $profile",
            canConfigureAutomatically: false,
        };
    }
    getVersion() {
        const rt = (0, runtime_js_1.getRuntime)();
        const winRes = rt.execSync("powershell.exe", ["$PSVersionTable.PSVersion"]);
        if (winRes.status === 0 && winRes.stdout.trim()) {
            const lines = winRes.stdout.trimEnd().split(/\r?\n/);
            return (lines.at(-1) ?? "").trim().split(/\s+/).join(".");
        }
        const pwshRes = rt.execSync("pwsh", ["--version"]);
        return pwshRes.stdout.trim().split(/\s+/).at(-1) ?? "";
    }
}
exports.PowershellShell = PowershellShell;
//# sourceMappingURL=powershell.js.map