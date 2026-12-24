from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ..utils import eager, replace_argument


@git_support
def match(command: Command) -> bool:
    return (
        "commit" in command.script_parts
        and "no changes added to commit" in (command.output or "")
    )


@eager
@git_support
def get_new_command(command: Command):
    for opt in ("-a", "-p"):
        yield replace_argument(command.script, "commit", f"commit {opt}")
