from __future__ import annotations

import os
import re

from ..specific.brew import brew_available, get_brew_path_prefix
from ..types import Command
from ..utils import get_closest, replace_command

BREW_CMD_PATH = "/Homebrew/Library/Homebrew/cmd"
TAP_PATH = "/Homebrew/Library/Taps"
TAP_CMD_PATH = "/%s/%s/cmd"

enabled_by_default = brew_available


def _get_brew_commands(brew_path_prefix: str) -> list[str]:
    brew_cmd_path = brew_path_prefix + BREW_CMD_PATH
    if not os.path.isdir(brew_cmd_path):
        alt = os.path.join(brew_path_prefix, "Library", "Homebrew", "cmd")
        if os.path.isdir(alt):
            brew_cmd_path = alt
    return [
        name[:-3]
        for name in os.listdir(brew_cmd_path)
        if name.endswith((".rb", ".sh"))
    ]


def _get_directory_names_only(path: str) -> list[str]:
    return [d for d in os.listdir(path) if os.path.isdir(os.path.join(path, d))]


def _is_brew_tap_cmd_naming(name: str) -> bool:
    return name.startswith("brew-") and name.endswith(".rb")


def _get_brew_tap_specific_commands(brew_path_prefix: str) -> list[str]:
    commands: list[str] = []
    brew_taps_path = brew_path_prefix + TAP_PATH
    if not os.path.isdir(brew_taps_path):
        alt = os.path.join(brew_path_prefix, "Library", "Taps")
        if os.path.isdir(alt):
            brew_taps_path = alt
        else:
            return commands

    for user in _get_directory_names_only(brew_taps_path):
        taps = _get_directory_names_only(os.path.join(brew_taps_path, user))
        for tap in (t for t in taps if t.startswith("homebrew-")):
            tap_cmd_path = brew_taps_path + TAP_CMD_PATH % (user, tap)
            if os.path.isdir(tap_cmd_path):
                commands.extend(
                    name.replace("brew-", "").replace(".rb", "")
                    for name in os.listdir(tap_cmd_path)
                    if _is_brew_tap_cmd_naming(name)
                )
    return commands


def _brew_commands() -> list[str]:
    brew_path_prefix = get_brew_path_prefix()
    if brew_path_prefix:
        try:
            return _get_brew_commands(brew_path_prefix) + _get_brew_tap_specific_commands(
                brew_path_prefix
            )
        except OSError:
            pass

    return [
        "info", "home", "options", "install", "uninstall",
        "search", "list", "update", "upgrade", "pin", "unpin",
        "doctor", "create", "edit", "cask",
    ]


def match(command: Command) -> bool:
    output = command.output or ""
    if "brew" in command.script and "Unknown command" in output:
        found = re.findall(r"Error: Unknown command: ([a-z]+)", output)
        if found:
            return bool(get_closest(found[0], _brew_commands()))
    return False


def get_new_command(command: Command) -> list[str]:
    broken_cmd = re.findall(r"Error: Unknown command: ([a-z]+)", command.output or "")[0]
    return replace_command(command, broken_cmd, _brew_commands())
