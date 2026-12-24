from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("brew", at_least=2)
def match(command: Command) -> bool:
    return (
        command.script_parts[1] in ("uninstall", "rm", "remove")
        and "brew uninstall --force" in (command.output or "")
    )


def get_new_command(command: Command) -> str:
    parts = command.script_parts
    parts[1] = "uninstall"
    parts.insert(2, "--force")
    return " ".join(parts)
