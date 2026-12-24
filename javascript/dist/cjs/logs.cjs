"use strict";
/** ANSI-colored stderr logging and user setup messages. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.color = color;
exports.warn = warn;
exports.exception = exception;
exports.ruleFailed = ruleFailed;
exports.failed = failed;
exports.showCorrectedCommand = showCorrectedCommand;
exports.confirmText = confirmText;
exports.debug = debug;
exports.debugTime = debugTime;
exports.howToConfigureAlias = howToConfigureAlias;
exports.alreadyConfigured = alreadyConfigured;
exports.configuredSuccessfully = configuredSuccessfully;
exports.version = version;
const conf_js_1 = require("./conf.cjs");
const constants_js_1 = require("./constants.cjs");
const runtime_js_1 = require("./platform/runtime.cjs");
const ANSI = {
    RESET: "\x1b[0m",
    BRIGHT: "\x1b[1m",
    RED: "\x1b[31m",
    GREEN: "\x1b[32m",
    BLUE: "\x1b[34m",
    WHITE: "\x1b[37m",
    BG_RED: "\x1b[41m",
};
function color(code) {
    return conf_js_1.settings.data.no_colors ? "" : code;
}
function warn(title) {
    const c = color(ANSI.BG_RED + ANSI.WHITE + ANSI.BRIGHT);
    const r = color(ANSI.RESET);
    (0, runtime_js_1.getRuntime)().writeStderr(`${c}[WARN] ${title}${r}\n`);
}
function exception(title, err) {
    const c = color(ANSI.BG_RED + ANSI.WHITE + ANSI.BRIGHT);
    const r = color(ANSI.RESET);
    const trace = err instanceof Error ? err.stack ?? err.message : String(err);
    (0, runtime_js_1.getRuntime)().writeStderr(`${c}[WARN] ${title}:${r}\n${trace}\n${c}----------------------------${r}\n\n`);
}
function ruleFailed(ruleName, err) {
    exception(`Rule ${ruleName}`, err);
}
function failed(msg) {
    (0, runtime_js_1.getRuntime)().writeStderr(`${color(ANSI.RED)}${msg}${color(ANSI.RESET)}\n`);
}
function showCorrectedCommand(cmd) {
    const sideEffect = cmd.sideEffect ? " (+side effect)" : "";
    (0, runtime_js_1.getRuntime)().writeStderr(`${constants_js_1.USER_COMMAND_MARK}${color(ANSI.BRIGHT)}${cmd.script}${color(ANSI.RESET)}${sideEffect}\n`);
}
function confirmText(cmd) {
    const sideEffect = cmd.sideEffect ? " (+side effect)" : "";
    const r = color(ANSI.RESET);
    const blue = color(ANSI.BLUE);
    (0, runtime_js_1.getRuntime)().writeStderr(`${constants_js_1.USER_COMMAND_MARK}\x1b[1K\r${color(ANSI.BRIGHT)}${cmd.script}${r}${sideEffect} ` +
        `[${color(ANSI.GREEN)}enter${r}/${blue}↑${r}/${blue}↓${r}/${color(ANSI.RED)}ctrl+c${r}]`);
}
function debug(msg) {
    if (conf_js_1.settings.data.debug) {
        (0, runtime_js_1.getRuntime)().writeStderr(`${color(ANSI.BLUE)}${color(ANSI.BRIGHT)}DEBUG:${color(ANSI.RESET)} ${msg}\n`);
    }
}
function debugTime(msg, fn) {
    const start = Date.now();
    try {
        return fn();
    }
    finally {
        debug(`${msg} took: ${Date.now() - start}ms`);
    }
}
function howToConfigureAlias(details, aliasName = "oops") {
    const b = color(ANSI.BRIGHT);
    const r = color(ANSI.RESET);
    const rt = (0, runtime_js_1.getRuntime)();
    rt.writeStdout(`Seems like ${b}${aliasName}${r} alias isn't configured!\n`);
    if (details) {
        rt.writeStdout(`Please put ${b}${details.content}${r} in your ${b}${details.path}${r} and apply changes with ${b}${details.reload}${r} or restart your shell.\n`);
        if (details.canConfigureAutomatically) {
            rt.writeStdout(`Or run ${b}${aliasName}${r} a second time to configure it automatically.\n`);
        }
    }
    rt.writeStdout("More details - https://github.com/vardhan1609/oops#manual-installation\n");
}
function alreadyConfigured(details, aliasName = "oops") {
    const b = color(ANSI.BRIGHT);
    const r = color(ANSI.RESET);
    (0, runtime_js_1.getRuntime)().writeStdout(`Seems like ${b}${aliasName}${r} alias is already configured!\nFor applying changes run ${b}${details.reload}${r} or restart your shell.\n`);
}
function configuredSuccessfully(details, aliasName = "oops") {
    const b = color(ANSI.BRIGHT);
    const r = color(ANSI.RESET);
    (0, runtime_js_1.getRuntime)().writeStdout(`${b}${aliasName}${r} alias configured successfully!\nFor applying changes run ${b}${details.reload}${r} or restart your shell.\n`);
}
function version(appVersion, nodeVersion, shellInfo) {
    (0, runtime_js_1.getRuntime)().writeStderr(`oops ${appVersion} using Node.js ${nodeVersion} and ${shellInfo}\n`);
}
//# sourceMappingURL=logs.js.map