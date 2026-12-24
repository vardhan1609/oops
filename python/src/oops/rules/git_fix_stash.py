from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ..utils import get_closest, replace_argument

stash_commands = ("apply", "branch", "clear", "drop", "list", "pop", "save", "show")


@git_support
def match(command: Command) -> bool:
    parts = command.script_parts
    return len(parts) > 1 and parts[1] == "stash" and "usage:" in (command.output or "")


@git_support
def get_new_command(command: Command) -> str:
    parts = command.script_parts
    if len(parts) > 2:
        stash_cmd = parts[2]
        fixed = get_closest(stash_cmd, stash_commands, fallback_to_first=False)
        if fixed is not None:
            return replace_argument(command.script, stash_cmd, fixed)
    parts.insert(2, "save")
    return " ".join(parts)
