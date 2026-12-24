from __future__ import annotations

from ..specific.npm import get_scripts, npm_available
from ..types import Command
from ..utils import for_app

enabled_by_default = npm_available


@for_app("npm")
def match(command: Command) -> bool:
    parts = command.script_parts
    return (
        "Usage: npm <command>" in (command.output or "")
        and not any(part.startswith("ru") for part in parts)
        and len(parts) > 1
        and parts[1] in get_scripts()
    )


def get_new_command(command: Command) -> str:
    parts = command.script_parts
    parts.insert(1, "run-script")
    return " ".join(parts)
