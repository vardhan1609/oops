"""Constants and default configuration definitions for oops."""

from __future__ import annotations

from typing import Any


class _GenConst:
    """Symbolic sentinel constant with readable repr and copy-safe equality."""

    def __init__(self, name: str) -> None:
        self._name = name

    def __repr__(self) -> str:
        return f"<const: {self._name}>"

    def __eq__(self, other: object) -> bool:
        return isinstance(other, _GenConst) and self._name == other._name

    def __hash__(self) -> int:
        return hash(self._name)

    def __deepcopy__(self, memo: dict[int, object]) -> _GenConst:
        return self


KEY_UP = _GenConst("↑")
KEY_DOWN = _GenConst("↓")
KEY_CTRL_C = _GenConst("Ctrl+C")
KEY_CTRL_N = _GenConst("Ctrl+N")
KEY_CTRL_P = _GenConst("Ctrl+P")

KEY_MAPPING: dict[str, _GenConst] = {
    "\x0e": KEY_CTRL_N,
    "\x03": KEY_CTRL_C,
    "\x10": KEY_CTRL_P,
}

ACTION_SELECT = _GenConst("select")
ACTION_ABORT = _GenConst("abort")
ACTION_PREVIOUS = _GenConst("previous")
ACTION_NEXT = _GenConst("next")

ALL_ENABLED = _GenConst("All rules enabled")
DEFAULT_RULES: list[Any] = [ALL_ENABLED]
DEFAULT_PRIORITY = 1000
DEFAULT_ALIAS = "oops"

DEFAULT_SETTINGS: dict[str, Any] = {
    "alias": DEFAULT_ALIAS,
    "rules": DEFAULT_RULES,
    "exclude_rules": [],
    "wait_command": 3,
    "require_confirmation": True,
    "no_colors": False,
    "debug": False,
    "priority": {},
    "history_limit": None,
    "alter_history": True,
    "wait_slow_command": 15,
    "slow_commands": ["lein", "react-native", "gradle", "./gradlew", "vagrant"],
    "repeat": False,
    "instant_mode": False,
    "num_close_matches": 3,
    "env": {"LC_ALL": "C", "LANG": "C", "GIT_TRACE": "1"},
    "excluded_search_path_prefixes": [],
    "no_match_message": None,
}

ENV_TO_ATTR: dict[str, str] = {
    "OOPS_ALIAS": "alias",
    "OOPS_RULES": "rules",
    "OOPS_EXCLUDE_RULES": "exclude_rules",
    "OOPS_WAIT_COMMAND": "wait_command",
    "OOPS_REQUIRE_CONFIRMATION": "require_confirmation",
    "OOPS_NO_COLORS": "no_colors",
    "OOPS_DEBUG": "debug",
    "OOPS_PRIORITY": "priority",
    "OOPS_HISTORY_LIMIT": "history_limit",
    "OOPS_ALTER_HISTORY": "alter_history",
    "OOPS_WAIT_SLOW_COMMAND": "wait_slow_command",
    "OOPS_SLOW_COMMANDS": "slow_commands",
    "OOPS_REPEAT": "repeat",
    "OOPS_INSTANT_MODE": "instant_mode",
    "OOPS_NUM_CLOSE_MATCHES": "num_close_matches",
    "OOPS_EXCLUDED_SEARCH_PATH_PREFIXES": "excluded_search_path_prefixes",
    "OOPS_NO_MATCH_MESSAGE": "no_match_message",
}

SETTINGS_HEADER = """# oops settings file
#
# Customize your default alias and rules here (or use settings.json / settings.toml):
#
# alias = "oops"
# rules = ["cd_parent", "git_push", "python_command", "sudo"]
#
"""

ARGUMENT_PLACEHOLDER = "OOPS_ARGUMENT_PLACEHOLDER"

CONFIGURATION_TIMEOUT = 60

USER_COMMAND_MARK = "\u200b" * 10

LOG_SIZE_IN_BYTES = 1024 * 1024
LOG_SIZE_TO_CLEAN = 10 * 1024

DIFF_WITH_ALIAS = 0.5

SHELL_LOGGER_SOCKET_ENV = "OOPS_SHELL_LOGGER_SOCKET"
LEGACY_SHELL_LOGGER_SOCKET_ENV = "SHELL_LOGGER_SOCKET"

SHELL_LOGGER_LIMIT = 5
