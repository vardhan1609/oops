from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        "fatal: Not a git repository" in output
        and "Stopping at filesystem boundary (GIT_DISCOVERY_ACROSS_FILESYSTEM not set)." in output
    )


@git_support
def get_new_command(command: Command) -> str:
    return replace_argument(command.script, "pull", "clone")
