/** Tcsh / Csh shell adapter. */
import { GenericShell, type ShellConfiguration } from "./generic.js";
export declare class TcshShell extends GenericShell {
    readonly friendlyName = "Tcsh";
    appAlias(aliasName: string): string;
    private parseAlias;
    readonly getAliases: import("../utils.js").MemoizedFn<[], Record<string, string>>;
    protected getHistoryFileName(): string;
    protected getHistoryLine(commandScript: string): string;
    howToConfigure(): ShellConfiguration;
    protected getVersion(): string;
}
