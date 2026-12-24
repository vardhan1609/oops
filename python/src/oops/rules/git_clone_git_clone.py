from __future__ import annotations

from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    return " git clone " in command.script and "fatal: Too many arguments." in (
        command.output or ""
    )


@git_support
def get_new_command(command: Command) -> str:
    return command.script.replace(" git clone ", " ", 1)
