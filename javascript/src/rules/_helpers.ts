/** Shared helpers for bundled TypeScript rules. */

import { getAllExecutables } from "../corrector.js";
import { getRuntime } from "../platform/runtime.js";
import { shell } from "../shells/index.js";
import type { Command } from "../types.js";
import { getAlias, memoize } from "../utils.js";

export function runCommandLines(
  args: string[],
  opts?: { useStderr?: boolean; timeoutMs?: number },
): string[] {
  const rt = getRuntime();
  if (rt.isBrowser || args.length === 0) return [];
  const res = rt.execSync(args[0]!, args.slice(1), {
    timeoutMs: opts?.timeoutMs ?? 10_000,
  });
  let raw = opts?.useStderr ? res.stderr : res.stdout;
  if (!raw) {
    raw = opts?.useStderr ? res.stdout : res.stderr;
  }
  return raw ? raw.split(/\r?\n/) : [];
}

export function removeExtractedFiles(names: string[]): void {
  const rt = getRuntime();
  for (const name of names) {
    if (!rt.isPathWithinCwd(name)) continue;
    try {
      rt.removeFile(name);
    } catch {
      // Ignore directories or non-existent files
    }
  }
}

export function cdFailureMatch(command: Command): boolean {
  if (!command.script.startsWith("cd ") || command.output === null) return false;
  const lower = command.output.toLowerCase();
  return (
    lower.includes("no such file or directory") ||
    lower.includes("cd: can't cd to") ||
    lower.includes("does not exist")
  );
}

export function gitRmCachedOrForce(command: Command): string[] {
  const parts = command.scriptParts;
  const index = parts.indexOf("rm") + 1;
  const cached = [...parts];
  cached.splice(index, 0, "--cached");
  const forced = [...parts];
  forced.splice(index, 0, "-f");
  return [cached.join(" "), forced.join(" ")];
}

export function expandUserHome(p: string): string {
  const rt = getRuntime();
  if (p === "~") return rt.homedir();
  if (p.startsWith("~/") || p.startsWith("~\\")) {
    return rt.joinPath(rt.homedir(), p.slice(2));
  }
  return p;
}

export const getValidHistoryWithoutCurrent = memoize((command: Command): string[] => {
  const history = shell.getHistory();
  const tfAlias = getAlias();
  const executables = new Set([...getAllExecutables(), ...shell.getBuiltinCommands()]);

  const notCorrected: string[] = [];
  let previous: string | null = null;
  for (const line of history) {
    if (previous !== null && line !== tfAlias) {
      notCorrected.push(previous);
    }
    previous = line;
  }
  if (history.length > 0) {
    notCorrected.push(history.at(-1)!);
  }

  return notCorrected.filter(
    (line) =>
      !line.startsWith(tfAlias) &&
      line !== command.script &&
      executables.has(line.split(" ")[0] ?? ""),
  );
});

export function pythonSubstrLines(output: string | null): string {
  return output ?? "";
}
