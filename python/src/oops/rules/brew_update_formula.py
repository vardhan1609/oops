from __future__ import annotations

from ..types import Command
from ..utils import for_app


@for_app("brew", at_least=2)
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        "update" in command.script
        and "Error: This command updates brew itself" in output
        and "Use `brew upgrade" in output
    )


def get_new_command(command: Command) -> str:
    return command.script.replace("update", "upgrade")
