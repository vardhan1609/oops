from __future__ import annotations

import re

from ..specific.ros import ROS2_SUBCOMMANDS, ROS2_TOP_COMMANDS, ROS2_VERB_SHORTCUTS
from ..types import Command
from ..utils import for_app, replace_argument, replace_command

_INVALID_CHOICE_RE = re.compile(r"invalid choice: '([^']+)' \(choose from ([^)]+)\)")


@for_app("ros2", at_least=1)
def match(command: Command) -> bool:
    output = command.output or ""
    lower = output.lower()
    parts = command.script_parts

    if _INVALID_CHOICE_RE.search(output):
        return True
    if "unrecognized arguments:" in lower and any(f in parts[1:] for f in ("-v", "--list")):
        return True
    if "usage: ros2" in output and (
        "invalid choice" in lower
        or (len(parts) >= 2 and parts[1] in ("msg", "srv", "version"))
        or (
            len(parts) >= 3
            and parts[1] in ROS2_SUBCOMMANDS
            and parts[2] not in ROS2_SUBCOMMANDS[parts[1]]
            and not parts[2].startswith("-")
        )
    ):
        return True
    return False


def get_new_command(command: Command) -> list[str]:
    parts = command.script_parts
    output = command.output or ""
    lower = output.lower()

    if "-v" in parts[1:] and "unrecognized arguments: -v" in lower:
        return [replace_argument(command.script, "-v", "--version")]
    if "--list" in parts[1:] and "unrecognized arguments: --list" in lower:
        return [replace_argument(command.script, "--list", "list")]
    if len(parts) >= 2 and parts[1] == "version" and "invalid choice" in lower:
        return [replace_argument(command.script, "version", "--version")]

    matched = _INVALID_CHOICE_RE.search(output)
    if matched:
        broken = matched.group(1)
        choices = [c.strip().strip("'\"") for c in matched.group(2).split(",") if c.strip()]
        shortcut = ROS2_VERB_SHORTCUTS.get(broken)
        if shortcut and shortcut in choices:
            return [replace_argument(command.script, broken, shortcut)]
        return replace_command(command, broken, choices)

    if len(parts) >= 2 and parts[1] in ("msg", "srv"):
        return [replace_argument(command.script, parts[1], "interface")]

    if len(parts) >= 3 and parts[1] in ROS2_SUBCOMMANDS:
        broken = parts[2]
        verbs = ROS2_SUBCOMMANDS[parts[1]]
        shortcut = ROS2_VERB_SHORTCUTS.get(broken)
        if shortcut and shortcut in verbs:
            return [replace_argument(command.script, broken, shortcut)]
        return replace_command(command, broken, verbs)

    if len(parts) >= 2:
        return replace_command(command, parts[1], ROS2_TOP_COMMANDS)
    return []
