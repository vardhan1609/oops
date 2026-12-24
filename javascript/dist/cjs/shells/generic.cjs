"use strict";
/** Base shell abstraction with POSIX command splitting and quoting. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.GenericShell = void 0;
exports.shlexSplit = shlexSplit;
exports.shlexQuote = shlexQuote;
const conf_js_1 = require("../conf.cjs");
const logs_js_1 = require("../logs.cjs");
const runtime_js_1 = require("../platform/runtime.cjs");
const utils_js_1 = require("../utils.cjs");
/** Faithful shell-like splitter matching Python shlex basic/POSIX rules. */
function shlexSplit(input) {
    const tokens = [];
    let current = "";
    let inSingle = false;
    let inDouble = false;
    let hasToken = false;
    for (let i = 0; i < input.length; i++) {
        const ch = input[i];
        if (inSingle) {
            if (ch === "'") {
                inSingle = false;
            }
            else {
                current += ch;
            }
            hasToken = true;
        }
        else if (inDouble) {
            if (ch === "\\") {
                const next = input[i + 1];
                if (next !== undefined && ['"', "\\", "$", "`", "\n"].includes(next)) {
                    current += next;
                    i++;
                }
                else {
                    current += ch;
                }
            }
            else if (ch === '"') {
                inDouble = false;
            }
            else {
                current += ch;
            }
            hasToken = true;
        }
        else if (ch === "'") {
            inSingle = true;
            hasToken = true;
        }
        else if (ch === '"') {
            inDouble = true;
            hasToken = true;
        }
        else if (ch === "\\") {
            const next = input[i + 1];
            if (next !== undefined) {
                current += next;
                i++;
                hasToken = true;
            }
        }
        else if (/\s/.test(ch)) {
            if (hasToken) {
                tokens.push(current);
                current = "";
                hasToken = false;
            }
        }
        else {
            current += ch;
            hasToken = true;
        }
    }
    if (inSingle || inDouble) {
        throw new Error("No closing quotation");
    }
    if (hasToken) {
        tokens.push(current);
    }
    return tokens;
}
/** Faithful port of Python `shlex.quote`. */
function shlexQuote(s) {
    if (!s)
        return "''";
    if (/^[a-zA-Z0-9_@%+=:,./-]+$/.test(s))
        return s;
    return `'${s.replace(/'/g, "'\"'\"'")}'`;
}
class GenericShell {
    friendlyName = "Generic Shell";
    getAliases() {
        return {};
    }
    expandAliases(commandScript) {
        const aliases = this.getAliases();
        const binary = commandScript.split(" ")[0] ?? "";
        if (binary && binary in aliases) {
            return commandScript.replace(binary, aliases[binary]);
        }
        return commandScript;
    }
    fromShell(commandScript) {
        return this.expandAliases(commandScript);
    }
    toShell(commandScript) {
        return commandScript;
    }
    appAlias(aliasName) {
        return `alias ${aliasName}='eval "$(OOPS_ALIAS=${aliasName} PYTHONIOENCODING=utf-8 oops "$(fc -ln -1)")"'`;
    }
    instantModeAlias(aliasName) {
        (0, logs_js_1.warn)("Instant mode not supported by your shell");
        return this.appAlias(aliasName);
    }
    getHistoryFileName() {
        return "";
    }
    getHistoryLine(_commandScript) {
        return "";
    }
    scriptFromHistory(line) {
        return line;
    }
    getHistory = (0, utils_js_1.memoize)(() => {
        const rt = (0, runtime_js_1.getRuntime)();
        if (rt.isBrowser)
            return [];
        const file = this.getHistoryFileName();
        if (!file || !rt.isFile(file))
            return [];
        let lines = rt.readFile(file).split(/\r?\n/);
        if (conf_js_1.settings.data.history_limit && conf_js_1.settings.data.history_limit > 0) {
            lines = lines.slice(-conf_js_1.settings.data.history_limit);
        }
        const out = [];
        for (const line of lines) {
            const prepared = this.scriptFromHistory(line).trim();
            if (prepared)
                out.push(prepared);
        }
        return out;
    });
    and_(...commands) {
        return commands.join(" && ");
    }
    or_(...commands) {
        return commands.join(" || ");
    }
    howToConfigure() {
        return null;
    }
    splitCommand(command) {
        try {
            return shlexSplit(command.replace(/\\ /g, "??")).map((s) => s.replace(/\?\?/g, "\\ "));
        }
        catch {
            return command.split(" ");
        }
    }
    quote(s) {
        return shlexQuote(s);
    }
    putToHistory(_command) {
        // Most shells manage history via the wrapper alias
    }
    getBuiltinCommands() {
        return [
            "alias", "bg", "bind", "break", "builtin", "case", "cd",
            "command", "compgen", "complete", "continue", "declare",
            "dirs", "disown", "echo", "enable", "eval", "exec", "exit",
            "export", "fc", "fg", "getopts", "hash", "help", "history",
            "if", "jobs", "kill", "let", "local", "logout", "popd",
            "printf", "pushd", "pwd", "read", "readonly", "return", "set",
            "shift", "shopt", "source", "suspend", "test", "times", "trap",
            "type", "typeset", "ulimit", "umask", "unalias", "unset",
            "until", "wait", "while",
        ];
    }
    getVersion() {
        return "";
    }
    info() {
        let version = "";
        try {
            version = this.getVersion();
        }
        catch (err) {
            (0, logs_js_1.warn)(`Could not determine shell version: ${String(err)}`);
        }
        return `${this.friendlyName} ${version}`.trimEnd();
    }
    createShellConfiguration(content, configPath, reload) {
        const rt = (0, runtime_js_1.getRuntime)();
        const expanded = configPath.startsWith("~/")
            ? rt.joinPath(rt.homedir(), configPath.slice(2))
            : configPath;
        return {
            content,
            path: configPath,
            reload,
            canConfigureAutomatically: !rt.isBrowser && rt.exists(expanded),
        };
    }
}
exports.GenericShell = GenericShell;
//# sourceMappingURL=generic.js.map