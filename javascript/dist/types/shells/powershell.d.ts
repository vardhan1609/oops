/** Windows PowerShell / pwsh adapter. */
import { GenericShell, type ShellConfiguration } from "./generic.js";
export declare class PowershellShell extends GenericShell {
    readonly friendlyName = "PowerShell";
    appAlias(aliasName: string): string;
    and_(...commands: string[]): string;
    howToConfigure(): ShellConfiguration;
    protected getVersion(): string;
}
