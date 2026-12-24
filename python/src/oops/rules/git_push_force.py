from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument

enabled_by_default = False


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        "push" in command.script
        and "! [rejected]" in output
        and "failed to push some refs to" in output
        and "Updates were rejected because the tip of your current branch is behind" in output
    )


@git_support
def get_new_command(command: Command) -> str:
    return replace_argument(command.script, "push", "push --force-with-lease")
