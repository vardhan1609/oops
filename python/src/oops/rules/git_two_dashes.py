from __future__ import annotations

from ..specific.git import git_support
from ..types import Command
from ..utils import replace_argument


@git_support
def match(command: Command) -> bool:
    output = command.output or ""
    return "error: did you mean `" in output and "` (with two dashes ?)" in output


@git_support
def get_new_command(command: Command) -> str:
    to = (command.output or "").split("`")[1]
    return replace_argument(command.script, to[1:], to)
