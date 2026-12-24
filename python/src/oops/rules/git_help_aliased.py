from __future__ import annotations

from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    return "help" in command.script and " is aliased to " in (command.output or "")


@git_support
def get_new_command(command: Command) -> str:
    aliased = (command.output or "").split("`", 2)[2].split("'", 1)[0].split(" ", 1)[0]
    return f"git help {aliased}"
