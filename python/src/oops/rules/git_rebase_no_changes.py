from __future__ import annotations

from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    return (
        {"rebase", "--continue"}.issubset(command.script_parts)
        and "No changes - did you forget to use 'git add'?" in (command.output or "")
    )


def get_new_command(command: Command) -> str:
    return "git rebase --skip"
