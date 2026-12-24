from __future__ import annotations

from ..specific.sudo import sudo_support
from ..types import Command


@sudo_support
def match(command: Command) -> bool:
    parts = command.script_parts
    output = command.output or ""
    return (
        bool(parts)
        and parts[0].endswith(".py")
        and ("Permission denied" in output or "command not found" in output)
    )


@sudo_support
def get_new_command(command: Command) -> str:
    return f"python {command.script}"
