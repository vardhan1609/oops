"use strict";
/** Interactive command selector UI and keyboard action mapping. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.CommandSelector = void 0;
exports.mapKeyToAction = mapKeyToAction;
exports.getNoMatchMessage = getNoMatchMessage;
exports.selectCommand = selectCommand;
const conf_js_1 = require("./conf.cjs");
const constants_js_1 = require("./constants.cjs");
const errors_js_1 = require("./errors.cjs");
const logs_js_1 = require("./logs.cjs");
const runtime_js_1 = require("./platform/runtime.cjs");
const utils_js_1 = require("./utils.cjs");
function mapKeyToAction(rawKey) {
    let key = rawKey;
    if (typeof rawKey === "string") {
        if (rawKey in constants_js_1.KEY_MAPPING) {
            key = constants_js_1.KEY_MAPPING[rawKey];
        }
        else if (rawKey === "\x1b[A") {
            key = constants_js_1.KEY_UP;
        }
        else if (rawKey === "\x1b[B") {
            key = constants_js_1.KEY_DOWN;
        }
    }
    if (key === constants_js_1.KEY_UP || key === constants_js_1.KEY_CTRL_N || key === "k" || key === "e")
        return constants_js_1.ACTION_PREVIOUS;
    if (key === constants_js_1.KEY_DOWN || key === constants_js_1.KEY_CTRL_P || key === "j" || key === "n")
        return constants_js_1.ACTION_NEXT;
    if (key === constants_js_1.KEY_CTRL_C || key === "q")
        return constants_js_1.ACTION_ABORT;
    if (key === "\n" || key === "\r")
        return constants_js_1.ACTION_SELECT;
    return null;
}
class CommandSelector {
    commands;
    index = 0;
    constructor(commands) {
        this.commands = Array.from(commands);
        if (this.commands.length === 0) {
            throw new errors_js_1.NoRuleMatchedError();
        }
    }
    next() {
        this.index = (this.index + 1) % this.commands.length;
    }
    previous() {
        this.index = (this.index - 1 + this.commands.length) % this.commands.length;
    }
    get value() {
        return this.commands[this.index];
    }
}
exports.CommandSelector = CommandSelector;
function getNoMatchMessage() {
    const custom = conf_js_1.settings.data.no_match_message;
    if (custom)
        return custom;
    return (0, utils_js_1.getAlias)() === "oops" ? "Oops! No matching fix found" : "Nothing found";
}
async function selectCommand(correctedCommands) {
    let selector;
    try {
        selector = new CommandSelector(correctedCommands);
    }
    catch (err) {
        if (err instanceof errors_js_1.NoRuleMatchedError) {
            (0, logs_js_1.failed)(getNoMatchMessage());
            return null;
        }
        throw err;
    }
    if (!conf_js_1.settings.data.require_confirmation) {
        (0, logs_js_1.showCorrectedCommand)(selector.value);
        return selector.value;
    }
    const rt = (0, runtime_js_1.getRuntime)();
    (0, logs_js_1.confirmText)(selector.value);
    if (!rt.readKey) {
        rt.writeStderr("\n");
        return selector.value;
    }
    while (true) {
        const rawKey = await rt.readKey();
        const action = mapKeyToAction(rawKey);
        if (action === constants_js_1.ACTION_SELECT) {
            rt.writeStderr("\n");
            return selector.value;
        }
        if (action === constants_js_1.ACTION_ABORT) {
            (0, logs_js_1.failed)("\nAborted");
            return null;
        }
        if (action === constants_js_1.ACTION_PREVIOUS) {
            selector.previous();
            (0, logs_js_1.confirmText)(selector.value);
        }
        else if (action === constants_js_1.ACTION_NEXT) {
            selector.next();
            (0, logs_js_1.confirmText)(selector.value);
        }
    }
}
//# sourceMappingURL=ui.js.map