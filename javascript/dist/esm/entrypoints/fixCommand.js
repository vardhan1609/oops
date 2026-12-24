/** Fix-command CLI orchestration. */
import { settings } from "../conf.js";
import { DIFF_WITH_ALIAS } from "../constants.js";
import { getAllExecutables, getCorrectedCommandsAsync } from "../corrector.js";
import { SequenceMatcher } from "../difflib.js";
import { EmptyCommandError } from "../errors.js";
import { debug } from "../logs.js";
import { getRuntime } from "../platform/runtime.js";
import { Command } from "../types.js";
import { selectCommand } from "../ui.js";
import { getAlias } from "../utils.js";
export function getRawCommand(knownArgs) {
    if (knownArgs.forceCommand) {
        return [knownArgs.forceCommand];
    }
    const env = getRuntime().getEnv();
    const rawHistory = env.OOPS_HISTORY;
    if (!rawHistory) {
        return [...knownArgs.command];
    }
    const history = rawHistory.split("\n").reverse();
    const alias = getAlias();
    const executables = new Set(getAllExecutables());
    for (const cmd of history) {
        if (!cmd)
            continue;
        const diff = new SequenceMatcher(alias, cmd).ratio();
        if (diff < DIFF_WITH_ALIAS || executables.has(cmd)) {
            return [cmd];
        }
    }
    return [];
}
export async function fixCommand(knownArgs) {
    settings.init(knownArgs);
    const start = Date.now();
    debug(`Run with settings: ${JSON.stringify(settings.data)}`);
    const rawCommand = getRawCommand(knownArgs);
    let command;
    try {
        command = await Command.fromRawScriptAsync(rawCommand);
    }
    catch (err) {
        if (err instanceof EmptyCommandError) {
            debug("Empty command, nothing to do");
            debug(`Total took: ${Date.now() - start}ms`);
            return 0;
        }
        throw err;
    }
    const correctedCommands = await getCorrectedCommandsAsync(command);
    const selected = await selectCommand(correctedCommands);
    if (selected) {
        await selected.runAsync(command);
        debug(`Total took: ${Date.now() - start}ms`);
        return 0;
    }
    debug(`Total took: ${Date.now() - start}ms`);
    return 1;
}
//# sourceMappingURL=fixCommand.js.map