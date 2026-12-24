/** Fish shell adapter. */
import { settings } from "../conf.js";
import { ARGUMENT_PLACEHOLDER } from "../constants.js";
import { exception } from "../logs.js";
import { getRuntime } from "../platform/runtime.js";
import { cache } from "../utils.js";
import { GenericShell } from "./generic.js";
const getFishFunctions = cache(["~/.config/fish/config.fish", "~/.config/fish/functions"], "fish.functions", (overridden) => {
    const out = getRuntime().execSync("fish", ["-ic", "functions"]).stdout.trim();
    const result = {};
    for (const fn of out ? out.split("\n") : []) {
        if (fn && !overridden.includes(fn)) {
            result[fn] = fn;
        }
    }
    return result;
});
const getFishAliases = cache(["~/.config/fish/config.fish"], "fish.aliases", (overridden) => {
    const out = getRuntime().execSync("fish", ["-ic", "alias"]).stdout.trim();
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
export class FishShell extends GenericShell {
    friendlyName = "Fish Shell";
    getOverriddenAliases() {
        const env = getRuntime().getEnv();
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
        const alterHistory = settings.data.alter_history
            ? "    builtin history delete --exact --case-sensitive -- $oops_failed_command\n    builtin history merge\n"
            : "";
        return (`function ${aliasName} -d "Correct your previous console command"\n` +
            "  set -l oops_failed_command $history[1]\n" +
            `  env OOPS_SHELL=fish OOPS_ALIAS=${aliasName} PYTHONIOENCODING=utf-8` +
            ` oops $oops_failed_command ${ARGUMENT_PLACEHOLDER} $argv | read -l oops_fixed_command\n` +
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
        const rt = getRuntime();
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
        const parts = getRuntime().execSync("fish", ["--version"]).stdout.trim().split(/\s+/);
        return parts.at(-1) ?? "";
    }
    putToHistory(commandScript) {
        try {
            const rt = getRuntime();
            const file = this.getHistoryFileName();
            if (rt.isFile(file)) {
                rt.appendFile(file, this.getHistoryLine(commandScript));
            }
        }
        catch (err) {
            exception("Can't update history", err);
        }
    }
}
//# sourceMappingURL=fish.js.map