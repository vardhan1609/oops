"use strict";
/** Bash shell adapter. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.BashShell = void 0;
const conf_js_1 = require("../conf.cjs");
const constants_js_1 = require("../constants.cjs");
const runtime_js_1 = require("../platform/runtime.cjs");
const utils_js_1 = require("../utils.cjs");
const generic_js_1 = require("./generic.cjs");
function uuidHex() {
    const fn = globalThis.crypto?.randomUUID?.bind(globalThis.crypto);
    return fn ? fn().replace(/-/g, "") : Math.random().toString(16).slice(2) + Date.now().toString(16);
}
class BashShell extends generic_js_1.GenericShell {
    friendlyName = "Bash";
    appAlias(aliasName) {
        const alterHistory = conf_js_1.settings.data.alter_history ? "history -s $OOPS_CMD;" : "";
        return `
            function ${aliasName} () {
                OOPS_PYTHONIOENCODING=$PYTHONIOENCODING;
                export OOPS_SHELL=bash;
                export OOPS_ALIAS=${aliasName};
                export OOPS_SHELL_ALIASES=$(alias);
                export OOPS_HISTORY=$(fc -ln -10);
                export PYTHONIOENCODING=utf-8;
                OOPS_CMD=$(
                    oops ${constants_js_1.ARGUMENT_PLACEHOLDER} "$@"
                ) && eval "$OOPS_CMD";
                unset OOPS_HISTORY;
                export PYTHONIOENCODING=$OOPS_PYTHONIOENCODING;
                ${alterHistory}
            }
        `;
    }
    instantModeAlias(aliasName) {
        const rt = (0, runtime_js_1.getRuntime)();
        const env = rt.getEnv();
        const instant = (env.OOPS_INSTANT_MODE ?? "").toLowerCase();
        if (instant === "true") {
            const mark = constants_js_1.USER_COMMAND_MARK + "\b".repeat(constants_js_1.USER_COMMAND_MARK.length);
            return `
                export PS1="${mark}$PS1";
                ${this.appAlias(aliasName)}
            `;
        }
        const logPath = rt.joinPath(rt.tmpdir(), `oops-script-log-${uuidHex()}`);
        return `
            export OOPS_INSTANT_MODE=True;
            export OOPS_OUTPUT_LOG=${logPath};
            oops --shell-logger ${logPath};
            rm -f ${logPath};
            exit
        `;
    }
    parseAlias(aliasLine) {
        const stripped = aliasLine.replace("alias ", "");
        const eqIdx = stripped.indexOf("=");
        const name = stripped.slice(0, eqIdx);
        let value = stripped.slice(eqIdx + 1);
        if (value.length >= 2 &&
            ((value[0] === '"' && value.at(-1) === '"') || (value[0] === "'" && value.at(-1) === "'"))) {
            value = value.slice(1, -1);
        }
        return [name, value];
    }
    getAliases = (0, utils_js_1.memoize)(() => {
        const env = (0, runtime_js_1.getRuntime)().getEnv();
        const raw = env.OOPS_SHELL_ALIASES ?? "";
        const out = {};
        for (const line of raw.split("\n")) {
            if (line && line.includes("=")) {
                const [k, v] = this.parseAlias(line);
                out[k] = v;
            }
        }
        return out;
    });
    getHistoryFileName() {
        const rt = (0, runtime_js_1.getRuntime)();
        return rt.getEnv().HISTFILE ?? rt.joinPath(rt.homedir(), ".bash_history");
    }
    getHistoryLine(commandScript) {
        return `${commandScript}\n`;
    }
    howToConfigure() {
        const rt = (0, runtime_js_1.getRuntime)();
        const bashrc = rt.joinPath(rt.homedir(), ".bashrc");
        const bashProfile = rt.joinPath(rt.homedir(), ".bash_profile");
        const config = rt.exists(bashrc)
            ? "~/.bashrc"
            : rt.exists(bashProfile)
                ? "~/.bash_profile"
                : "~/.bashrc";
        return this.createShellConfiguration('eval "$(oops --alias)"', config, `source ${config}`);
    }
    getVersion() {
        const res = (0, runtime_js_1.getRuntime)().execSync("bash", ["-c", "echo $BASH_VERSION"]);
        return res.stdout.trim();
    }
}
exports.BashShell = BashShell;
//# sourceMappingURL=bash.js.map