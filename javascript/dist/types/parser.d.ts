/** CLI argument parser supporting placeholder separation and conflicting flags. */
export interface ParsedArgs {
    version: boolean;
    alias: string | null;
    shellLogger: string | null;
    enableExperimentalInstantMode: boolean;
    help: boolean;
    yes: boolean;
    repeat: boolean;
    debug: boolean;
    forceCommand: string | null;
    command: string[];
}
export declare class Parser {
    prepareArguments(argv: string[]): string[];
    parse(argv: string[]): ParsedArgs;
    printUsage(): void;
    printHelp(): void;
}
