from __future__ import annotations

from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        " rm " in command.script
        and "fatal: not removing '" in output
        and "' recursively without -r" in output
    )


@git_support
def get_new_command(command: Command) -> str:
    parts = command.script_parts
    index = parts.index("rm") + 1
    parts.insert(index, "-r")
    return " ".join(parts)
