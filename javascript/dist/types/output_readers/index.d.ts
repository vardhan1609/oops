/** Output readers (rerun sync/async, instant log reader, Unix socket shell logger). */
export declare function rerunGetOutput(script: string, expanded: string): string | null;
export declare function rerunGetOutputAsync(script: string, expanded: string): Promise<string | null>;
export declare function groupLogByCalls(logLines: string[], ps1: string): Array<[string, string[]]>;
export declare function getScriptGroupLines(groups: Array<[string, string[]]>, script: string): string[];
export declare function readLogGetOutput(script: string): string | null;
export declare function isShellLoggerAvailable(): boolean;
export declare function shellLoggerGetOutput(script: string): string | null;
export declare function getOutput(script: string, expanded: string): string | null;
export declare function getOutputAsync(script: string, expanded: string): Promise<string | null>;
export { renderTerminalLines } from "./ansi.js";
