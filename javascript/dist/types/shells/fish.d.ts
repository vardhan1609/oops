/** Fish shell adapter. */
import { GenericShell, type ShellConfiguration } from "./generic.js";
export declare class FishShell extends GenericShell {
    readonly friendlyName = "Fish Shell";
    private getOverriddenAliases;
    appAlias(aliasName: string): string;
    getAliases(): Record<string, string>;
    protected expandAliases(commandScript: string): string;
    protected getHistoryFileName(): string;
    protected getHistoryLine(commandScript: string): string;
    protected scriptFromHistory(line: string): string;
    and_(...commands: string[]): string;
    or_(...commands: string[]): string;
    howToConfigure(): ShellConfiguration;
    protected getVersion(): string;
    putToHistory(commandScript: string): void;
}
