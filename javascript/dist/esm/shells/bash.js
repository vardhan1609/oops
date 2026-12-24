/** Bash shell adapter. */
import { settings } from "../conf.js";
import { ARGUMENT_PLACEHOLDER, USER_COMMAND_MARK } from "../constants.js";
import { getRuntime } from "../platform/runtime.js";
import { memoize } from "../utils.js";
import { GenericShell } from "./generic.js";
function uuidHex() {
    const fn = globalThis.crypto?.randomUUID?.bind(globalThis.crypto);
    return fn ? fn().replace(/-/g, "") : Math.random().toString(16).slice(2) + Date.now().toString(16);
}
export class BashShell extends GenericShell {
    friendlyName = "Bash";
    appAlias(aliasName) {
        const alterHistory = settings.data.alter_history ? "history -s $OOPS_CMD;" : "";
        return `
            function ${aliasName} () {
                OOPS_PYTHONIOENCODING=$PYTHONIOENCODING;
                export OOPS_SHELL=bash;
                export OOPS_ALIAS=${aliasName};
                export OOPS_SHELL_ALIASES=$(alias);
                export OOPS_HISTORY=$(fc -ln -10);
                export PYTHONIOENCODING=utf-8;
                OOPS_CMD=$(
                    oops ${ARGUMENT_PLACEHOLDER} "$@"
                ) && eval "$OOPS_CMD";
                unset OOPS_HISTORY;
                export PYTHONIOENCODING=$OOPS_PYTHONIOENCODING;
                ${alterHistory}
            }
        `;
    }
    instantModeAlias(aliasName) {
        const rt = getRuntime();
        const env = rt.getEnv();
        const instant = (env.OOPS_INSTANT_MODE ?? "").toLowerCase();
        if (instant === "true") {
            const mark = USER_COMMAND_MARK + "\b".repeat(USER_COMMAND_MARK.length);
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
    getAliases = memoize(() => {
        const env = getRuntime().getEnv();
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
        const rt = getRuntime();
        return rt.getEnv().HISTFILE ?? rt.joinPath(rt.homedir(), ".bash_history");
    }
    getHistoryLine(commandScript) {
        return `${commandScript}\n`;
    }
    howToConfigure() {
        const rt = getRuntime();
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
        const res = getRuntime().execSync("bash", ["-c", "echo $BASH_VERSION"]);
        return res.stdout.trim();
    }
}
//# sourceMappingURL=bash.js.map