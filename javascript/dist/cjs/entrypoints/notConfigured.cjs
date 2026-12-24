"use strict";
/** Two-step alias auto-configuration helper (`oops-firstuse`). */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getNotConfiguredTrackerPath = getNotConfiguredTrackerPath;
exports.runNotConfigured = runNotConfigured;
const conf_js_1 = require("../conf.cjs");
const constants_js_1 = require("../constants.cjs");
const logs_js_1 = require("../logs.cjs");
const runtime_js_1 = require("../platform/runtime.cjs");
const index_js_1 = require("../shells/index.cjs");
const utils_js_1 = require("../utils.cjs");
function expandHome(p) {
    const rt = (0, runtime_js_1.getRuntime)();
    if (p === "~")
        return rt.homedir();
    if (p.startsWith("~/") || p.startsWith("~\\")) {
        return rt.joinPath(rt.homedir(), p.slice(2));
    }
    return p;
}
function getNotConfiguredTrackerPath() {
    const rt = (0, runtime_js_1.getRuntime)();
    return rt.joinPath(rt.tmpdir(), `oops.last_not_configured_run_${rt.username()}`);
}
function runNotConfigured() {
    conf_js_1.settings.init();
    const rt = (0, runtime_js_1.getRuntime)();
    const aliasName = (0, utils_js_1.getAlias)();
    const configDetails = index_js_1.shell.howToConfigure();
    if (configDetails && configDetails.canConfigureAutomatically) {
        const configPath = expandHome(configDetails.path);
        const existing = rt.isFile(configPath) ? rt.readFile(configPath) : "";
        if (existing.includes(configDetails.content)) {
            (0, logs_js_1.alreadyConfigured)(configDetails, aliasName);
            return;
        }
        const trackerPath = getNotConfiguredTrackerPath();
        let isSecond = false;
        if (rt.isFile(trackerPath)) {
            try {
                const info = JSON.parse(rt.readFile(trackerPath));
                if (info.pid === rt.ppid()) {
                    const hist = index_js_1.shell.getHistory();
                    const prev = hist.at(-1);
                    const nowSec = Date.now() / 1000;
                    if (prev === aliasName ||
                        prev === "oops" ||
                        nowSec - (info.time ?? 0) < constants_js_1.CONFIGURATION_TIMEOUT) {
                        isSecond = true;
                    }
                }
            }
            catch {
                isSecond = false;
            }
        }
        if (isSecond) {
            rt.appendFile(configPath, `\n${configDetails.content}\n`);
            (0, logs_js_1.configuredSuccessfully)(configDetails, aliasName);
            return;
        }
        rt.writeFile(trackerPath, JSON.stringify({ pid: rt.ppid(), time: Date.now() / 1000 }));
    }
    (0, logs_js_1.howToConfigureAlias)(configDetails, aliasName);
}
//# sourceMappingURL=notConfigured.js.map