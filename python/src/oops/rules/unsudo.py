from __future__ import annotations

from ..types import Command

patterns = ["you cannot perform this operation as root"]


def match(command: Command) -> bool:
    parts = command.script_parts
    if parts and parts[0] != "sudo":
        return False
    output = (command.output or "").lower()
    return any(pattern in output for pattern in patterns)


def get_new_command(command: Command) -> str:
    return " ".join(command.script_parts[1:])
