"use strict";
/** Corrector engine: rule loading, deduplication, and sync/async matching. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AsyncCorrector = exports.Corrector = void 0;
exports.registerCustomRules = registerCustomRules;
exports.getRules = getRules;
exports.organizeCommands = organizeCommands;
exports.getCorrectedCommands = getCorrectedCommands;
exports.getCorrectedCommandsAsync = getCorrectedCommandsAsync;
exports.getAllExecutables = getAllExecutables;
const conf_js_1 = require("./conf.cjs");
const logs_js_1 = require("./logs.cjs");
const runtime_js_1 = require("./platform/runtime.cjs");
const index_js_1 = require("./rules/index.cjs");
const types_js_1 = require("./types.cjs");
let extraRules = [];
function registerCustomRules(defs) {
    extraRules = defs;
}
function getRules(customDefs) {
    const defs = customDefs ?? [...index_js_1.BUNDLED_RULE_DEFINITIONS, ...extraRules];
    return defs
        .map((d) => new types_js_1.Rule(d))
        .filter((rule) => rule.isEnabled)
        .sort((a, b) => a.priority - b.priority);
}
function organizeCommands(commands) {
    const iter = commands[Symbol.iterator]();
    const first = iter.next();
    if (first.done)
        return [];
    const firstCommand = first.value;
    const restUnique = new Map();
    const restAll = [];
    let cur = iter.next();
    while (!cur.done) {
        restAll.push(cur.value);
        cur = iter.next();
    }
    restAll.sort((a, b) => a.priority - b.priority);
    for (const cmd of restAll) {
        if (!cmd.equals(firstCommand)) {
            const key = cmd.dedupKey();
            if (!restUnique.has(key)) {
                restUnique.set(key, cmd);
            }
        }
    }
    const sortedRest = Array.from(restUnique.values()).sort((a, b) => a.priority - b.priority);
    const all = [firstCommand, ...sortedRest];
    (0, logs_js_1.debug)(`Corrected commands: ${all.map((c) => c.toString()).join(", ")}`);
    return all;
}
function getCorrectedCommands(command, rules) {
    const activeRules = (rules ?? getRules()).slice().sort((a, b) => a.priority - b.priority);
    const candidates = [];
    for (const rule of activeRules) {
        if (rule.isMatch(command)) {
            candidates.push(...rule.getCorrectedCommands(command));
        }
    }
    return organizeCommands(candidates);
}
async function getCorrectedCommandsAsync(command, rules) {
    const activeRules = (rules ?? getRules()).slice().sort((a, b) => a.priority - b.priority);
    const batches = await Promise.all(activeRules.map(async (rule) => {
        if (!(await rule.isMatchAsync(command)))
            return [];
        return rule.getCorrectedCommandsAsync(command);
    }));
    return organizeCommands(batches.flat());
}
class Corrector {
    customRules;
    constructor(customRules) {
        this.customRules = customRules;
    }
    getRules() {
        return (this.customRules ?? getRules()).slice().sort((a, b) => a.priority - b.priority);
    }
    getCorrectedCommands(command) {
        return getCorrectedCommands(command, this.getRules());
    }
}
exports.Corrector = Corrector;
class AsyncCorrector {
    customRules;
    constructor(customRules) {
        this.customRules = customRules;
    }
    getRules() {
        return (this.customRules ?? getRules()).slice().sort((a, b) => a.priority - b.priority);
    }
    async getCorrectedCommands(command) {
        return getCorrectedCommandsAsync(command, this.getRules());
    }
}
exports.AsyncCorrector = AsyncCorrector;
function getAllExecutables() {
    const rt = (0, runtime_js_1.getRuntime)();
    if (rt.isBrowser)
        return [];
    const env = rt.getEnv();
    const activeAlias = env.OOPS_ALIAS || conf_js_1.settings.data.alias || "oops";
    const blocked = new Set(["oops", activeAlias]);
    const excludedPrefixes = conf_js_1.settings.data.excluded_search_path_prefixes ?? [];
    const pathEntries = (env.PATH ?? "").split(rt.pathSep).filter(Boolean);
    const bins = [];
    for (const dir of pathEntries) {
        if (excludedPrefixes.some((p) => dir.startsWith(p)))
            continue;
        for (const entry of rt.readDir(dir)) {
            if (!entry.isDir && !blocked.has(entry.name)) {
                bins.push(entry.name);
            }
        }
    }
    return bins;
}
//# sourceMappingURL=corrector.js.map