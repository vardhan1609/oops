"use strict";
/** Core domain models: Command, Rule, and CorrectedCommand. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.Rule = exports.CorrectedCommand = exports.Command = void 0;
const conf_js_1 = require("./conf.cjs");
const constants_js_1 = require("./constants.cjs");
const errors_js_1 = require("./errors.cjs");
const logs_js_1 = require("./logs.cjs");
const index_js_1 = require("./output_readers/index.cjs");
const runtime_js_1 = require("./platform/runtime.cjs");
const index_js_2 = require("./shells/index.cjs");
const utils_js_1 = require("./utils.cjs");
class Command {
    script;
    output;
    cachedParts = null;
    constructor(script, output) {
        this.script = script;
        this.output = output;
    }
    get stdout() {
        (0, logs_js_1.warn)("`stdout` is deprecated, please use `output` instead");
        return this.output;
    }
    get stderr() {
        (0, logs_js_1.warn)("`stderr` is deprecated, please use `output` instead");
        return this.output;
    }
    get scriptParts() {
        if (this.cachedParts === null) {
            try {
                this.cachedParts = index_js_2.shell.splitCommand(this.script);
            }
            catch (err) {
                (0, logs_js_1.debug)(`Can't split command script ${this.toString()} because: ${String(err)}`);
                this.cachedParts = [];
            }
        }
        return [...(this.cachedParts ?? [])];
    }
    equals(other) {
        return (other instanceof Command &&
            this.script === other.script &&
            this.output === other.output);
    }
    toString() {
        return `Command(script=${this.script}, output=${this.output})`;
    }
    update(patch) {
        return new Command(patch.script !== undefined ? patch.script : this.script, patch.output !== undefined ? patch.output : this.output);
    }
    static fromRawScript(rawScript) {
        const script = (0, utils_js_1.formatRawScript)(rawScript);
        if (!script) {
            throw new errors_js_1.EmptyCommandError();
        }
        const expanded = index_js_2.shell.fromShell(script);
        const output = (0, index_js_1.getOutput)(script, expanded);
        return new Command(expanded, output);
    }
    static async fromRawScriptAsync(rawScript) {
        const script = (0, utils_js_1.formatRawScript)(rawScript);
        if (!script) {
            throw new errors_js_1.EmptyCommandError();
        }
        const expanded = index_js_2.shell.fromShell(script);
        const output = await (0, index_js_1.getOutputAsync)(script, expanded);
        return new Command(expanded, output);
    }
}
exports.Command = Command;
class CorrectedCommand {
    script;
    sideEffect;
    priority;
    constructor(script, sideEffect, priority) {
        this.script = script;
        this.sideEffect = sideEffect;
        this.priority = priority;
    }
    equals(other) {
        return (other instanceof CorrectedCommand &&
            other.script === this.script &&
            other.sideEffect === this.sideEffect);
    }
    dedupKey() {
        // Pair script with sideEffect reference marker (null vs fn)
        return `${this.script}\0${this.sideEffect ? "fn" : "none"}`;
    }
    toString() {
        return `CorrectedCommand(script=${this.script}, sideEffect=${this.sideEffect ? "<fn>" : "null"}, priority=${this.priority})`;
    }
    getScript() {
        if (conf_js_1.settings.data.repeat) {
            const debugFlag = conf_js_1.settings.data.debug ? "--debug " : "";
            const repeatCmd = `${(0, utils_js_1.getAlias)()} --repeat ${debugFlag}--force-command ${index_js_2.shell.quote(this.script)}`;
            return index_js_2.shell.or_(this.script, repeatCmd);
        }
        return this.script;
    }
    run(oldCmd) {
        if (this.sideEffect) {
            void this.sideEffect(oldCmd, this.script);
        }
        if (conf_js_1.settings.data.alter_history) {
            index_js_2.shell.putToHistory(this.script);
        }
        const rt = (0, runtime_js_1.getRuntime)();
        (0, logs_js_1.debug)(`PYTHONIOENCODING: ${rt.getEnv().PYTHONIOENCODING ?? "!!not-set!!"}`);
        rt.writeStdout(this.getScript());
    }
    async runAsync(oldCmd) {
        if (this.sideEffect) {
            await this.sideEffect(oldCmd, this.script);
        }
        if (conf_js_1.settings.data.alter_history) {
            index_js_2.shell.putToHistory(this.script);
        }
        const rt = (0, runtime_js_1.getRuntime)();
        (0, logs_js_1.debug)(`PYTHONIOENCODING: ${rt.getEnv().PYTHONIOENCODING ?? "!!not-set!!"}`);
        rt.writeStdout(this.getScript());
    }
}
exports.CorrectedCommand = CorrectedCommand;
class Rule {
    name;
    match;
    getNewCommand;
    enabledDefaultSpec;
    sideEffect;
    priority;
    requiresOutput;
    constructor(def) {
        this.name = def.name;
        this.match = def.match;
        this.getNewCommand = def.getNewCommand;
        this.enabledDefaultSpec = def.enabledByDefault ?? true;
        this.sideEffect = def.sideEffect ?? null;
        this.priority = conf_js_1.settings.data.priority[def.name] ?? def.priority ?? constants_js_1.DEFAULT_PRIORITY;
        this.requiresOutput = def.requiresOutput ?? true;
    }
    get enabledByDefault() {
        return typeof this.enabledDefaultSpec === "function"
            ? this.enabledDefaultSpec()
            : this.enabledDefaultSpec;
    }
    get isEnabled() {
        const configured = conf_js_1.settings.data.rules;
        const excluded = conf_js_1.settings.data.exclude_rules;
        if (excluded.includes(this.name))
            return false;
        return (configured.includes(this.name) ||
            (this.enabledByDefault && configured.includes(constants_js_1.ALL_ENABLED)));
    }
    isMatch(command) {
        if (command.output === null && this.requiresOutput) {
            return false;
        }
        try {
            return (0, logs_js_1.debugTime)(`Trying rule: ${this.name};`, () => Boolean(this.match(command)));
        }
        catch (err) {
            (0, logs_js_1.ruleFailed)(this.name, err);
            return false;
        }
    }
    async isMatchAsync(command) {
        if (command.output === null && this.requiresOutput) {
            return false;
        }
        try {
            const start = Date.now();
            const res = await this.match(command);
            (0, logs_js_1.debug)(`Trying rule: ${this.name}; took: ${Date.now() - start}ms`);
            return Boolean(res);
        }
        catch (err) {
            (0, logs_js_1.ruleFailed)(this.name, err);
            return false;
        }
    }
    buildCorrected(raw) {
        if (raw === null || raw === undefined)
            return [];
        const list = Array.isArray(raw) ? raw : [raw];
        const out = [];
        for (let idx = 0; idx < list.length; idx++) {
            const script = list[idx];
            if (script) {
                out.push(new CorrectedCommand(script, this.sideEffect, (idx + 1) * this.priority));
            }
        }
        return out;
    }
    getCorrectedCommands(command) {
        const res = this.getNewCommand(command);
        if (res && typeof res.then === "function") {
            throw new Error(`Rule ${this.name} returned a Promise in sync mode; use getCorrectedCommandsAsync`);
        }
        return this.buildCorrected(res);
    }
    async getCorrectedCommandsAsync(command) {
        const res = await this.getNewCommand(command);
        return this.buildCorrected(res);
    }
}
exports.Rule = Rule;
//# sourceMappingURL=types.js.map