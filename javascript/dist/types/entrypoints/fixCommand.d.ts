/** Fix-command CLI orchestration. */
import type { ParsedArgs } from "../parser.js";
export declare function getRawCommand(knownArgs: ParsedArgs): string[];
export declare function fixCommand(knownArgs: ParsedArgs): Promise<number>;
