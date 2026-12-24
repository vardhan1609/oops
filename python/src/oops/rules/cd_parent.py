from __future__ import annotations

from ..types import Command


def match(command: Command) -> bool:
    return command.script == "cd.."


def get_new_command(command: Command) -> str:
    return "cd .."
