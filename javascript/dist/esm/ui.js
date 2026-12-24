/** Interactive command selector UI and keyboard action mapping. */
import { settings } from "./conf.js";
import { ACTION_ABORT, ACTION_NEXT, ACTION_PREVIOUS, ACTION_SELECT, KEY_CTRL_C, KEY_CTRL_N, KEY_CTRL_P, KEY_DOWN, KEY_MAPPING, KEY_UP, } from "./constants.js";
import { NoRuleMatchedError } from "./errors.js";
import { confirmText, failed, showCorrectedCommand } from "./logs.js";
import { getRuntime } from "./platform/runtime.js";
import { getAlias } from "./utils.js";
export function mapKeyToAction(rawKey) {
    let key = rawKey;
    if (typeof rawKey === "string") {
        if (rawKey in KEY_MAPPING) {
            key = KEY_MAPPING[rawKey];
        }
        else if (rawKey === "\x1b[A") {
            key = KEY_UP;
        }
        else if (rawKey === "\x1b[B") {
            key = KEY_DOWN;
        }
    }
    if (key === KEY_UP || key === KEY_CTRL_N || key === "k" || key === "e")
        return ACTION_PREVIOUS;
    if (key === KEY_DOWN || key === KEY_CTRL_P || key === "j" || key === "n")
        return ACTION_NEXT;
    if (key === KEY_CTRL_C || key === "q")
        return ACTION_ABORT;
    if (key === "\n" || key === "\r")
        return ACTION_SELECT;
    return null;
}
export class CommandSelector {
    commands;
    index = 0;
    constructor(commands) {
        this.commands = Array.from(commands);
        if (this.commands.length === 0) {
            throw new NoRuleMatchedError();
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
export function getNoMatchMessage() {
    const custom = settings.data.no_match_message;
    if (custom)
        return custom;
    return getAlias() === "oops" ? "Oops! No matching fix found" : "Nothing found";
}
export async function selectCommand(correctedCommands) {
    let selector;
    try {
        selector = new CommandSelector(correctedCommands);
    }
    catch (err) {
        if (err instanceof NoRuleMatchedError) {
            failed(getNoMatchMessage());
            return null;
        }
        throw err;
    }
    if (!settings.data.require_confirmation) {
        showCorrectedCommand(selector.value);
        return selector.value;
    }
    const rt = getRuntime();
    confirmText(selector.value);
    if (!rt.readKey) {
        rt.writeStderr("\n");
        return selector.value;
    }
    while (true) {
        const rawKey = await rt.readKey();
        const action = mapKeyToAction(rawKey);
        if (action === ACTION_SELECT) {
            rt.writeStderr("\n");
            return selector.value;
        }
        if (action === ACTION_ABORT) {
            failed("\nAborted");
            return null;
        }
        if (action === ACTION_PREVIOUS) {
            selector.previous();
            confirmText(selector.value);
        }
        else if (action === ACTION_NEXT) {
            selector.next();
            confirmText(selector.value);
        }
    }
}
//# sourceMappingURL=ui.js.map