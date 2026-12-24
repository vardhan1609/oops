from __future__ import annotations

from ..shells import shell
from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return (
        ("branch -d" in command.script or "branch -D" in command.script)
        and "error: Cannot delete branch '" in output
        and "' checked out at '" in output
    )


@git_support
def get_new_command(command: Command) -> str:
    return shell.and_(
        "git checkout master",
        replace_argument(command.script, "-d", "-D"),
    )
