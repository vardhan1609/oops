/** Symbolic constants, key bindings, and default configuration for oops. */

export class GenConst {
  constructor(public readonly name: string) {}
  toString(): string {
    return `<const: ${this.name}>`;
  }
}

export const KEY_UP = new GenConst("↑");
export const KEY_DOWN = new GenConst("↓");
export const KEY_CTRL_C = new GenConst("Ctrl+C");
export const KEY_CTRL_N = new GenConst("Ctrl+N");
export const KEY_CTRL_P = new GenConst("Ctrl+P");

export const KEY_MAPPING: Record<string, GenConst> = {
  "\x0e": KEY_CTRL_N,
  "\x03": KEY_CTRL_C,
  "\x10": KEY_CTRL_P,
};

export const ACTION_SELECT = new GenConst("select");
export const ACTION_ABORT = new GenConst("abort");
export const ACTION_PREVIOUS = new GenConst("previous");
export const ACTION_NEXT = new GenConst("next");

export const ALL_ENABLED = new GenConst("All rules enabled");
export const DEFAULT_RULES: Array<string | GenConst> = [ALL_ENABLED];
export const DEFAULT_PRIORITY = 1000;
export const DEFAULT_ALIAS = "oops";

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

export function createDefaultSettings(): OopsSettingsData {
  return {
    alias: DEFAULT_ALIAS,
    rules: [ALL_ENABLED],
    exclude_rules: [],
    wait_command: 3,
    require_confirmation: true,
    no_colors: false,
    debug: false,
    priority: {},
    history_limit: null,
    alter_history: true,
    wait_slow_command: 15,
    slow_commands: ["lein", "react-native", "gradle", "./gradlew", "vagrant"],
    repeat: false,
    instant_mode: false,
    num_close_matches: 3,
    env: { LC_ALL: "C", LANG: "C", GIT_TRACE: "1" },
    excluded_search_path_prefixes: [],
    no_match_message: null,
  };
}

export const ENV_TO_ATTR: Record<string, keyof OopsSettingsData> = {
  OOPS_ALIAS: "alias",
  OOPS_RULES: "rules",
  OOPS_EXCLUDE_RULES: "exclude_rules",
  OOPS_WAIT_COMMAND: "wait_command",
  OOPS_REQUIRE_CONFIRMATION: "require_confirmation",
  OOPS_NO_COLORS: "no_colors",
  OOPS_DEBUG: "debug",
  OOPS_PRIORITY: "priority",
  OOPS_HISTORY_LIMIT: "history_limit",
  OOPS_ALTER_HISTORY: "alter_history",
  OOPS_WAIT_SLOW_COMMAND: "wait_slow_command",
  OOPS_SLOW_COMMANDS: "slow_commands",
  OOPS_REPEAT: "repeat",
  OOPS_INSTANT_MODE: "instant_mode",
  OOPS_NUM_CLOSE_MATCHES: "num_close_matches",
  OOPS_EXCLUDED_SEARCH_PATH_PREFIXES: "excluded_search_path_prefixes",
  OOPS_NO_MATCH_MESSAGE: "no_match_message",
};

export const ARGUMENT_PLACEHOLDER = "OOPS_ARGUMENT_PLACEHOLDER";
export const CONFIGURATION_TIMEOUT = 60;
export const USER_COMMAND_MARK = "\u200b".repeat(10);
export const LOG_SIZE_IN_BYTES = 1024 * 1024;
export const LOG_SIZE_TO_CLEAN = 10 * 1024;
export const DIFF_WITH_ALIAS = 0.5;
export const SHELL_LOGGER_SOCKET_ENV = "OOPS_SHELL_LOGGER_SOCKET";
export const LEGACY_SHELL_LOGGER_SOCKET_ENV = "SHELL_LOGGER_SOCKET";
export const SHELL_LOGGER_LIMIT = 5;
