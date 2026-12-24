from __future__ import annotations

import re

from ..specific.sudo import sudo_support
from ..types import Command


@sudo_support
def match(command: Command) -> bool:
    parts = command.script_parts
    return (
        bool(parts)
        and parts[0] == "ln"
        and (command.output or "").endswith("hard link not allowed for directory")
    )


@sudo_support
def get_new_command(command: Command) -> str:
    return re.sub(r"^ln ", "ln -s ", command.script)
