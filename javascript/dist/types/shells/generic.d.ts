/** Base shell abstraction with POSIX command splitting and quoting. */
export interface ShellConfiguration {
    content: string;
    path: string;
    reload: string;
    canConfigureAutomatically: boolean;
}
/** Faithful shell-like splitter matching Python shlex basic/POSIX rules. */
export declare function shlexSplit(input: string): string[];
/** Faithful port of Python `shlex.quote`. */
export declare function shlexQuote(s: string): string;
export declare class GenericShell {
    readonly friendlyName: string;
    getAliases(): Record<string, string>;
    protected expandAliases(commandScript: string): string;
    fromShell(commandScript: string): string;
    toShell(commandScript: string): string;
    appAlias(aliasName: string): string;
    instantModeAlias(aliasName: string): string;
    protected getHistoryFileName(): string;
    protected getHistoryLine(_commandScript: string): string;
    protected scriptFromHistory(line: string): string;
    readonly getHistory: import("../utils.js").MemoizedFn<[], string[]>;
    and_(...commands: string[]): string;
    or_(...commands: string[]): string;
    howToConfigure(): ShellConfiguration | null;
    splitCommand(command: string): string[];
    quote(s: string): string;
    putToHistory(_command: string): void;
    getBuiltinCommands(): string[];
    protected getVersion(): string;
    info(): string;
    protected createShellConfiguration(content: string, configPath: string, reload: string): ShellConfiguration;
}
