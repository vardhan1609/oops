from __future__ import annotations

from ..specific.git import git_support
from ..types import Command

priority = 1200


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return "'master'" in output or "'main'" in output


@git_support
def get_new_command(command: Command) -> str:
    if "'master'" in (command.output or ""):
        return command.script.replace("master", "main")
    return command.script.replace("main", "master")
