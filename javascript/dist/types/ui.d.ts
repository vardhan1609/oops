/** Interactive command selector UI and keyboard action mapping. */
import { GenConst } from "./constants.js";
import type { CorrectedCommand } from "./types.js";
export declare function mapKeyToAction(rawKey: string | GenConst): GenConst | null;
export declare class CommandSelector {
    private readonly commands;
    private index;
    constructor(commands: Iterable<CorrectedCommand>);
    next(): void;
    previous(): void;
    get value(): CorrectedCommand;
}
export declare function getNoMatchMessage(): string;
export declare function selectCommand(correctedCommands: Iterable<CorrectedCommand>): Promise<CorrectedCommand | null>;
