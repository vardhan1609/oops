from __future__ import annotations

from ..shells import shell
from ..types import Command
from ..utils import for_app


@for_app("cp", "mv")
def match(command: Command) -> bool:
    output = command.output or ""
    return "No such file or directory" in output or (
        output.startswith("cp: directory") and output.rstrip().endswith("does not exist")
    )


def get_new_command(command: Command) -> str:
    return shell.and_(f"mkdir -p {command.script_parts[-1]}", command.script)
