"use strict";
/** Tcsh / Csh shell adapter. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.TcshShell = void 0;
const runtime_js_1 = require("../platform/runtime.cjs");
const utils_js_1 = require("../utils.cjs");
const generic_js_1 = require("./generic.cjs");
class TcshShell extends generic_js_1.GenericShell {
    friendlyName = "Tcsh";
    appAlias(aliasName) {
        return (`alias ${aliasName} 'setenv OOPS_SHELL tcsh && setenv OOPS_ALIAS ${aliasName} && ` +
            "set oops_cmd=`history -h 2 | head -n 1` && eval `oops ${oops_cmd}`'");
    }
    parseAlias(aliasLine) {
        const idx = aliasLine.indexOf("\t");
        return [aliasLine.slice(0, idx), aliasLine.slice(idx + 1)];
    }
    getAliases = (0, utils_js_1.memoize)(() => {
        const out = (0, runtime_js_1.getRuntime)().execSync("tcsh", ["-ic", "alias"]).stdout;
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
        const rt = (0, runtime_js_1.getRuntime)();
        return rt.getEnv().HISTFILE ?? rt.joinPath(rt.homedir(), ".history");
    }
    getHistoryLine(commandScript) {
        return `#+${Math.floor(Date.now() / 1000)}\n${commandScript}\n`;
    }
    howToConfigure() {
        return this.createShellConfiguration("eval `oops --alias`", "~/.tcshrc", "tcsh");
    }
    getVersion() {
        const parts = (0, runtime_js_1.getRuntime)().execSync("tcsh", ["--version"]).stdout.trim().split(/\s+/);
        return parts[1] ?? "";
    }
}
exports.TcshShell = TcshShell;
//# sourceMappingURL=tcsh.js.map