from __future__ import annotations

from ..types import Command

CEDILLA = "ç"


def match(command: Command) -> bool:
    return command.script.endswith(CEDILLA)


def get_new_command(command: Command) -> str:
    return command.script[:-1]
