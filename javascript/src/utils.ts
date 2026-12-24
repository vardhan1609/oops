/** Shared utilities, decorators/wrappers, similarity helpers, and JSON cache. */

import { settings } from "./conf.js";
import { DEFAULT_ALIAS } from "./constants.js";
import { getCloseMatches as difflibCloseMatches } from "./difflib.js";
import { exception, warn } from "./logs.js";
import { getRuntime } from "./platform/runtime.js";

function stableStringify(val: unknown): string {
  if (val === null || typeof val !== "object") {
    return JSON.stringify(val);
  }
  if (Array.isArray(val)) {
    return "[" + val.map(stableStringify).join(",") + "]";
  }
  const obj = val as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return "{" + keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",") + "}";
}

export interface MemoizedFn<TArgs extends unknown[], TReturn> {
  (...args: TArgs): TReturn;
  clearCache(): void;
}

export const memoizeConfig = { disabled: false };

export function memoize<TArgs extends unknown[], TReturn>(
  fn: (...args: TArgs) => TReturn,
): MemoizedFn<TArgs, TReturn> {
  const memo = new Map<string, TReturn>();
  const wrapper = ((...args: TArgs): TReturn => {
    if (memoizeConfig.disabled) {
      return fn(...args);
    }
    const key = stableStringify(args);
    if (!memo.has(key)) {
      memo.set(key, fn(...args));
    }
    return memo.get(key) as TReturn;
  }) as MemoizedFn<TArgs, TReturn>;
  wrapper.clearCache = () => memo.clear();
  return wrapper;
}

export const which = memoize((program: string | null | undefined): string | null => {
  if (!program) return null;
  return getRuntime().which(program);
});

export function defaultSettings<TCmd>(
  params: Record<string, unknown>,
  fn: (command: TCmd) => string | string[] | null,
): (command: TCmd) => string | string[] | null {
  return (command: TCmd) => {
    for (const [k, v] of Object.entries(params)) {
      if (settings.data[k] === undefined) {
        settings.data[k] = v;
      }
    }
    return fn(command);
  };
}

export function getClosest(
  word: string,
  possibilities: Iterable<string>,
  cutoff = 0.6,
  fallbackToFirst = true,
): string | null {
  const items = Array.from(possibilities);
  if (items.length === 0) return null;
  const matches = difflibCloseMatches(word, items, 1, cutoff);
  if (matches.length > 0) return matches[0]!;
  return fallbackToFirst ? items[0]! : null;
}

export function getCloseMatches(
  word: string,
  possibilities: Iterable<string>,
  n?: number,
  cutoff = 0.6,
): string[] {
  const count = n ?? settings.data.num_close_matches ?? 3;
  return difflibCloseMatches(word, Array.from(possibilities), count, cutoff);
}

export function includePathInSearch(dirPath: string): boolean {
  const prefixes = settings.data.excluded_search_path_prefixes ?? [];
  return !prefixes.some((p) => dirPath.startsWith(p));
}

export function getAlias(): string {
  const env = getRuntime().getEnv();
  return env.OOPS_ALIAS || settings.data.alias || DEFAULT_ALIAS;
}

export function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function replaceArgument(script: string, fromArg: string, toArg: string): string {
  const endRe = new RegExp(` ${escapeRegExp(fromArg)}$`);
  const replacedAtEnd = script.replace(endRe, ` ${toArg}`);
  if (replacedAtEnd !== script) {
    return replacedAtEnd;
  }
  return script.replace(` ${fromArg} `, ` ${toArg} `);
}

export function getAllMatchedCommands(
  stderr: string,
  separator: string | string[] = "Did you mean",
): string[] {
  const separators = Array.isArray(separator) ? separator : [separator];
  const out: string[] = [];
  let shouldYield = false;
  for (const line of stderr.split("\n")) {
    if (separators.some((sep) => line.includes(sep))) {
      shouldYield = true;
      continue;
    }
    if (shouldYield && line) {
      out.push(line.trim());
    }
  }
  return out;
}

export function replaceCommand(
  command: { script: string },
  broken: string,
  matched: Iterable<string>,
): string[] {
  const newCmds = getCloseMatches(broken, matched, undefined, 0.1);
  return newCmds.map((c) => replaceArgument(command.script, broken, c.trim()));
}

