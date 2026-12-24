from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ._helpers import git_rm_cached_or_force


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        " rm " in command.script
        and "error: the following file has changes staged in the index" in output
        and "use --cached to keep the file, or -f to force removal" in output
    )


@git_support
def get_new_command(command: Command) -> list[str]:
    return git_rm_cached_or_force(command)
