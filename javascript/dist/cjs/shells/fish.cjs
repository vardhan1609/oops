"use strict";
/** Fish shell adapter. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.FishShell = void 0;
const conf_js_1 = require("../conf.cjs");
const constants_js_1 = require("../constants.cjs");
const logs_js_1 = require("../logs.cjs");
const runtime_js_1 = require("../platform/runtime.cjs");
const utils_js_1 = require("../utils.cjs");
const generic_js_1 = require("./generic.cjs");
const getFishFunctions = (0, utils_js_1.cache)(["~/.config/fish/config.fish", "~/.config/fish/functions"], "fish.functions", (overridden) => {
    const out = (0, runtime_js_1.getRuntime)().execSync("fish", ["-ic", "functions"]).stdout.trim();
    const result = {};
    for (const fn of out ? out.split("\n") : []) {
        if (fn && !overridden.includes(fn)) {
            result[fn] = fn;
        }
    }
    return result;
});
const getFishAliases = (0, utils_js_1.cache)(["~/.config/fish/config.fish"], "fish.aliases", (overridden) => {
    const out = (0, runtime_js_1.getRuntime)().execSync("fish", ["-ic", "alias"]).stdout.trim();
    const result = {};
    if (!out)
        return result;
    for (const line of out.split("\n")) {
        const stripped = line.replace("alias ", "");
        let pair = null;
        for (const sep of [" ", "="]) {
            const idx = stripped.indexOf(sep);
            if (idx > 0) {
                pair = [stripped.slice(0, idx), stripped.slice(idx + 1)];
                break;
            }
        }
        if (pair && !overridden.includes(pair[0])) {
            result[pair[0]] = pair[1];
        }
    }
    return result;
});
class FishShell extends generic_js_1.GenericShell {
    friendlyName = "Fish Shell";
    getOverriddenAliases() {
        const env = (0, runtime_js_1.getRuntime)().getEnv();
        const raw = env.OOPS_OVERRIDDEN_ALIASES ?? "";
        const defaults = new Set(["cd", "grep", "ls", "man", "open"]);
        for (const item of raw.split(",")) {
            const clean = item.trim();
            if (clean)
                defaults.add(clean);
        }
        return Array.from(defaults).sort();
    }
    appAlias(aliasName) {
        const alterHistory = conf_js_1.settings.data.alter_history
            ? "    builtin history delete --exact --case-sensitive -- $oops_failed_command\n    builtin history merge\n"
            : "";
        return (`function ${aliasName} -d "Correct your previous console command"\n` +
            "  set -l oops_failed_command $history[1]\n" +
            `  env OOPS_SHELL=fish OOPS_ALIAS=${aliasName} PYTHONIOENCODING=utf-8` +
            ` oops $oops_failed_command ${constants_js_1.ARGUMENT_PLACEHOLDER} $argv | read -l oops_fixed_command\n` +
            '  if [ "$oops_fixed_command" != "" ]\n' +
            "    eval $oops_fixed_command\n" +
            alterHistory +
            "  end\n" +
            "end");
    }
    getAliases() {
        const overridden = this.getOverriddenAliases();
        return { ...getFishFunctions(overridden), ...getFishAliases(overridden) };
    }
    expandAliases(commandScript) {
        const aliases = this.getAliases();
        const binary = commandScript.split(" ")[0] ?? "";
        if (binary && binary in aliases && aliases[binary] !== binary) {
            return commandScript.replace(binary, aliases[binary]);
        }
        if (binary && binary in aliases) {
            return `fish -ic "${commandScript.replace(/"/g, '\\"')}"`;
        }
        return commandScript;
    }
    getHistoryFileName() {
        const rt = (0, runtime_js_1.getRuntime)();
        return rt.joinPath(rt.homedir(), ".config", "fish", "fish_history");
    }
    getHistoryLine(commandScript) {
        return `- cmd: ${commandScript}\n   when: ${Math.floor(Date.now() / 1000)}\n`;
    }
    scriptFromHistory(line) {
        const idx = line.indexOf("- cmd: ");
        return idx >= 0 ? line.slice(idx + 7) : "";
    }
    and_(...commands) {
        return commands.join("; and ");
    }
    or_(...commands) {
        return commands.join("; or ");
    }
    howToConfigure() {
        return this.createShellConfiguration("oops --alias | source", "~/.config/fish/config.fish", "fish");
    }
    getVersion() {
        const parts = (0, runtime_js_1.getRuntime)().execSync("fish", ["--version"]).stdout.trim().split(/\s+/);
        return parts.at(-1) ?? "";
    }
    putToHistory(commandScript) {
        try {
            const rt = (0, runtime_js_1.getRuntime)();
            const file = this.getHistoryFileName();
            if (rt.isFile(file)) {
                rt.appendFile(file, this.getHistoryLine(commandScript));
            }
        }
        catch (err) {
            (0, logs_js_1.exception)("Can't update history", err);
        }
    }
}
exports.FishShell = FishShell;
//# sourceMappingURL=fish.js.map