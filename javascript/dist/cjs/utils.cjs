"use strict";
/** Shared utilities, decorators/wrappers, similarity helpers, and JSON cache. */
Object.defineProperty(exports, "__esModule", { value: true });
exports._cache = exports.Cache = exports.cacheConfig = exports.isApp = exports.which = exports.memoizeConfig = void 0;
exports.memoize = memoize;
exports.defaultSettings = defaultSettings;
exports.getClosest = getClosest;
exports.getCloseMatches = getCloseMatches;
exports.includePathInSearch = includePathInSearch;
exports.getAlias = getAlias;
exports.escapeRegExp = escapeRegExp;
exports.replaceArgument = replaceArgument;
exports.getAllMatchedCommands = getAllMatchedCommands;
exports.replaceCommand = replaceCommand;
exports.forApp = forApp;
exports.formatRawScript = formatRawScript;
exports.cache = cache;
const conf_js_1 = require("./conf.cjs");
const constants_js_1 = require("./constants.cjs");
const difflib_js_1 = require("./difflib.cjs");
const logs_js_1 = require("./logs.cjs");
const runtime_js_1 = require("./platform/runtime.cjs");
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
exports.memoizeConfig = { disabled: false };
function memoize(fn) {
    const memo = new Map();
    const wrapper = ((...args) => {
        if (exports.memoizeConfig.disabled) {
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
exports.which = memoize((program) => {
    if (!program)
        return null;
    return (0, runtime_js_1.getRuntime)().which(program);
});
function defaultSettings(params, fn) {
    return (command) => {
        for (const [k, v] of Object.entries(params)) {
            if (conf_js_1.settings.data[k] === undefined) {
                conf_js_1.settings.data[k] = v;
            }
        }
        return fn(command);
    };
}
function getClosest(word, possibilities, cutoff = 0.6, fallbackToFirst = true) {
    const items = Array.from(possibilities);
    if (items.length === 0)
        return null;
    const matches = (0, difflib_js_1.getCloseMatches)(word, items, 1, cutoff);
    if (matches.length > 0)
        return matches[0];
    return fallbackToFirst ? items[0] : null;
}
function getCloseMatches(word, possibilities, n, cutoff = 0.6) {
    const count = n ?? conf_js_1.settings.data.num_close_matches ?? 3;
    return (0, difflib_js_1.getCloseMatches)(word, Array.from(possibilities), count, cutoff);
}
function includePathInSearch(dirPath) {
    const prefixes = conf_js_1.settings.data.excluded_search_path_prefixes ?? [];
    return !prefixes.some((p) => dirPath.startsWith(p));
}
function getAlias() {
    const env = (0, runtime_js_1.getRuntime)().getEnv();
    return env.OOPS_ALIAS || conf_js_1.settings.data.alias || constants_js_1.DEFAULT_ALIAS;
}
function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function replaceArgument(script, fromArg, toArg) {
    const endRe = new RegExp(` ${escapeRegExp(fromArg)}$`);
    const replacedAtEnd = script.replace(endRe, ` ${toArg}`);
    if (replacedAtEnd !== script) {
        return replacedAtEnd;
    }
    return script.replace(` ${fromArg} `, ` ${toArg} `);
}
function getAllMatchedCommands(stderr, separator = "Did you mean") {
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
function replaceCommand(command, broken, matched) {
    const newCmds = getCloseMatches(broken, matched, undefined, 0.1);
    return newCmds.map((c) => replaceArgument(command.script, broken, c.trim()));
}
exports.isApp = memoize((command, appNames, atLeast = 0) => {
    if (command.scriptParts.length > atLeast) {
        const bin = (0, runtime_js_1.getRuntime)().basename(command.scriptParts[0]);
        return appNames.includes(bin);
    }
    return false;
});
function forApp(appNames, fn, atLeast = 0) {
    return (command) => ((0, exports.isApp)(command, appNames, atLeast) ? fn(command) : false);
}
function formatRawScript(rawScript) {
    return rawScript.join(" ").replace(/^\s+/, "");
}
exports.cacheConfig = { disabled: false };
class Cache {
    db = null;
    cacheFile = "";
    expandHome(p) {
        const rt = (0, runtime_js_1.getRuntime)();
        if (p === "~")
            return rt.homedir();
        if (p.startsWith("~/") || p.startsWith("~\\")) {
            return rt.joinPath(rt.homedir(), p.slice(2));
        }
        return p;
    }
    initDb() {
        const rt = (0, runtime_js_1.getRuntime)();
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
                    (0, logs_js_1.warn)("Removing possibly out-dated or corrupted cache");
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
            (0, logs_js_1.exception)("Unable to init cache", err);
            this.db = {};
        }
    }
    flush() {
        const rt = (0, runtime_js_1.getRuntime)();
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
        if (exports.cacheConfig.disabled) {
            return compute();
        }
        if (this.db === null) {
            this.initDb();
        }
        const rt = (0, runtime_js_1.getRuntime)();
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
exports.Cache = Cache;
function expandPathSafe(p) {
    const rt = (0, runtime_js_1.getRuntime)();
    if (p === "~")
        return rt.homedir();
    if (p.startsWith("~/") || p.startsWith("~\\")) {
        return rt.joinPath(rt.homedir(), p.slice(2));
    }
    return p;
}
exports._cache = new Cache();
function cache(dependsOn, fnKey, fn) {
    return memoize((...args) => {
        if (exports.cacheConfig.disabled)
            return fn(...args);
        return exports._cache.getValue(fnKey, dependsOn, args, () => fn(...args));
    });
}
//# sourceMappingURL=utils.js.map