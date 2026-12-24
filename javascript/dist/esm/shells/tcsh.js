/** Tcsh / Csh shell adapter. */
import { getRuntime } from "../platform/runtime.js";
import { memoize } from "../utils.js";
import { GenericShell } from "./generic.js";
export class TcshShell extends GenericShell {
    friendlyName = "Tcsh";
    appAlias(aliasName) {
        return (`alias ${aliasName} 'setenv OOPS_SHELL tcsh && setenv OOPS_ALIAS ${aliasName} && ` +
            "set oops_cmd=`history -h 2 | head -n 1` && eval `oops ${oops_cmd}`'");
    }
    parseAlias(aliasLine) {
        const idx = aliasLine.indexOf("\t");
        return [aliasLine.slice(0, idx), aliasLine.slice(idx + 1)];
    }
    getAliases = memoize(() => {
        const out = getRuntime().execSync("tcsh", ["-ic", "alias"]).stdout;
        const aliases = {};
        for (const line of out.split("\n")) {
            if (line && line.includes("\t")) {
                const [k, v] = this.parseAlias(line);
                aliases[k] = v;
            }
        }
        return aliases;
    });
    getHistoryFileName() {
        const rt = getRuntime();
        return rt.getEnv().HISTFILE ?? rt.joinPath(rt.homedir(), ".history");
    }
    getHistoryLine(commandScript) {
        return `#+${Math.floor(Date.now() / 1000)}\n${commandScript}\n`;
    }
    howToConfigure() {
        return this.createShellConfiguration("eval `oops --alias`", "~/.tcshrc", "tcsh");
    }
    getVersion() {
        const parts = getRuntime().execSync("tcsh", ["--version"]).stdout.trim().split(/\s+/);
        return parts[1] ?? "";
    }
}
//# sourceMappingURL=tcsh.js.map