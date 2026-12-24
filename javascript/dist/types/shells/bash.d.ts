/** Bash shell adapter. */
import { GenericShell, type ShellConfiguration } from "./generic.js";
export declare class BashShell extends GenericShell {
    readonly friendlyName = "Bash";
    appAlias(aliasName: string): string;
    instantModeAlias(aliasName: string): string;
    private parseAlias;
    readonly getAliases: import("../utils.js").MemoizedFn<[], Record<string, string>>;
    protected getHistoryFileName(): string;
    protected getHistoryLine(commandScript: string): string;
    howToConfigure(): ShellConfiguration;
    protected getVersion(): string;
}
