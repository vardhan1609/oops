"use strict";
/** Output readers (rerun sync/async, instant log reader, Unix socket shell logger). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.renderTerminalLines = void 0;
exports.rerunGetOutput = rerunGetOutput;
exports.rerunGetOutputAsync = rerunGetOutputAsync;
exports.groupLogByCalls = groupLogByCalls;
exports.getScriptGroupLines = getScriptGroupLines;
exports.readLogGetOutput = readLogGetOutput;
exports.isShellLoggerAvailable = isShellLoggerAvailable;
exports.shellLoggerGetOutput = shellLoggerGetOutput;
exports.getOutput = getOutput;
exports.getOutputAsync = getOutputAsync;
const conf_js_1 = require("../conf.cjs");
const constants_js_1 = require("../constants.cjs");
const errors_js_1 = require("../errors.cjs");
const logs_js_1 = require("../logs.cjs");
const runtime_js_1 = require("../platform/runtime.cjs");
const generic_js_1 = require("../shells/generic.cjs");
const ansi_js_1 = require("./ansi.cjs");
function isSlowCommand(expanded) {
    let parts;
    try {
        parts = (0, generic_js_1.shlexSplit)(expanded);
    }
    catch {
        parts = expanded.split(" ");
    }
    const first = parts[0] ?? "";
    return conf_js_1.settings.data.slow_commands.includes(first);
}
function rerunGetOutput(script, expanded) {
    const rt = (0, runtime_js_1.getRuntime)();
    if (rt.isBrowser) {
        throw new errors_js_1.UnsupportedPlatformError("Rerun output capture requires Node.js");
    }
    const env = { ...rt.getEnv(), ...conf_js_1.settings.data.env };
    const slow = isSlowCommand(expanded);
    const timeoutSec = slow ? conf_js_1.settings.data.wait_slow_command : conf_js_1.settings.data.wait_command;
    (0, logs_js_1.debug)(`Call: ${script}; is slow: ${slow}`);
    const res = rt.execSync(expanded, [], { env, timeoutMs: timeoutSec * 1000, shell: true });
    if (res.status === null && !res.stdout && !res.stderr) {
        (0, logs_js_1.debug)("Execution timed out!");
        return null;
    }
    const combined = `${res.stdout}${res.stderr}`;
    (0, logs_js_1.debug)(`Received output: ${combined}`);
    return combined;
}
async function rerunGetOutputAsync(script, expanded) {
    const rt = (0, runtime_js_1.getRuntime)();
    if (rt.isBrowser) {
        throw new errors_js_1.UnsupportedPlatformError("Rerun output capture requires Node.js");
    }
    const env = { ...rt.getEnv(), ...conf_js_1.settings.data.env };
    const slow = isSlowCommand(expanded);
    const timeoutSec = slow ? conf_js_1.settings.data.wait_slow_command : conf_js_1.settings.data.wait_command;
    (0, logs_js_1.debug)(`Async call: ${script}; is slow: ${slow}`);
    const res = await rt.execAsync(expanded, [], { env, timeoutMs: timeoutSec * 1000, shell: true });
    if (res.status === null && !res.stdout && !res.stderr) {
        (0, logs_js_1.debug)("Execution timed out!");
        return null;
    }
    const combined = `${res.stdout}${res.stderr}`;
    (0, logs_js_1.debug)(`Received output: ${combined}`);
    return combined;
}
function groupLogByCalls(logLines, ps1) {
    const ps1Newlines = (ps1.match(/\\n/g)?.length ?? 0) + (ps1.match(/\n/g)?.length ?? 0);
    let ps1Counter = 0;
    let scriptLine = null;
    let lines = [];
    const groups = [];
    for (const line of logLines) {
        if (line.includes(constants_js_1.USER_COMMAND_MARK) || ps1Counter > 0) {
            if (scriptLine && ps1Counter === 0) {
                groups.push([scriptLine, lines]);
            }
            if (ps1Newlines > 0) {
                ps1Counter = ps1Counter <= 0 ? ps1Newlines : ps1Counter - 1;
            }
            scriptLine = line;
            lines = [line];
        }
        else if (scriptLine !== null) {
            lines.push(line);
        }
    }
    if (scriptLine)
        groups.push([scriptLine, lines]);
    return groups;
}
function getScriptGroupLines(groups, script) {
    let parts;
    try {
        parts = (0, generic_js_1.shlexSplit)(script);
    }
    catch {
        parts = script.split(" ");
    }
    for (let i = groups.length - 1; i >= 0; i--) {
        const [scriptLine, lines] = groups[i];
        if (parts.every((p) => scriptLine.includes(p))) {
            return lines;
        }
    }
    throw new errors_js_1.ScriptNotInLogError(`Script '${script}' not found in log`);
}
function readLogGetOutput(script) {
    const rt = (0, runtime_js_1.getRuntime)();
    if (rt.isBrowser) {
        throw new errors_js_1.UnsupportedPlatformError("Log reading requires Node.js");
    }
    const env = rt.getEnv();
    const logPath = env.OOPS_OUTPUT_LOG;
    if (!logPath) {
        (0, logs_js_1.warn)("Output log isn't specified");
        return null;
    }
    const ps1 = env.PS1 ?? "";
    if (!ps1.includes(constants_js_1.USER_COMMAND_MARK)) {
        (0, logs_js_1.warn)("PS1 doesn't contain user command mark, please ensure that PS1 is not changed after oops alias initialization");
        return null;
    }
    try {
        let raw = rt.readFile(logPath).replace(/\x00+$/g, "");
        if (raw.length > constants_js_1.LOG_SIZE_IN_BYTES) {
            raw = raw.slice(raw.length - constants_js_1.LOG_SIZE_IN_BYTES);
        }
        const grouped = groupLogByCalls(raw.split("\n"), ps1);
        const scriptLines = getScriptGroupLines(grouped, script);
        return (0, ansi_js_1.renderTerminalLines)(scriptLines).join("\n").trim();
    }
    catch (err) {
        if (err instanceof errors_js_1.ScriptNotInLogError) {
            (0, logs_js_1.warn)("Script not found in output log");
        }
        else {
            (0, logs_js_1.warn)("Can't read output log");
        }
        return null;
    }
}
function isShellLoggerAvailable() {
    const rt = (0, runtime_js_1.getRuntime)();
    if (rt.isBrowser)
        return false;
    const env = rt.getEnv();
    const sockPath = env[constants_js_1.SHELL_LOGGER_SOCKET_ENV] ?? env[constants_js_1.LEGACY_SHELL_LOGGER_SOCKET_ENV];
    return Boolean(sockPath && rt.exists(sockPath));
}
function shellLoggerGetOutput(script) {
    const rt = (0, runtime_js_1.getRuntime)();
    const env = rt.getEnv();
    const sockPath = env[constants_js_1.SHELL_LOGGER_SOCKET_ENV] ?? env[constants_js_1.LEGACY_SHELL_LOGGER_SOCKET_ENV];
    if (!sockPath || !rt.readUnixSocket)
        return null;
    const raw = rt.readUnixSocket(sockPath, JSON.stringify({ type: "list", count: constants_js_1.SHELL_LOGGER_LIMIT }) + "\n");
    if (!raw)
        return null;
    try {
        const parsed = JSON.parse(raw);
        for (const cmd of parsed.commands ?? []) {
            if (cmd.command === script) {
                return (0, ansi_js_1.renderTerminalLines)(cmd.output.split("\n")).join("\n").trim();
            }
        }
        (0, logs_js_1.warn)("Output isn't available in shell logger");
        return null;
    }
    catch {
        (0, logs_js_1.warn)("Can't read from shell logger socket");
        return null;
    }
}
function getOutput(script, expanded) {
    if (isShellLoggerAvailable())
        return shellLoggerGetOutput(script);
    if (conf_js_1.settings.data.instant_mode)
        return readLogGetOutput(script);
    return rerunGetOutput(script, expanded);
}
async function getOutputAsync(script, expanded) {
    if (isShellLoggerAvailable())
        return shellLoggerGetOutput(script);
    if (conf_js_1.settings.data.instant_mode)
        return readLogGetOutput(script);
    return rerunGetOutputAsync(script, expanded);
}
var ansi_js_2 = require("./ansi.cjs");
Object.defineProperty(exports, "renderTerminalLines", { enumerable: true, get: function () { return ansi_js_2.renderTerminalLines; } });
//# sourceMappingURL=index.js.map