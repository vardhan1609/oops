from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("brew", at_least=2)
def match(command: Command) -> bool:
    return (
        command.script_parts[1] in ("ln", "link")
        and "brew link --overwrite --dry-run" in (command.output or "")
    )


def get_new_command(command: Command) -> str:
    parts = command.script_parts
    parts[1] = "link"
    parts.insert(2, "--overwrite")
    parts.insert(3, "--dry-run")
    return " ".join(parts)
