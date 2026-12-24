"use strict";
/** Shared helpers for bundled TypeScript rules. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getValidHistoryWithoutCurrent = void 0;
exports.runCommandLines = runCommandLines;
exports.removeExtractedFiles = removeExtractedFiles;
exports.cdFailureMatch = cdFailureMatch;
exports.gitRmCachedOrForce = gitRmCachedOrForce;
exports.expandUserHome = expandUserHome;
exports.pythonSubstrLines = pythonSubstrLines;
const corrector_js_1 = require("../corrector.cjs");
const runtime_js_1 = require("../platform/runtime.cjs");
const index_js_1 = require("../shells/index.cjs");
const utils_js_1 = require("../utils.cjs");
function runCommandLines(args, opts) {
    const rt = (0, runtime_js_1.getRuntime)();
    if (rt.isBrowser || args.length === 0)
        return [];
    const res = rt.execSync(args[0], args.slice(1), {
        timeoutMs: opts?.timeoutMs ?? 10_000,
    });
    let raw = opts?.useStderr ? res.stderr : res.stdout;
    if (!raw) {
        raw = opts?.useStderr ? res.stdout : res.stderr;
    }
    return raw ? raw.split(/\r?\n/) : [];
}
function removeExtractedFiles(names) {
    const rt = (0, runtime_js_1.getRuntime)();
    for (const name of names) {
        if (!rt.isPathWithinCwd(name))
            continue;
        try {
            rt.removeFile(name);
        }
        catch {
            // Ignore directories or non-existent files
        }
    }
}
function cdFailureMatch(command) {
    if (!command.script.startsWith("cd ") || command.output === null)
        return false;
    const lower = command.output.toLowerCase();
    return (lower.includes("no such file or directory") ||
        lower.includes("cd: can't cd to") ||
        lower.includes("does not exist"));
}
function gitRmCachedOrForce(command) {
    const parts = command.scriptParts;
    const index = parts.indexOf("rm") + 1;
    const cached = [...parts];
    cached.splice(index, 0, "--cached");
    const forced = [...parts];
    forced.splice(index, 0, "-f");
    return [cached.join(" "), forced.join(" ")];
}
function expandUserHome(p) {
    const rt = (0, runtime_js_1.getRuntime)();
    if (p === "~")
        return rt.homedir();
    if (p.startsWith("~/") || p.startsWith("~\\")) {
        return rt.joinPath(rt.homedir(), p.slice(2));
    }
    return p;
}
exports.getValidHistoryWithoutCurrent = (0, utils_js_1.memoize)((command) => {
    const history = index_js_1.shell.getHistory();
    const tfAlias = (0, utils_js_1.getAlias)();
    const executables = new Set([...(0, corrector_js_1.getAllExecutables)(), ...index_js_1.shell.getBuiltinCommands()]);
    const notCorrected = [];
    let previous = null;
    for (const line of history) {
        if (previous !== null && line !== tfAlias) {
            notCorrected.push(previous);
        }
        previous = line;
    }
    if (history.length > 0) {
        notCorrected.push(history.at(-1));
    }
    return notCorrected.filter((line) => !line.startsWith(tfAlias) &&
        line !== command.script &&
        executables.has(line.split(" ")[0] ?? ""));
});
function pythonSubstrLines(output) {
    return output ?? "";
}
//# sourceMappingURL=_helpers.js.map