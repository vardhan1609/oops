/** Core domain models: Command, Rule, and CorrectedCommand. */
export type SideEffectFn = (oldCmd: Command, fixedScript: string) => void | Promise<void>;
export type MatchFn = (cmd: Command) => boolean | Promise<boolean>;
export type GetNewCommandFn = (cmd: Command) => string | string[] | null | Promise<string | string[] | null>;
export interface RuleDefinition {
    name: string;
    match: MatchFn;
    getNewCommand: GetNewCommandFn;
    enabledByDefault?: boolean | (() => boolean);
    sideEffect?: SideEffectFn | null;
    priority?: number;
    requiresOutput?: boolean;
}
export declare class Command {
    readonly script: string;
    readonly output: string | null;
    private cachedParts;
    constructor(script: string, output: string | null);
    get stdout(): string | null;
    get stderr(): string | null;
    get scriptParts(): string[];
    equals(other: unknown): boolean;
    toString(): string;
    update(patch: {
        script?: string;
        output?: string | null;
    }): Command;
    static fromRawScript(rawScript: string[]): Command;
    static fromRawScriptAsync(rawScript: string[]): Promise<Command>;
}
export declare class CorrectedCommand {
    readonly script: string;
    readonly sideEffect: SideEffectFn | null;
    readonly priority: number;
    constructor(script: string, sideEffect: SideEffectFn | null, priority: number);
    equals(other: unknown): boolean;
    dedupKey(): string;
    toString(): string;
    getScript(): string;
    run(oldCmd: Command): void;
    runAsync(oldCmd: Command): Promise<void>;
}
export declare class Rule {
    readonly name: string;
    readonly match: MatchFn;
    readonly getNewCommand: GetNewCommandFn;
    private readonly enabledDefaultSpec;
    readonly sideEffect: SideEffectFn | null;
    readonly priority: number;
    readonly requiresOutput: boolean;
    constructor(def: RuleDefinition);
    get enabledByDefault(): boolean;
    get isEnabled(): boolean;
    isMatch(command: Command): boolean;
    isMatchAsync(command: Command): Promise<boolean>;
    private buildCorrected;
    getCorrectedCommands(command: Command): CorrectedCommand[];
    getCorrectedCommandsAsync(command: Command): Promise<CorrectedCommand[]>;
}
