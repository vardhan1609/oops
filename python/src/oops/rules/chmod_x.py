from __future__ import annotations

import os

from ..shells import shell
from ..types import Command


def match(command: Command) -> bool:
    parts = command.script_parts
    return (
        command.script.startswith("./")
        and bool(parts)
        and "permission denied" in (command.output or "").lower()
        and os.path.exists(parts[0])
        and not os.access(parts[0], os.X_OK)
    )


def get_new_command(command: Command) -> str:
    return shell.and_(f"chmod +x {command.script_parts[0][2:]}", command.script)
