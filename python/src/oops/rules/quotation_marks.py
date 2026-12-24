from __future__ import annotations

from ..types import Command


def match(command: Command) -> bool:
    return "'" in command.script and '"' in command.script


def get_new_command(command: Command) -> str:
    return command.script.replace("'", '"')
