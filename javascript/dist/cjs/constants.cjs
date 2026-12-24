"use strict";
/** Symbolic constants, key bindings, and default configuration for oops. */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SHELL_LOGGER_LIMIT = exports.LEGACY_SHELL_LOGGER_SOCKET_ENV = exports.SHELL_LOGGER_SOCKET_ENV = exports.DIFF_WITH_ALIAS = exports.LOG_SIZE_TO_CLEAN = exports.LOG_SIZE_IN_BYTES = exports.USER_COMMAND_MARK = exports.CONFIGURATION_TIMEOUT = exports.ARGUMENT_PLACEHOLDER = exports.ENV_TO_ATTR = exports.DEFAULT_ALIAS = exports.DEFAULT_PRIORITY = exports.DEFAULT_RULES = exports.ALL_ENABLED = exports.ACTION_NEXT = exports.ACTION_PREVIOUS = exports.ACTION_ABORT = exports.ACTION_SELECT = exports.KEY_MAPPING = exports.KEY_CTRL_P = exports.KEY_CTRL_N = exports.KEY_CTRL_C = exports.KEY_DOWN = exports.KEY_UP = exports.GenConst = void 0;
exports.createDefaultSettings = createDefaultSettings;
class GenConst {
    name;
    constructor(name) {
        this.name = name;
    }
    toString() {
        return `<const: ${this.name}>`;
    }
}
exports.GenConst = GenConst;
exports.KEY_UP = new GenConst("↑");
exports.KEY_DOWN = new GenConst("↓");
exports.KEY_CTRL_C = new GenConst("Ctrl+C");
exports.KEY_CTRL_N = new GenConst("Ctrl+N");
exports.KEY_CTRL_P = new GenConst("Ctrl+P");
exports.KEY_MAPPING = {
    "\x0e": exports.KEY_CTRL_N,
    "\x03": exports.KEY_CTRL_C,
    "\x10": exports.KEY_CTRL_P,
};
exports.ACTION_SELECT = new GenConst("select");
exports.ACTION_ABORT = new GenConst("abort");
exports.ACTION_PREVIOUS = new GenConst("previous");
exports.ACTION_NEXT = new GenConst("next");
exports.ALL_ENABLED = new GenConst("All rules enabled");
exports.DEFAULT_RULES = [exports.ALL_ENABLED];
exports.DEFAULT_PRIORITY = 1000;
exports.DEFAULT_ALIAS = "oops";
function createDefaultSettings() {
    return {
        alias: exports.DEFAULT_ALIAS,
        rules: [exports.ALL_ENABLED],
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
exports.ENV_TO_ATTR = {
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
exports.ARGUMENT_PLACEHOLDER = "OOPS_ARGUMENT_PLACEHOLDER";
exports.CONFIGURATION_TIMEOUT = 60;
exports.USER_COMMAND_MARK = "\u200b".repeat(10);
exports.LOG_SIZE_IN_BYTES = 1024 * 1024;
exports.LOG_SIZE_TO_CLEAN = 10 * 1024;
exports.DIFF_WITH_ALIAS = 0.5;
exports.SHELL_LOGGER_SOCKET_ENV = "OOPS_SHELL_LOGGER_SOCKET";
exports.LEGACY_SHELL_LOGGER_SOCKET_ENV = "SHELL_LOGGER_SOCKET";
exports.SHELL_LOGGER_LIMIT = 5;
//# sourceMappingURL=constants.js.map