export const isApp = memoize(
  (command: { scriptParts: string[] }, appNames: string[], atLeast: number = 0): boolean => {
    if (command.scriptParts.length > atLeast) {
      const bin = getRuntime().basename(command.scriptParts[0]!);
      return appNames.includes(bin);
    }
    return false;
  },
);

export function forApp<TCmd extends { scriptParts: string[] }>(
  appNames: string[],
  fn: (command: TCmd) => boolean,
  atLeast = 0,
): (command: TCmd) => boolean {
  return (command: TCmd) => (isApp(command, appNames, atLeast) ? fn(command) : false);
}

export function formatRawScript(rawScript: string[]): string {
  return rawScript.join(" ").replace(/^\s+/, "");
}

export const cacheConfig = { disabled: false };

export class Cache {
  private db: Record<string, { etag: string; value: unknown }> | null = null;
  private cacheFile = "";

  private expandHome(p: string): string {
    const rt = getRuntime();
    if (p === "~") return rt.homedir();
    if (p.startsWith("~/") || p.startsWith("~\\")) {
      return rt.joinPath(rt.homedir(), p.slice(2));
    }
    return p;
  }

  private initDb(): void {
    const rt = getRuntime();
    if (rt.isBrowser) {
      this.db = {};
      return;
    }
    try {
      const defaultCache = this.expandHome("~/.cache");
      const cacheRoot = rt.getEnv().XDG_CACHE_HOME ?? defaultCache;
      const cacheDir = rt.joinPath(expandPathSafe(cacheRoot), "oops");
      rt.mkdirp(cacheDir);
      this.cacheFile = rt.joinPath(cacheDir, "cache.json");
      if (rt.isFile(this.cacheFile)) {
        try {
          const parsed = JSON.parse(rt.readFile(this.cacheFile));
          if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
            this.db = parsed as Record<string, { etag: string; value: unknown }>;
            return;
          }
        } catch {
          warn("Removing possibly out-dated or corrupted cache");
          try {
            rt.removeFile(this.cacheFile);
          } catch {
            // ignore
          }
        }
      }
      this.db = {};
    } catch (err) {
      exception("Unable to init cache", err);
      this.db = {};
    }
  }

  private flush(): void {
    const rt = getRuntime();
    if (rt.isBrowser || !this.cacheFile || !this.db) return;
    try {
      rt.writeFile(this.cacheFile, JSON.stringify(this.db));
    } catch {
      // ignore
    }
  }

  getValue<T>(
    fnKey: string,
    dependsOn: string[],
    args: unknown[],
    compute: () => T,
  ): T {
    if (cacheConfig.disabled) {
      return compute();
    }
    if (this.db === null) {
      this.initDb();
    }
    const rt = getRuntime();
    const resolvedDeps = dependsOn.filter(Boolean).map((p) => rt.resolvePath(expandPathSafe(p)));
    const etag = resolvedDeps.map((p) => String(rt.mtimeMs(p))).join(".");
    const key = JSON.stringify([fnKey, resolvedDeps, args]);
    const entry = this.db?.[key];
    if (entry && entry.etag === etag) {
      return entry.value as T;
    }
    const value = compute();
    if (this.db) {
      this.db[key] = { etag, value };
      this.flush();
    }
    return value;
  }

  reset(): void {
    this.db = null;
    this.cacheFile = "";
  }
}

function expandPathSafe(p: string): string {
  const rt = getRuntime();
  if (p === "~") return rt.homedir();
  if (p.startsWith("~/") || p.startsWith("~\\")) {
    return rt.joinPath(rt.homedir(), p.slice(2));
  }
  return p;
}

export const _cache = new Cache();

export function cache<TArgs extends unknown[], TReturn>(
  dependsOn: string[],
  fnKey: string,
  fn: (...args: TArgs) => TReturn,
): MemoizedFn<TArgs, TReturn> {
  return memoize((...args: TArgs): TReturn => {
    if (cacheConfig.disabled) return fn(...args);
    return _cache.getValue(fnKey, dependsOn, args, () => fn(...args));
  });
}
