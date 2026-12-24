from __future__ import annotations

from ..specific.sudo import sudo_support
from ..types import Command
from ..utils import get_all_executables

priority = 4500
requires_output = False


@sudo_support
def match(command: Command) -> bool:
    parts = command.script_parts
    if not parts:
        return False
    first_part = parts[0]
    executables = get_all_executables()
    if "-" not in first_part or first_part in executables:
        return False
    cmd, _ = first_part.split("-", 1)
    return cmd in executables


@sudo_support
def get_new_command(command: Command) -> str:
    return command.script.replace("-", " ", 1)
