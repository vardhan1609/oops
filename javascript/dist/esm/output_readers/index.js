/** Output readers (rerun sync/async, instant log reader, Unix socket shell logger). */
import { settings } from "../conf.js";
import { LEGACY_SHELL_LOGGER_SOCKET_ENV, LOG_SIZE_IN_BYTES, SHELL_LOGGER_LIMIT, SHELL_LOGGER_SOCKET_ENV, USER_COMMAND_MARK, } from "../constants.js";
import { ScriptNotInLogError, UnsupportedPlatformError } from "../errors.js";
import { debug, warn } from "../logs.js";
import { getRuntime } from "../platform/runtime.js";
import { shlexSplit } from "../shells/generic.js";
import { renderTerminalLines } from "./ansi.js";
function isSlowCommand(expanded) {
    let parts;
    try {
        parts = shlexSplit(expanded);
    }
    catch {
        parts = expanded.split(" ");
    }
    const first = parts[0] ?? "";
    return settings.data.slow_commands.includes(first);
}
export function rerunGetOutput(script, expanded) {
    const rt = getRuntime();
    if (rt.isBrowser) {
        throw new UnsupportedPlatformError("Rerun output capture requires Node.js");
    }
    const env = { ...rt.getEnv(), ...settings.data.env };
    const slow = isSlowCommand(expanded);
    const timeoutSec = slow ? settings.data.wait_slow_command : settings.data.wait_command;
    debug(`Call: ${script}; is slow: ${slow}`);
    const res = rt.execSync(expanded, [], { env, timeoutMs: timeoutSec * 1000, shell: true });
    if (res.status === null && !res.stdout && !res.stderr) {
        debug("Execution timed out!");
        return null;
    }
    const combined = `${res.stdout}${res.stderr}`;
    debug(`Received output: ${combined}`);
    return combined;
}
export async function rerunGetOutputAsync(script, expanded) {
    const rt = getRuntime();
    if (rt.isBrowser) {
        throw new UnsupportedPlatformError("Rerun output capture requires Node.js");
    }
    const env = { ...rt.getEnv(), ...settings.data.env };
    const slow = isSlowCommand(expanded);
    const timeoutSec = slow ? settings.data.wait_slow_command : settings.data.wait_command;
    debug(`Async call: ${script}; is slow: ${slow}`);
    const res = await rt.execAsync(expanded, [], { env, timeoutMs: timeoutSec * 1000, shell: true });
    if (res.status === null && !res.stdout && !res.stderr) {
        debug("Execution timed out!");
        return null;
    }
    const combined = `${res.stdout}${res.stderr}`;
    debug(`Received output: ${combined}`);
    return combined;
}
export function groupLogByCalls(logLines, ps1) {
    const ps1Newlines = (ps1.match(/\\n/g)?.length ?? 0) + (ps1.match(/\n/g)?.length ?? 0);
    let ps1Counter = 0;
    let scriptLine = null;
    let lines = [];
    const groups = [];
    for (const line of logLines) {
        if (line.includes(USER_COMMAND_MARK) || ps1Counter > 0) {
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
export function getScriptGroupLines(groups, script) {
    let parts;
    try {
        parts = shlexSplit(script);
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
    throw new ScriptNotInLogError(`Script '${script}' not found in log`);
}
export function readLogGetOutput(script) {
    const rt = getRuntime();
    if (rt.isBrowser) {
        throw new UnsupportedPlatformError("Log reading requires Node.js");
    }
    const env = rt.getEnv();
    const logPath = env.OOPS_OUTPUT_LOG;
    if (!logPath) {
        warn("Output log isn't specified");
        return null;
    }
    const ps1 = env.PS1 ?? "";
    if (!ps1.includes(USER_COMMAND_MARK)) {
        warn("PS1 doesn't contain user command mark, please ensure that PS1 is not changed after oops alias initialization");
        return null;
    }
    try {
        let raw = rt.readFile(logPath).replace(/\x00+$/g, "");
        if (raw.length > LOG_SIZE_IN_BYTES) {
            raw = raw.slice(raw.length - LOG_SIZE_IN_BYTES);
        }
        const grouped = groupLogByCalls(raw.split("\n"), ps1);
        const scriptLines = getScriptGroupLines(grouped, script);
        return renderTerminalLines(scriptLines).join("\n").trim();
    }
    catch (err) {
        if (err instanceof ScriptNotInLogError) {
            warn("Script not found in output log");
        }
        else {
            warn("Can't read output log");
        }
        return null;
    }
}
export function isShellLoggerAvailable() {
    const rt = getRuntime();
    if (rt.isBrowser)
        return false;
    const env = rt.getEnv();
    const sockPath = env[SHELL_LOGGER_SOCKET_ENV] ?? env[LEGACY_SHELL_LOGGER_SOCKET_ENV];
    return Boolean(sockPath && rt.exists(sockPath));
}
export function shellLoggerGetOutput(script) {
    const rt = getRuntime();
    const env = rt.getEnv();
    const sockPath = env[SHELL_LOGGER_SOCKET_ENV] ?? env[LEGACY_SHELL_LOGGER_SOCKET_ENV];
    if (!sockPath || !rt.readUnixSocket)
        return null;
    const raw = rt.readUnixSocket(sockPath, JSON.stringify({ type: "list", count: SHELL_LOGGER_LIMIT }) + "\n");
    if (!raw)
        return null;
    try {
        const parsed = JSON.parse(raw);
        for (const cmd of parsed.commands ?? []) {
            if (cmd.command === script) {
                return renderTerminalLines(cmd.output.split("\n")).join("\n").trim();
            }
        }
        warn("Output isn't available in shell logger");
        return null;
    }
    catch {
        warn("Can't read from shell logger socket");
        return null;
    }
}
export function getOutput(script, expanded) {
    if (isShellLoggerAvailable())
        return shellLoggerGetOutput(script);
    if (settings.data.instant_mode)
        return readLogGetOutput(script);
    return rerunGetOutput(script, expanded);
}
export async function getOutputAsync(script, expanded) {
    if (isShellLoggerAvailable())
        return shellLoggerGetOutput(script);
    if (settings.data.instant_mode)
        return readLogGetOutput(script);
    return rerunGetOutputAsync(script, expanded);
}
export { renderTerminalLines } from "./ansi.js";
//# sourceMappingURL=index.js.map