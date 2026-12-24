from __future__ import annotations

import os

from ..specific.sudo import sudo_support
from ..types import Command


@sudo_support
def match(command: Command) -> bool:
    parts = command.script_parts
    return (
        bool(parts)
        and os.path.exists(parts[0])
        and "command not found" in (command.output or "")
    )


@sudo_support
def get_new_command(command: Command) -> str:
    return f"./{command.script}"
