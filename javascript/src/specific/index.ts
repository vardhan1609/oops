/** Application and OS-specific helpers for oops rules. */

import { settings } from "../conf.js";
import { getRuntime } from "../platform/runtime.js";
import { shlexQuote, shlexSplit } from "../shells/generic.js";
import { shell } from "../shells/index.js";
import { isApp, memoize, which } from "../utils.js";

export const aptAvailable = (): boolean => Boolean(which("apt-get"));
export const dnfAvailable = (): boolean => Boolean(which("dnf"));
export const nixAvailable = (): boolean => Boolean(which("nix"));
export const yumAvailable = (): boolean => Boolean(which("yum"));
export const npmAvailable = (): boolean => Boolean(which("npm"));
export const brewAvailable = (): boolean => Boolean(which("brew"));
export const chocoAvailable = (): boolean => Boolean(which("choco")) || Boolean(which("cinst"));

export function getChocoPackageArg(scriptParts: string[]): string | null {
  for (const part of scriptParts) {
    if (
      part !== "choco" &&
      part !== "cinst" &&
      part !== "install" &&
      !part.startsWith("-") &&
      !part.includes("=") &&
      !part.includes("/")
    ) {
      return part;
    }
  }
  return null;
}

export const getBrewPathPrefix = memoize((): string | null => {
  const rt = getRuntime();
  if (rt.isBrowser) return null;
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
    if (
      rt.isDir(rt.joinPath(candidate, "Homebrew")) ||
      rt.isDir(rt.joinPath(candidate, "Library", "Homebrew"))
    ) {
      return candidate;
    }
  }
  return null;
});

export const getPkgfile = memoize((command: string): string[] => {
  const rt = getRuntime();
  if (rt.isBrowser) return [];
  let cleaned = command.trim();
  if (cleaned.startsWith("sudo ")) {
    cleaned = cleaned.slice(5);
  }
  const binary = cleaned.split(" ")[0];
  if (!binary) return [];
  const res = rt.execSync("pkgfile", ["-b", "-v", binary]);
  if (res.status !== 0) return [];
  return res.stdout
    .split(/\r?\n/)
    .map((line) => line.trim().split(/\s+/)[0] ?? "")
    .filter(Boolean);
});

export function archlinuxEnv(): [boolean, string | null] {
  let pacman: string | null = null;
  if (which("yay")) pacman = "yay";
  else if (which("pikaur")) pacman = "pikaur";
  else if (which("yaourt")) pacman = "yaourt";
  else if (which("pacman")) pacman = "sudo pacman";
  else return [false, null];

  return [Boolean(which("pkgfile")), pacman];
}

export const getNpmScripts = memoize((): string[] => {
  const rt = getRuntime();
  if (rt.isBrowser) return [];
  const res = rt.execSync("npm", ["run-script"]);
  const scripts: string[] = [];
  let shouldYield = false;
  for (const line of res.stdout.split(/\r?\n/)) {
    if (line.includes("available via `npm run-script`:")) {
      shouldYield = true;
      continue;
    }
    if (shouldYield && /^  [^ ]+/.test(line)) {
      const first = line.trim().split(" ")[0];
      if (first) scripts.push(first);
    }
  }
  return scripts;
});

export interface CommandLike {
  script: string;
  output: string | null;
  scriptParts: string[];
  update(patch: { script?: string; output?: string | null }): CommandLike;
}

export function expandGitCommand<T extends CommandLike>(command: T): T {
  if (command.output && command.output.includes("trace: alias expansion:")) {
    const match = /trace: alias expansion: ([^ ]*) => ([^\n]*)/.exec(command.output);
    if (match) {
      const alias = match[1]!;
      let parts: string[];
      try {
        parts = shlexSplit(match[2]!);
      } catch {
        parts = match[2]!.split(" ");
      }
      const expansion = parts.map((p) => shlexQuote(p)).join(" ");
      const escapedAlias = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const newScript = command.script.replace(new RegExp(`\\b${escapedAlias}\\b`, "g"), expansion);
      return command.update({ script: newScript }) as T;
    }
  }
  return command;
}

export function gitSupportMatch<T extends CommandLike>(
  fn: (cmd: T) => boolean | Promise<boolean>,
): (cmd: T) => boolean | Promise<boolean> {
  return (cmd: T) => {
    if (!isApp(cmd, ["git", "hub"])) return false;
    return fn(expandGitCommand(cmd));
  };
}

export function gitSupportFix<T extends CommandLike, R>(
  fn: (cmd: T) => R,
): (cmd: T) => R | false {
  return (cmd: T) => {
    if (!isApp(cmd, ["git", "hub"])) return false;
    return fn(expandGitCommand(cmd));
  };
}

export function sudoSupportMatch<T extends CommandLike>(
  fn: (cmd: T) => boolean | Promise<boolean>,
): (cmd: T) => boolean | Promise<boolean> {
  return (cmd: T) => {
    if (!cmd.script.startsWith("sudo ")) return fn(cmd);
    return fn(cmd.update({ script: cmd.script.slice(5) }) as T);
  };
}

export function sudoSupportFix<T extends CommandLike>(
  fn: (cmd: T) => string | string[] | null | Promise<string | string[] | null>,
): (cmd: T) => string | string[] | null | Promise<string | string[] | null> {
  const wrapResult = (res: string | string[] | null) => {
    if (typeof res === "string" && res.length > 0) return `sudo ${res}`;
    if (Array.isArray(res)) return res.map((x) => `sudo ${x}`);
    return res;
  };
  return (cmd: T) => {
    if (!cmd.script.startsWith("sudo ")) return fn(cmd);
    const out = fn(cmd.update({ script: cmd.script.slice(5) }) as T);
    if (out && typeof (out as Promise<unknown>).then === "function") {
      return (out as Promise<string | string[] | null>).then(wrapResult);
    }
    return wrapResult(out as string | string[] | null);
  };
}

export function getShellInstance() {
  return shell;
}
export { settings };
