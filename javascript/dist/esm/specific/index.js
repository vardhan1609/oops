/** Application and OS-specific helpers for oops rules. */
import { settings } from "../conf.js";
import { getRuntime } from "../platform/runtime.js";
import { shlexQuote, shlexSplit } from "../shells/generic.js";
import { shell } from "../shells/index.js";
import { isApp, memoize, which } from "../utils.js";
export const aptAvailable = () => Boolean(which("apt-get"));
export const dnfAvailable = () => Boolean(which("dnf"));
export const nixAvailable = () => Boolean(which("nix"));
export const yumAvailable = () => Boolean(which("yum"));
export const npmAvailable = () => Boolean(which("npm"));
export const brewAvailable = () => Boolean(which("brew"));
export const chocoAvailable = () => Boolean(which("choco")) || Boolean(which("cinst"));
export function getChocoPackageArg(scriptParts) {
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
export const getBrewPathPrefix = memoize(() => {
    const rt = getRuntime();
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
export const getPkgfile = memoize((command) => {
    const rt = getRuntime();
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
export function archlinuxEnv() {
    let pacman = null;
    if (which("yay"))
        pacman = "yay";
    else if (which("pikaur"))
        pacman = "pikaur";
    else if (which("yaourt"))
        pacman = "yaourt";
    else if (which("pacman"))
        pacman = "sudo pacman";
    else
        return [false, null];
    return [Boolean(which("pkgfile")), pacman];
}
export const getNpmScripts = memoize(() => {
    const rt = getRuntime();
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
export function expandGitCommand(command) {
    if (command.output && command.output.includes("trace: alias expansion:")) {
        const match = /trace: alias expansion: ([^ ]*) => ([^\n]*)/.exec(command.output);
        if (match) {
            const alias = match[1];
            let parts;
            try {
                parts = shlexSplit(match[2]);
            }
            catch {
                parts = match[2].split(" ");
            }
            const expansion = parts.map((p) => shlexQuote(p)).join(" ");
            const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            const newScript = command.script.replace(new RegExp(`\\b${escapedAlias}\\b`, "g"), expansion);
            return command.update({ script: newScript });
        }
    }
    return command;
}
export function gitSupportMatch(fn) {
    return (cmd) => {
        if (!isApp(cmd, ["git", "hub"]))
            return false;
        return fn(expandGitCommand(cmd));
    };
}
export function gitSupportFix(fn) {
    return (cmd) => {
        if (!isApp(cmd, ["git", "hub"]))
            return false;
        return fn(expandGitCommand(cmd));
    };
}
export function sudoSupportMatch(fn) {
    return (cmd) => {
        if (!cmd.script.startsWith("sudo "))
            return fn(cmd);
        return fn(cmd.update({ script: cmd.script.slice(5) }));
    };
}
export function sudoSupportFix(fn) {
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
export function getShellInstance() {
    return shell;
}
export { settings };
//# sourceMappingURL=index.js.map