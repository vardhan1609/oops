from __future__ import annotations

from ..shells import shell
from ..specific.git import git_support
from ..types import Command

priority = 900


@git_support
def match(command: Command) -> bool:
    return (
        "stash" in command.script
        and "pop" in command.script
        and "Your local changes to the following files would be overwritten by merge"
        in (command.output or "")
    )


@git_support
def get_new_command(command: Command) -> str:
    return shell.and_("git add --update", "git stash pop", "git reset .")
