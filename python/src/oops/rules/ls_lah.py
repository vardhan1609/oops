from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("ls")
def match(command: Command) -> bool:
    return bool(command.script_parts) and "ls -" not in command.script


def get_new_command(command: Command) -> str:
    parts = command.script_parts
    parts[0] = "ls -lah"
    return " ".join(parts)
