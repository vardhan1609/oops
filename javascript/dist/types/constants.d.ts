/** Symbolic constants, key bindings, and default configuration for oops. */
export declare class GenConst {
    readonly name: string;
    constructor(name: string);
    toString(): string;
}
export declare const KEY_UP: GenConst;
export declare const KEY_DOWN: GenConst;
export declare const KEY_CTRL_C: GenConst;
export declare const KEY_CTRL_N: GenConst;
export declare const KEY_CTRL_P: GenConst;
export declare const KEY_MAPPING: Record<string, GenConst>;
export declare const ACTION_SELECT: GenConst;
export declare const ACTION_ABORT: GenConst;
export declare const ACTION_PREVIOUS: GenConst;
export declare const ACTION_NEXT: GenConst;
export declare const ALL_ENABLED: GenConst;
export declare const DEFAULT_RULES: Array<string | GenConst>;
export declare const DEFAULT_PRIORITY = 1000;
export declare const DEFAULT_ALIAS = "oops";
export interface OopsSettingsData {
    alias: string;
    rules: Array<string | GenConst>;
    exclude_rules: string[];
    wait_command: number;
    require_confirmation: boolean;
    no_colors: boolean;
    debug: boolean;
    priority: Record<string, number>;
    history_limit: number | null;
    alter_history: boolean;
    wait_slow_command: number;
    slow_commands: string[];
    repeat: boolean;
    instant_mode: boolean;
    num_close_matches: number;
    env: Record<string, string>;
    excluded_search_path_prefixes: string[];
    no_match_message: string | null;
    fixlinecmd?: string;
    fixcolcmd?: string | null;
    [key: string]: unknown;
}
export declare function createDefaultSettings(): OopsSettingsData;
export declare const ENV_TO_ATTR: Record<string, keyof OopsSettingsData>;
export declare const ARGUMENT_PLACEHOLDER = "OOPS_ARGUMENT_PLACEHOLDER";
export declare const CONFIGURATION_TIMEOUT = 60;
export declare const USER_COMMAND_MARK: string;
export declare const LOG_SIZE_IN_BYTES: number;
export declare const LOG_SIZE_TO_CLEAN: number;
export declare const DIFF_WITH_ALIAS = 0.5;
export declare const SHELL_LOGGER_SOCKET_ENV = "OOPS_SHELL_LOGGER_SOCKET";
export declare const LEGACY_SHELL_LOGGER_SOCKET_ENV = "SHELL_LOGGER_SOCKET";
export declare const SHELL_LOGGER_LIMIT = 5;
