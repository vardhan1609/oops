from __future__ import annotations

from ..types import Command

priority = 900


def match(command: Command) -> bool:
    parts = command.script_parts
    return len(parts) >= 2 and parts[0] == parts[1]


def get_new_command(command: Command) -> str:
    return " ".join(command.script_parts[1:])
