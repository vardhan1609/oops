from __future__ import annotations

from ..types import Command


def match(command: Command) -> bool:
    return command.script == "cargo"


def get_new_command(command: Command) -> str:
    return "cargo build"
