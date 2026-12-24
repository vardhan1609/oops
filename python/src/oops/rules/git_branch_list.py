from __future__ import annotations

from ..shells import shell
from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    return command.script_parts[1:] == ["branch", "list"]


@git_support
def get_new_command(command: Command) -> str:
    return shell.and_("git branch --delete list", "git branch")
