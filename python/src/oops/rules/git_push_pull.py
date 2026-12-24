from __future__ import annotations

from ..shells import shell
from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        "push" in command.script
        and "! [rejected]" in output
        and "failed to push some refs to" in output
        and (
            "Updates were rejected because the tip of your current branch is behind" in output
            or "Updates were rejected because the remote contains work that you do" in output
        )
    )


@git_support
def get_new_command(command: Command) -> str:
    return shell.and_(replace_argument(command.script, "push", "pull"), command.script)
