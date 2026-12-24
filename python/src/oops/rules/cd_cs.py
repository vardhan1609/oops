from __future__ import annotations

from ..types import Command

priority = 900


def match(command: Command) -> bool:
    return bool(command.script_parts and command.script_parts[0] == "cs")


def get_new_command(command: Command) -> str:
    return "cd" + command.script[2:]
