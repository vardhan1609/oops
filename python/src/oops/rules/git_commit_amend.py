from __future__ import annotations

from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    return "commit" in command.script_parts


@git_support
def get_new_command(command: Command) -> str:
    return "git commit --amend"
