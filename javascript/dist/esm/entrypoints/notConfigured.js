/** Two-step alias auto-configuration helper (`oops-firstuse`). */
import { settings } from "../conf.js";
import { CONFIGURATION_TIMEOUT } from "../constants.js";
import { alreadyConfigured, configuredSuccessfully, howToConfigureAlias, } from "../logs.js";
import { getRuntime } from "../platform/runtime.js";
import { shell } from "../shells/index.js";
import { getAlias } from "../utils.js";
function expandHome(p) {
    const rt = getRuntime();
    if (p === "~")
        return rt.homedir();
    if (p.startsWith("~/") || p.startsWith("~\\")) {
        return rt.joinPath(rt.homedir(), p.slice(2));
    }
    return p;
}
export function getNotConfiguredTrackerPath() {
    const rt = getRuntime();
    return rt.joinPath(rt.tmpdir(), `oops.last_not_configured_run_${rt.username()}`);
}
export function runNotConfigured() {
    settings.init();
    const rt = getRuntime();
    const aliasName = getAlias();
    const configDetails = shell.howToConfigure();
    if (configDetails && configDetails.canConfigureAutomatically) {
        const configPath = expandHome(configDetails.path);
        const existing = rt.isFile(configPath) ? rt.readFile(configPath) : "";
        if (existing.includes(configDetails.content)) {
            alreadyConfigured(configDetails, aliasName);
            return;
        }
        const trackerPath = getNotConfiguredTrackerPath();
        let isSecond = false;
        if (rt.isFile(trackerPath)) {
            try {
                const info = JSON.parse(rt.readFile(trackerPath));
                if (info.pid === rt.ppid()) {
                    const hist = shell.getHistory();
                    const prev = hist.at(-1);
                    const nowSec = Date.now() / 1000;
                    if (prev === aliasName ||
                        prev === "oops" ||
                        nowSec - (info.time ?? 0) < CONFIGURATION_TIMEOUT) {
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
            configuredSuccessfully(configDetails, aliasName);
            return;
        }
        rt.writeFile(trackerPath, JSON.stringify({ pid: rt.ppid(), time: Date.now() / 1000 }));
    }
    howToConfigureAlias(configDetails, aliasName);
}
//# sourceMappingURL=notConfigured.js.map