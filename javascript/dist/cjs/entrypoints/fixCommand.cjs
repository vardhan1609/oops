"use strict";
/** Fix-command CLI orchestration. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRawCommand = getRawCommand;
exports.fixCommand = fixCommand;
const conf_js_1 = require("../conf.cjs");
const constants_js_1 = require("../constants.cjs");
const corrector_js_1 = require("../corrector.cjs");
const difflib_js_1 = require("../difflib.cjs");
const errors_js_1 = require("../errors.cjs");
const logs_js_1 = require("../logs.cjs");
const runtime_js_1 = require("../platform/runtime.cjs");
const types_js_1 = require("../types.cjs");
const ui_js_1 = require("../ui.cjs");
const utils_js_1 = require("../utils.cjs");
function getRawCommand(knownArgs) {
    if (knownArgs.forceCommand) {
        return [knownArgs.forceCommand];
    }
    const env = (0, runtime_js_1.getRuntime)().getEnv();
    const rawHistory = env.OOPS_HISTORY;
    if (!rawHistory) {
        return [...knownArgs.command];
    }
    const history = rawHistory.split("\n").reverse();
    const alias = (0, utils_js_1.getAlias)();
    const executables = new Set((0, corrector_js_1.getAllExecutables)());
    for (const cmd of history) {
        if (!cmd)
            continue;
        const diff = new difflib_js_1.SequenceMatcher(alias, cmd).ratio();
        if (diff < constants_js_1.DIFF_WITH_ALIAS || executables.has(cmd)) {
            return [cmd];
        }
    }
    return [];
}
async function fixCommand(knownArgs) {
    conf_js_1.settings.init(knownArgs);
    const start = Date.now();
    (0, logs_js_1.debug)(`Run with settings: ${JSON.stringify(conf_js_1.settings.data)}`);
    const rawCommand = getRawCommand(knownArgs);
    let command;
    try {
        command = await types_js_1.Command.fromRawScriptAsync(rawCommand);
    }
    catch (err) {
        if (err instanceof errors_js_1.EmptyCommandError) {
            (0, logs_js_1.debug)("Empty command, nothing to do");
            (0, logs_js_1.debug)(`Total took: ${Date.now() - start}ms`);
            return 0;
        }
        throw err;
    }
    const correctedCommands = await (0, corrector_js_1.getCorrectedCommandsAsync)(command);
    const selected = await (0, ui_js_1.selectCommand)(correctedCommands);
    if (selected) {
        await selected.runAsync(command);
        (0, logs_js_1.debug)(`Total took: ${Date.now() - start}ms`);
        return 0;
    }
    (0, logs_js_1.debug)(`Total took: ${Date.now() - start}ms`);
    return 1;
}
//# sourceMappingURL=fixCommand.js.map