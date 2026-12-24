/** Shared helpers for bundled TypeScript rules. */
import type { Command } from "../types.js";
export declare function runCommandLines(args: string[], opts?: {
    useStderr?: boolean;
    timeoutMs?: number;
}): string[];
export declare function removeExtractedFiles(names: string[]): void;
export declare function cdFailureMatch(command: Command): boolean;
export declare function gitRmCachedOrForce(command: Command): string[];
export declare function expandUserHome(p: string): string;
export declare const getValidHistoryWithoutCurrent: import("../utils.js").MemoizedFn<[command: Command], string[]>;
export declare function pythonSubstrLines(output: string | null): string;
