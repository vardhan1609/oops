from __future__ import annotations

from ..specific.sudo import sudo_support
from ..types import Command

enabled_by_default = False


@sudo_support
def match(command: Command) -> bool:
    parts = command.script_parts
    return (
        bool(parts)
        and {"rm", "/"}.issubset(parts)
        and "--no-preserve-root" not in command.script
        and "--no-preserve-root" in (command.output or "")
    )


@sudo_support
def get_new_command(command: Command) -> str:
    return f"{command.script} --no-preserve-root"
