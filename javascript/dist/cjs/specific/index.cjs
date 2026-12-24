"use strict";
/** Application and OS-specific helpers for oops rules. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.settings = exports.getNpmScripts = exports.getPkgfile = exports.getBrewPathPrefix = exports.chocoAvailable = exports.brewAvailable = exports.npmAvailable = exports.yumAvailable = exports.nixAvailable = exports.dnfAvailable = exports.aptAvailable = void 0;
exports.getChocoPackageArg = getChocoPackageArg;
exports.archlinuxEnv = archlinuxEnv;
exports.expandGitCommand = expandGitCommand;
exports.gitSupportMatch = gitSupportMatch;
exports.gitSupportFix = gitSupportFix;
exports.sudoSupportMatch = sudoSupportMatch;
exports.sudoSupportFix = sudoSupportFix;
exports.getShellInstance = getShellInstance;
const conf_js_1 = require("../conf.cjs");
Object.defineProperty(exports, "settings", { enumerable: true, get: function () { return conf_js_1.settings; } });
const runtime_js_1 = require("../platform/runtime.cjs");
const generic_js_1 = require("../shells/generic.cjs");
const index_js_1 = require("../shells/index.cjs");
const utils_js_1 = require("../utils.cjs");
const aptAvailable = () => Boolean((0, utils_js_1.which)("apt-get"));
exports.aptAvailable = aptAvailable;
const dnfAvailable = () => Boolean((0, utils_js_1.which)("dnf"));
exports.dnfAvailable = dnfAvailable;
const nixAvailable = () => Boolean((0, utils_js_1.which)("nix"));
exports.nixAvailable = nixAvailable;
const yumAvailable = () => Boolean((0, utils_js_1.which)("yum"));
exports.yumAvailable = yumAvailable;
const npmAvailable = () => Boolean((0, utils_js_1.which)("npm"));
exports.npmAvailable = npmAvailable;
const brewAvailable = () => Boolean((0, utils_js_1.which)("brew"));
exports.brewAvailable = brewAvailable;
const chocoAvailable = () => Boolean((0, utils_js_1.which)("choco")) || Boolean((0, utils_js_1.which)("cinst"));
exports.chocoAvailable = chocoAvailable;
function getChocoPackageArg(scriptParts) {
    for (const part of scriptParts) {
        if (part !== "choco" &&
            part !== "cinst" &&
            part !== "install" &&
            !part.startsWith("-") &&
            !part.includes("=") &&
            !part.includes("/")) {
            return part;
        }
    }
    return null;
}
exports.getBrewPathPrefix = (0, utils_js_1.memoize)(() => {
    const rt = (0, runtime_js_1.getRuntime)();
    if (rt.isBrowser)
        return null;
    const res = rt.execSync("brew", ["--prefix"]);
    if (res.status === 0 && res.stdout.trim()) {
        return res.stdout.trim();
    }
    for (const candidate of [
        "/opt/homebrew",
        "/usr/local",
        "/home/linuxbrew/.linuxbrew",
        rt.joinPath(rt.homedir(), ".linuxbrew"),
    ]) {
        if (rt.isDir(rt.joinPath(candidate, "Homebrew")) ||
            rt.isDir(rt.joinPath(candidate, "Library", "Homebrew"))) {
            return candidate;
        }
    }
    return null;
});
exports.getPkgfile = (0, utils_js_1.memoize)((command) => {
    const rt = (0, runtime_js_1.getRuntime)();
    if (rt.isBrowser)
        return [];
    let cleaned = command.trim();
    if (cleaned.startsWith("sudo ")) {
        cleaned = cleaned.slice(5);
    }
    const binary = cleaned.split(" ")[0];
    if (!binary)
        return [];
    const res = rt.execSync("pkgfile", ["-b", "-v", binary]);
    if (res.status !== 0)
        return [];
    return res.stdout
        .split(/\r?\n/)
        .map((line) => line.trim().split(/\s+/)[0] ?? "")
        .filter(Boolean);
});
function archlinuxEnv() {
    let pacman = null;
    if ((0, utils_js_1.which)("yay"))
        pacman = "yay";
    else if ((0, utils_js_1.which)("pikaur"))
        pacman = "pikaur";
    else if ((0, utils_js_1.which)("yaourt"))
        pacman = "yaourt";
    else if ((0, utils_js_1.which)("pacman"))
        pacman = "sudo pacman";
    else
        return [false, null];
    return [Boolean((0, utils_js_1.which)("pkgfile")), pacman];
}
exports.getNpmScripts = (0, utils_js_1.memoize)(() => {
    const rt = (0, runtime_js_1.getRuntime)();
    if (rt.isBrowser)
        return [];
    const res = rt.execSync("npm", ["run-script"]);
    const scripts = [];
    let shouldYield = false;
    for (const line of res.stdout.split(/\r?\n/)) {
        if (line.includes("available via `npm run-script`:")) {
            shouldYield = true;
            continue;
        }
        if (shouldYield && /^  [^ ]+/.test(line)) {
            const first = line.trim().split(" ")[0];
            if (first)
                scripts.push(first);
        }
    }
    return scripts;
});
function expandGitCommand(command) {
    if (command.output && command.output.includes("trace: alias expansion:")) {
        const match = /trace: alias expansion: ([^ ]*) => ([^\n]*)/.exec(command.output);
        if (match) {
            const alias = match[1];
            let parts;
            try {
                parts = (0, generic_js_1.shlexSplit)(match[2]);
            }
            catch {
                parts = match[2].split(" ");
            }
            const expansion = parts.map((p) => (0, generic_js_1.shlexQuote)(p)).join(" ");
            const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const newScript = command.script.replace(new RegExp(`\\b${escapedAlias}\\b`, "g"), expansion);
            return command.update({ script: newScript });
        }
    }
    return command;
}
function gitSupportMatch(fn) {
    return (cmd) => {
        if (!(0, utils_js_1.isApp)(cmd, ["git", "hub"]))
            return false;
        return fn(expandGitCommand(cmd));
    };
}
function gitSupportFix(fn) {
    return (cmd) => {
        if (!(0, utils_js_1.isApp)(cmd, ["git", "hub"]))
            return false;
        return fn(expandGitCommand(cmd));
    };
}
function sudoSupportMatch(fn) {
    return (cmd) => {
        if (!cmd.script.startsWith("sudo "))
            return fn(cmd);
        return fn(cmd.update({ script: cmd.script.slice(5) }));
    };
}
function sudoSupportFix(fn) {
    const wrapResult = (res) => {
        if (typeof res === "string" && res.length > 0)
            return `sudo ${res}`;
        if (Array.isArray(res))
            return res.map((x) => `sudo ${x}`);
        return res;
    };
    return (cmd) => {
        if (!cmd.script.startsWith("sudo "))
            return fn(cmd);
        const out = fn(cmd.update({ script: cmd.script.slice(5) }));
        if (out && typeof out.then === "function") {
            return out.then(wrapResult);
        }
        return wrapResult(out);
    };
}
function getShellInstance() {
    return index_js_1.shell;
}
//# sourceMappingURL=index.js.map