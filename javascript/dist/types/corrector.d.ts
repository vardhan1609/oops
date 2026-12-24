/** Corrector engine: rule loading, deduplication, and sync/async matching. */
import { Command, CorrectedCommand, Rule, type RuleDefinition } from "./types.js";
export declare function registerCustomRules(defs: RuleDefinition[]): void;
export declare function getRules(customDefs?: RuleDefinition[]): Rule[];
export declare function organizeCommands(commands: Iterable<CorrectedCommand>): CorrectedCommand[];
export declare function getCorrectedCommands(command: Command, rules?: Rule[]): CorrectedCommand[];
export declare function getCorrectedCommandsAsync(command: Command, rules?: Rule[]): Promise<CorrectedCommand[]>;
export declare class Corrector {
    private readonly customRules?;
    constructor(customRules?: Rule[] | undefined);
    getRules(): Rule[];
    getCorrectedCommands(command: Command): CorrectedCommand[];
}
export declare class AsyncCorrector {
    private readonly customRules?;
    constructor(customRules?: Rule[] | undefined);
    getRules(): Rule[];
    getCorrectedCommands(command: Command): Promise<CorrectedCommand[]>;
}
export declare function getAllExecutables(): string[];
