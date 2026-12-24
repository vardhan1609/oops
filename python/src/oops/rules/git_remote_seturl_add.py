from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument


@git_support
def match(command: Command) -> bool:
    return "set-url" in command.script and "fatal: No such remote" in (command.output or "")


def get_new_command(command: Command) -> str:
    return replace_argument(command.script, "set-url", "add")
