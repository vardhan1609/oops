/** Zsh shell adapter. */
import { GenericShell, type ShellConfiguration } from "./generic.js";
export declare class ZshShell extends GenericShell {
    readonly friendlyName = "ZSH";
    appAlias(aliasName: string): string;
    instantModeAlias(aliasName: string): string;
    private parseAlias;
    readonly getAliases: import("../utils.js").MemoizedFn<[], Record<string, string>>;
    protected getHistoryFileName(): string;
    protected getHistoryLine(commandScript: string): string;
    protected scriptFromHistory(line: string): string;
    howToConfigure(): ShellConfiguration;
    protected getVersion(): string;
}
