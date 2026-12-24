/** Shared utilities, decorators/wrappers, similarity helpers, and JSON cache. */
import { settings } from "./conf.js";
import { DEFAULT_ALIAS } from "./constants.js";
import { getCloseMatches as difflibCloseMatches } from "./difflib.js";
import { exception, warn } from "./logs.js";
import { getRuntime } from "./platform/runtime.js";
function stableStringify(val) {
    if (val === null || typeof val !== "object") {
        return JSON.stringify(val);
    }
    if (Array.isArray(val)) {
        return "[" + val.map(stableStringify).join(",") + "]";
    }
    const obj = val;
    const keys = Object.keys(obj).sort();
    return "{" + keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(",") + "}";
}
export const memoizeConfig = { disabled: false };
export function memoize(fn) {
    const memo = new Map();
    const wrapper = ((...args) => {
        if (memoizeConfig.disabled) {
            return fn(...args);
        }
        const key = stableStringify(args);
        if (!memo.has(key)) {
            memo.set(key, fn(...args));
        }
        return memo.get(key);
    });
    wrapper.clearCache = () => memo.clear();
    return wrapper;
}
export const which = memoize((program) => {
    if (!program)
        return null;
    return getRuntime().which(program);
});
export function defaultSettings(params, fn) {
    return (command) => {
        for (const [k, v] of Object.entries(params)) {
            if (settings.data[k] === undefined) {
                settings.data[k] = v;
            }
        }
        return fn(command);
    };
}
export function getClosest(word, possibilities, cutoff = 0.6, fallbackToFirst = true) {
    const items = Array.from(possibilities);
    if (items.length === 0)
        return null;
    const matches = difflibCloseMatches(word, items, 1, cutoff);
    if (matches.length > 0)
        return matches[0];
    return fallbackToFirst ? items[0] : null;
}
export function getCloseMatches(word, possibilities, n, cutoff = 0.6) {
    const count = n ?? settings.data.num_close_matches ?? 3;
    return difflibCloseMatches(word, Array.from(possibilities), count, cutoff);
}
export function includePathInSearch(dirPath) {
    const prefixes = settings.data.excluded_search_path_prefixes ?? [];
    return !prefixes.some((p) => dirPath.startsWith(p));
}
export function getAlias() {
    const env = getRuntime().getEnv();
    return env.OOPS_ALIAS || settings.data.alias || DEFAULT_ALIAS;
}
export function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
export function replaceArgument(script, fromArg, toArg) {
    const endRe = new RegExp(` ${escapeRegExp(fromArg)}$`);
    const replacedAtEnd = script.replace(endRe, ` ${toArg}`);
    if (replacedAtEnd !== script) {
        return replacedAtEnd;
    }
    return script.replace(` ${fromArg} `, ` ${toArg} `);
}
export function getAllMatchedCommands(stderr, separator = "Did you mean") {
    const separators = Array.isArray(separator) ? separator : [separator];
    const out = [];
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
export function replaceCommand(command, broken, matched) {
    const newCmds = getCloseMatches(broken, matched, undefined, 0.1);
    return newCmds.map((c) => replaceArgument(command.script, broken, c.trim()));
}
export const isApp = memoize((command, appNames, atLeast = 0) => {
    if (command.scriptParts.length > atLeast) {
        const bin = getRuntime().basename(command.scriptParts[0]);
        return appNames.includes(bin);
    }
    return false;
});
export function forApp(appNames, fn, atLeast = 0) {
    return (command) => (isApp(command, appNames, atLeast) ? fn(command) : false);
}
export function formatRawScript(rawScript) {
    return rawScript.join(" ").replace(/^\s+/, "");
}
export const cacheConfig = { disabled: false };
export class Cache {
    db = null;
    cacheFile = "";
    expandHome(p) {
        const rt = getRuntime();
        if (p === "~")
            return rt.homedir();
        if (p.startsWith("~/") || p.startsWith("~\\")) {
            return rt.joinPath(rt.homedir(), p.slice(2));
        }
        return p;
    }
    initDb() {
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
                        this.db = parsed;
                        return;
                    }
                }
                catch {
                    warn("Removing possibly out-dated or corrupted cache");
                    try {
                        rt.removeFile(this.cacheFile);
                    }
                    catch {
                        // ignore
                    }
                }
            }
            this.db = {};
        }
        catch (err) {
            exception("Unable to init cache", err);
            this.db = {};
        }
    }
    flush() {
        const rt = getRuntime();
        if (rt.isBrowser || !this.cacheFile || !this.db)
            return;
        try {
            rt.writeFile(this.cacheFile, JSON.stringify(this.db));
        }
        catch {
            // ignore
        }
    }
    getValue(fnKey, dependsOn, args, compute) {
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
            return entry.value;
        }
        const value = compute();
        if (this.db) {
            this.db[key] = { etag, value };
            this.flush();
        }
        return value;
    }
    reset() {
        this.db = null;
        this.cacheFile = "";
    }
}
function expandPathSafe(p) {
    const rt = getRuntime();
    if (p === "~")
        return rt.homedir();
    if (p.startsWith("~/") || p.startsWith("~\\")) {
        return rt.joinPath(rt.homedir(), p.slice(2));
    }
    return p;
}
export const _cache = new Cache();
export function cache(dependsOn, fnKey, fn) {
    return memoize((...args) => {
        if (cacheConfig.disabled)
            return fn(...args);
        return _cache.getValue(fnKey, dependsOn, args, () => fn(...args));
    });
}
//# sourceMappingURL=utils.js.map