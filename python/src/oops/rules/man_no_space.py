from __future__ import annotations

from ..types import Command

priority = 2000


def match(command: Command) -> bool:
    return (
        command.script.startswith("man")
        and "command not found" in (command.output or "").lower()
    )


def get_new_command(command: Command) -> str:
    return f"man {command.script[3:]}"
