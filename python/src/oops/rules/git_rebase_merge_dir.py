from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ..utils import get_close_matches


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        " rebase" in command.script
        and "It seems that there is already a rebase-merge directory" in output
        and "I wonder if you are in the middle of another rebase" in output
    )


@git_support
def get_new_command(command: Command) -> list[str]:
    command_list = ["git rebase --continue", "git rebase --abort", "git rebase --skip"]
    rm_cmd = (command.output or "").split("\n")[-4]
    command_list.append(rm_cmd.strip())
    return get_close_matches(command.script, command_list, 4, 0)
