from __future__ import annotations

from ..shells import shell
from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return "pull" in command.script and (
        "You have unstaged changes" in output or "contains uncommitted changes" in output
    )


@git_support
def get_new_command(command: Command) -> str:
    return shell.and_("git stash", "git pull", "git stash pop")
