from __future__ import annotations

from ..specific.git import git_support
from ..types import Command


@git_support
def match(command: Command) -> bool:
    return (
        "merge" in command.script
        and "fatal: refusing to merge unrelated histories" in (command.output or "")
    )


@git_support
def get_new_command(command: Command) -> str:
    return f"{command.script} --allow-unrelated-histories"
